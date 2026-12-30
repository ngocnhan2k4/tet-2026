'use strict';
// CỬA VÀO: chợ chỉ mở cho bạn bè. Ai chưa nhập đúng mã mời thì chỉ thấy ô nhập mã, không tải được tệp nào, không gọi được API hay WebSocket.
// Mã tự sinh lần đầu và nằm trong tệp .ma-vao (không lên git). Quản lý gõ /ma trong khung chat để xem, /ma moi để đổi.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', '.ma-vao'), CHU = 'abcdefghjkmnpqrstuvwxyz23456789', NGAY = 180;
let ma = null; // null: cửa mở (chỉ khi chạy thử, hoặc đặt MA_VAO=tat)
const tao = () => Array.from({ length: 12 }, () => CHU[crypto.randomInt(CHU.length)]).join('');
const ve = () => crypto.createHmac('sha256', ma).update('vao cho').digest('hex'); // vé cất trong cookie; đổi mã là vé cũ hỏng
const bang = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const chuan = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

function doi() { ma = tao(); try { fs.writeFileSync(FILE, ma + '\n', { mode: 0o600 }); } catch (e) { console.error('[!] Không ghi được mã mời ra tệp, tắt máy chủ là mất mã này:', e.message); } return ma; }
function mo() { // gọi một lần lúc máy chủ khởi động; đọc hỏng thì sinh mã mới chứ không để cửa mở
  if (process.env.MA_VAO === 'tat') { ma = null; return; }
  let cu = ''; try { cu = chuan(fs.readFileSync(FILE, 'utf8')); } catch { }
  if (cu.length >= 8) ma = cu; else doi();
}
function qua(req) {
  if (!ma) return true;
  const m = /(?:^|;\s*)vao=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || ''); return !!m && bang(m[1], ve());
}
const HEAD = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' };
async function chan(req, res, p, { readJson, limited }) {
  const tra = (code, type, body, them) => { res.writeHead(code, { ...HEAD, 'Content-Type': type + '; charset=utf-8', ...them }); res.end(body); };
  if (p === '/robots.txt') return tra(200, 'text/plain', 'User-agent: *\nDisallow: /\n');
  if (req.method === 'POST' && p === '/vao') {
    if (limited()) return tra(429, 'application/json', JSON.stringify({ error: 'Thử quá nhiều lần, đợi 1 phút rồi thử lại.' }));
    const b = await readJson(req);
    if (!b || !bang(chuan(b.ma), ma)) return tra(403, 'application/json', JSON.stringify({ error: 'Mã chưa đúng.' }));
    const https = req.headers['x-forwarded-proto'] === 'https';
    return tra(200, 'application/json', '{"ok":true}', { 'Set-Cookie': `vao=${ve()}; Path=/; Max-Age=${NGAY * 86400}; HttpOnly; SameSite=Lax${https ? '; Secure' : ''}` });
  }
  if (req.method === 'GET' && p === '/') return tra(401, 'text/html', TRANG);
  tra(401, 'text/plain', '401');
}
const TRANG = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Trang riêng</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#7a0f14;color:#fff7e0;font:16px/1.5 system-ui,sans-serif}form{width:min(320px,86vw);display:grid;gap:12px;text-align:center}h1{font-size:22px;margin:0}p{margin:0}input,button{font:inherit;padding:12px;border-radius:10px;border:0;text-align:center}button{background:#ffd23f;color:#5a1010;font-weight:700;cursor:pointer}#loi{min-height:1.5em;color:#ffd9a0}</style></head>
<body><form id="f"><h1>Trang riêng của nhóm bạn</h1><label for="ma">Nhập mã mời để vào</label><input id="ma" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" autofocus><button>Vào</button><p id="loi" role="alert"></p></form>
<script>
var f = document.getElementById('f'), o = document.getElementById('ma'), l = document.getElementById('loi');
function gui() {
  l.textContent = 'Đang kiểm tra...';
  fetch('/vao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ma: o.value }) }).then(function (r) { return r.json(); }).then(function (d) {
    if (!d.ok) { l.textContent = d.error; return; }
    history.replaceState(null, '', location.pathname + location.search); location.reload();
  }).catch(function () { l.textContent = 'Mạng lỗi, thử lại nhé.'; });
}
f.addEventListener('submit', function (e) { e.preventDefault(); gui(); });
var h = /[#&]ma=([a-z0-9-]+)/i.exec(location.hash); if (h) { o.value = h[1]; gui(); }
</script></body></html>`;

module.exports = { mo, doi, qua, chan, FILE, get ma() { return ma; }, dat(m) { ma = m; } };
