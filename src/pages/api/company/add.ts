import type { APIRoute } from 'astro';
import { getServerSupabase } from '../../../lib/supabase';
import { checkRateLimit } from '../../../lib/redis';

interface AddCompanyRequest {
  url: string;
  companyName: string;
  tier?: 'high' | 'medium' | 'low';
}

// Reuse scraping logic from cron/update
async function scrapeAndExtract(url: string) {
  const firecrawlKey = import.meta.env.FIRECRAWL_API_KEY;
  const geminiKey = import.meta.env.GEMINI_API_KEY;

  if (!firecrawlKey || !geminiKey) {
    throw new Error('Missing API keys for scraping');
  }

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
  const cleanedText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  
  try {
    const challenges = JSON.parse(cleanedText);
    return Array.isArray(challenges) ? challenges : [];
  } catch (error) {
    console.error('Failed to parse Gemini response:', error);
    return [];
  }
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    // Rate limiting per IP
    const isAllowed = await checkRateLimit(`add-company:${clientAddress}`, 5, 300);
    if (!isAllowed) {
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
        {
          status: 429,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const body: AddCompanyRequest = await request.json();
    const { url, companyName, tier = 'medium' } = body;

    if (!url || !companyName) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: url, companyName' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const supabase = getServerSupabase();

    // Check if company already exists
    const { data: existingCompany } = await supabase
      .from('companies')
      .select('id')
      .eq('name', companyName)
      .single() as any;

    let companyId: string;

    if (existingCompany) {
      companyId = existingCompany.id;
    } else {
      // Create new company
      const { data: newCompany, error: companyError } = await supabase
        .from('companies')
        .insert({
          name: companyName,
          tier,
        } as any)
        .select()
        .single() as any;

      if (companyError || !newCompany) {
        throw new Error('Failed to create company');
      }

      companyId = newCompany.id;
    }

    // Add scrape target
    const { error: targetError } = await supabase.from('scrape_targets').insert({
      company_id: companyId,
      url,
      is_active: true,
    } as any);

    if (targetError) {
      throw new Error('Failed to add scrape target');
    }

    // Immediate scrape
    console.log(`Immediately scraping ${url}...`);
    const challenges = await scrapeAndExtract(url);

    // Insert challenges
    for (const challenge of challenges) {
      await supabase.from('challenges').insert({
        company_id: companyId,
        company_name: challenge.company,
        challenge_name: challenge.challenge_name,
        link: challenge.link,
        deadline: challenge.deadline,
        status: challenge.status,
        last_checked: new Date().toISOString(),
      } as any);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Company added successfully',
        companyId,
        challengesFound: challenges.length,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Add company error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
