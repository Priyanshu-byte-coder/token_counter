import type { Config } from 'tailwindcss'

export default {
  content: ['./src/renderer/**/*.{ts,tsx,html}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: {
          50: '#f8fafc',
          100: '#f1f5f9',
          800: '#1e293b',
          850: '#172033',
          900: '#0f172a',
          950: '#020617',
        },
        platform: {
          anthropic: '#d97706',
          openai: '#10a37f',
          gemini: '#4285f4',
          huggingface: '#ff9d00',
          githubCopilot: '#8b949e',
          cursor: '#7c3aed',
          groq: '#f55036',
          mistral: '#ff6b6b',
          cohere: '#39c5bb',
          together: '#a855f7',
          replicate: '#0ea5e9',
          perplexity: '#20b2aa',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          "'Segoe UI'",
          'Roboto',
          'sans-serif',
        ],
        mono: ["'JetBrains Mono'", "'Fira Code'", 'Consolas', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 2s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config
