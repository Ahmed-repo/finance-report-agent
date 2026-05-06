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
