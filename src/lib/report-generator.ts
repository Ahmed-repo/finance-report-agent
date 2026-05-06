import crypto from 'node:crypto'
import type { FinanceSnapshot } from './alpha-vantage-types'
import { getFinanceSnapshot } from './alpha-vantage'
import { chatCompletion, type LLMResponse } from './llm-client'
import { buildSystemPrompt, buildUserPrompt } from './prompt-builder'
import {
  ReportRequestSchema,
  InvestmentReportSchema,
  RatingSchema,
  type ReportRequest,
  type InvestmentReport,
  type LLMParsedResponse,
} from './report-types'
import { saveReport } from './report-storage'

// ─── Validation ──────────────────────────────────────────────────────────────

export function validateRequest(input: unknown): ReportRequest {
  return ReportRequestSchema.parse(input)
}

// ─── Data Fetching ───────────────────────────────────────────────────────────

export async function fetchSnapshots(symbols: string[]): Promise<FinanceSnapshot[]> {
  const snapshots = await Promise.allSettled(
    symbols.map((symbol) => getFinanceSnapshot(symbol))
  )

  const results: FinanceSnapshot[] = []
  for (const s of snapshots) {
    if (s.status === 'fulfilled') {
      results.push(s.value)
    } else {
      console.error(`Failed to fetch snapshot: ${s.reason}`)
    }
  }

  return results
}

// ─── LLM Interaction ────────────────────────────────────────────────────────

export async function generateWithLLM(
  request: ReportRequest,
  snapshots: FinanceSnapshot[]
): Promise<LLMResponse> {
  const systemPrompt = buildSystemPrompt(request)
  const userPrompt = buildUserPrompt(snapshots)

  return chatCompletion([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ])
}

// ─── Response Parsing ────────────────────────────────────────────────────────

export function parseLLMResponse(content: string): LLMParsedResponse {
  // Strip markdown fences if present
  const stripped = content.replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim()

  try {
    return JSON.parse(stripped) as LLMParsedResponse
  } catch {
    // Try to find JSON in the response
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]) as LLMParsedResponse
    }
    throw new Error('Failed to parse LLM response as JSON')
  }
}

// ─── Source Collection ───────────────────────────────────────────────────────

function buildSources(snapshots: FinanceSnapshot[]): InvestmentReport['sources'] {
  const sources: InvestmentReport['sources'] = []
  const fetchedAt = new Date().toISOString()

  for (const snap of snapshots) {
    sources.push({ provider: 'alpha-vantage', endpoint: 'GLOBAL_QUOTE', symbol: snap.symbol, fetchedAt })
    if (snap.overview) sources.push({ provider: 'alpha-vantage', endpoint: 'OVERVIEW', symbol: snap.symbol, fetchedAt })
    if (snap.financials.incomeStatement)
      sources.push({ provider: 'alpha-vantage', endpoint: 'INCOME_STATEMENT', symbol: snap.symbol, fetchedAt })
    if (snap.financials.balanceSheet)
      sources.push({ provider: 'alpha-vantage', endpoint: 'BALANCE_SHEET', symbol: snap.symbol, fetchedAt })
    if (snap.financials.cashFlow)
      sources.push({ provider: 'alpha-vantage', endpoint: 'CASH_FLOW', symbol: snap.symbol, fetchedAt })
    if (snap.financials.earnings)
      sources.push({ provider: 'alpha-vantage', endpoint: 'EARNINGS', symbol: snap.symbol, fetchedAt })
  }

  return sources
}

// ─── Warning Collection ──────────────────────────────────────────────────────

function collectWarnings(snapshots: FinanceSnapshot[], requestedSymbols: string[]): string[] {
  const warnings: string[] = []

  // Collect per-snapshot warnings
  for (const snap of snapshots) {
    for (const w of snap.warnings) {
      warnings.push(`[${snap.symbol}] ${w}`)
    }
  }

  // Check for missing symbols (symbols requested but not in snapshots)
  const fetchedSymbols = new Set(snapshots.map((s) => s.symbol))
  for (const symbol of requestedSymbols) {
    if (!fetchedSymbols.has(symbol)) {
      warnings.push(`Failed to fetch data for ${symbol}`)
    }
  }

  return warnings
}

// ─── Main Generation Flow ────────────────────────────────────────────────────

export async function generateReport(input: unknown): Promise<InvestmentReport> {
  // 1. Validate request
  const request = validateRequest(input)

  // 2. Fetch finance snapshots for all symbols
  const snapshots = await fetchSnapshots(request.symbols)

  if (snapshots.length === 0) {
    throw new Error('Failed to fetch financial data for all symbols')
  }

  // 3. Generate report with LLM
  const llmResponse = await generateWithLLM(request, snapshots)

  if (!llmResponse.success) {
    throw new Error(`LLM generation failed: ${llmResponse.error}`)
  }

  // 4. Parse LLM response
  const parsed = parseLLMResponse(llmResponse.content)

  // 5. Collect warnings from snapshots
  const warnings = collectWarnings(snapshots, request.symbols)

  // 6. Build report object
  const report: InvestmentReport = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    symbols: request.symbols,
    reportType: request.reportType,
    horizon: request.horizon,
    riskProfile: request.riskProfile,
    title: parsed.title,
    summary: parsed.summary,
    markdown: parsed.markdown,
    ratings: parsed.ratings.map((r) => RatingSchema.parse(r)),
    sources: buildSources(snapshots),
    rawSnapshots: snapshots,
    warnings: warnings.length > 0 ? warnings : undefined,
  }

  // 6. Validate report schema
  InvestmentReportSchema.parse(report)

  // 7. Save to disk
  saveReport(report)

  return report
}
