import { envConfig } from './env'

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LLMResponse {
  success: boolean
  content: string
  error: string | null
  model: string
  finishReason: string | null
}

/**
 * Call the local LLM via OpenAI-compatible /chat/completions endpoint.
 */
export async function chatCompletion(messages: LLMMessage[]): Promise<LLMResponse> {
  const baseUrl = envConfig.LOCAL_LLM_BASE_URL.replace(/\/+$/, '') // strip trailing slash
  const url = `${baseUrl}/chat/completions`

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: envConfig.LOCAL_LLM_MODEL,
        messages,
        temperature: 0.1, // low temperature for deterministic research reports
        max_tokens: 8192,
      }),
    })

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '')
      return {
        success: false,
        content: '',
        error: `LLM request failed with HTTP ${response.status}: ${errorBody || response.statusText}`,
        model: envConfig.LOCAL_LLM_MODEL,
        finishReason: null,
      }
    }

    const data = await response.json()

    const choice = data?.choices?.[0]
    if (!choice) {
      return {
        success: false,
        content: '',
        error: 'LLM returned no choices in response',
        model: envConfig.LOCAL_LLM_MODEL,
        finishReason: null,
      }
    }

    return {
      success: true,
      content: choice.message?.content ?? '',
      error: null,
      model: data.model ?? envConfig.LOCAL_LLM_MODEL,
      finishReason: choice.finish_reason ?? null,
    }
  } catch (error) {
    return {
      success: false,
      content: '',
      error: error instanceof Error ? error.message : 'Unknown error calling LLM',
      model: envConfig.LOCAL_LLM_MODEL,
      finishReason: null,
    }
  }
}

/**
 * Check if the local LLM server is reachable.
 */
export async function checkLLMAvailability(): Promise<{ available: boolean; error?: string }> {
  const baseUrl = envConfig.LOCAL_LLM_BASE_URL.replace(/\/+$/, '')
  const url = `${baseUrl}/models`

  try {
    const response = await fetch(url, { method: 'GET' })
    if (response.ok) {
      return { available: true }
    }
    return { available: false, error: `HTTP ${response.status}: ${response.statusText}` }
  } catch (error) {
    return {
      available: false,
      error: error instanceof Error ? error.message : 'Cannot reach LLM server',
    }
  }
}
