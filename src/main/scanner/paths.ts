import { homedir } from 'os'
import { join } from 'path'

const home = homedir()
const isWin = process.platform === 'win32'
const appdata = process.env.APPDATA ?? ''
const localappdata = process.env.LOCALAPPDATA ?? ''

/**
 * Known config file paths per platform (cross-platform).
 * Always use path.join() — never string concat with '/' or '\\'.
 */
export const CONFIG_PATHS: Record<string, string[]> = {
  anthropic: [
    join(home, '.claude', 'settings.json'),
    join(home, '.config', 'claude', 'config.json'),
    ...(isWin && appdata ? [join(appdata, 'Claude', 'settings.json')] : []),
  ],

  openai: [
    // OpenAI Codex CLI — released April 2025
    join(home, '.codex', 'auth.json'),
    // OpenAI CLI / SDK config
    join(home, '.config', 'openai', 'config.json'),
    join(home, '.openai', 'config.json'),
    ...(isWin && appdata ? [
      join(appdata, 'OpenAI', 'config.json'),
      join(appdata, 'Codex', 'auth.json'),
    ] : []),
  ],

  gemini: [
    join(home, '.config', 'gcloud', 'application_default_credentials.json'),
    ...(isWin && appdata ? [
      join(appdata, 'gcloud', 'application_default_credentials.json'),
    ] : []),
  ],

  huggingface: [
    join(home, '.huggingface', 'token'),
    join(home, '.cache', 'huggingface', 'token'),
  ],

  'github-copilot': [
    join(home, '.config', 'github-copilot', 'hosts.json'),
    join(home, '.config', 'gh', 'hosts.yml'),
    ...(isWin && appdata ? [
      join(appdata, 'GitHub Copilot', 'hosts.json'),
      join(appdata, 'GitHub CLI', 'hosts.yml'),
    ] : []),
  ],

  cursor: [
    join(home, '.cursor'),
    join(home, '.cursor-server'),
    ...(isWin && appdata ? [
      join(appdata, 'Cursor', 'User', 'globalStorage'),
    ] : []),
    ...(isWin && localappdata ? [
      join(localappdata, 'Programs', 'cursor'),
    ] : []),
    ...(!isWin && process.platform === 'darwin' ? [
      '/Applications/Cursor.app',
      join(home, 'Library', 'Application Support', 'Cursor'),
    ] : []),
  ],

  replicate: [
    join(home, '.config', 'replicate', 'credentials.json'),
    ...(isWin && appdata ? [join(appdata, 'replicate', 'credentials.json')] : []),
  ],
}

/**
 * Environment variable names to check per platform.
 * Ordered by preference (most common first).
 */
export const ENV_VARS: Record<string, string[]> = {
  anthropic:       ['ANTHROPIC_API_KEY'],
  openai:          ['OPENAI_API_KEY', 'OPENAI_KEY'],
  gemini:          ['GOOGLE_API_KEY', 'GEMINI_API_KEY', 'GOOGLE_GENERATIVE_AI_API_KEY'],
  huggingface:     ['HUGGINGFACE_TOKEN', 'HF_TOKEN', 'HUGGINGFACEHUB_API_TOKEN'],
  'github-copilot': ['GITHUB_TOKEN', 'GH_TOKEN'],
  groq:            ['GROQ_API_KEY'],
  mistral:         ['MISTRAL_API_KEY'],
  cohere:          ['COHERE_API_KEY', 'CO_API_KEY'],
  together:        ['TOGETHER_API_KEY', 'TOGETHER_AI_API_KEY'],
  replicate:       ['REPLICATE_API_TOKEN', 'REPLICATE_API_KEY'],
  perplexity:      ['PERPLEXITY_API_KEY', 'PPLX_API_KEY'],
}
