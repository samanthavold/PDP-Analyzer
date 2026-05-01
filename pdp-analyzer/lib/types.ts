export interface PageScores {
  schema_depth: number
  ai_retrievability: number
  content_quality: number
  trust_authority: number
  title_semantic: number
}

export interface TargetPage {
  name: string
  url: string
  title: string
  meta_desc: string
  h1: string
  schema_types: string[]
  schema_count: number
  has_faq_schema: boolean
  faq_question_count: number
  has_aggregate_rating: boolean
  rating_value: string | null
  review_count: string | null
  has_breadcrumb: boolean
  has_video_schema: boolean
  word_count_approx: number
  has_editorial_content: boolean
  has_comparison_links: boolean
  has_usecase_framing: boolean
  scores: PageScores
  total: number
  title_assessment: string
  meta_assessment: string
  content_assessment: string
  schema_missing: string[]
  key_strengths: string[]
  key_weaknesses: string[]
}

export interface CompetitorPage extends Omit<TargetPage, 'title_assessment' | 'meta_assessment' | 'content_assessment' | 'schema_missing' | 'key_strengths' | 'key_weaknesses'> {
  standout_strength: string
}

export interface Gap {
  name: string
  impact: 'CRITICAL' | 'HIGH' | 'MEDIUM'
  why: string
}

export interface Recommendation {
  rank: number
  impact: 'CRITICAL' | 'HIGH' | 'MEDIUM'
  effort: 'Quick Win' | 'Medium' | 'Investment'
  title: string
  detail: string
}

export interface Benchmark {
  target_total: number
  avg_competitor: number
  best_competitor: string
  best_score: number
  gap_to_leader: number
}

export interface AnalysisResult {
  product_name: string
  analysis_date: string
  target: TargetPage
  competitors: CompetitorPage[]
  gaps: Gap[]
  recommendations: Recommendation[]
  headline_finding: string
  benchmark: Benchmark
}

export interface AnalysisRequest {
  targetUrl: string
  competitorUrls: string[]
  productName: string
  context: string
  passcode?: string
}
