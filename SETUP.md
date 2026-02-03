# Hackathon Tracker - Quick Start Guide

## ✅ Installation Complete!

Dependencies have been installed successfully. Here's what to do next:

### 1. Set Up Supabase Database

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor
3. Run the SQL from `supabase-schema.sql`
4. Enable Realtime:
   - Go to Database > Replication
   - Enable Realtime for the `challenges` table
5. Get your credentials:
   - Go to Settings > API
   - Copy the Project URL and anon key

### 2. Configure Environment Variables

Edit the `.env` file and add your credentials:

```env
PUBLIC_SUPABASE_URL=https://your-project.supabase.co
PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Get API Keys

#### Firecrawl (AI Scraping)
- Sign up at [firecrawl.dev](https://firecrawl.dev)
- Get your API key from the dashboard

#### Gemini AI (Data Extraction)
- Get API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

#### Upstash Redis (Caching & Rate Limiting)
- Create a database at [upstash.com](https://upstash.com)
- Copy the REST URL and token

### 4. Run the Development Server

```powershell
npm run dev
```

Visit `http://localhost:4321` to see your dashboard!

### 5. Deploy to Vercel

```powershell
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

Don't forget to:
- Add all environment variables in Vercel dashboard
- Set up a cron job for `/api/cron/update` (every 5 minutes)

## 🎯 Features Ready

✅ Real-time Bento Grid dashboard
✅ Supabase Realtime WebSocket integration
✅ AI scraping with Firecrawl + Gemini
✅ Add Company slide-over form
✅ Bloomberg Terminal-inspired dark theme
✅ Framer Motion animations
✅ Redis rate limiting
✅ API routes for automation

## 🚀 Next Steps

1. **Test Realtime**: Open the dashboard in two browsers, add a company in one, watch it update in both!
2. **Set up Cron**: Configure Vercel cron jobs for automated scraping
3. **Customize**: Adjust tier colors, grid sizes, and animations to your liking

## 📚 Documentation

See `README.md` for detailed architecture and API documentation.

---

**Built with Astro 5.0, React, Tailwind, and Supabase** 🎉
