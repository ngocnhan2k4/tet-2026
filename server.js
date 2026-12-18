'use strict';
// CHỢ TẾT BỊP BỢM — server LAN, cổng 3979
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const S = require('./public/shared.js');
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { } // đọc .env nếu có (Node ≥ 20.12)
const { MongoStore } = require('./lib/store');

const PORT = Number(process.env.PORT) || 3979;
const IS_MAIN = require.main === module; // false khi test.js require file này
const PUB = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  let p = '/';
  try { p = decodeURIComponent(req.url.split('?')[0]); } catch { }
  if (p === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); } // Render health check
  if (req.method === 'POST' && p.startsWith('/api/')) return handleApi(req, res, p);
  if (p === '/') p = '/index.html';
  const fp = path.normalize(path.join(PUB, p));
  if (!fp.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// ---------- tiện ích ----------
const now = () => Date.now();
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isNum = (v) => typeof v === 'number' && isFinite(v);
const cleanText = (s, n = 60) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '');
const fmt = (n) => Math.round(n).toLocaleString('vi-VN') + 'đ'; // 1.250.000đ
const short = (n) => { // 500k, 1,25tr
  n = Math.round(n);
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + 'tr';
  if (Math.abs(n) >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'k';
  return n + 'đ';
};

const players = new Map(); // token -> player
let phase = 'playing'; // chợ mở liên tục, không còn sảnh chờ / host / đồng hồ ván
let bc = null;
let race = null;

function newPlayer(token) {
  return {
    token, id: token, username: null, name: 'Khách',
    x: S.SPAWN.x + rnd(-24, 24), y: S.SPAWN.y + rnd(-8, 8), dir: 'down', moving: false,
    look: { skin: 0, hair: 0, shirt: 0, pants: 0 },
    owned: [], equip: { hat: null, shirt: null, acc: null },
    money: S.START_MONEY, chat: '', chatUntil: 0,
    lastBeg: 0, lastItem: 0, ws: null,
  };
}
function cleanLook(l) {
  const o = { skin: 0, hair: 0, shirt: 0, pants: 0 };
  if (l && typeof l === 'object') for (const k of Object.keys(o)) {
    const v = l[k] | 0; o[k] = clamp(v, 0, S.LOOKS[k].length - 1);
  }
  return o;
}
const online = () => [...players.values()].filter((p) => p.ws);
function send(p, msg) { if (p && p.ws && p.ws.readyState === 1) p.ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); }
function toast(p, text, kind) { send(p, { t: 'toast', text, kind }); }
function toastAll(text, kind) { for (const p of online()) toast(p, text, kind); }
function inZone(p, z) { const r = S.ZONES[z]; return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h; }
function wearing(p, item) { const it = S.ITEMS[item]; return !!it && p.equip[it.slot] === item; }
function netWorth(p) { return p.money + p.owned.reduce((s, id) => s + Math.floor(S.ITEMS[id].price / 2), 0); }
function pay(p, amt) { if (amt > p.money) return false; p.money -= amt; return true; }

// ---------- BẦU CUA BỊP ----------
const BC_BET = 15000, BC_ROLL = 2500, BC_RES = 8000;
function bcNew() {
  const t = now();
  bc = {
    phase: 'bet', until: t + BC_BET, round: bc ? bc.round + 1 : 1,
    bets: new Map(), dice: null, cheater: null, cheatFace: null, rigged: false,
    accusers: new Set(), paid: false, results: [],
  };
  const at = online().filter((p) => inZone(p, 'baucua'));
  if (at.length >= 2 && Math.random() < 0.75) {
    const c = pick(at);
    bc.cheater = c.token;
    toast(c, '🤫 Ván này BẠN là nhà cái gian! Chọn 1 mặt để lắc gian (bảng bên phải).', 'secret');
  }
}
function bcBet(p, m) {
  if (phase !== 'playing' || !bc || bc.phase !== 'bet') return;
  if (!inZone(p, 'baucua')) return toast(p, 'Lại gần bàn bầu cua mới cược được!');
  const face = m.face | 0, amt = m.amount | 0;
  if (face < 0 || face > 5 || !S.CHIPS.includes(amt)) return;
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền! Ghé Ông Địa xin lì xì đi.');
  const b = bc.bets.get(p.token) || [0, 0, 0, 0, 0, 0];
  b[face] += amt;
  bc.bets.set(p.token, b);
}
function bcUndo(p) {
  if (!bc || bc.phase !== 'bet') return;
  const b = bc.bets.get(p.token);
  if (!b) return;
  p.money += b.reduce((a, c) => a + c, 0);
  bc.bets.delete(p.token);
}
function bcTick(t) {
  if (!bc) return;
  if (bc.phase === 'bet' && t >= bc.until) {
    bc.dice = [0, 1, 2].map(() => Math.floor(Math.random() * 6));
    if (bc.cheatFace !== null && players.get(bc.cheater)) {
      bc.rigged = true;
      bc.dice[Math.floor(Math.random() * 3)] = bc.cheatFace;
    }
    bc.phase = 'roll'; bc.until = t + BC_ROLL;
  } else if (bc.phase === 'roll' && t >= bc.until) {
    bc.phase = 'result'; bc.until = t + BC_RES;
    bcPayout();
  } else if (bc.phase === 'result' && t >= bc.until) {
    bcResolveAccuse();
    bcNew();
  }
}
function bcPayout() {
  const counts = [0, 0, 0, 0, 0, 0];
  for (const d of bc.dice) counts[d]++;
  const diceTxt = bc.dice.map((d) => S.FACES[d].name).join(' – ');
  for (const [token, b] of bc.bets) {
    const p = players.get(token); if (!p) continue;
    let ret = 0, total = 0;
    b.forEach((amt, f) => {
      if (!amt) return;
      total += amt;
      const c = counts[f];
      if (c > 0) {
        let profit = amt * c;
        if (wearing(p, 'mu_than_tai')) profit *= 1.15;
        ret += amt + profit;
      } else if (wearing(p, 'ao_dai_vang')) ret += amt * 0.2;
    });
    ret = Math.round(ret);
    p.money += ret;
    const net = ret - total;
    bc.results.push({ name: p.name, net });
    toast(p, `🎲 Bầu cua ra ${diceTxt}: ${net >= 0 ? '+' : ''}${fmt(net)}`, net > 0 ? 'win' : 'lose');
    if (net >= 500000) toastAll(`🔥 ${p.name} vừa ăn đậm ${fmt(net)} ở bàn bầu cua!`);
  }
  bc.paid = true;
  if (bc.rigged) {
    for (const p of online()) {
      if (p.token !== bc.cheater && wearing(p, 'kinh_ram') && inZone(p, 'baucua') && Math.random() < 0.7)
        toast(p, '🕶️ Kính râm đánh hơi được: ván này CÓ BỊP! Tố ngay!', 'secret');
    }
  }
}
function bcAccuse(p) {
  if (!bc || bc.phase !== 'result' || p.token === bc.cheater || bc.accusers.has(p.token)) return;
  if (!inZone(p, 'baucua')) return;
  if (!pay(p, S.ACCUSE_COST)) return toast(p, `Không đủ ${fmt(S.ACCUSE_COST)} để tố!`);
  bc.accusers.add(p.token);
  toastAll(`🚨 ${p.name} hô: "CÓ BỊP!"`);
}
function bcResolveAccuse() {
  const cheater = players.get(bc.cheater);
  if (bc.rigged && cheater) {
    if (bc.accusers.size) {
      let lost = 0;
      for (const tk of bc.accusers) {
        const a = players.get(tk); if (!a) continue;
        const amt = Math.min(S.ACCUSE_REWARD, cheater.money);
        cheater.money -= amt; lost += amt;
        a.money += S.ACCUSE_COST + amt;
      }
      toastAll(`👮 BẮT QUẢ TANG! ${cheater.name} lắc gian mặt ${S.FACES[bc.cheatFace].name}, đền ${fmt(lost)}!`, 'big');
    } else {
      toast(cheater, '😎 Bịp trót lọt, không ai phát hiện!', 'secret');
    }
  } else if (bc.accusers.size) {
    const names = [...bc.accusers].map((tk) => players.get(tk)?.name).filter(Boolean).join(', ');
    toastAll(`🙈 Ván vừa rồi sạch sẽ. ${names} tố nhầm, mất ${fmt(S.ACCUSE_COST)}.`);
  }
}

