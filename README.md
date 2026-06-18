# 🤖 CIEL — WhatsApp AI Assistant

A WhatsApp bot powered by **whatsapp-web.js** and a local LLM via an OpenAI-compatible endpoint (9router).

Connect your WhatsApp number, point it at any OpenAI API-compatible backend, and get an AI assistant in your DMs or groups.

## Features

- **Private chat AI** — DM the bot, get instant AI responses
- **Group mentions** — Mention `@Ciel` in a group, bot replies
- **Local LLM** — Runs on your own hardware via 9router / Ollama / vLLM
- **Session persistence** — QR scan once, stays logged in
- **Graceful shutdown** — Cleanly destroys Puppeteer on SIGINT/SIGTERM

## Commands

| Command | Description |
|---------|-------------|
| `/ping` | Check if bot is alive (responds "pong! 🏓") |
| `/owner` | Show owner info |
| `/help` or `/menu` | Show this menu |

Any other message in DM (or mentioning the bot in group) triggers the AI.

## Prerequisites

- Node.js 18+
- An OpenAI-compatible API endpoint (9router, Ollama, vLLM, etc.)
- A Chromium installation (for whatsapp-web.js)

## Setup

```bash
# Clone
git clone https://github.com/irhamkk/wa-bot-assistant
cd wa-bot-assistant

# Install deps
npm install

# Configure
cp .env.example .env
nano .env     # Set your owner number, AI endpoint, etc.

# Start
npm start
```

Scan the QR code with WhatsApp → Linked Devices → Link a Device.

### Chromium path

If Chromium isn't at `/snap/bin/chromium`, set `CHROMIUM_PATH` in `.env`:

```env
CHROMIUM_PATH=/usr/bin/chromium-browser
```

## Configuration

All config via `.env`:

| Variable | Default | Description |
|----------|---------|-------------|
| `OWNER_NUMBERS` | `6287822321441` | Comma-separated owner WA numbers |
| `OWNER_LID` | `18327128801414@lid` | Lid ID for group mention detection |
| `BOT_NAME` | `Ciel` | Bot display name |
| `AI_BASE_URL` | `http://localhost:20128/v1` | OpenAI-compatible endpoint |
| `AI_MODEL` | `bigpickle` | Model name at the endpoint |
| `AI_TIMEOUT` | `20000` | API timeout in ms |

## Tech Stack

- **whatsapp-web.js** — WhatsApp Web automation
- **Puppeteer** — Headless Chromium
- **9router** / any OpenAI-compatible API
- **dotenv** — Environment configuration

## Deployment

Designed for VPS/always-on server. Background with `pm2` or `screen`:

```bash
pm2 start index.js --name ciel-wa-bot
pm2 save
pm2 startup
```

## Notes

- Session data saved to `.wwebjs_auth/` — keep this folder safe between restarts
- QR code also dumped to `qr.txt` in case console scrolls away
- The bot strips trailing `data: [DONE]` from 9router SSE responses

---

Built by [@parsialverse](https://x.com/parsialverse)
