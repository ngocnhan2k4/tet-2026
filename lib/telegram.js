'use strict';
// Gửi cảnh báo qua Telegram. Không có TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID thì im lặng bỏ qua, game vẫn chạy.
// Tin được xếp hàng, mỗi giây gửi tối đa 1 tin (giới hạn của Telegram), lỗi mạng thì bỏ qua và ghi log.

const dns = require('dns');
// Máy chủ cloud (Render…) hay có đường IPv6 ra ngoài bị hỏng: api.telegram.org phân giải ra IPv6 trước
// thì fetch báo "fetch failed". Ưu tiên IPv4 cho chắc.
try { dns.setDefaultResultOrder('ipv4first'); } catch { }

const queue = [];
let busy = false, warned = false;
const cfg = () => ({ token: process.env.TELEGRAM_BOT_TOKEN || '', chat: process.env.TELEGRAM_CHAT_ID || '' });
const enabled = () => { const c = cfg(); return !!(c.token && c.chat); };
const throttle = new Map(); // khoá -> lần gửi gần nhất (chống bão tin khi lỗi lặp lại)
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

let sender = async (token, body) => { // tách ra để test thay được
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) {
    let desc = ''; try { desc = (await r.json()).description || ''; } catch { }
    const e = new Error(`Telegram trả về ${r.status}${desc ? ': ' + desc : ''}`); e.http = r.status; throw e;
  }
};
// "fetch failed" chỉ là lớp ngoài, lý do thật nằm ở e.cause (ENOTFOUND = DNS, ETIMEDOUT/ENETUNREACH = mạng chặn hoặc IPv6 hỏng…)
function why(e) {
  const c = e && e.cause;
  if (!c) return e.message;
  const code = c.code || (c.errors && c.errors[0] && c.errors[0].code) || '';
  return `${e.message} (${[code, c.message].filter(Boolean).join(' – ')})`;
}

// text: HTML đơn giản của Telegram (<b>, <i>, <code>). key + everyMs: cùng khoá thì tối đa 1 tin mỗi everyMs.
function notify(text, { key, everyMs = 0 } = {}) {
  if (!enabled()) return false;
  if (key && everyMs) {
    const last = throttle.get(key) || 0;
    if (Date.now() - last < everyMs) return false;
    throttle.set(key, Date.now());
  }
  queue.push(String(text).slice(0, 3800));
  if (!busy) drain();
  return true;
}
async function drain() {
  busy = true;
  while (queue.length) {
    const text = queue.shift(), c = cfg();
    const body = { chat_id: c.chat, text, parse_mode: 'HTML', disable_web_page_preview: true };
    try {
      try { await sender(c.token, body); }
      catch (e) { if (e.http) throw e; await new Promise((r) => setTimeout(r, 2000)); await sender(c.token, body); } // lỗi mạng: thử lại 1 lần
      warned = false;
    } catch (e) { if (!warned) { console.error('[!] Không gửi được tin Telegram:', why(e)); warned = true; } }
    if (queue.length) await new Promise((r) => setTimeout(r, 1050));
  }
  busy = false;
}
async function flush(timeoutMs = 3000) {
  const until = Date.now() + timeoutMs;
  while ((busy || queue.length) && Date.now() < until) await new Promise((r) => setTimeout(r, 50));
}
const where = () => (process.env.RENDER ? `Render${process.env.RENDER_GIT_COMMIT ? ' · commit ' + process.env.RENDER_GIT_COMMIT.slice(0, 7) : ''}` : 'máy local');

module.exports = { notify, flush, enabled, esc, where, why, _setSender(fn) { sender = fn; }, _queue: queue };