// ---------- ĐUA CON GIÁP ----------
const R_BET = 15000, R_RES = 7000, R_MAX = 45000;
const ODDS = [2, 3, 4, 5, 6, 8];
const EVENTS = [
  { txt: 'Bị hỏi bao giờ cưới 😩', type: 'back', d: 1500 },
  { txt: 'Mẹ gọi về ăn cơm 🍚', type: 'stun', d: 2000 },
  { txt: 'Được lì xì! 🧧', type: 'boost', d: 1500 },
  { txt: 'Say rượu nếp 🍶', type: 'drunk', d: 2500 },
  { txt: 'Thấy crush 😍', type: 'boost', d: 2000 },
  { txt: 'Giẫm vỏ hạt dưa', type: 'stun', d: 1000 },
  { txt: 'Bị so sánh con nhà người ta', type: 'back', d: 1200 },
];
function raceNew() {
  const t = now();
  const forms = S.RACERS.map(() => Math.random());
  const order = forms.map((f, i) => i).sort((a, b) => forms[b] - forms[a]);
  const odds = []; order.forEach((ri, k) => { odds[ri] = ODDS[k]; });
  race = {
    phase: 'bet', until: t + R_BET, start: 0, round: race ? race.round + 1 : 1,
    racers: S.RACERS.map((r, i) => ({ pos: 0, base: 0.043 + forms[i] * 0.02, odds: odds[i], ev: '', evUntil: 0, st: '', stUntil: 0 })),
    bets: new Map(), winner: -1, paid: false,
  };
}
function raceBet(p, m) {
  if (phase !== 'playing' || !race || race.phase !== 'bet') return;
  if (!inZone(p, 'race')) return toast(p, 'Lại gần trường đua mới cược được!');
  const r = m.racer | 0, amt = m.amount | 0;
  if (r < 0 || r > 5 || !S.CHIPS.includes(amt)) return;
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền!');
  const b = race.bets.get(p.token) || [0, 0, 0, 0, 0, 0];
  b[r] += amt; race.bets.set(p.token, b);
}
function raceUndo(p) {
  if (!race || race.phase !== 'bet') return;
  const b = race.bets.get(p.token); if (!b) return;
  p.money += b.reduce((a, c) => a + c, 0); race.bets.delete(p.token);
}
function setState(r, st, d, ev, t) { r.st = st; r.stUntil = t + d; if (ev) { r.ev = ev; r.evUntil = t + Math.max(d, 1500); } }
function raceItem(p, m) {
  if (phase !== 'playing' || !race || race.phase !== 'run') return;
  if (!inZone(p, 'race')) return;
  const t = now();
  if (t - p.lastItem < 1200) return;
  const ri = m.racer | 0; if (ri < 0 || ri > 5) return;
  const cost = wearing(p, 'vest') ? S.ITEM_COST / 2 : S.ITEM_COST;
  const r = race.racers[ri];
  if (m.kind === 'phao') {
    if (!pay(p, cost)) return toast(p, 'Không đủ tiền mua pháo!');
    setState(r, 'stun', 1500, `💥 Pháo của ${p.name}`, t);
  } else if (m.kind === 'lixi') {
    if (!pay(p, cost)) return toast(p, 'Không đủ tiền lì xì!');
    setState(r, 'boost', 2000, `🧧 ${p.name} tiếp sức`, t);
  } else return;
  p.lastItem = t;
}
function raceTick(t, dt) {
  if (!race) return;
  if (race.phase === 'bet' && t >= race.until) {
    race.phase = 'run'; race.start = t;
    toastAll('🏁 Trường đua: XUẤT PHÁT!');
  } else if (race.phase === 'run') {
    let best = -1, bestPos = 1;
    race.racers.forEach((r, i) => {
      if (r.st && t >= r.stUntil) r.st = '';
      if (!r.st && t - race.start > 1500 && Math.random() < 0.0065) {
        const e = pick(EVENTS); setState(r, e.type, e.d, e.txt, t);
      }
      let mult = rnd(0.55, 1.45);
      if (r.st === 'stun') mult = 0;
      else if (r.st === 'back') mult = -0.6;
      else if (r.st === 'boost') mult *= 1.9;
      else if (r.st === 'drunk') mult = rnd(-0.3, 2.6);
      r.pos = clamp(r.pos + r.base * mult * dt, 0, 1.05);
      if (r.pos >= bestPos) { bestPos = r.pos; best = i; }
    });
    if (best < 0 && t - race.start > R_MAX) {
      best = race.racers.reduce((bi, r, i, a) => (r.pos > a[bi].pos ? i : bi), 0);
    }
    if (best >= 0) {
      race.winner = best; race.phase = 'result'; race.until = t + R_RES;
      racePayout();
    }
  } else if (race.phase === 'result' && t >= race.until) {
    raceNew();
  }
}
function racePayout() {
  const w = race.winner, odds = race.racers[w].odds;
  toastAll(`🏆 ${S.RACERS[w].name} về nhất! (x${odds})`, 'big');
  for (const [token, b] of race.bets) {
    const p = players.get(token); if (!p) continue;
    const total = b.reduce((a, c) => a + c, 0);
    let ret = 0;
    if (b[w]) {
      let profit = b[w] * (odds - 1);
      if (wearing(p, 'khan_dong')) profit *= 1.15;
      ret = Math.round(b[w] + profit);
    }
    p.money += ret;
    const net = ret - total;
    toast(p, `🏇 Đua: ${net >= 0 ? '+' : ''}${fmt(net)}`, net > 0 ? 'win' : 'lose');
    if (net >= 600000) toastAll(`🔥 ${p.name} trúng đậm ${fmt(net)} ở trường đua!`);
  }
  race.paid = true;
}

