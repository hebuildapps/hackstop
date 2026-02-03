import type { APIRoute } from 'astro';
import { huntForMultipleCompanies } from '../../lib/hunter';

// Top companies to hunt by default
const DEFAULT_HUNT_COMPANIES = [
  'Google',
  'Microsoft',
  'JPMorgan Chase',
  'Flipkart',
  'Amazon',
  'Meta',
  'Apple',
  'Goldman Sachs',
  'Morgan Stanley',
  'Uber',
  'Airbnb',
  'Netflix',
  'Stripe',
];

export const POST: APIRoute = async ({ request }) => {
  try {
    // Verify CRON_SECRET for security (except for same-origin manual hunts)
    const authHeader = request.headers.get('authorization');
    const cronSecret = import.meta.env.CRON_SECRET;
    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');
    
    // Allow requests from same origin (manual UI hunts) OR with valid CRON_SECRET
    const isSameOrigin = origin && (origin.includes('localhost') || origin.includes(request.url.split('/')[2]));
    const isValidSecret = authHeader === `Bearer ${cronSecret}`;
    const isManualHunt = referer && (referer.includes('localhost') || referer.includes(request.url.split('/')[2]));
    
    if (!isSameOrigin && !isValidSecret && !isManualHunt) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Parse request body (optional - for custom company list)
    let companiesToHunt = DEFAULT_HUNT_COMPANIES;
    
    if (request.method === 'POST') {
      try {
        const body: any = await request.json();
        if (body.companies && Array.isArray(body.companies)) {
          companiesToHunt = body.companies;
        }
      } catch {
        // Use defaults if body is not valid JSON
      }
    }

    console.log(`🚀 Starting AI Hunt for ${companiesToHunt.length} companies...`);
    const startTime = Date.now();

    // Execute hunt for all companies with rate limiting
    const results = await huntForMultipleCompanies(companiesToHunt);

    const elapsed = Date.now() - startTime;
    const successCount = results.filter((r) => r.success).length;
    const totalFound = results.reduce((sum, r) => sum + r.challengesFound, 0);
    const totalAdded = results.reduce((sum, r) => sum + r.challengesAdded, 0);

    console.log(`
    ✅ Hunt Complete!
    - Duration: ${elapsed}ms
    - Companies processed: ${successCount}/${companiesToHunt.length}
    - Total opportunities found: ${totalFound}
    - New challenges added: ${totalAdded}
    `);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Hunt completed successfully',
        duration: elapsed,
        results: {
          companiesProcessed: successCount,
          totalCompanies: companiesToHunt.length,
          totalFound,
          totalAdded,
          details: results,
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Hunt endpoint error:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Internal server error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
};
