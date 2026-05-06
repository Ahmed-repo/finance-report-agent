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

type EnvConfig = z.infer<typeof EnvSchema>

const env = {
  ALPHA_VANTAGE_API_KEY: process.env.ALPHA_VANTAGE_API_KEY,
  LOCAL_LLM_BASE_URL: process.env.LOCAL_LLM_BASE_URL,
  LOCAL_LLM_MODEL: process.env.LOCAL_LLM_MODEL,
  REPORT_STORAGE_DIR: process.env.REPORT_STORAGE_DIR,
}

export const config = EnvSchema.parse(env)

export { config as envConfig }
export type { EnvConfig }
