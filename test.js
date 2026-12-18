'use strict';
// Bộ test logic Chợ Tết Bịp Bợm. Chạy: node test.js
// Mỗi test ứng với 1 dòng trong mục "Checklist logic" của DESIGN.md.
const crypto = require('crypto');
const G = require('./server.js');
const { MemoryStore } = require('./lib/store');
const WebSocket = require('ws');
const S = G.S;
const K = 1000; // tiền Việt: mọi con số trong test tính bằng nghìn đồng

// ---------- công cụ ----------
let pass = 0, fail = 0;
const results = [], queue = [];
function test(id, name, fn) { queue.push({ id, name, fn }); } // chạy tuần tự ở cuối file, hỗ trợ async
let mem = null; // kho giả thay MongoDB
const ip = () => 'test-' + crypto.randomBytes(4).toString('hex'); // mỗi lần một IP để không dính giới hạn thử
function eq(actual, expected, what = '') {
  if (actual !== expected) throw new Error(`${what} mong đợi ${JSON.stringify(expected)}, nhận ${JSON.stringify(actual)}`);
}
function ok(cond, what) { if (!cond) throw new Error(what); }
function reset() { G.players.clear(); G.phase = 'playing'; G.tables.xidach = null; G.tables.cao = null; mem = new MemoryStore(); G.useStore(mem); }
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
test('G2', 'Lưu rồi nạp lại (khởi động lại server): giữ nguyên tiền, đồ, đồ đang mặc, ngoại hình, tên hiển thị', async () => {
  const r = await G.signup('tuan', 'matkhau1', ip()); ok(r.ok, r.error);
  const p = G.players.get(r.user.id);
  p.money = 1234 * K; p.owned = ['mu_than_tai', 'quat']; p.equip.hat = 'mu_than_tai'; p.look = { skin: 2, hair: 3, shirt: 4, pants: 1 }; p.name = 'Tuấn Bịp';
  G.syncDirty(); ok(await G.flushWrites(), 'ghi xong');
  const docs = await mem.loadPlayers(); G.players.clear();
  for (const d of docs) { const q = G.playerFromDoc(d); G.players.set(q.id, q); }
  const b = G.players.get(r.user.id);
  eq(b.username, 'tuan'); eq(b.name, 'Tuấn Bịp'); eq(b.money, 1234 * K); eq(b.owned.join(), 'mu_than_tai,quat'); eq(b.equip.hat, 'mu_than_tai'); eq(b.look.hair, 3);
  ok(docs.every((d) => !('passHash' in d)), 'không nạp mã băm mật khẩu lên RAM');
});
test('G3', 'Ghi ngay mỗi lần đổi: mua đồ thì DB cập nhật liền; không đổi gì thì không ghi', async () => {
  const r = await G.signup('ghi_ngay', 'matkhau1', ip()); const p = G.players.get(r.user.id); at(p, 'shop');
  G.syncDirty(); await G.flushWrites(); eq(mem.writes, 0, 'chưa đổi gì');
  G.buy(p, 'mu_than_tai'); G.syncDirty(); await G.flushWrites();
  eq(mem.writes, 1, 'số lần ghi'); const u = mem.users.get(p.id); eq(u.money, 500 * K); eq(u.equip.hat, 'mu_than_tai');
});
test('G4', 'Tiền ghi vào DB luôn cộng cả tiền đang cược (server sập giữa ván = hoàn cược)', async () => {
  const r = await G.signup('dang_cuoc', 'matkhau1', ip()); const p = G.players.get(r.user.id); at(p, 'baucua'); G.openMarket();
  G.bcBet(p, { face: 2, amount: 100 * K }); at(p, 'cao'); G.cdBet(p, { kind: 'cao', amount: 50 * K });
  eq(p.money, 850 * K, 'tiền trên RAM'); G.syncDirty(); await G.flushWrites();
  eq(mem.users.get(p.id).money, 1000 * K, 'tiền trong DB khi đang treo cược');
  G.bc.dice = [2, 2, 0]; G.bcPayout(); G.syncDirty(); await G.flushWrites();
  eq(mem.users.get(p.id).money, (850 + 300 + 50) * K, 'sau khi bầu cua trả tiền, bàn cào vẫn treo');
});
test('G5', 'Đổi liên tục khi đang ghi dở: ghi gộp, bản mới nhất thắng, đúng thứ tự', async () => {
  const r = await G.signup('ghi_gop', 'matkhau1', ip()); const p = G.players.get(r.user.id);
  mem.delay = 30;
  for (let k = 1; k <= 6; k++) { p.money = k * 100 * K; G.syncDirty(); }
  await G.flushWrites(); eq(mem.users.get(p.id).money, 600 * K, 'bản cuối'); ok(mem.writes <= 2, `chỉ cần ghi 2 lần, đã ghi ${mem.writes}`);
});
test('G5b', 'Ghi DB lỗi thì tự thử lại, không mất thay đổi', async () => {
  const r = await G.signup('thu_lai', 'matkhau1', ip()); const p = G.players.get(r.user.id);
  mem.failNext = 1; p.money = 777 * K; G.syncDirty();
  ok(await G.flushWrites(5000), 'phải ghi xong trong 5 giây'); eq(mem.users.get(p.id).money, 777 * K);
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

// ---------- I. Tài khoản ----------
test('I1', 'Đăng ký: tên sai quy tắc hoặc mật khẩu ngắn bị từ chối; viết hoa tự chuyển chữ thường', async () => {
  for (const bad of ['ab', 'tên_có_dấu', 'co khoang', 'a'.repeat(21), '']) ok(!(await G.signup(bad, 'matkhau1', ip())).ok, `phải từ chối "${bad}"`);
  ok(!(await G.signup('hople', '12345', ip())).ok, 'mật khẩu 5 ký tự phải bị từ chối');
  const r = await G.signup('  TuanBip ', 'matkhau1', ip()); ok(r.ok, r.error); eq(r.user.username, 'tuanbip'); eq(G.players.get(r.user.id).money, 1000 * K);
});
test('I2', 'Đăng ký trùng tên (kể cả khác hoa thường) bị từ chối', async () => {
  ok((await G.signup('trung', 'matkhau1', ip())).ok); const r = await G.signup('TRUNG', 'khac12345', ip());
  ok(!r.ok, 'phải từ chối'); eq(r.error, 'Tên đăng nhập đã có người dùng');
});
test('I3', 'Đăng nhập: đúng thì có phiên; sai mật khẩu và tên không tồn tại báo cùng một câu', async () => {
  await G.signup('dangnhap', 'matkhau1', ip());
  const good = await G.login('DangNhap', 'matkhau1', ip()); ok(good.ok && good.session.length === 64, 'phải có phiên 64 ký tự');
  const a = await G.login('dangnhap', 'saibet', ip()), b = await G.login('khongco', 'matkhau1', ip());
  ok(!a.ok && !b.ok, 'phải từ chối'); eq(a.error, b.error, 'thông báo');
});
test('I4', 'Mật khẩu không lưu dạng thô (scrypt có salt)', async () => {
  const r = await G.signup('baomat', 'matkhau1', ip()); const u = mem.users.get(r.user.id);
  ok(u.passHash && u.salt && !JSON.stringify(u).includes('matkhau1'), 'không có mật khẩu thô');
  ok(await G.verifyPassword('matkhau1', u.salt, u.passHash), 'đúng mật khẩu'); ok(!(await G.verifyPassword('matkhau2', u.salt, u.passHash)), 'sai mật khẩu');
  const r2 = await G.signup('baomat2', 'matkhau1', ip()); ok(mem.users.get(r2.user.id).passHash !== u.passHash, 'cùng mật khẩu khác mã băm');
});
test('I5', 'Phiên: đúng người; phiên rác, đã đăng xuất hoặc hết hạn đều không vào được; DB chỉ lưu mã băm phiên', async () => {
  const r = await G.signup('phien', 'matkhau1', ip());
  eq((await G.userFromSession(r.session)).id, r.user.id, 'đúng người');
  eq(await G.userFromSession('x'.repeat(64)), null, 'phiên rác'); eq(await G.userFromSession(undefined), null, 'không có phiên');
  ok(!mem.sess.has(r.session), 'không lưu phiên thô');
  const r2 = await G.login('phien', 'matkhau1', ip()); await G.logout(r2.session); eq(await G.userFromSession(r2.session), null, 'đã đăng xuất');
  const r3 = await G.login('phien', 'matkhau1', ip()); for (const s of mem.sess.values()) s.expiresAt = new Date(Date.now() - 1000);
  eq(await G.userFromSession(r3.session), null, 'hết hạn');
});
test('I6', 'Chặn dò mật khẩu: quá 10 lần thử mỗi phút từ cùng IP thì bị chặn', async () => {
  await G.signup('domatkhau', 'matkhau1', ip()); const same = ip();
  for (let k = 0; k < 10; k++) await G.login('domatkhau', 'sai' + k, same);
  const r = await G.login('domatkhau', 'matkhau1', same); ok(!r.ok && /quá nhiều/.test(r.error), 'lần 11 phải bị chặn dù đúng mật khẩu');
  ok((await G.login('domatkhau', 'matkhau1', ip())).ok, 'IP khác vẫn vào được');
});
test('I7', 'WebSocket: phiên đúng thì vào chợ; máy mới đá máy cũ; phiên sai bị từ chối', async () => {
  const r = await G.signup('haimay', 'matkhau1', ip()); G.openMarket();
  await new Promise((ok2) => G.server.listen(0, '127.0.0.1', ok2));
  const url = `ws://127.0.0.1:${G.server.address().port}`;
  const open = (sess) => new Promise((done) => {
    const w = new WebSocket(url), got = []; w.got = got;
    w.on('message', (d) => got.push(JSON.parse(d))); w.on('close', (code) => { w.closeCode = code; });
    w.on('open', () => { w.send(JSON.stringify({ t: 'join', session: sess, name: 'Hai Máy' })); setTimeout(() => done(w), 300); });
  });
  try {
    const a = await open(r.session); ok(a.got.some((m) => m.t === 'welcome'), 'máy A vào được');
    const b = await open((await G.login('haimay', 'matkhau1', ip())).session);
    await new Promise((x) => setTimeout(x, 200));
    ok(b.got.some((m) => m.t === 'welcome'), 'máy B vào được'); ok(a.got.some((m) => m.t === 'kicked'), 'máy A nhận kicked'); eq(a.closeCode, 4001, 'mã đóng của máy A');
    eq(G.players.get(r.user.id).name, 'Hai Máy', 'tên hiển thị cập nhật');
    const c = await open('f'.repeat(64)); ok(c.got.some((m) => m.t === 'auth_fail'), 'phiên sai bị từ chối');
    [a, b, c].forEach((w) => w.terminate());
  } finally { await new Promise((x) => G.server.close(x)); }
});

// ---------- H. Mở rộng số người ----------
test('H1', '12 người cùng cược bầu cua và ngồi 1 bàn xì dách vẫn tính đúng', () => {
  const ps = Array.from({ length: 12 }, (_, i) => mkP('P' + i, 'baucua'));
  bcRound(); ps.forEach((p) => G.bcBet(p, { face: 2, amount: 100 * K })); G.bc.dice = [2, 0, 0]; G.bcPayout();
  ps.forEach((p) => eq(p.money, 1100 * K, p.name));
  ps.forEach((p) => at(p, 'xidach'));
  const tb = seatTable('xidach', ps.map((p) => [p, 100 * K, [10, 9]])); tb.dealer = [C(10), C(8)]; // nhà cái 18 luôn dằn (17 thì có 20% rút thêm)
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

// ---------- chạy & kết quả ----------
(async () => {
  for (const t of queue) {
    reset();
    const realRandom = Math.random;
    try { await t.fn(); pass++; results.push(`  \x1b[32m✔\x1b[0m ${t.id} ${t.name}`); }
    catch (e) { fail++; results.push(`  \x1b[31m✘ ${t.id} ${t.name}\n      → ${e.message}\x1b[0m`); }
    finally { Math.random = realRandom; }
  }
  console.log('\n🧧 Test Chợ Tết Bịp Bợm\n');
  console.log(results.join('\n'));
  console.log(`\n${fail ? '\x1b[31m' : '\x1b[32m'}${pass} đạt, ${fail} lỗi\x1b[0m\n`);
  process.exit(fail ? 1 : 0);
})();
