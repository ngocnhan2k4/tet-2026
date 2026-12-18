'use strict';
// Bộ test logic Chợ Tết Bịp Bợm. Chạy: node test.js
// Mỗi test ứng với 1 dòng trong mục "Checklist logic" của DESIGN.md.
const crypto = require('crypto');
const G = require('./server.js');
const S = G.S;
const K = 1000; // tiền Việt: mọi con số trong test tính bằng nghìn đồng

// ---------- công cụ ----------
let pass = 0, fail = 0;
const results = [];
function test(id, name, fn) {
  reset();
  const realRandom = Math.random;
  try { fn(); pass++; results.push(`  \x1b[32m✔\x1b[0m ${id} ${name}`); }
  catch (e) { fail++; results.push(`  \x1b[31m✘ ${id} ${name}\n      → ${e.message}\x1b[0m`); }
  finally { Math.random = realRandom; }
}
function eq(actual, expected, what = '') {
  if (actual !== expected) throw new Error(`${what} mong đợi ${JSON.stringify(expected)}, nhận ${JSON.stringify(actual)}`);
}
function ok(cond, what) { if (!cond) throw new Error(what); }
function reset() { G.players.clear(); G.phase = 'playing'; G.tables.xidach = null; G.tables.cao = null; }
function mkP(name, zone) {
  const p = G.newPlayer(crypto.randomBytes(12).toString('hex'));
  p.name = name; p.msgs = [];
  p.ws = { readyState: 1, send: (s) => p.msgs.push(JSON.parse(s)), close() { } };
  G.players.set(p.token, p);
  if (zone) at(p, zone);
  return p;
}
function at(p, z) { const r = S.ZONES[z]; p.x = r.x + r.w / 2; p.y = r.y + r.h / 2; }
function fixRandom(...vals) { let i = 0; Math.random = () => vals[i++ % vals.length]; }
// lá bài: r = 1 (A) … 13 (K), s = chất 0..3
const C = (r, s = 0) => s * 13 + r - 1;
const xd = (...rs) => G.xdEval(rs.map((r, i) => C(r, i % 4)));
const cao = (...rs) => G.caoEval(rs.map((r, i) => C(r, i % 4)));
function seatTable(kind, list) { // list: [[player, bet, hand ranks]]
  G.tblNew(kind);
  const tb = G.tables[kind];
  for (const [p, bet, hand] of list) {
    G.cdBet(p, { kind, amount: bet });
    tb.seats.get(p.token).hand = hand.map((r, i) => C(r, i % 4));
  }
  tb.phase = 'play';
  return tb;
}

// ---------- A. Luật xì dách ----------
test('A1', 'A-A là xì bàn', () => eq(xd(1, 1).label, 'Xì bàn'));
test('A2', 'A + K là xì dách, A + 10 cũng là xì dách', () => { eq(xd(1, 13).label, 'Xì dách'); eq(xd(10, 1).label, 'Xì dách'); });
test('A3', 'A + 5 = 16 (A tính 11 khi 2 lá)', () => eq(xd(1, 5).t, 16));
test('A4', 'A + 5 + 5 = 20 (A tính 10 khi từ 3 lá)', () => eq(xd(1, 5, 5).t, 20));
test('A5', 'Quá 21 là quắc', () => eq(xd(10, 9, 5).rank, 0));
test('A6', '5 lá không quá 21 là ngũ linh', () => eq(xd(2, 3, 2, 4, 5).label, 'Ngũ linh (16)'));
test('A7', 'Dưới 16 là non', () => eq(xd(10, 5).rank, 1));
test('A8', 'Xì bàn thắng xì dách', () => ok(G.xdCompare(xd(1, 1), xd(1, 13)) > 0, 'xì bàn phải thắng'));
test('A9', 'Thắng bằng xì dách ăn x2', () => eq(G.xdCompare(xd(1, 13), xd(10, 9)), 2));
test('A10', 'Thua nhà cái có xì dách thì thua x2', () => eq(G.xdCompare(xd(10, 8), xd(1, 12)), -2));
test('A11', 'Hai bên cùng quắc thì hoà', () => eq(G.xdCompare(xd(10, 9, 5), xd(10, 8, 7)), 0));
test('A12', 'Cùng ngũ linh thì ít điểm hơn thắng', () => eq(G.xdCompare(xd(2, 3, 2, 4, 5), xd(2, 3, 4, 4, 5)), 2));
test('A13', '19 thắng 18 ăn x1, bằng điểm thì hoà', () => { eq(G.xdCompare(xd(10, 9), xd(10, 8)), 1); eq(G.xdCompare(xd(10, 8), xd(9, 9)), 0); });
test('A14', 'Người chơi quắc, nhà cái không quắc thì thua x1', () => eq(G.xdCompare(xd(10, 9, 5), xd(10, 8)), -1));

