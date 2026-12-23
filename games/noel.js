'use strict';
// NOEL GHÉ CHỢ TẾT: tự bật / tự tắt theo S.NOEL (giờ VN). Quà dưới cây thông, đồ Noel giới hạn.
// Sự kiện ông già Noel và đại chiến ném tuyết nằm ở games/events.js, ném tuyết trêu nhau ở server.js (prank).
const core = require('../lib/core');
const { S, toast, toastAll, near, fmt, playing } = core;

const MONEY = [[100000, 0.45], [200000, 0.3], [300000, 0.15], [500000, 0.1]];
const ITEM_RATE = 0.15; // tỉ lệ hộp quà ra đồ Noel
const IDS = Object.keys(S.ITEMS).filter((id) => S.ITEMS[id].noel);
const canOpen = (p, t = core.time()) => S.noelOpen(t) && !!p.username && p.daily.gift !== S.vnDay(t);

function gift(p) {
  const t = core.time();
  if (!playing() || !S.noelOpen(t)) return;
  if (!p.username) return toast(p, 'Đăng ký tài khoản mới mở quà được nhé!');
  if (!near(p, S.NOEL.tree, S.NOEL.range)) return toast(p, 'Lại gần cây thông mới mở quà được!');
  if (!canOpen(p, t)) return toast(p, '🎁 Hôm nay bạn mở quà rồi, mai quay lại nhé!');
  p.daily.gift = S.vnDay(t);
  const left = IDS.filter((id) => !p.owned.includes(id));
  if (left.length && Math.random() < ITEM_RATE) {
    const id = core.pick(left), it = S.ITEMS[id];
    p.owned.push(id); p.equip[it.slot] = id;
    return toastAll(`🎁 ${p.name} mở quà Noel trúng ${it.name}!`, 'big');
  }
  let r = Math.random(), v = MONEY[0][0];
  for (const [m, w] of MONEY) { if (r < w) { v = m; break; } r -= w; }
  p.money += v;
  toast(p, `🎁 Quà Noel của bạn: ${fmt(v)}!`, 'win');
}
module.exports = {
  MONEY, IDS, gift, canOpen,
  open() { }, tick() { }, pending() { return 0; },
  handlers: { noel_gift: gift },
  pub() { const t = core.time(); return S.noelOpen(t) ? { left: S.NOEL_PARTY.from - t, party: S.noelParty(t) } : null; },
  me(p) { return { noelGift: canOpen(p) }; },
};
