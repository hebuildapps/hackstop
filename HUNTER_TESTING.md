# AI Hunter Agent - Testing & Validation Guide

## 🧪 Testing Strategy

This guide helps you verify the AI Hunter Agent works correctly in all scenarios.

## 1. Local Testing

### Step 1: Start Development Server

```bash
npm run dev
```

Visit `http://localhost:4321` and verify the dashboard loads.

### Step 2: Verify Manual Hunt Button

✅ Check that:
- Header displays "⚡ Manual Hunt" button (purple color)
- "+ Add Company" button still present
- Both buttons are clickable

### Step 3: Trigger a Manual Hunt

Click the "⚡ Manual Hunt" button and observe:

**Expected sequence:**

1. ⏳ **Loading State** (0-2s)
   - Button shows "Hunting..." with spinner
   - Toast appears: "Agent is hunting..."
   - Toast message: "Scanning LinkedIn, X, and Google for new hackathons..."

2. ⏳ **Processing** (30-60s)
   - API makes requests to Firecrawl and Gemini
   - No additional UI changes during this time
   - Check browser console for logs

3. ✅ **Success** (after ~50s)
   - Toast changes to success state
   - Shows: "🎯 Hunt Complete!"
   - Displays: "Found X opportunities, added Y new challenges"
   - Button returns to normal state
   - Bento Grid updates with new companies/challenges

### Step 4: Verify Realtime Updates

✅ New challenges should:
- Appear instantly without page refresh
- Animate into the Bento Grid
- Update company card "Last Scanned" timestamp
- Show "LIVE" indicator if within 24 hours

## 2. API Testing

### Test Endpoint Health

```bash
# Test with incorrect secret (should fail)
curl -X POST http://localhost:4321/api/hunt \
  -H "Authorization: Bearer wrong-secret" \
  -H "Content-Type: application/json"

# Expected: 401 Unauthorized
```

### Test with Correct Secret

```bash
# Get your CRON_SECRET
CRON_SECRET=$(grep CRON_SECRET .env | cut -d= -f2)

# Test hunt
curl -X POST http://localhost:4321/api/hunt \
  -H "Authorization: Bearer $CRON_SECRET" \
  -H "Content-Type: application/json" \
  -v

# Expected: 200 OK with hunt results
```

### Test with Custom Companies

```bash
CRON_SECRET=$(grep CRON_SECRET .env | cut -d= -f2)

curl -X POST http://localhost:4321/api/hunt \
  -H "Authorization: Bearer $CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"companies": ["Google", "Microsoft"]}' \
  -v
```

### Parse Response

```bash
# Save response to file
curl -X POST http://localhost:4321/api/hunt \
  -H "Authorization: Bearer $CRON_SECRET" \
  -H "Content-Type: application/json" \
  -o response.json

# Pretty print
cat response.json | jq '.'

# Extract specific fields
cat response.json | jq '.results.totalFound'
cat response.json | jq '.results.totalAdded'
```

## 3. Database Validation

### Check Companies Table

```sql
-- Verify last_hunted column exists
SELECT column_name 
FROM information_schema.columns 
WHERE table_name='companies' AND column_name='last_hunted';

-- View companies with hunt timestamps
SELECT 
  name, 
  tier, 
  last_hunted,
  CASE WHEN last_hunted IS NOT NULL THEN 'Hunted' ELSE 'Not hunted' END as status
FROM companies
ORDER BY last_hunted DESC NULLS LAST;
```

### Check Challenges Created

```sql
-- Count new challenges added in last hour
SELECT 
  company_name,
  COUNT(*) as challenge_count,
  MAX(created_at) as latest_created
FROM challenges
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY company_name
ORDER BY challenge_count DESC;

-- View latest challenges
SELECT 
  company_name,
  challenge_name,
  deadline,
  status,
  created_at
FROM challenges
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC;
```

### Verify No Duplicates

```sql
-- Check for duplicate challenges
SELECT 
  company_id,
  challenge_name,
  COUNT(*) as count
FROM challenges
GROUP BY company_id, challenge_name
HAVING COUNT(*) > 1;

-- Should return no rows (all duplicates prevented by UNIQUE constraint)
```

## 4. Rate Limiting Validation

### Monitor Gemini API Calls

```bash
# Check console logs during hunt
# You should see logs like:
# "Searching linkedin for "site:linkedin.com "Google" hackathon 2026""
# "Extracting data from linkedin results with Gemini..."
# 
# With ~4 second delays between companies due to rate limiting
```

### Test Rate Limit Handling

```bash
# Trigger hunt twice rapidly
for i in {1..2}; do
  curl -X POST http://localhost:4321/api/hunt \
    -H "Authorization: Bearer $CRON_SECRET" \
    -H "Content-Type: application/json" &
done
wait

# Both hunts should succeed without rate limit errors
# Due to Upstash Redis rate limiting in the code
```

## 5. Toast Notification Testing

### Verify Toast System

✅ Toast features to test:

1. **Appearance**
   - Toast slides in from right
   - Correct icon for type (spinner for loading, check for success, X for error)
   - Correct colors (purple for loading, green for success, red for error)

2. **Auto-dismiss**
   - Loading toast: Manual dismiss only (duration: 0)
   - Success toast: Auto-dismiss after 5 seconds
   - Error toast: Auto-dismiss after 5 seconds
   - Closable via X button

