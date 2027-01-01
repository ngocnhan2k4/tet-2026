'use strict';
// CHỢ TẾT: server (HTTP + WebSocket), cổng 3979
// Mỗi khu chơi là một file trong games/: baucua, shop, thaydo, daga, loto, boc; thêm events (sự kiện chợ).
// Thêm khu mới: tạo games/<khu>.js có { open, tick, handlers, pending, pub, me } rồi thêm vào GAMES bên dưới.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const os = require('os');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { } // đọc .env nếu có (Node ≥ 20.12)
const core = require('./lib/core');
const P = require('./lib/progress');
const TG = require('./lib/telegram');
const cua = require('./lib/cua');
const quanly = require('./lib/quanly');
const { MongoStore } = require('./lib/store');
const { S, players, now, clamp, isNum, cleanText, fmt, short, online, send, toast, toastAll, netWorth, wearing, zoneOf, near } = core;

const chatLog = []; // các câu chat gần nhất, lưu cả ở meta "chat" nên khởi động lại vẫn còn

const baucua = require('./games/baucua');
const shop = require('./games/shop');
const thaydo = require('./games/thaydo');
const daga = require('./games/daga');
const loto = require('./games/loto');
const bocGame = require('./games/boc');
const banca = require('./games/banca');
const chocu = require('./lib/chocu');
const village = require('./games/village');
const events = require('./games/events');
const noel = require('./games/noel');
const tetduong = require('./games/tetduong');
const phongchoi = require('./games/phong');
const board = require('./lib/board');
const admin = require('./lib/admin');
const guard = require('./lib/guard');
const xe = require('./games/xe');
const hoi = require('./games/hoi');
const oaq = require('./games/oaq');
const ngua = require('./games/ngua');
const caro = require('./games/caro');
const cotuong = require('./games/cotuong');
const banbe = require('./games/banbe');
const bangtin = require('./games/bangtin');
const ochu = require('./games/ochu');
const thiep = require('./games/thiep');
const gachien = require('./games/gachien');
const dapnieu = require('./games/dapnieu');
const cong = require('./games/cong');
const nemcon = require('./games/nemcon');
const nhaysap = require('./games/nhaysap');
const dotrangan = require('./games/dotrangan'), hoca = require('./games/hoca'), gapthu = require('./games/gapthu');
const keoco = require('./games/keoco');
const taxi = require('./games/taxi');
const thuyen = require('./games/thuyen');
const choitrau = require('./games/choitrau');
const GAMES = [baucua, shop, thaydo, daga, loto, bocGame, banca, events, noel, tetduong, phongchoi, village, xe, taxi, hoi, oaq, ngua, caro, cotuong, banbe, bangtin, ochu, thiep, gachien, dapnieu, cong, nemcon, nhaysap, dotrangan, hoca, gapthu, keoco, thuyen, choitrau];

const PORT = Number(process.env.PORT) || 3979;
const IS_MAIN = require.main === module; // false khi test.js require file này
// Math.random đoán được: thấy đủ số nó sinh ra (vị trí cá gửi xuống máy khách) là tính ngược ra ván sau. Chạy thật thì
// mọi trò (bầu cua, bài, lô tô, bắn cá...) đều rút bằng bộ sinh số của hệ điều hành
if (IS_MAIN) { // lấy số ngẫu nhiên của hệ điều hành theo từng mẻ cho nhanh, vẫn không đoán trước được
  const pool = Buffer.alloc(16384); let at = pool.length;
  Math.random = () => { if (at >= pool.length) { crypto.randomFillSync(pool); at = 0; } const v = (pool.readUInt32LE(at) * 2 ** 21 + (pool.readUInt32LE(at + 4) >>> 11)) / 2 ** 53; at += 8; return v; };
}
const PUB = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  let p = '/';
  try { p = decodeURIComponent(req.url.split('?')[0]); } catch { }
  if (p === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok ' + online().length); } // số người đang chơi, xem trước khi khởi động lại
  if (quanly.duong && (p === quanly.duong || p.startsWith(quanly.duong + '/'))) return quanly.trang(req, res, p, { readJson, login, logout, userFromSession, ip: clientIp(req) }).catch((e) => { console.error('[!] Lỗi trang quản lý:', e.message); if (!res.headersSent) sendJson(res, 500, { loi: 'Lỗi máy chủ' }); });
  if (!cua.qua(req)) return cua.chan(req, res, p, { readJson, limited: () => rateLimited(clientIp(req)) });
  if (req.method === 'GET' && p === '/api/config') return sendJson(res, 200, clientConfig());
  if (req.method === 'POST' && p === '/api/anh') return bangtin.nhan(req, res, { sendJson, userFromSession }).catch((e) => { console.error('[!] Lỗi nhận ảnh:', e.message); if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'Lỗi máy chủ, thử lại sau' }); });
  if ((req.method === 'GET' || req.method === 'HEAD') && p.startsWith('/bt/')) return bangtin.tra(req, res, p).catch((e) => { console.error('[!] Lỗi gửi ảnh:', e.message); if (!res.headersSent) { res.writeHead(500); res.end(); } });
  if (req.method === 'POST' && p.startsWith('/api/')) return handleApi(req, res, p);
  if (p === '/') p = '/index.html';
  if (p.includes('\0')) { res.writeHead(400); return res.end(); } // fs.readFile ném lỗi ngay với ký tự này, từng làm sập server
  const fp = path.normalize(path.join(PUB, p));
  if (!fp.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  loadFile(fp, (err, f) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    if (p === '/index.html') f = withOrigin(f, req);
    const { data, type } = f;
    const dau = (req.url.split('?v=')[1] || ''), dung = dau && dau === dauCua(f); // địa chỉ mang dấu nội dung: giữ mãi được, tệp đổi thì dấu đổi theo
    const head = { 'Content-Type': type, 'Cache-Control': dung ? 'public, max-age=31536000, immutable' : p.startsWith('/vendor/') ? 'public, max-age=604800' : 'no-cache', ETag: f.tag }; // thư viện 3D ít đổi: máy khách giữ 1 tuần
    if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, head); return res.end(); } // máy khách đã có bản này
    if (f.gz) head.Vary = 'Accept-Encoding';
    if (!f.gz || !/gzip/.test(req.headers['accept-encoding'] || '')) { res.writeHead(200, head); return res.end(data); }
    head['Content-Encoding'] = 'gzip'; res.writeHead(200, head); res.end(f.gz);
  });
});
const files = new Map(); // đường dẫn -> { mtime, data, gz, tag, type }: nén một lần rồi giữ lại, máy chủ free yếu nên không nén mỗi lượt tải
function loadFile(fp, cb) {
  fs.stat(fp, (e, s) => {
    if (e || !s.isFile()) return cb(e || new Error('không phải file'));
    const old = files.get(fp); if (old && old.mtime === s.mtimeMs) return cb(null, old);
    fs.readFile(fp, (e2, data) => {
      if (e2) return cb(e2);
      const f = { mtime: s.mtimeMs, data, gz: null, type: MIME[path.extname(fp)] || 'application/octet-stream', tag: '"' + crypto.createHash('sha1').update(data).digest('base64url').slice(0, 16) + '"' };
      const done = () => { files.set(fp, f); cb(null, f); };
      if (!/text|script|json|svg/.test(f.type)) return done();
      zlib.gzip(data, { level: 9 }, (e3, z) => { if (!e3) f.gz = z; done(); });
    });
  });
}
// Ảnh và link xem trước khi chia sẻ (thẻ og:) phải là địa chỉ đầy đủ: lấy theo tên miền khách đang mở, đổi nhà cung cấp cũng không phải sửa
const dauCua = (f) => f.tag.slice(1, 11);
const MA = /(<script[^>]* src="|<link rel="stylesheet" href=")([a-z0-9-]+\.(?:js|css))"/g; let ma = { key: '', dau: new Map() };
const MODUN = ['village3d.js', 'danhlam3d.js', 'nam3d.js', 'tay3d.js', 'disan3d.js', 'dao3d.js']; // do mã 3D tự nạp, nên khai dấu qua bản đồ nạp (importmap)
function dauMa(html) { // dấu nội dung của mọi tệp mã trong trang; tệp nào đổi (kể cả lúc máy chủ đang chạy) thì tính lại
  const ten = [...html.matchAll(MA)].map((m) => m[2]).concat(MODUN), key = ten.map((n) => { try { return fs.statSync(path.join(PUB, n)).mtimeMs; } catch { return 0; } }).join();
  if (key !== ma.key) ma = { key, dau: new Map(ten.map((n) => { try { return [n, crypto.createHash('sha1').update(fs.readFileSync(path.join(PUB, n))).digest('base64url').slice(0, 10)]; } catch { return [n, '']; } })) };
  return ma;
}
let shared = { from: null, origin: '', key: '', f: null };
function withOrigin(f, req) {
  const host = String(req.headers.host || ''), origin = /^[a-z0-9.-]{1,120}(:\d{1,5})?$/i.test(host) ? `${req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'}://${host}` : '';
  const goc = f.data.toString('utf8'), d = dauMa(goc);
  if (shared.from !== f || shared.origin !== origin || shared.key !== d.key) {
    const data = Buffer.from(goc.replace(MA, (q, a, n) => (d.dau.get(n) ? `${a}${n}?v=${d.dau.get(n)}"` : q)).replace('<script type="module"', `<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(MODUN.filter((n) => d.dau.get(n)).map((n) => ['./' + n, `./${n}?v=${d.dau.get(n)}`])) })}</script>\n<script type="module"`).replaceAll('%ORIGIN%', origin).replace('%BAN%', require('./package.json').version));
    shared = { from: f, origin, key: d.key, f: { ...f, data, gz: zlib.gzipSync(data), tag: '"' + crypto.createHash('sha1').update(data).digest('base64url').slice(0, 16) + '"' } };
  }
  return shared.f;
}
function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
// Thống kê gửi dữ liệu người chơi sang Google nên mặc định tắt, muốn bật phải đặt THONG_KE=1.
// Cấu hình Firebase Analytics cho trình duyệt (đây là thông tin công khai theo thiết kế của Firebase)
function clientConfig() {
  const e = process.env;
  const fb = e.THONG_KE === '1' && e.FIREBASE_API_KEY && e.FIREBASE_APP_ID && e.FIREBASE_MEASUREMENT_ID ? {
    apiKey: e.FIREBASE_API_KEY, authDomain: e.FIREBASE_AUTH_DOMAIN || undefined, projectId: e.FIREBASE_PROJECT_ID || undefined,
    appId: e.FIREBASE_APP_ID, measurementId: e.FIREBASE_MEASUREMENT_ID, messagingSenderId: e.FIREBASE_MESSAGING_SENDER_ID || undefined,
  } : null;
  return { firebase: fb };
}