// ---------- SÒNG BÀI: XÌ DÁCH + CÀO 3 LÁ ----------
const CD_BET = 12000, XD_PLAY = 16000, CAO_PLAY = 9000, CD_RES = 9000;
const KINDS = ['xidach', 'cao'];
const tables = { xidach: null, cao: null };
const rankOf = (c) => (c % 13) + 1; // 1=A … 13=K
function newDeck() {
  const d = [...Array(52).keys()];
  for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
function xdTotal(hand) { // luật Việt: A = 11/10/1 khi 2 lá, 10/1 khi từ 3 lá
  let base = 0, aces = 0;
  for (const c of hand) { const r = rankOf(c); if (r === 1) aces++; else base += Math.min(10, r); }
  const opts = hand.length <= 2 ? [11, 10, 1] : [10, 1];
  let best = null, min = Infinity;
  (function rec(i, sum) {
    if (i === aces) { if (sum <= 21 && (best === null || sum > best)) best = sum; if (sum < min) min = sum; return; }
    for (const o of opts) rec(i + 1, sum + o);
  })(0, base);
  return best !== null ? best : min;
}
function xdEval(hand) {
  const t = xdTotal(hand);
  if (hand.length === 2) {
    const r = hand.map(rankOf);
    if (r[0] === 1 && r[1] === 1) return { rank: 5, t: 21, label: 'Xì bàn' };
    if (r.includes(1) && (r[0] >= 10 || r[1] >= 10)) return { rank: 4, t: 21, label: 'Xì dách' };
  }
  if (t > 21) return { rank: 0, t, label: `Quắc (${t})` };
  if (hand.length === 5) return { rank: 3, t, label: `Ngũ linh (${t})` };
  if (t < 16) return { rank: 1, t, label: `Non (${t})` };
  return { rank: 2, t, label: `${t} điểm` };
}
function xdCompare(p, d) { // >0 thắng xN, <0 thua xN, 0 hoà
  if (p.rank === 0 && d.rank === 0) return 0;
  if (p.rank === 0 || p.rank === 1) return d.rank >= 3 ? -2 : -1;
  if (d.rank === 0) return p.rank >= 3 ? 2 : 1;
  if (p.rank !== d.rank) return p.rank > d.rank ? (p.rank >= 3 ? 2 : 1) : (d.rank >= 3 ? -2 : -1);
  if (p.rank === 2) return p.t === d.t ? 0 : p.t > d.t ? 1 : -1;
  if (p.rank === 3) return p.t === d.t ? 0 : p.t < d.t ? 2 : -2; // ngũ linh: ít điểm hơn thắng
  return 0;
}
function caoEval(hand) {
  const rs = hand.map(rankOf);
  if (rs.every((r) => r >= 11)) return { rank: 2, t: 10, label: 'Ba tiên' };
  const t = rs.reduce((s, r) => s + (r >= 10 ? 0 : r), 0) % 10;
  return { rank: 1, t, label: t === 0 ? 'Bù (0 nút)' : `${t} nút` };
}
function caoCompare(p, d) {
  if (p.rank !== d.rank) return p.rank > d.rank ? 3 : -1;
  if (p.rank === 2) return 0;
  return p.t === d.t ? 0 : p.t > d.t ? 1 : -1;
}
function tblNew(kind) {
  const old = tables[kind];
  tables[kind] = {
    kind, phase: 'bet', until: now() + CD_BET, round: old ? old.round + 1 : 1,
    deck: [], dealer: [], dealerEv: null, seats: new Map(), cheater: null, rigged: false, accusers: new Set(), paid: false,
  };
}
function drawCard(tb) { if (!tb.deck.length) tb.deck = newDeck(); return tb.deck.pop(); }
function cdTable(p, m, needSeat) {
  const tb = tables[m.kind];
  if (phase !== 'playing' || !tb || !inZone(p, m.kind)) return null;
  if (needSeat && !tb.seats.get(p.token)) return null;
  return tb;
}
function cdBet(p, m) {
  const tb = cdTable(p, m); if (!tb || tb.phase !== 'bet') return;
  const amt = m.amount | 0; if (!S.CHIPS.includes(amt)) return;
  let s = tb.seats.get(p.token);
  if ((s ? s.bet : 0) + amt > S.CARD_MAX_BET) return toast(p, `Tối đa ${fmt(S.CARD_MAX_BET)} mỗi ván`);
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền!');
  if (!s) { s = { bet: 0, hand: [], done: false, sleeve: null, swapped: false, peeks: [], ev: null, out: null }; tb.seats.set(p.token, s); }
  s.bet += amt;
}
function cdUndo(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.phase !== 'bet') return;
  p.money += tb.seats.get(p.token).bet; tb.seats.delete(p.token);
}
function cdDeal(tb, t) {
  if (!tb.seats.size) { tb.until = t + CD_BET; tb.round++; return; } // chưa ai cược thì chờ tiếp
  tb.deck = newDeck();
  const n = tb.kind === 'xidach' ? 2 : 3;
  for (const s of tb.seats.values()) for (let i = 0; i < n; i++) s.hand.push(drawCard(tb));
  for (let i = 0; i < n; i++) tb.dealer.push(drawCard(tb));
  if (tb.kind === 'xidach') for (const s of tb.seats.values()) if (xdEval(s.hand).rank >= 4) s.done = true;
  const seated = [...tb.seats.keys()].map((k) => players.get(k)).filter((p) => p && p.ws);
  const around = online().filter((p) => inZone(p, tb.kind));
  if (seated.length && around.length >= 2 && Math.random() < 0.6) {
    const c = pick(seated);
    tb.seats.get(c.token).sleeve = drawCard(tb);
    tb.cheater = c.token;
    toast(c, '🎴 Bạn có 1 lá giấu trong tay áo! Muốn bịp thì bấm đổi vào bài, không thì thôi.', 'secret');
  }
  tb.phase = 'play'; tb.until = t + (tb.kind === 'xidach' ? XD_PLAY : CAO_PLAY);
}
function cdHit(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.kind !== 'xidach' || tb.phase !== 'play') return;
  const s = tb.seats.get(p.token); if (s.done) return;
  s.hand.push(drawCard(tb));
  const ev = xdEval(s.hand);
  if (ev.rank === 0 || s.hand.length >= 5) s.done = true;
  if (ev.rank === 0) toast(p, `💥 Quắc rồi! (${ev.t} điểm)`, 'lose');
}
function cdStand(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.kind !== 'xidach' || tb.phase !== 'play') return;
  const s = tb.seats.get(p.token);
  if (xdTotal(s.hand) < 16) return toast(p, 'Chưa đủ 16 điểm (non), phải rút thêm!');
  s.done = true;
}
function cdSwap(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.phase !== 'play') return;
  const s = tb.seats.get(p.token), i = m.idx | 0;
  if (s.sleeve === null || s.swapped || i < 0 || i >= s.hand.length) return;
  s.hand[i] = s.sleeve; s.sleeve = null; s.swapped = true; tb.rigged = true;
  if (tb.kind === 'xidach') { const ev = xdEval(s.hand); if (ev.rank === 0 || ev.rank >= 4) s.done = true; }
  toast(p, '🤫 Tráo bài xong. Giữ bình tĩnh...', 'secret');
}
function cdPeek(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.phase !== 'play') return;
  const s = tb.seats.get(p.token);
  const next = m.target === 'next';
  if (next && tb.kind !== 'xidach') return;
  const i = m.idx | 0;
  if (!next && (i < 0 || i >= tb.dealer.length || s.peeks.some((x) => x.idx === i))) return;
  if (!pay(p, S.PEEK_COST)) return toast(p, `Không đủ ${fmt(S.PEEK_COST)} để nhìn trộm`);
  if (Math.random() < 0.3) {
    const fine = Math.min(p.money, s.bet * 2);
    p.money -= fine;
    toastAll(`🚨 ${S.DEALERS[tb.kind]} bắt quả tang ${p.name} nhìn trộm bài! Phạt ${fmt(fine)}`, 'big');
    return;
  }
  if (next) {
    if (!tb.deck.length) tb.deck = newDeck();
    s.peeks = s.peeks.filter((x) => !x.next);
    s.peeks.push({ next: true, card: tb.deck[tb.deck.length - 1] });
  } else s.peeks.push({ idx: i, card: tb.dealer[i] });
  toast(p, '👀 Nhìn trộm trót lọt!', 'secret');
}
function cdShowdown(tb, t) {
  const xd = tb.kind === 'xidach';
  if (xd) {
    for (const s of tb.seats.values()) while (xdTotal(s.hand) < 16 && s.hand.length < 5) s.hand.push(drawCard(tb));
    const d = tb.dealer;
    if (xdEval(d).rank < 4) {
      while (d.length < 5) {
        const tt = xdTotal(d);
        if (tt > 21) break;
        if (tt < 16 || (tt === 16 && Math.random() < 0.5) || (tt === 17 && Math.random() < 0.2)) d.push(drawCard(tb)); else break;
      }
    }
  }
  const dEv = xd ? xdEval(tb.dealer) : caoEval(tb.dealer);
  tb.dealerEv = dEv;
  for (const [tk, s] of tb.seats) {
    const p = players.get(tk); if (!p) continue;
    s.ev = xd ? xdEval(s.hand) : caoEval(s.hand);
    const k = xd ? xdCompare(s.ev, dEv) : caoCompare(s.ev, dEv);
    let delta;
    if (k > 0) { delta = s.bet * k; p.money += s.bet + delta; }
    else if (k === 0) { delta = 0; p.money += s.bet; }
    else {
      delta = -s.bet;
      if (k < -1) { const extra = Math.min(p.money, s.bet * (-k - 1)); p.money -= extra; delta -= extra; }
    }
    s.out = delta;
    const name = xd ? 'Xì dách' : 'Cào';
    toast(p, `🃏 ${name}: ${s.ev.label} vs nhà cái ${dEv.label} → ${delta > 0 ? '+' : ''}${fmt(delta)}`, delta > 0 ? 'win' : delta < 0 ? 'lose' : '');
    if (delta >= 600000) toastAll(`🔥 ${p.name} ăn ${fmt(delta)} của ${S.DEALERS[tb.kind]}!`);
  }
  tb.paid = true; tb.phase = 'result'; tb.until = t + CD_RES;
  if (tb.rigged) for (const p of online()) {
    if (p.token !== tb.cheater && wearing(p, 'kinh_ram') && inZone(p, tb.kind) && Math.random() < 0.7)
      toast(p, '🕶️ Kính râm đánh hơi được: bàn này có người TRÁO BÀI! Tố ngay!', 'secret');
  }
}
function cdAccuse(p, m) {
  const tb = cdTable(p, m); if (!tb || tb.phase !== 'result' || tb.accusers.has(p.token) || p.token === tb.cheater && tb.rigged) return;
  if (!pay(p, S.ACCUSE_COST)) return toast(p, `Không đủ ${fmt(S.ACCUSE_COST)} để tố!`);
  tb.accusers.add(p.token);
  toastAll(`🚨 ${p.name} hô ở bàn ${S.ZONES[tb.kind].label}: "CÓ BỊP!"`);
}
function resolveAccuse(rigged, cheaterTk, accusers, caughtMsg) {
  const cheater = players.get(cheaterTk);
  if (rigged && cheater) {
    if (accusers.size) {
      let lost = 0;
      for (const tk of accusers) {
        const a = players.get(tk); if (!a) continue;
        const amt = Math.min(S.ACCUSE_REWARD, cheater.money);
        cheater.money -= amt; lost += amt; a.money += S.ACCUSE_COST + amt;
      }
      toastAll(`👮 BẮT QUẢ TANG! ${cheater.name} ${caughtMsg}, đền ${fmt(lost)}!`, 'big');
    } else toast(cheater, '😎 Bịp trót lọt, không ai phát hiện!', 'secret');
  } else if (accusers.size) {
    const names = [...accusers].map((tk) => players.get(tk)?.name).filter(Boolean).join(', ');
    toastAll(`🙈 Ván vừa rồi sạch sẽ. ${names} tố nhầm, mất ${fmt(S.ACCUSE_COST)}.`);
  }
}
function cdTick(tb, t) {
  if (!tb) return;
  if (tb.phase === 'bet' && t >= tb.until) cdDeal(tb, t);
  else if (tb.phase === 'play') {
    const allDone = tb.kind === 'xidach' && [...tb.seats.values()].every((s) => s.done);
    if (t >= tb.until || allDone) cdShowdown(tb, t);
  } else if (tb.phase === 'result' && t >= tb.until) {
    resolveAccuse(tb.rigged, tb.cheater, tb.accusers, 'giấu lá trong tay áo');
    tblNew(tb.kind);
  }
}
function tblPub(tb, t) {
  if (!tb) return null;
  const res = tb.phase === 'result';
  return {
    phase: tb.phase, left: Math.max(0, tb.until - t), round: tb.round,
    dealer: res ? { cards: tb.dealer, label: tb.dealerEv.label } : { n: tb.dealer.length },
    seats: [...tb.seats].map(([tk, s]) => {
      const p = players.get(tk);
      return { name: p ? p.name : '?', bet: s.bet, n: s.hand.length, done: s.done, cards: res ? s.hand : null, label: res && s.ev ? s.ev.label : null, out: res ? s.out : null };
    }),
    accusers: tb.accusers.size,
  };
}
function tblMe(tb, p) {
  if (!tb) return null;
  const s = tb.seats.get(p.token);
  const base = { accused: tb.accusers.has(p.token) };
  if (!s) return base;
  const ev = tb.kind === 'xidach' ? xdEval(s.hand) : caoEval(s.hand);
  return Object.assign(base, { bet: s.bet, hand: s.hand, label: s.hand.length ? ev.label : '', total: tb.kind === 'xidach' ? xdTotal(s.hand) : ev.t, done: s.done, sleeve: s.sleeve, swapped: s.swapped, peeks: s.peeks });
}

