// CHỖ CŨ: chợ khởi động lại để lên bản mới thì ai đang đứng đâu, ngồi ghế nào ở bể bắn cá sẽ nối lại đúng chỗ đó.
// Chụp một lần lúc tắt máy chủ, dùng một lần lúc người đó vào lại, để lâu quá thì bỏ.
const S = require('../public/shared.js');
const HAN = 5 * 60000;
let ds = new Map(), han = 0;
module.exports = {
  HAN,
  chup(list, ghe, t) {
    return { t, ds: list.filter((p) => p.username).map((p) => { const c = p.inside === null || p.inside === undefined ? p : { x: S.V.door(p.inside).x * S.TILE, y: S.V.door(p.inside).y * S.TILE }, n = (v) => Math.round(v); return [p.id, n(c.x), n(c.y), ghe(p)]; }) };
  },
  nap(d, t) {
    ds = new Map(); han = 0; if (!d || !Number.isFinite(d.t) || !Array.isArray(d.ds) || t - d.t > HAN || d.t > t + HAN) return; han = d.t + HAN;
    for (const q of d.ds) if (Array.isArray(q) && q.length === 4 && q.slice(1).every(Number.isInteger)) ds.set(q[0], q);
  },
  // đưa về chỗ cũ, trả số ghế ở bể bắn cá (-1 là không ngồi)
  ve(p, t) {
    const q = ds.get(p.id); if (!q) return -1; ds.delete(p.id); const [, x, y, ghe] = q, T = S.TILE;
    if (t > han || x < S.V.X0 * T || x > S.V.X1 * T || y < S.V.Y0 * T || y > S.V.Y1 * T || S.solidAt(x, y)) return -1;
    p.x = x; p.y = y; return ghe;
  },
};