// ---------- người chơi ----------
function newPlayer(token) {
  return {
    token, id: token, username: null, name: 'Khách',
    x: S.SPAWN.x + core.rnd(-24, 24), y: S.SPAWN.y + core.rnd(-8, 8), dir: 'down', moving: false,
    look: { skin: 0, hair: 0, shirt: 0, pants: 0 },
    owned: [], equip: { hat: null, shirt: null, acc: null, chu: null },
    money: S.START_MONEY, mute: 0, ban: 0, duyet: false, dy: quanly.cleanDy(), lastAct: 0, chat: '', chatUntil: 0, emote: -1, emoteUntil: 0, tutorial: false,
    lastBeg: 0, lastChatQ: 0, ws: null,
    daily: P.blankDaily(), stats: P.blankStats(), ach: [], title: '', wtitles: [], bb: { f: [], x: [] }, bt: bangtin.clean(), ochu: null, thiep: { in: [], day: '', to: [] }, gc: null, hc: null, thu: null, cs: null, tt: null, season: { week: '', profit: 0, prev: null },
    ...village.blankPlayer(),
  };
}
function cleanLook(l) {
  const o = { skin: 0, hair: 0, shirt: 0, pants: 0, style: 0 };
  if (l && typeof l === 'object') for (const k of Object.keys(o)) {
    const v = l[k] | 0; o[k] = clamp(v, 0, S.LOOKS[k].length - 1);
  }
  return o;
}
const num = (v, d = 0) => (isNum(v) ? v : d);
// Xổ số đã bỏ hẳn (30/12/2026): vé chưa xổ được trả lại đủ xu, một lần, vì lần ghi sau đó vso đã trống
const GIA_VE = 10000;
function hoanVe(p, v) {
  const n = v && Array.isArray(v.t) ? Math.min(200, v.t.filter((x) => Array.isArray(x) && /^\d{6}$/.test(x[1])).length) : 0; if (!n) return;
  p.hoanVe = n; p.money += n * GIA_VE; p.mail.push(`🎟️ Xổ số Ngọc Nhân đã đóng hẳn. Chợ hoàn lại ${fmt(n * GIA_VE)} cho ${n} tờ vé chưa xổ của bạn.`);
}
function cleanDaily(d) {
  const o = P.blankDaily();
  if (!d || typeof d !== 'object') return o;
  if (typeof d.day === 'string') o.day = d.day;
  o.claimed = !!d.claimed; o.fb = clamp(num(d.fb) | 0, 0, 99); o.beg = clamp(num(d.beg) | 0, 0, 999); o.pig = clamp(num(d.pig) | 0, 0, S.PIG_DAY); o.thuyen = clamp(num(d.thuyen) | 0, 0, 99); o.trau = clamp(num(d.trau) | 0, 0, 99); o.nieu = clamp(num(d.nieu) | 0, 0, 99); o.cong = clamp(num(d.cong) | 0, 0, 99); o.con = clamp(num(d.con) | 0, 0, 99); o.sap = clamp(num(d.sap) | 0, 0, 99); o.dota = clamp(num(d.dota) | 0, 0, 99); o.keo = clamp(num(d.keo) | 0, 0, 99); o.gap = clamp(num(d.gap) | 0, 0, 99); o.caDon = clamp(num(d.caDon) | 0, 0, 999999); o.caBi = clamp(num(d.caBi) | 0, 0, 511); o.tl = clamp(num(d.tl) | 0, -1e9, 1e9); o.got = clamp(num(d.got) | 0, 0, 1e9); o.ca = clamp(num(d.ca) | 0, 0, 1e9);
  o.streak = clamp(num(d.streak) | 0, 0, 7); if (typeof d.streakDay === 'string') o.streakDay = d.streakDay;
  if (Array.isArray(d.quests)) o.quests = d.quests.filter((q) => q && S.QUESTS[q.id]).slice(0, S.QUESTS_PER_DAY).map((q) => ({ id: q.id, n: clamp(num(q.n) | 0, 0, S.QUESTS[q.id].goal), done: !!q.done }));
  if (d.tro && typeof d.tro === 'object') { o.tro = {}; for (const k of Object.keys(S.TRO)) if (d.tro[k] > 0) o.tro[k] = clamp(num(d.tro[k]) | 0, 0, 99); }
  if (typeof d.gift === 'string') o.gift = d.gift; if (typeof d.oaq === 'string') o.oaq = d.oaq; if (typeof d.ngua === 'string') o.ngua = d.ngua; if (typeof d.caro === 'string') o.caro = d.caro; if (typeof d.cot === 'string') o.cot = d.cot;
  if (d.wk && typeof d.wk.week === 'string' && Array.isArray(d.wk.q)) o.wk = { week: d.wk.week, q: d.wk.q.filter((q) => q && S.WEEKLY[q.id]).slice(0, S.WEEKLY_N).map((q) => ({ id: q.id, n: clamp(num(q.n) | 0, 0, S.WEEKLY[q.id].goal), done: !!q.done })), ...(d.wk.ca > 0 ? { ca: clamp(num(d.wk.ca) | 0, 0, 1e9) } : {}) };
  if (d.que && S.QUE[d.que.kind]) o.que = { kind: d.que.kind, verse: cleanText(d.que.verse, 200) };
  return o;
}
function cleanSeason(s) {
  const one = (x) => (x && typeof x.week === 'string' ? { week: x.week, profit: Math.round(num(x.profit)) } : null);
  const a = one(s);
  return a ? { ...a, prev: one(s.prev) } : { week: '', profit: 0, prev: null };
}
// Tên hiển thị: chỉ quản lý thật mới mang tên nghe như ban quản lý
function safeName(p, raw) {
  const n = cleanText(raw, 16) || p.username, k = n.toLowerCase();
  for (const q of players.values()) if (q !== p && q.username === k) return p.username; // không mượn tên đăng nhập của người khác, kẻo quản lý phạt nhầm
  return admin.reserved(n) && !admin.isAdmin(p) ? (admin.reserved(p.username) ? 'Khách ' + p.id.slice(0, 4) : p.username) : n;
}
function playerFromDoc(d) {
  const p = newPlayer(d._id);
  p.username = d.username; p.name = safeName(p, d.displayName); p.mute = num(d.mute); p.ban = num(d.ban); p.duyet = d.duyet === true; p.dy = quanly.cleanDy(d.dy); p.look = cleanLook(d.look);
  p.money = isNum(d.money) ? Math.max(0, Math.round(d.money)) : S.START_MONEY;
  p.owned = Array.isArray(d.owned) ? [...new Set(d.owned.filter((id) => S.ITEMS[id]))] : [];
  for (const slot of S.SLOTS) { const id = d.equip && d.equip[slot]; p.equip[slot] = id && p.owned.includes(id) && S.ITEMS[id].slot === slot ? id : null; }
  p.moi = d.moi && typeof d.moi.by === 'string' ? { by: d.moi.by, days: num(d.moi.days), done: !!d.moi.done } : null; p.moiN = num(d.moiN);
  p.lastSeen = d.lastSeen || 0; p.born = d.createdAt ? +new Date(d.createdAt) || 0 : 0;
  p.bb = banbe.clean(d.bb); p.bt = bangtin.clean(d.bt); p.ochu = ochu.clean(d.ochu); p.thiep = thiep.clean(d.thiep); p.gc = gachien.clean(d.gc); p.hc = hoca.clean(d.hc); p.thu = gapthu.clean(d.thu); p.cs = banca.cleanSo(d.cs); p.tt = P.cleanTT(d.tt); p.net = typeof d.net === 'string' ? d.net.slice(0, 12) : '';
  p.daily = cleanDaily(d.daily);
  if (d.stats && typeof d.stats === 'object') for (const k of Object.keys(p.stats)) p.stats[k] = Math.max(0, num(d.stats[k]));
  p.ach = Array.isArray(d.ach) ? [...new Set(d.ach.filter((id) => S.ACHIEVEMENTS[id]))] : [];
  p.wtitles = Array.isArray(d.wtitles) ? d.wtitles.filter((x) => typeof x === 'string').map((x) => x.slice(0, 60)) : [];
  p.season = cleanSeason(d.season); p.tutorial = !!d.tutorial;
  Object.assign(p, village.cleanPlayer(d));
  hoanVe(p, d.vso);
  P.setTitle(p, typeof d.title === 'string' ? d.title : '');
  return p;
}
const publicUser = (p) => ({ id: p.id, username: p.username, displayName: p.name, look: p.look });
const pendingFor = (token) => GAMES.reduce((s, g) => s + g.pending(token), 0);
core.pendingFor = (token) => pendingFor(token); // tiền đang treo ở các ván chưa trả
function openMarket() { core.state.phase = 'playing'; for (const g of GAMES) g.open(); }