// ---------- B. Luật cào ----------
test('B1', 'J-Q-K là ba tiên', () => eq(cao(11, 12, 13).label, 'Ba tiên'));
test('B2', '4 + 5 + 10 = 9 nút (10 tính 0)', () => eq(cao(4, 5, 10).t, 9));
test('B3', '7 + 8 + 5 = bù (0 nút)', () => eq(cao(7, 8, 5).t, 0));
test('B4', 'Ba tiên thắng 9 nút, ăn x3', () => eq(G.caoCompare(cao(11, 12, 13), cao(4, 5, 10)), 3));
test('B5', 'Nhà cái ba tiên thì người chơi thua x1', () => eq(G.caoCompare(cao(4, 5, 10), cao(11, 12, 13)), -1));
test('B6', 'Bằng nút thì hoà', () => eq(G.caoCompare(cao(4, 5, 10), cao(9, 10, 10)), 0));

// ---------- C. Bầu cua ----------
function bcRound(dice) { G.bcNew(); return G.bc; }
test('C1', 'Cược 100 vào Gà, ra 2 con Gà: lãi 200', () => {
  const a = mkP('A', 'baucua'); bcRound();
  G.bcBet(a, { face: 2, amount: 100 * K }); eq(a.money, 900 * K, 'sau cược');
  G.bc.dice = [2, 2, 5]; G.bcPayout(); eq(a.money, 1200 * K, 'sau trả');
});
test('C2', 'Mũ Thần Tài: lãi +15%', () => {
  const a = mkP('A', 'baucua'); a.owned = ['mu_than_tai']; a.equip.hat = 'mu_than_tai'; bcRound();
  G.bcBet(a, { face: 2, amount: 100 * K }); G.bc.dice = [2, 2, 5]; G.bcPayout(); eq(a.money, 1230 * K);
});
test('C3', 'Áo dài vàng: thua được hoàn 20%', () => {
  const a = mkP('A', 'baucua'); a.owned = ['ao_dai_vang']; a.equip.shirt = 'ao_dai_vang'; bcRound();
  G.bcBet(a, { face: 0, amount: 100 * K }); G.bc.dice = [2, 2, 5]; G.bcPayout(); eq(a.money, 920 * K);
});
test('C4', 'Đứng ngoài khu thì không cược được', () => {
  const a = mkP('A', 'shop'); bcRound(); G.bcBet(a, { face: 0, amount: 100 * K }); eq(a.money, 1000 * K);
});
test('C5', 'Không đủ tiền thì không cược được', () => {
  const a = mkP('A', 'baucua'); a.money = 40 * K; bcRound(); G.bcBet(a, { face: 0, amount: 50 * K }); eq(a.money, 40 * K);
});
test('C6', 'Nhà cái gian chọn mặt thì chắc chắn có 1 viên ra mặt đó', () => {
  const a = mkP('A', 'baucua'); mkP('B', 'baucua');
  for (let k = 0; k < 30; k++) {
    bcRound(); G.bc.cheater = a.token; G.bc.cheatFace = 4;
    G.bcTick(G.bc.until + 1);
    ok(G.bc.rigged && G.bc.dice.includes(4), 'phải có mặt Cua');
  }
});
test('C7', 'Tố trúng: kẻ bịp đền 300, người tố được hoàn 50', () => {
  const a = mkP('A', 'baucua'), b = mkP('B', 'baucua'); bcRound();
  Object.assign(G.bc, { phase: 'result', cheater: a.token, cheatFace: 1, rigged: true });
  G.bcAccuse(b); eq(b.money, 950 * K, 'sau tố');
  G.bcResolveAccuse(); eq(b.money, 1300 * K, 'người tố'); eq(a.money, 700 * K, 'kẻ bịp');
});
test('C8', 'Kẻ bịp cháy túi: đền tối đa số tiền đang có, không âm', () => {
  const a = mkP('A', 'baucua'), b = mkP('B', 'baucua'), c = mkP('C', 'baucua'); a.money = 100 * K; bcRound();
  Object.assign(G.bc, { phase: 'result', cheater: a.token, rigged: true, cheatFace: 0 });
  G.bcAccuse(b); G.bcAccuse(c); G.bcResolveAccuse();
  eq(a.money, 0 * K, 'kẻ bịp'); eq(b.money + c.money, (950 * 2 + 100 + 100) * K, 'tổng người tố');
});
test('C9', 'Tố nhầm ván sạch thì mất 50', () => {
  mkP('A', 'baucua'); const b = mkP('B', 'baucua'); bcRound();
  G.bc.cheater = null; G.bc.phase = 'result'; G.bcAccuse(b); G.bcResolveAccuse(); eq(b.money, 950 * K);
});
test('C10', 'Nhà cái gian không tự tố mình được', () => {
  const a = mkP('A', 'baucua'); mkP('B', 'baucua'); bcRound();
  Object.assign(G.bc, { phase: 'result', cheater: a.token }); G.bcAccuse(a); eq(a.money, 1000 * K);
});

