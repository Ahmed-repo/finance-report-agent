// Alpha Vantage API response types

export interface AlphaVantageError {
  ErrorMessage: string
  RetrievedDate?: string
  Note?: string
}

export interface AlphaVantageRateLimit {
  Note: string
  Information: string
}

export interface AlphaVantageWarning {
  Warning: string
}

export function isAlphaVantageError(data: unknown): data is { ErrorMessage: string } {
  return typeof data === 'object' && data !== null && 'ErrorMessage' in data
}

export function isAlphaVantageRateLimit(
  data: unknown,
): data is { Note: string; Information: string } {
  return (
    typeof data === 'object' &&
    data !== null &&
    'Note' in data &&
    'Information' in data
  )
}

// OVERVIEW endpoint
export interface CompanyOverview {
  Symbol: string
  AssetType: string
  Name: string
  Description: string
  CIK: string
  Exchange: string
  Currency: string
  Country: string
  Sector: string
  Industry: string
  Address: string
  FiscalYearEnd: string
  LatestQuarter: string
  MarketCapitalization: string
  EBITDA: string
  PERatio: string
  PEGRatio: string
  BookValue: string
  DividendPerShare: string
  DividendYield: string
  EPS: string
  RevenuePerShareTTM: string
  ProfitMargin: string
  OperatingMarginTTM: string
  ReturnOnAssetsTTM: string
  ReturnOnEquityTTM: string
  RevenueTTM: string
  GrossProfitTTM: string
  DilutedEPSTTM: string
  QuarterlyEarningsGrowthYOY: string
  QuarterlyRevenueGrowthYOY: string
  AnalystTargetPrice: string
  TRailingPE: string
  TForwardPE: string
  PriceToSalesRatioTTM: string
  PriceToBookRatio: string
  EVToRevenue: string
  EVToEBITDA: string
  Beta: string
  '52WeekHigh': string
  '52WeekLow': string
  '50DayMovingAverage': string
  '200DayMovingAverage': string
  ShareholdersOutstanding: string
  SharesFloat: string
  PercentInsiders: string
  PercentInstitutions: string
  ShareShortInterest: string
  ShortRatio: string
  ShortPercentOutstanding: string
  ShortPercentFloat: string
}

// GLOBAL_QUOTE endpoint
export interface GlobalQuote {
  '01. symbol': string
  '02. open': string
  '03. high': string
  '04. low': string
  '05. price': string
  '06. volume': string
  '07. latest trading day': string
  '08. previous close': string
  '09. change': string
  '10. change percent': string
}

// Time Series (daily) endpoint
export type TimeSeriesDaily = {
  [date: string]: {
    '1. open': string
    '2. high': string
    '3. low': string
    '4. close': string
    '5. volume': string
  }
}

// Income Statement endpoint
export type IncomeStatement = {
  'Annual Reports': Array<Record<string, string>>
  'Quarterly Reports'?: Array<Record<string, string>>
}

// Balance Sheet endpoint
export type BalanceSheet = {
  'Annual Reports': Array<Record<string, string>>
  'Quarterly Reports'?: Array<Record<string, string>>
}

// Cash Flow endpoint
export type CashFlow = {
  'Annual Reports': Array<Record<string, string>>
  'Quarterly Reports'?: Array<Record<string, string>>
}

// Earnings endpoint
export type Earnings = {
  'Annual Earnings': Array<Record<string, string>>
  'Quarterly Earnings': Array<Record<string, string>>
}

// Top Gainers/Losers endpoint
export type TopGainersLosers = {
  'Top Gainers': Array<Record<string, string>>
  'Top Losers': Array<Record<string, string>>
}

// Normalized quote data (from GLOBAL_QUOTE)
export interface QuoteData {
  symbol: string
  open: string
  high: string
  low: string
  price: string
  volume: string
  latestTradingDay: string
  previousClose: string
  change: string
  changePercent: string
}

// Normalized FinanceSnapshot combining all endpoints
export interface FinanceSnapshot {
  symbol: string
  fetchedAt: string
  provider: 'alpha-vantage'
  quote: QuoteData | null
  overview: CompanyOverview | null
  financials: {
    incomeStatement: IncomeStatement | null
    balanceSheet: BalanceSheet | null
    cashFlow: CashFlow | null
    earnings: Earnings | null
  }
  warnings: string[]
  raw: Record<string, unknown>
}
