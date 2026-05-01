import { useState, useRef, useCallback } from 'react'
import type { AnalysisResult, AnalysisRequest, Gap, Recommendation } from '@/lib/types'

// ─── Design tokens ────────────────────────────────────────────────────────────
const T = {
  purple:  '#7756FF',
  purpleL: '#EDE9FF',
  lav:     '#AFAAF9',
  lime:    '#E3FF43',
  dark:    '#2B2A29',
  gray:    '#6B7280',
  lgray:   '#F3F4F6',
  border:  '#E5E7EB',
  white:   '#FFFFFF',
  offwhite:'#F5F5F5',
  red:     '#DC2626',
  redL:    '#FEE2E2',
  amber:   '#D97706',
  amberL:  '#FEF3C7',
  green:   '#059669',
  greenL:  '#D1FAE5',
  text:    '#111827',
  muted:   '#6B7280',
}

// ─── Score helpers ────────────────────────────────────────────────────────────
const sc = (s: number) => s >= 8 ? T.green : s >= 5 ? T.amber : T.red
const scBg = (s: number) => s >= 8 ? T.greenL : s >= 5 ? T.amberL : T.redL
const impactC = (i: string) => i === 'CRITICAL' ? T.red : i === 'HIGH' ? T.amber : T.purple
const impactBg = (i: string) => i === 'CRITICAL' ? T.redL : i === 'HIGH' ? T.amberL : T.purpleL
const effortC = (e: string) => e?.includes('Quick') ? T.green : e?.includes('Invest') ? T.red : T.amber
const effortBg = (e: string) => e?.includes('Quick') ? T.greenL : e?.includes('Invest') ? T.redL : T.amberL

const DIMS = [
  { key: 'schema_depth',     short: 'Schema',    label: 'Schema Depth' },
  { key: 'ai_retrievability',short: 'AI Reach',  label: 'AI Retrievability' },
  { key: 'content_quality',  short: 'Content',   label: 'Content Quality' },
  { key: 'trust_authority',  short: 'Trust',     label: 'Trust & Authority' },
  { key: 'title_semantic',   short: 'Title',     label: 'Title / Semantic' },
] as const

// ─── Small UI components ──────────────────────────────────────────────────────
const Badge = ({ text, color, bg }: { text: string; color: string; bg: string }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', padding: '2px 8px',
    borderRadius: 4, fontSize: 10, fontWeight: 700, letterSpacing: '.06em',
    textTransform: 'uppercase' as const, background: bg, color, flexShrink: 0,
  }}>{text}</span>
)

const ImpactBadge = ({ impact }: { impact: string }) => (
  <Badge text={impact} color={impactC(impact)} bg={impactBg(impact)} />
)
const EffortBadge = ({ effort }: { effort: string }) => (
  <Badge text={effort} color={effortC(effort)} bg={effortBg(effort)} />
)

const BoolPill = ({ val, label }: { val: boolean; label: string }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', gap: 4,
    padding: '3px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600,
    background: val ? T.greenL : T.redL, color: val ? T.green : T.red,
  }}>
    <span style={{ fontSize: 12, lineHeight: 1 }}>{val ? '✓' : '✗'}</span> {label}
  </span>
)

const ScoreBar = ({ score, compact = false }: { score: number; compact?: boolean }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: compact ? 5 : 8 }}>
    <div style={{ flex: 1, height: compact ? 4 : 5, background: T.border, borderRadius: 3, overflow: 'hidden', minWidth: compact ? 40 : 60 }}>
      <div style={{ width: `${score * 10}%`, height: '100%', background: sc(score), borderRadius: 3, transition: 'width .6s ease' }} />
    </div>
    <span style={{ fontSize: compact ? 12 : 13, fontWeight: 700, color: sc(score), minWidth: 18, textAlign: 'right' as const }}>{score}</span>
  </div>
)