// ---------- D. Đua ----------
test('D1', 'Thắng trả tiền cược x tỉ lệ', () => {
  const a = mkP('A', 'race'); G.raceNew(); G.race.racers[0].odds = 3;
  G.raceBet(a, { racer: 0, amount: 100 * K }); G.race.winner = 0; G.racePayout(); eq(a.money, 1200 * K);
});
test('D2', 'Khăn đóng: lãi đua +15%', () => {
  const a = mkP('A', 'race'); a.owned = ['khan_dong']; a.equip.hat = 'khan_dong'; G.raceNew(); G.race.racers[0].odds = 3;
  G.raceBet(a, { racer: 0, amount: 100 * K }); G.race.winner = 0; G.racePayout(); eq(a.money, 1230 * K);
});
test('D3', 'Pháo tốn 40 (20 nếu mặc vest) và có hồi chiêu', () => {
  const a = mkP('A', 'race'), b = mkP('B', 'race'); b.owned = ['vest']; b.equip.shirt = 'vest';
  G.raceNew(); G.race.phase = 'run'; G.race.start = Date.now();
  G.raceItem(a, { kind: 'phao', racer: 1 }); eq(a.money, 960 * K, 'lần 1');
  G.raceItem(a, { kind: 'phao', racer: 1 }); eq(a.money, 960 * K, 'hồi chiêu');
  G.raceItem(b, { kind: 'lixi', racer: 2 }); eq(b.money, 980 * K, 'vest');
  eq(G.race.racers[1].st, 'stun'); eq(G.race.racers[2].st, 'boost');
});
test('D4', 'Cuộc đua luôn có người thắng (kể cả khi kẹt quá 45 giây)', () => {
  G.raceNew(); G.race.phase = 'run'; G.race.start = Date.now() - 50000;
  G.race.racers.forEach((r) => { r.base = 0; });
  G.raceTick(Date.now(), 0.05); ok(G.race.winner >= 0, 'phải có winner');
});

