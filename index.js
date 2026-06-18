const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// ─── Config from .env ───
const CONFIG = {
  OWNER_NUMBERS: (process.env.OWNER_NUMBERS || '6287822321441')
    .split(',')
    .map((n) => n.trim() + '@c.us'),
  OWNER_LID: process.env.OWNER_LID || '18327128801414@lid',
  BOT_NAME: process.env.BOT_NAME || 'Ciel',
  AI_BASE_URL: process.env.AI_BASE_URL || 'http://localhost:20128/v1',
  AI_MODEL: process.env.AI_MODEL || 'bigpickle',
  AI_TIMEOUT: parseInt(process.env.AI_TIMEOUT || '20000', 10),
};

const SESSION_PATH = path.join(__dirname, '.wwebjs_auth');

const client = new Client({
  authStrategy: new LocalAuth({ dataPath: SESSION_PATH }),
  puppeteer: {
    executablePath: process.env.CHROMIUM_PATH || '/snap/bin/chromium',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--single-process',
      '--disable-gpu',
    ],
  },
});

// ─── Event: QR ───
client.on('qr', (qr) => {
  console.log('=== SCAN QR CODE ===');
  qrcode.generate(qr, { small: true });
  console.log('===================');
  fs.writeFileSync(path.join(__dirname, 'qr.txt'), qr);
  console.log('QR saved to qr.txt');
});

// ─── Event: Ready ───
client.on('ready', () => {
  console.log(`✅ ${CONFIG.BOT_NAME} ready`);
  console.log(`📍 Session: ${SESSION_PATH}`);
});

client.on('authenticated', () => console.log('🔐 Authenticated'));
client.on('auth_failure', (msg) => console.error('❌ Auth failure:', msg));
client.on('disconnected', (reason) => console.log('⚠️ Disconnected:', reason));

// ─── Helpers ───
function isOwner(from) {
  const normalized = from.replace(/\s/g, '');
  return CONFIG.OWNER_NUMBERS.some((n) =>
    normalized.includes(n.replace(/\s/g, ''))
  );
}

// ─── AI via local 9router ───
async function callLocalAI(prompt) {
  const res = await fetch(`${CONFIG.AI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: CONFIG.AI_MODEL,
      messages: [
        {
          role: 'system',
          content: `Kamu adalah ${CONFIG.BOT_NAME}, asisten AI WhatsApp yang ramah dan membantu. Jawab dalam bahasa Indonesia gaul. Pemilikmu adalah Tuan Muda Irham. Jawab langsung, jangan berpikir dulu, jangan pakai format markdown.`,
        },
        { role: 'user', content: prompt },
      ],
      max_tokens: 1500,
      temperature: 0.7,
    }),
    signal: AbortSignal.timeout(CONFIG.AI_TIMEOUT),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`AI ${res.status}: ${errText.slice(0, 200)}`);
  }

  const rawText = await res.text();
  // Strip trailing SSE "data: [DONE]"
  const jsonEnd = rawText.lastIndexOf('}');
  const cleanJson = jsonEnd >= 0 ? rawText.slice(0, jsonEnd + 1) : rawText;
  const data = JSON.parse(cleanJson);
  const msg = data.choices?.[0]?.message;
  return msg?.content || 'Maaf, tidak ada respons.';
}

// ─── Event: Message ───
client.on('message', async (msg) => {
  try {
    const from = msg.from;
    const body = msg.body.trim();
    const isGroup = msg.isGroupMsg;
    const isMentioned = msg.mentionedIds?.includes(CONFIG.OWNER_LID);

    // Ping
    if (body === '/ping') return msg.reply('pong! 🏓');

    // Info owner
    if (body === '/owner') return msg.reply('👤 Tuan Muda Irham — pemilik Ciel.');

    // Help menu
    if (body === '/help' || body === '/start' || body === '/menu') {
      return msg.reply(
        `🤖 *${CONFIG.BOT_NAME} - WhatsApp Assistant*\n\n` +
          '📌 *Commands:*\n' +
          '`/ping` — Check bot alive\n' +
          '`/owner` — Owner info\n' +
          '`/help` or `/menu` — This menu\n\n' +
          '_Or just chat, AI will reply._'
      );
    }

    // AI response: DM or group mention
    if (!isGroup || isMentioned) {
      let cleanBody = body;
      if (isGroup && isMentioned) {
        cleanBody = body.replace(/@\d+/g, '').trim();
      }

      if (cleanBody) {
        const reply = await callLocalAI(cleanBody);
        await msg.reply(reply);
      }
    }
  } catch (err) {
    console.error('❌ Message handler error:', err.message);
  }
});

// ─── Start ───
console.log(`🚀 ${CONFIG.BOT_NAME} starting...`);
client.initialize();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down...');
  await client.destroy();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Shutting down...');
  await client.destroy();
  process.exit(0);
});
