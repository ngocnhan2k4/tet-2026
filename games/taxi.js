'use strict';
// CHẠY TAXI (quocbao góp ý): lái xe máy hay xe hơi thì đón khách trong chợ và làng, chở tới nơi nhận cước.
// Khách và cước do máy chủ chọn, tới nơi tính theo vị trí xe thật (đi quá nhanh đã bị chặn ở tin 'pos'; đi nhanh bằng bản đồ thì xe dừng, mất khách).
const core = require('../lib/core');
const P = require('../lib/progress');
const guard = require('../lib/guard');
const { S, players, toast, fmt, rnd, pick, playing } = core;
const V = S.V, X = V.TAXI, T = S.TILE;

const mult = (p) => (p.drive && X.k[p.equip.xe]) || 0;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); // tính bằng ô
const at = (p) => ({ x: p.x / T, y: p.y / T });
const fareOf = (a, b, k) => Math.round((X.base + X.tile * dist(a, b)) * k / 500) * 500;
const stops = () => [...Object.values(V.SPOT_GO).map((s) => ({ x: s.x, y: s.y, n: s.n })), ...V.LOTS.map((l, i) => ({ ...V.gate(i), n: l.name }))];
const rest = (p, t) => { p.taxi = { ph: 'wait', next: t + rnd(...X.wait) * 1000 }; };

function toggle(p) {
  if (p.taxi) { p.taxi = null; return toast(p, '🚕 Nghỉ chạy, hẹn khách bữa khác'); }
  if (!playing()) return;
  if (!mult(p)) return toast(p, '🚕 Lái xe máy hoặc xe hơi mới đón khách được');
  if (guard.blocked(p)) return;
  rest(p, core.now()); toast(p, '🚕 Bắt đầu chạy xe! Chờ chút sẽ có khách gọi', 'win');
}
function call(p, t) { // có khách gọi: không quá xa xe, quãng đường chở đủ dài
  const me = at(p), all = stops(), near = all.filter((s) => { const d = dist(s, me); return d > 10 && d < X.reach; }); if (!near.length) return rest(p, t);
  const a = pick(near), far = all.filter((s) => dist(s, a) > X.min), b = pick(far);
  p.taxi = { ph: 'go', a, b, who: pick(X.who), fare: fareOf(a, b, mult(p)), until: t + X.patience };
  toast(p, `🙋 ${p.taxi.who} gọi xe ở ${a.n}, đi ${b.n}`, 'secret');
}
function arrive(p, t) {
  const x = p.taxi, fast = t <= x.until, amt = x.fare + (fast ? Math.round(x.fare * X.tip / 500) * 500 : 0), paid = require('./village').N.earn(p, amt);
  toast(p, `🚕 ${x.who} tới nơi: +${fmt(paid)}${fast ? ', có boa vì chạy nhanh' : ''}`, 'win'); if (paid < amt) toast(p, 'Hôm nay bạn kiếm nhiều rồi, từ giờ cước chỉ còn một phần');
  P.track(p, 'taxi'); if (p.fresh) delete p.fresh[p.equip.xe]; /* xe đã chạy kiếm tiền thì không trả lại đủ giá được nữa */ guard.busyWork(p); rest(p, t);
}
function tick(t) {
  for (const p of players.values()) {
    const x = p.taxi; if (!x) continue;
    if (!p.ws || !mult(p)) { p.taxi = null; toast(p, x.ph === 'ride' ? '🚕 Bạn dừng xe giữa đường, khách bỏ đi mất rồi' : '🚕 Dừng xe nên thôi đón khách'); continue; }
    if (x.ph === 'wait') { if (t >= x.next && !p.quiz && !((p.restUntil || 0) > t)) call(p, t); }
    else if (x.ph === 'go') {
      if (t > x.until) { toast(p, `🚕 ${x.who} chờ lâu quá nên đi bộ rồi`); rest(p, t); }
      else if (dist(at(p), x.a) < X.near) { x.ph = 'ride'; x.until = t + (dist(x.a, x.b) / X.pace + 5) * 1000 / S.XE[p.equip.xe].v; toast(p, `🚕 ${x.who} lên xe, chở tới ${x.b.n} nhé!`); }
    } else if (dist(at(p), x.b) < X.near) arrive(p, t);
  }
}
module.exports = {
  fareOf, stops, toggle, tick,
  open() { for (const p of players.values()) p.taxi = null; },
  handlers: { taxi: toggle },
  pending() { return 0; }, pub() { return null; },
  me(p) { const x = p.taxi; if (!x) return { taxi: null }; if (x.ph === 'wait') return { taxi: { ph: 'wait' } }; const s = x.ph === 'go' ? x.a : x.b; return { taxi: { ph: x.ph, x: Math.round(s.x * T), y: Math.round(s.y * T), n: s.n, to: x.b.n, who: x.who, fare: x.fare } }; },
};