// ---------- shop, ông địa ----------
function buy(p, id) {
  const it = S.ITEMS[id];
  if (!it || phase !== 'playing') return;
  if (!inZone(p, 'shop')) return toast(p, 'Vào shop mới mua được!');
  if (p.owned.includes(id)) return;
  if (!pay(p, it.price)) return toast(p, '💸 Không đủ tiền mua ' + it.name);
  p.owned.push(id);
  p.equip[it.slot] = id;
  toastAll(`🛍️ ${p.name} vừa sắm ${it.name}`);
}
function sell(p, id) {
  const it = S.ITEMS[id];
  if (!it || !p.owned.includes(id) || !inZone(p, 'shop')) return;
  p.owned = p.owned.filter((x) => x !== id);
  if (p.equip[it.slot] === id) p.equip[it.slot] = null;
  p.money += Math.floor(it.price / 2);
  toast(p, `Đã bán ${it.name}, nhận ${fmt(Math.floor(it.price / 2))}`);
}
function equip(p, id, slot) {
  if (id && S.ITEMS[id] && p.owned.includes(id)) p.equip[S.ITEMS[id].slot] = id;
  else if (!id && ['hat', 'shirt', 'acc'].includes(slot)) p.equip[slot] = null;
}
function beg(p) {
  if (phase !== 'playing' || !inZone(p, 'ongdia')) return;
  const t = now();
  if (p.money >= S.BEG_LIMIT) return toast(p, `👴 Ông Địa: "Còn ${fmt(p.money)} mà xin gì nữa con!" (chỉ phát khi dưới ${fmt(S.BEG_LIMIT)})`);
  if (t - p.lastBeg < S.BEG_COOLDOWN) return toast(p, `👴 Ông Địa: "Từ từ, ${Math.ceil((S.BEG_COOLDOWN - (t - p.lastBeg)) / 1000)} giây nữa quay lại."`);
  const amt = S.BEG_AMOUNT * (wearing(p, 'ao_dai_do') ? 2 : 1);
  p.money += amt; p.lastBeg = t;
  toastAll(`🧧 Ông Địa lì xì ${p.name} ${fmt(amt)}. Năm mới phát tài!`);
}

