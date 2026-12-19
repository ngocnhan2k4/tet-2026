'use strict';
// Gửi cảnh báo qua Telegram. Không có TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID thì im lặng bỏ qua, game vẫn chạy.
// Tin được xếp hàng, mỗi giây gửi tối đa 1 tin (giới hạn của Telegram), lỗi mạng thì bỏ qua và ghi log.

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
  if (!r.ok) throw new Error('Telegram trả về ' + r.status);
};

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
    try { await sender(c.token, { chat_id: c.chat, text, parse_mode: 'HTML', disable_web_page_preview: true }); warned = false; }
    catch (e) { if (!warned) { console.error('[!] Không gửi được tin Telegram:', e.message); warned = true; } }
    if (queue.length) await new Promise((r) => setTimeout(r, 1050));
  }
  busy = false;
}
async function flush(timeoutMs = 3000) {
  const until = Date.now() + timeoutMs;
  while ((busy || queue.length) && Date.now() < until) await new Promise((r) => setTimeout(r, 50));
}
const where = () => (process.env.RENDER ? `Render${process.env.RENDER_GIT_COMMIT ? ' · commit ' + process.env.RENDER_GIT_COMMIT.slice(0, 7) : ''}` : 'máy local');

module.exports = { notify, flush, enabled, esc, where, _setSender(fn) { sender = fn; }, _queue: queue };
