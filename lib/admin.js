'use strict';
// QUẢN LÝ CHỢ: tài khoản trong ADMIN_USERS (mặc định "admin") gõ lệnh ngay trong khung chat, bắt đầu bằng dấu /
const core = require('./core');
const TG = require('./telegram');
const cua = require('./cua');
const guard = require('./guard');
const { S, players, online, toast, toastAll, send, cleanText, now } = core;

const names = () => (process.env.ADMIN_USERS || 'admin').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
const isAdmin = (p) => !!p && !!p.username && names().includes(p.username);
// Tên giả danh ban quản lý: bỏ dấu, đổi 1→i, 0→o rồi mới so, để "Adm1n" hay "A d m i n" cũng không lọt
const LOOK = { а: 'a', ạ: 'a', α: 'a', м: 'm', і: 'i', ı: 'i', ɩ: 'i', ι: 'i', п: 'n', ո: 'n', ԁ: 'd', о: 'o', ο: 'o', с: 'c', н: 'h', һ: 'h', у: 'y', е: 'e', в: 'b', ь: 'b', т: 't', '@': 'a' }; // chữ nước khác trông y chữ mình
function reserved(s) {
  const f = String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, (c) => LOOK[c] || c).replace(/đ/g, 'd').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[^a-z]/g, '');
  return /admin|quanlycho|banquanly|^bql/.test(f) || /quản\s*l[ýí]/i.test(String(s).normalize('NFC'));
}
const HELP = ['/ma: xem mã mời vào trang · /ma moi: đổi mã, ai có mã cũ phải nhập lại', '/tb nội dung: thông báo cả chợ', '/khoa tên 10: khoá chat 10 phút', '/mokhoa tên: mở khoá chat và cho vào lại', '/duoi tên 10: đuổi khỏi chợ 10 phút', '/xoachat tên: xoá hết câu chat của người đó', '/ds: ai đang ở trong chợ (kèm tên đăng nhập)', '/gopy 1: xem góp ý mới nhất (số là trang)', '/xem tên: tiền, tài sản, hoạt động của một người', '/so tên: tiền chuyển qua lại với người khác', '/phat tên 500000 lý do: phạt tiền', '/datlai tên: cấp mật khẩu tạm cho người quên'];
const MAX_MIN = 7 * 24 * 60;
const say = (p, title, lines) => send(p, { t: 'adm', title, lines }); // mở cửa sổ kết quả, chỉ quản lý thấy
const when = (d) => new Date(d).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
async function lookup(p, cmd, arg, tools) { // các lệnh cần đọc DB
  const st = core.store;
  if (cmd === 'gopy') {
    const page = Math.max(1, parseInt(arg, 10) || 1), list = await st.listFeedback(8, (page - 1) * 8);
    return say(p, `📮 GÓP Ý · trang ${page}`, list.length ? list.map((f) => `[${when(f.at)}] ${({ bug: '🐞', idea: '💡' })[f.kind] || '💬'} ${f.username}${f.zone ? ' @' + f.zone : ''}: ${f.text}`) : ['Hết góp ý rồi.']);
  }
  const r = find(cmd === 'phat' ? (/^(\S+)/.exec(arg) || [''])[0] : arg); if (!arg || r.err) return toast(p, r.err && arg ? r.err : `Gõ: /${cmd} tên`);
  const q = r.p;
  if (cmd === 'xem') return say(p, `🔎 ${q.name} (${q.username})`, [
    `Xu trong ví ${core.fmt(q.money)} · tài sản ${core.fmt(core.netWorth(q))}`, `Tạo lúc ${q.born ? when(q.born) : '?'} · lần cuối ${q.ws ? 'đang chơi' : q.lastSeen ? when(q.lastSeen) : '?'}${guard.young(q) ? ' · 🌱 tài khoản mới' : ''}`,
    `Ván cược ${q.stats.games} · câu cá ${q.stats.fish} · thu hoạch ${q.stats.crops} · làm nghề ${q.stats.crafts} · bán sạp ${q.stats.sales}`, `Hôm nay: xin Ông Địa ${q.daily.beg} lần · heo đất ${core.fmt(q.daily.pig)}`,
    `Khoá chat: ${q.mute > now() ? left(q.mute) + ' phút' : 'không'} · Đuổi: ${q.ban > now() ? left(q.ban) + ' phút' : 'không'}`]);
  if (cmd === 'so') { const list = await st.listLogs(q.id, 15); return say(p, `📒 SỔ CHUYỂN TIỀN · ${q.name}`, list.length ? list.map((x) => `[${when(x.at)}] ${x.fromName} → ${x.toName}: ${core.fmt(x.amt)} (${x.kind})`) : ['Chưa có khoản nào trong 30 ngày.']); }
  if (isAdmin(q)) return toast(p, 'Không dùng lệnh này với quản lý được');
  if (cmd === 'phat') {
    const m = /^\S+\s+(\d{4,10})\s*(.*)$/.exec(arg); if (!m) return toast(p, 'Gõ: /phat tên_đăng_nhập số_tiền lý do');
    const amt = Math.min(q.money, +m[1]), why = m[2] || 'vi phạm nội quy chợ'; q.money -= amt;
    toast(q, `⚖️ Ban quản lý phạt bạn ${core.fmt(amt)}: ${why}`, 'lose'); toast(p, `⚖️ Đã phạt ${q.name} ${core.fmt(amt)}`);
    await st.addLog({ at: new Date(), kind: 'phạt: ' + why, from: q.id, fromName: q.username, to: 'admin', toName: p.username, amt });
    return TG.notify(`🛡️ ${TG.esc(p.username)}: phạt ${TG.esc(q.username)} ${core.fmt(amt)} · ${TG.esc(why)}`);
  }
  const pw = await tools.resetPassword(q); // datlai
  say(p, `🔑 MẬT KHẨU TẠM · ${q.username}`, [pw, 'Gửi riêng cho đúng người đó và dặn vào ⚙ Cài đặt đổi lại ngay. Mọi máy đang đăng nhập tài khoản này đã bị đăng xuất.']);
  TG.notify(`🛡️ ${TG.esc(p.username)}: đặt lại mật khẩu cho ${TG.esc(q.username)}`);
}

