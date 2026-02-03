import { getServerSupabase } from './supabase';
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: import.meta.env.UPSTASH_REDIS_REST_URL!,
  token: import.meta.env.UPSTASH_REDIS_REST_TOKEN!,
});

interface HuntedChallenge {
  company: string;
  challenge_name: string;
  link: string;
  deadline: string;
  status: 'open' | 'closed';
  source: 'linkedin' | 'x' | 'google';
}

interface HuntResult {
  success: boolean;
  company: string;
  challengesFound: number;
  challengesAdded: number;
  errors?: string[];
}

// Rate limiting for Gemini (15 RPM = 1 request per 4 seconds)
const GEMINI_RATE_LIMIT_DELAY = 4000;

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Search for hackathon opportunities across LinkedIn, X, and Google
 * using Firecrawl and Gemini AI to extract high-value challenges
 */
export async function huntForHackathons(company: string): Promise<HuntResult> {
  const firecrawlKey = import.meta.env.FIRECRAWL_API_KEY;
  const geminiKey = import.meta.env.GEMINI_API_KEY;

  if (!firecrawlKey || !geminiKey) {
    throw new Error('Missing API keys for hunting');
  }

  const errors: string[] = [];
  let foundChallenges: HuntedChallenge[] = [];

  try {
    // Search queries for different platforms
    const searchQueries = [
      {
        query: `site:linkedin.com "${company}" hackathon 2026`,
        source: 'linkedin',
      },
      {
        query: `site:x.com "${company}" hackathon 2026`,
        source: 'x',
      },
      {
        query: `"${company}" registration link hackathon 2026`,
        source: 'google',
      },
    ];

    console.log(`🔍 Starting hunt for: ${company}`);

    // Search each platform
    for (const { query, source } of searchQueries) {
      try {
        console.log(`Searching ${source} for "${query}"`);

        const searchResponse = await fetch('https://api.firecrawl.dev/v1/search', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${firecrawlKey}`,
          },
          body: JSON.stringify({
            query,
            limit: 5,
            scrapeOptions: {
              formats: ['markdown'],
            },
          }),
        });

        if (!searchResponse.ok) {
          errors.push(`Firecrawl search failed for ${source}`);
          continue;
        }

        const searchData: any = await searchResponse.json();
        const results = searchData.results || [];

        if (results.length === 0) {
          console.log(`No results found on ${source}`);
          continue;
        }

        // Combine all search results into one document
        const combinedContent = results
          .map((r: any) => `Source: ${r.url}\n${r.markdown || r.html || ''}`)
          .join('\n---\n')
          .slice(0, 12000); // Limit to prevent token overflow

        // Wait for rate limiting
        await delay(GEMINI_RATE_LIMIT_DELAY);

        // Extract structured data using Gemini
        console.log(`Extracting data from ${source} results with Gemini...`);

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
                      text: `You are a hackathon opportunity expert. Extract ONLY official company hackathons/challenges from these search results.

Company being searched: ${company}

Rules:
1. Only include official hackathons organized by ${company} itself
2. Ignore third-party competitions or mention of the company
3. Each challenge must have a clear registration/participation link
4. Extract deadline if available, otherwise estimate to 90 days from now
5. Return ONLY valid JSON array (no markdown, no explanation)
6. If no official challenges found, return empty array []

Response format:
[
  {
    "challenge_name": "Event Name",
    "link": "https://registration-url",
    "deadline": "2026-MM-DDTHH:MM:SSZ",
    "status": "open"
  }
]

Search results:
${combinedContent}`,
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

        const geminiData: any = await geminiResponse.json();
        const responseText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        const cleanedText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

        try {
          const challenges = JSON.parse(cleanedText);
          if (Array.isArray(challenges)) {
            foundChallenges.push(
              ...challenges.map((ch: any) => ({
                company,
                challenge_name: ch.challenge_name,
                link: ch.link,
                deadline: ch.deadline,
                status: ch.status,
                source: source as 'linkedin' | 'x' | 'google',
              }))
            );
          }
        } catch (parseError) {
          console.error(`Failed to parse Gemini response for ${source}:`, parseError);
          errors.push(`Failed to parse response from ${source}`);
        }
      } catch (error) {
        console.error(`Error hunting on ${source}:`, error);
        errors.push(`${source}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    // Upsert challenges into Supabase
    let challengesAdded = 0;
    if (foundChallenges.length > 0) {
      const supabase = getServerSupabase();

      // Get or create company
      const { data: existingCompany } = await supabase
        .from('companies')
        .select('id')
        .eq('name', company)
        .single() as any;

      let companyId: string;
      if (existingCompany) {
        companyId = existingCompany.id;
      } else {
        const { data: newCompany } = await supabase
          .from('companies')
          .insert({
            name: company,
            tier: 'high', // Assume all hunted companies are high tier
          } as any)
          .select()
          .single() as any;

        companyId = newCompany.id;
      }

      // Upsert challenges
      for (const challenge of foundChallenges) {
        const { data: existing } = await supabase
          .from('challenges')
          .select('id')
          .eq('company_id', companyId)
          .eq('challenge_name', challenge.challenge_name)
          .single() as any;

        if (!existing) {
          // Insert new challenge
          const { error: insertError } = await supabase.from('challenges').insert({
            company_id: companyId,
            company_name: challenge.company,
            challenge_name: challenge.challenge_name,
            link: challenge.link,
            deadline: challenge.deadline,
            status: challenge.status,
            last_checked: new Date().toISOString(),
          } as any);

          if (!insertError) {
            challengesAdded++;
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
        }
      }

      // Update last_hunted timestamp
      const updateQuery: any = supabase.from('companies').update({
        last_hunted: new Date().toISOString(),
      } as any);
      updateQuery.eq('id', companyId);
    }

    console.log(`✅ Hunt complete for ${company}. Found ${foundChallenges.length} opportunities.`);

    return {
      success: true,
      company,
      challengesFound: foundChallenges.length,
      challengesAdded,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error) {
    console.error('Hunt error:', error);
    return {
      success: false,
      company,
      challengesFound: 0,
      challengesAdded: 0,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

/**
 * Hunt for multiple companies with rate limiting
 */
export async function huntForMultipleCompanies(companies: string[]): Promise<HuntResult[]> {
  const results: HuntResult[] = [];

  for (const company of companies) {
    try {
      const result = await huntForHackathons(company);
      results.push(result);

      // Add delay between companies for rate limiting
      if (companies.indexOf(company) < companies.length - 1) {
        await delay(GEMINI_RATE_LIMIT_DELAY);
      }
    } catch (error) {
      results.push({
        success: false,
        company,
        challengesFound: 0,
        challengesAdded: 0,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      });
    }
  }

  return results;
}
