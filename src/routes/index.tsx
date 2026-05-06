import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: IndexComponent,
})

function IndexComponent() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
          Finance Report Agent
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400">
          Investment research report generator powered by local LLM and Alpha Vantage data.
        </p>
      </div>
    </div>
  )
}