// Tìm theo tên đăng nhập trước, rồi tới tên hiển thị nếu không trùng ai
function find(name) {
  const k = name.toLowerCase().replace(/^@/, ''), all = [...players.values()].filter((p) => p.username);
  const u = all.find((p) => p.username === k), same = all.filter((p) => p.name.toLowerCase() === k), twin = same.find((p) => p !== u);
  if (u && twin && name[0] !== '@') return { err: `Coi chừng nhầm: "${name}" vừa là tên đăng nhập của một người vừa là tên hiển thị của ${twin.username}. Gõ @${u.username} hoặc @${twin.username}` };
  if (u) return { p: u };
  if (same.length === 1) return { p: same[0] };
  return { err: same.length ? `Có ${same.length} người tên "${name}", gõ tên đăng nhập: ${same.map((p) => p.username).join(', ')}` : `Không thấy ai tên "${name}"` };
}
function command(p, text, chat) { // chat: { log, say(line) } từ server.js
  const [, cmd, rest = ''] = /^\/(\S+)\s*(.*)$/.exec(cleanText(text, 200)) || [], arg = rest.trim();
  if (cmd === 'ma') {
    if (arg === 'moi' && cua.ma) { cua.doi(); if (chat.duoiHet) chat.duoiHet(); }
    return say(p, '🔑 MÃ MỜI VÀO TRANG', cua.ma ? [`Mã: ${cua.ma}`, `Gửi bạn bè địa chỉ trang kèm đuôi này là vào thẳng: /#ma=${cua.ma}`, 'Đổi mã: /ma moi (mọi người, kể cả bạn, phải nhập mã mới ở lần mở trang sau)', ...(require('./quanly').duong ? ['Trang quản lý: ' + require('./quanly').duong] : [])] : ['Cửa đang mở, ai cũng vào được.']);
  }
  if (cmd === 'tb') {
    if (!arg) return toast(p, 'Gõ: /tb nội dung');
    toastAll('📣 Ban quản lý: ' + arg, 'big'); return chat.say(p, '📣 ' + arg);
  }
  if (cmd === 'ds') return toast(p, online().map((x) => (x.name === x.username ? x.name : `${x.name} (${x.username})`)).join(', '));
  if (['gopy', 'xem', 'so', 'phat', 'datlai'].includes(cmd)) return lookup(p, cmd, arg, chat).catch((e) => { console.error('[!] Lỗi lệnh quản lý:', e.message); toast(p, 'Lỗi máy chủ, thử lại sau'); });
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
