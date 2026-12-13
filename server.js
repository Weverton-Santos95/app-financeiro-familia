// App Financeiro da Família — servidor Node.js.
// Cadastro por família (e-mail+senha com hash scrypt), sessão por token,
// dados isolados por família. Persistência: Postgres gratuito externo
// (DATABASE_URL, ex.: Neon) quando definido; senão arquivo JSON (DATA_FILE).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const PUBLIC = path.join(__dirname, 'public');

let db = { families: [], sessions: {} };
let pool = null;
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
    max: 1, allowExitOnIdle: true
  });
} else {
  try { db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) { /* começa zerado */ }
}
async function loadDb() {
  if (!pool) return;
  await pool.query('CREATE TABLE IF NOT EXISTS app_state (id INT PRIMARY KEY, data JSONB NOT NULL)');
  const r = await pool.query('SELECT data FROM app_state WHERE id = 1');
  if (r.rows.length && r.rows[0].data && Array.isArray(r.rows[0].data.families)) db = r.rows[0].data;
}
// Salva e espera concluir antes de responder: em hospedagem serverless
// (Vercel) a instância pode congelar logo após a resposta, então nada de
// salvar "daqui a pouco" com timer.
async function save() {
  const snapshot = JSON.stringify(db);
  if (pool) {
    await pool.query(
      'INSERT INTO app_state (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data',
      [snapshot]
    );
  } else {
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, snapshot);
    fs.renameSync(tmp, DATA_FILE); // escrita atômica
  }
}

const CATEGORIES = ['Mercado','Moradia','Transporte','Saúde','Lazer','Assinaturas','Contas da casa','Imprevistos','Outros'];
function emptyData() {
  return {
    profiles: [], categories: CATEGORIES.slice(),
    incomes: [], expenses: [], fixed: [], cards: [],
    future: [], investments: [], goals: [],
    settings: { alert1: 70, alert2: 85, saved: 0 }
  };
}
function hashPassword(pw, salt) {
  return crypto.scryptSync(pw, salt, 64).toString('hex');
}
function newToken() { return crypto.randomBytes(32).toString('hex'); }

