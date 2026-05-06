import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/reports/$reportId')({
  component: ReportDetailPage,
})

function ReportDetailPage() {
  return <div className="p-8"><h1 className="text-2xl font-bold">Report Detail</h1></div>
}