// ---------- E. Sòng bài ----------
test('E1', 'Cược sòng bài tối đa 2.000 mỗi ván', () => {
  const a = mkP('A', 'xidach'); a.money = 5000 * K; G.tblNew('xidach');
  for (let k = 0; k < 5; k++) G.cdBet(a, { kind: 'xidach', amount: 500 * K });
  eq(G.tables.xidach.seats.get(a.token).bet, 2000 * K, 'cược'); eq(a.money, 3000 * K, 'tiền');
});
test('E2', 'Xì dách thắng thường +1 lần cược', () => {
  const a = mkP('A', 'xidach'); const tb = seatTable('xidach', [[a, 100 * K, [10, 9]]]); tb.dealer = [C(10), C(8)];
  G.cdShowdown(tb, Date.now()); eq(a.money, 1100 * K);
});
test('E3', 'Ngũ linh thắng nhà cái 20 điểm: +2 lần cược', () => {
  const a = mkP('A', 'xidach'); const tb = seatTable('xidach', [[a, 100 * K, [2, 3, 2, 4, 5]]]); tb.dealer = [C(10), C(10, 1)];
  G.cdShowdown(tb, Date.now()); eq(a.money, 1200 * K);
});
test('E4', 'Thua nhà cái xì dách: mất 2 lần cược, không bị âm tiền', () => {
  const a = mkP('A', 'xidach'); const tb = seatTable('xidach', [[a, 100 * K, [10, 8]]]); tb.dealer = [C(1), C(13)];
  G.cdShowdown(tb, Date.now()); eq(a.money, 800 * K, 'thua x2');
  const b = mkP('B', 'xidach'); const tb2 = seatTable('xidach', [[b, 500 * K, [10, 8]]]); b.money = 100 * K; tb2.dealer = [C(1), C(13)];
  G.cdShowdown(tb2, Date.now()); eq(b.money, 0 * K, 'không âm');
});
test('E5', 'Cả hai cùng quắc: hoà, nhận lại tiền cược', () => {
  const a = mkP('A', 'xidach'); const tb = seatTable('xidach', [[a, 100 * K, [10, 9, 5]]]); tb.dealer = [C(10), C(6), C(9, 1)];
  G.cdShowdown(tb, Date.now()); eq(a.money, 1000 * K);
});
test('E6', 'Lật bài: người dưới 16 điểm được rút tự động', () => {
  const a = mkP('A', 'xidach'); const tb = seatTable('xidach', [[a, 100 * K, [2, 3]]]); tb.dealer = [C(10), C(9)];
  G.cdShowdown(tb, Date.now()); const s = tb.seats.get(a.token);
  ok(G.xdTotal(s.hand) >= 16 || s.hand.length === 5, 'phải rút tới ≥16 hoặc đủ 5 lá');
});
test('E7', 'Dưới 16 điểm không được dằn', () => {
  const a = mkP('A', 'xidach'); seatTable('xidach', [[a, 100 * K, [10, 4]]]);
  G.cdStand(a, { kind: 'xidach' }); eq(G.tables.xidach.seats.get(a.token).done, false);
});
test('E8', 'Cào ba tiên: +3 lần cược', () => {
  const a = mkP('A', 'cao'); const tb = seatTable('cao', [[a, 100 * K, [11, 12, 13]]]); tb.dealer = [C(4), C(5), C(10)];
  G.cdShowdown(tb, Date.now()); eq(a.money, 1300 * K);
});
test('E9', 'Nhìn trộm bị bắt: phạt 2 lần cược, không xem được', () => {
  const a = mkP('A', 'xidach'); const tb = seatTable('xidach', [[a, 100 * K, [10, 9]]]); tb.dealer = [C(10), C(8)];
  fixRandom(0.1); G.cdPeek(a, { kind: 'xidach', idx: 0 });
  eq(a.money, (900 - 30 - 200) * K, 'tiền'); eq(tb.seats.get(a.token).peeks.length, 0, 'số lá xem được');
});
test('E10', 'Nhìn trộm trót lọt: thấy đúng lá úp của nhà cái', () => {
  const a = mkP('A', 'xidach'); const tb = seatTable('xidach', [[a, 100 * K, [10, 9]]]); tb.dealer = [C(10), C(8)];
  fixRandom(0.9); G.cdPeek(a, { kind: 'xidach', idx: 1 });
  eq(a.money, 870 * K); eq(tb.seats.get(a.token).peeks[0].card, C(8));
});
test('E11', 'Chưa cược thì không nhìn trộm được', () => {
  const a = mkP('A', 'xidach'); G.tblNew('xidach'); G.tables.xidach.phase = 'play'; G.tables.xidach.dealer = [C(1), C(2)];
  G.cdPeek(a, { kind: 'xidach', idx: 0 }); eq(a.money, 1000 * K);
});
test('E12', 'Tráo lá trong tay áo: ván bị đánh dấu bịp, bị tố thì đền', () => {
  const a = mkP('A', 'cao'), b = mkP('B', 'cao'); const tb = seatTable('cao', [[a, 100 * K, [2, 3, 4]], [b, 100 * K, [5, 5, 5]]]);
  tb.dealer = [C(1), C(1, 1), C(1, 2)]; tb.seats.get(a.token).sleeve = C(13); tb.cheater = a.token;
  G.cdSwap(a, { kind: 'cao', idx: 0 }); ok(tb.rigged, 'phải rigged'); eq(tb.seats.get(a.token).hand[0], C(13));
  G.cdShowdown(tb, Date.now()); const before = a.money;
  G.cdAccuse(b, { kind: 'cao' }); G.resolveAccuse(tb.rigged, tb.cheater, tb.accusers, 'test');
  eq(a.money, before - 300 * K, 'kẻ bịp đền');
});
test('E13', 'Chưa ai cược thì bàn chờ, không chia bài', () => {
  G.tblNew('cao'); const tb = G.tables.cao; G.cdTick(tb, tb.until + 1); eq(tb.phase, 'bet');
});
test('E14', 'Không có lá tay áo thì không tráo được', () => {
  const a = mkP('A', 'cao'); const tb = seatTable('cao', [[a, 100 * K, [2, 3, 4]]]);
  G.cdSwap(a, { kind: 'cao', idx: 0 }); eq(tb.rigged, false); eq(tb.seats.get(a.token).hand[0], C(2));
});

