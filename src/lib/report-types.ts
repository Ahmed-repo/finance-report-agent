import { z } from 'zod'

// ─── Report Request ──────────────────────────────────────────────────────────

export const ReportRequestSchema = z.object({
  symbols: z.array(z.string().min(1)).min(1),
  reportType: z.enum(['single-stock', 'comparison', 'watchlist']),
  horizon: z.enum(['short-term', 'medium-term', 'long-term']),
  riskProfile: z.enum(['conservative', 'balanced', 'aggressive']),
  notes: z.string().optional(),
})

export type ReportRequest = z.infer<typeof ReportRequestSchema>

// ─── Rating ──────────────────────────────────────────────────────────────────

export const StanceSchema = z.enum([
  'watchlist',
  'attractive',
  'expensive',
  'avoid-for-now',
  'insufficient-data',
])

export const ConfidenceSchema = z.enum(['low', 'medium', 'high'])

export const RatingSchema = z.object({
  symbol: z.string(),
  stance: StanceSchema,
  confidence: ConfidenceSchema,
  reasons: z.array(z.string()),
})

export type Rating = z.infer<typeof RatingSchema>

// ─── Source ──────────────────────────────────────────────────────────────────

export const SourceSchema = z.object({
  provider: z.string(),
  endpoint: z.string(),
  symbol: z.string().optional(),
  fetchedAt: z.string(),
})

export type Source = z.infer<typeof SourceSchema>

// ─── Investment Report ───────────────────────────────────────────────────────

export const InvestmentReportSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  symbols: z.array(z.string()),
  reportType: z.string(),
  horizon: z.string(),
  riskProfile: z.string(),
  title: z.string(),
  summary: z.string(),
  markdown: z.string(),
  ratings: z.array(RatingSchema),
  sources: z.array(SourceSchema),
  rawSnapshots: z.any(), // FinanceSnapshot[] - z.any() to allow arbitrary data and avoid serialization checks
  warnings: z.array(z.string()).optional(), // Rate-limit, freshness, and other warnings collected during generation
})

export type InvestmentReport = z.infer<typeof InvestmentReportSchema>

// ─── LLM Parsed Response ─────────────────────────────────────────────────────

export interface LLMParsedResponse {
  title: string
  summary: string
  markdown: string
  ratings: Rating[]
}
