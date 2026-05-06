import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState, useEffect } from 'react'
import { listReports } from '#/lib/report-storage'
import type { InvestmentReport } from '#/lib/report-types'
import { generateReportFn } from './api/generate'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { getEnv } from '#/lib/env'
import { Loader2, TrendingUp, FileText, AlertCircle, CheckCircle2 } from 'lucide-react'

// --- Server functions ---

const listReportsFn = createServerFn({ method: 'GET' })
  .handler(() => {
    return listReports()
  })

const checkStatusFn = createServerFn({ method: 'GET' })
  .handler(async () => {
    const env = getEnv()
    const alphaVantageOk = !!env.ALPHA_VANTAGE_API_KEY && env.ALPHA_VANTAGE_API_KEY.length > 10
    const llmUrlOk = !!env.LOCAL_LLM_BASE_URL

    // Test LLM connectivity with a lightweight request
    let llmReachable = false
    try {
      const baseUrl = env.LOCAL_LLM_BASE_URL.replace(/\/+$/, '')
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: env.LOCAL_LLM_MODEL,
          messages: [{ role: 'user', content: 'ok' }],
          max_tokens: 1,
        }),
        signal: AbortSignal.timeout(5000),
      })
      llmReachable = response.ok || response.status < 500
    } catch {
      llmReachable = false
    }

    return { alphaVantageOk, llmUrlOk, llmReachable, llmBaseUrl: env.LOCAL_LLM_BASE_URL, llmModel: env.LOCAL_LLM_MODEL }
  })

// --- Report type / risk / horizon options ---

const REPORT_TYPES = [
  { value: 'single-stock', label: 'Single Stock' },
  { value: 'comparison', label: 'Comparison' },
  { value: 'watchlist', label: 'Watchlist' },
] as const

const RISK_PROFILES = [
  { value: 'conservative', label: 'Conservative' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'aggressive', label: 'Aggressive' },
] as const

const HORIZONS = [
  { value: 'short-term', label: 'Short Term' },
  { value: 'medium-term', label: 'Medium Term' },
  { value: 'long-term', label: 'Long Term' },
] as const