// ---------- vòng đời: chợ mở liên tục ----------
function openMarket() {
  phase = 'playing';
  bc = null; race = null; bcNew(); raceNew();
  tables.xidach = tables.cao = null; tblNew('xidach'); tblNew('cao');
}
// Tiền đang treo ở các ván chưa trả (dùng khi lưu file: tắt server giữa ván thì coi như hoàn cược)
function pendingFor(token) {
  let sum = 0;
  for (const g of [bc, race]) if (g && !g.paid) { const b = g.bets.get(token); if (b) sum += b.reduce((x, y) => x + y, 0); }
  for (const k of KINDS) { const tb = tables[k]; if (tb && !tb.paid) { const s = tb.seats.get(token); if (s) sum += s.bet; } }
  return sum;
}
// ---------- tài khoản: đăng ký / đăng nhập / phiên ----------
const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const SESSION_DAYS = 30, AUTH_LIMIT = 10; // tối đa 10 lần thử mỗi phút mỗi IP
let store = null;
function useStore(st) { store = st; }
const sha256 = (t) => crypto.createHash('sha256').update(t).digest('hex');
const scryptAsync = (pw, salt) => new Promise((ok, no) => crypto.scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(k))));
async function hashPassword(pw) { const salt = crypto.randomBytes(16).toString('hex'); return { salt, passHash: (await scryptAsync(pw, salt)).toString('hex') }; }
async function verifyPassword(pw, salt, hash) {
  const k = await scryptAsync(String(pw), salt), h = Buffer.from(hash, 'hex');
  return h.length === k.length && crypto.timingSafeEqual(h, k);
}
const authHits = new Map(); // ip -> các mốc thời gian thử
function rateLimited(ip, t = now()) {
  const arr = (authHits.get(ip) || []).filter((x) => t - x < 60000); arr.push(t); authHits.set(ip, arr);
  return arr.length > AUTH_LIMIT;
}
function playerFromDoc(d) {
  const p = newPlayer(d._id);
  p.username = d.username; p.name = cleanText(d.displayName, 16) || d.username; p.look = cleanLook(d.look);
  p.money = isNum(d.money) ? Math.max(0, Math.round(d.money)) : S.START_MONEY;
  p.owned = Array.isArray(d.owned) ? d.owned.filter((id) => S.ITEMS[id]) : [];
  for (const slot of ['hat', 'shirt', 'acc']) { const id = d.equip && d.equip[slot]; p.equip[slot] = id && p.owned.includes(id) && S.ITEMS[id].slot === slot ? id : null; }
  p.lastSeen = d.lastSeen || 0;
  return p;
}
const publicUser = (p) => ({ id: p.id, username: p.username, displayName: p.name, look: p.look });
async function newSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await store.createSession({ hash: sha256(token), userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 864e5) });
  return token;
}
const normName = (u) => (typeof u === 'string' ? u.trim().toLowerCase() : '');
async function signup(username, password, ip = 'local') {
  if (rateLimited(ip)) return { ok: false, error: 'Thử quá nhiều lần, đợi 1 phút rồi thử lại.' };
  username = normName(username);
  if (!USERNAME_RE.test(username)) return { ok: false, error: 'Tên đăng nhập 3–20 ký tự, chỉ gồm chữ thường không dấu, số và dấu _' };
  if (typeof password !== 'string' || password.length < 6 || password.length > 100) return { ok: false, error: 'Mật khẩu tối thiểu 6 ký tự' };
  const id = crypto.randomBytes(6).toString('hex');
  const doc = {
    _id: id, username, ...(await hashPassword(password)), displayName: username,
    look: { skin: 0, hair: 0, shirt: 0, pants: 0 }, money: S.START_MONEY, owned: [], equip: { hat: null, shirt: null, acc: null },
    createdAt: new Date(), lastSeen: Date.now(),
  };
  try { await store.createUser(doc); } catch (e) { if (e && e.code === 'dup') return { ok: false, error: 'Tên đăng nhập đã có người dùng' }; throw e; }
  const p = playerFromDoc(doc); players.set(id, p); markSaved(p);
  return { ok: true, session: await newSession(id), user: publicUser(p) };
}
const DUMMY_SALT = crypto.randomBytes(16).toString('hex');
async function login(username, password, ip = 'local') {
  if (rateLimited(ip)) return { ok: false, error: 'Thử quá nhiều lần, đợi 1 phút rồi thử lại.' };
  username = normName(username);
  const u = USERNAME_RE.test(username) ? await store.findUserByName(username) : null;
  const good = u ? await verifyPassword(password || '', u.salt, u.passHash) : (await scryptAsync('x', DUMMY_SALT), false); // tốn thời gian như nhau
  if (!good) return { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu' };
  let p = players.get(u._id);
  if (!p) { p = playerFromDoc(u); players.set(u._id, p); markSaved(p); }
  return { ok: true, session: await newSession(u._id), user: publicUser(p) };
}
async function logout(token) { if (typeof token === 'string' && token.length === 64) await store.deleteSession(sha256(token)); return { ok: true }; }
async function userFromSession(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  const sess = await store.findSession(sha256(token));
  return sess ? players.get(sess.userId) || null : null;
}
function readJson(req) {
  return new Promise((done) => {
    let b = '';
    req.on('data', (c) => { b += c; if (b.length > 4096) { req.destroy(); done(null); } });
    req.on('end', () => { try { done(JSON.parse(b || '{}')); } catch { done(null); } });
    req.on('error', () => done(null));
  });
}
async function handleApi(req, res, p) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?';
  const body = await readJson(req);
  let out;
  try {
    if (!store) out = { ok: false, error: 'Máy chủ chưa sẵn sàng' };
    else if (!body || typeof body !== 'object') out = { ok: false, error: 'Dữ liệu không hợp lệ' };
    else if (p === '/api/signup') out = await signup(body.username, body.password, ip);
    else if (p === '/api/login') out = await login(body.username, body.password, ip);
    else if (p === '/api/logout') out = await logout(body.session);
    else { res.writeHead(404); return res.end(); }
  } catch (e) { console.error('[!] Lỗi API:', e.message); out = { ok: false, error: 'Lỗi máy chủ, thử lại sau' }; }
  res.writeHead(out.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(out));
}

