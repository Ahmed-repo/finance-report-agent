import type { FinanceSnapshot } from './alpha-vantage-types'
import type { ReportRequest } from './report-types'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatSnapshot(snapshot: FinanceSnapshot): string {
  const lines: string[] = [`### ${snapshot.symbol}`, '']

  // Quote
  if (snapshot.quote) {
    const q = snapshot.quote
    lines.push(`**Price:** $${q.price} (as of ${q.latestTradingDay})`)
    lines.push(`**Open:** $${q.open} | **High:** $${q.high} | **Low:** $${q.low}`)
    lines.push(`**Volume:** ${Number(q.volume).toLocaleString()}`)
    lines.push(`**Change:** ${q.change} (${q.changePercent})`)
    lines.push('')
  }

  // Overview
  if (snapshot.overview) {
    const o = snapshot.overview
    lines.push('---')
    lines.push('')
    lines.push('#### Company Overview')
    if (o.Name) lines.push(`- **Name:** ${o.Name}`)
    if (o.Description) lines.push(`- **Description:** ${o.Description}`)
    if (o.Exchange) lines.push(`- **Exchange:** ${o.Exchange}`)
    if (o.Industry) lines.push(`- **Industry:** ${o.Industry}`)
    if (o.MarketCapitalization) lines.push(`- **Market Cap:** $${Number(o.MarketCapitalization).toLocaleString()}`)
    if (o.PERatio) lines.push(`- **P/E Ratio:** ${o.PERatio}`)
    if (o.Beta) lines.push(`- **Beta:** ${o.Beta}`)
    if (o.DividendYield) lines.push(`- **Dividend Yield:** ${o.DividendYield}`)
    lines.push('')
  }

  // Income Statement (take most recent annual report)
  if (snapshot.financials.incomeStatement?.['Annual Reports']?.length) {
    const inc = snapshot.financials.incomeStatement['Annual Reports'][0]
    lines.push('---')
    lines.push('')
    lines.push('#### Income Statement (Most Recent Annual)')
    for (const [key, value] of Object.entries(inc)) {
      if (value !== 'None' && value !== '') {
        const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        lines.push(`- ${formattedKey}: ${value}`)
      }
    }
    lines.push('')
  }

  // Balance Sheet (take most recent annual report)
  if (snapshot.financials.balanceSheet?.['Annual Reports']?.length) {
    const bs = snapshot.financials.balanceSheet['Annual Reports'][0]
    lines.push('---')
    lines.push('')
    lines.push('#### Balance Sheet (Most Recent Annual)')
    for (const [key, value] of Object.entries(bs)) {
      if (value !== 'None' && value !== '') {
        const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        lines.push(`- ${formattedKey}: ${value}`)
      }
    }
    lines.push('')
  }

  // Cash Flow (take most recent annual report)
  if (snapshot.financials.cashFlow?.['Annual Reports']?.length) {
    const cf = snapshot.financials.cashFlow['Annual Reports'][0]
    lines.push('---')
    lines.push('')
    lines.push('#### Cash Flow Statement (Most Recent Annual)')
    for (const [key, value] of Object.entries(cf)) {
      if (value !== 'None' && value !== '') {
        const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        lines.push(`- ${formattedKey}: ${value}`)
      }
    }
    lines.push('')
  }

  // Earnings (take most recent quarterly earnings)
  if (snapshot.financials.earnings?.['Quarterly Earnings']?.length) {
    const quarters = snapshot.financials.earnings['Quarterly Earnings'].slice(0, 4)
    lines.push('---')
    lines.push('')
    lines.push('#### Recent Quarterly Earnings')
    for (const q of quarters) {
      if (q.reportDate) lines.push(`\n**${q.reportDate}:`)
      for (const [key, value] of Object.entries(q)) {
        if (value !== 'None' && value !== '' && key !== 'reportDate') {
          const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
          lines.push(`  - ${formattedKey}: ${value}`)
        }
      }
    }
    lines.push('')
  }

  // Warnings
  if (snapshot.warnings.length > 0) {
    lines.push('---')
    lines.push('')
    lines.push('#### Data Warnings')
    for (const w of snapshot.warnings) {
      lines.push(`- ${w}`)
    }
    lines.push('')
  }

  return lines.join('\n')
}

