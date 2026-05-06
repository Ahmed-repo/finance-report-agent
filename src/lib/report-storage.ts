import fs from 'node:fs'
import path from 'node:path'
import { envConfig } from './env'
import type { InvestmentReport } from './report-types'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getStorageDir(): string {
  return envConfig.REPORT_STORAGE_DIR || 'data/reports'
}

function ensureDir() {
  const dir = getStorageDir()
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

function reportPath(report: InvestmentReport): string {
  return path.join(getStorageDir(), `${report.id}.json`)
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Save a report as a JSON file.
 */
export function saveReport(report: InvestmentReport): string {
  ensureDir()
  const filePath = reportPath(report)
  fs.writeFileSync(filePath, JSON.stringify(report, null, 2), 'utf-8')
  return filePath
}

/**
 * Load a report by ID.
 */
export function loadReport(id: string): InvestmentReport | null {
  const dir = getStorageDir()
  const filePath = path.join(dir, `${id}.json`)
  if (!fs.existsSync(filePath)) return null
  const raw = fs.readFileSync(filePath, 'utf-8')
  return JSON.parse(raw) as InvestmentReport
}

/**
 * List all reports sorted by createdAt descending.
 */
export function listReports(): InvestmentReport[] {
  const dir = getStorageDir()
  if (!fs.existsSync(dir)) return []

  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'))
  const reports: InvestmentReport[] = []

  for (const file of files) {
    const filePath = path.join(dir, file)
    try {
      const raw = fs.readFileSync(filePath, 'utf-8')
      const report = JSON.parse(raw) as InvestmentReport
      reports.push(report)
    } catch {
      // Skip invalid files
    }
  }

  reports.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  return reports
}

/**
 * Delete a report by ID.
 */
export function deleteReport(id: string): boolean {
  const dir = getStorageDir()
  const filePath = path.join(dir, `${id}.json`)
  if (!fs.existsSync(filePath)) return false
  fs.unlinkSync(filePath)
  return true
}
