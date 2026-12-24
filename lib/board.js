'use strict';
// BẢNG CÔNG KHAI: tổng cược / tổng trả thật của từng trò và kết quả các ván gần đây, ai cũng xem được.
// Chỉ cộng số chung cả chợ, không ghi ai cược gì. Lưu ở meta "board" nên khởi động lại vẫn còn.
const core = require('./core');
const GAMES = ['bc', 'race', 'daga', 'xidach', 'cao', 'loto', 'boc', 'banca'], KEEP = 12;
const blank = () => ({ since: 0, g: Object.fromEntries(GAMES.map((k) => [k, { n: 0, bet: 0, ret: 0, h: [] }])) });
let B = blank();
const board = {
  dirty: false,
  add(k, bet, ret) { const g = B.g[k]; if (!B.since) B.since = Date.now(); g.n++; g.bet += bet; g.ret += ret; board.dirty = true; }, // một lượt cược đã xong
  result(k, text) { const h = B.g[k].h; h.unshift(text); if (h.length > KEEP) h.pop(); board.dirty = true; },
  get data() { return B; },
  load(d) {
    B = blank(); board.dirty = false; if (!d || typeof d !== 'object' || !d.g) return;
    B.since = core.isNum(d.since) ? d.since : 0;
    for (const k of GAMES) { const x = d.g[k]; if (!x) continue; for (const f of ['n', 'bet', 'ret']) if (core.isNum(x[f])) B.g[k][f] = x[f]; if (Array.isArray(x.h)) B.g[k].h = x.h.filter((s) => typeof s === 'string').slice(0, KEEP); }
  },
};
module.exports = board;