const Stat = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <div style={{ background: T.white, borderRadius: 10, padding: '12px 14px', border: `1px solid ${T.border}` }}>
    <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.07em', textTransform: 'uppercase' as const, color: T.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontSize: 22, fontWeight: 700, color: color || T.text, lineHeight: 1 }}>{value}</div>
  </div>
)

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' as const, color: T.muted, marginBottom: 10, paddingBottom: 6, borderBottom: `1px solid ${T.border}` }}>
    {children}
  </div>
)

// ─── URL input row ────────────────────────────────────────────────────────────
const UrlRow = ({ label, value, onChange, onRemove, placeholder, accent }: {
  label: string; value: string; onChange: (v: string) => void;
  onRemove?: () => void; placeholder?: string; accent?: boolean
}) => (
  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
    <div style={{
      flexShrink: 0, fontSize: 10, fontWeight: 700, letterSpacing: '.06em',
      textTransform: 'uppercase' as const, color: accent ? T.purple : T.muted,
      width: 64, textAlign: 'right' as const,
    }}>{label}</div>
    <input
      type="url"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder || 'https://...'}
      style={{
        flex: 1, padding: '9px 12px', fontSize: 13, fontFamily: 'inherit',
        border: `1.5px solid ${accent ? T.purple : T.border}`,
        borderRadius: 8, background: accent ? '#FAFAFE' : T.white,
        color: T.text, outline: 'none', transition: 'border-color .15s',
      }}
      onFocus={e => { e.target.style.borderColor = T.purple }}
      onBlur={e => { e.target.style.borderColor = accent ? T.purple : T.border }}
    />
    {onRemove && (
      <button
        onClick={onRemove}
        style={{ padding: '8px 10px', border: `1px solid ${T.border}`, borderRadius: 7, background: 'none', cursor: 'pointer', fontSize: 14, color: T.muted, lineHeight: 1 }}
      >×</button>
    )}
  </div>
)

// ─── Main component ───────────────────────────────────────────────────────────
type View = 'input' | 'loading' | 'results'
type TabKey = 'scorecard' | 'schema' | 'content' | 'gaps' | 'recs'