// ---------- tài khoản: đăng ký / đăng nhập / phiên ----------
const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const SESSION_DAYS = 30, AUTH_LIMIT = 10; // tối đa 10 lần thử mỗi phút mỗi IP
let store = null;
function useStore(st) { store = st; core.store = st; P.season.store = st; }
const sha256 = (t) => crypto.createHash('sha256').update(t).digest('hex');
const scryptAsync = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(k))));
async function hashPassword(pw) { const salt = crypto.randomBytes(16).toString('hex'); return { salt, passHash: (await scryptAsync(pw, salt)).toString('hex') }; }
async function verifyPassword(pw, salt, hash) {
  const k = await scryptAsync(String(pw), salt), h = Buffer.from(hash, 'hex');
  return h.length === k.length && crypto.timingSafeEqual(h, k);
}
// IP thật của khách. Trên Render, Cloudflare tự ghi cf-connecting-ip; phần đầu x-forwarded-for thì ai cũng giả được để né giới hạn.
function clientIp(req) {
  const h = req.headers;
  const from = req.socket.remoteAddress || '?';
  if (h['x-real-ip'] && /^(::ffff:)?127\.|^::1$/.test(from)) return String(h['x-real-ip']).trim(); // nginx trên cùng máy ghi IP thật vào đây (đè lên thứ khách tự gửi)
  return String((process.env.RENDER && (h['cf-connecting-ip'] || String(h['x-forwarded-for'] || '').split(',').pop())) || req.socket.remoteAddress || '?').trim();
}
const SIGNUP_LIMIT = 20; // tài khoản mới mỗi giờ mỗi IP (cả nhóm bạn chung wifi vẫn đủ)
const newAccs = new Map(); // ip -> các mốc tạo tài khoản
const authHits = new Map(); // ip -> các mốc thời gian thử
function rateLimited(ip, t = now()) {
  if (authHits.size > 5000) for (const [k, a] of authHits) if (t - a[a.length - 1] > 60000) authHits.delete(k);
  const arr = (authHits.get(ip) || []).filter((x) => t - x < 60000); arr.push(t); authHits.set(ip, arr);
  return arr.length > AUTH_LIMIT;
}
async function newSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await store.createSession({ hash: sha256(token), userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 864e5) });
  return token;
}
const normName = (u) => (typeof u === 'string' ? u.trim().toLowerCase() : '');
const netOf = (ip) => sha256('net' + ip).slice(0, 12); // dấu vết địa chỉ mạng, chỉ để biết hai nick có chung chỗ không
async function signup(username, password, ip = 'local', ref = '') {
  if (rateLimited(ip)) return { ok: false, error: 'Thử quá nhiều lần, đợi 1 phút rồi thử lại.' };
  username = normName(username);
  if (!USERNAME_RE.test(username)) return { ok: false, error: 'Tên đăng nhập 3–20 ký tự, chỉ gồm chữ thường không dấu, số và dấu _' };
  if (typeof password !== 'string' || password.length < 6 || password.length > 100) return { ok: false, error: 'Mật khẩu tối thiểu 6 ký tự' };
  if (IS_MAIN && admin.isAdmin({ username }) && !/^(::ffff:)?127\.|^::1$|^local$/.test(ip)) return { ok: false, error: 'Tên này dành cho ban quản lý' };
  const made = (newAccs.get(ip) || []).filter((x) => now() - x < 3600e3);
  if (made.length >= SIGNUP_LIMIT) return { ok: false, error: 'Mạng này vừa tạo nhiều tài khoản quá, một tiếng nữa thử lại nhé.' };
  const slot = now(); made.push(slot); newAccs.set(ip, made); // giữ chỗ trước mọi lệnh await
  const giveBack = () => { const l = newAccs.get(ip) || [], k = l.indexOf(slot); if (k >= 0) l.splice(k, 1); };
  const id = crypto.randomBytes(6).toString('hex');
  const doc = {
    _id: id, username, ...(await hashPassword(password)), displayName: username,
    look: { skin: 0, hair: 0, shirt: 0, pants: 0 }, money: S.START_MONEY, owned: [], equip: { hat: null, shirt: null, acc: null, chu: null },
    createdAt: new Date(), lastSeen: Date.now(),
  };
  // người rủ: phải là tài khoản có thật và không vào cùng địa chỉ mạng (chặn tự rủ mình bằng nick phụ)
  const by = ref ? [...players.values()].find((x) => x.username === normName(ref)) : null;
  const net = by && (by.ip ? netOf(by.ip) : by.net); if (net && net !== netOf(ip)) doc.moi = { by: by.id, days: 0, done: false };
  try { await store.createUser(doc); } catch (e) { giveBack(); if (e && e.code === 'dup') return { ok: false, error: 'Tên đăng nhập đã có người dùng' }; throw e; }
  const p = playerFromDoc(doc); p.synced = true; players.set(id, p); markSaved(p);
  TG.notify(`🆕 Người chơi mới: <b>${TG.esc(username)}</b> · tổng ${[...players.values()].filter((x) => x.username).length} tài khoản. Vào trang quản lý để duyệt.`);
  return { ok: true, session: await newSession(id), user: publicUser(p) };
}
const DUMMY_SALT = crypto.randomBytes(16).toString('hex');
async function login(username, password, ip = 'local') {
  if (rateLimited(ip)) return { ok: false, error: 'Thử quá nhiều lần, đợi 1 phút rồi thử lại.' };
  username = normName(username);
  const u = USERNAME_RE.test(username) ? await store.findUserByName(username) : null;
  const good = u ? await verifyPassword(password || '', u.salt, u.passHash) : (await scryptAsync('x', DUMMY_SALT), false); // tốn thời gian như nhau
  if (!good) return { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu' };
  let p = players.get(u._id);
  if (!p) { p = playerFromDoc(u); p.synced = true; players.set(u._id, p); markSaved(p); }
  return { ok: true, session: await newSession(u._id), user: publicUser(p) };
}
async function logout(token) { if (typeof token === 'string' && token.length === 64) await store.deleteSession(sha256(token)); return { ok: true }; }
async function changePassword(token, oldPw, newPw, ip = 'local') {
  if (rateLimited(ip)) return { ok: false, error: 'Thử quá nhiều lần, đợi 1 phút rồi thử lại.' };
  const p = await userFromSession(token);
  if (!p) return { ok: false, error: 'Phiên đăng nhập đã hết hạn, đăng nhập lại nhé.' };
  if (typeof newPw !== 'string' || newPw.length < 6 || newPw.length > 100) return { ok: false, error: 'Mật khẩu mới tối thiểu 6 ký tự' };
  const u = await store.findUserByName(p.username);
  if (!u || typeof oldPw !== 'string' || !(await verifyPassword(oldPw, u.salt, u.passHash))) return { ok: false, error: 'Mật khẩu hiện tại không đúng' };
  await store.setPassword(p.id, await hashPassword(newPw));
  await store.deleteOtherSessions(p.id, sha256(token)); // máy khác phải đăng nhập lại
  if (p.ws && p.ws.sess && p.ws.sess !== sha256(token)) { try { p.ws.send(JSON.stringify({ t: 'auth_fail' })); p.ws.close(4001, 'reset'); } catch { } }
  return { ok: true };
}
async function userFromSession(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  const sess = await store.findSession(sha256(token));
  if (!sess) return null;
  if (!players.has(sess.userId)) { // vừa đăng ký ở server cũ, lúc server này đã nạp xong danh sách
    const d = await store.findUserById(sess.userId); if (d && !players.has(d._id)) { const p = playerFromDoc(d); p.synced = true; players.set(d._id, p); markSaved(p); }
  }
  return players.get(sess.userId) || null;
}
// Deploy trên Render: server mới nạp dữ liệu và mở cửa trong khi server cũ còn chạy thêm một lúc.
// Nên lần đầu mỗi người vào server này thì đọc lại từ DB, không thì phần chơi ở server cũ bị bản cũ đè mất.
const bootAt = now();
async function syncOnce(p) {
  if (p.synced) return;
  if (IS_MAIN && !process.env.RENDER) { p.synced = true; return; } // máy chủ riêng chỉ chạy một tiến trình: đọc lại chỉ tổ đè mất tiền vừa đổi
  const d = await store.findUserById(p.id);
  if (d && !p.synced && !p.ws) { const q = playerFromDoc(d); Object.assign(p, q); if (!q.hoanVe) markSaved(p); }
  p.synced = true;
  if (IS_MAIN && now() - bootAt < 5 * 60000) { await village.load(store); await loadChat(); }
}
// Lịch sử chat và bảng tỉ lệ: gom lại, chat ghi mỗi 5 giây, bảng ghi mỗi phút
const misc = { jpAt: 0, chat: false, chatAt: 0, boardAt: 0, jobs: 0 };
function saveMisc(t, all) {
  const put = (id, doc, undo) => { misc.jobs++; store.setMeta(id, doc).catch((e) => { undo(); console.error('[!] Lỗi lưu ' + id + ':', e.message); }).finally(() => { misc.jobs--; }); };
  if (misc.chat && (all || t - misc.chatAt > 5000)) { misc.chat = false; misc.chatAt = t; put('chat', { list: chatLog.slice() }, () => { misc.chat = true; }); }
  if (!misc.based && !all) { // lần ghi bảng đầu tiên: chờ server cũ tắt hẳn rồi cộng dồn, không đè lên phần nó vừa ghi
    if (t - bootAt < 90000) return; misc.based = true; misc.boardAt = t; misc.jobs++;
    store.getMeta('board').then((d) => board.rebase(d)).catch(() => { misc.based = false; }).finally(() => { misc.jobs--; }); return;
  }
  if (banca.potDirty() && (all || t - misc.jpAt > 20000)) { misc.jpAt = t; put('jackpot', banca.savePot(), () => banca.touchPot()); }
  if (all) bangtin.luu(t, true);
  if (tetduong.dirty()) put('uoc', tetduong.chup(), () => tetduong.touch());
  if (board.dirty && (all || t - misc.boardAt > 60000)) { board.dirty = false; misc.boardAt = t; put('board', JSON.parse(JSON.stringify(board.data)), () => { board.dirty = true; }); }
}
async function loadChat() {
  const d = await store.getMeta('chat'); if (!d || !Array.isArray(d.list) || misc.chat) return;
  const old = d.list.filter((c) => c && typeof c.s === 'string' && typeof c.n === 'string' && isNum(c.at)), has = new Set(old.map((c) => c.at + c.i));
  const all = [...old, ...chatLog.filter((c) => !has.has(c.at + c.i))].sort((a, b) => a.at - b.at).slice(-S.CHAT_KEEP); chatLog.splice(0, chatLog.length, ...all);
}
function readJson(req) {
  return new Promise((done) => {
    let b = '';
    req.on('data', (c) => { b += c; if (b.length > 4096) { req.destroy(); done(null); } });
    req.on('end', () => { try { done(JSON.parse(b || '{}')); } catch { done(null); } });
    req.on('error', () => done(null));
  });
}
// Lỗi giao diện từ máy người chơi: chỉ ghi vào nhật ký máy chủ (không kèm IP, tài khoản), chặn spam theo IP và tổng mỗi giờ
let errHour = 0, errCount = 0; const errBy = new Map();
function clientError(ip, b, t = now()) {
  const h = Math.floor(t / 3600000); if (h !== errHour) { errHour = h; errCount = 0; errBy.clear(); }
  const mine = errBy.get(ip) || 0; if (mine >= 5 || errCount >= 100 || typeof b.m !== 'string') return { ok: true, skip: true };
  errBy.set(ip, mine + 1); errCount++;
  const cut = (v, n) => String(v || '').replace(/[\x00-\x1f\x7f]+/g, ' ').slice(0, n);
  console.log(`[!loi] ${cut(b.m, 200)} @ ${cut(b.s, 120)} · ${cut(b.ua, 120)}`);
  return { ok: true };
}
async function handleApi(req, res, p) {
  const ip = clientIp(req);
  const body = await readJson(req);
  let out;
  try {
    if (!store) out = { ok: false, error: 'Máy chủ chưa sẵn sàng' };
    else if (!body || typeof body !== 'object') out = { ok: false, error: 'Dữ liệu không hợp lệ' };
    else if (p === '/api/signup') out = await signup(body.username, body.password, ip, body.ref);
    else if (p === '/api/login') out = await login(body.username, body.password, ip);
    else if (p === '/api/password') out = await changePassword(body.session, body.old, body.new, ip);
    else if (p === '/api/logout') out = await logout(body.session);
    else if (p === '/api/loi') out = clientError(ip, body);
    else { res.writeHead(404); return res.end(); }
  } catch (e) { console.error('[!] Lỗi API:', e.message); out = { ok: false, error: 'Lỗi máy chủ, thử lại sau' }; }
  sendJson(res, out.ok ? 200 : 400, out);
}

// ---------- rủ bạn ----------
function checkin(p) { const had = P.ensureDay(p).claimed; P.claimLixi(p); if (!had && p.daily.claimed) { core.locPhu(p); invited(p); } }
function invited(p) { // gọi sau mỗi lần người được rủ điểm danh
  const m = p.moi, C = S.MOI; if (!m || m.done) return;
  if (++m.days < C.days) return toast(p, `🤝 Điểm danh thêm ${C.days - m.days} ngày nữa là bạn và người rủ bạn cùng có quà`);
  m.done = true; const q = players.get(m.by); if (!q || (q.moiN || 0) >= C.max) return;
  q.moiN = (q.moiN || 0) + 1; q.money += C.inviter; p.money += C.friend;
  toast(p, `🤝 Đủ ${C.days} ngày: bạn được ${fmt(C.friend)}, ${q.name} cũng có quà`, 'win');
  const text = `🤝 ${p.name} do bạn rủ đã vào chợ đủ ${C.days} ngày: bạn được ${fmt(C.inviter)}`;
  if (q.ws) toast(q, text, 'win'); else { q.mail.push(text); if (q.mail.length > 20) q.mail.splice(0, q.mail.length - 20); }
}

// ---------- góp ý ----------
const FB_KINDS = { __proto__: null, bug: '🐞 Lỗi', idea: '💡 Ý tưởng', other: '💬 Khác' };
async function feedback(p, m) {
  const kind = FB_KINDS[m.kind] ? m.kind : 'other';
  const text = typeof m.text === 'string' ? m.text.replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, 500) : '';
  if (text.length < 5) return send(p, { t: 'fb_result', ok: false, text: 'Viết dài thêm chút nhé (ít nhất 5 ký tự).' });
  const d = P.ensureDay(p);
  if (d.fb >= S.FEEDBACK_LIMIT) return send(p, { t: 'fb_result', ok: false, text: `Hôm nay bạn góp ý đủ ${S.FEEDBACK_LIMIT} lần rồi, mai gửi tiếp nhé!` });
  d.fb++;
  try {
    await store.addFeedback({ userId: p.id, username: p.username, name: p.name, kind, text, zone: zoneOf(p), at: new Date() });
  } catch (e) {
    d.fb--; console.error('[!] Lỗi lưu góp ý:', e.message);
    return send(p, { t: 'fb_result', ok: false, text: 'Lỗi máy chủ, gửi lại sau nhé.' });
  }
  TG.notify(`${FB_KINDS[kind]} từ <b>${TG.esc(p.name)}</b> (${TG.esc(p.username)})${zoneOf(p) ? ' · ở ' + TG.esc(S.ZONES[zoneOf(p)].label) : ''}\n\n${TG.esc(text)}`);
  send(p, { t: 'fb_result', ok: true, text: 'Cảm ơn bạn! Góp ý đã được gửi tới ban quản lý chợ 🙏' });
  syncDirty();
}

