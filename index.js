const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const { getMenu } = require('./menu');

const MY_NUMBER = '201201446295';

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('./session');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    auth: state,
    browser: ['HELM-MD', 'Chrome', '1.0'],
  });

  if (!sock.authState.creds.registered) {
    const code = await sock.requestPairingCode(MY_NUMBER);
    console.log('==============================');
    console.log('رقمك: ' + MY_NUMBER);
    console.log('كود الربط بتاعك هو: ' + code);
    console.log('روح واتساب > الاجهزة المرتبطة > ربط جهاز > ربط برقم الهاتف');
    console.log('==============================');
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (u) => {
    const { connection, lastDisconnect } = u;
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) start();
    } else if (connection === 'open') {
      console.log('✅ HELM-MD اتصل بنجاح يا حمّو!');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const from = m.key.remoteJid;
    const text = m.message.conversation || m.message.extendedTextMessage?.text || '';
    if (!text.startsWith('.')) return;
    const cmd = text.slice(1).trim().split(' ')[0];
    if (cmd === 'منيو' || cmd === 'menu' || cmd === 'help') {
      const menu = getMenu();
      await sock.sendMessage(from, { image: { url: menu.image }, caption: menu.caption });
    }
    if (cmd === 'بنج' || cmd === 'ping') {
      await sock.sendMessage(from, { text: '🏓 بنج! البوت شغال يا حمّو ☠️' });
    }
    if (cmd === 'المطور' || cmd === 'owner') {
      await sock.sendMessage(from, { text: '💀 المطور: حمّو الحاكم\n📞 01201446295' });
    }
  });
}
start();