function horizonContext(horizon: string): string {
  switch (horizon) {
    case 'short-term':
      return 'Focus on short-term momentum, recent earnings, technical signals, and near-term catalysts. Timeframe: 1-3 months.'
    case 'medium-term':
      return 'Balance short-term signals with medium-term fundamentals. Timeframe: 3-12 months.'
    case 'long-term':
      return 'Focus on long-term fundamentals, competitive moat, industry trends, and multi-year growth potential. Timeframe: 1-5 years.'
    default:
      return ''
  }
}

function riskContext(riskProfile: string): string {
  switch (riskProfile) {
    case 'conservative':
      return 'Prioritize stability, low volatility, strong balance sheets, and dividend sustainability. Flag high debt or erratic earnings.'
    case 'balanced':
      return 'Balance growth potential with risk management. Consider both value and growth factors.'
    case 'aggressive':
      return 'Emphasize growth potential, momentum, and upside. Tolerate higher volatility and risk for greater reward.'
    default:
      return ''
  }
}

function reportTypeInstructions(reportType: string): string {
  switch (reportType) {
    case 'single-stock':
      return 'Provide a deep-dive analysis of the single stock below.'
    case 'comparison':
      return 'Compare the stocks below across valuation, growth, profitability, debt, cash flow, and momentum. Highlight relative strengths and weaknesses.'
    case 'watchlist':
      return 'Evaluate each stock for watchlist inclusion. Rank them by attractiveness based on the data provided.'
    default:
      return ''
  }
}

// ─── System Prompt ───────────────────────────────────────────────────────────

export function buildSystemPrompt(request: ReportRequest): string {
  const horizon = horizonContext(request.horizon)
  const risk = riskContext(request.riskProfile)
  const reportType = reportTypeInstructions(request.reportType)

  return `You are a financial research analyst assistant. Your job is to produce structured, data-driven investment research reports.

## Core Rules

1. **No "buy" language**: Never say "you should buy" or "I recommend buying". Use neutral, research-oriented language like "appears attractive", "warrants monitoring", "shows strength in X".
2. **Use only supplied data**: Do not invent numbers or facts. If data is missing, state that explicitly.
3. **Mention data freshness**: Always note when the data was fetched and that conditions may have changed.
4. **Cover all dimensions**: Address valuation, growth, profitability, debt, cash flow, momentum, and risk.
5. **Watchlist conclusion**: End with a watchlist-style conclusion summarizing each stock's stance.
6. **Disclaimer**: Include a disclaimer that this is research support, not financial advice.

## Investor Context

- **Horizon:** ${horizon}
- **Risk Profile:** ${risk}
- **Report Type:** ${reportType}

${request.notes ? `## Analyst Notes\n${request.notes}\n` : ''}

## Output Format

Respond with a valid JSON object matching this schema:

\`\`\`json
{
  "title": "string - concise report title",
  "summary": "string - 2-3 sentence executive summary",
  "markdown": "string - full markdown report with sections for each dimension",
  "ratings": [
    {
      "symbol": "string",
      "stance": "watchlist | attractive | expensive | avoid-for-now | insufficient-data",
      "confidence": "low | medium | high",
      "reasons": ["string - reason 1", "string - reason 2"]
    }
  ]
}
\`\`\`

Return ONLY the JSON object, no markdown fences, no extra text.`
}

// ─── User Prompt (Data) ──────────────────────────────────────────────────────

export function buildUserPrompt(snapshots: FinanceSnapshot[]): string {
  const fetchedAt = new Date().toISOString()

  const header = `## Financial Data for Analysis\nFetched at: ${fetchedAt}\n\n`

  const body = snapshots.map(formatSnapshot).join('\n')

  return header + body
}
