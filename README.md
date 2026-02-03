# Holy Grail Hackathon Tracker

A real-time hackathon tracking dashboard with **zero human intervention** and **sub-minute updates**. Built with Astro 5.0, Supabase Realtime, AI scraping, and a Bloomberg Terminal-inspired aesthetic.

## 🎯 Features

- **⚡ Real-time Updates**: Supabase Realtime CDC pushes updates to all connected clients instantly
- **🤖 AI Scraping**: Automated scraping with Firecrawl + Gemini 1.5 Flash for data extraction
- **🎨 Bento Grid Dashboard**: Responsive grid with tier-based sizing and animations
- **🚀 Sub-5 Second Additions**: User-submitted companies scraped and displayed in under 5 seconds
- **💾 Smart Caching**: Upstash Redis for rate limiting and performance
- **🎭 Framer Motion**: Smooth layout transitions and animations
- **🌙 Dark Mode**: Bloomberg Terminal meets Apple Dashboard aesthetic

## 🏗️ Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Astro 5.0+ (SSR with Vercel adapter) |
| Frontend | React + Tailwind CSS + Framer Motion |
| UI Components | Shadcn/UI |
| Backend | Supabase (PostgreSQL + Realtime) |
| Scraping | Firecrawl API |
| AI Extraction | Google Gemini 1.5 Flash |
| Caching | Upstash Redis |

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo>
   cd bterminal
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```

4. **Set up Supabase**
   
   - Create a new Supabase project at [supabase.com](https://supabase.com)
   - Run the SQL from `supabase-schema.sql` in the Supabase SQL Editor
   - Enable Realtime for the `challenges` table in Database > Replication
   - Copy your project URL and keys to `.env`

5. **Get API Keys**
   
   - **Firecrawl**: Sign up at [firecrawl.dev](https://firecrawl.dev)
   - **Gemini**: Get API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
   - **Upstash Redis**: Create a database at [upstash.com](https://upstash.com)

6. **Run the development server**
   ```bash
   npm run dev
   ```

## 🚀 Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import the repository in [Vercel](https://vercel.com)
3. Add all environment variables from `.env`
4. Deploy!

### Set up the Cron Job

In your Vercel dashboard:

1. Go to Settings > Cron Jobs
2. Add a new cron job:
   - **Path**: `/api/cron/update`
   - **Schedule**: `*/5 * * * *` (every 5 minutes)
   - **Headers**: Add `Authorization: Bearer <your-cron-secret>`

## 📐 Architecture

### Data Flow

```
User Request
    ↓
Astro SSR (index.astro)
    ↓
Supabase Query (Server-side)
    ↓
Initial HTML + Data
    ↓
Client Hydration (React Islands)
    ↓
Supabase Realtime WebSocket
    ↓
Live Updates (No Refresh!)
```

### Scraping Pipeline

```
Cron Trigger (Every 5 min)
    ↓
/api/cron/update
    ↓
Firecrawl Scrape
    ↓
Gemini 1.5 Flash Extraction
    ↓
Supabase Insert
    ↓
Realtime Broadcast
    ↓
All Clients Update
```

## 🎨 Bento Grid Logic

Company cards are sized based on tier:

- **High Tier** (Google, JPMC, etc.): `2x2` grid cells
- **Medium Tier**: `2x1` grid cells
- **Low Tier**: `1x1` grid cells

Cards reorder smoothly using Framer Motion's `LayoutGroup` and `layoutId`.

## 🛠️ API Routes

### `POST /api/cron/update`

Automated scraping endpoint (called by cron job).

**Headers:**
```
Authorization: Bearer <CRON_SECRET>
```

**Response:**
```json
{
  "message": "Scraping completed",
  "processed": 10,
  "results": [...]
}
```

### `POST /api/company/add`

Add a new company and trigger immediate scraping.

**Body:**
```json
{
  "companyName": "Company Name",
  "url": "https://...",
  "tier": "medium"
}
```

**Response:**
```json
{
  "success": true,
  "companyId": "uuid",
  "challengesFound": 3
}
```

## 🎯 Performance Optimizations

1. **Astro Islands**: Only Company Cards are hydrated with React
2. **Supabase Connection Pooling**: Handles thousands of concurrent connections
3. **Redis Rate Limiting**: Prevents API abuse
4. **Edge Functions**: Deploy close to users with Vercel Edge
5. **Optimistic UI Updates**: Instant feedback before server confirmation

## 📊 Database Schema

```sql
companies
  - id (uuid, pk)
  - name (text, unique)
  - tier (high/medium/low)
  - logo_url (text)

challenges
  - id (uuid, pk)
  - company_id (uuid, fk)
  - challenge_name (text)
  - link (text)
  - deadline (timestamp)
  - status (open/closed)

scrape_targets
  - id (uuid, pk)
  - company_id (uuid, fk)
  - url (text)
  - is_active (boolean)
```

## 🧪 Testing Realtime

1. Open the dashboard in two browser windows
2. In one window, click "Add Company"
3. Submit a new company with a valid hackathon URL
4. Watch both windows update simultaneously!

## 🐛 Troubleshooting

**Realtime not working?**
- Check that Realtime is enabled in Supabase > Database > Replication
- Verify `ALTER PUBLICATION supabase_realtime ADD TABLE challenges;` was run

**Scraping failing?**
- Ensure Firecrawl and Gemini API keys are valid
- Check rate limits on both services
- Review logs in `/api/cron/update` responses

**Build errors?**
- Run `npm install` again
- Delete `node_modules` and `.astro` folders, then reinstall
- Ensure Node.js version is 18+

## 📝 License

MIT

## 🙌 Credits

Built with the "Goated Architect" vision:
- **Zero human intervention**
- **Sub-minute updates**
- **Bloomberg Terminal aesthetic**
- **Production-ready from day one**

---

**Built with ❤️ using Astro, Supabase, and AI**
