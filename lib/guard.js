'use strict';
// CHỐNG GIAN: chặn dồn tiền từ tài khoản phụ, câu đố khi làm việc lặp đi lặp lại quá lâu (chống bot), sổ chuyển tiền giữa người chơi.
const core = require('./core');
const TG = require('./telegram');
const P = require('./progress');
const { S, players, toast, fmt, now } = core;
const C = S.GUARD;

/* ---- tài khoản mới: chuyển ra ngoài có hạn mỗi ngày, để không ai lập tài khoản phụ rồi dồn 1tr khởi đầu về một chỗ ---- */
const activity = (p) => p.stats.games + p.stats.fish + p.stats.crops + p.stats.crafts;
const young = (p) => !!p.username && !!p.born && (core.time() - p.born < C.NEW_MS || activity(p) < C.NEW_ACT);
const spent = (p) => { const d = S.vnDay(core.time()); if (p.vday.day !== d) p.vday = { day: d }; return p.vday.out || 0; };
const taken = (p) => (spent(p), p.vday.inn || 0); // hôm nay đã nhận bao nhiêu từ các tài khoản mới
// Từ giờ tới lúc chốt giải Tết: mỗi người nhận tối đa CAP_IN tiền "cho không" một ngày từ mọi người khác (tặng, bán giá cao, thắng đấu tay đôi...)
const capped = () => core.time() < Date.parse(S.GIAI.at);
const room = (p) => (capped() ? Math.max(0, C.CAP_IN - (P.ensureDay(p).got || 0)) : Infinity);
const receive = (p, amt) => { if (capped() && amt > 0) { const d = P.ensureDay(p); d.got = (d.got || 0) + Math.round(amt); } };
function canGive(p, amt, to, wait = 0) { // amt: phần giá trị người này cho không người kia (hoặc có thể thua người kia); wait: phần người nhận đang chờ nhận ở phiên khác
  if (amt <= 0) return true;
  if (to && to !== p && wait + amt > room(to)) { toast(p, `🧧 Để giải Tết công bằng, mỗi người chỉ nhận tối đa ${fmt(C.CAP_IN)} một ngày từ người khác. ${to.name} còn nhận được ${fmt(room(to))}`); return false; }
  if (!young(p)) return true;
  if (to && taken(to) + wait + amt > C.NEW_IN) { toast(p, `🌱 ${to.name} hôm nay nhận từ tài khoản mới tới mức ${fmt(C.NEW_IN)} rồi, mai nhé`); return false; }
  if (spent(p) + amt <= C.NEW_OUT) return true;
  toast(p, `🌱 Tài khoản mới chỉ chuyển cho người khác tối đa ${fmt(C.NEW_OUT)} mỗi ngày. Chơi quen chợ một ngày là hết giới hạn.`);
  return false;
}
function gave(from, to, amt, kind) { // ghi sổ sau khi tiền đã chuyển
  if (amt <= 0 || !from || !to) return;
  receive(to, amt);
  if (young(from)) { const used = spent(from), got = taken(to); from.vday.out = used + Math.round(amt); to.vday.inn = got + Math.round(amt); }
  if (amt >= C.LOG_MIN && core.store && core.store.addLog) core.store.addLog({ at: new Date(), kind, from: from.id, fromName: from.username || from.name, to: to.id, toName: to.username || to.name, amt: Math.round(amt) }).catch((e) => console.error('[!] Lỗi ghi sổ:', e.message));
}

function fromYoung(from, to, amt) { // tài khoản mới thua người này amt ở trò nhiều người: trả về phần người thắng được nhận, đã ghi vào hạn trong ngày
  if (amt <= 0 || !young(from)) return amt;
  const ok = Math.floor(Math.max(0, Math.min(amt, C.NEW_OUT - spent(from), C.NEW_IN - taken(to)))); from.vday.out = spent(from) + ok; to.vday.inn = taken(to) + ok; return ok;
}

/* ---- câu đố chống bot: chỉ hỏi khi làm việc lặp lại nhiều lần, hoặc giật cần đều như máy ---- */
const PICS = { '🐟': 'con cá', '🐔': 'con gà', '🍉': 'quả dưa hấu', '🌸': 'hoa đào', '🧧': 'bao lì xì', '🥚': 'quả trứng', '🏮': 'đèn lồng', '🐕': 'con chó', '🌾': 'bông lúa', '🦐': 'con tôm' };
function ask(p) {
  const opts = Object.keys(PICS).sort(() => Math.random() - 0.5).slice(0, 5);
  p.quiz = { opts, ans: Math.floor(Math.random() * 5), bad: p.quiz ? p.quiz.bad : 0 };
}
function busyWork(p, reactMs) { // gọi sau mỗi lần câu / đốn củi; reactMs: phản xạ giật cần
  p.workLeft = (p.workLeft || Math.round(core.rnd(...C.WORK))) - 1;
  if (reactMs !== undefined) { p.reacts = [...(p.reacts || []), reactMs].slice(-C.REACT_N); if (p.reacts.length === C.REACT_N && Math.max(...p.reacts) - Math.min(...p.reacts) < C.REACT_SPREAD) p.workLeft = 0; }
  if (p.workLeft <= 0) { p.workLeft = 0; p.reacts = []; ask(p); }
}
function blocked(p) {
  if ((p.restUntil || 0) > now()) { toast(p, `🍵 Nghỉ tay uống trà, ${Math.ceil((p.restUntil - now()) / 60000)} phút nữa làm tiếp nhé`); return true; }
  if (p.quiz) { toast(p, '🍵 Bà Tám hỏi thăm: trả lời câu đố nhỏ rồi làm tiếp nhé'); return true; }
  return false;
}
function answer(p, m) {
  const q = p.quiz; if (!q || !Number.isInteger(m.i)) return;
  if (m.i === q.ans) { p.quiz = null; return toast(p, '😄 Bà Tám: "Mắt tinh ghê!" Làm tiếp thôi.', 'win'); }
  if (++q.bad < 3) { ask(p); return toast(p, 'Chưa đúng, nhìn kỹ lại nha'); }
  p.quiz = null; p.restUntil = now() + C.REST_MS; toast(p, `🍵 Sai ba lần rồi, nghỉ tay ${C.REST_MS / 60000} phút nhé`, 'lose');
  TG.notify(`🤖 Nghi bot: <b>${TG.esc(p.username || p.name)}</b> trả lời sai câu đố 3 lần lúc làm việc ở làng`, { key: 'bot' + p.id, everyMs: 3600e3 });
}
const quizPub = (p) => (p.quiz ? { q: PICS[p.quiz.opts[p.quiz.ans]], o: p.quiz.opts } : null);

module.exports = { room, receive, young, canGive, gave, fromYoung, busyWork, blocked, answer, quizPub, activity };