// --- Component ---

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const [symbols, setSymbols] = useState('')
  const [reportType, setReportType] = useState('single-stock')
  const [riskProfile, setRiskProfile] = useState('balanced')
  const [horizon, setHorizon] = useState('medium-term')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationStage, setGenerationStage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [reports, setReports] = useState<InvestmentReport[]>([])
  const [loadingReports, setLoadingReports] = useState(true)
  const [status, setStatus] = useState<{
    alphaVantageOk: boolean
    llmUrlOk: boolean
    llmReachable: boolean
    llmBaseUrl: string
    llmModel: string
  } | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)

  // Load recent reports on mount
  useEffect(() => {
    async function loadReports() {
      setLoadingReports(true)
      try {
        const data = await listReportsFn()
        setReports(data.slice(0, 5))
      } catch {
        // ignore
      } finally {
        setLoadingReports(false)
      }
    }
    loadReports()
  }, [])

  // Check status on mount
  useEffect(() => {
    async function loadStatus() {
      setLoadingStatus(true)
      try {
        const s = await checkStatusFn()
        setStatus(s)
      } catch {
        setStatus({ alphaVantageOk: false, llmUrlOk: false, llmReachable: false, llmBaseUrl: '', llmModel: '' })
      } finally {
        setLoadingStatus(false)
      }
    }
    loadStatus()
  }, [])

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setWarnings([])
    setGenerationStage(null)

    const symbolList = symbols
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter((s) => s.length > 0)

    if (symbolList.length === 0) {
      setError('Please enter at least one ticker symbol.')
      return
    }

    setIsGenerating(true)
    setGenerationStage('Checking system status...')

    // Pre-flight checks
    try {
      const currentStatus = await checkStatusFn()

      if (!currentStatus.alphaVantageOk) {
        setError(
          'Alpha Vantage API is not configured. Please check your .env file for AV_API_KEY.'
        )
        setIsGenerating(false)
        setGenerationStage(null)
        return
      }

      if (!currentStatus.llmReachable) {
        setError(
          'Local LLM server is not reachable. Please ensure your LLM server is running at the configured URL.'
        )
        setIsGenerating(false)
        setGenerationStage(null)
        return
      }
    } catch {
      setError('Failed to check system status. Please try again.')
      setIsGenerating(false)
      setGenerationStage(null)
      return
    }

    try {
      setGenerationStage('Fetching financial data...')
      const report = await generateReportFn({
        data: {
          symbols: symbolList,
          reportType,
          riskProfile,
          horizon,
        },
      } as any)

      setGenerationStage('Generating analysis with LLM...')

      // Collect warnings from report
      if (report.warnings && report.warnings.length > 0) {
        setWarnings(report.warnings)
      }

      setSuccess(`Report "${report.title}" generated successfully.`)
      setSymbols('')
      // Refresh reports list
      const updated = await listReportsFn()
      setReports(updated.slice(0, 5))
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Report generation failed.'

      // Provide user-friendly error messages for common issues
      if (errorMessage.includes('rate limit') || errorMessage.includes('Rate limit')) {
        setError(
          'Alpha Vantage API rate limit exceeded. Please wait a minute before generating another report.'
        )
      } else if (
        errorMessage.includes('ECONNREFUSED') ||
        errorMessage.includes('fetch failed') ||
        errorMessage.includes('network')
      ) {
        setError(
          'Connection error while fetching data. Please check your network and API configuration.'
        )
      } else if (
        errorMessage.includes('timeout') ||
        errorMessage.includes('timed out')
      ) {
        setError(
          'Request timed out. The API or LLM server took too long to respond. Please try again.'
        )
      } else {
        setError(errorMessage)
      }
    } finally {
      setIsGenerating(false)
      setGenerationStage(null)
    }
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <TrendingUp className="h-8 w-8 text-lagoon" />
          Finance Report Agent
        </h1>
        <p className="text-muted-foreground mt-2">
          Generate AI-powered investment reports using Alpha Vantage data and your local LLM.
        </p>
      </header>

      {/* Status Panel */}
      <section className="mb-8 rounded-lg border bg-card p-4">
        <h2 className="text-sm font-semibold mb-3">System Status</h2>
        {loadingStatus ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking services...
          </div>
        ) : status ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <StatusItem
              icon={status.alphaVantageOk ? CheckCircle2 : AlertCircle}
              label="Alpha Vantage"
              value={status.alphaVantageOk ? 'API key configured' : 'Key missing'}
              ok={status.alphaVantageOk}
            />
            <StatusItem
              icon={status.llmUrlOk ? CheckCircle2 : AlertCircle}
              label="LLM URL"
              value={status.llmUrlOk ? status.llmBaseUrl : 'Not set'}
              ok={status.llmUrlOk}
            />
            <StatusItem
              icon={status.llmReachable ? CheckCircle2 : AlertCircle}
              label="LLM Server"
              value={status.llmReachable ? `Online (${status.llmModel})` : 'Unreachable'}
              ok={status.llmReachable}
            />
          </div>
        ) : null}
      </section>

      {/* Generate Report Form */}
      <section className="mb-8 rounded-lg border bg-card p-6">
        <h2 className="text-xl font-semibold mb-4">Generate New Report</h2>
        <form onSubmit={handleGenerate} className="space-y-4">
          {/* Ticker symbols */}
          <div className="space-y-2">
            <Label htmlFor="symbols">Ticker Symbols</Label>
            <Input
              id="symbols"
              placeholder="MSFT,NVDA,AMD"
              value={symbols}
              onChange={(e) => setSymbols(e.target.value)}
              disabled={isGenerating}
            />
            <p className="text-xs text-muted-foreground">
              Enter one or more ticker symbols separated by commas.
            </p>
          </div>

          {/* Selectors row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Report Type</Label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Risk Profile</Label>
              <Select value={riskProfile} onValueChange={setRiskProfile}>
                <SelectTrigger>
                  <SelectValue placeholder="Select risk" />
                </SelectTrigger>
                <SelectContent>
                  {RISK_PROFILES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Investment Horizon</Label>
              <Select value={horizon} onValueChange={setHorizon}>
                <SelectTrigger>
                  <SelectValue placeholder="Select horizon" />
                </SelectTrigger>
                <SelectContent>
                  {HORIZONS.map((h) => (
                    <SelectItem key={h.value} value={h.value}>
                      {h.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Feedback messages */}
          {error && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 dark:bg-red-950/30 dark:text-red-400 p-3 rounded-md">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 dark:bg-green-950/30 dark:text-green-400 p-3 rounded-md">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {success}
            </div>
          )}

          {/* Progress indicator during generation */}
          {generationStage && isGenerating && (
            <div className="flex items-center gap-2 text-sm text-blue-700 bg-blue-50 dark:bg-blue-950/30 dark:text-blue-400 p-3 rounded-md">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span className="font-medium">{generationStage}</span>
            </div>
          )}

          {/* Warnings display */}
          {warnings.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Warnings
              </div>
              <ul className="space-y-1">
                {warnings.map((w, i) => (
                  <li
                    key={i}
                    className="text-xs text-amber-600 dark:text-amber-400/80 bg-amber-50 dark:bg-amber-950/20 p-2 rounded-md pl-3 border-l-2 border-amber-400"
                  >
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Generate button */}
          <Button type="submit" disabled={isGenerating} className="w-full sm:w-auto">
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {generationStage || 'Generating...'}
              </>
            ) : (
              'Generate Report'
            )}
          </Button>
        </form>
      </section>

      {/* Recent Reports */}
      <section className="rounded-lg border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Recent Reports</h2>
          <Link to="/reports">
            <Button variant="outline" size="sm">
              View All
            </Button>
          </Link>
        </div>

        {loadingReports ? (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mb-2" />
            <p className="text-sm">Loading reports...</p>
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-10 w-10 mx-auto mb-2 opacity-40" />
            <p>No reports generated yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {reports.map((report) => (
              <ReportRow key={report.id} report={report} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

// --- Sub-components ---

function StatusItem({
  icon: Icon,
  label,
  value,
  ok,
}: {
  icon: React.ElementType
  label: string
  value: string
  ok: boolean
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className={`h-4 w-4 shrink-0 ${ok ? 'text-green-600' : 'text-red-500'}`} />
      <div className="flex flex-col">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="font-medium truncate">{value}</span>
      </div>
    </div>
  )
}

function ReportRow({ report }: { report: InvestmentReport }) {
  const date = new Date(report.createdAt)
  const formattedDate = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <Link to="/reports/$reportId" params={{ reportId: report.id }}>
      <div className="flex items-center justify-between rounded-md border p-3 hover:bg-muted/50 transition-colors cursor-pointer">
        <div className="flex items-center gap-3 min-w-0">
          <FileText className="h-4 w-4 text-lagoon shrink-0" />
          <div className="min-w-0">
            <p className="font-medium truncate">{report.title}</p>
            <p className="text-xs text-muted-foreground">
              {report.symbols.join(', ')} &middot; {report.reportType} &middot; {report.riskProfile}
            </p>
          </div>
        </div>
        <span className="text-xs text-muted-foreground shrink-0 ml-2">{formattedDate}</span>
      </div>
    </Link>
  )
}
