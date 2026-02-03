#!/bin/bash
# AI Hunter Agent - Quick Start Setup Script

set -e

echo "🚀 AI Hunter Agent - Setup Guide"
echo "=================================="
echo ""

# Check environment variables
echo "✅ Checking environment variables..."
if [ -z "$FIRECRAWL_API_KEY" ] && [ -z "$(grep FIRECRAWL_API_KEY .env 2>/dev/null)" ]; then
    echo "❌ FIRECRAWL_API_KEY not found in .env"
    echo "   Get it from: https://firecrawl.dev"
    exit 1
fi

if [ -z "$GEMINI_API_KEY" ] && [ -z "$(grep GEMINI_API_KEY .env 2>/dev/null)" ]; then
    echo "❌ GEMINI_API_KEY not found in .env"
    echo "   Get it from: https://makersuite.google.com/app/apikey"
    exit 1
fi

echo "✅ API keys configured"
echo ""

# Database setup
echo "📊 Database Setup"
echo "-----------------"
echo "Before running hunts, ensure your Supabase has:"
echo "1. ✅ companies table with 'last_hunted' column"
echo "2. ✅ challenges table with proper schema"
echo "3. ✅ Realtime enabled for challenges table"
echo ""
echo "Run this SQL in Supabase SQL Editor if not done:"
echo "  ALTER TABLE companies ADD COLUMN last_hunted TIMESTAMPTZ;"
echo ""

# Test the hunter
echo "🧪 Testing AI Hunter Locally"
echo "----------------------------"
echo ""
echo "1. Start the dev server:"
echo "   npm run dev"
echo ""
echo "2. Open dashboard:"
echo "   http://localhost:4321"
echo ""
echo "3. Click '⚡ Manual Hunt' button in header"
echo ""
echo "4. Watch the magic happen! 🎯"
echo "   • Loading toast: 'Agent is hunting...'"
echo "   • Success toast: Shows challenges found"
echo "   • Bento Grid updates in real-time"
echo ""

# GitHub Actions setup
echo "🔄 Automate with GitHub Actions"
echo "-------------------------------"
echo ""
echo "1. Add these secrets to GitHub > Settings > Secrets:"
echo "   • CRON_SECRET: $(grep CRON_SECRET .env | cut -d= -f2)"
echo "   • DEPLOYMENT_URL: https://your-vercel-url.com"
echo ""
echo "2. Workflow file already created at: .github/workflows/hunt.yml"
echo ""
echo "3. Scheduled to run:"
echo "   • Every 6 hours (0, 6, 12, 18 UTC)"
echo "   • On-demand via GitHub Actions UI"
echo ""

# API Testing
echo "🧪 Manual API Testing"
echo "--------------------"
echo ""
echo "Test with curl:"
echo ""
echo "curl -X POST http://localhost:4321/api/hunt \\"
echo "  -H 'Authorization: Bearer YOUR_CRON_SECRET' \\"
echo "  -H 'Content-Type: application/json'"
echo ""
echo "Or with custom companies:"
echo ""
echo "curl -X POST http://localhost:4321/api/hunt \\"
echo "  -H 'Authorization: Bearer YOUR_CRON_SECRET' \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -d '{\"companies\": [\"Google\", \"Microsoft\"]}'"
echo ""

# Performance info
echo "⚡ Performance Guide"
echo "-------------------"
echo ""
echo "Gemini Free Tier: 15 requests/minute"
echo "Hunt time per company: ~4 seconds"
echo ""
echo "Default hunt settings (13 companies):"
echo "  Total time: ~52 seconds"
echo "  API calls: 39 (3 per company)"
echo ""
echo "To hunt faster:"
echo "  1. Use paid Firecrawl plan (higher throughput)"
echo "  2. Use Gemini API paid tier (higher RPM)"
echo "  3. Hunt specific companies instead of all"
echo ""

# Next steps
echo "📚 Next Steps"
echo "-------------"
echo ""
echo "1. Read the full guide:"
echo "   cat AI_HUNTER_GUIDE.md"
echo ""
echo "2. Deploy to Vercel:"
echo "   vercel"
echo ""
echo "3. Set up GitHub Secrets:"
echo "   https://github.com/YOUR_REPO/settings/secrets/actions"
echo ""
echo "4. Monitor hunts:"
echo "   • Check GitHub Actions logs"
echo "   • Check dashboard for updates"
echo "   • Review Vercel function logs"
echo ""

echo "✨ Setup complete! Happy hunting! 🎯"
echo ""
