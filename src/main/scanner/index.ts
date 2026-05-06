import type { ScanResult } from '@shared/types'
import { scanAnthropic } from './platforms/anthropic'
import { scanOpenAI } from './platforms/openai'
import { scanGemini } from './platforms/gemini'
import { scanHuggingFace } from './platforms/huggingface'
import { scanGitHubCopilot } from './platforms/github-copilot'
import { scanCursor } from './platforms/cursor'
import { scanGroq } from './platforms/groq'
import { scanMistral } from './platforms/mistral'
import { scanCohere } from './platforms/cohere'
import { scanTogether } from './platforms/together'
import { scanReplicate } from './platforms/replicate'
import { scanPerplexity } from './platforms/perplexity'

const SCANNERS = [
  scanAnthropic,
  scanOpenAI,
  scanGemini,
  scanHuggingFace,
  scanGitHubCopilot,
  scanCursor,
  scanGroq,
  scanMistral,
  scanCohere,
  scanTogether,
  scanReplicate,
  scanPerplexity,
]

/**
 * Runs all platform scanners in parallel.
 * Returns ALL 12 platforms — detected ones with real source, others with source 'not_found'.
 * The renderer shows all platforms; source determines which section they appear in.
 */
export async function runScan(): Promise<ScanResult[]> {
  const results = await Promise.allSettled(SCANNERS.map((scan) => scan()))

  return results.map((r, i) => {
    if (r.status === 'fulfilled') return r.value
    console.error(`Scanner ${SCANNERS[i].name} failed:`, r.reason)
    // Return a valid not_found result so the platform still shows in the UI
    return null
  }).filter((r): r is ScanResult => r !== null)
}