// ---------- F. Shop & Ông Địa ----------
test('F1', 'Mua đồ: trừ tiền, mặc luôn, tài sản tính nửa giá', () => {
  const a = mkP('A', 'shop'); G.buy(a, 'mu_than_tai');
  eq(a.money, 500 * K); eq(a.equip.hat, 'mu_than_tai'); eq(G.netWorth(a), 750 * K);
});
test('F2', 'Bán đồ được nửa giá và tự tháo ra', () => {
  const a = mkP('A', 'shop'); G.buy(a, 'mu_than_tai'); G.sell(a, 'mu_than_tai');
  eq(a.money, 750 * K); eq(a.equip.hat, null); eq(a.owned.length, 0);
});
test('F3', 'Không mua trùng, không mua khi thiếu tiền', () => {
  const a = mkP('A', 'shop'); G.buy(a, 'quat'); G.buy(a, 'quat'); eq(a.money, 960 * K, 'mua trùng');
  a.money = 100 * K; G.buy(a, 'heo_dat'); eq(a.owned.includes('heo_dat'), false, 'thiếu tiền');
});
test('F4', 'Ông Địa: chỉ phát khi dưới 200, mỗi phút 1 lần, áo dài đỏ x2', () => {
  const a = mkP('A', 'ongdia'); G.beg(a); eq(a.money, 1000 * K, 'còn giàu');
  a.money = 50 * K; G.beg(a); eq(a.money, 200 * K, 'lần 1');
  a.money = 50 * K; G.beg(a); eq(a.money, 50 * K, 'hồi chiêu');
  const b = mkP('B', 'ongdia'); b.money = 0 * K; b.owned = ['ao_dai_do']; b.equip.shirt = 'ao_dai_do'; G.beg(b); eq(b.money, 300 * K, 'áo dài đỏ');
});

