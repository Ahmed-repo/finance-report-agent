import { envConfig } from './env'
import type {
  CompanyOverview,
  GlobalQuote,
  TimeSeriesDaily,
  IncomeStatement,
  BalanceSheet,
  CashFlow,
  Earnings,
  TopGainersLosers,
  QuoteData,
  FinanceSnapshot,
} from './alpha-vantage-types'
import {
  isAlphaVantageError,
  isAlphaVantageRateLimit,
} from './alpha-vantage-types'

const BASE_URL = 'https://www.alphavantage.co/query'

export interface AlphaVantageResult<T> {
  data: T | null
  error: string | null
  rateLimited: boolean
  raw: Record<string, unknown>
  fetchedAt: string
}

async function fetchAlphaVantage(params: URLSearchParams): Promise<AlphaVantageResult<unknown>> {
  const url = new URL(BASE_URL)
  params.forEach((value, key) => url.searchParams.append(key, value))

  try {
    const response = await fetch(url.toString())

    if (!response.ok) {
      return {
        data: null,
        error: `HTTP ${response.status}: ${response.statusText}`,
        rateLimited: false,
        raw: {},
        fetchedAt: new Date().toISOString(),
      }
    }

    const raw = await response.json()
    const fetchedAt = new Date().toISOString()

    if (isAlphaVantageError(raw)) {
      return {
        data: null,
        error: raw.ErrorMessage,
        rateLimited: false,
        raw,
        fetchedAt,
      }
    }

    if (isAlphaVantageRateLimit(raw)) {
      return {
        data: null,
        error: `Rate limited: ${raw.Note}`,
        rateLimited: true,
        raw,
        fetchedAt,
      }
    }

    return {
      data: raw,
      error: null,
      rateLimited: false,
      raw,
      fetchedAt,
    }
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Unknown error',
      rateLimited: false,
      raw: {},
      fetchedAt: new Date().toISOString(),
    }
  }
}

export async function getCompanyOverview(
  symbol: string,
): Promise<AlphaVantageResult<CompanyOverview>> {
  const params = new URLSearchParams({
    function: 'OVERVIEW',
    symbol,
   apikey: envConfig.ALPHA_VANTAGE_API_KEY,
  })

  const result = await fetchAlphaVantage(params)

  if (result.data && typeof result.data === 'object' && 'Symbol' in result.data) {
    return { ...result, data: result.data as CompanyOverview }
  }

  return { ...result, data: null }
}

export async function getGlobalQuote(
  symbol: string,
): Promise<AlphaVantageResult<GlobalQuote>> {
  const params = new URLSearchParams({
    function: 'GLOBAL_QUOTE',
    symbol,
    apikey: envConfig.ALPHA_VANTAGE_API_KEY,
  })

  const result = await fetchAlphaVantage(params)

  if (result.data && typeof result.data === 'object' && '01. symbol' in result.data) {
    return { ...result, data: result.data as GlobalQuote }
  }

  if (result.data && typeof result.data === 'object') {
    return { ...result, data: result.data as GlobalQuote }
  }

  return { ...result, data: null }
}

export async function getDailyTimeSeries(
  symbol: string,
): Promise<AlphaVantageResult<TimeSeriesDaily>> {
  const params = new URLSearchParams({
    function: 'TIME_SERIES_DAILY',
    symbol,
    outputsize: 'compact',
    apikey: envConfig.ALPHA_VANTAGE_API_KEY,
  })

  const result = await fetchAlphaVantage(params)

  if (result.data && typeof result.data === 'object') {
    const key =
      'Time Series (Daily)' in result.data
        ? 'Time Series (Daily)'
        : Object.keys(result.data).find((k) => k.includes('Time Series'))

    if (key) {
      return { ...result, data: (result.data as Record<string, unknown>)[key] as TimeSeriesDaily }
    }
  }

  return { ...result, data: null }
}

export async function getIncomeStatement(
  symbol: string,
): Promise<AlphaVantageResult<IncomeStatement>> {
  const params = new URLSearchParams({
    function: 'INCOME_STATEMENT',
    symbol,
    apikey: envConfig.ALPHA_VANTAGE_API_KEY,
  })

  const result = await fetchAlphaVantage(params)

  if (result.data && typeof result.data === 'object' && 'Annual Reports' in result.data) {
    return { ...result, data: result.data as IncomeStatement }
  }

  return { ...result, data: null }
}

export async function getBalanceSheet(
  symbol: string,
): Promise<AlphaVantageResult<BalanceSheet>> {
  const params = new URLSearchParams({
    function: 'BALANCE_SHEET',
    symbol,
    apikey: envConfig.ALPHA_VANTAGE_API_KEY,
  })

  const result = await fetchAlphaVantage(params)

  if (result.data && typeof result.data === 'object' && 'Annual Reports' in result.data) {
    return { ...result, data: result.data as BalanceSheet }
  }

  return { ...result, data: null }
}

export async function getCashFlow(
  symbol: string,
): Promise<AlphaVantageResult<CashFlow>> {
  const params = new URLSearchParams({
    function: 'CASH_FLOW',
    symbol,
    apikey: envConfig.ALPHA_VANTAGE_API_KEY,
  })

  const result = await fetchAlphaVantage(params)

  if (result.data && typeof result.data === 'object' && 'Annual Reports' in result.data) {
    return { ...result, data: result.data as CashFlow }
  }

  return { ...result, data: null }
}

