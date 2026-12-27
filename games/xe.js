'use strict';
// XE CỘ (v7.0): mua ở Shop, chạy khắp chợ và làng (từ v7.15 vào khu vui chơi không bị gửi xe nữa), chở bạn bè. Chỉ để đi nhanh và đi chung, không kiếm ra tiền.
// Máy chủ giữ ai lái, ai ngồi. Người ngồi sau đi theo xe, tự báo vị trí thì bỏ qua (server.js, tin 'pos').
const core = require('../lib/core');
const { S, toast, online, players, near, playing } = core;

const kind = (p) => (p.drive ? S.XE[p.equip.xe] : null);
const riders = (p) => online().filter((q) => q.ride === p);
const busy = (p) => !!p.fish || !!p.chop || (p.inside !== null && p.inside !== undefined);
function off(p) { // người ngồi xuống xe ngay chỗ xe đang đứng
  if (!p.ride) return;
  p.ride = null; p.walk = undefined; p.moving = false; core.send(p, { t: 'tp', x: p.x, y: p.y });
}
function park(p, why) {
  if (!p.drive) return;
  p.drive = false; for (const q of riders(p)) { off(q); toast(q, `🛵 ${p.name} dừng xe rồi`); }
  if (why) toast(p, why);
}
function drive(p) {
  if (p.ride) return off(p);
  if (p.drive) return park(p);
  if (!playing() || !S.XE[p.equip.xe]) return toast(p, '🛵 Bạn chưa có xe, ghé Shop đồ Tết nhé');
  if (busy(p)) return toast(p, 'Đang bận tay, chưa lái xe được');
  p.drive = true;
}
function horn(p) { // bóp còi: ai ở gần cũng nghe, người ngồi sau bóp cũng được
  const q = p.drive ? p : p.ride, t = core.now(); if (!q || !kind(q) || t - (p.lastHorn || 0) < 1500) return;
  p.lastHorn = t; const msg = JSON.stringify({ t: 'fx', k: 'coi', xe: q.equip.xe, x: Math.round(q.x), y: Math.round(q.y) }); for (const o of online()) core.send(o, msg);
}
function ride(p, m) {
  const q = online().find((x) => x.id === m.id);
  if (!q || q === p || p.ride || p.drive || !kind(q) || busy(p)) return;
  if (!near(p, q, S.XE_REACH)) return toast(p, 'Lại gần xe hơn');
  if (riders(q).length >= kind(q).seats - 1) return toast(p, 'Xe hết chỗ rồi');
  p.ride = q; p.moving = false; p.x = q.x; p.y = q.y; toast(q, `🛵 ${p.name} lên xe`);
}
module.exports = {
  drive, ride, off, park, kind,
  open() { for (const p of players.values()) { p.drive = false; p.ride = null; } },
  tick() {
    for (const p of players.values()) {
      if (p.drive && (!p.ws || !S.XE[p.equip.xe] || busy(p))) park(p);
      if (p.ride && (!p.ws || !p.ride.drive || busy(p))) off(p);
      if (p.ride) { p.x = p.ride.x; p.y = p.ride.y; p.dir = p.ride.dir; if (p.ride.moving) p.lastAct = core.now(); }
    }
  },
  handlers: { xe: drive, xe_ride: ride, xe_coi: horn },
  pending() { return 0; }, pub() { return {}; }, me() { return {}; },
};