/* ============================================================
   RECUPERAÇÃO DE SENHA
   - Código de recuperação: mostrado uma única vez (cadastro ou
     regeneração em Ajustes); no servidor fica só o hash scrypt.
   - Token por e-mail: só funciona se RESEND_API_KEY estiver
     configurada no ambiente (plano gratuito, sem cartão). Sem a
     chave, o caminho válido é o código de recuperação.
   ============================================================ */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newRecoveryCode() {
  const bytes = crypto.randomBytes(12);
  const chars = Array.from(bytes, b => CODE_ALPHABET[b % CODE_ALPHABET.length]);
  return chars.slice(0, 4).join('') + '-' + chars.slice(4, 8).join('') + '-' + chars.slice(8, 12).join('');
}
function setRecoveryCode(fam) {
  const code = newRecoveryCode();
  const salt = crypto.randomBytes(16).toString('hex');
  fam.recovery = { salt, hash: hashPassword(code.replace(/-/g, ''), salt), attempts: 0, lockUntil: 0 };
  return code;
}
function checkRecoveryCode(fam, code) {
  if (!fam.recovery) return false;
  if (fam.recovery.lockUntil && Date.now() < fam.recovery.lockUntil) return false;
  const ok = hashPassword(String(code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase(), fam.recovery.salt) === fam.recovery.hash;
  if (ok) { fam.recovery.attempts = 0; fam.recovery.lockUntil = 0; }
  else {
    fam.recovery.attempts = (fam.recovery.attempts || 0) + 1;
    if (fam.recovery.attempts >= 5) { fam.recovery.lockUntil = Date.now() + 15 * 60 * 1000; fam.recovery.attempts = 0; }
  }
  return ok;
}
function resetFamilyPassword(fam, newPassword) {
  fam.salt = crypto.randomBytes(16).toString('hex');
  fam.hash = hashPassword(newPassword, fam.salt);
  fam.resetToken = null;
  for (const t of Object.keys(db.sessions)) if (db.sessions[t] === fam.id) delete db.sessions[t];
}
async function sendResetEmail(email, token) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const from = process.env.RESEND_FROM || 'Finanças da Família <onboarding@resend.dev>';
  const base = process.env.APP_URL || 'https://app-financeiro-familia-liart.vercel.app';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [email],
        subject: 'Redefinir sua senha — Finanças da Família',
        text: 'Você pediu para redefinir a senha da sua família no Finanças da Família.\n\nAbra este link em até 1 hora para criar uma nova senha:\n' + base + '/?reset=' + token + '\n\nSe não foi você, ignore este e-mail.'
      })
    });
    return r.ok;
  } catch (e) { return false; }
}

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 5e6) { reject(new Error('grande demais')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function readRaw(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('grande demais')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
function parseMultipart(buf, contentType) {
  const m = /boundary=(.+)$/.exec(contentType || '');
  if (!m) return null;
  const boundary = Buffer.from('--' + m[1].trim());
  const parts = [];
  let start = buf.indexOf(boundary);
  while (start !== -1) {
    const headerEnd = buf.indexOf('\r\n\r\n', start);
    if (headerEnd === -1) break;
    const header = buf.slice(start + boundary.length, headerEnd).toString();
    const next = buf.indexOf(boundary, headerEnd + 4);
    if (next === -1) break;
    const data = buf.slice(headerEnd + 4, next - 2);
    const nameM = /name="([^"]+)"/.exec(header);
    const fileM = /filename="([^"]*)"/.exec(header);
    const typeM = /Content-Type:\s*([^\r\n]+)/i.exec(header);
    parts.push({ name: nameM ? nameM[1] : '', filename: fileM ? fileM[1] : '', type: typeM ? typeM[1].trim() : '', data });
    start = next;
  }
  return parts;
}
async function handleShareUpload(req, res) {
  try {
    const buf = await readRaw(req, 4.2e6);
    const parts = parseMultipart(buf, req.headers['content-type']) || [];
    const filePart = parts.find(p => p.data && p.data.length > 0 && (p.filename || /image\/|application\/pdf/.test(p.type)));
    const field = n => { const p = parts.find(x => x.name === n); return p ? p.data.toString() : ''; };
    if (!filePart) { res.writeHead(303, { Location: '/?shared=none' }); return res.end(); }
    const sid = crypto.randomBytes(16).toString('hex');
    db.shareTmp = (db.shareTmp || []).filter(s => Date.now() - s.at < 15 * 60 * 1000);
    db.shareTmp.push({ id: sid, name: filePart.filename || 'comprovante', type: filePart.type || 'application/octet-stream', data: filePart.data.toString('base64'), title: field('title'), text: field('text'), at: Date.now() });
    await save();
    res.writeHead(303, { Location: '/?shared=server&sid=' + sid });
    return res.end();
  } catch (e) {
    res.writeHead(303, { Location: '/?shared=big' });
    return res.end();
  }
}
async function handleShareFile(req, res, url) {
  const sid = url.searchParams.get('sid') || '';
  db.shareTmp = (db.shareTmp || []).filter(s => Date.now() - s.at < 15 * 60 * 1000);
  const idx = db.shareTmp.findIndex(s => s.id === sid);
  if (idx === -1) return send(res, 404, { error: 'Arquivo não encontrado ou expirado.' });
  const item = db.shareTmp.splice(idx, 1)[0];
  await save();
  return send(res, 200, { name: item.name, type: item.type, data: item.data, title: item.title, text: item.text });
}
function authFamily(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token || !db.sessions[token]) return null;
  return db.families.find(f => f.id === db.sessions[token]) || null;
}

const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon' };