export default function Home() {
  // Input state
  const [targetUrl, setTargetUrl]       = useState('')
  const [compUrls, setCompUrls]         = useState(['', ''])
  const [productName, setProductName]   = useState('')
  const [context, setContext]           = useState('')
  const [passcode, setPasscode]         = useState('')
  const needsPasscode                   = false // set to true if NEXT_PUBLIC_PASSCODE_REQUIRED=true

  // App state
  const [view, setView]           = useState<View>('input')
  const [progress, setProgress]   = useState(0)
  const [statusLines, setStatus]  = useState<string[]>([])
  const [error, setError]         = useState('')
  const [results, setResults]     = useState<AnalysisResult | null>(null)
  const [activeTab, setActiveTab] = useState<TabKey>('scorecard')
  const logRef = useRef<HTMLDivElement>(null)

  const log = (msg: string) => {
    setStatus(prev => [...prev, `${new Date().toLocaleTimeString('en-US', { hour12: false })}  ${msg}`])
    requestAnimationFrame(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight })
  }

  const addComp = () => { if (compUrls.length < 6) setCompUrls(p => [...p, '']) }
  const removeComp = (i: number) => setCompUrls(p => p.filter((_, j) => j !== i))
  const setComp = (i: number, v: string) => setCompUrls(p => p.map((u, j) => j === i ? v : u))

  const run = useCallback(async () => {
    const validComps = compUrls.filter(u => u.trim())
    if (!targetUrl.trim()) { setError('Please enter your target PDP URL.'); return }
    if (!validComps.length) { setError('Please enter at least one competitor URL.'); return }

    setError('')
    setView('loading')
    setProgress(5)
    setStatus([])
    setResults(null)

    log('Initializing analysis...')
    log(`Target: ${targetUrl.trim()}`)
    validComps.forEach((u, i) => log(`Competitor ${i + 1}: ${u.trim()}`))
    log('Claude is fetching each page via web search — this takes 60–120 seconds...')

    const timer = setInterval(() => {
      setProgress(p => p < 88 ? p + Math.random() * 3 : p)
    }, 2000)

    try {
      const body: AnalysisRequest = { targetUrl: targetUrl.trim(), competitorUrls: validComps, productName, context, passcode }
      const res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()

      clearInterval(timer)

      if (!res.ok || data.error) {
        log(`Error: ${data.error}`)
        setError(data.error || 'Analysis failed')
        setView('input')
        return
      }

      setProgress(100)
      log('Analysis complete ✓')
      setResults(data)
      setTimeout(() => setView('results'), 500)

    } catch (err) {
      clearInterval(timer)
      const msg = err instanceof Error ? err.message : 'Network error'
      log(`Error: ${msg}`)
      setError(msg)
      setView('input')
    }
  }, [targetUrl, compUrls, productName, context, passcode])

  // ─── LOADING VIEW ─────────────────────────────────────────────────────────
  if (view === 'loading') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.offwhite, padding: '2rem' }}>
        <div style={{ width: '100%', maxWidth: 520 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
            <Logo />
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: '-.02em', color: T.text }}>Analyzing Pages</div>
              <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>Fetching each URL via Claude web search</div>
            </div>
          </div>

          {/* Progress bar */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.05em', textTransform: 'uppercase' as const, color: T.muted }}>Progress</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: T.purple }}>{Math.round(progress)}%</span>
            </div>
            <div style={{ height: 6, background: T.border, borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, height: '100%', background: T.purple, borderRadius: 3, transition: 'width .8s ease' }} />
            </div>
          </div>

          {/* Terminal log */}
          <div
            ref={logRef}
            style={{
              background: '#0F172A', borderRadius: 10, padding: '14px 16px',
              minHeight: 180, maxHeight: 260, overflowY: 'auto' as const,
              fontFamily: "'DM Mono', monospace", fontSize: 11.5,
              lineHeight: 1.85, color: '#94A3B8',
            }}
          >
            {statusLines.map((line, i) => (
              <div key={i} style={{ color: i === statusLines.length - 1 ? '#A3E635' : '#94A3B8' }}>{line}</div>
            ))}
            <span style={{ color: '#475569', animation: 'blink 1.2s step-end infinite' }}>▊</span>
          </div>

          <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }`}</style>
        </div>
      </div>
    )
  }

  // ─── RESULTS VIEW ─────────────────────────────────────────────────────────
  if (view === 'results' && results) {
    const { target, competitors, gaps, recommendations, headline_finding, benchmark, product_name, analysis_date } = results
    const allPages = [target, ...competitors].sort((a, b) => b.total - a.total)
    const tabs: { key: TabKey; label: string }[] = [
      { key: 'scorecard', label: 'Scorecard' },
      { key: 'schema',    label: 'Schema' },
      { key: 'content',   label: 'Content & Titles' },
      { key: 'gaps',      label: `Gaps (${gaps.length})` },
      { key: 'recs',      label: `Recommendations (${recommendations.length})` },
    ]

    return (
      <div style={{ minHeight: '100vh', background: T.offwhite }}>
        {/* Top nav */}
        <div style={{ background: T.white, borderBottom: `1px solid ${T.border}`, position: 'sticky' as const, top: 0, zIndex: 100 }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: 16, height: 56 }}>
            <Logo />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-.01em', color: T.text, lineHeight: 1.2 }}>{product_name || productName}</div>
              <div style={{ fontSize: 11, color: T.muted }}>{target.name} vs. {competitors.length} competitor{competitors.length !== 1 ? 's' : ''} · {analysis_date}</div>
            </div>
            <button
              onClick={() => { setView('input'); setResults(null); setActiveTab('scorecard') }}
              style={{ padding: '7px 14px', border: `1px solid ${T.border}`, borderRadius: 8, background: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: T.muted }}
            >New Analysis</button>
          </div>
        </div>

        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '1.5rem 1.5rem 4rem' }}>
          {/* Headline */}
          <div style={{ background: T.purpleL, borderLeft: `4px solid ${T.purple}`, borderRadius: '0 10px 10px 0', padding: '12px 16px', marginBottom: 20, fontSize: 13, fontWeight: 600, color: T.purple, lineHeight: 1.55 }}>
            {headline_finding}
          </div>

          {/* Stat strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
            <Stat label="Target Score" value={`${benchmark.target_total}/50`} color={sc(Math.round(benchmark.target_total / 5))} />
            <Stat label="Avg Competitor" value={`${benchmark.avg_competitor}/50`} color={T.muted} />
            <Stat label="Gap to Leader" value={`−${benchmark.gap_to_leader}`} color={T.red} />
            <Stat label={`Leader: ${benchmark.best_competitor}`} value={`${benchmark.best_score}/50`} color={T.green} />
          </div>

          {/* Tab bar */}
          <div style={{ display: 'flex', gap: 0, borderBottom: `2px solid ${T.border}`, marginBottom: 20, overflowX: 'auto' as const }}>
            {tabs.map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key)} style={{
                padding: '10px 16px', border: 'none', background: 'none', cursor: 'pointer',
                fontSize: 12, fontWeight: 700, letterSpacing: '.03em', whiteSpace: 'nowrap' as const,
                color: activeTab === t.key ? T.purple : T.muted,
                borderBottom: `2px solid ${activeTab === t.key ? T.purple : 'transparent'}`,
                marginBottom: -2,
              }}>{t.label}</button>
            ))}
          </div>

          {/* ── SCORECARD ── */}
          {activeTab === 'scorecard' && (
            <div style={{ background: T.white, borderRadius: 12, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' as const }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' as const, fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: T.dark }}>
                      <th style={{ padding: '10px 14px', textAlign: 'left' as const, fontSize: 10, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase' as const, color: T.offwhite }}>Retailer</th>
                      {DIMS.map(d => (
                        <th key={d.key} style={{ padding: '10px 10px', textAlign: 'center' as const, fontSize: 10, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase' as const, color: T.lav }}>
                          {d.short}
                        </th>
                      ))}
                      <th style={{ padding: '10px 14px', textAlign: 'center' as const, fontSize: 10, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase' as const, color: T.lime }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allPages.map((page, ri) => {
                      const isTarget = page.name === target.name
                      return (
                        <tr key={ri} style={{ background: isTarget ? '#FAFAFE' : ri % 2 === 1 ? '#FAFAFA' : T.white }}>
                          <td style={{
                            padding: '10px 14px', borderBottom: `1px solid ${T.lgray}`,
                            borderLeft: `3px solid ${isTarget ? T.purple : 'transparent'}`,
                            fontWeight: isTarget ? 700 : 400, color: isTarget ? T.purple : T.text,
                          }}>
                            <div>{isTarget ? '⚑ ' : ''}{page.name}</div>
                            {page.url && <div style={{ fontSize: 10, color: T.muted, marginTop: 2, fontWeight: 400 }}>{page.url.replace(/https?:\/\//, '').substring(0, 45)}</div>}
                          </td>
                          {DIMS.map(d => (
                            <td key={d.key} style={{ padding: '10px', borderBottom: `1px solid ${T.lgray}`, textAlign: 'center' as const, minWidth: 100 }}>
                              <ScoreBar score={(page.scores as unknown as Record<string, number>)[d.key] ?? 0} compact />
                            </td>
                          ))}
                          <td style={{ padding: '10px 14px', borderBottom: `1px solid ${T.lgray}`, textAlign: 'center' as const }}>
                            <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 6, background: sc(Math.round(page.total / 5)), color: T.white, fontWeight: 700, fontSize: 13 }}>
                              {page.total}/50
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── SCHEMA AUDIT ── */}
          {activeTab === 'schema' && (
            <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 12 }}>
              {allPages.map((page, i) => {
                const isTarget = page.name === target.name
                return (
                  <div key={i} style={{ background: T.white, borderRadius: 12, border: `1.5px solid ${isTarget ? T.purple : T.border}`, padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {isTarget && <span style={{ fontSize: 16 }}>⚑</span>}
                        <span style={{ fontWeight: 700, fontSize: 14, color: isTarget ? T.purple : T.text }}>{page.name}</span>
                        <span style={{ fontSize: 11, color: T.muted }}>{page.schema_count} types</span>
                      </div>
                      <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 5, background: scBg(page.scores.schema_depth), color: sc(page.scores.schema_depth), fontSize: 12, fontWeight: 700 }}>
                        {page.scores.schema_depth}/10
                      </span>
                    </div>

                    {/* Schema type chips */}
                    <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 5, marginBottom: 10 }}>
                      {page.schema_types.map((t, j) => {
                        const isKey = ['FAQPage','AggregateRating','VideoObject','BreadcrumbList','Product'].includes(t)
                        return (
                          <span key={j} style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600, background: isKey ? T.greenL : T.lgray, color: isKey ? T.green : T.muted }}>
                            {t}
                          </span>
                        )
                      })}
                      {page.schema_types.length === 0 && <span style={{ fontSize: 12, color: T.muted, fontStyle: 'italic' }}>No schema types detected</span>}
                    </div>

                    {/* Boolean signals */}
                    <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 6 }}>
                      <BoolPill val={page.has_faq_schema} label={`FAQ (${page.faq_question_count || 0}q)`} />
                      <BoolPill val={page.has_aggregate_rating} label={page.has_aggregate_rating && page.rating_value ? `${page.rating_value}★ / ${page.review_count || '?'}` : 'AggRating'} />
                      <BoolPill val={page.has_breadcrumb} label="Breadcrumb" />
                      <BoolPill val={page.has_video_schema} label="VideoObject" />
                    </div>

                    {/* Target: show missing */}
                    {isTarget && 'schema_missing' in page && (page as typeof target).schema_missing?.length > 0 && (
                      <div style={{ marginTop: 10, fontSize: 12, color: T.red, fontWeight: 600 }}>
                        Missing high-impact types: {(page as typeof target).schema_missing.join(' · ')}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* ── CONTENT & TITLES ── */}
          {activeTab === 'content' && (
            <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 12 }}>
              {allPages.map((page, i) => {
                const isTarget = page.name === target.name
                const t = page as typeof target
                return (
                  <div key={i} style={{ background: T.white, borderRadius: 12, border: `1.5px solid ${isTarget ? T.purple : T.border}`, padding: '14px 16px' }}>
                    {/* Header row */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                      <span style={{ fontWeight: 700, fontSize: 14, color: isTarget ? T.purple : T.text }}>{isTarget ? '⚑ ' : ''}{page.name}</span>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span style={{ fontSize: 11, color: T.muted }}>Title {page.scores.title_semantic}/10</span>
                        <span style={{ fontSize: 11, color: T.muted }}>Content {page.scores.content_quality}/10</span>
                        <span style={{ fontSize: 11, color: T.muted }}>~{page.word_count_approx?.toLocaleString() || '?'}w</span>
                      </div>
                    </div>

                    {/* Title */}
                    <div style={{ fontStyle: 'italic', fontSize: 13, color: T.text, background: T.lgray, padding: '8px 12px', borderRadius: 7, marginBottom: 8, borderLeft: `3px solid ${isTarget ? T.red : T.green}` }}>
                      "{page.title}"
                    </div>

                    {/* Meta */}
                    {page.meta_desc && (
                      <div style={{ fontSize: 11, color: T.muted, marginBottom: 8, lineHeight: 1.5 }}>
                        <span style={{ fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '.05em', fontSize: 10 }}>Meta: </span>
                        {page.meta_desc.substring(0, 180)}{page.meta_desc.length > 180 ? '...' : ''}
                      </div>
                    )}

                    {/* Assessments / strengths */}
                    {isTarget && t.title_assessment && (
                      <div style={{ fontSize: 12, color: T.red, marginBottom: 4, fontWeight: 600 }}>⚠ {t.title_assessment}</div>
                    )}
                    {isTarget && t.content_assessment && (
                      <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.55 }}>{t.content_assessment}</div>
                    )}
                    {!isTarget && 'standout_strength' in page && (
                      <div style={{ fontSize: 12, color: T.green, fontWeight: 600 }}>✓ {(page as typeof competitors[0]).standout_strength}</div>
                    )}

                    {/* Content signals */}
                    <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: 5, marginTop: 8 }}>
                      <BoolPill val={page.has_editorial_content} label="Editorial content" />
                      <BoolPill val={page.has_comparison_links} label="Comparison links" />
                      <BoolPill val={page.has_usecase_framing} label="Use-case framing" />
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* ── GAPS ── */}
          {activeTab === 'gaps' && (
            <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 8 }}>
              <SectionTitle>Confirmed gaps ranked by AI visibility impact</SectionTitle>
              {gaps.map((g: Gap, i: number) => (
                <div key={i} style={{ display: 'flex', gap: 12, padding: '12px 14px', background: T.white, borderRadius: 10, border: `1px solid ${T.border}`, borderLeft: `3px solid ${impactC(g.impact)}` }}>
                  <div style={{ flexShrink: 0, marginTop: 2 }}>
                    <ImpactBadge impact={g.impact} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 4 }}>{g.name}</div>
                    <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.6 }}>{g.why}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── RECOMMENDATIONS ── */}
          {activeTab === 'recs' && (
            <div>
              <SectionTitle>Recommendations ranked by impact — with effort estimate</SectionTitle>
              <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 8, marginBottom: 28 }}>
                {recommendations.map((r: Recommendation) => (
                  <div key={r.rank} style={{ display: 'flex', gap: 12, padding: '12px 14px', background: T.white, borderRadius: 10, border: `1px solid ${T.border}` }}>
                    <div style={{ width: 26, height: 26, background: T.purple, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: T.white, flexShrink: 0 }}>
                      {r.rank}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 4 }}>{r.title}</div>
                      <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.6, marginBottom: 8 }}>{r.detail}</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <ImpactBadge impact={r.impact} />
                        <EffortBadge effort={r.effort} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Export note */}
              <div style={{ background: T.purpleL, borderRadius: 10, padding: '14px 16px', fontSize: 13, color: T.purple, lineHeight: 1.6 }}>
                <span style={{ fontWeight: 700 }}>Want a PPTX deck?</span> Copy this URL and paste it into Claude with your API results to generate a full Power Digital-branded presentation automatically.
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ─── INPUT VIEW ───────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: T.offwhite, display: 'flex', flexDirection: 'column' as const }}>
      {/* Top bar */}
      <div style={{ background: T.dark, borderBottom: `3px solid ${T.purple}` }}>
        <div style={{ maxWidth: 680, margin: '0 auto', padding: '0 1.5rem', height: 52, display: 'flex', alignItems: 'center', gap: 12 }}>
          <Logo light />
          <div>
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase' as const, color: T.white }}>PDP AI Visibility Analyzer</span>
            <span style={{ fontSize: 11, color: T.lav, marginLeft: 10, letterSpacing: '.03em' }}>Power Digital Marketing</span>
          </div>
        </div>
      </div>

      {/* Form */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '2.5rem 1.5rem' }}>
        <div style={{ width: '100%', maxWidth: 620 }}>

          {/* Hero */}
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-.03em', color: T.text, marginBottom: 6 }}>
              Analyze a PDP for AI Shopping Visibility
            </h1>
            <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6 }}>
              Paste your target page URL and up to 6 competitor URLs. Claude fetches each page, scores all 5 AI visibility dimensions, and outputs a gap analysis with prioritized recommendations.
            </p>
          </div>

          {/* Card */}
          <div style={{ background: T.white, borderRadius: 14, border: `1px solid ${T.border}`, padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,.06)' }}>

            {/* Product + context */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase' as const, color: T.muted, marginBottom: 6 }}>
                  Product Name <span style={{ color: T.red }}>*</span>
                </label>
                <input
                  value={productName}
                  onChange={e => setProductName(e.target.value)}
                  placeholder="e.g. GE Profile PTD7000SNSS"
                  style={{ width: '100%', padding: '9px 12px', fontSize: 13, fontFamily: 'inherit', border: `1.5px solid ${T.border}`, borderRadius: 8, color: T.text, outline: 'none' }}
                  onFocus={e => { e.target.style.borderColor = T.purple }}
                  onBlur={e => { e.target.style.borderColor = T.border }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase' as const, color: T.muted, marginBottom: 6 }}>
                  Context <span style={{ fontSize: 10, color: T.muted, fontWeight: 400, textTransform: 'none' as const, letterSpacing: 0 }}>(optional)</span>
                </label>
                <input
                  value={context}
                  onChange={e => setContext(e.target.value)}
                  placeholder="e.g. luxury appliances, $2k–$4k"
                  style={{ width: '100%', padding: '9px 12px', fontSize: 13, fontFamily: 'inherit', border: `1.5px solid ${T.border}`, borderRadius: 8, color: T.text, outline: 'none' }}
                  onFocus={e => { e.target.style.borderColor = T.purple }}
                  onBlur={e => { e.target.style.borderColor = T.border }}
                />
              </div>
            </div>

            {/* URL inputs */}
            <div style={{ marginBottom: 8 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase' as const, color: T.muted, marginBottom: 10 }}>
                Page URLs <span style={{ color: T.red }}>*</span>
              </label>
              <UrlRow label="Target" value={targetUrl} onChange={setTargetUrl} placeholder="https://yoursite.com/product/..." accent />
              <div style={{ height: 1, background: T.lgray, margin: '10px 0' }} />
              {compUrls.map((url, i) => (
                <UrlRow key={i} label={`Comp ${i + 1}`} value={url} onChange={v => setComp(i, v)} onRemove={compUrls.length > 1 ? () => removeComp(i) : undefined} />
              ))}
            </div>

            {compUrls.length < 6 && (
              <button onClick={addComp} style={{
                width: '100%', padding: '9px', marginBottom: 20,
                border: `1.5px dashed ${T.border}`, borderRadius: 8, background: 'none',
                cursor: 'pointer', fontSize: 12, fontWeight: 600,
                letterSpacing: '.04em', textTransform: 'uppercase' as const, color: T.muted,
              }}>+ Add Competitor URL ({compUrls.length}/6)</button>
            )}

            {/* Passcode (if enabled via env var) */}
            {needsPasscode && (
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase' as const, color: T.muted, marginBottom: 6 }}>Access Code</label>
                <input
                  type="password"
                  value={passcode}
                  onChange={e => setPasscode(e.target.value)}
                  placeholder="Enter access code"
                  style={{ width: '100%', padding: '9px 12px', fontSize: 13, fontFamily: 'inherit', border: `1.5px solid ${T.border}`, borderRadius: 8, color: T.text, outline: 'none' }}
                />
              </div>
            )}

            {/* Error */}
            {error && (
              <div style={{ padding: '10px 12px', borderRadius: 8, background: T.redL, color: T.red, fontSize: 12, fontWeight: 500, marginBottom: 14 }}>
                {error}
              </div>
            )}

            {/* Submit */}
            <button onClick={run} style={{
              width: '100%', padding: '13px', background: T.purple, color: T.white,
              border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 14,
              fontWeight: 700, letterSpacing: '.04em', fontFamily: 'inherit',
              transition: 'opacity .15s',
            }}
              onMouseEnter={e => (e.target as HTMLElement).style.opacity = '.88'}
              onMouseLeave={e => (e.target as HTMLElement).style.opacity = '1'}
            >
              Run AI Visibility Analysis →
            </button>

            <div style={{ marginTop: 12, fontSize: 11, color: T.muted, textAlign: 'center' as const, lineHeight: 1.5 }}>
              Analysis takes 60–120 seconds · Claude fetches each URL via web search · Outputs live dashboard
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Logo component ───────────────────────────────────────────────────────────
function Logo({ light = false }: { light?: boolean }) {
  return (
    <div style={{ width: 34, height: 34, background: T.purple, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
        <rect x="2" y="2" width="7" height="7" rx="1.5" fill={light ? T.lime : 'white'} />
        <rect x="11" y="2" width="7" height="7" rx="1.5" fill="white" opacity=".7" />
        <rect x="2" y="11" width="7" height="7" rx="1.5" fill="white" opacity=".7" />
        <rect x="11" y="11" width="7" height="7" rx="1.5" fill="white" opacity=".4" />
      </svg>
    </div>
  )
}
