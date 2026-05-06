# TokenScope

A desktop app that auto-discovers AI platform API keys on your machine and shows a unified token usage dashboard — no manual setup required for supported tools.

Built with Electron + React + TypeScript. Runs on Windows, macOS, and Linux.

---

## Features

### Auto-Discovery
Scans your machine for AI platform credentials without you doing anything:
- Reads config files (`~/.claude/settings.json`, `~/.huggingface/token`, `~/.config/github-copilot/hosts.json`, etc.)
- Reads environment variables (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, etc.)
- Works cross-platform — correct paths on Windows (`%APPDATA%`), macOS, and Linux

### Unified Usage Dashboard
- Token usage per platform with visual progress bars
- Estimated cost in USD (where available)
- Auto-refresh every 5 minutes (configurable)
- Last-updated timestamps per platform

### Manual Platform Connection
- Add any platform manually by pasting your API key
- Keys stored in OS keychain (Windows Credential Manager / macOS Keychain / libsecret) — never in plain text files
- Auto/manual badges so you know how each platform was connected

### Google Account Linking
- Connect Google via OAuth to link your Gemini account
- Detects if multiple platforms share the same Google account
- Shows account email on each linked platform card
- Warning banner if platforms share an account (usage may be aggregated)

### Graceful Degradation
Every detected platform gets a card — even if it has no public usage API:
- **Cursor** — detected via install path, links directly to Cursor Settings
- **HuggingFace** — verifies token, shows account info
- **GitHub Copilot** — shows "Enterprise plan required" for non-enterprise tokens
- **Perplexity** — shows clear message when API is unavailable

---

## Supported Platforms

| Platform | Auto-discover | Usage API | Notes |
|---|---|---|---|
| Anthropic (Claude) | Config file + env var | Yes | Monthly token aggregate |
| OpenAI | Config file + env var | Yes | Daily usage |
| Google Gemini | gcloud credentials | Partial | Requires Google OAuth |
| HuggingFace | Token file + env var | No | Account verify only |
| GitHub Copilot | hosts.json + env var | No | Enterprise plan only |
| Cursor | Install path | No | No public API |
| Groq | Env var | Yes | OpenAI-compatible format |
| Mistral AI | Env var | Yes | Monthly aggregate |
| Cohere | Env var | Yes | Monthly aggregate |
| Together AI | Env var | Yes | Token usage endpoint |
| Replicate | Config file + env var | No | Account verify only |
| Perplexity | Env var | No | No documented API |

---

## Getting Started

### Prerequisites
- Node.js 20+
- Python + node-gyp (required to build `keytar` native module)
  - Windows: `npm install -g windows-build-tools` or install Visual Studio Build Tools
  - macOS: Xcode Command Line Tools (`xcode-select --install`)
  - Linux: `sudo apt install build-essential libsecret-1-dev`

### Install & Run

```bash
# Clone the repo
git clone https://github.com/yourusername/tokenscope.git
cd tokenscope

# Install dependencies (also rebuilds native modules)
npm install

# Start in development mode
npm run dev
```

### Build for Distribution

```bash
# Build production bundle
npm run build

# Package as installer (.exe / .dmg / .AppImage)
npm run dist
```

Packaged installers appear in the `dist/` folder.

---

## How It Works

### On First Launch
1. App scans common config file paths and environment variables
2. Found API keys are immediately stored in your OS keychain — the keys are never kept in memory or plain files
3. Usage is fetched from each platform's API in parallel
4. Dashboard renders with all discovered platforms

### Adding a Platform Manually
1. Go to **Add Platform**
2. Select the platform from the dropdown
3. Paste your API key — it shows with a "Manually added" badge
4. Usage is fetched immediately

### Connecting Google (Gemini)
1. Go to **Add Platform**
2. Click **Connect Google (Gemini)**
3. A browser window opens for Google OAuth sign-in
4. After authorizing, your account email appears on the Gemini card

> **Note:** Full Gemini usage data requires a Google Cloud project with Billing API enabled. Basic OAuth shows account info only.

### Removing a Platform
Hover over any platform card → click the trash icon. Removes the key from your OS keychain.

### Auto-Refresh
Usage data refreshes automatically every 5 minutes. Change the interval in **Settings**.

---

## Configuration

All settings are in the **Settings** page:

| Setting | Default | Description |
|---|---|---|
| Auto-refresh interval | 5 minutes | How often to fetch usage from all platforms |
| Scan on startup | On | Re-scan config files each time app opens |
| Notifications | Off | System notifications when usage is high |

---

## Security

- API keys stored **only** in your OS keychain — never in files, localStorage, or memory beyond a single function call
- Renderer process is sandboxed (no Node.js access) — all sensitive operations run in the main process
- Keys travel only to each platform's own HTTPS endpoint
- Content Security Policy blocks external resource loads

---

## Project Structure

```
src/
├── main/               # Electron main process (Node.js)
│   ├── scanner/        # Auto-discovery for each platform
│   ├── usage/          # Usage API fetchers
│   ├── auth/           # Google OAuth + account linking
│   ├── keystore/       # OS keychain wrapper (keytar)
│   ├── scheduler/      # Auto-refresh timer
│   ├── store/          # App preferences (non-sensitive)
│   └── ipc/            # IPC channel definitions + handlers
├── preload/            # contextBridge — security boundary
├── renderer/           # React UI (Vite)
│   ├── components/     # PlatformCard, UsageBar, badges, etc.
│   ├── pages/          # Overview, Platforms, AddPlatform, Settings
│   ├── store/          # Zustand state
│   └── api/            # Typed IPC wrappers
└── shared/             # Types shared between main and renderer
    └── types.ts
```

---

## Environment Variables Scanned

The app reads these env vars (if set) during the scan:

```
ANTHROPIC_API_KEY
OPENAI_API_KEY
GOOGLE_API_KEY / GEMINI_API_KEY
HUGGINGFACE_TOKEN / HF_TOKEN
GITHUB_TOKEN / GH_TOKEN
GROQ_API_KEY
MISTRAL_API_KEY
COHERE_API_KEY
TOGETHER_API_KEY
REPLICATE_API_TOKEN
PERPLEXITY_API_KEY
```

---

## Google OAuth Setup (Optional)

To enable full Google/Gemini OAuth:

1. Create a project at [console.cloud.google.com](https://console.cloud.google.com)
2. Enable the **Google Identity** API
3. Create OAuth 2.0 credentials → Desktop App
4. Copy the **Client ID**
5. Set it as an environment variable before launching:

```bash
# Windows (PowerShell)
$env:GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
npm run dev

# macOS / Linux
GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com" npm run dev
```

---

## CI / Distribution

GitHub Actions builds on all three platforms automatically on tag push:

```bash
git tag v1.0.0
git push --tags
```

Outputs: `.exe` (Windows), `.dmg` (macOS), `.AppImage` + `.deb` (Linux) — uploaded as release artifacts.

---

## License

MIT