3. **Stacking**
   - Multiple toasts stack vertically
   - New toasts appear at top
   - Old toasts disappear when dismissed

### Test Error Handling

Temporarily modify `.env` to use invalid keys:

```bash
# Set bad Firecrawl key
FIRECRAWL_API_KEY=invalid

# Trigger hunt - should show error toast
```

Expected error toast:
- Title: "Hunt Failed"
- Message: "Firecrawl search failed for linkedin" or similar
- Type: Error (red background)

## 6. Realtime Testing

### Verify Supabase Realtime

Open dashboard in 2 browser windows:

**Window 1:** Main dashboard
**Window 2:** Monitoring dashboard

1. Click "⚡ Manual Hunt" in Window 1
2. Wait for hunt to complete in Window 1
3. Watch Window 2 automatically update:
   - New company cards appear
   - New challenges show in cards
   - Grid reorders based on tier
   - No page refresh needed

### Test Realtime Delay

The Realtime update should be near-instantaneous:
- Expected: < 1 second from database insert to UI update
- Acceptable: < 5 seconds
- Problem: > 5 seconds (check Supabase Realtime status)

## 7. GitHub Actions Workflow Testing

### Manual Workflow Trigger

```bash
# Go to GitHub > Actions > AI Hunter workflow
# Click "Run workflow" > Run workflow
# Watch logs update in real-time
```

Expected in logs:
```
🚀 Starting AI Hunter Scan
🔍 Trigger AI Hunt
HTTP Status: 200
✅ Hunt completed successfully
📊 Results:
   • Companies scanned: 13
   • Opportunities found: X
   • New challenges added: Y
```

### Test with Custom Companies

```bash
# In GitHub workflow UI, enter custom companies:
companies: "Google,Microsoft"

# Workflow will hunt only these 2 companies
# Should complete faster (~8 seconds instead of 52)
```

## 8. Performance Testing

### Measure Hunt Duration

```bash
# Time a complete hunt
time curl -X POST http://localhost:4321/api/hunt \
  -H "Authorization: Bearer $CRON_SECRET" \
  -H "Content-Type: application/json"

# Expected for 13 companies: ~50-60 seconds
# Time breakdown:
#   - Firecrawl searches: ~20s
#   - Gemini extraction: ~20s
#   - Rate limiting delays: ~12s
#   - Database operations: ~5s
```

### Load Testing

```bash
# Test 3 simultaneous hunts (should queue properly)
for i in {1..3}; do
  curl -X POST http://localhost:4321/api/hunt \
    -H "Authorization: Bearer $CRON_SECRET" \
    -H "Content-Type: application/json" &
done
wait

# All should succeed
# Later hunts will take longer due to sequential processing
```

## 9. Error Scenarios

### Test Invalid API Keys

#### Firecrawl Error:
```bash
# Modify .env: FIRECRAWL_API_KEY=invalid
# Expected error: "Firecrawl scraping failed"
```

#### Gemini Error:
```bash
# Modify .env: GEMINI_API_KEY=invalid
# Expected error: "Failed to parse Gemini response"
```

#### Supabase Error:
```bash
# Disconnect from internet
# Expected error: "Failed to insert challenge"
```

### Test Recovery

```bash
# Fix API keys
# Run hunt again
# Should succeed and recover properly
```

## 10. Monitoring

### Check Logs

**Browser Console:**
```
🔍 Starting hunt for: Google
Searching linkedin for "site:linkedin.com "Google" hackathon 2026"
Extracting data from linkedin results with Gemini...
✅ Hunt complete for Google. Found 3 opportunities.
```

**Vercel Logs:**
```bash
vercel logs
# Shows API route execution logs
# Helps debug production issues
```

**Supabase Logs:**
- Go to Supabase dashboard
- Check Query Editor for INSERT/UPDATE operations
- Verify `last_hunted` column being updated

### Monitor API Costs

**Firecrawl:**
- Track API calls: 3 per company
- Free tier limit: Varies (check dashboard)

**Gemini:**
- Track API calls: 3 per company  
- Free tier: 15 requests/minute
- Paid: Check your plan

**Upstash Redis:**
- Rate limit operations: ~2 per hunt
- Check console for usage stats

## ✅ Final Validation Checklist

- [ ] Manual Hunt button visible and clickable
- [ ] Loading toast appears immediately
- [ ] Success toast shows after ~50 seconds
- [ ] Bento Grid updates without refresh
- [ ] New challenges appear in cards
- [ ] No duplicate challenges in database
- [ ] GitHub Actions workflow triggers successfully
- [ ] API endpoint returns 200 with correct schema
- [ ] Rate limiting works (4s delays between companies)
- [ ] Error handling shows proper toast messages
- [ ] Realtime updates appear in real-time
- [ ] Multiple simultaneous hunts handled correctly
- [ ] Performance meets expectations (~50s for 13 companies)

## 🐛 Troubleshooting

If any step fails, check:

1. **API Keys**: Verify all keys in `.env` are valid
2. **Network**: Check internet connection
3. **Database**: Verify Supabase connection
4. **Realtime**: Check Realtime is enabled for `challenges` table
5. **Logs**: Check browser console and Vercel logs
6. **Rate Limits**: Wait 60 seconds if Gemini is rate limited

---

**Happy testing! Report issues to the team.** 🎯
