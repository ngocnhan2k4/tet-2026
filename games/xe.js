'use strict';
// XE CỘ (v7.0): mua ở Shop, chạy ngoài lối đi và trong làng, chở bạn bè. Chỉ để đi nhanh và đi chung, không kiếm ra tiền.
// Máy chủ giữ ai lái, ai ngồi. Người ngồi sau đi theo xe, tự báo vị trí thì bỏ qua (server.js, tin 'pos').
const core = require('../lib/core');
const { S, toast, online, players, near, playing } = core;

// chỉ khu trong chợ mới phải gửi xe; trong làng lái thoải mái
const inPlay = (p) => Object.values(S.ZONES).some((r) => r.y < S.MAP_H * S.TILE && p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h);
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
  if (inPlay(p)) return toast(p, '🅿️ Trong khu vui chơi phải đi bộ, ra lối đi hoặc ra làng rồi lái nha');
  p.drive = true;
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
      else if (p.drive && inPlay(p)) park(p, '🅿️ Vào khu vui chơi nên xe được gửi lại');
      if (p.ride && (!p.ws || !p.ride.drive || busy(p))) off(p);
      if (p.ride) { p.x = p.ride.x; p.y = p.ride.y; p.dir = p.ride.dir; if (p.ride.moving) p.lastAct = core.now(); }
    }
  },
  handlers: { xe: drive, xe_ride: ride },
  pending() { return 0; }, pub() { return {}; }, me() { return {}; },
};