// ---------- ghi MongoDB ngay mỗi lần đổi ----------
// Tiền ghi vào DB luôn cộng cả tiền đang cược ở ván chưa trả → server sập giữa ván thì coi như hoàn cược.
function snapshot(p) {
  return { displayName: p.name, look: p.look, money: p.money + pendingFor(p.token), owned: p.owned, equip: p.equip, lastSeen: p.lastSeen || 0 };
}
function markSaved(p) { p._saved = JSON.stringify(snapshot(p)); }
const writeQ = new Map(); // id -> { busy, next }: mỗi người một hàng đợi, luôn ghi bản mới nhất, đúng thứ tự
function syncDirty() {
  if (!store) return;
  for (const p of players.values()) {
    if (!p.username) continue;
    const snap = snapshot(p), j = JSON.stringify(snap);
    if (j === p._saved) continue;
    p._saved = j;
    const q = writeQ.get(p.id) || { busy: false, next: null }; writeQ.set(p.id, q);
    q.next = snap;
    if (!q.busy) drainWrites(p.id, q);
  }
}
async function drainWrites(id, q) {
  q.busy = true;
  while (q.next) {
    const snap = q.next; q.next = null;
    try { await store.savePlayer(id, snap); } catch (e) {
      console.error('[!] Lỗi ghi MongoDB, thử lại sau 2 giây:', e.message);
      if (!q.next) q.next = snap;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  q.busy = false;
}
async function flushWrites(timeoutMs = 5000) {
  syncDirty();
  const until = now() + timeoutMs;
  while ([...writeQ.values()].some((q) => q.busy || q.next)) {
    if (now() > until) return false;
    await new Promise((r) => setTimeout(r, 20));
  }
  return true;
}
function topList(n = 10) {
  return [...players.values()].map((p) => ({ id: p.id, name: p.name, nw: netWorth(p), on: !!p.ws }))
    .sort((a, b) => b.nw - a.nw).slice(0, n);
}

// ---------- WebSocket ----------
const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 });
wss.on('connection', (ws) => {
  let me = null, joining = false;
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'join') {
      if (joining) return; joining = true;
      userFromSession(m.session).then((p) => {
        joining = false;
        if (ws.readyState !== 1) return;
        if (!p) { ws.send(JSON.stringify({ t: 'auth_fail' })); return; }
        if (p.ws && p.ws !== ws) { // máy mới đá máy cũ
          try { p.ws.send(JSON.stringify({ t: 'kicked' })); p.ws.close(4001, 'kicked'); } catch { }
        }
        me = p; me.ws = ws; me.lastSeen = now();
        const nm = cleanText(m.name, 16); if (nm) me.name = nm;
        if (m.look) me.look = cleanLook(m.look);
        send(me, { t: 'welcome', id: me.id, username: me.username, x: me.x, y: me.y });
        toastAll(`👋 ${me.name} đã tới chợ Tết`);
        syncDirty();
      }).catch((e) => { joining = false; console.error('[!] Lỗi vào chợ:', e.message); try { ws.send(JSON.stringify({ t: 'error', text: 'Lỗi máy chủ, thử lại sau' })); } catch { } });
      return;
    }
    if (!me) return;
    switch (m.t) {
      case 'pos':
        if (isNum(m.x) && isNum(m.y)) {
          me.x = clamp(m.x, 0, S.MAP_W * S.TILE); me.y = clamp(m.y, 0, S.MAP_H * S.TILE);
          if (['up', 'down', 'left', 'right'].includes(m.dir)) me.dir = m.dir;
          me.moving = !!m.moving;
        }
        break;
      case 'chat': { const s = cleanText(m.text, 80); if (s) { me.chat = s; me.chatUntil = now() + 5000; } break; }
      case 'bc_bet': bcBet(me, m); break;
      case 'bc_undo': bcUndo(me); break;
      case 'bc_cheat':
        if (bc && bc.phase === 'bet' && bc.cheater === me.token) bc.cheatFace = m.face === null ? null : clamp(m.face | 0, 0, 5);
        break;
      case 'bc_accuse': bcAccuse(me); break;
      case 'race_bet': raceBet(me, m); break;
      case 'race_undo': raceUndo(me); break;
      case 'race_item': raceItem(me, m); break;
      case 'buy': buy(me, m.id); break;
      case 'sell': sell(me, m.id); break;
      case 'equip': equip(me, m.id, m.slot); break;
      case 'beg': beg(me); break;
      case 'cd_bet': if (KINDS.includes(m.kind)) cdBet(me, m); break;
      case 'cd_undo': if (KINDS.includes(m.kind)) cdUndo(me, m); break;
      case 'cd_hit': if (KINDS.includes(m.kind)) cdHit(me, m); break;
      case 'cd_stand': if (KINDS.includes(m.kind)) cdStand(me, m); break;
      case 'cd_swap': if (KINDS.includes(m.kind)) cdSwap(me, m); break;
      case 'cd_peek': if (KINDS.includes(m.kind)) cdPeek(me, m); break;
      case 'cd_accuse': if (KINDS.includes(m.kind)) cdAccuse(me, m); break;
    }
    syncDirty();
  });
  ws.on('close', () => {
    if (me && me.ws === ws) {
      me.ws = null; me.lastSeen = Date.now();
      toastAll(`🚪 ${me.name} đã rời chợ`);
      syncDirty();
    }
  });
});

