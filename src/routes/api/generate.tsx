import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { generateReport } from '#/lib/report-generator'
import type { ReportRequest } from '#/lib/report-types'

export const Route = createFileRoute('/api/generate')({})

export const generateReportFn = createServerFn({ method: 'POST' })
  .handler(async ({ data }: { data: unknown }) => {
    const request = data as ReportRequest
    const report = await generateReport(request)
    return report
  })
