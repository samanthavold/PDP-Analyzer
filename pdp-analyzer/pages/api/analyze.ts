import type { NextApiRequest, NextApiResponse } from 'next'
import Anthropic from '@anthropic-ai/sdk'
import { buildAnalysisPrompt } from '@/lib/analysisPrompt'
import type { AnalysisRequest, AnalysisResult } from '@/lib/types'

// Vercel function timeout — max 300s on Pro, 60s on Hobby
export const config = {
  api: {
    responseLimit: false,
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
  maxDuration: 300,
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<AnalysisResult | { error: string }>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  // ── Passcode gate (optional) ──────────────────────────────────────────────
  const passcode = process.env.ACCESS_PASSCODE
  if (passcode && passcode.trim() !== '') {
    const { passcode: provided } = req.body as AnalysisRequest
    if (!provided || provided.trim() !== passcode.trim()) {
      return res.status(401).json({ error: 'Invalid access code' })
    }
  }

  // ── Validate input ────────────────────────────────────────────────────────
  const { targetUrl, competitorUrls, productName, context } = req.body as AnalysisRequest

  if (!targetUrl?.trim()) {
    return res.status(400).json({ error: 'Target URL is required' })
  }

  const validComps = (competitorUrls || []).filter((u: string) => u?.trim())
  if (validComps.length === 0) {
    return res.status(400).json({ error: 'At least one competitor URL is required' })
  }

  if (validComps.length > 6) {
    return res.status(400).json({ error: 'Maximum 6 competitor URLs allowed' })
  }

  // ── Validate URLs ─────────────────────────────────────────────────────────
  const allUrls = [targetUrl, ...validComps]
  for (const url of allUrls) {
    try {
      const parsed = new URL(url.trim())
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return res.status(400).json({ error: `Invalid URL: ${url}` })
      }
    } catch {
      return res.status(400).json({ error: `Invalid URL format: ${url}` })
    }
  }

  // ── Call Claude with web_search ───────────────────────────────────────────
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'Server configuration error: API key not set' })
  }

  const client = new Anthropic({ apiKey })

  try {
    const prompt = buildAnalysisPrompt(targetUrl.trim(), validComps, productName || '', context || '')

    const message = await client.messages.create({
      model: 'claude-sonnet-4-5-20251001',
      max_tokens: 8000,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tools: [{ type: 'web_search_20250305', name: 'web_search' }] as any,
      messages: [{ role: 'user', content: prompt }],
    })

    // ── Extract JSON from response ────────────────────────────────────────
    const textBlocks = message.content.filter((b) => b.type === 'text')
    let jsonText = ''

    for (const block of textBlocks) {
      if (block.type !== 'text') continue
      const t = block.text || ''
      // Strip potential markdown fences
      const stripped = t.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
      const start = stripped.indexOf('{')
      const end = stripped.lastIndexOf('}')
      if (start !== -1 && end !== -1 && end > start) {
        jsonText = stripped.slice(start, end + 1)
        break
      }
    }

    if (!jsonText) {
      console.error('No JSON found in response. Content:', JSON.stringify(message.content, null, 2))
      return res.status(500).json({
        error: 'Analysis returned no structured data. The pages may have blocked automated access. Please verify the URLs are publicly accessible and try again.',
      })
    }

    const result: AnalysisResult = JSON.parse(jsonText)

    // ── Basic validation ──────────────────────────────────────────────────
    if (!result.target || !result.competitors || !result.gaps || !result.recommendations) {
      return res.status(500).json({ error: 'Incomplete analysis result. Please try again.' })
    }

    return res.status(200).json(result)

  } catch (err: unknown) {
    console.error('Analysis error:', err)

    if (err instanceof SyntaxError) {
      return res.status(500).json({ error: 'Failed to parse analysis result. Please try again.' })
    }

    const message = err instanceof Error ? err.message : 'Unknown error'

    if (message.includes('rate_limit')) {
      return res.status(429).json({ error: 'Rate limit reached. Please wait 60 seconds and try again.' })
    }

    if (message.includes('invalid_api_key') || message.includes('authentication')) {
      return res.status(500).json({ error: 'API key configuration error. Contact your administrator.' })
    }

    return res.status(500).json({ error: `Analysis failed: ${message}` })
  }
}
