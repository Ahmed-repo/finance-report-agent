import { createFileRoute, Link, Outlet } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState, useEffect } from 'react'
import { listReports, deleteReport } from '#/lib/report-storage'
import type { InvestmentReport } from '#/lib/report-types'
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
import {
  FileText,
  Loader2,
  AlertCircle,
  Trash2,
  ChevronLeft,
  Search,
  X,
} from 'lucide-react'

// --- Server functions ---

const listReportsFn = createServerFn({ method: 'GET' })
  .handler(() => {
    return listReports()
  })

const deleteReportFn = createServerFn({ method: 'POST' })
  .handler(async ({ data }: { data: unknown }) => {
    const id = typeof data === 'object' && data !== null && 'id' in data ? (data as any).id : String(data)
    return deleteReport(id)
  })

// --- Filter options ---

const REPORT_TYPES = [
  { value: 'single-stock', label: 'Single Stock' },
  { value: 'comparison', label: 'Comparison' },
  { value: 'watchlist', label: 'Watchlist' },
] as const

const STANCES = [
  { value: 'attractive', label: 'Attractive' },
  { value: 'watchlist', label: 'Watchlist' },
  { value: 'expensive', label: 'Expensive' },
  { value: 'avoid-for-now', label: 'Avoid for Now' },
  { value: 'insufficient-data', label: 'Insufficient Data' },
] as const

// --- Component ---

export const Route = createFileRoute('/reports')({ component: ReportsPage })

function ReportsPage() {
  const [reports, setReports] = useState<InvestmentReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Filters
  const [searchFilter, setSearchFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [stanceFilter, setStanceFilter] = useState('all')

  const loadReports = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await listReportsFn()
      setReports(data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load reports.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReports()
  }, [])

  const handleDelete = async (reportId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!confirm('Delete this report?')) return
    setDeletingId(reportId)
    try {
      await deleteReportFn({ data: { id: reportId } } as any)
      setReports((prev) => prev.filter((r) => r.id !== reportId))
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Delete failed.')
    } finally {
      setDeletingId(null)
    }
  }

  const hasActiveFilters = searchFilter || typeFilter !== 'all' || stanceFilter !== 'all'

  const clearFilters = () => {
    setSearchFilter('')
    setTypeFilter('all')
    setStanceFilter('all')
  }

  // Apply filters
  const filteredReports = reports.filter((report) => {
    if (searchFilter) {
      const search = searchFilter.toLowerCase()
      const matchesSymbols = report.symbols.some((s) =>
        s.toLowerCase().includes(search)
      )
      const matchesTitle = report.title.toLowerCase().includes(search)
      if (!matchesSymbols && !matchesTitle) return false
    }
    if (typeFilter !== 'all' && report.reportType !== typeFilter) return false
    if (stanceFilter !== 'all') {
      const hasStance = report.ratings.some((r) => r.stance === stanceFilter)
      if (!hasStance) return false
    }
    return true
  })

  // Stance color helper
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

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      {/* Header */}
      <header className="mb-8">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
          <ChevronLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <FileText className="h-8 w-8 text-lagoon" />
          Reports
        </h1>
        <p className="text-muted-foreground mt-2">
          Browse and manage your generated investment research reports.
        </p>
      </header>

      {/* Filters */}
      <section className="mb-6 rounded-lg border bg-card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="search">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="search"
                placeholder="Ticker or title..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Report Type</Label>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {REPORT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Stance</Label>
            <Select value={stanceFilter} onValueChange={setStanceFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All stances" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stances</SelectItem>
                {STANCES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {filteredReports.length} of {reports.length} reports
            </span>
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-7 gap-1">
              <X className="h-3 w-3" />
              Clear Filters
            </Button>
          </div>
        )}
      </section>

      {/* Error state */}
      {error && (
        <div className="mb-6 flex items-center gap-2 text-sm text-red-600 bg-red-50 dark:bg-red-950/30 dark:text-red-400 p-4 rounded-lg">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin mb-3" />
          <p>Loading reports...</p>
        </div>
      )}

      {/* Empty state - no reports at all */}
      {!loading && reports.length === 0 && (
        <div className="text-center py-16">
          <FileText className="h-12 w-12 mx-auto mb-3 text-muted-foreground/40" />
          <h3 className="text-lg font-medium mb-1">No reports yet</h3>
          <p className="text-muted-foreground mb-4">
            Generate your first investment research report from the dashboard.
          </p>
          <Link to="/">
            <Button>Go to Dashboard</Button>
          </Link>
        </div>
      )}

      {/* Empty state - no matching reports */}
      {!loading && reports.length > 0 && filteredReports.length === 0 && (
        <div className="text-center py-16">
          <Search className="h-12 w-12 mx-auto mb-3 text-muted-foreground/40" />
          <h3 className="text-lg font-medium mb-1">No matching reports</h3>
          <p className="text-muted-foreground mb-4">
            Try adjusting your filters to find what you're looking for.
          </p>
          <Button variant="outline" onClick={clearFilters}>
            Clear Filters
          </Button>
        </div>
      )}

      {/* Report list */}
      {!loading && filteredReports.length > 0 && (
        <section className="space-y-2">
          {filteredReports.map((report) => (
            <ReportRow
              key={report.id}
              report={report}
              stanceColor={stanceColor}
              onDelete={handleDelete}
              isDeleting={deletingId === report.id}
            />
          ))}
        </section>
      )}

      {/* Child routes outlet */}
      <Outlet />
    </div>
  )
}

// --- Sub-components ---

function ReportRow({
  report,
  stanceColor,
  onDelete,
  isDeleting,
}: {
  report: InvestmentReport
  stanceColor: (stance: string) => string
  onDelete: (id: string, e: React.MouseEvent) => void
  isDeleting: boolean
}) {
  const date = new Date(report.createdAt)
  const formattedDate = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <Link to="/reports/$reportId" params={{ reportId: report.id }}>
      <div className="flex items-center justify-between rounded-lg border p-4 hover:bg-muted/50 transition-colors cursor-pointer group">
        <div className="flex items-center gap-4 min-w-0">
          <FileText className="h-5 w-5 text-lagoon shrink-0" />
          <div className="min-w-0">
            <p className="font-medium truncate">{report.title}</p>
            <p className="text-sm text-muted-foreground">
              {report.symbols.join(', ')} &middot; {report.reportType} &middot; {report.riskProfile} &middot; {report.horizon}
            </p>
            {report.ratings.length > 0 && (
              <div className="flex gap-2 mt-1">
                {report.ratings.map((r) => (
                  <span
                    key={r.symbol}
                    className={`text-xs px-2 py-0.5 rounded-full ${stanceColor(r.stance)}`}
                  >
                    {r.symbol}: {r.stance.replace('-', ' ')}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 ml-2">
          <span className="text-xs text-muted-foreground">{formattedDate}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => onDelete(report.id, e)}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4 text-destructive" />
            )}
          </Button>
        </div>
      </div>
    </Link>
  )
}