export async function getEarnings(
  symbol: string,
): Promise<AlphaVantageResult<Earnings>> {
  const params = new URLSearchParams({
    function: 'EARNINGS',
    symbol,
    apikey: envConfig.ALPHA_VANTAGE_API_KEY,
  })

  const result = await fetchAlphaVantage(params)

  if (
    result.data &&
    typeof result.data === 'object' &&
    'Quarterly Earnings' in result.data
  ) {
    return { ...result, data: result.data as Earnings }
  }

  return { ...result, data: null }
}

export async function getTopGainersLosers(): Promise<
  AlphaVantageResult<TopGainersLosers>
> {
  const params = new URLSearchParams({
    function: 'TOP_GAINERS_LOSERS',
    apikey: envConfig.ALPHA_VANTAGE_API_KEY,
  })

  const result = await fetchAlphaVantage(params)

  if (
    result.data &&
    typeof result.data === 'object' &&
    'Top Gainers' in result.data
  ) {
    return { ...result, data: result.data as TopGainersLosers }
  }

  return { ...result, data: null }
}

// --- Caching layer (15-minute TTL) ---

const snapshotCache = new Map<
  string,
  { snapshot: FinanceSnapshot; timestamp: number }
>()
const CACHE_TTL_MS = 15 * 60 * 1000 // 15 minutes

function getCachedSnapshot(symbol: string): FinanceSnapshot | null {
  const entry = snapshotCache.get(symbol.toUpperCase())
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    snapshotCache.delete(symbol.toUpperCase())
    return null
  }
  return entry.snapshot
}

function setCachedSnapshot(snapshot: FinanceSnapshot): void {
  snapshotCache.set(snapshot.symbol.toUpperCase(), {
    snapshot,
    timestamp: Date.now(),
  })
}

// --- Helper to normalize GlobalQuote -> QuoteData ---

function normalizeQuote(q: GlobalQuote): QuoteData {
  return {
    symbol: q['01. symbol'],
    open: q['02. open'],
    high: q['03. high'],
    low: q['04. low'],
    price: q['05. price'],
    volume: q['06. volume'],
    latestTradingDay: q['07. latest trading day'],
    previousClose: q['08. previous close'],
    change: q['09. change'],
    changePercent: q['10. change percent'],
  }
}

// --- FinanceSnapshot aggregator ---

/**
 * Fetch all data for a single symbol and return a normalized FinanceSnapshot.
 * Uses in-memory cache with 15-minute TTL.
 */
export async function getFinanceSnapshot(symbol: string): Promise<FinanceSnapshot> {
  const upperSymbol = symbol.toUpperCase()

  // Check cache first
  const cached = getCachedSnapshot(upperSymbol)
  if (cached) return cached

  const warnings: string[] = []
  const fetchedAt = new Date().toISOString()
  const raw: Record<string, unknown> = {}

  // Fetch all endpoints in parallel
  const [quoteResult, overviewResult, incomeResult, balanceResult, cashflowResult, earningsResult] =
    await Promise.all([
      getGlobalQuote(upperSymbol),
      getCompanyOverview(upperSymbol),
      getIncomeStatement(upperSymbol),
      getBalanceSheet(upperSymbol),
      getCashFlow(upperSymbol),
      getEarnings(upperSymbol),
    ])

  // Collect warnings from failed endpoints
  if (quoteResult.rateLimited) {
    warnings.push('GLOBAL_QUOTE: Rate limited')
  } else if (quoteResult.error) {
    warnings.push(`GLOBAL_QUOTE: ${quoteResult.error}`)
  }

  if (overviewResult.rateLimited) {
    warnings.push('OVERVIEW: Rate limited')
  } else if (overviewResult.error) {
    warnings.push(`OVERVIEW: ${overviewResult.error}`)
  }

  if (incomeResult.rateLimited) {
    warnings.push('INCOME_STATEMENT: Rate limited')
  } else if (incomeResult.error) {
    warnings.push(`INCOME_STATEMENT: ${incomeResult.error}`)
  }

  if (balanceResult.rateLimited) {
    warnings.push('BALANCE_SHEET: Rate limited')
  } else if (balanceResult.error) {
    warnings.push(`BALANCE_SHEET: ${balanceResult.error}`)
  }

  if (cashflowResult.rateLimited) {
    warnings.push('CASH_FLOW: Rate limited')
  } else if (cashflowResult.error) {
    warnings.push(`CASH_FLOW: ${cashflowResult.error}`)
  }

  if (earningsResult.rateLimited) {
    warnings.push('EARNINGS: Rate limited')
  } else if (earningsResult.error) {
    warnings.push(`EARNINGS: ${earningsResult.error}`)
  }

  // Store raw responses for auditability
  raw['GLOBAL_QUOTE'] = quoteResult.raw
  raw['OVERVIEW'] = overviewResult.raw
  raw['INCOME_STATEMENT'] = incomeResult.raw
  raw['BALANCE_SHEET'] = balanceResult.raw
  raw['CASH_FLOW'] = cashflowResult.raw
  raw['EARNINGS'] = earningsResult.raw

  const snapshot: FinanceSnapshot = {
    symbol: upperSymbol,
    fetchedAt,
    provider: 'alpha-vantage',
    quote: quoteResult.data ? normalizeQuote(quoteResult.data) : null,
    overview: overviewResult.data ?? null,
    financials: {
      incomeStatement: incomeResult.data ?? null,
      balanceSheet: balanceResult.data ?? null,
      cashFlow: cashflowResult.data ?? null,
      earnings: earningsResult.data ?? null,
    },
    warnings,
    raw,
  }

  setCachedSnapshot(snapshot)
  return snapshot
}
