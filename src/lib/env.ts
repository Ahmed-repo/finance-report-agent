import { z } from 'zod'

const EnvSchema = z.object({
  ALPHA_VANTAGE_API_KEY: z.string().min(1, 'ALPHA_VANTAGE_API_KEY is required'),
  LOCAL_LLM_BASE_URL: z
    .string()
    .url('LOCAL_LLM_BASE_URL must be a valid URL')
    .default('http://localhost:8033/v1'),
  LOCAL_LLM_MODEL: z.string().min(1).default('local-qwen'),
  REPORT_STORAGE_DIR: z.string().min(1).default('./data/reports'),
})

export type EnvConfig = z.infer<typeof EnvSchema>

/**
 * Read and validate environment variables at request time.
 *
 * IMPORTANT: On edge runtimes (Cloudflare Workers, etc.) `process.env` is
 * injected at request time — reading it at module scope evaluates to
 * `undefined`. Always call this function inside `.handler()`, middleware
 * `.server()`, server-route handlers, or other per-request callbacks.
 *
 * DO NOT import this module in client-side code — it accesses `process.env`
 * which contains server-only secrets.
 */
export function getEnv(): EnvConfig {
  return EnvSchema.parse({
    ALPHA_VANTAGE_API_KEY: process.env.ALPHA_VANTAGE_API_KEY,
    LOCAL_LLM_BASE_URL: process.env.LOCAL_LLM_BASE_URL,
    LOCAL_LLM_MODEL: process.env.LOCAL_LLM_MODEL,
    REPORT_STORAGE_DIR: process.env.REPORT_STORAGE_DIR,
  })
}
