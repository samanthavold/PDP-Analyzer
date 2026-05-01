# PDP AI Visibility Analyzer
### Power Digital Marketing — Internal Tool

A production-ready web app that analyzes product detail pages (PDPs) for AI shopping visibility. Paste a target URL and up to 6 competitor URLs — Claude fetches and reads each page, scores 5 AI visibility dimensions, and outputs a live dashboard with prioritized recommendations.

---

## Deploy to Vercel in ~10 minutes

### Prerequisites
- A [Vercel account](https://vercel.com) (free tier works)
- A [GitHub account](https://github.com)
- An Anthropic API key (get one at [console.anthropic.com](https://console.anthropic.com))

---

### Step 1 — Push to GitHub

```bash
# From this project folder:
git init
git add .
git commit -m "Initial commit"

# Create a new repo on github.com, then:
git remote add origin https://github.com/YOUR_ORG/pdp-analyzer.git
git push -u origin main
```

---

### Step 2 — Import to Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Click **"Import Git Repository"**
3. Select your `pdp-analyzer` repo
4. Vercel auto-detects Next.js — no build settings to change
5. **Before clicking Deploy**, expand **"Environment Variables"** and add:

| Variable | Value | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | `sk-ant-api03-...` | Required — your Anthropic API key |
| `ACCESS_PASSCODE` | `powerdigital2025` | Optional — leave blank to disable gating |
| `NEXT_PUBLIC_COMPANY_NAME` | `Power Digital Marketing` | Optional — shown in header |

6. Click **Deploy**

That's it. Vercel gives you a URL like `https://pdp-analyzer-pd.vercel.app`.

---

### Step 3 — Share the URL

Send the URL to any internal team member. No login, no Claude account needed — they just open the URL and go.

If you set `ACCESS_PASSCODE`, share that separately with your team.

---

## Usage

1. **Enter product name** (e.g. "GE Profile PTD7000SNSS Double Wall Oven")
2. **Paste target URL** — the client's product page
3. **Paste up to 6 competitor URLs** — pages to benchmark against
4. Click **Run AI Visibility Analysis**
5. Wait 60–120 seconds while Claude fetches and reads each page
6. Review the live dashboard across 5 tabs:
   - **Scorecard** — all pages ranked across 5 dimensions
   - **Schema** — every JSON-LD type found per page
   - **Content & Titles** — actual titles with specific critique
   - **Gaps** — CRITICAL / HIGH / MEDIUM prioritized gaps
   - **Recommendations** — ranked actions with effort estimates

---

## How it works

```
User enters URLs
      ↓
Browser → POST /api/analyze (your Vercel server)
      ↓
Server-side: Anthropic API called with web_search tool enabled
      ↓
Claude fetches each URL, reads HTML/schema/content
      ↓
Claude returns structured JSON analysis
      ↓
Server validates + returns JSON to browser
      ↓
Browser renders interactive dashboard
```

**The Anthropic API key never touches the browser.** It lives in Vercel's encrypted environment variables and is only used server-side.

---

## What it scores

| Dimension | What Claude measures |
|---|---|
| **Schema Depth** | Richness of JSON-LD: FAQPage, AggregateRating, VideoObject, BreadcrumbList, etc. |
| **AI Retrievability** | FAQ/Q&A presence, structured answers AI can directly cite |
| **Content Quality** | Original narrative vs spec copy, benefit framing, editorial depth |
| **Trust & Authority** | Reviews, ratings, expert content, social proof signals |
| **Title / Semantic** | Keyword completeness, buyer terminology, model/size/feature coverage |

---

## Cost estimation

Each analysis call (1 target + 6 competitors) uses approximately:
- **~5,000–8,000 tokens** output
- **~2,000–4,000 tokens** input
- **7–15 web search calls**

At Claude Sonnet pricing (~$3/M input, $15/M output + $10/1000 searches):
- **~$0.15–0.30 per analysis run**

A team running 5 analyses/day = ~$1.50/day = ~$45/month.

---

## Local development

```bash
# Install dependencies
npm install

# Copy env template
cp .env.example .env.local
# Edit .env.local and add your ANTHROPIC_API_KEY

# Start dev server
npm run dev
# Open http://localhost:3000
```

---

## Upgrading the model

In `pages/api/analyze.ts`, change the model string:

```ts
model: 'claude-sonnet-4-5-20251001',  // current
model: 'claude-opus-4-5-20251001',    // more thorough, slower, more expensive
```

---

## Optional: Custom domain

In Vercel → Project Settings → Domains, add your custom domain:
`pdp-analyzer.powerdigital.com` (requires DNS access)

---

## Troubleshooting

**"Analysis returned no structured data"**
Some pages block automated access (Cloudflare, bot detection). This is normal for ~10% of URLs. Try a different competitor or check that the URL is publicly accessible without JavaScript.

**Analysis times out**
Vercel Hobby plan has a 60-second function limit. Upgrade to Vercel Pro ($20/mo) for 300-second limits, which handles 7-page analyses comfortably.

**"Invalid access code"**
Check that `ACCESS_PASSCODE` in Vercel env vars matches exactly what you're entering.
