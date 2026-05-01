export function buildAnalysisPrompt(
  targetUrl: string,
  competitorUrls: string[],
  productName: string,
  context: string
): string {
  return `
You are an expert in AI search optimization, e-commerce content strategy, and PDP (product detail page) analysis with deep knowledge of how large language models surface and reference products in AI-powered shopping results.

Your task: conduct a comprehensive PDP competitive analysis for the product "${productName || "the product at the target URL"}" by fetching and analyzing these pages using your web_search tool.

TARGET PDP (the client whose page we want to improve):
${targetUrl}

COMPETITOR PDPs (analyze all provided):
${competitorUrls.filter(Boolean).map((u, i) => `${i + 1}. ${u}`).join("\n")}

${context ? `Additional context: ${context}` : ""}

For EACH page (target + all competitors), use web_search to fetch and read the actual page content, then analyze:

1. Page title (exact text)
2. Meta description (exact text)  
3. H1 heading
4. Every JSON-LD @type found in script[type="application/ld+json"] blocks
5. Whether FAQPage schema exists and how many Question nodes
6. Whether AggregateRating schema exists — extract ratingValue and reviewCount
7. Whether BreadcrumbList schema exists
8. Whether VideoObject schema exists
9. Approximate word count of product description content (exclude nav/footer)
10. Original editorial prose vs manufacturer spec copy (qualitative)
11. Presence of buying guide / comparison links on the page
12. Presence of use-case framing ("who is this for", "ideal for", "perfect if")
13. Internal linking to blog/guides from the PDP

Score each page 0–10 on these 5 dimensions:
- schema_depth: richness/completeness of JSON-LD structured data
- ai_retrievability: FAQ/Q&A presence, structured answers AI can directly cite
- content_quality: original narrative, benefit framing, editorial depth beyond spec sheets
- trust_authority: reviews, ratings, expert content, social proof
- title_semantic: keyword completeness, buyer terminology, model/size/feature coverage in title

Return ONLY a single valid JSON object — no markdown fences, no prose before or after:

{
  "product_name": "<detected or provided product name>",
  "analysis_date": "<today YYYY-MM-DD>",
  "target": {
    "name": "<retailer name derived from URL domain>",
    "url": "<url>",
    "title": "<exact page title>",
    "meta_desc": "<exact meta description>",
    "h1": "<h1 text>",
    "schema_types": ["<@type value>"],
    "schema_count": <integer>,
    "has_faq_schema": <boolean>,
    "faq_question_count": <integer>,
    "has_aggregate_rating": <boolean>,
    "rating_value": "<string or null>",
    "review_count": "<string or null>",
    "has_breadcrumb": <boolean>,
    "has_video_schema": <boolean>,
    "word_count_approx": <integer>,
    "has_editorial_content": <boolean>,
    "has_comparison_links": <boolean>,
    "has_usecase_framing": <boolean>,
    "scores": {
      "schema_depth": <0-10>,
      "ai_retrievability": <0-10>,
      "content_quality": <0-10>,
      "trust_authority": <0-10>,
      "title_semantic": <0-10>
    },
    "total": <sum, max 50>,
    "title_assessment": "<1 sentence specific critique — cite the actual title text>",
    "meta_assessment": "<1 sentence specific critique of the meta description>",
    "content_assessment": "<2 sentences assessing editorial quality>",
    "schema_missing": ["<high-impact missing type>"],
    "key_strengths": ["<strength>", "<strength>"],
    "key_weaknesses": ["<weakness>", "<weakness>", "<weakness>"]
  },
  "competitors": [
    {
      "name": "<retailer name from domain>",
      "url": "<url>",
      "title": "<exact title>",
      "meta_desc": "<meta description>",
      "h1": "<h1>",
      "schema_types": ["<type>"],
      "schema_count": <integer>,
      "has_faq_schema": <boolean>,
      "faq_question_count": <integer>,
      "has_aggregate_rating": <boolean>,
      "rating_value": "<string or null>",
      "review_count": "<string or null>",
      "has_breadcrumb": <boolean>,
      "has_video_schema": <boolean>,
      "word_count_approx": <integer>,
      "has_editorial_content": <boolean>,
      "has_comparison_links": <boolean>,
      "has_usecase_framing": <boolean>,
      "scores": {
        "schema_depth": <0-10>,
        "ai_retrievability": <0-10>,
        "content_quality": <0-10>,
        "trust_authority": <0-10>,
        "title_semantic": <0-10>
      },
      "total": <integer>,
      "standout_strength": "<single most important competitive advantage — be specific>"
    }
  ],
  "gaps": [
    {
      "name": "<concise gap name>",
      "impact": "CRITICAL|HIGH|MEDIUM",
      "why": "<2 sentences — specific, cite actual page data found>"
    }
  ],
  "recommendations": [
    {
      "rank": <integer starting 1>,
      "impact": "CRITICAL|HIGH|MEDIUM",
      "effort": "Quick Win|Medium|Investment",
      "title": "<action title>",
      "detail": "<2 sentences — specific, actionable, cite competitor evidence>"
    }
  ],
  "headline_finding": "<1 powerful sentence summarizing the core issue>",
  "benchmark": {
    "target_total": <integer>,
    "avg_competitor": <integer>,
    "best_competitor": "<name>",
    "best_score": <integer>,
    "gap_to_leader": <integer>
  }
}

Rules:
- Include 5–7 gaps, CRITICAL first then HIGH then MEDIUM
- Include 6–8 recommendations, ranked by impact
- Every assessment must cite actual data you found — real titles, real schema types, real review counts
- Do not invent data — if you cannot access a page, say so in the relevant name field
`.trim()
}