// ---------- ghi MongoDB ngay mỗi lần đổi ----------
// Tiền ghi vào DB luôn cộng cả tiền đang cược ở ván chưa trả → server sập giữa ván thì coi như hoàn cược.
function snapshot(p) {
  return {
    displayName: p.name, look: p.look, money: p.money + pendingFor(p.token), owned: p.owned, equip: p.equip, lastSeen: p.lastSeen || 0,
    daily: p.daily, stats: p.stats, ach: p.ach, title: p.title, wtitles: p.wtitles, season: p.season, tutorial: p.tutorial, moi: p.moi, moiN: p.moiN, village: village.snap(p), vso: null, net: p.net, bb: p.bb, bt: p.bt, ochu: p.ochu, thiep: p.thiep, gc: p.gc, hc: p.hc, thu: p.thu, cs: p.cs, tt: p.tt, mute: p.mute, ban: p.ban, duyet: !!p.duyet, dy: p.dy,
  };
}
function markSaved(p) { p._saved = JSON.stringify(snapshot(p)); }
const writeQ = new Map(); // id -> { busy, next }: mỗi người một hàng đợi, luôn ghi bản mới nhất, đúng thứ tự
let syncAt = 0;
function syncDirty(quick) { // quick: gọi từ vòng lặp 50 ms, người đang vắng thì chỉ xem lại mỗi giây cho nhẹ máy chủ
  if (!store) return;
  village.save(); const t = now(), all = quick !== true || t - syncAt >= 1000; if (all) syncAt = t;
  for (const p of players.values()) {
    if (!p.username || (!all && !p.ws)) continue;
    const snap = snapshot(p), j = JSON.stringify(snap);
    if (j === p._saved) continue;
    p._saved = j;
    const q = writeQ.get(p.id) || { busy: false, next: null }; writeQ.set(p.id, q);
    q.next = JSON.parse(j); // bản chụp tách rời, không bị đổi khi đang ghi
    if (!q.busy) drainWrites(p.id, q);
  }
}
async function drainWrites(id, q) {
  q.busy = true;
  while (q.next) {
    const snap = q.next; q.next = null;
    try { await store.savePlayer(id, snap); } catch (e) {
      console.error('[!] Lỗi ghi MongoDB, thử lại sau 2 giây:', e.message);
      TG.notify(`⚠️ <b>Lỗi ghi MongoDB</b> (${TG.where()}): <code>${TG.esc(e.message)}</code>\nĐang tự thử lại.`, { key: 'dbwrite', everyMs: 5 * 60000 });
      if (!q.next) q.next = snap;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  q.busy = false;
}
async function flushWrites(timeoutMs = 5000) {
  syncDirty(); if (store) saveMisc(now(), true);
  const until = now() + timeoutMs;
  while (misc.jobs || P.season.busy || village.busy() || bangtin.busy() || [...writeQ.values()].some((q) => q.busy || q.next)) {
    if (now() > until) return false;
    await new Promise((r) => setTimeout(r, 20));
  }
  return true;
}
function topList(n = 10) {
  return [...players.values()].map((p) => ({ id: p.id, name: p.name, nw: netWorth(p), on: !!p.ws }))
    .sort((a, b) => b.nw - a.nw).slice(0, n);
}

// ---------- WebSocket ----------
const MOVE_SPEED = 130, MOVE_CAP = 420;
const crosses = (p, x, y, d) => { const n = Math.ceil(d / 8); let hit = 0; for (let i = 1; i < n; i++) if (S.solidAt(p.x + (x - p.x) * i / n, p.y + (y - p.y) * i / n)) hit++; return hit > 2; }; // cắt góc một chút vì mạng chậm thì bỏ qua
const CHAT = {
  async resetPassword(q) { // cấp mật khẩu tạm, đăng xuất mọi máy
    const pw = 'tet' + crypto.randomInt(1e7, 1e8);
    await store.setPassword(q.id, await hashPassword(pw)); await store.deleteSessions(q.id);
    if (q.ws) { try { q.ws.send(JSON.stringify({ t: 'auth_fail' })); q.ws.close(4001, 'reset'); } catch { } }
    return pw;
  },
  log: chatLog, changed() { misc.chat = true; }, duoiHet() { quanly.duoiHet(null, null, 4003); },
  say(p, s) {
    const line = { i: p.id, n: p.name, s, at: now() }; if (admin.isAdmin(p)) line.a = 1; // a: quản lý thật, máy khách vẽ huy hiệu
    chatLog.push(line); if (chatLog.length > S.CHAT_KEEP) chatLog.shift(); misc.chat = true;
    for (const q of online()) send(q, { t: 'chat', c: line });
  },
};
const CORE_HANDLERS = {
  pos(p, m) {
    if (!isNum(m.x) || !isNum(m.y) || p.ride || village.justSat(p)) return; // ngồi nhờ xe thì đi theo xe
    // vừa ra hay vào nhà mà máy người chơi còn báo chỗ cũ thì kéo về đúng chỗ
    if ((p.inside !== null) !== (m.y >= (S.V.ROOM_Y - 2) * S.TILE) || (p.inside !== null && S.V.isUp(m.y) !== S.V.isUp(p.y))) { if (now() - (p.lastTp || 0) > 300) { p.lastTp = now(); send(p, { t: 'tp', x: p.x, y: p.y }); } return; }
    let x = clamp(m.x, S.V.X0 * S.TILE, S.V.X1 * S.TILE), y = clamp(m.y, S.V.Y0 * S.TILE, S.V.Y1 * S.TILE);
    if (p.inside !== null) { const lv = village.lots[p.inside].lv; if (!lv) return; const r = S.V.room(p.inside, lv, S.V.isUp(p.y)); x = clamp(m.x, r.x * S.TILE, (r.x + r.w) * S.TILE); y = clamp(m.y, r.y * S.TILE, (r.y + r.h) * S.TILE); }
    const t = now(), d = Math.hypot(x - p.x, y - p.y);
    // chống dịch chuyển: đi bộ 80 px/giây, cho dư để bù mạng chậm
    p.walk = Math.min(MOVE_CAP, (p.walk === undefined ? MOVE_CAP : p.walk) + (t - (p.walkAt || t)) / 1000 * MOVE_SPEED * (xe.kind(p) ? xe.kind(p).v : 1)); p.walkAt = t;
    if (d > p.walk) { if (t - (p.lastTp || 0) > 300) { p.lastTp = t; send(p, { t: 'tp', x: p.x, y: p.y }); } return; }
    // chống đi xuyên tường: máy khách dùng cùng bản đồ va chạm nên đi bình thường không bao giờ chạm vào đây
    if (p.inside === null && d > 0.5 && !S.solidAt(p.x, p.y) && (S.solidAt(x, y) || (d > 16 && crosses(p, x, y, d)))) { if (t - (p.lastTp || 0) > 300) { p.lastTp = t; send(p, { t: 'tp', x: p.x, y: p.y }); } return; }
    p.walk -= d; p.x = x; p.y = y; if (d > 1) p.lastAct = t;
    if (['up', 'down', 'left', 'right'].includes(m.dir)) p.dir = m.dir;
    p.moving = !!m.moving;
  },
  chat(p, m) { // vừa hiện bong bóng trên đầu, vừa vào khung chat chung của cả chợ
    if (admin.isAdmin(p) && typeof m.text === 'string' && m.text.trim()[0] === '/') return admin.command(p, m.text.trim(), CHAT);
    const s = cleanText(m.text, admin.isAdmin(p) ? 200 : 80); if (!s || now() - (p.lastChat || 0) < 700) return; // quản lý thông báo dài được, khớp ô nhập
    p.lastChat = now();
    const low = s.toLowerCase(); p.talks = (p.talks || []).filter((x) => now() - x.at < 20000); // nói dồn hoặc lặp lại một câu thì tự khoá 1 phút
    if (!admin.isAdmin(p) && p.mute <= now()) { p.talks.push({ at: now(), s: low }); if (p.talks.length > 10 || p.talks.filter((x) => x.s === low).length > 3) { p.mute = now() + 60000; p.talks = []; return toast(p, '🔇 Từ từ thôi! Bạn nói dồn dập quá nên bị khoá chat 1 phút', 'lose'); } }
    if (p.mute > now()) return toast(p, `🔇 Bạn đang bị khoá chat, còn ${admin.left(p.mute)} phút`, 'lose');
    p.chat = s; p.chatUntil = now() + 8000; CHAT.say(p, s);
    if (now() - p.lastChatQ > 4000) { p.lastChatQ = now(); P.track(p, 'chat'); } // nhiệm vụ chúc Tết: tính tối đa 1 câu mỗi 4 giây
  },
  emote(p, m) { const k = m.k | 0; if (k < 0 || k >= S.EMOTES.length || now() - p.emoteUntil < -2000) return; p.emote = k; p.emoteUntil = now() + 3000; },
  jump(p) { // nhảy cho vui, chỉ là hình ảnh: không đi xuyên được gì
    const t = now(); if (t - (p.lastJump || 0) < 600) return; p.lastJump = t;
    for (const q of online()) if (q !== p && near(p, q, 420)) send(q, { t: 'fx', k: 'jump', from: p.id });
  },
  prank(p, m) { // ném pháo trêu người khác: chỉ cho vui, người trúng giật mình đứng khựng một chút
    // dịp Noel thì ném tuyết; đang đại chiến thì ném nhanh hơn và tính điểm
    const q = players.get(m.to), t = now(), snow = S.noelOpen(core.time()), war = events.warOn();
    if (!q || q === p || !q.ws || !near(p, q, S.PRANK_RANGE) || t - (p.lastPrank || 0) < (war ? 1000 : 2500)) return;
    if (war && t - (q.lastScared || 0) < 1500) return;
    if (!war && t - (q.lastScared || 0) < 5000) return toast(p, `${q.name} vừa giật mình xong, tha cho người ta đi!`);
    p.lastPrank = t; q.lastScared = t;
    const msg = JSON.stringify({ t: 'fx', k: snow ? 'tuyet' : 'phao', from: p.id, to: q.id }); for (const x of online()) send(x, msg);
    if (war) events.snowHit(p); else toast(q, snow ? `⛄ ${p.name} ném tuyết trúng bạn!` : `🧨 ${p.name} ném pháo trêu bạn!`);
    P.track(p, 'prank');
  },
  board(p) { if (now() - (p.lastBoard || 0) < 800) return; p.lastBoard = now(); send(p, { t: 'board', d: board.data }); },
  tutorial(p) { p.tutorial = true; },
  lixi(p) { checkin(p); },
  title(p, m) { P.setTitle(p, m.title); },
  feedback(p, m) { feedback(p, m).catch((e) => console.error('[!] Lỗi góp ý:', e.message)); },
};
const HANDLERS = {}; for (const h of [CORE_HANDLERS, ...GAMES.map((g) => g.handlers)]) for (const [k, f] of Object.entries(h)) { if (HANDLERS[k]) throw new Error('Hai trò cùng đăng ký lệnh ' + k); HANDLERS[k] = f; }

// Chống phá: mỗi kết nối tối đa 60 gói/giây (chơi bình thường chưa tới 30), mỗi IP tối đa 40 kết nối, 20 giây chưa đăng nhập thì ngắt
const MSG_RATE = 60, MSG_BURST = 180, MSG_KICK = 600, IP_CONNS = 40, JOIN_MS = 20000;
const conns = new Map(); // ip -> số kết nối đang mở
const wss = new WebSocketServer({ server, maxPayload: 16 * 1024, verifyClient: ({ req }) => cua.qua(req) });
wss.on('connection', (ws, req) => {
  let me = null, joining = false, tok = MSG_BURST, tokAt = now(), dropped = 0;
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => { }); // gói quá lớn hay sai chuẩn: ws tự đóng kết nối. Thiếu dòng này thì cả server sập
  const ip = clientIp(req); conns.set(ip, (conns.get(ip) || 0) + 1);
  const late = setTimeout(() => { if (!me) ws.terminate(); }, JOIN_MS);
  ws.on('close', () => { clearTimeout(late); const n = conns.get(ip) - 1; if (n > 0) conns.set(ip, n); else conns.delete(ip); });
  if (conns.get(ip) > IP_CONNS) return ws.close(1013, 'busy');
  ws.on('message', (raw) => {
    if (closing) return; ws.alive = true;
    const t = now(); tok = Math.min(MSG_BURST, tok + (t - tokAt) / 1000 * MSG_RATE); tokAt = t;
    if (tok < 1) { if (++dropped > MSG_KICK) ws.terminate(); return; }
    tok--;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'join') {
      if (joining || me) return; joining = true; // mỗi kết nối chỉ vào một tài khoản, không thì tài khoản trước thành bóng ma treo trong chợ
      userFromSession(m.session).then(async (p) => { if (p) await syncOnce(p); return p; }).then((p) => {
        joining = false;
        if (ws.readyState !== 1) return;
        if (!p) { ws.send(JSON.stringify({ t: 'auth_fail' })); return; }
        if (p.ban > now() && !admin.isAdmin(p)) { ws.send(JSON.stringify(admin.banned(p))); ws.close(4001, 'banned'); return; }
        const chan = quanly.xetVao(p, m); if (chan) { ws.send(JSON.stringify(chan)); if (chan.t === 'banned') ws.close(4001, 'chan'); return; }
        if (p.ws && p.ws !== ws) { // máy mới đá máy cũ
          try { p.ws.send(JSON.stringify({ t: 'kicked' })); p.ws.close(4001, 'kicked'); } catch { }
        }
        me = p; me.ws = ws; me.ip = ip; me.net = netOf(ip); ws.sess = sha256(m.session); me.lastSeen = me.lastAct = now();
        if (cleanText(m.name, 16)) me.name = safeName(me, m.name);
        if (m.look) me.look = cleanLook(m.look);
        P.ensureDay(me);
        const ghe = chocu.ve(me, now()); // chợ vừa khởi động lại: về đúng chỗ đang đứng
        send(me, { t: 'welcome', id: me.id, username: me.username, x: me.x, y: me.y, tutorial: !me.tutorial, chats: chatLog, admin: admin.isAdmin(me) || undefined, now: core.time(), ver: require('./package.json').version });
        if (now() - (me.lastHello || 0) > 30000) { me.lastHello = now(); toastAll(`👋 ${me.name} đã tới chợ Tết`); } // vào ra liên tục thì không báo ầm lên
        if (!me.daily.claimed) toast(me, '🧧 Hôm nay bạn chưa điểm danh nhận lì xì! Bấm nút 📜 để nhận.', 'secret');
        village.welcome(me);
        if (ghe >= 0) setTimeout(() => { if (me.ws === ws && !closing) banca.sit(me, { i: ghe }); }, 900);
        banca.chao(me); P.checkAch(me);
        syncDirty();
      }).catch((e) => { joining = false; console.error('[!] Lỗi vào chợ:', e.message); try { ws.send(JSON.stringify({ t: 'error', text: 'Lỗi máy chủ, thử lại sau' })); } catch { } });
      return;
    }
    if (!me || me.ws !== ws) return; // chưa đăng nhập, hoặc đã bị máy khác thay
    if (['id', 'item', 'k', 'kind', 'to', 'who', 'slot', 'aid'].some((f) => m[f] !== null && typeof m[f] === 'object')) return; // mã gửi lên phải là chữ hoặc số
    const h = Object.prototype.hasOwnProperty.call(HANDLERS, m.t) ? HANDLERS[m.t] : null;
    if (m.t !== 'pos') me.lastAct = t;
    const dongTro = quanly.tatRoi(m.t); if (dongTro) { if (t - (me.lastTat || 0) > 2000) { me.lastTat = t; toast(me, `🔒 Ngọc Nhân đang đóng trò ${dongTro}`, 'lose'); } return; }
    if (h) try { h(me, m); } catch (e) { // một lệnh lỗi không được kéo sập cả chợ
      console.error('[!] Lỗi lệnh', m.t, e);
      TG.notify(`⚠️ <b>Lỗi lệnh ${TG.esc(m.t)}</b> (${TG.where()})\n<code>${TG.esc((e && e.stack) || e).slice(0, 1200)}</code>`, { key: 'handler', everyMs: 60000 });
    }
    // không ghi DB ở đây: vòng lặp 50 ms đã lo, ghi theo từng gói thì ai spam cũng làm nghẽn server
  });
  ws.on('close', () => {
    if (me && me.ws === ws) {
      me.ws = null; me.lastSeen = Date.now();
      if (now() - (me.lastBye || 0) > 30000) { me.lastBye = now(); toastAll(`🚪 ${me.name} đã rời chợ`); }
      syncDirty();
    }
  });
});

