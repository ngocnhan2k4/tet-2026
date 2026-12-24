'use strict';
// QUẢN LÝ CHỢ: tài khoản trong ADMIN_USERS (mặc định "admin") gõ lệnh ngay trong khung chat, bắt đầu bằng dấu /
const core = require('./core');
const TG = require('./telegram');
const { S, players, online, toast, toastAll, send, cleanText, now } = core;

const names = () => (process.env.ADMIN_USERS || 'admin').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
const isAdmin = (p) => !!p && !!p.username && names().includes(p.username);
// Tên giả danh ban quản lý: bỏ dấu, đổi 1→i, 0→o rồi mới so, để "Adm1n" hay "A d m i n" cũng không lọt
function reserved(s) {
  const f = String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[^a-z]/g, '');
  return /admin|quanlycho|banquanly/.test(f) || /quản\s*l[ýí]/i.test(String(s).normalize('NFC'));
}
const HELP = ['/tb nội dung: thông báo cả chợ', '/khoa tên 10: khoá chat 10 phút', '/mokhoa tên: mở khoá chat và cho vào lại', '/duoi tên 10: đuổi khỏi chợ 10 phút', '/xoachat tên: xoá hết câu chat của người đó', '/ds: ai đang ở trong chợ (kèm tên đăng nhập)'];
const MAX_MIN = 7 * 24 * 60;

// Tìm theo tên đăng nhập trước, rồi tới tên hiển thị nếu không trùng ai
function find(name) {
  const k = name.toLowerCase().replace(/^@/, ''), all = [...players.values()].filter((p) => p.username);
  const u = all.find((p) => p.username === k); if (u) return { p: u };
  const same = all.filter((p) => p.name.toLowerCase() === k);
  if (same.length === 1) return { p: same[0] };
  return { err: same.length ? `Có ${same.length} người tên "${name}", gõ tên đăng nhập: ${same.map((p) => p.username).join(', ')}` : `Không thấy ai tên "${name}"` };
}
function command(p, text, chat) { // chat: { log, say(line) } từ server.js
  const [, cmd, rest = ''] = /^\/(\S+)\s*(.*)$/.exec(cleanText(text, 200)) || [], arg = rest.trim();
  if (cmd === 'tb') {
    if (!arg) return toast(p, 'Gõ: /tb nội dung');
    toastAll('📣 Ban quản lý: ' + arg, 'big'); return chat.say(p, '📣 ' + arg);
  }
  if (cmd === 'ds') return toast(p, online().map((x) => (x.name === x.username ? x.name : `${x.name} (${x.username})`)).join(', '));
  if (!['khoa', 'mokhoa', 'duoi', 'xoachat'].includes(cmd)) { for (const h of HELP) toast(p, h); return; }
  const m = /^(.*?)(?:\s+(\d{1,5}))?$/.exec(arg), timed = cmd === 'khoa' || cmd === 'duoi';
  let r = timed ? find(m[1]) : find(arg), min = timed && m[2] ? +m[2] : 10;
  if (timed && r.err && m[2]) { const whole = find(arg); if (whole.p) { r = whole; min = 10; } } // tên có số ở cuối, ví dụ "Nhân 04"
  if (!arg) return toast(p, `Gõ: /${cmd} tên${timed ? ' số phút' : ''}`);
  if (r.err) return toast(p, r.err);
  const q = r.p; min = core.clamp(min, 1, MAX_MIN);
  if (isAdmin(q)) return toast(p, 'Không dùng lệnh này với quản lý được');
  if (cmd === 'khoa') { q.mute = now() + min * 60000; toast(q, `🔇 Bạn bị khoá chat ${min} phút`, 'lose'); toast(p, `🔇 Đã khoá chat ${q.name} ${min} phút`); }
  else if (cmd === 'mokhoa') { q.mute = q.ban = 0; toast(q, '🔊 Bạn chat lại được rồi'); toast(p, `🔊 Đã mở khoá cho ${q.name}`); }
  else if (cmd === 'xoachat') { const n = chat.log.length; for (let i = n - 1; i >= 0; i--) if (chat.log[i].i === q.id) chat.log.splice(i, 1); chat.changed(); for (const x of online()) send(x, { t: 'chats', chats: chat.log }); toast(p, `🧹 Đã xoá ${n - chat.log.length} câu của ${q.name}`); }
  else { q.ban = now() + min * 60000; if (q.ws) { const w = q.ws; send(q, banned(q)); try { w.close(4001, 'banned'); } catch { } } toast(p, `🚫 Đã mời ${q.name} ra khỏi chợ ${min} phút`); }
  TG.notify(`🛡️ ${TG.esc(p.username)}: /${cmd} ${TG.esc(q.username)}${timed ? ` ${min} phút` : ''}`);
}
const left = (until) => Math.max(1, Math.ceil((until - now()) / 60000));
const banned = (q) => ({ t: 'banned', text: `Ban quản lý mời bạn ra ngoài. Khoảng ${left(q.ban)} phút nữa vào lại nhé.` });
module.exports = { isAdmin, reserved, command, banned, left, HELP };
