'use strict';
// Phần dùng chung giữa các khu có cược: giới hạn cược mỗi ván, tổng cược từng ô.
const core = require('../lib/core');
const { S, players, toast, fmt } = core;

// Mọi khu cùng một trần cược mỗi ván. Trả về false (kèm thông báo) nếu cược thêm amt sẽ vượt trần.
function underMax(p, bets, amt) {
  const cur = Array.isArray(bets) ? bets.reduce((a, c) => a + c, 0) : bets || 0;
  if (cur + amt <= S.MAX_BET) return true;
  toast(p, `Tối đa ${fmt(S.MAX_BET)} mỗi ván`);
  return false;
}
// Tổng cược từng ô để hiện cho cả chợ
function betSummary(bets, n = 6) {
  const tot = Array.from({ length: n }, () => ({ sum: 0, who: [] }));
  for (const [tk, b] of bets) {
    const p = players.get(tk);
    b.forEach((a, i) => { if (a) { tot[i].sum += a; tot[i].who.push((p ? p.name : '?') + ' ' + core.short(a)); } });
  }
  return tot;
}
module.exports = { underMax, betSummary };