// ---------- vòng lặp ----------
let lastTick = now(), lastPig = now(), lastSec = 0;
let cacheTop = [], cacheWeek = [], cacheAt = 0, cacheRank = new Map();
const timers = [];
function gameTick(t, dt) {
  if (!core.playing()) return;
  for (const g of GAMES) g.tick(t, dt);
  P.tickSeason();
  if (t - lastPig >= 10000) {
    lastPig = t;
    for (const p of players.values()) if (p.ws && wearing(p, 'heo_dat')) {
      const idle = t - p.lastAct > S.PIG_IDLE;
      const d = P.ensureDay(p), full = d.pig >= S.PIG_DAY;
      if (!idle && !full) { core.perk(p, 'heo_dat'); p.money += S.PIG_INCOME; d.pig += S.PIG_INCOME; if (d.pig >= S.PIG_DAY) toast(p, `🐷 Heo đất hôm nay đẻ đủ ${fmt(S.PIG_DAY)} rồi, mai lại tiếp!`); } else if (idle && !full && !p.pigNap) toast(p, '🐷 Heo đất ngủ rồi vì bạn đứng yên lâu quá. Đi vài bước là nó dậy!');
      p.pigNap = idle;
    }
  }
  if (t - lastSec >= 1000) { lastSec = t; for (const p of online()) P.checkAch(p); } // thành tựu theo tài sản / cháy túi
}
const crowd = { last: new Map(), seq: 0 };
function broadcast(t) {
  if (t - cacheAt >= 1000) { cacheAt = t; const all = topList(Infinity); cacheTop = all.slice(0, 10); cacheRank = new Map(all.map((x, i) => [x.id, i + 1])); cacheWeek = P.weekTop(); }
  const pub = {
    phase: core.state.phase, top: cacheTop, week: { key: S.vnWeek(core.time()), top: cacheWeek, last: P.season.last },
  };
  const now1 = new Map(); // từng người: vị trí (đổi liên tục) và phần ít đổi (quần áo, tiền)
  for (const p of online()) now1.set(p.id, [JSON.stringify({
      id: p.id, name: p.name, x: Math.round(p.x), y: Math.round(p.y), dir: p.dir, moving: p.moving, title: p.title,
      chat: p.chatUntil > t ? p.chat : '', emote: p.emoteUntil > t ? p.emote : -1, act: p.fish ? 1 : p.chop && p.chopAt === 'rung' ? 2 : 0, xe: p.drive ? p.equip.xe : 0, ride: p.ride ? p.ride.id : 0, ng: village.seat(p),
  }), JSON.stringify({ look: p.look, equip: p.equip, money: p.money, nw: netWorth(p) })]);
  const whoStr = (list) => '{' + list.map(([id, v]) => JSON.stringify(id) + ':' + v[1]).join() + '}', all1 = [...now1];
  const full = '"players":[' + all1.map(([, v]) => v[0]).join() + '],"who":' + whoStr(all1), diff = [];
  { // so với lần phát trước: ai đã có bản trước thì chỉ nhận người nào thay đổi
    const mv = all1.filter(([id, v]) => !crowd.last.has(id) || crowd.last.get(id)[0] !== v[0]), wh = all1.filter(([id, v]) => !crowd.last.has(id) || crowd.last.get(id)[1] !== v[1]), out = [...crowd.last.keys()].filter((id) => !now1.has(id));
    if (mv.length) diff.push('"pl":[' + mv.map(([, v]) => v[0]).join() + ']'); if (wh.length) diff.push('"wh":' + whoStr(wh)); if (out.length) diff.push('"out":' + JSON.stringify(out));
    crowd.last = now1; crowd.seq++;
  }
  Object.assign(pub, {
    bc: baucua.pub(t), daga: daga.pub(t), shop: shop.pub(t), loto: loto.pub(t), banca: banca.pub(), ev: events.pub(t), noel: noel.pub(), td: tetduong.pub(), thuyen: thuyen.pub(t), trau: choitrau.pub(t), ngua: ngua.pub(), caro: caro.pub(), cot: cotuong.pub(), kc: keoco.pub(), ph: phongchoi.pub(),
  });
  const pubStr = Object.entries(pub).map(([k, v]) => [k, JSON.stringify(v === undefined ? null : v)]);
  for (const p of online()) {
    const me = Object.assign({ money: p.money, owned: p.owned, equip: p.equip, rank: cacheRank.get(p.id) || 0, prog: P.pubFor(p) }, ...GAMES.map((g) => g.me(p)));
    if (p.sentWs !== p.ws) { p.sentWs = p.ws; p.sent = { s: {}, me: {}, at: {} }; } // kết nối mới: gửi trọn bộ
    const old = p.sent, s = old.seq === crowd.seq - 1 ? [...diff] : [full], mine = []; old.seq = crowd.seq;
    for (const [k, j] of pubStr) {
      if (old.s[k] === j) continue;
      if (k in old.s && FAR[k] && t - (old.at[k] || 0) < 1000 && !FAR[k].some((z) => nearZone(p, z))) continue; // khu ở xa: mỗi giây cập nhật một lần là đủ
      old.s[k] = j; old.at[k] = t; s.push(JSON.stringify(k) + ':' + j);
    }
    for (const k of Object.keys(me)) { const j = JSON.stringify(me[k] === undefined ? null : me[k]); if (old.me[k] !== j) { old.me[k] = j; mine.push(JSON.stringify(k) + ':' + j); } }
    send(p, '{"t":"state","s":{' + s.join() + '},"me":{' + mine.join() + '}}');
  }
}
// Chỉ gửi phần thay đổi so với lần trước của từng người (máy khách ghép lại). FAR: phần nào thuộc khu nào.
const FAR = { bc: ['baucua'], daga: ['daga'], loto: ['loto'], shop: ['shop', 'thaydo'], noel: [] };
const nearZone = (p, z) => { const r = S.ZONES[z], m = 160; return p.x > r.x - m && p.x < r.x + r.w + m && p.y > r.y - m && p.y < r.y + r.h + m; };
let closing = false;
// Kết nối chết (rớt mạng không báo) hay nghẽn thì cắt, để người đó không đứng ì trong chợ và bộ nhớ không phình
function sweepDead() { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; try { ws.ping(); } catch { } } }
function startLoops() {
  timers.push(setInterval(sweepDead, 30000));
  timers.push(setInterval(() => {
    const t = now(), dt = Math.min(0.2, (t - lastTick) / 1000); lastTick = t;
    gameTick(t, dt);
    syncDirty(true); if (store) saveMisc(t);
  }, 50));
  timers.push(setInterval(() => broadcast(now()), 66));
}
function stopLoops() { while (timers.length) clearInterval(timers.pop()); }

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`\n[!] Cổng ${PORT} đang bị chiếm. Tắt cửa sổ server cũ rồi chạy lại.\n`);
  else console.error(e);
  process.exit(1);
});
async function main() {
  cua.mo(); quanly.mo();
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('\n  [!] Thiếu MONGODB_URI.');
    console.error('      Chạy ở máy: tạo file .env từ .env.example rồi điền chuỗi kết nối MongoDB.');
    console.error('      Chạy trên Render: vào dịch vụ → Environment → thêm MONGODB_URI.\n');
    process.exit(1);
  }
  const st = new MongoStore(uri, process.env.MONGODB_DB || 'chotet');
  try { await st.init(); } catch (e) {
    console.error('\n  [!] Không kết nối được MongoDB:', e.message);
    if (/querySrv/.test(e.message)) {
      console.error('      Chuỗi dạng mongodb+srv:// chỉ dùng với tên miền cluster (vd: cluster0.xxxxx.mongodb.net).');
      console.error('      Lấy đúng chuỗi ở Atlas → Database → Connect → Drivers.\n');
    } else if (/auth/i.test(e.message)) {
      console.error('      Sai user/mật khẩu của Database User (Atlas → Database Access), hoặc mật khẩu có ký tự đặc biệt chưa mã hoá URL.\n');
    } else {
      console.error('      Kiểm tra MONGODB_URI và Atlas → Network Access đã cho phép IP 0.0.0.0/0 chưa.\n');
    }
    TG.notify(`🔴 <b>Chợ Tết không khởi động được</b> (${TG.where()}): lỗi kết nối MongoDB\n<code>${TG.esc(e.message)}</code>`);
    await TG.flush(3000);
    process.exit(1);
  }
  useStore(st);
  const docs = await st.loadPlayers();
  for (const d of docs) { const p = playerFromDoc(d); players.set(p.id, p); if (!p.hoanVe) markSaved(p); /* có hoàn vé số thì để lượt ghi đầu tiên lưu tiền và xoá vé cùng một lúc */ }
  for (const id of await st.seasonIds()) P.season.closed.add(id);
  P.season.last = await st.lastSeason();
  shop.loadMarket(await st.getMeta('market'));
  await village.load(st); await quanly.nap(st); await bangtin.nap(st, process.env.ANH_DIR || path.join(__dirname, 'anh-bang-tin'));
  board.load(await st.getMeta('board')); await loadChat(); banca.loadPot(await st.getMeta('jackpot')); tetduong.nap(await st.getMeta('uoc')); chocu.nap(await st.getMeta('chocu'), now());
  openMarket();
  startLoops();
  const shutdown = async (why) => {
    if (closing) return; closing = true; stopLoops(); // ngừng nhận lệnh thì mới ghi hết được
    await st.setMeta('chocu', chocu.chup(online(), banca.seatOf, now())).catch((e) => console.error('[!] Lỗi lưu chỗ đứng:', e.message)); for (const p of online()) send(p, { t: 'lenban' });
    for (const p of online()) p.lastSeen = Date.now();
    const done = await flushWrites(5000);
    console.log(done ? '\n  💾 Đã ghi hết dữ liệu vào MongoDB. Hẹn gặp lại!' : '\n  [!] Hết 5 giây mà chưa ghi xong MongoDB, thoát luôn.');
    TG.notify(`🔴 <b>Chợ Tết đã tắt</b> (${TG.where()}) · ${why}${done ? '' : '\n⚠️ Chưa ghi xong MongoDB trong 5 giây'}`);
    await TG.flush(2500);
    try { await st.close(); } catch { }
    process.exit(0);
  };
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(sig, () => shutdown(sig === 'SIGTERM' && process.env.RENDER ? 'Render dừng/deploy lại' : 'tắt bằng ' + sig));
  process.on('uncaughtException', async (e) => {
    console.error('[!] Lỗi không bắt được:', e);
    TG.notify(`💥 <b>Server crash</b> (${TG.where()})\n<code>${TG.esc((e && e.stack) || e).slice(0, 1500)}</code>`);
    try { await flushWrites(3000); } catch { }
    await TG.flush(2500);
    process.exit(1);
  });
  process.on('unhandledRejection', (e) => {
    console.error('[!] Promise lỗi không bắt:', e);
    TG.notify(`⚠️ <b>Lỗi không bắt được</b> (${TG.where()})\n<code>${TG.esc((e && e.stack) || e).slice(0, 1500)}</code>`, { key: 'unhandled', everyMs: 60000 });
  });
  server.listen(PORT, process.env.HOST || '0.0.0.0', () => {
    console.log('\n  🧧  CHỢ TẾT đã mở cửa!\n');
    console.log(`  💾 MongoDB: database "${process.env.MONGODB_DB || 'chotet'}", ${docs.length} tài khoản`);
    console.log(`  📨 Telegram: ${TG.enabled() ? 'bật' : 'tắt (chưa điền TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)'}`);
    console.log(`  📊 Firebase Analytics: ${clientConfig().firebase ? 'bật' : 'tắt'}\n`);
    TG.notify(`🟢 <b>Chợ Tết đã mở</b> (${TG.where()})\n${docs.length} tài khoản`);
    console.log(cua.ma ? `  🔑 Phải có mã mời mới vào được, mã nằm trong tệp ${cua.FILE}\n` : '  🔓 Cửa mở, ai cũng vào được (MA_VAO=tat)\n');
    if (process.env.RENDER) { console.log(`  Đang chạy trên Render: ${process.env.RENDER_EXTERNAL_URL || '(xem link trên dashboard)'}\n`); return; }
    console.log(`  Máy này:     http://localhost:${PORT}`);
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) for (const n of nets[name] || []) {
      if (n.family === 'IPv4' && !n.internal) console.log(`  Ae vào:      http://${n.address}:${PORT}   (${name})`);
    }
    console.log('\n  Tắt server: đóng cửa sổ này hoặc Ctrl+C\n');
  });
}
quanly.noi({ village, bangtin, uoc: tetduong, chat: CHAT, luuNguoi: () => syncDirty(), dungBanCa: () => { for (const p of online()) if (banca.seatOf(p) >= 0) HANDLERS.bn_leave(p, {}); }, async choGhi(id) { const q = writeQ.get(id); if (!q) return; for (q.next = null; q.busy;) { q.next = null; await new Promise((r) => setTimeout(r, 20)); } writeQ.delete(id); } });
if (IS_MAIN) main();