// ---------- G. Chợ mở liên tục, lưu tiền, tiền Việt ----------
const os = require('os'), path = require('path'), fs = require('fs');
const tmpFile = () => path.join(os.tmpdir(), `chotet-test-${process.pid}-${Math.random().toString(36).slice(2)}.json`);
test('G1', 'Chợ mở ngay: đủ 4 bàn chạy, không cần host bắt đầu', () => {
  G.openMarket();
  eq(G.phase, 'playing'); ok(G.bc && G.race && G.tables.xidach && G.tables.cao, 'phải có đủ bầu cua, đua, 2 bàn bài');
  const a = mkP('A', 'baucua'); G.bcBet(a, { face: 0, amount: 10 * K }); eq(a.money, 990 * K, 'cược được ngay');
});
test('G2', 'Lưu rồi nạp lại: giữ nguyên tiền, đồ, đồ đang mặc, ngoại hình, tên', () => {
  const a = mkP('Tuấn'); a.money = 1234 * K; a.owned = ['mu_than_tai', 'quat']; a.equip.hat = 'mu_than_tai'; a.look = { skin: 2, hair: 3, shirt: 4, pants: 1 };
  G.openMarket(); const f = tmpFile(); G.saveData(f);
  const token = a.token, id = a.id; G.players.clear();
  eq(G.loadData(f), 1, 'số người nạp'); const b = G.players.get(token);
  eq(b.name, 'Tuấn'); eq(b.id, id); eq(b.money, 1234 * K); eq(b.owned.join(), 'mu_than_tai,quat'); eq(b.equip.hat, 'mu_than_tai'); eq(b.look.hair, 3);
  eq(b.ws, null, 'chưa online'); fs.unlinkSync(f);
});
test('G3', 'Tắt server giữa ván: tiền đang cược được tính hoàn khi lưu', () => {
  const a = mkP('A', 'baucua'); G.openMarket();
  G.bcBet(a, { face: 0, amount: 100 * K }); at(a, 'race'); G.raceBet(a, { racer: 0, amount: 50 * K });
  at(a, 'cao'); G.cdBet(a, { kind: 'cao', amount: 10 * K }); eq(a.money, 840 * K, 'sau cược'); eq(G.pendingFor(a.token), 160 * K, 'đang treo');
  const f = tmpFile(); G.saveData(f); const token = a.token; G.players.clear(); G.loadData(f);
  eq(G.players.get(token).money, 1000 * K, 'sau khi nạp'); fs.unlinkSync(f);
});
test('G4', 'Ván đã trả tiền thì không hoàn thêm lần nữa khi lưu', () => {
  const a = mkP('A', 'baucua'); G.openMarket();
  G.bcBet(a, { face: 2, amount: 100 * K }); G.bc.dice = [2, 0, 0]; G.bcPayout();
  eq(a.money, 1100 * K); eq(G.pendingFor(a.token), 0, 'không còn treo');
});
test('G5', 'File lưu hỏng hoặc không có: chợ vẫn mở, không lỗi', () => {
  eq(G.loadData(path.join(os.tmpdir(), 'khong-ton-tai-' + process.pid + '.json')), 0);
  const f = tmpFile(); fs.writeFileSync(f, '{hỏng'); eq(G.loadData(f), 0); fs.unlinkSync(f);
});
test('G6', 'Tiền Việt: khởi đầu 1.000.000đ, chip 10k–500k, giá đồ chẵn nghìn, ghi gọn đúng', () => {
  eq(S.START_MONEY, 1000000); eq(S.CHIPS.join(), '10000,50000,100000,500000');
  ok(Object.values(S.ITEMS).every((it) => it.price % 1000 === 0 && it.price >= 40000), 'giá đồ');
  eq(S.short(1250000), '1,25tr'); eq(S.short(500000), '500k'); eq(S.short(2000000), '2tr'); eq(S.short(12500), '12,5k'); eq(S.fmt(1250000), '1.250.000đ');
});
test('G7', 'BXH mọi lúc: tính cả người đã thoát, xếp theo tài sản', () => {
  const a = mkP('A'), b = mkP('B'), c = mkP('C'); a.money = 300 * K; b.money = 2000 * K; c.money = 900 * K; c.ws = null;
  const top = G.topList(10); eq(top.map((x) => x.name).join(), 'B,C,A'); eq(top[1].on, false, 'C đang offline');
});

