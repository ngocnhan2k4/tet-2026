'use strict';
/* TIỆC TẠI NHÀ: chủ nhà đứng trong nhà mình bấm mở tiệc, cả chợ nhận lời mời và vào thẳng nhà được cho tới lúc tàn.
   Không tốn tiền, không thưởng tiền. Chỉ nhớ trong bộ nhớ: khởi động lại là tiệc tàn. */
const S = require('../public/village-data.js');
const core = require('../lib/core');
const { players, toast, send, toastAll } = core;
const V = S.V, C = V.TIEC;

module.exports = ({ lots, mark, goTo, vao }) => {
  const dang = new Map(); // lô → { by, den }
  const con = (i) => { const d = dang.get(i); return d && d.den > core.now() ? d.den : 0; };
  const tan = (i) => { dang.delete(i); mark(i); };
  function mo(p) {
    const i = p.inside, l = Number.isInteger(i) ? lots()[i] : null; if (!l || !l.lv || l.owner !== p.token || !p.ws) return;
    if (con(i)) return toast(p, 'Tiệc đang vui mà'); if (p.mute > core.now()) return toast(p, '🔇 Bạn đang bị khoá chat nên chưa mời được');
    const w = C.NGHI - (core.now() - (p.tiecAt || -C.NGHI)); if (w > 0) return toast(p, `Nghỉ ngơi dọn dẹp đã, ${Math.ceil(w / 60000)} phút nữa mở tiếp`);
    p.tiecAt = core.now(); dang.set(i, { by: p.token, den: core.now() + C.MS }); mark(i);
    toastAll(`🎉 ${p.name} mở tiệc tại nhà, ${C.MS / 60000} phút, ai cũng vào được!`); for (const q of players.values()) if (q !== p && q.ws) send(q, { t: 'bb', tiec: { i, n: p.name } });
  }
  function den(p, m) {
    const i = Number.isInteger(m.lot) && lots()[m.lot] ? m.lot : -1; if (i < 0 || p.inside === i) return; if (!con(i)) return toast(p, 'Tiệc tàn mất rồi');
    if (goTo(p, V.gate(i))) vao(p, i);
  }
  function dong(p) { const i = p.inside, d = dang.get(i); if (d && d.by === p.token) { tan(i); toastAll(`👋 Tiệc nhà ${p.name} tàn rồi, hẹn lần sau!`); } }
  function tick() { for (const [i, d] of dang) { const l = lots()[i]; if (d.den <= core.now() || !l.lv || l.owner !== d.by) tan(i); } } // hết giờ, bán hay dời nhà thì thôi
  return { con, tick, handlers: { v_tiec: mo, v_tiec_den: den, v_tiec_dong: dong } };
};
