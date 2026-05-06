import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { loadReport } from '#/lib/report-storage'
import type { InvestmentReport } from '#/lib/report-types'
import { Button } from '#/components/ui/button'
import {
  FileText,
  Loader2,
  AlertCircle,
  ChevronLeft,
  Copy,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  TrendingUp,
} from 'lucide-react'

// --- Server functions ---

const loadReportFn = createServerFn({ method: 'GET' })
  .handler(async ({ data }: { data: unknown }) => {
    const id = typeof data === 'object' && data !== null && 'id' in data ? (data as any).id : String(data)
    return loadReport(id)
  })

// --- Component ---

export const Route = createFileRoute('/reports/$reportId')({ component: ReportDetailPage })

function ReportDetailPage() {
  const { reportId } = Route.useParams()

  const [report, setReport] = useState<InvestmentReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [showRawData, setShowRawData] = useState(false)
  const [copied, setCopied] = useState(false)

  // Load report on mount
  useEffect(() => {
    async function load() {
      setLoading(true)
      setError(null)
      setNotFound(false)
      try {
        const data = await loadReportFn({ data: { id: reportId } } as any)
        if (!data) {
          setNotFound(true)
        } else {
          setReport(data)
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load report.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [reportId])

  const handleCopyMarkdown = async () => {
    if (!report) return
    try {
      await navigator.clipboard.writeText(report.markdown)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for non-secure contexts
      const textarea = document.createElement('textarea')
      textarea.value = report.markdown
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleExportMarkdown = () => {
    if (!report) return
    const blob = new Blob([report.markdown], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${report.id}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // --- Loading state ---
  if (loading) {
    return (
      <div className="container mx-auto max-w-5xl px-4 py-8">
        <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
          <Loader2 className="h-10 w-10 animate-spin mb-4" />
          <p className="text-lg font-medium">Loading report...</p>
          <p className="text-sm mt-1">Fetching data from storage</p>
        </div>
      </div>
    )
  }

  // --- Error state ---
  if (error) {
    return (
      <div className="container mx-auto max-w-5xl px-4 py-8">
        <LinkButton to="/reports">
          <ChevronLeft className="h-4 w-4" />
          Back to Reports
        </LinkButton>
        <div className="mt-6 flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
          <h3 className="text-lg font-medium mb-2">Failed to load report</h3>
          <p className="text-muted-foreground mb-6 max-w-md">{error}</p>
          <div className="flex gap-3">
            <Button onClick={() => window.location.reload()}>
              <Loader2 className="mr-2 h-4 w-4" />
              Retry
            </Button>
            <LinkButton variant="outline" to="/reports">
              Back to Reports
            </LinkButton>
          </div>
        </div>
      </div>
    )
  }

  // --- Not found state ---
  if (notFound || !report) {
    return (
      <div className="container mx-auto max-w-5xl px-4 py-8">
        <LinkButton to="/reports">
          <ChevronLeft className="h-4 w-4" />
          Back to Reports
        </LinkButton>
        <div className="mt-6 flex flex-col items-center justify-center py-16 text-center">
          <FileText className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <h3 className="text-lg font-medium mb-2">Report not found</h3>
          <p className="text-muted-foreground mb-6 max-w-md">
            The report with ID <code className="bg-muted px-1 py-0.5 rounded text-xs">{reportId}</code> does not exist or has been deleted.
          </p>
          <LinkButton variant="outline" to="/reports">
            Browse Reports
          </LinkButton>
        </div>
      </div>
    )
  }

  // --- Stance color helper ---
  const stanceColor = (stance: string) => {
    switch (stance) {
      case 'attractive':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      case 'watchlist':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
      case 'expensive':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'avoid-for-now':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
      case 'insufficient-data':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const confidenceColor = (confidence: string) => {
    switch (confidence) {
      case 'high':
        return 'text-green-600 dark:text-green-400'
      case 'medium':
        return 'text-yellow-600 dark:text-yellow-400'
      case 'low':
        return 'text-red-600 dark:text-red-400'
      default:
        return 'text-muted-foreground'
    }
  }

  const date = new Date(report.createdAt)
  const formattedDate = date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      {/* Header */}
      <header className="mb-6">
        <LinkButton to="/reports">
          <ChevronLeft className="h-4 w-4" />
          Back to Reports
        </LinkButton>
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3">
              <FileText className="h-6 w-6 text-lagoon" />
              {report.title}
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">{formattedDate}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyMarkdown}>
              {copied ? (
                <>
                  <CheckCircle2 className="mr-1 h-4 w-4 text-green-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="mr-1 h-4 w-4" />
                  Copy Markdown
                </>
              )}
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportMarkdown}>
              <Download className="mr-1 h-4 w-4" />
              Export
            </Button>
          </div>
        </div>
      </header>

      {/* Meta badges */}
      <div className="flex flex-wrap gap-2 mb-6">
        <span className="text-xs px-2 py-1 rounded-full bg-lagoon/10 text-lagoon font-medium">
          {report.symbols.join(', ')}
        </span>
        <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
          {report.reportType}
        </span>
        <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
          {report.riskProfile}
        </span>
        <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground">
          {report.horizon}
        </span>
      </div>

      {/* Summary cards */}
      {report.ratings.length > 0 && (
        <section className="mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {report.ratings.map((rating) => (
            <div key={rating.symbol} className="rounded-lg border bg-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-lg">{rating.symbol}</h3>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${stanceColor(rating.stance)}`}>
                  {rating.stance.replace('-', ' ')}
                </span>
              </div>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className={`h-4 w-4 ${confidenceColor(rating.confidence)}`} />
                <span className={`text-sm font-medium ${confidenceColor(rating.confidence)}`}>
                  {rating.confidence} confidence
                </span>
              </div>
              <ul className="space-y-1">
                {rating.reasons.slice(0, 3).map((reason, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex gap-2">
                    <span className="shrink-0 mt-1.5 w-1 h-1 rounded-full bg-lagoon" />
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {/* Summary text */}
      <section className="mb-6 rounded-lg border bg-card p-4">
        <h2 className="text-sm font-semibold mb-2">Summary</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{report.summary}</p>
      </section>

      {/* Markdown report */}
      <section className="mb-6 rounded-lg border bg-card">
        <div className="border-b p-4 flex items-center justify-between">
          <h2 className="font-semibold">Full Report</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowRawData(!showRawData)}
            className="text-xs"
          >
            {showRawData ? (
              <>
                <EyeOff className="mr-1 h-3 w-3" />
                Hide Raw JSON
              </>
            ) : (
              <>
                <Eye className="mr-1 h-3 w-3" />
                Show Raw JSON
              </>
            )}
          </Button>
        </div>
        <div className="p-6 prose prose-sm max-w-none prose-headings:font-semibold prose-a:text-lagoon prose-code:bg-muted prose-code:px-1 prose-code:py-0.5 prose-code:rounded">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {report.markdown}
          </ReactMarkdown>
        </div>
      </section>

      {/* Raw JSON toggle */}
      {showRawData && (
        <section className="mb-6 rounded-lg border bg-card p-4">
          <h2 className="font-semibold mb-3">Raw Report Data</h2>
          <pre className="bg-muted p-4 rounded-md overflow-x-auto text-xs">
            {JSON.stringify(report, null, 2)}
          </pre>
        </section>
      )}

      {/* Sources section */}
      {report.sources.length > 0 && (
        <section className="mb-6 rounded-lg border bg-card p-4">
          <h2 className="font-semibold mb-3">Data Sources</h2>
          <div className="space-y-2">
            {report.sources.map((source, i) => (
              <div key={i} className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-lagoon shrink-0" />
                <span className="font-medium">{source.provider}</span>
                <span className="text-muted-foreground">
                  {source.endpoint}
                  {source.symbol ? ` (${source.symbol})` : ''}
                </span>
                <span className="text-xs text-muted-foreground ml-auto shrink-0">
                  {new Date(source.fetchedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Disclaimer */}
      <section className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-4">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-sm text-amber-800 dark:text-amber-400 mb-1">
              Disclaimer
            </h3>
            <p className="text-xs text-amber-700 dark:text-amber-500 leading-relaxed">
              This report is generated by an AI model using data from Alpha Vantage and is intended
              for research purposes only. It does not constitute financial advice, a recommendation,
              or an endorsement of any security. Always perform your own due diligence and consult
              a qualified financial advisor before making investment decisions. Data may be delayed
              or incomplete.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

// --- Helper component for link buttons ---

function LinkButton({
  to,
  variant = 'ghost',
  size = 'sm',
  children,
}: {
  to: string
  variant?: 'ghost' | 'outline' | 'default'
  size?: 'sm' | 'default'
  children: React.ReactNode
}) {
  return (
    <Button variant={variant} size={size} asChild className="gap-2">
      <Link to={to}>{children}</Link>
    </Button>
  )
}
