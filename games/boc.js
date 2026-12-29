'use strict';
// CÂY LÌ XÌ: trả tiền, bốc 1 trong 9 bao. Cả 9 bao được rút ngẫu nhiên trước khi mở, bốc xong lật hết cho xem.
const core = require('../lib/core');
const P = require('../lib/progress');
const board = require('../lib/board');
const { S, now, toast, toastAll, inZone, pay, fmt, playing } = core;

function draw() {
  let r = Math.random();
  for (const [v, w] of S.BOC) { if (r < w) return v; r -= w; }
  return S.BOC[0][0];
}
function boc(p, m) {
  if (!playing()) return;
  if (!inZone(p, 'boc')) return toast(p, 'Tới Cây lì xì mới bốc được!');
  const t = now(), i = m.i | 0;
  if (i < 0 || i > 8 || t - (p.lastBoc || 0) < 1500) return;
  if (!pay(p, S.BOC_COST)) return toast(p, `Không đủ ${fmt(S.BOC_COST)} để bốc`);
  p.lastBoc = t;
  const vals = Array.from({ length: 9 }, draw), v = vals[i], net = v - S.BOC_COST;
  p.money += v;
  p.boc = { i, vals, at: t };
  toast(p, v === 0 ? '👻 Bao toàn tiền âm phủ! Mất ' + fmt(S.BOC_COST) : `🧧 Bốc được ${fmt(v)}!`, net > 0 ? 'win' : 'lose');
  if (v >= 1e6) { P.track(p, 'boc_jackpot'); toastAll(`🎊 ${p.name} bốc trúng bao độc đắc ${fmt(v)} ở Cây lì xì!`, 'big'); } else if (v >= 250000) toastAll(`🧧 ${p.name} bốc trúng bao ${fmt(v)}!`);
  p.stats.games++; if (net > p.stats.bestWin) p.stats.bestWin = net; if (net >= 300000) P.track(p, 'big_win');
  board.add('boc', S.BOC_COST, v); board.result('boc', core.short(v)); P.track(p, 'boc'); P.seasonNet(p, net);
}
module.exports = {
  zone: 'boc', draw, boc,
  open() { }, tick() { }, pending() { return 0; }, pub() { return null; },
  handlers: { boc },
  me(p) { return { boc: p.boc ? { i: p.boc.i, vals: p.boc.vals, at: p.boc.at, wait: Math.max(0, 1500 - (now() - p.boc.at)) } : null }; },
};
