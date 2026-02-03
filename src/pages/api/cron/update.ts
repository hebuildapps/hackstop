import type { APIRoute } from 'astro';
import { getServerSupabase } from '../../../lib/supabase';
import { checkRateLimit } from '../../../lib/redis';

interface ScrapedChallenge {
  company: string;
  challenge_name: string;
  link: string;
  deadline: string;
  status: 'open' | 'closed';
}

// Helper to call Firecrawl + Gemini for scraping
async function scrapeAndExtract(url: string): Promise<ScrapedChallenge[]> {
  const firecrawlKey = import.meta.env.FIRECRAWL_API_KEY;
  const geminiKey = import.meta.env.GEMINI_API_KEY;

  if (!firecrawlKey || !geminiKey) {
    throw new Error('Missing API keys for scraping');
  }

  // Firecrawl scrape
  const scrapeResponse = await fetch('https://api.firecrawl.dev/v1/scrape', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${firecrawlKey}`,
    },
    body: JSON.stringify({
      url,
      formats: ['markdown', 'html'],
    }),
  });

  if (!scrapeResponse.ok) {
    throw new Error('Firecrawl scraping failed');
  }

  const scrapeData = await scrapeResponse.json();
  const rawText = scrapeData.data?.markdown || scrapeData.data?.html || '';

  // Gemini extraction
  const geminiResponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Extract hackathon/challenge information from the following text. Return ONLY a JSON array with this exact structure:
[
  {
    "company": "Company Name",
    "challenge_name": "Challenge/Hackathon Name",
    "link": "https://...",
    "deadline": "2026-03-15T23:59:59Z",
    "status": "open"
  }
]

Rules:
- Only include challenges that are currently open or upcoming
- Deadline must be in ISO 8601 format
- Status must be either "open" or "closed"
- If no challenges found, return empty array []
- Return ONLY valid JSON, no markdown or explanation

Text to analyze:
${rawText.slice(0, 8000)}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2048,
        },
      }),
    }
  );

  const geminiData = await geminiResponse.json();
  const responseText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
  
  // Clean up response (remove markdown code blocks if present)
  const cleanedText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  
  try {
    const challenges = JSON.parse(cleanedText);
    return Array.isArray(challenges) ? challenges : [];
  } catch (error) {
    console.error('Failed to parse Gemini response:', error);
    return [];
  }
}

export const POST: APIRoute = async ({ request }) => {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    const cronSecret = import.meta.env.CRON_SECRET;
    
    if (authHeader !== `Bearer ${cronSecret}`) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Rate limiting
    const isAllowed = await checkRateLimit('cron:update', 1, 60);
    if (!isAllowed) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = getServerSupabase();

    // Get all active scrape targets
    const { data: targets } = await supabase
      .from('scrape_targets')
      .select('*, companies(*)')
      .eq('is_active', true) as any;

    if (!targets || targets.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No active targets to scrape' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const results = [];

    // Process each target
    for (const target of targets) {
      try {
        console.log(`Scraping ${target.url}...`);
        const challenges = await scrapeAndExtract(target.url);

        for (const challenge of challenges) {
          // Check if challenge already exists
          const { data: existing } = await supabase
            .from('challenges')
            .select('id')
            .eq('company_id', target.company_id)
            .eq('challenge_name', challenge.challenge_name)
            .single() as any;

          if (!existing) {
            // Insert new challenge
            const { error } = await supabase.from('challenges').insert({
              company_id: target.company_id,
              company_name: challenge.company,
              challenge_name: challenge.challenge_name,
              link: challenge.link,
              deadline: challenge.deadline,
              status: challenge.status,
              last_checked: new Date().toISOString(),
            } as any);

            if (!error) {
              results.push({
                company: challenge.company,
                challenge: challenge.challenge_name,
                action: 'inserted',
              });
            }
          } else {
            // Update existing challenge
            const updateQuery: any = supabase
              .from('challenges')
              .update({
                link: challenge.link,
                deadline: challenge.deadline,
                status: challenge.status,
                last_checked: new Date().toISOString(),
              } as any);
            updateQuery.eq('id', existing.id);

            results.push({
              company: challenge.company,
              challenge: challenge.challenge_name,
              action: 'updated',
            });
          }
        }
      } catch (error) {
        console.error(`Failed to scrape ${target.url}:`, error);
        results.push({
          url: target.url,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return new Response(
      JSON.stringify({
        message: 'Scraping completed',
        processed: targets.length,
        results,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Cron update error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