let queue = Promise.resolve();
function handler(req, res) {
  // Serializa as requisições desta instância e recarrega o estado do
  // Postgres a cada chamada de API: outra instância (o celular da outra
  // pessoa) pode ter gravado depois que esta carregou.
  queue = queue.then(async () => {
    const url0 = new URL(req.url, 'http://x');
    if (pool && (url0.pathname.startsWith('/api/') || url0.pathname === '/share')) await loadDb();
    await handle(req, res);
  }).catch(e => { console.error(e); try { send(res, 500, { error: 'Erro no servidor.' }); } catch (_) {} });
  return queue;
}
async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/register' && req.method === 'POST') {
      const { familyName, email, password } = await readBody(req);
      const em = String(email || '').trim().toLowerCase();
      if (!em.includes('@') || !password || password.length < 6)
        return send(res, 400, { error: 'Informe um e-mail válido e senha com pelo menos 6 caracteres.' });
      if (db.families.some(f => f.email === em))
        return send(res, 409, { error: 'Já existe uma família cadastrada com esse e-mail.' });
      const salt = crypto.randomBytes(16).toString('hex');
      const fam = { id: crypto.randomUUID(), name: String(familyName || 'Minha família').slice(0, 80),
        email: em, salt, hash: hashPassword(password, salt), data: emptyData(), createdAt: Date.now(), lastSeenAt: Date.now() };
      const recoveryCode = setRecoveryCode(fam);
      db.families.push(fam);
      const token = newToken(); db.sessions[token] = fam.id; await save();
      return send(res, 201, { token, family: { name: fam.name, email: fam.email }, data: fam.data, recoveryCode });
    }
    if (url.pathname === '/api/recovery-code' && req.method === 'POST') {
      const fam = authFamily(req);
      if (!fam) return send(res, 401, { error: 'Sessão expirada. Entre de novo.' });
      const { password } = await readBody(req);
      if (hashPassword(String(password || ''), fam.salt) !== fam.hash)
        return send(res, 401, { error: 'Senha incorreta.' });
      const recoveryCode = setRecoveryCode(fam);
      await save();
      return send(res, 200, { recoveryCode });
    }
    if (url.pathname === '/api/forgot-password' && req.method === 'POST') {
      const { email } = await readBody(req);
      const em = String(email || '').trim().toLowerCase();
      const fam = db.families.find(f => f.email === em);
      let emailSent = false;
      if (fam && process.env.RESEND_API_KEY) {
        const token = newToken();
        fam.resetToken = { hash: crypto.createHash('sha256').update(token).digest('hex'), exp: Date.now() + 60 * 60 * 1000 };
        await save();
        emailSent = await sendResetEmail(em, token);
        if (!emailSent) { fam.resetToken = null; await save(); }
      }
      // Resposta igual exista ou não a conta: não revela cadastro.
      return send(res, 200, { ok: true, emailEnabled: !!process.env.RESEND_API_KEY, emailSent });
    }
    if (url.pathname === '/api/reset-password' && req.method === 'POST') {
      const { email, code, token, newPassword } = await readBody(req);
      if (!newPassword || String(newPassword).length < 6)
        return send(res, 400, { error: 'A nova senha precisa de pelo menos 6 caracteres.' });
      let fam = null;
      if (token) {
        const th = crypto.createHash('sha256').update(String(token)).digest('hex');
        fam = db.families.find(f => f.resetToken && f.resetToken.hash === th && f.resetToken.exp > Date.now()) || null;
        if (!fam) return send(res, 400, { error: 'Link inválido ou expirado. Peça um novo.' });
      } else {
        const em = String(email || '').trim().toLowerCase();
        fam = db.families.find(f => f.email === em) || null;
        if (!fam || !checkRecoveryCode(fam, code)) {
          if (fam) await save();
          return send(res, 401, { error: 'E-mail ou código de recuperação incorretos.' });
        }
      }
      resetFamilyPassword(fam, String(newPassword));
      const recoveryCode = setRecoveryCode(fam);
      await save();
      return send(res, 200, { ok: true, recoveryCode });
    }
    if (url.pathname === '/api/login' && req.method === 'POST') {
      const { email, password } = await readBody(req);
      const em = String(email || '').trim().toLowerCase();
      const fam = db.families.find(f => f.email === em);
      if (!fam || hashPassword(String(password || ''), fam.salt) !== fam.hash)
        return send(res, 401, { error: 'E-mail ou senha incorretos.' });
      const token = newToken(); db.sessions[token] = fam.id; fam.lastSeenAt = Date.now(); await save();
      return send(res, 200, { token, family: { name: fam.name, email: fam.email }, data: fam.data });
    }
    if (url.pathname === '/api/data' && req.method === 'GET') {
      const fam = authFamily(req);
      if (!fam) return send(res, 401, { error: 'Sessão expirada. Entre de novo.' });
      if (Date.now() - (fam.lastSeenAt || 0) > 3600000) { fam.lastSeenAt = Date.now(); await save(); }
      return send(res, 200, { family: { name: fam.name, email: fam.email }, data: fam.data });
    }
    if (url.pathname === '/api/data' && req.method === 'PUT') {
      const fam = authFamily(req);
      if (!fam) return send(res, 401, { error: 'Sessão expirada. Entre de novo.' });
      const { data } = await readBody(req);
      if (!data || typeof data !== 'object') return send(res, 400, { error: 'Dados inválidos.' });
      fam.data = data; fam.lastSeenAt = Date.now(); await save();
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/delete-account' && req.method === 'POST') {
      const { email, password } = await readBody(req);
      const em = String(email || '').trim().toLowerCase();
      const fam = db.families.find(f => f.email === em);
      if (!fam || hashPassword(String(password || ''), fam.salt) !== fam.hash)
        return send(res, 401, { error: 'E-mail ou senha incorretos.' });
      db.families = db.families.filter(f => f.id !== fam.id);
      for (const t of Object.keys(db.sessions)) if (db.sessions[t] === fam.id) delete db.sessions[t];
      await save();
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/logout' && req.method === 'POST') {
      const h = req.headers.authorization || '';
      if (h.startsWith('Bearer ')) delete db.sessions[h.slice(7)];
      await save(); return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/admin-stats' && req.method === 'GET') {
      const fam = authFamily(req);
      const admin = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      if (!fam || !admin || fam.email !== admin) return send(res, 403, { error: 'Sem acesso.' });
      const now = Date.now(), day = 86400000;
      const list = db.families.map(f => ({
        createdAt: f.createdAt || null,
        lastSeenAt: f.lastSeenAt || null,
        profiles: (f.data && f.data.profiles || []).length,
        expenses: (f.data && f.data.expenses || []).length,
        cards: (f.data && f.data.cards || []).length,
      }));
      const active = d => list.filter(f => f.lastSeenAt && now - f.lastSeenAt <= d * day).length;
      const byDay = [];
      for (let i = 13; i >= 0; i--) {
        const start = new Date(now - i * day); start.setHours(0, 0, 0, 0);
        byDay.push({ date: start.toISOString().slice(0, 10), n: list.filter(f => f.createdAt >= start.getTime() && f.createdAt < start.getTime() + day).length });
      }
      return send(res, 200, {
        families: list.length,
        profiles: list.reduce((a, f) => a + f.profiles, 0),
        active7d: active(7), active30d: active(30),
        new7d: list.filter(f => f.createdAt && now - f.createdAt <= 7 * day).length,
        byDay, list: list.sort((a, b) => (b.lastSeenAt || 0) - (a.lastSeenAt || 0)),
      });
    }
    if (url.pathname === '/share' && req.method === 'POST') return handleShareUpload(req, res);
    if (url.pathname === '/api/share-file' && req.method === 'GET') return handleShareFile(req, res, url);
    if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'Não encontrado.' });

    // arquivos estáticos
    let file = url.pathname === '/' ? '/index.html' : url.pathname;
    const full = path.normalize(path.join(PUBLIC, file));
    if (!full.startsWith(PUBLIC) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Não encontrado');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  } catch (e) {
    send(res, 500, { error: 'Erro no servidor.' });
  }
}
module.exports = handler;
if (require.main === module) {
  const server = http.createServer(handler);
  loadDb()
    .then(() => server.listen(PORT, () => console.log(
      'App Financeiro da Família rodando na porta ' + PORT +
      (pool ? ' (dados no Postgres externo)' : ' (dados em arquivo local)'))))
    .catch(e => { console.error('Falha ao carregar o banco:', e.message); process.exit(1); });
}
