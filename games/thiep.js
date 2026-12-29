'use strict';
// THIỆP TẾT: chọn mẫu, viết lời chúc, gửi cho bất kỳ ai có tài khoản, kể cả đang vắng. Không kèm tiền bạc gì.
// p.thiep = { in: [{ f: mã người gửi, n: tên lúc gửi, k: mẫu, s: lời chúc, at, r: đã đọc }], day, to: những người đã gửi hôm nay }
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, players, now, send, toast, playing } = core;
const C = S.THIEP;
const day = () => S.vnDay(core.time());
const str = (s, n) => core.cleanText(s, n);
const clean = (d) => ({
  in: (d && Array.isArray(d.in) ? d.in : []).filter((x) => x && typeof x.f === 'string' && core.isNum(x.at) && C.MAU[x.k]).slice(0, C.KEEP).map((x) => ({ f: x.f, n: str(x.n, 24), k: x.k, s: str(x.s, C.LEN), at: x.at, r: x.r ? 1 : 0 })),
  day: d && typeof d.day === 'string' ? d.day.slice(0, 10) : '', to: (d && Array.isArray(d.to) ? d.to : []).filter((x) => typeof x === 'string').slice(0, C.DAY),
});
const today = (p) => { const d = day(); if (p.thiep.day !== d) { p.thiep.day = d; p.thiep.to = []; } return p.thiep; };
const list = (p) => { const o = today(p); send(p, { t: 'thiep', ds: o.in.map((x) => ({ ...x, n: (players.get(x.f) || x).name || x.n, ok: players.has(x.f) ? 1 : 0 })), left: C.DAY - o.to.length }); };
function gui(p, m) {
  const q = typeof m.id === 'string' ? players.get(m.id) : null; if (!playing() || !p.username || !q || q === p || !q.username || !Number.isInteger(m.k) || !C.MAU[m.k]) return;
  if (p.mute > now()) return toast(p, '🔇 Bạn đang bị khoá chat nên chưa viết được', 'lose'); const s = str(m.s, C.LEN), o = today(p);
  if (s.length < 2) return toast(p, 'Viết vài chữ chúc đã nhé'); if (o.to.includes(q.id)) return toast(p, `Hôm nay bạn gửi thiệp cho ${q.name} rồi, mai gửi tiếp nhé`); if (o.to.length >= C.DAY) return toast(p, `Mỗi ngày gửi được ${C.DAY} tấm thiệp thôi`);
  o.to.push(q.id); const box = q.thiep.in; box.unshift({ f: p.id, n: p.name, k: m.k, s, at: Math.max(now(), box.length ? box[0].at + 1 : 0), r: 0 }); if (box.length > C.KEEP) box.length = C.KEEP;
  P.track(p, 'thiep'); toast(p, `💌 Đã gửi thiệp cho ${q.name}${q.ws ? '' : ', lần tới vào chợ là thấy'}`, 'win'); toast(q, `💌 ${p.name} gửi bạn một tấm thiệp Tết!`, 'secret'); send(p, { t: 'thiep', xong: q.id }); list(p);
}
const at = (p, m) => p.thiep.in.findIndex((x) => x.at === m.at);
function doc(p, m) { const i = at(p, m); if (i >= 0) p.thiep.in[i].r = 1; }
function xoa(p, m) { const i = at(p, m); if (i < 0) return; p.thiep.in.splice(i, 1); list(p); }
module.exports = { clean, open() { }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { th: p.thiep.in.filter((x) => !x.r).length }; }, handlers: { th_gui: gui, th_ds: list, th_doc: doc, th_xoa: xoa } };