// ---------- H. Mở rộng số người ----------
test('H1', '12 người cùng cược bầu cua và ngồi 1 bàn xì dách vẫn tính đúng', () => {
  const ps = Array.from({ length: 12 }, (_, i) => mkP('P' + i, 'baucua'));
  bcRound(); ps.forEach((p) => G.bcBet(p, { face: 2, amount: 100 * K })); G.bc.dice = [2, 0, 0]; G.bcPayout();
  ps.forEach((p) => eq(p.money, 1100 * K, p.name));
  ps.forEach((p) => at(p, 'xidach'));
  const tb = seatTable('xidach', ps.map((p) => [p, 100 * K, [10, 9]])); tb.dealer = [C(10), C(7)];
  G.cdShowdown(tb, Date.now()); ps.forEach((p) => eq(p.money, 1200 * K, p.name + ' bàn bài')); // 1100 − 100 cược + 200 trả
});
test('H2', 'Tiền không bao giờ âm sau 300 ván ngẫu nhiên', () => {
  const ps = Array.from({ length: 8 }, (_, i) => mkP('R' + i));
  G.openMarket();
  let t = Date.now();
  for (let k = 0; k < 300; k++) {
    t += 1000;
    for (const p of ps) {
      const z = ['baucua', 'race', 'xidach', 'cao'][Math.floor(Math.random() * 4)]; at(p, z);
      const amt = S.CHIPS[Math.floor(Math.random() * 4)];
      G.bcBet(p, { face: Math.floor(Math.random() * 6), amount: amt });
      G.raceBet(p, { racer: Math.floor(Math.random() * 6), amount: amt });
      G.cdBet(p, { kind: z === 'cao' ? 'cao' : 'xidach', amount: amt });
      G.cdHit(p, { kind: 'xidach' }); G.cdPeek(p, { kind: 'cao', idx: 0 }); G.bcAccuse(p);
      p.lastItem = 0; G.raceItem(p, { kind: 'phao', racer: 0 });
      if (G.bc.cheater === p.token) G.bc.cheatFace = 3;
    }
    G.bcTick(t + 20000); G.raceTick(t, 1); G.cdTick(G.tables.xidach, t + 20000); G.cdTick(G.tables.cao, t + 20000);
    for (const p of ps) ok(p.money >= 0 && Number.isFinite(p.money), `${p.name} tiền = ${p.money}`);
  }
});

// ---------- kết quả ----------
console.log('\n🧧 Test Chợ Tết Bịp Bợm\n');
console.log(results.join('\n'));
console.log(`\n${fail ? '\x1b[31m' : '\x1b[32m'}${pass} đạt, ${fail} lỗi\x1b[0m\n`);
process.exit(fail ? 1 : 0);
