# Finance Report Agent Plan

## Summary

Build a new TanStack Start app in `C:\Users\Ahmed\Projects\finance-report-agent` that displays investment research reports and includes the actual finance data tool. The app will connect to the local llama.cpp OpenAI-compatible server at `http://localhost:8033/v1`, use Alpha Vantage for finance data, and generate Markdown reports with clear citations, timestamps, and risk notes.

This is an investment research/reporting tool, not an automatic trading or financial-advice system. Every report must show source data and include a short disclaimer.

References:

- TanStack Start app target: existing local stack pattern from `C:\Users\Ahmed\Projects\demo`
- Open WebUI/OpenAI-compatible local server concept: https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible
- Alpha Vantage API docs: https://www.alphavantage.co/documentation/

## Key Changes

Create a new TanStack Start app with these main routes:

- `/` dashboard with ticker input, saved reports, recent reports, and model/API status.
- `/reports` list view with filters for ticker, date, rating, and report type.
- `/reports/$reportId` detailed report view with Markdown rendering, score cards, source data, and raw JSON toggle.
- `/tools/finance` tool test page where the user can call Alpha Vantage endpoints directly and inspect returned data.
- `/settings` for API keys, local LLM base URL, model name, default report profile, and risk preferences.

Use these app technologies:

- TanStack Start + React + TypeScript.
- Tailwind CSS for styling.
- Zod for request/response validation.
- Server functions or API routes for finance data fetching and local LLM calls.
- Local file storage for v1 reports, using JSON files under `data/reports/`.
- Environment variables for secrets, never hardcode API keys.

Required environment variables:

```env
ALPHA_VANTAGE_API_KEY=your_key_here
LOCAL_LLM_BASE_URL=http://localhost:8033/v1
LOCAL_LLM_MODEL=local-qwen
REPORT_STORAGE_DIR=./data/reports
```

## Finance Tool

Implement an internal finance tool module that wraps Alpha Vantage with typed functions.

Required tool functions:

- `getCompanyOverview(symbol)` using Alpha Vantage `OVERVIEW`.
- `getGlobalQuote(symbol)` using `GLOBAL_QUOTE`.
- `getDailyTimeSeries(symbol)` using daily adjusted or daily time series.
- `getIncomeStatement(symbol)` using `INCOME_STATEMENT`.
- `getBalanceSheet(symbol)` using `BALANCE_SHEET`.
- `getCashFlow(symbol)` using `CASH_FLOW`.
- `getEarnings(symbol)` using `EARNINGS`.
- `getTopGainersLosers()` using `TOP_GAINERS_LOSERS`.

Normalize all responses into one internal shape:

```ts
type FinanceSnapshot = {
  symbol: string
  fetchedAt: string
  provider: 'alpha-vantage'
  quote: QuoteData | null
  overview: CompanyOverview | null
  financials: {
    incomeStatement: unknown | null
    balanceSheet: unknown | null
    cashFlow: unknown | null
    earnings: unknown | null
  }
  warnings: string[]
  raw: Record<string, unknown>
}
```

Handle Alpha Vantage rate limits and missing data:

- If the API returns a rate-limit message, show a visible warning in the UI.
- Cache each symbol snapshot for at least 15 minutes.
- Store raw provider responses with the report for auditability.
- Never let the LLM invent missing numbers; missing data must be shown as `Unavailable`.

## Report Generation

Implement a report generator that does deterministic data gathering first, then sends a structured prompt to the local LLM.

Report request shape:

```ts
type ReportRequest = {
  symbols: string[]
  reportType: 'single-stock' | 'comparison' | 'watchlist'
  horizon: 'short-term' | 'medium-term' | 'long-term'
  riskProfile: 'conservative' | 'balanced' | 'aggressive'
  notes?: string
}
```

Report output shape:

```ts
type InvestmentReport = {
  id: string
  createdAt: string
  symbols: string[]
  reportType: string
  horizon: string
  riskProfile: string
  title: string
  summary: string
  markdown: string
  ratings: Array<{
    symbol: string
    stance: 'watchlist' | 'attractive' | 'expensive' | 'avoid-for-now' | 'insufficient-data'
    confidence: 'low' | 'medium' | 'high'
    reasons: string[]
  }>
  sources: Array<{
    provider: string
    endpoint: string
    symbol?: string
    fetchedAt: string
  }>
  rawSnapshots: FinanceSnapshot[]
}
```

The LLM prompt must require:

- No direct “you should buy” language.
- Use only supplied data.
- Mention data freshness.
- Explain valuation, growth, profitability, debt, cash flow, momentum, and risk.
- End with a watchlist-style conclusion.
- Include a disclaimer that this is research support, not financial advice.

## UI Requirements

Design the app as a practical research dashboard, not a marketing page.

Dashboard must include:

- Ticker input supporting comma-separated symbols like `MSFT,NVDA,AMD`.
- Report type selector.
- Risk profile selector.
- Horizon selector.
- Generate report button.
- Status panel for Alpha Vantage key, local LLM availability, and last report generation.

Report detail page must include:

- Top summary cards for stance, confidence, price, market cap, P/E, revenue growth, and free cash flow when available.
- Markdown report viewer.
- Per-symbol rating table.
- Source/timestamp section.
- Raw data accordion.
- Copy Markdown button.
- Export Markdown button.

Tool page must include:

- Symbol input.
- Buttons for quote, overview, financials, earnings, and full snapshot.
- JSON viewer for raw and normalized output.
- Error/rate-limit display.

## Implementation Steps

1. Scaffold a new TanStack Start app in `C:\Users\Ahmed\Projects\finance-report-agent`.
2. Add Tailwind, Zod, Markdown rendering, and basic test tooling.
3. Create environment config validation for `ALPHA_VANTAGE_API_KEY`, `LOCAL_LLM_BASE_URL`, `LOCAL_LLM_MODEL`, and `REPORT_STORAGE_DIR`.
4. Implement the Alpha Vantage finance tool module with validation, normalization, caching, and clear error messages.
5. Implement the local LLM client using OpenAI-compatible `/chat/completions`.
6. Implement report generation flow: validate request, fetch finance snapshots, build prompt, call local LLM, validate result, save report JSON.
7. Build dashboard, report list, report detail, finance tool, and settings pages.
8. Add loading states, API error states, rate-limit warnings, and empty states.
9. Add tests for finance normalization, report request validation, report persistence, and LLM prompt construction.
10. Add README instructions for running local llama.cpp, setting Alpha Vantage key, starting the app, and generating the first report.

## Test Plan

Run these checks before considering the app complete:

- `npm run build` succeeds.
- `npm run test` succeeds.
- With no `ALPHA_VANTAGE_API_KEY`, settings page and tool page show a clear setup error.
- With llama.cpp offline, report generation blocks with a clear local LLM error.
- With a valid key and local LLM running, generating a single-stock report for `MSFT` creates and displays a saved report.
- A comparison report for `MSFT,NVDA,AMD` shows all symbols, source timestamps, and ratings.
- Alpha Vantage rate-limit responses are shown as warnings and do not produce fake report data.
- Refreshing `/reports/$reportId` reloads the saved report from disk.
- Export Markdown produces the same Markdown shown in the report viewer.

## Assumptions

- Build a new app in `C:\Users\Ahmed\Projects\finance-report-agent`.
- Use Alpha Vantage as the first finance provider.
- Use the local llama.cpp server at `http://localhost:8033/v1`.
- Use JSON file storage for v1 instead of a database.
- Reports are research summaries only and must not present themselves as personalized financial advice.
- No brokerage integration, no live trading, and no portfolio account connection in v1.