// ---------- vòng lặp ----------
let lastTick = now(), lastPig = now();
const timers = [];
function startLoops() {
timers.push(setInterval(() => {
  const t = now(), dt = Math.min(0.2, (t - lastTick) / 1000); lastTick = t;
  if (phase !== 'playing') return;
  bcTick(t); raceTick(t, dt); cdTick(tables.xidach, t); cdTick(tables.cao, t);
  if (t - lastPig >= 10000) {
    lastPig = t;
    for (const p of players.values()) if (p.ws && wearing(p, 'heo_dat')) p.money += S.PIG_INCOME;
  }
  syncDirty();
}, 50));

function betSummary(bets) {
  const tot = [0, 0, 0, 0, 0, 0].map(() => ({ sum: 0, who: [] }));
  for (const [tk, b] of bets) {
    const p = players.get(tk);
    b.forEach((a, i) => { if (a) { tot[i].sum += a; tot[i].who.push((p ? p.name : '?') + ' ' + short(a)); } });
  }
  return tot;
}
timers.push(setInterval(() => {
  const t = now();
  const pub = {
    phase, top: topList(10),
    players: online().map((p) => ({
      id: p.id, name: p.name, x: Math.round(p.x), y: Math.round(p.y), dir: p.dir, moving: p.moving,
      look: p.look, equip: p.equip, money: p.money, nw: netWorth(p), chat: p.chatUntil > t ? p.chat : '',
    })),
    bc: bc && {
      phase: bc.phase, left: Math.max(0, bc.until - t), round: bc.round,
      dice: bc.phase === 'result' ? bc.dice : null, totals: betSummary(bc.bets), accusers: bc.accusers.size,
    },
    race: race && {
      phase: race.phase, left: race.phase === 'run' ? 0 : Math.max(0, race.until - t), round: race.round, winner: race.winner,
      racers: race.racers.map((r) => ({ pos: +r.pos.toFixed(4), odds: r.odds, ev: r.evUntil > t ? r.ev : '', st: r.st })),
      totals: betSummary(race.bets),
    },
    cards: { xidach: tblPub(tables.xidach, t), cao: tblPub(tables.cao, t) },
  };
  const pubStr = JSON.stringify(pub);
  for (const p of online()) {
    const me = {
      money: p.money, owned: p.owned, equip: p.equip,
      bcBets: bc ? bc.bets.get(p.token) || null : null,
      raceBets: race ? race.bets.get(p.token) || null : null,
      cheater: !!(bc && bc.cheater === p.token && bc.phase === 'bet'),
      cheatFace: bc && bc.cheater === p.token ? bc.cheatFace : null,
      accused: !!(bc && bc.accusers.has(p.token)),
      cards: { xidach: tblMe(tables.xidach, p), cao: tblMe(tables.cao, p) },
    };
    send(p, '{"t":"state","s":' + pubStr + ',"me":' + JSON.stringify(me) + '}');
  }
}, 66));
}
function stopLoops() { while (timers.length) clearInterval(timers.pop()); }

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`\n[!] Cổng ${PORT} đang bị chiếm. Tắt cửa sổ server cũ rồi chạy lại.\n`);
  else console.error(e);
  process.exit(1);
});
async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('\n  [!] Thiếu MONGODB_URI.');
    console.error('      Chạy ở máy: tạo file .env từ .env.example rồi điền chuỗi kết nối MongoDB.');
    console.error('      Chạy trên Render: vào dịch vụ → Environment → thêm MONGODB_URI.\n');
    process.exit(1);
  }
  const st = new MongoStore(uri, process.env.MONGODB_DB || 'chotet');
  try { await st.init(); } catch (e) {
    console.error('\n  [!] Không kết nối được MongoDB:', e.message);
    if (/querySrv/.test(e.message)) {
      console.error('      Chuỗi dạng mongodb+srv:// chỉ dùng với tên miền cluster (vd: xxx.mongodb.net).');
      console.error('      Nếu MongoDB chạy trên server riêng (địa chỉ IP), đổi thành: mongodb://<user>:<pass>@<IP>:27017/?authSource=admin\n');
    } else if (/auth/i.test(e.message)) {
      console.error('      Sai user/mật khẩu, hoặc thiếu ?authSource=admin khi user được tạo trong database admin.\n');
    } else {
      console.error('      Kiểm tra MONGODB_URI, máy chủ Mongo có mở cổng (mặc định 27017) không,');
      console.error('      và nếu dùng Atlas thì Network Access đã cho phép IP 0.0.0.0/0 chưa.\n');
    }
    process.exit(1);
  }
  useStore(st);
  const docs = await st.loadPlayers();
  for (const d of docs) { const p = playerFromDoc(d); players.set(p.id, p); markSaved(p); }
  openMarket();
  startLoops();
  let closing = false;
  const shutdown = async () => {
    if (closing) return; closing = true;
    for (const p of online()) p.lastSeen = Date.now();
    const done = await flushWrites(5000);
    console.log(done ? '\n  💾 Đã ghi hết dữ liệu vào MongoDB. Hẹn gặp lại!' : '\n  [!] Hết 5 giây mà chưa ghi xong MongoDB, thoát luôn.');
    try { await st.close(); } catch { }
    process.exit(0);
  };
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(sig, shutdown);
  server.listen(PORT, '0.0.0.0', () => {
    console.log('\n  🧧  CHỢ TẾT BỊP BỢM đã mở cửa!\n');
    console.log(`  💾 MongoDB: database "${process.env.MONGODB_DB || 'chotet'}", ${docs.length} tài khoản\n`);
    if (process.env.RENDER) { console.log(`  Đang chạy trên Render: ${process.env.RENDER_EXTERNAL_URL || '(xem link trên dashboard)'}\n`); return; }
    console.log(`  Máy này:     http://localhost:${PORT}`);
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) for (const n of nets[name] || []) {
      if (n.family === 'IPv4' && !n.internal) console.log(`  Ae vào:      http://${n.address}:${PORT}   (${name})`);
    }
    console.log('\n  Tắt server: đóng cửa sổ này hoặc Ctrl+C\n');
  });
}
if (IS_MAIN) main();

// ---------- xuất cho test.js ----------
module.exports = {
  S, players, newPlayer, tables, KINDS, netWorth, wearing,
  xdTotal, xdEval, xdCompare, caoEval, caoCompare,
  bcNew, bcBet, bcUndo, bcTick, bcPayout, bcAccuse, bcResolveAccuse,
  raceNew, raceBet, raceItem, raceTick, racePayout,
  tblNew, cdBet, cdUndo, cdDeal, cdHit, cdStand, cdSwap, cdPeek, cdShowdown, cdAccuse, cdTick, resolveAccuse,
  buy, sell, equip, beg, openMarket, pendingFor, topList, short, fmt,
  useStore, signup, login, logout, userFromSession, playerFromDoc, snapshot, syncDirty, flushWrites, verifyPassword, server, startLoops, stopLoops,
  get phase() { return phase; }, set phase(v) { phase = v; },
  get bc() { return bc; }, get race() { return race; },
};
