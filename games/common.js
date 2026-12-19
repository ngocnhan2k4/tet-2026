'use strict';
// Phần dùng chung giữa các khu có trò bịp: phán quyết tố bịp.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, players, toast, toastAll, fmt } = core;

// Tố trúng: kẻ bịp đền mỗi người tố tối đa ACCUSE_REWARD (không âm), người tố được hoàn phí.
// Tố nhầm: mất phí (quẻ Hung: mất gấp đôi).
function resolveAccuse(rigged, cheaterTk, accusers, caughtMsg) {
  const cheater = players.get(cheaterTk);
  if (rigged && cheater) {
    if (accusers.size) {
      let lost = 0;
      for (const tk of accusers) {
        const a = players.get(tk); if (!a) continue;
        const amt = Math.min(S.ACCUSE_REWARD, cheater.money);
        cheater.money -= amt; lost += amt; a.money += S.ACCUSE_COST + amt;
        P.seasonNet(a, amt); P.track(a, 'accuse_hit');
      }
      P.seasonNet(cheater, -lost); P.track(cheater, 'cheat_caught');
      toastAll(`👮 BẮT QUẢ TANG! ${cheater.name} ${caughtMsg}, đền ${fmt(lost)}!`, 'big');
    } else { toast(cheater, '😎 Bịp trót lọt, không ai phát hiện!', 'secret'); P.track(cheater, 'cheat_ok'); }
  } else if (accusers.size) missAccuse(accusers);
}
function missAccuse(accusers) {
  const names = [];
  for (const tk of accusers) {
    const a = players.get(tk); if (!a) continue;
    names.push(a.name);
    let lost = S.ACCUSE_COST;
    if (P.luck(a) === 'hung') { const extra = Math.min(a.money, S.ACCUSE_COST); a.money -= extra; lost += extra; if (extra) toast(a, `☯️ Quẻ Hung ứng nghiệm: tố sai mất thêm ${fmt(extra)}`, 'lose'); }
    P.seasonNet(a, -lost); P.track(a, 'accuse_miss');
  }
  if (names.length) toastAll(`🙈 Ván vừa rồi sạch sẽ. ${names.join(', ')} tố nhầm, mất ${fmt(S.ACCUSE_COST)}.`);
}
// Kính râm soi bịp: 70% đánh hơi được
function sniff(zone, cheaterTokens, msg) {
  for (const p of core.online()) {
    if (!cheaterTokens.includes(p.token) && core.wearing(p, 'kinh_ram') && core.inZone(p, zone) && Math.random() < 0.7) toast(p, msg, 'secret');
  }
}
module.exports = { resolveAccuse, missAccuse, sniff };
// Tổng cược từng ô để hiện cho cả chợ
function betSummary(bets, n = 6) {
  const tot = Array.from({ length: n }, () => ({ sum: 0, who: [] }));
  for (const [tk, b] of bets) {
    const p = players.get(tk);
    b.forEach((a, i) => { if (a) { tot[i].sum += a; tot[i].who.push((p ? p.name : '?') + ' ' + core.short(a)); } });
  }
  return tot;
}
module.exports.betSummary = betSummary;