// ---------- xuất cho test.js ----------
module.exports = {
  S, core, P, TG, players, newPlayer, netWorth, wearing, GAMES,
  ...pick(baucua, ['bcNew', 'bcBet', 'bcUndo', 'bcTick', 'bcPayout']),
  buy: shop.buy, sell: shop.sell, equip: shop.equip, beg: shop.beg, shop, thaydo, daga, loto, boc: bocGame, banca, tetduong, events, noel, village, changePassword, lixi: checkin,
  openMarket, pendingFor, topList, short, fmt, feedback, HANDLERS, chatLog, board, admin, safeName, syncOnce, loadChat, broadcast, gameTick, guard, xe, hoi, oaq, ngua, caro, cotuong, banbe, bangtin, ochu, thiep, gachien, dapnieu, cong, nemcon, nhaysap, dotrangan, hoca, gapthu, keoco, phongchoi, taxi, clientIp,
  thuyen, choitrau, cua, quanly, clientError, useStore, signup, login, logout, userFromSession, playerFromDoc, snapshot, syncDirty, flushWrites, verifyPassword, server, startLoops, stopLoops, clientConfig,
  get phase() { return core.state.phase; }, set phase(v) { core.state.phase = v; },
  get bc() { return baucua.bc; },
};
function pick(o, keys) { const r = {}; for (const k of keys) r[k] = o[k]; return r; }
