# AI Hunter Agent - Implementation Guide

## Overview

The Autonomous AI Hunter Agent automatically searches LinkedIn, X, and Google for official hackathon opportunities from target companies. It uses Firecrawl for web scraping and Gemini 1.5 Flash for intelligent data extraction.

## Architecture

### 1. **Hunter Logic** (`src/lib/hunter.ts`)

Core AI-powered search and extraction engine.

#### Key Functions:

**`huntForHackathons(company: string)`**
- Searches 3 platforms for each company:
  - LinkedIn: `site:linkedin.com "{company}" hackathon 2026`
  - X/Twitter: `site:x.com "{company}" hackathon 2026`
  - Google: `"{company}" registration link hackathon 2026`
- Uses Firecrawl API to fetch search results
- Passes raw content to Gemini 1.5 Flash for structured extraction
- Returns high-value, official challenges only (ignores third-party mentions)
- Handles rate limiting: 4-second delay between companies (Gemini 15 RPM limit)

**`huntForMultipleCompanies(companies: string[])`**
- Orchestrates hunting for multiple companies
- Implements sequential processing with rate limiting
- Returns array of `HuntResult` objects

#### Rate Limiting Strategy:
```
Gemini Free Tier: 15 requests per minute
Rate Limit Delay: 4000ms (240 seconds / 60 companies = 4s per company)
```

#### Data Flow:
```
Company Name
    ↓
Firecrawl Search (3 platforms)
    ↓
Raw Search Results
    ↓
Gemini 1.5 Flash (Extract + Filter)
    ↓
Structured JSON
    ↓
Supabase Upsert (No Duplicates)
    ↓
Realtime Broadcast to Clients
```

### 2. **Hunt API Route** (`src/pages/api/hunt.ts`)

Secured endpoint for triggering hunts.

#### Endpoint:
```
POST /api/hunt
Authorization: Bearer {CRON_SECRET}
```

#### Request Body (Optional):
```json
{
  "companies": ["Google", "Microsoft", "JPMorgan Chase"]
}
```

#### Default Companies (if not provided):
- Google
- Microsoft
- JPMorgan Chase
- Flipkart
- Amazon
- Meta
- Apple
- Goldman Sachs
- Morgan Stanley
- Uber
- Airbnb
- Netflix
- Stripe

#### Response:
```json
{
  "success": true,
  "message": "Hunt completed successfully",
  "duration": 45000,
  "results": {
    "companiesProcessed": 13,
    "totalCompanies": 13,
    "totalFound": 42,
    "totalAdded": 15,
    "details": [
      {
        "success": true,
        "company": "Google",
        "challengesFound": 3,
        "challengesAdded": 2
      }
    ]
  }
}
```

#### Security:
- Validates `Authorization: Bearer {CRON_SECRET}` header
- Returns 401 Unauthorized if secret doesn't match
- Can be called from:
  - UI "Manual Hunt ⚡" button
  - GitHub Actions workflow
  - Vercel Cron Jobs
  - Any scheduled task with correct header

### 3. **Manual Hunt UI Component** (`src/components/ManualHunt.tsx`)

React component for triggering hunts from the dashboard.

#### Features:
- Click "⚡ Manual Hunt" button in header
- Shows loading state: "Agent is hunting..."
- Displays toast notifications with results
- Integrates with Supabase Realtime for instant grid updates
- Disables button during hunt to prevent duplicates

#### Toast States:
```
Loading: "Agent is hunting... Scanning LinkedIn, X, and Google..."
Success: "🎯 Hunt Complete! Found X opportunities, added Y challenges"
Error:   "Hunt Failed: {error message}"
```

### 4. **Toast Notification System** (`src/components/Toast.tsx`)

Lightweight notification system for user feedback.

#### Features:
- 4 Toast types: `success`, `error`, `loading`, `info`
- Auto-dismiss after configurable duration
- Animated entrance/exit with Framer Motion
- Fixed top-right position
- Stackable notifications

#### Usage:
```typescript
const { addToast } = useToast();

addToast({
  type: 'success',
  title: 'Hunt Complete!',
  message: 'Found 5 new challenges',
  duration: 5000
});
```

## Database Schema

### Companies Table Addition:

```sql
ALTER TABLE companies ADD COLUMN last_hunted TIMESTAMPTZ;
```

The `last_hunted` timestamp tracks when each company was last scanned by the AI Hunter.

## Gemini Extraction Prompt

The AI Hunter uses this system prompt to extract challenges:

```
You are a hackathon opportunity expert. Extract ONLY official company hackathons 
from search results.

Rules:
1. Only include official hackathons organized by {COMPANY}
2. Ignore third-party competitions
3. Each challenge must have a registration link
4. Extract deadline (estimate 90 days if not available)
5. Return ONLY valid JSON array (no markdown)
6. If no official challenges found, return []

Response format:
[
  {
    "challenge_name": "Event Name",
    "link": "https://registration-url",
    "deadline": "2026-MM-DDTHH:MM:SSZ",
    "status": "open"
  }
]
```

## Deployment Guide

### GitHub Actions Workflow

Create `.github/workflows/hunt.yml`:

```yaml
name: AI Hunter - Scan for Hackathons

on:
  schedule:
    - cron: '0 6 * * *'  # Daily at 6 AM UTC
  workflow_dispatch:

jobs:
  hunt:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger AI Hunt
        run: |
          curl -X POST https://your-domain.com/api/hunt \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
            -H "Content-Type: application/json"
```

### Vercel Cron Setup

The `vercel.json` already includes:

```json
{
  "crons": [
    {
      "path": "/api/hunt",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

This runs the hunt every 5 minutes.

### Environment Variables

Required in `.env`:

```
FIRECRAWL_API_KEY=your-key
GEMINI_API_KEY=your-key
CRON_SECRET=your-secret
```

## Performance & Rate Limiting

### Gemini 1.5 Flash Limits:
- Free tier: 15 requests per minute
- Implementation: 4-second delay between companies
- For 13 default companies: ~52 seconds total hunt time

### Optimization Strategies:

1. **Batch Processing**: Hunt during off-peak hours
2. **Selective Hunting**: Target specific companies via API
3. **Caching**: Redis integration (future enhancement)
4. **Async Processing**: Queue long hunts in background jobs

### Estimated Hunt Times:

| Companies | Time | API Calls |
|-----------|------|-----------|
| 1 | ~8s | 3 |
| 5 | ~20s | 15 |
| 13 | ~52s | 39 |
| 20 | ~80s | 60 |

*Actual times depend on Firecrawl response speeds and Gemini processing.*

## Error Handling

### Common Issues:

**"Firecrawl search failed"**
- Check FIRECRAWL_API_KEY is valid
- Verify quota limits not exceeded
- Retry after 60 seconds

**"Failed to parse Gemini response"**
- Model may have returned markdown instead of JSON
- Response is cleaned automatically (removes ```json blocks)
- Check Gemini API status

**"Rate limit exceeded"**
- Wait 4 seconds before next company
- Implement backoff strategy for production
- Use Upstash Redis for distributed rate limiting

### Logging:

All hunt activities logged to console:
```
🔍 Starting hunt for: Google
Searching linkedin for "site:linkedin.com "Google" hackathon 2026"
Extracting data from linkedin results with Gemini...
✅ Hunt complete for Google. Found 3 opportunities.
```

## Testing

### Manual Testing:

```bash
# Test single hunt via API
curl -X POST http://localhost:4321/api/hunt \
  -H "Authorization: Bearer $CRON_SECRET" \
  -H "Content-Type: application/json"

# Test with custom companies
curl -X POST http://localhost:4321/api/hunt \
  -H "Authorization: Bearer $CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"companies": ["Google", "Microsoft"]}'
```

### Dashboard Testing:

1. Click "⚡ Manual Hunt" button
2. Watch loading toast appear
3. View success/error toast after 30-60 seconds
4. See Bento Grid update with new challenges via Realtime
5. Check `last_hunted` timestamp on company card

## Future Enhancements

1. **Multi-Source Support**:
   - Devfolio integration
   - Unstop platform
   - Custom URL patterns

2. **Advanced Filtering**:
   - Prize pool extraction
   - Skill requirement parsing
   - Team size limits

3. **Intelligent Scheduling**:
   - Hunt frequency per company
   - Time-based prioritization
   - Deadline-aware scheduling

4. **Notifications**:
   - Email alerts for new challenges
   - Slack/Discord webhooks
   - Push notifications

5. **Analytics**:
   - Track hunt success rates
   - Monitor API costs
   - Trending companies/challenges

## Troubleshooting

### Hunt not starting?
- Check CRON_SECRET environment variable
- Verify Firecrawl and Gemini API keys
- Check browser console for errors

### Slow hunts?
- Normal: ~4 seconds per company (rate limiting)
- May be slower if Firecrawl is busy
- Check Upstash Redis latency

### Missing challenges?
- Gemini may filter out edge cases
- Try rephrasing search query in hunter.ts
- Check challenge deadline format (ISO 8601)

### Duplicate challenges?
- Supabase UNIQUE constraint prevents duplicates
- Uses `(company_id, challenge_name)` combination
- Older duplicate entries updated instead of re-inserted

---

**Built with Firecrawl + Gemini 1.5 Flash + Supabase Realtime** 🚀
