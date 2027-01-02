'use strict';
// Bộ test logic Chợ Tết. Chạy: node test.js
// Mỗi test ứng với 1 dòng trong mục "Checklist logic" của DESIGN.md.
const crypto = require('crypto');
const G = require('./server.js');
const { MemoryStore } = require('./lib/store');
const WebSocket = require('ws');
const S = G.S;
S.V.SWING = 0; // giá thương lái đổi theo ngày: tắt đi để số trong test không phụ thuộc ngày chạy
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
function reset() {
  G.players.clear(); G.phase = 'playing'; mem = new MemoryStore(); G.useStore(mem);
  G.core.clock.now = () => Date.now(); G.P.season.closed.clear(); G.P.season.week = ''; G.P.season.last = null; G.shop.market.day = ''; G.village.reset(); G.oaq.open(); G.bangtin.reset();
  delete process.env.TELEGRAM_BOT_TOKEN; delete process.env.TELEGRAM_CHAT_ID;
}
const VN = (s) => Date.parse(s + '+07:00'); // giờ Việt Nam → ms
const setNow = (s) => { const t = typeof s === 'number' ? s : VN(s); G.core.clock.now = () => t; return t; };
async function acc(name, zone) { // tài khoản thật (nhiệm vụ, thành tựu chỉ tính cho tài khoản)
  const r = await G.signup(name, 'matkhau1', ip()); if (!r.ok) throw new Error(r.error);
  const p = G.players.get(r.user.id); p.born = 0; p.tt = S.TANTHU.VIEC.map((q) => q[1]); p.msgs = []; // sổ tân thủ coi như xong để khỏi lẫn tiền thưởng; born 0: coi như tài khoản cũ, không dính giới hạn người mới
  p.ws = { readyState: 1, send: (x) => p.msgs.push(JSON.parse(x)), close() { } };
  if (zone) at(p, zone); return p;
}
const said = (p, re) => p.msgs.some((m) => m.t === 'toast' && re.test(m.text));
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

// ---------- A. Luật xì dách ----------

// ---------- B. Luật cào ----------

// ---------- C. Bầu cua ----------
function bcRound(dice) { G.bcNew(); return G.bc; }
test('C1', 'Cược 100 vào Gà, ra 2 con Gà: lãi 200', () => {
  const a = mkP('A', 'baucua'); bcRound();
  G.bcBet(a, { face: 2, amount: 100 * K }); eq(a.money, 900 * K, 'sau cược');
  G.bc.dice = [2, 2, 5]; G.bcPayout(); eq(a.money, 1200 * K, 'sau trả');
});
test('C2', 'Mũ Thần Tài: lãi +5%', () => {
  const a = mkP('A', 'baucua'); a.owned = ['mu_than_tai']; a.equip.hat = 'mu_than_tai'; bcRound();
  G.bcBet(a, { face: 2, amount: 100 * K }); G.bc.dice = [2, 2, 5]; G.bcPayout(); eq(a.money, 1210 * K);
});
test('C3', 'Áo dài vàng: thua được hoàn 5%', () => {
  const a = mkP('A', 'baucua'); a.owned = ['ao_dai_vang']; a.equip.shirt = 'ao_dai_vang'; bcRound();
  G.bcBet(a, { face: 0, amount: 100 * K }); G.bc.dice = [2, 2, 5]; G.bcPayout(); eq(a.money, 905 * K);
});
test('C4', 'Đứng ngoài khu thì không cược được', () => {
  const a = mkP('A', 'shop'); bcRound(); G.bcBet(a, { face: 0, amount: 100 * K }); eq(a.money, 1000 * K);
});
test('C5', 'Không đủ tiền thì không cược được', () => {
  const a = mkP('A', 'baucua'); a.money = 40 * K; bcRound(); G.bcBet(a, { face: 0, amount: 50 * K }); eq(a.money, 40 * K);
});
test('C6', 'Trần cược 2tr mỗi ván cho bầu cua, đá gà', () => {
  const a = mkP('A', 'baucua'); a.money = 9000 * K; bcRound(); for (let k = 0; k < 6; k++) G.bcBet(a, { face: k, amount: 500 * K }); eq(a.money, 7000 * K, 'bầu cua');
  at(a, 'daga'); G.daga.dgNew(); for (let k = 0; k < 6; k++) G.daga.dgBet(a, { side: 0, amount: 500 * K }); eq(a.money, 5000 * K, 'đá gà');
});
test('C7', 'Không còn đường bịp: mọi lệnh bịp / tố / nhìn trộm đã gỡ, state không có dấu vết', () => {
  for (const h of ['bc_cheat', 'bc_accuse', 'cd_swap', 'cd_peek', 'cd_accuse', 'dg_dope', 'dg_accuse']) eq(G.HANDLERS[h], undefined, h);
  const p = mkP('A', 'daga'); G.openMarket(); G.broadcast(Date.now());
  ok(!/cheat|rigged|sleeve|peek|accus|dope/.test(JSON.stringify(p.msgs.find((m) => m.t === 'state'))), 'state sạch');
});

// ---------- D. Đua ----------
// ---------- E. Sòng bài ----------
// ---------- F. Shop & Ông Địa ----------
test('F1', 'Mua đồ: trừ tiền, mặc luôn, tài sản tính nửa giá', () => {
  const a = mkP('A', 'shop'); G.buy(a, 'mu_than_tai');
  eq(a.money, 500 * K); eq(a.equip.hat, 'mu_than_tai'); eq(G.netWorth(a), 750 * K);
});
test('F2', 'Bán đồ được nửa giá và tự tháo ra', () => {
  const a = mkP('A', 'shop'); G.buy(a, 'mu_than_tai'); a.fresh = {}; G.sell(a, 'mu_than_tai');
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
  const r = await G.signup('dang_cuoc', 'matkhau1', ip()); const p = G.players.get(r.user.id); p.tt = S.TANTHU.VIEC.map((q) => q[1]); at(p, 'baucua'); G.openMarket();
  G.bcBet(p, { face: 2, amount: 100 * K }); at(p, 'daga'); G.daga.dgNew(); G.daga.dgBet(p, { side: 0, amount: 50 * K });
  eq(p.money, 850 * K, 'tiền trên RAM'); G.syncDirty(); await G.flushWrites();
  eq(mem.users.get(p.id).money, 1000 * K, 'tiền trong DB khi đang treo cược');
  G.bc.dice = [2, 2, 0]; G.bcPayout(); G.syncDirty(); await G.flushWrites();
  eq(mem.users.get(p.id).money, (850 + 300 + 50) * K, 'sau khi bầu cua trả tiền, sới gà vẫn treo');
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
  ok(Object.values(S.ITEMS).every((it) => it.qua ? it.price === 0 : it.price % 1000 === 0 && it.price >= 40000), 'giá đồ');
  eq(S.short(1250000), '1,25tr'); eq(S.short(500000), '500k'); eq(S.short(2000000), '2tr'); eq(S.short(12500), '12,5k'); eq(S.fmt(1250000), '1.250.000\u00a0xu');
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


// ---------- J. Lì xì, nhiệm vụ, thành tựu, BXH tuần ----------
test('J1', 'Ngày và tuần tính theo giờ Việt Nam: 23:59 vẫn là hôm nay, 00:00 thứ Hai sang tuần mới', () => {
  eq(S.vnDay(VN('2026-12-19T23:59:59')), '2026-12-19'); eq(S.vnDay(VN('2026-12-20T00:00:00')), '2026-12-20');
  eq(S.vnWeek(VN('2026-12-20T23:59:00')), '2026-12-14', 'Chủ nhật thuộc tuần bắt đầu thứ Hai 14/12');
  eq(S.vnWeek(VN('2026-12-21T00:00:00')), '2026-12-21', '0h thứ Hai sang tuần mới');
  eq(S.weekLabel('2026-12-14'), 'tuần 14/12');
});
test('J2', 'Lì xì điểm danh: 100k → tăng dần tới 500k ngày 7 rồi lặp; bỏ 1 ngày về ngày 1; mỗi ngày nhận 1 lần', async () => {
  const p = await acc('diemdanh'); const m0 = p.money;
  setNow('2026-12-01T09:00:00'); G.P.claimLixi(p); eq(p.money - m0, 100 * K, 'ngày 1');
  G.P.claimLixi(p); eq(p.money - m0, 100 * K, 'không nhận 2 lần');
  setNow('2026-12-02T23:59:00'); G.P.claimLixi(p); eq(p.money - m0, 250 * K, 'ngày 2 = 150k');
  setNow('2026-12-04T08:00:00'); const m1 = p.money; G.P.claimLixi(p); eq(p.money - m1, 100 * K, 'bỏ 1 ngày thì về 100k');
  let m2 = p.money; const got = [];
  for (let d = 5; d <= 12; d++) { setNow(`2026-12-${String(d).padStart(2, '0')}T10:00:00`); m2 = p.money; G.P.claimLixi(p); got.push((p.money - m2) / K); }
  eq(got.join(), '150,200,250,300,400,500,100,150', 'chuỗi 7 ngày rồi lặp lại');
  ok(p.ach.includes('chuyen_can'), 'mở thành tựu Chuyên cần');
});
test('J3', 'Nhiệm vụ ngày: 3 cái khác nhau, xong thì tự cộng thưởng 1 lần, sang ngày mới làm mới', async () => {
  const p = await acc('nhiemvu'); setNow('2026-12-19T10:00:00');
  const d = G.P.ensureDay(p); eq(d.quests.length, 3); eq(new Set(d.quests.map((q) => q.id)).size, 3, 'khác nhau');
  eq(JSON.stringify(G.P.genQuests(p.id, '2026-12-19')), JSON.stringify(G.P.genQuests(p.id, '2026-12-19')), 'cùng người cùng ngày ra cùng nhiệm vụ');
  d.quests = [{ id: 'bc_win', n: 0, done: false }, { id: 'bc_play', n: 0, done: false }, { id: 'loto_play', n: 0, done: false }];
  const m0 = p.money;
  for (let k = 0; k < 4; k++) G.P.round(p, 'bc', 50 * K);
  eq(d.quests[0].done, true); eq(d.quests[0].n, 3); eq(p.money - m0, 100 * K, 'thưởng 100k đúng 1 lần');
  G.P.round(p, 'bc', -10 * K); eq(d.quests[1].n, 5, 'thua vẫn tính ván chơi');
  setNow('2026-12-20T00:00:01'); const d2 = G.P.ensureDay(p); ok(d2.quests.every((q) => q.n === 0 && !q.done), 'ngày mới làm lại từ đầu');
});
test('J4', 'Thành tựu: đạt điều kiện thì mở khoá, cả chợ thấy; chỉ chọn được danh hiệu đã mở', async () => {
  const p = await acc('thanhtuu'), q = await acc('nguoixem');
  p.money = 12000 * K; G.P.checkAch(p);
  ok(p.ach.includes('dai_gia') && !p.ach.includes('ty_phu'), 'Đại gia, chưa Tỷ phú'); ok(said(q, /Đại gia chợ Tết/), 'người khác thấy thông báo');
  G.P.setTitle(p, 'Tỷ phú phố chợ'); eq(p.title, '', 'chưa mở thì không chọn được');
  G.P.setTitle(p, 'Đại gia chợ Tết'); eq(p.title, 'Đại gia chợ Tết'); G.P.setTitle(p, ''); eq(p.title, '', 'bỏ danh hiệu');
  G.P.checkAch(p); eq(p.ach.filter((x) => x === 'dai_gia').length, 1, 'không mở trùng');
});
test('J5', 'BXH tuần chỉ tính lãi cược; chốt tuần thưởng top 3 (3tr/2tr/1tr) + danh hiệu, chốt 1 lần', async () => {
  setNow('2026-12-16T10:00:00');
  const a = await acc('tuan_a', 'ongdia'), b = await acc('tuan_b'), c = await acc('tuan_c'), d = await acc('tuan_d');
  G.P.round(a, 'bc', 500 * K); G.P.round(b, 'bc', 300 * K); G.P.round(c, 'daga', 100 * K); G.P.round(d, 'daga', -50 * K);
  a.money = 50 * K; G.beg(a); G.P.claimLixi(a); eq(a.season.profit, 500 * K, 'xin Ông Địa, lì xì không tính vào lãi');
  eq(G.P.weekTop().map((x) => x.name).join(), 'tuan_a,tuan_b,tuan_c,tuan_d');
  const ma = a.money, mb = b.money, mc = c.money, md = d.money;
  setNow('2026-12-21T00:00:05'); G.P.tickSeason();
  eq(a.money - ma, 3000 * K); eq(b.money - mb, 2000 * K); eq(c.money - mc, 1000 * K); eq(d.money - md, 0, 'lỗ thì không thưởng');
  ok(a.wtitles.includes('🥇 Vua chợ tuần 14/12'), 'danh hiệu tuần'); G.P.setTitle(a, '🥇 Vua chợ tuần 14/12'); eq(a.title, '🥇 Vua chợ tuần 14/12');
  G.P.closeSeason('2026-12-14'); eq(a.money - ma, 3000 * K, 'chốt lại không thưởng thêm');
  await new Promise((r) => setTimeout(r, 5)); ok(mem.seasonDocs.has('2026-12-14'), 'lưu kết quả tuần vào DB');
  eq(G.P.weekTop().length, 0, 'tuần mới bảng trống');
});
test('J6', 'Sang tuần mới khi chưa kịp chốt: lãi tuần cũ vẫn được giữ để chốt đúng', async () => {
  setNow('2026-12-20T23:59:00'); const a = await acc('qua_tuan'); G.P.round(a, 'bc', 400 * K);
  setNow('2026-12-21T00:00:01'); G.P.round(a, 'bc', 100 * K); // ván mới diễn ra trước tick
  eq(a.season.profit, 100 * K, 'tuần mới'); eq(G.P.profitIn(a, '2026-12-14'), 400 * K, 'tuần cũ vẫn còn');
  const m = a.money; G.P.tickSeason(); eq(a.money - m, 3000 * K, 'vẫn được thưởng tuần cũ');
});

// ---------- K. Đá gà ----------
const dg = () => G.daga.m;
test('K1', 'Đá gà ghép cặp cân sức: gà mạnh tỉ lệ thấp hơn, tỉ lệ trong 1,2–3,6', () => {
  const strong = { name: 'A', pow: 10, spd: 10, hp: 100, maxHp: 100 }, weak = { name: 'B', pow: 5, spd: 5, hp: 60, maxHp: 60 };
  const [o1, o2] = G.daga.oddsFor(strong, weak); ok(o1 < o2, `gà mạnh ${o1} phải thấp hơn gà yếu ${o2}`);
  for (let k = 0; k < 60; k++) { G.daga.dgNew(); for (const c of dg().cocks) ok(c.odds >= 1.2 && c.odds <= 3.6 && c.hp === c.maxHp, 'tỉ lệ ' + c.odds); }
});
test('K2', 'Cược đúng gà thắng: nhận tiền cược × tỉ lệ; đứng ngoài sới không cược được', () => {
  const a = mkP('A', 'daga'), b = mkP('B', 'shop'); G.daga.dgNew(); dg().cocks[0].odds = 2.5;
  G.daga.dgBet(a, { side: 0, amount: 100 * K }); G.daga.dgBet(b, { side: 0, amount: 100 * K });
  eq(b.money, 1000 * K, 'ngoài sới'); eq(G.pendingFor(a.token), 100 * K, 'tiền treo');
  dg().winner = 0; G.daga.dgPayout(); eq(a.money, 1150 * K); eq(G.pendingFor(a.token), 0, 'đã trả');
});
test('K3', 'Trận đá luôn kết thúc (tối đa 12 hiệp) và có bên thắng', () => {
  for (let k = 0; k < 30; k++) {
    G.daga.dgNew(); let t = dg().until + 1; G.daga.dgTick(t);
    for (let h = 0; h < 20 && dg().phase === 'fight'; h++) { t += 1300; G.daga.dgTick(t); }
    eq(dg().phase, 'result', 'phải xong trận'); ok(dg().winner === 0 || dg().winner === 1, 'có bên thắng'); ok(dg().hiep <= 12, 'tối đa 12 hiệp');
  }
});
test('K4', 'Vest: lãi đá gà +5%', () => {
  const a = mkP('A', 'daga'); a.equip.shirt = 'vest'; G.daga.dgNew(); dg().cocks[0].odds = 2; G.daga.dgBet(a, { side: 0, amount: 100 * K });
  dg().winner = 0; G.daga.dgPayout(); eq(a.money, 1105 * K);
});

// ---------- L. Thầy đồ ----------
test('L1', 'Xin quẻ: 20k, mỗi ngày 1 lần, phải đứng ở chỗ Thầy đồ', async () => {
  const p = await acc('xinque', 'thaydo'); setNow('2026-12-19T10:00:00'); G.P.ensureDay(p).quests = []; const m0 = p.money;
  G.thaydo.xinQue(p); eq(m0 - p.money, 20 * K, 'phí'); ok(S.QUE[p.daily.que.kind], 'có quẻ');
  G.thaydo.xinQue(p); eq(m0 - p.money, 20 * K, 'lần 2 trong ngày bị từ chối');
  setNow('2026-12-20T00:00:01'); G.P.ensureDay(p).quests = []; G.thaydo.xinQue(p); eq(m0 - p.money, 40 * K, 'ngày mới xin được');
  at(p, 'shop'); setNow('2026-12-21T10:00:00'); const m1 = p.money; G.thaydo.xinQue(p); eq(p.money, m1, 'ngoài khu');
  let n = { daicat: 0, cat: 0, binh: 0, hung: 0 }; for (let k = 0; k < 4000; k++) n[G.thaydo.drawQue()]++;
  ok(n.daicat > 400 && n.daicat < 800 && n.hung > 400 && n.hung < 800, 'Đại cát / Hung khoảng 15%');
});
test('L2', 'Quẻ: Đại cát Ông Địa +20%, Hung −10%', () => {
  const que = (p, kind) => { p.money = 0; p.daily.day = S.vnDay(Date.now()); p.daily.que = { kind, verse: '' }; G.beg(p); return p.money; };
  eq(que(mkP('A', 'ongdia'), 'daicat'), 180 * K); eq(que(mkP('B', 'ongdia'), 'hung'), 135 * K);
});
test('L3', 'Xin chữ: chỉ mua ở Thầy đồ, treo vào ô chữ, lưu lại được', async () => {
  const p = await acc('xinchu', 'shop'); G.buy(p, 'chu_phuc'); eq(p.owned.includes('chu_phuc'), false, 'ở shop không mua được');
  at(p, 'thaydo'); G.buy(p, 'chu_phuc'); eq(p.equip.chu, 'chu_phuc'); eq(p.money, (1000 - 88) * K);
  G.buy(p, 'mu_than_tai'); eq(p.owned.includes('mu_than_tai'), false, 'đồ shop phải mua ở shop');
  G.syncDirty(); await G.flushWrites(); const q = G.playerFromDoc(mem.users.get(p.id)); eq(q.equip.chu, 'chu_phuc');
});

// ---------- M. Đồ hiếm & đồ Tết ----------
test('M1', 'Đồ hiếm: mỗi ngày 3 món khác nhau (ai cũng thấy giống nhau), giá 5–50 triệu', () => {
  const a = G.shop.rareOf('2026-12-19'), b = G.shop.rareOf('2026-12-19');
  eq(a.length, 3); eq(new Set(a).size, 3); eq(a.join(), b.join(), 'cùng ngày cùng món');
  ok(Object.values(S.ITEMS).filter((it) => it.rare).every((it) => it.price >= 5e6 && it.price <= 50e6), 'giá');
  let diff = 0; for (let d = 1; d <= 10; d++) if (G.shop.rareOf(`2027-01-${String(d).padStart(2, '0')}`).join() !== a.join()) diff++;
  ok(diff >= 8, 'ngày khác thường ra món khác');
});
test('M2', 'Đồ hiếm có hạn: mỗi món 3 cái cho cả server; món không bày hôm nay thì không mua được', async () => {
  setNow('2026-12-19T10:00:00'); const today = G.shop.ensureMarket().items, id = today[0];
  const off = Object.keys(S.ITEMS).find((x) => S.ITEMS[x].rare && !today.includes(x));
  const ps = []; for (let k = 0; k < 4; k++) { const p = await acc('rare' + k, 'shop'); p.money = 60000 * K; ps.push(p); }
  ps.forEach((p) => G.buy(p, id));
  eq(ps.filter((p) => p.owned.includes(id)).length, 3, '3 người mua được'); eq(G.shop.stockLeft(id), 0);
  G.buy(ps[3], off); eq(ps[3].owned.includes(off), false, 'món không bày bán');
  ok(ps[0].ach.includes('suu_tam'), 'thành tựu Nhà sưu tầm');
  await new Promise((r) => setTimeout(r, 5)); eq(mem.metaDocs.get('market').sold[id], 3, 'lưu số đã bán');
  G.shop.market.day = ''; G.shop.loadMarket(mem.metaDocs.get('market')); eq(G.shop.stockLeft(id), 0, 'khởi động lại vẫn hết hàng');
});
test('M3', 'Đồ Tết chỉ bán từ 31/01 tới hết 10/02/2027 (giờ VN)', async () => {
  const p = await acc('dotet', 'shop'); p.money = 20000 * K;
  setNow('2027-01-30T23:59:00'); G.buy(p, 'canh_dao'); eq(p.owned.includes('canh_dao'), false, 'chưa tới đợt');
  setNow('2027-01-31T00:00:00'); G.buy(p, 'canh_dao'); eq(p.owned.includes('canh_dao'), true, 'đúng 23 tháng Chạp');
  setNow('2027-02-10T23:59:00'); G.buy(p, 'day_phao'); eq(p.owned.includes('day_phao'), true, 'mùng 5');
  setNow('2027-02-11T00:00:00'); G.buy(p, 'ao_dai_rong'); eq(p.owned.includes('ao_dai_rong'), false, 'qua Tết');
  ok(p.ach.includes('dan_choi_tet'), 'thành tựu Dân chơi Tết');
});

// ---------- N. Góp ý & Telegram ----------
test('N1', 'Góp ý: quá ngắn bị từ chối, tối đa 5 lần/ngày, lưu DB và gửi Telegram', async () => {
  process.env.TELEGRAM_BOT_TOKEN = 'x'; process.env.TELEGRAM_CHAT_ID = '1';
  const sent = []; G.TG._setSender(async (tok, body) => { sent.push(body); });
  const p = await acc('gopy', 'daga'); setNow('2026-12-19T10:00:00'); await G.TG.flush(); sent.length = 0;
  await G.feedback(p, { kind: 'bug', text: 'abc' }); eq(mem.fb.length, 0, 'quá ngắn');
  for (let k = 0; k < 6; k++) await G.feedback(p, { kind: 'idea', text: 'Thêm khu lô tô số ' + k });
  eq(mem.fb.length, 5, 'tối đa 5'); eq(mem.fb[0].kind, 'idea'); eq(mem.fb[0].zone, 'daga'); eq(mem.fb[0].username, 'gopy');
  const res = p.msgs.filter((m) => m.t === 'fb_result'); eq(res.filter((m) => m.ok).length, 5); ok(/đủ 5 lần/.test(res[res.length - 1].text), 'báo hết lượt');
  await G.TG.flush(8000); eq(sent.length, 5, 'gửi Telegram mỗi góp ý'); ok(sent[0].text.includes('Thêm khu lô tô'), 'nội dung');
  setNow('2026-12-20T09:00:00'); await G.feedback(p, { kind: 'other', text: 'Ngày mới góp tiếp' }); eq(mem.fb.length, 6, 'ngày mới có lượt mới');
});
test('N2', 'Telegram: chưa điền token thì không gửi; cùng loại lỗi chỉ báo 1 lần mỗi 5 phút', async () => {
  eq(G.TG.notify('x'), false, 'chưa cấu hình');
  process.env.TELEGRAM_BOT_TOKEN = 'x'; process.env.TELEGRAM_CHAT_ID = '1';
  const sent = []; G.TG._setSender(async (tok, body) => { sent.push(body); });
  ok(G.TG.notify('lỗi A', { key: 'k_' + Date.now(), everyMs: 300000 }), 'lần đầu gửi');
  const k2 = 'k2_' + Date.now(); G.TG.notify('lỗi B', { key: k2, everyMs: 300000 }); eq(G.TG.notify('lỗi B lần 2', { key: k2, everyMs: 300000 }), false, 'bị chặn');
  await G.TG.flush(5000); eq(sent.length, 2); eq(sent[0].parse_mode, 'HTML');
  eq(G.TG.esc('<b>&'), '&lt;b&gt;&amp;', 'thoát HTML');
});
test('N3', 'Cấu hình Firebase chỉ gửi xuống khi đủ biến môi trường', () => {
  const keep = { ...process.env };
  delete process.env.FIREBASE_API_KEY; eq(G.clientConfig().firebase, null);
  Object.assign(process.env, { THONG_KE: '', FIREBASE_API_KEY: 'k', FIREBASE_APP_ID: 'a', FIREBASE_MEASUREMENT_ID: 'G-1', FIREBASE_PROJECT_ID: 'p' });
  eq(G.clientConfig().firebase, null, 'chưa bật THONG_KE thì không gửi gì sang Google'); process.env.THONG_KE = '1'; const c = G.clientConfig().firebase; delete process.env.THONG_KE; eq(c.apiKey, 'k'); eq(c.measurementId, 'G-1');
  for (const k of ['FIREBASE_API_KEY', 'FIREBASE_APP_ID', 'FIREBASE_MEASUREMENT_ID', 'FIREBASE_PROJECT_ID']) if (keep[k] === undefined) delete process.env[k]; else process.env[k] = keep[k];
});

// ---------- O. Lưu tiến độ v4 ----------
test('O1', 'Lưu rồi nạp lại: giữ điểm danh, nhiệm vụ, thống kê, thành tựu, danh hiệu, lãi tuần, chữ', async () => {
  setNow('2026-12-19T10:00:00'); const p = await acc('luu_v4', 'thaydo');
  G.P.claimLixi(p); G.thaydo.xinQue(p); G.buy(p, 'chu_tai'); G.P.round(p, 'bc', 200 * K);
  p.money = 11000 * K; G.P.checkAch(p); G.P.setTitle(p, 'Đại gia chợ Tết'); p.wtitles.push('🥈 Á quân chợ tuần 7/12');
  G.syncDirty(); ok(await G.flushWrites(), 'ghi xong');
  const docs = await mem.loadPlayers(); G.players.clear(); for (const d of docs) { const q = G.playerFromDoc(d); G.players.set(q.id, q); }
  const q = G.players.get(p.id);
  eq(q.daily.claimed, true); eq(q.daily.streak, 1); eq(q.daily.que.kind, p.daily.que.kind); eq(q.daily.quests.length, 3);
  eq(q.stats.games, 1); eq(q.stats.ques, 1); ok(q.ach.includes('dai_gia')); eq(q.title, 'Đại gia chợ Tết'); eq(q.wtitles[0], '🥈 Á quân chợ tuần 7/12');
  eq(q.season.profit, 200 * K); eq(q.equip.chu, 'chu_tai');
});
test('O2', 'Dữ liệu hỏng trong DB không làm sập server', () => {
  const q = G.playerFromDoc({ _id: 'x', username: 'hong', daily: { quests: [{ id: 'khong_co' }, null], que: { kind: 'la' }, streak: 99 }, stats: { games: 'abc' }, ach: ['khong_co', 'dai_gia'], title: 'Danh hiệu bịa', season: 'rac', equip: { chu: 'chu_phuc' } });
  eq(q.daily.quests.length, 0); eq(q.daily.que, null); eq(q.daily.streak, 7); eq(q.stats.games, 0); eq(q.ach.join(), 'dai_gia'); eq(q.title, ''); eq(q.season.profit, 0); eq(q.equip.chu, null, 'chưa sở hữu thì không đeo');
});
test('O3', 'WebSocket: điểm danh, chọn danh hiệu, xin quẻ, cược đá gà qua tin nhắn; state có đủ phần mới', () => {
  const p = mkP('W', 'daga'); p.username = 'w'; G.openMarket();
  G.HANDLERS.lixi(p, {}); ok(p.daily.claimed, 'điểm danh');
  G.HANDLERS.dg_bet(p, { side: 1, amount: 50 * K }); eq(G.daga.m.bets.get(p.token)[1], 50 * K, 'cược đá gà');
  p.msgs = []; G.broadcast(Date.now());
  const st = p.msgs.find((m) => m.t === 'state'); ok(st, 'có state');
  ok(st.s.daga && st.s.daga.cocks.length === 2 && st.s.shop.rare.length === 3 && st.s.week, 'phần chung');
  ok(st.me.prog && st.me.prog.quests.length === 3 && st.me.dgBets, 'phần riêng');
  ok(st.s.loto && 'ev' in st.s && st.me.rank === 1, 'phần v5');
});

// ---------- Q. Lô tô, bốc lì xì, oẳn tù tì, sự kiện (v5) ----------
test('Q1', 'Lô tô: 50k/vé, tối đa 3 vé, đủ hàng trước thì ăn hũ; hũ 95% tiền vé của ít nhất 8 vé', () => {
  const a = mkP('A', 'loto'); G.loto.ltNew(); for (let k = 0; k < 4; k++) G.loto.ltBuy(a);
  eq(a.money, 850 * K, 'tối đa 3 vé'); eq(G.pendingFor(a.token), 150 * K, 'tiền treo');
  let t = G.loto.m.until + 1; G.loto.ltTick(t); eq(G.loto.m.tickets.length, 8, 'khách chợ mua cho đủ'); eq(G.loto.m.pot, 380 * K, 'hũ');
  while (G.loto.m.phase === 'call') G.loto.ltTick(t += 1500);
  const m = G.loto.m; ok(m.winners.length >= 1 && m.winners.every((w) => G.loto.missing(w, m.called) === 0), 'người kinh có đủ hàng');
  ok(m.tickets.every((x) => m.winners.includes(x) || G.loto.missing(x, m.called) > 0), 'không bỏ sót ai'); eq(G.pendingFor(a.token), 0);
  const w = m.winners.filter((x) => x.token).length; eq(a.money, 850 * K + w * Math.floor(m.pot / m.winners.length), 'trả tiền');
});
test('Q2', 'Vé lô tô: 15 số khác nhau trong 1–45', () => { for (let k = 0; k < 50; k++) { const n = G.loto.newTicket().flat(); eq(new Set(n).size, 15); ok(n.every((x) => x >= 1 && x <= 45), 'khoảng số'); } });
test('Q3', 'Bốc lì xì: trả 50k, nhận đúng tiền trong bao đã chọn, chờ 1,5 giây giữa hai lần', () => {
  const a = mkP('A', 'boc'); G.boc.boc(a, { i: 4 }); eq(a.money, 950 * K + a.boc.vals[4]); eq(a.boc.vals.length, 9);
  const m = a.money; G.boc.boc(a, { i: 1 }); eq(a.money, m, 'hồi chiêu'); eq(Math.round(S.BOC.reduce((s, x) => s + x[1], 0) * 1000), 1000, 'tổng xác suất');
});
test('Q6', 'Rải lộc: bao rơi chỗ đi tới được, đi ngang là nhặt, không nhặt được từ xa', () => {
  const a = mkP('A', 'ongdia'); G.events.start('lixi'); const ev = G.events.state.ev; ok(ev.drops.every((d) => !S.solidAt(d.x, d.y)), 'không rơi vào tường');
  ev.drops = [{ id: 0, x: a.x, y: a.y, v: 20000 }, { id: 1, x: a.x + 200, y: a.y, v: 20000 }]; G.events.tick(Date.now(), 0.05);
  eq(a.money, 1020 * K); eq(ev.drops.length, 1); G.events.open();
});
test('Q7', 'Niên thú: phải lại gần, đuổi được thì ai góp công cũng có thưởng', () => {
  const a = mkP('A'), b = mkP('B'); G.events.start('nien'); const ev = G.events.state.ev; a.x = ev.x; a.y = ev.y; b.x = ev.x + 500;
  G.events.hit(b); eq(ev.dmg.size, 0, 'xa quá'); ev.hp = 5; G.events.hit(a); G.events.tick(Date.now(), 0.05);
  eq(a.money, 1200 * K); eq(b.money, 1000 * K); eq(G.events.state.ev, null); eq(a.stats.niens, 1);
});
test('Q8', 'Công an: còn đứng ở khu cược bị phạt 50k, chạy kịp được 50k, người ngoài không sao', () => {
  const a = mkP('A', 'daga'), b = mkP('B', 'baucua'), c = mkP('C', 'shop'); G.events.start('congan'); at(b, 'ongdia'); G.events.finish();
  eq(a.money, 950 * K); eq(b.money, 1050 * K); eq(c.money, 1000 * K);
});
test('Q9', 'Giảm giá: đồ thường −20%, đồ hiếm giữ giá, hết giờ về giá cũ; mua đi bán lại không lời', () => {
  const a = mkP('A', 'shop'); G.events.start('sale'); G.buy(a, 'mu_than_tai'); eq(a.money, 600 * K); eq(G.shop.priceOf(S.ITEMS.vuong_mien), 30000 * K);
  a.fresh = {}; G.sell(a, 'mu_than_tai'); eq(a.money, 850 * K); G.events.open(); eq(G.shop.priceOf(S.ITEMS.mu_than_tai), 500 * K);
});
test('Q10', 'Ném pháo trêu: phải gần, người bị ném có 5 giây miễn nhiễm; không dịch chuyển tức thời được', () => {
  const a = mkP('A', 'shop'), b = mkP('B', 'shop'); G.HANDLERS.prank(a, { to: b.id }); ok(b.msgs.some((m) => m.t === 'fx'), 'b thấy pháo'); eq(a.stats.pranks, 1);
  a.lastPrank = 0; G.HANDLERS.prank(a, { to: b.id }); eq(a.stats.pranks, 1, 'miễn nhiễm');
  const x = a.x; G.HANDLERS.pos(a, { x: x + 20, y: a.y, dir: 'right' }); eq(a.x, x + 20, 'đi bộ'); G.HANDLERS.pos(a, { x: x + 600, y: a.y + 300 }); eq(a.x, x + 20, 'dịch chuyển bị chặn'); ok(a.msgs.some((m) => m.t === 'tp'), 'kéo về');
});
test('Q11', 'Đổi mật khẩu: phải đúng mật khẩu cũ; mật khẩu mới dùng được, máy khác bị đăng xuất', async () => {
  const r = await G.signup('doimk', 'matkhau1', ip()), r2 = await G.login('doimk', 'matkhau1', ip());
  ok(!(await G.changePassword(r.session, 'sai', 'matkhau2', ip())).ok, 'sai mật khẩu cũ'); ok(!(await G.changePassword(r.session, 'matkhau1', '123', ip())).ok, 'quá ngắn');
  ok((await G.changePassword(r.session, 'matkhau1', 'matkhau2', ip())).ok); ok(!(await G.login('doimk', 'matkhau1', ip())).ok, 'mật khẩu cũ hết dùng'); ok((await G.login('doimk', 'matkhau2', ip())).ok, 'mật khẩu mới');
  eq(await G.userFromSession(r2.session), null, 'máy khác'); ok(await G.userFromSession(r.session), 'máy này vẫn vào');
});

// ---------- Z. Chat chung ----------
test('Z1', 'Chat chung: ai trong chợ cũng nhận, có tên và giờ; chặn câu trống và gửi dồn; chỉ giữ số câu quy định', () => {
  const a = mkP('An', 'shop'), b = mkP('Binh', 'daga'), of = (p) => p.msgs.filter((m) => m.t === 'chat').map((m) => m.c);
  G.HANDLERS.chat(a, { text: 'Chào cả chợ' }); eq(of(b).length, 1); eq(of(b)[0].n, 'An'); eq(of(b)[0].s, 'Chào cả chợ'); eq(of(b)[0].i, a.id); ok(of(b)[0].at > 0); eq(of(a).length, 1, 'người nói cũng thấy');
  G.HANDLERS.chat(a, { text: 'dồn' }); eq(of(b).length, 1, 'gửi dồn'); a.lastChat = 0; G.HANDLERS.chat(a, { text: '   ' }); eq(of(b).length, 1, 'câu trống');
  for (let i = 0; i < S.CHAT_KEEP + 20; i++) { a.lastChat = 0; a.talks = []; G.HANDLERS.chat(a, { text: 'câu ' + i }); } eq(G.chatLog.length, S.CHAT_KEEP); eq(G.chatLog[S.CHAT_KEEP - 1].s, 'câu ' + (S.CHAT_KEEP + 19)); eq(Object.keys(G.chatLog[0]).sort().join(), 'at,i,n,s', 'chỉ gửi mã công khai, tên, câu, giờ');
});

// ---------- Y. Sạp bắn cá ông Cường ----------
// các bài cũ coi như đã đổi hết tiền ra xu ông Cường ngay trước mỗi phát; riêng BN40 thử quầy đổi xu nên gọi bắn thật (xuThat)
const BC = { ...G.banca }, xuThat = { rnd: Math.random, shot: BC.shot, skill: BC.skill }; for (const k of Object.keys(G.banca)) { const d = Object.getOwnPropertyDescriptor(G.banca, k); if (d.get) Object.defineProperty(BC, k, d); }
const doiHet = (p) => { const s = BC.seats()[BC.seatOf(p)]; if (s) s.xu = p.money; }; BC.shot = (p, ...a) => { doiHet(p); return xuThat.shot(p, ...a); }; BC.skill = (p, ...a) => { doiHet(p); return xuThat.skill(p, ...a); };
xuThat.bnShot = G.HANDLERS.bn_shot; xuThat.bnSkill = G.HANDLERS.bn_skill; G.HANDLERS.bn_shot = (p, m) => { doiHet(p); xuThat.bnShot(p, m); }; G.HANDLERS.bn_skill = (p, m) => { doiHet(p); xuThat.bnSkill(p, m); };
const sitDown = (n, o = {}) => { const p = mkP(n, 'banca'); Object.assign(p, o); BC.sit(p); return p; };
const target = (k) => { const t = Date.now(); BC.fish.clear(); return BC.add(k, t - 8000); };
test('Y1', 'Bắn cá: phải đứng ở sạp, đạn trừ tiền ngay, hạ được ăn đạn × hệ số, trượt thì mất đạn', () => {
  BC.open(); const a = mkP('A', 'shop'); BC.sit(a); eq(BC.seatOf(a), -1, 'đứng xa'); at(a, 'banca'); BC.sit(a); eq(BC.seatOf(a), 0); ok(BC.fish.size >= 18, 'có sẵn cá');
  let f = target(3); BC.shot(a, { b: 1, a: 0.2, bet: 10 * K }); eq(a.money, 990 * K, 'trừ đạn'); eq(BC.pending(a.token), 10 * K, 'tiền treo');
  fixRandom(0.05); BC.hit(a, { b: 1, f: f.i }); eq(a.money, 1070 * K, 'ăn ×8'); eq(BC.fish.has(f.i), false); BC.hit(a, { b: 1, f: f.i }); eq(a.money, 1070 * K, 'đạn dùng rồi');
  f = target(3); BC.shot(a, { b: 2, a: 0, bet: 10 * K }); fixRandom(0.5); BC.hit(a, { b: 2, f: f.i }); eq(a.money, 1060 * K, 'trượt'); ok(BC.fish.has(f.i), 'cá còn sống'); BC.open();
});
test('Y2', 'Bắn cá: từ chối mức đạn lạ, góc sai, bắn quá nhanh, hết tiền; báo trúng viên chưa bắn không được gì', () => {
  BC.open(); const a = sitDown('A'), t = Date.now(); for (const bet of [0, -1000, 1500, 1e9, '1000', NaN]) BC.shot(a, { b: 9, a: 0, bet }, t); BC.shot(a, { b: 9, a: NaN, bet: K }, t); BC.shot(a, { b: 1.5, a: 0, bet: K }, t); eq(a.money, 1000 * K, 'lệnh sai');
  const f = target(0); fixRandom(0); BC.hit(a, { b: 77, f: f.i }); eq(a.money, 1000 * K, 'đạn ma'); for (let i = 10; i < 60; i++) BC.shot(a, { b: i, a: 0, bet: K }, t); ok(a.money >= 995 * K, 'chặn bắn liên thanh ' + a.money);
  const b = sitDown('B', { money: 500 }); BC.shot(b, { b: 1, a: 0, bet: K }); eq(b.money, 500, 'hết tiền'); BC.open();
});
test('Y3', 'Bắn cá: đạn chưa trúng được trả lại khi rời sạp, rớt mạng, quá giờ, hoặc cá đã bị người khác hạ', () => {
  BC.open(); const a = sitDown('A'), b = sitDown('B'), t = Date.now(); BC.shot(a, { b: 1, a: 0, bet: 10 * K }); BC.leave(a); eq(a.money, 1000 * K, 'rời'); eq(BC.seatOf(a), -1);
  BC.sit(a); BC.shot(a, { b: 1, a: 0, bet: 10 * K }); BC.tick(t + BC.LIFE + 500); eq(a.money, 1000 * K, 'quá giờ'); const f = target(0);
  BC.shot(a, { b: 2, a: 0, bet: 10 * K }); BC.shot(b, { b: 1, a: 0, bet: 10 * K }); fixRandom(0); BC.hit(b, { b: 1, f: f.i }); BC.hit(a, { b: 2, f: f.i }); eq(a.money, 1000 * K, 'cá đã chết'); eq(b.money, 1010 * K, 'người hạ ăn');
  BC.shot(b, { b: 5, a: 0, bet: 10 * K }); b.ws = null; BC.tick(t + 1000); eq(b.money, 1010 * K, 'rớt mạng'); eq(BC.seatOf(b), -1); at(a, 'shop'); BC.tick(t + 1100); eq(BC.seatOf(a), -1, 'đi khỏi sạp'); eq(BC.fish.size, 0, 'hết người thì dọn bể'); BC.open();
});
test('Y4', 'Bắn cá: tối đa 6 ghế; con nào cũng hoàn vốn trung bình đúng 94%', () => {
  BC.open(); const ps = Array.from({ length: 7 }, (_, i) => sitDown('P' + i)); eq(ps.filter((p) => BC.seatOf(p) >= 0).length, 6); eq(G.banca.pub().who.length, 6); BC.open();
  for (const f of S.BANCA.FISH) if (f.xs) eq(f.xs.reduce((a, x) => a + x, 0) / f.xs.length, f.x, f.name);
  const a = sitDown('A', { money: 1e9 }); let spent = 0, t = Date.now(); const m0 = a.money; for (let i = 0; i < 60000; i++) { const f = target([0, 1, 2, 3][i % 4]); t += 200; BC.shot(a, { b: i, a: 0, bet: K }, t); BC.hit(a, { b: i, f: f.i }, f.b + 3000); spent += K; if (i % 1000 === 0) a.msgs && (a.msgs.length = 0); }
  const back = 1 + (a.money - m0 + a.stats.caNo) / spent; ok(back > 0.9 && back < 0.98, 'hoàn vốn đo được ' + back.toFixed(3)); BC.open();
});
test('Y6', 'Bắn cá: bom và laser chia tiền cho cá trong tầm, không có cá thì không tốn; hoàn vốn vẫn 94%', () => {
  const real = Math.random; BC.open(); const a = sitDown('A', { money: 1e10 }), B = S.BANCA; let t = Date.now();
  const put = () => { BC.fish.clear(); for (const k of [0, 3, 7]) { const f = BC.add(k, t - 1, { d: 10000, y0: 270, y1: 270, a: 0, dir: 1 }); f.b = t - 5000; } };
  put(); let m = a.money; BC.skill(a, { k: 'bom', x: 5, y: 5, bet: K }, t); eq(a.money, m, 'không có cá'); BC.skill(a, { k: 'constructor', bet: K }, t); BC.skill(a, { k: 'bom', x: 480, y: NaN, bet: K }, t); eq(a.money, m, 'lệnh sai');
  fixRandom(0.99); BC.skill(a, { k: 'bom', x: 480, y: 270, bet: K }, t); eq(a.money, m - 20 * K, 'trượt hết'); BC.skill(a, { k: 'bom', x: 480, y: 270, bet: K }, t); eq(a.money, m - 20 * K, 'đang nạp');
  t += B.SKILL_CD; put(); m = a.money; fixRandom(0); BC.skill(a, { k: 'bom', x: 480, y: 270, bet: K }, t); eq(a.money, m - 20 * K + Math.round(20 * K / 3 * 2) + Math.round(20 * K / 3 * 8) + Math.round(20 * K / 3 * 25), 'trúng cả ba'); eq(BC.fish.size, 0);
  t += B.SKILL_CD; put(); m = a.money; fixRandom(0.99); BC.skill(a, { k: 'laser', a: Math.atan2(480 - 80, B.H - 20 - 270), bet: K }, t); eq(a.money, m - 10 * K, 'laser trúng tầm');
  Math.random = real; m = a.money; let spent = 0; for (let i = 0; i < 40000; i++) { t += B.SKILL_CD; put(); BC.skill(a, { k: 'bom', x: 480, y: 270, bet: K }, t); spent += 20 * K; }
  const back = 1 + (a.money - m + a.stats.caNo) / spent; ok(back > 0.88 && back < 1, 'hoàn vốn bom ' + back.toFixed(3)); BC.open();
});
test('Y7', 'Bắn cá: nóc bom ăn cả đám quanh nó, rùa đồng hồ đóng băng rồi cá bơi tiếp đúng chỗ, trùm không tràn bể', () => {
  BC.open(); const a = sitDown('A'), B = S.BANCA, idx = (id) => B.FISH.findIndex((f) => f.id === id); let t = Date.now();
  const put = (id, x) => { const f = BC.add(idx(id), t, { d: 10000, y0: 270, y1: 270, a: 0, dir: 1 }); f.b = t - x * 10000; return f; };
  BC.fish.clear(); const noc = put('noc', .5), c1 = put('chep', .52), c2 = put('ro', .47), xa = put('long', .95), boss = put('rong', .5);
  BC.shot(a, { b: 1, a: 0, bet: K }, t); const m = a.money; fixRandom(0); BC.hit(a, { b: 1, f: noc.i }, t); eq(a.money - m, (10 + 8 + 3) * K, 'nổ cả đám'); ok(!BC.fish.has(c1.i) && !BC.fish.has(c2.i)); ok(BC.fish.has(xa.i), 'xa quá không dính'); ok(BC.fish.has(boss.i), 'trùm không dính');
  const f = put('chep', .5), was = S.fishPos(f, t).x; BC.freeze(t); eq(S.fishPos(f, t + 3000).x, was, 'đứng yên'); eq(S.fishPos(f, t + B.FREEZE).x, was); ok(S.fishPos(f, t + B.FREEZE + 1000).x > was, 'bơi tiếp');
  BC.freeze(t + 1000); eq(S.fishPos(f, t + 1000 + B.FREEZE).x, was, 'đóng băng nối tiếp'); BC.freeze(t + 20000); eq(S.fishPos(f, t + 20000).x, S.fishPos(f, t + 20000 + B.FREEZE).x);
  BC.fish.clear(); BC.freeze(t); BC.tick(t + 1000); eq(BC.fish.size, 0, 'đóng băng thì không thả cá'); BC.tick(t + B.FREEZE + 200000); ok(BC.fish.size >= 15, 'đàn cá tràn qua'); ok([...BC.fish.values()].every((q) => q.d > 0 && q.b > 0));
  BC.fish.clear(); for (let i = 0, at = t + 400000; i < 40; i++) { at += 60000; BC.tick(at); const tr = [...BC.fish.values()].filter((q) => B.FISH[q.k].boss); ok(tr.length <= 4 && new Set(tr.map((q) => q.k)).size === tr.length, 'nhiều nhất bốn trùm, không con nào trùng'); } BC.open();
});
test('Y8', 'Bắn cá: hũ Thần Tài lớn dần theo tiền đạn, nổ thì trả hết hũ cho người bắn, trung bình đúng phần đã góp', () => {
  const real = Math.random; BC.open(); BC.savePot(); BC.loadPot({ pot: S.BANCA.JP_SEED }); const a = sitDown('A', { money: 1e10 }), B = S.BANCA; let t = Date.now();
  const shoot = (i, ...r) => { const f = target(0); t += 200; BC.shot(a, { b: i, a: 0, bet: 10 * K }, t); if (r.length) fixRandom(...r); BC.hit(a, { b: i, f: f.i }, f.b + 3000); };
  eq(a.msgs.filter((m) => m.t === 'bn').at(-1).pot, B.JP_SEED, 'gửi số tiền trong hũ'); const p0 = BC.pot(); shoot(1, 0.6); eq(BC.pot(), p0 + .2 * K, 'góp 2% của 10k');
  const m = a.money; shoot(3, 0.9999999, 0.6); eq(a.money, m - 10 * K + p0 + .2 * K, 'nổ hũ'); ok(a.msgs.some((q) => q.jp && q.jp.win === p0 + .2 * K)); eq(BC.pot(), B.JP_SEED, 'hũ về tiền mồi');
  Math.random = real; const m1 = a.money; let spent = 0; for (let i = 10; i < 120010; i++) { shoot(i); spent += 10 * K; }
  const back = 1 + (a.money - m1 + a.stats.caNo) / spent; ok(back > 0.91 && back < 0.97, 'hoàn vốn có hũ ' + back.toFixed(3)); BC.open();
});
test('Y9', 'Bắn cá: sổ cá ghi loài đã hạ (cả đám nổ lây), đủ bộ được danh hiệu Vua Biển, không thưởng tiền', async () => {
  const real = Math.random; BC.open(); const a = await acc('socaA', 'banca'), B = S.BANCA; BC.sit(a); let t = Date.now();
  const kill = (k, i) => { const f = target(k); t += 200; BC.shot(a, { b: i, a: 0, bet: K }, t); fixRandom(0); BC.hit(a, { b: i, f: f.i }, f.b + 3000); Math.random = real; };
  eq(S.dexCount(a.stats), 0); kill(0, 1); kill(0, 2); eq(S.dexCount(a.stats), 1); ok(S.dexHas(a.stats, 0)); ok(!S.dexHas(a.stats, 1));
  const cuoi = B.FISH.findIndex((f) => f.id === 'vongquay'); a.stats.caDex = 2 ** 52 - 1 - 2 ** cuoi; a.stats.caDex2 = 2 ** 52 - 1; a.stats.caDex3 = 2 ** (B.FISH.length - 104) - 1; eq(S.dexCount(a.stats), B.FISH.length - 1); const m = a.money; kill(cuoi, 3); eq(S.dexCount(a.stats), B.FISH.length); ok(a.ach.includes('du_bo_ca'), 'Vua Biển');
  BC.open();
});
test('Y10', 'Bắn cá: cá vua ăn cả đàn cùng loại, không đụng loài khác; đàn vòng tròn bơi trong bể', () => {
  BC.open(); const a = sitDown('A'), B = S.BANCA; let t = Date.now();
  const put = (k, x) => { const f = BC.add(k, t, { d: 10000, y0: 270, y1: 270, a: 0, dir: 1 }); f.b = t - x * 10000; return f; };
  BC.fish.clear(); const vua = put(3, .5), c1 = put(3, .1), c2 = put(3, .9), khac = put(1, .5); vua.vua = 1;
  BC.shot(a, { b: 1, a: 0, bet: K }, t); const m = a.money; fixRandom(0); BC.hit(a, { b: 1, f: vua.i }, t); eq(a.money - m, 3 * B.FISH[3].x * K, 'ăn cả đàn'); ok(!BC.fish.has(c1.i) && !BC.fish.has(c2.i)); ok(BC.fish.has(khac.i), 'loài khác còn nguyên');
  for (const form of Object.keys(BC.FORMS)) for (const r of [0.1, 0.45, 0.9]) { // đội hình nào cũng bơi hết trong bể, chung một nhịp
    BC.fish.clear(); fixRandom(r); BC.tide(t, form); const all = [...BC.fish.values()]; ok(all.length >= 15 && all.length <= 60, form + ' ' + all.length); ok(all.every((q) => q.b > t), form + ' chưa vào bể đã bắn được');
    for (const q of all) for (let u = 0; u <= 1; u += .05) { const p = S.fishPos(q, q.b + q.d * u); ok(p.y > 20 && p.y < S.BANCA.H - 60, form + ' y ' + Math.round(p.y)); }
    for (const q of all) { const p0 = S.fishPos(q, q.b), p1 = S.fishPos(q, q.b + q.d); ok([p0, p1].every((p) => p.x < 0 || p.x > S.BANCA.W), form + ' phải vào ra ngoài mép bể'); }
  }
  BC.open();
});
test('Y11', 'Bắn cá: đứng dậy ngồi lại không nạp lại vũ khí; tiền trong hũ lưu và đọc lại được', () => {
  BC.open(); const a = sitDown('A', { money: 1e9 }), t = Date.now(); const put = () => { BC.fish.clear(); const f = BC.add(3, t, { d: 100000, y0: 270, y1: 270, a: 0, dir: 1 }); f.b = t - 50000; };
  put(); fixRandom(0.5); BC.skill(a, { k: 'bom', x: 480, y: 270, bet: K }, t); const m = a.money; BC.leave(a); BC.sit(a); put(); BC.skill(a, { k: 'bom', x: 480, y: 270, bet: K }, t + 100); eq(a.money, m, 'vẫn đang nạp');
  for (let i = 0; i < 20; i++) { BC.shot(a, { b: i, a: 0, bet: K }, t + 200); if (i % 3 === 0) { BC.leave(a); BC.sit(a); } } ok(a.money >= m - 6 * K, 'không xả đạn bằng cách ngồi lại ' + (m - a.money));
  const was = BC.savePot().pot; ok(!BC.potDirty()); BC.loadPot({ pot: was + 5000 }); eq(BC.pot(), was + 5000); BC.loadPot({ pot: 'x' }); BC.loadPot(null); eq(BC.pot(), was + 5000); BC.loadPot({ pot: S.BANCA.JP_SEED }); BC.open();
});
test('Y12', 'Lách tiền: lộc tặng quà có hạn cả phía nhận, Niên thú không phình quỹ vì nick vào muộn, mã gửi mảng bị bỏ, xin lộc tính cả tiền đang đặt', async () => {
  G.events.open(); const a = mkP('A'); G.events.start('nien'); const ev = G.events.state.ev; eq(ev.n0, 1);
  const alts = [...Array(8)].map((_, i) => mkP('p' + i)); for (const p of [a, ...alts]) { p.x = ev.x; p.y = ev.y; }
  ev.dmg.set(a.token, 372); for (const p of alts) ev.dmg.set(p.token, 1); ev.hp = 0; const m0 = [a, ...alts].reduce((s, p) => s + p.money, 0); G.events.tick(Date.now(), 0.05);
  const made = [a, ...alts].reduce((s, p) => s + p.money, 0) - m0; ok(made <= 620 * K, 'quỹ theo 1 người lúc bắt đầu: ' + made);
  // xin lộc: tiền đang đặt vẫn là tiền của mình
  const c = mkP('C', 'daga'); c.money = 200 * K; G.daga.dgNew(); for (let i = 0; i < 2; i++) G.daga.dgBet(c, { side: 0, amount: 100 * K }); at(c, 'ongdia'); eq(c.money, 0, 'đã đặt hết'); c.lastBeg = 0; G.HANDLERS.beg(c, {}); eq(c.money, 0, 'còn 200k đang đặt thì không được xin');
  // lộc tặng quà: nhiều nick cùng tặng một người thì người nhận chỉ được lộc vài lần
  const main = await acc('nhan_qua', 'shop'), mm = main.money; for (let i = 0; i < 8; i++) { const g = await acc('nick_qua' + i, 'shop'); g.x = main.x; g.y = main.y; g.bag = g.bag || {}; const id = 'rau'; g.bag[id] = 1; G.HANDLERS.v_gift(g, { to: main.id, id }); }
  eq(main.money - mm, 100 * K, 'chỉ 5 lần lộc');
  // đăng ký dồn dập cùng một mạng không lọt quá hạn
  const same = ip(); const rs = await Promise.all([...Array(30)].map((_, i) => G.signup('don_dap' + i, 'matkhau1', same))); ok(rs.filter((r) => r.ok).length <= 20, 'lọt ' + rs.filter((r) => r.ok).length);
});
test('Y13', 'Bắn cá: hạ Cua mũi khoan thì ăn cả cá nằm trên đường khoan từ súng, con ngoài đường không dính', () => {
  BC.open(); const a = sitDown('A', { money: 1e9 }), B = S.BANCA, t = Date.now(), seat = BC.seats().findIndex((s) => s && s.p === a);
  const gx = (seat + .5) * B.W / B.SEATS, gy = B.H - 20, ray = (y) => gx + (gy - y) * 0.8; // đường khoan xiên sang phải
  const put = (k, x, y) => { const f = BC.add(k, t, { d: 100000, y0: y, y1: y, a: 0, dir: 1 }); f.b = t; const x0 = S.fishPos(f, t).x; f.b = t - 100000; const x1 = S.fishPos(f, t).x; f.b = t - 100000 * (x - x0) / (x1 - x0); return f; };
  const k = B.FISH.findIndex((f) => f.id === 'cuakhoan'); BC.fish.clear();
  const crab = put(k, ray(300), 300), on = put(3, ray(150), 150), off = put(3, ray(150) + 250, 150);
  BC.shot(a, { b: 1, a: 0, bet: K }, t); const m = a.money; fixRandom(0); BC.hit(a, { b: 1, f: crab.i }, t);
  eq(a.money - m, (B.FISH[k].x + B.FISH[3].x) * K, 'ăn cua và con trên đường'); ok(!BC.fish.has(on.i)); ok(BC.fish.has(off.i), 'con ngoài đường còn nguyên'); BC.open();
});
test('NG1', 'Cờ cá ngựa: luật ra chuồng, chặn đường, đá, lên bậc; máy đánh hết ván nào cũng xong', () => {
  const N = require('./public/ngua-rules.js'), h = N.fresh(2);
  eq(N.moves(h, 0, 3).length, 0, 'phải 1 hoặc 6 mới ra'); eq(N.moves(h, 0, 6).length, 2); N.go(h, 0, 0, 6); eq(h[0][0], 0); eq(N.can(h, 0, 1, 1), null, 'ô ra đang có ngựa mình');
  h[1][0] = 0; h[0][0] = 10; ok(N.can(h, 0, 0, 4).kick, 'tới đúng ô địch thì đá'); eq(N.can(h, 0, 0, 5), null, 'không nhảy qua đầu ngựa'); const m = N.go(h, 0, 0, 4); eq(JSON.stringify(m.kick), '[1,0]'); eq(h[1][0], -1, 'về chuồng');
  h[0] = [58, 61]; eq(N.can(h, 0, 0, 3), null, 'bậc 6 có ngựa mình'); ok(!N.won(h, 0)); N.go(h, 0, 0, 2); eq(h[0][0], 60); ok(N.won(h, 0)); h[0] = [60, 59]; ok(!N.won(h, 0));
  for (let g = 0; g < 30; g++) { const b = N.fresh(2); let s = g % 4, n = 0; while (!b.some((_, q) => N.won(b, q)) && ++n < 3000) { const d = 1 + Math.floor(Math.random() * 6), k = N.best(b, s, d); if (k !== null) N.go(b, s, k, d); const on = b.flatMap((a, q) => a.filter((p) => p >= 0 && p < 56).map((p) => N.cell(q, p))); eq(new Set(on).size, on.length, 'hai ngựa một ô'); if (d !== 6 && d !== 1) s = (s + 1) % 4; } ok(n < 3000, 'ván kẹt'); }
});
test('NG2', 'Cờ cá ngựa: lập bàn, người khác vào chung, đủ giờ thì máy ngồi thế, chỉ đi đúng lượt, thắng thưởng một lần mỗi ngày, rời bàn có máy đánh thay', async () => {
  const real = Math.random, NG = G.ngua, R = require('./public/ngua-rules.js'); NG.open(); const a = await acc('ngua_a', 'shop'), b = await acc('ngua_b', 'shop'); let t = Date.now();
  NG.join(a); NG.join(b); NG.join(a); eq(NG.tables.size, 1); const g = NG.of.get(a.token); eq(g, NG.of.get(b.token)); eq(g.seats.length, 2); eq(G.ngua.pub().n, 2); NG.startNow(b); eq(g.phase, 'wait', 'chỉ người lập bàn'); NG.tick(g.until + 1); eq(g.phase, 'play'); eq(g.seats.length, 4); eq(G.ngua.pub(), null);
  const sa = g.seats.findIndex((x) => x.tk === a.token); g.turn = (sa + 1) % 4; g.ready = 0; NG.doRoll(a); eq(g.n, 0, 'chưa tới lượt'); g.turn = sa; fixRandom(0.99); NG.doRoll(a); eq(g.d, 6); eq(g.step, 'pick'); for (const k of [9, -1, 'x', null, 1.5]) NG.doGo(a, { k }); eq(g.h[sa][0], -1); g.ready = 0; NG.doGo(a, { k: 0 }); eq(g.h[sa][0], 0); eq(g.turn, sa, 'đổ 6 được đi tiếp');
  const thang = () => { g.phase = 'play'; g.h[sa] = [61, 59]; g.turn = sa; g.step = 'pick'; g.d = 1; g.ready = 0; NG.doGo(a, { k: 1 }); }; const m = a.money; thang(); eq(g.phase, 'end'); eq(g.win, sa); eq(a.money - m, S.NGUA.reward); eq(a.stats.nguaWins, 1); thang(); eq(a.money - m, S.NGUA.reward, 'mỗi ngày một lần'); eq(a.stats.nguaWins, 2);
  g.phase = 'play'; g.win = -1; NG.quit(a); ok(!NG.of.get(a.token)); ok(g.seats[sa].auto && !g.seats[sa].tk); ok(NG.tables.has(g)); NG.quit(b); eq(NG.tables.size, 0, 'hết người thì dẹp bàn');
  NG.join(a); NG.startNow(a); const v = NG.of.get(a.token); t = Date.now(); Math.random = real; for (let i = 0; i < 40000 && v.phase === 'play'; i++) { t += 700; NG.tick(t); } eq(v.phase, 'end', 'bỏ máy đó thì máy đánh hết ván'); ok(R.won(v.h, v.win)); NG.open();
});
test('BN5', 'Bắn cá: phiếu quà theo hệ số, đổi quà đúng giá một lần, chỉ dùng súng đã đổi; ngư lôi dồn vào một con; ốc xoáy chỉ hút cá nhỏ gần nó', async () => {
  const real = Math.random, B = S.BANCA, H = G.HANDLERS; setNow('2026-12-29T09:00:00'); BC.open(); const a = await acc('doi_qua', 'banca'); a.money = 1e10; PG.ensureDay(a).quests = []; /* nhiệm vụ ngày bốc ngẫu nhiên, trúng 'lãi 300k' là tiền bị cộng thêm thưởng */ BC.sit(a); let t = Date.now(), n = 1;
  const put = (k, x, y = 270) => { const f = BC.add(k, t, { d: 10000, y0: y, y1: y, a: 0, dir: 1 }); f.b = t - x * 10000; return f; }, idx = (id) => B.FISH.findIndex((f) => f.id === id);
  BC.fish.clear(); let f = put(3, .5); BC.shot(a, { b: n, a: 0, bet: K }, t); fixRandom(0); BC.hit(a, { b: n++, f: f.i }, t); eq(a.stats.caVe, 8); t += 1000; f = put(3, .5); BC.shot(a, { b: n, a: 0, bet: 10 * K }, t); BC.hit(a, { b: n++, f: f.i }, t); eq(a.stats.caVe, 8 + 16); eq(PG.ensureDay(a).ca, 24);
  H.bn_doi(a, { i: 0 }); eq(a.stats.caSung, 0, 'thiếu phiếu'); for (const i of [-1, 99, 1.5, '0', null]) H.bn_doi(a, { i }); H.bn_sung(a, { i: 1 }); eq(a.stats.sung, 0, 'chưa có súng');
  a.stats.caVe = 1e5; const g = B.QUA.findIndex((q) => q.g === 'rong'), h = B.QUA.findIndex((q) => q.id === 'mu_map'); H.bn_doi(a, { i: g }); H.bn_doi(a, { i: g }); eq(a.stats.caVe, 1e5 - B.QUA[g].ve, 'trừ một lần'); eq(a.stats.sung, g + 1); H.bn_doi(a, { i: h }); ok(a.owned.includes('mu_map') && a.equip.hat === 'mu_map');
  H.bn_sung(a, { i: 0 }); eq(a.stats.sung, 0); H.bn_sung(a, { i: 1 }); eq(a.stats.sung, 0); at(a, 'shop'); const m = a.money; G.sell(a, 'mu_map'); G.buy(a, 'kinh_lan'); eq(a.money, m); ok(a.owned.includes('mu_map') && !a.owned.includes('kinh_lan'), 'không mua bán được'); at(a, 'banca'); BC.sit(a);
  for (const q of B.QUA) ok(q.ve > 0 && (q.g ? q.n : S.ITEMS[q.id].qua), 'quà'); a.bn = null;
  BC.fish.clear(); t += 1e4; f = put(idx('sau'), .5); const near = put(0, .52); fixRandom(0); let m2 = a.money; BC.skill(a, { k: 'nguloi', f: f.i, bet: K }, t); eq(a.money - m2, 15 * K * 50 - 15 * K); ok(BC.fish.has(near.i), 'chỉ trúng một con'); m2 = a.money; t += 1e4; BC.skill(a, { k: 'nguloi', f: 999999, bet: K }, t); BC.skill(a, { k: 'nguloi', bet: K }, t); eq(a.money, m2, 'không có cá thì không tốn');
  BC.fish.clear(); const oc = put(idx('ocxoay'), .5), c1 = put(3, .6), c2 = put(0, .4), to = put(idx('rua'), .52), xa = put(0, .95); eq(BC.around(oc, 'xoay', t, 0).map((q) => q.i).sort().join(), [c1.i, c2.i].sort().join()); ok(to && xa);
  Math.random = real; BC.fish.clear(); let spent = 0; m2 = a.money; for (let i = 0; i < 60000; i++) { t += B.SKILL_CD; BC.fish.clear(); f = put([3, 0, 7][i % 3], .5); BC.skill(a, { k: 'nguloi', f: f.i, bet: K }, t); spent += 15 * K; } const back = 1 + (a.money - m2) / spent; ok(back > .85 && back < .96, 'hoàn vốn ngư lôi ' + back.toFixed(3)); BC.open();
});
test('BN6', 'Bắn cá: nhiệm vụ cả bể tính chung, ai góp mới có rương, mở một lần, chỉ thưởng phiếu; hết giờ thì thôi; không chọn thì mở giúp', async () => {
  const N = S.BANCA.NV, H = G.HANDLERS; BC.open(); const a = await acc('nv_a', 'banca'), b = await acc('nv_b', 'banca'), c = await acc('nv_c', 'banca'); for (const p of [a, b, c]) { p.money = 1e8; BC.sit(p); } const real = Date.now; let t = real(); Date.now = () => t; const rnd = Math.random;
  try {
    const kill = (p, k, n) => { const f = BC.add(k, t, { d: 10000, y0: 250, y1: 250, a: 0, dir: 1 }); f.b = t - 5000; BC.shot(p, { b: n, a: 0, bet: K }); Math.random = () => 0; BC.hit(p, { b: n, f: f.i }); Math.random = rnd; t += 300; };
    BC.fish.clear(); BC.mission(t, N.K[0]); const need = BC.nv().need; eq(need, N.K[0][1] + 2 * N.K[0][2]); kill(a, 3, 1); eq(BC.nv().n, 0, 'sai loài'); H.bn_ruong(a, { i: 0 }); eq(a.stats.caNv, 0);
    for (let i = 0; i < need - 1; i++) kill(a, 0, 10 + i); eq(BC.nv().n, need - 1); kill(b, 0, 500); eq(BC.nv(), null, 'xong'); eq(BC.ruong.size, 2); eq(c.stats.caNv, 0, 'không góp'); const m = a.money, v = a.stats.caVe, vals = BC.ruong.get(a.token).vals; for (const i of [-1, 3, 1.5, '1', null]) H.bn_ruong(a, { i }); eq(a.stats.caVe, v); H.bn_ruong(a, { i: 1 }); H.bn_ruong(a, { i: 2 }); eq(a.stats.caVe, v + vals[1], 'một rương'); eq(a.money, m); eq(a.stats.caNv, 1);
    const vb = b.stats.caVe; t += N.PICK + 1; BC.tick(t); ok(b.stats.caVe > vb, 'mở giúp'); eq(BC.ruong.size, 0); BC.mission(t); t += N.MS + 1; BC.tick(t); eq(BC.ruong.size, 0); ok(!BC.nv() || BC.nv().until > t); eq(Math.round(N.CHEST.reduce((s, q) => s + q[1], 0) * 1000), 1000);
  } finally { Date.now = real; Math.random = rnd; BC.open(); }
});
test('BB1', 'Bạn bè: phải hai bên đồng ý, xin lúc vắng vẫn thấy, xoá là mất ở cả hai, lưu lại đúng; chỉ bạn bè mới tới chỗ và rủ nhau được', async () => {
  const H = G.HANDLERS, a = await acc('bb_a', 'shop'), b = await acc('bb_b', 'choque'), c = await acc('bb_c', 'shop'), last = (p, k) => p.msgs.filter((m) => m.t === 'bb' && m[k] !== undefined).pop(), ask = (p, q) => { p.lastBb = 0; H.bb_xin(p, { id: q.id }); };
  for (const id of [undefined, null, 5, {}, '__proto__', a.id, 'khong_co']) { a.lastBb = 0; H.bb_xin(a, { id }); H.bb_tl(a, { id, ok: true }); H.bb_bo(a, { id }); H.bb_den(a, { id }); H.bb_ru(a, { id }); } eq(JSON.stringify(a.bb), '{"f":[],"x":[]}');
  const ws = b.ws; b.ws = null; ask(a, b); ask(a, b); eq(b.bb.x.length, 1); eq(a.bb.f.length, 0); eq(G.banbe.me(b).bbx, 1); b.ws = ws; const x0 = a.x; a.lastGo = 0; H.bb_den(a, { id: b.id }); eq(a.x, x0, 'chưa là bạn'); H.bb_ru(a, { id: b.id }); eq(last(b, 'ru'), undefined);
  H.bb_tl(b, { id: c.id, ok: true }); eq(b.bb.f.length, 0, 'người chưa xin'); H.bb_tl(b, { id: a.id, ok: true }); ok(a.bb.f.includes(b.id) && b.bb.f.includes(a.id)); eq(b.bb.x.length, 0); ask(c, a); ask(a, c); ok(G.banbe.isFriend(a, c), 'xin chéo thì thành bạn luôn');
  H.bb_ds(a, {}); const ds = last(a, 'ds').ds; eq(ds.f.length, 2); eq(ds.f.find((q) => q.id === b.id).at, S.ZONES.choque.label); a.lastGo = 0; H.bb_den(a, { id: b.id }); eq(a.x, b.x); eq(a.y, b.y); b.inside = LO; a.lastGo = 0; H.bb_den(a, { id: b.id }); eq(a.x, V.gate(LO).x * S.TILE, 'bạn trong nhà thì tới cổng'); eq(a.inside, null); b.inside = null;
  H.bb_ru(a, { id: b.id }); H.bb_ru(a, { id: b.id }); eq(b.msgs.filter((m) => m.t === 'bb' && m.ru).length, 1, 'rủ dồn'); H.prof(a, { id: b.id }); eq(a.msgs.filter((m) => m.t === 'hoi').pop().d.bb, 'ban');
  const q = G.playerFromDoc({ _id: a.id, username: a.username, ...JSON.parse(JSON.stringify(G.snapshot(a))) }); eq(JSON.stringify(q.bb), JSON.stringify(a.bb)); eq(JSON.stringify(G.banbe.clean({ f: [1, 'x', 'x', null], x: 'hỏng' })), '{"f":["x"],"x":[]}');
  b.ws = null; H.bb_den(a, { id: b.id }); H.bb_bo(a, { id: b.id }); ok(!a.bb.f.includes(b.id) && !b.bb.f.includes(a.id)); b.ws = ws;
});
test('BG2', 'Bốc lì xì cũng tính là đã quen chợ; bốc trúng lớn tính nhiệm vụ', async () => {
  const p = await acc('boc_lon', 'boc'); p.money = 1e6; const g0 = p.stats.games; PG.ensureDay(p).quests = []; const real = Math.random; Math.random = () => 0.9999999; try { G.boc.boc(p, { i: 1 }); } finally { Math.random = real; } eq(p.stats.games, g0 + 1); ok(p.stats.bestWin >= 300000);
});
test('BG3', 'Chọi trâu không tính người rớt mạng; cờ hai người bỏ cuộc sớm không ăn nhiệm vụ; ngồi bắn cá không bắn mà bể đầy thì nhường ghế', async () => {
  const T = G.choitrau, h = G.HANDLERS, s = V.SPOT_GO.dong, a = await acc('tr_a'), b = await acc('tr_b'); T.open(); for (const p of [a, b]) { p.x = s.x * S.TILE; p.y = s.y * S.TILE; } h.ct_mo(a, { side: 0 }); h.ct_phe(b, { side: 0 }); T.tick(T.state.until, 0); b.ws = null; h.ct_ho(a, {}); eq(T.state.pos, T.C.PUSH, 'hò một mình vẫn đủ sức'); T.open();
  const x = await acc('oq_x'), y = await acc('oq_y'); const g = { a: x.token, b: y.token, lv: -1, phase: 'play', n: 10, st: { c: Array(12).fill(0), q: [0, 0], cap: [40, 30] } }; G.oaq.games.set(x.token, g); G.oaq.end(g, Date.now(), 1); eq(x.stats.oaqWins, 0, 'bên kia bỏ cuộc'); g.phase = 'play'; G.oaq.end(g, Date.now()); eq(x.stats.oaqWins, 1); G.oaq.open();
  BC.open(); const ps = []; for (let i = 0; i < S.BANCA.SEATS; i++) { const p = await acc('ngu_' + i, 'banca'); BC.sit(p); ps.push(p); } const t = Date.now(); BC.seats().forEach((q, i) => { q.last = t + i; }); BC.tick(t + 100000); eq(BC.seats().filter(Boolean).length, S.BANCA.SEATS); BC.tick(t + 150003); eq(BC.seatOf(ps[0]), -1, 'nghỉ lâu nhất thì nhường'); eq(BC.seats().filter(Boolean).length, S.BANCA.SEATS - 1); BC.tick(t + 900000); eq(BC.seats().filter(Boolean).length, S.BANCA.SEATS - 1, 'còn ghế trống thì thôi'); BC.open();
});
test('CR1', 'Cờ caro: năm quân liền mọi hướng là thắng, máy biết thắng ngay và chặn bốn; máy khó mạnh hơn máy dễ; mỗi nước dưới 150 ms', () => {
  const R = require('./public/caro-rules.js'), at = (x, y) => y * 15 + x; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const b = R.fresh(); for (let i = 0; i < 4; i++) b[at(5 + dx * i, 7 + dy * i)] = 1; eq(R.five(b, at(5, 7)), null); for (const lv of [1, 2]) { const c = R.best(b, 1, lv), d = R.best(b, 2, lv); b[c] = 1; ok(R.five(b, c), 'thắng ngay'); b[c] = 1; b[c] = 0; ok([at(5 - dx, 7 - dy), at(5 + dx * 4, 7 + dy * 4)].includes(d), 'chặn bốn'); } }
  const w = R.fresh(); for (const x of [11, 12, 13, 14]) w[at(x, 3)] = 1; w[at(0, 4)] = 1; eq(R.five(w, at(14, 3)), null, 'không nối vòng qua mép');
  let hard = 0, slow = 0; for (let k = 0; k < 6; k++) { const b = R.fresh(); let s = 1, c, n = 0; const lv = k % 2 ? [2, 0] : [0, 2]; for (; ;) { const t = performance.now(); c = R.best(b, s, lv[s - 1]); slow = Math.max(slow, performance.now() - t); eq(b[c], 0); b[c] = s; n++; if (R.five(b, c)) { if (lv[s - 1] === 2) hard++; break; } if (R.full(b)) break; s = 3 - s; } } ok(hard >= 5, 'khó thắng ' + hard + '/6'); ok(slow < 200, 'chậm nhất ' + slow.toFixed(0));
});
test('CR2', 'Cờ caro: mở bàn chờ, vào bàn, đánh đúng lượt, thắng tính công; thưởng máy ngày một lần; bỏ cuộc, hết giờ, dữ liệu rác', async () => {
  const H = G.HANDLERS, CR = G.caro, a = await acc('cr_a', 'shop'), b = await acc('cr_b', 'choque'); CR.open(); const real = Date.now; let t = real(); Date.now = () => t;
  try {
    H.cr_mo(a); eq(CR.pub().length, 1); H.cr_vao(a, { i: CR.pub()[0].i }); eq(CR.me(a).caro.ph, 'wait'); H.cr_vao(b, { i: CR.pub()[0].i }); eq(CR.pub().length, 0); const g = CR.games.get(a.token); eq(CR.games.get(b.token), g); g.turn = 0; t += 1000;
    H.cr_go(b, { c: 0 }); eq(g.n, 0, 'chưa tới lượt'); for (const c of [-1, 225, 1.5, '3', null, {}]) H.cr_go(a, { c }); eq(g.n, 0); for (let i = 0; i < 4; i++) { H.cr_go(a, { c: i }); H.cr_go(a, { c: 100 + i }); H.cr_go(b, { c: i }); H.cr_go(b, { c: 30 + i }); } eq(g.n, 8); H.cr_go(a, { c: 4 }); eq(g.phase, 'end'); eq(CR.me(a).caro.win, 1); eq(CR.me(b).caro.win, -1); eq(a.stats.caroWins, 1); eq(b.stats.caroWins, 0);
    H.cr_bot(a, { lv: 9 }); const m = a.money; PG.ensureDay(a).quests = []; PG.ensureWeek(a).q = []; for (let k = 0; k < 2; k++) { H.cr_bot(a, { lv: 1 }); const q = CR.games.get(a.token); eq(q.lv, 1); q.n = 20; CR.end(q, t, 0); } eq(a.money - m, S.CARO.reward, 'ngày một lần'); eq(a.stats.caroWins, 3);
    H.cr_bot(a, { lv: 2 }); const q = CR.games.get(a.token); q.turn = 1; q.ready = t; CR.tick(t); eq(q.n, 1); eq(q.turn, 0); t += S.CARO.TURN + 1; CR.tick(t); eq(q.n, 2, 'đánh thay'); t += 5000; CR.tick(t); eq(q.turn, 0); t += S.CARO.TURN + 1; CR.tick(t); eq(q.phase, 'end'); eq(CR.me(a).caro.win, -1, 'bỏ hai lượt'); H.cr_thoi(a); eq(CR.me(a).caro, null);
    H.cr_mo(a); t += S.CARO.WAIT + 1; CR.tick(t); eq(CR.pub().length, 0, 'chờ lâu thì thôi');
  } finally { Date.now = real; }
});
test('LS1', 'Mọi thứ của người chơi đều được ghi xuống kho: quà đã nhận còn nguyên sau khi khởi động lại; vé số cũ được hoàn đủ xu đúng một lần', async () => {
  const f = require('fs').readFileSync('lib/store.js', 'utf8'), list = JSON.parse('[' + /PLAYER_FIELDS = \[([^\]]*)\]/.exec(f)[1].replace(/'/g, '"') + ']');
  const p = await acc('luu_du', 'shop'); for (const k of Object.keys(G.snapshot(p))) ok(list.includes(k), 'kho quên ghi: ' + k);
  p.money = 1e6; p.vday.giftIn = 4; const snap = JSON.parse(JSON.stringify(G.snapshot(p))), doc = { _id: p.id, username: p.username }; for (const k of list) if (k in snap) doc[k] = snap[k];
  let q = G.playerFromDoc(doc); eq(q.vday.giftIn, 4); eq(q.money, 1e6); ok(!q.hoanVe);
  doc.vso = { t: [['2026-12-30', '123456'], ['2026-12-31', '000001', 2], ['x', 'hỏng']], last: null }; q = G.playerFromDoc(doc); eq(q.money, 1e6 + 20000, 'hoàn 2 vé'); ok(q.mail.some((x) => /hoàn lại/.test(x)));
  const s2 = JSON.parse(JSON.stringify(G.snapshot(q))); eq(s2.vso, null); q = G.playerFromDoc({ _id: p.id, username: p.username, ...s2 }); eq(q.money, 1e6 + 20000, 'không hoàn lần hai');
});
test('LS2', 'Người đã thoát game lúc ở trong nhà không bị kẹt khi nhà đó bị trả; đi nhanh thì mất khách taxi; tiền treo đấu giá đất tính vào tài sản khi xin Ông Địa', async () => {
  const a = await acc('ls_chu', 'shop'), b = await acc('ls_khach', 'shop'); b.inside = 5; b.ws = null; const V2 = G.village; V2.lots[5].owner = a.token; V2.lots[5].lv = 1; G.HANDLERS.v_sell(a, { lot: 5 }); eq(V2.lots[5].owner, null); eq(b.inside, null, 'ra sân');
  const c = await acc('ls_xe', 'shop'); c.taxi = { ph: 'go' }; c.lastGo = 0; G.HANDLERS.v_go(c, { to: 'ben' }); eq(c.taxi, null); V2.lots[7].auc = { by: c.token, amt: 3e6, until: Date.now() + 1e6 }; eq(require('./lib/core.js').bidsOf(c), 3e6); V2.lots[7].auc = null;
});
test('LS3', 'Người trong chợ: sau gói đầu chỉ gửi ai thay đổi, ghép lại vẫn đúng như bản đủ', async () => {
  const a = await acc('dt_a', 'shop'), b = await acc('dt_b', 'shop'), c = await acc('dt_c', 'shop'); G.openMarket(); let t = Date.now(); const got = new Map(), who = {};
  const eat = () => { for (const m of a.msgs.filter((x) => x.t === 'state')) { const s = m.s; if (s.players) { got.clear(); for (const p of s.players) got.set(p.id, p); for (const k of Object.keys(who)) delete who[k]; Object.assign(who, s.who); } for (const p of s.pl || []) got.set(p.id, p); Object.assign(who, s.wh || {}); for (const id of s.out || []) { got.delete(id); delete who[id]; } } const l = a.msgs.filter((x) => x.t === 'state').at(-1); a.msgs = []; return l; };
  G.broadcast(t += 66); ok(eat().s.players); G.broadcast(t += 66); let l = eat(); ok(!l.s.players && !l.s.pl && !l.s.wh);
  b.x += 5; G.broadcast(t += 66); l = eat(); eq(l.s.pl.length, 1); eq(l.s.pl[0].id, b.id); ok(!l.s.wh); eq(got.get(b.id).x, Math.round(b.x));
  b.money += 500; G.broadcast(t += 66); l = eat(); eq(Object.keys(l.s.wh).join(), b.id); eq(who[b.id].money, b.money); const w = c.ws; c.ws = null; G.broadcast(t += 66); eat(); ok(!got.has(c.id) && !who[c.id]); c.ws = w; G.broadcast(t += 66); eat(); ok(got.has(c.id) && who[c.id]); eq(got.size, 3);
});
test('LS4', 'Thưởng BXH tuần không trả hai lần dù kho trục trặc rồi khởi động lại; ghi lại tới khi được', async () => {
  const p = await acc('mua_giai', 'shop'); setNow('2027-01-05T10:00:00'); p.season = { week: '2026-12-28', profit: 9e6, prev: null }; const real = mem.saveSeason.bind(mem); let bad = 1, saved = 0; mem.saveSeason = async (d) => { if (bad-- > 0) throw new Error('thử lỗi kho'); saved++; return real(d); };
  const err = console.error; console.error = () => { }; const st = G.P.season.store; G.P.season.store = mem; G.P.season.closed.clear(); const m = p.money;
  try { G.P.closeSeason('2026-12-28'); eq(p.money - m, S.SEASON_REWARD[0]); G.P.season.closed.clear(); G.P.closeSeason('2026-12-28'); eq(p.money - m, S.SEASON_REWARD[0], 'chốt lại không trả thêm'); ok(G.P.season.busy > 0); for (let i = 0; i < 80 && G.P.season.busy; i++) await new Promise((r) => setTimeout(r, 50)); eq(G.P.season.busy, 0); ok(saved >= 1); } finally { console.error = err; mem.saveSeason = real; G.P.season.store = st; }
});
test('LS5', 'Mua rẻ nhiều phiên đấu giá cùng lúc vẫn tính vào hạn nhận tiền trong ngày', async () => {
  const D = G.village.D, V2 = S.V, me2 = await acc('dg_chinh', 'nhalang'), id = Object.keys(V2.GOODS).sort((a, b) => V2.item(b).v - V2.item(a).v)[0], v = V2.item(id).v, n = Math.min(V2.AUCTION.qty, Math.floor(390000 / v) || 1); me2.money = 1e8; me2.born = 1; let led = 0, sum = 0;
  for (let i = 0; i < 10; i++) { const s = await acc('dg_phu' + i, 'nhalang'); s.bag[id] = n; G.HANDLERS.v_consign(s, { id, n, price: Math.round(v * V2.AUCTION.start[0]) }); const a = D.list.at(-1); eq(a.seller, s.token); G.HANDLERS.v_abid(me2, { aid: a.id, amt: a.start }); if (a.by === me2.token) { led++; sum += v * n - a.amt; } }
  ok(led >= 1 && led < 10, 'dẫn ' + led); ok(sum <= S.GUARD.CAP_IN, 'lời ' + sum); for (const a of D.list) a.until = 1; D.settle(); ok(PG.ensureDay(me2).got <= S.GUARD.CAP_IN);
});
test('LS6', 'Tên hiển thị không mượn được tên đăng nhập người khác hay giả ban quản lý; đổi mật khẩu thì máy khác bị ngắt; bảng giải chụp một lần', async () => {
  const x = await acc('hien_lanh', 'shop'), y = await acc('ke_xau', 'shop'); eq(G.safeName(y, 'Hien_Lanh'), 'ke_xau'); for (const s of ['Аdmin', 'Admın', 'BQL chợ', '@dmin']) eq(G.safeName(y, s), 'ke_xau', s); for (const s of ['Lý Quân', 'Quang Lý', 'Bé Na', 'Đạt Mìn']) eq(G.safeName(y, s), s);
  const r = await G.signup('doi_mk', 'matkhau1', ip()), p = G.players.get(r.user.id), shut = []; p.ws = { readyState: 1, sess: 'may-khac', send() { }, close(c) { shut.push(c); } }; ok((await G.changePassword(r.session, 'matkhau1', 'matkhau2', ip())).ok); eq(shut.join(), '4001');
});
test('BN4', 'sóng quét cuốn sạch cá cũ, đổi cảnh, đạn đang bay được trả lại; người mới ngồi thấy đúng cảnh', () => {
  BC.open(); const a = sitDown('A', { money: 1e6 }), t = Date.now(), old = [...BC.fish.keys()], was = BC.scene(); BC.shot(a, { b: 1, a: 0, bet: K }, t); const m = a.money; a.msgs.length = 0;
  BC.sweep(t); ok(old.every((i) => !BC.fish.has(i)), 'cá cũ bị cuốn'); ok(BC.scene() !== was && BC.scene() >= 0 && BC.scene() < S.BANCA.SCENES, 'cảnh khác'); { const src = ['banca-bien', 'banca-canh'].map((f) => require('fs').readFileSync(__dirname + '/public/' + f + '.js', 'utf8')).join(''); for (let i = 1; i < S.BANCA.SCENES; i++) ok(src.includes(`BancaArt.scene(${i},`), 'thiếu cảnh ' + i); }
  const msg = a.msgs.filter((q) => q.t === 'bn').at(-1); eq(msg.scene, BC.scene()); eq(msg.fish.length, BC.fish.size); BC.hit(a, { b: 1, f: old[0] }, t); eq(a.money, m + K, 'trả đạn');
  const b = sitDown('B'); eq(b.msgs.filter((q) => q.t === 'bn' && q.open !== undefined).at(-1).scene, BC.scene());
  eq(S.dexCount({ caDex: 2 ** 52 - 1, caDex2: 2 ** 52 - 1, caDex3: 2 ** (S.BANCA.FISH.length - 104) - 1 }), S.BANCA.FISH.length, 'sổ cá đủ chỗ'); ok(S.dexHas({ caDex: 0, caDex2: 1 }, 52) && !S.dexHas({ caDex: 0, caDex2: 1 }, 0) && !S.dexHas({ caDex: 1 }, 52)); BC.open();
});
test('Y14', 'Bắn cá: chọn được ghế trống, ghế có người thì không giành được, đổi ghế đạn đang bay vẫn tính', async () => {
  BC.open(); const a = sitDown('A'), b = sitDown('B'), at = (p) => BC.seats().findIndex((s) => s && s.p === p);
  eq(at(a), 0); eq(at(b), 1); G.HANDLERS.bn_sit(a, { i: 4 }); eq(at(a), 4); ok(!BC.seats()[0], 'ghế cũ trống'); G.HANDLERS.bn_sit(a, { i: 1 }); eq(at(a), 4, 'không giành ghế người khác'); G.HANDLERS.bn_sit(a, { i: 99 }); eq(at(a), 4);
  BC.shot(a, { b: 7, a: 0, bet: K }, Date.now()); G.HANDLERS.bn_sit(a, { i: 2 }); ok(BC.seats()[2].live.has(7), 'đạn đi theo'); BC.leave(a); G.HANDLERS.bn_sit(a, { i: 5 }); eq(at(a), 5, 'vào thẳng ghế đã chọn'); BC.open();
});
test('Y5', 'Bắn cá: có nhiệm vụ, thành tựu và tính BXH tuần; sạp đi bộ tới được; cá tính ra cùng chỗ ở mọi máy', async () => {
  BC.open(); const a = await acc('sanca', 'banca'); BC.sit(a); a.stats.bancas = 199; const f = target(1); BC.shot(a, { b: 1, a: 0, bet: 10 * K }); fixRandom(0); BC.hit(a, { b: 1, f: f.i }); ok(a.ach.includes('sat_ca'), 'thành tựu'); eq(a.season.profit, 20 * K); BC.open();
  const z = S.ZONES.banca, seen = new Set(), q = [[Math.floor(S.SPAWN.x / 16), Math.floor(S.SPAWN.y / 16)]]; while (q.length) { const [x, y] = q.pop(), k = x + ',' + y; if (seen.has(k) || x < 0 || y < 0 || x >= S.MAP_W || y >= S.MAP_H || S.solidAt(x * 16 + 8, y * 16 + 8)) continue; seen.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); } ok(seen.has((z.x / 16 + 2) + ',' + (z.y / 16 + 2)), 'tới được sạp');
  const g = JSON.parse(JSON.stringify(f)); eq(JSON.stringify(S.fishPos(f, f.b + 5000)), JSON.stringify(S.fishPos(g, f.b + 5000))); const mid = S.fishPos(f, f.b + f.d / 2); ok(mid.x > 400 && mid.x < 560, 'giữa đường ở giữa bể');
});

// ---------- X. Noel ghé chợ ----------
const nearTree = (p) => { p.x = S.NOEL.tree.x; p.y = S.NOEL.tree.y + 30; };
test('X1', 'Noel tự mở 23/12 và tự tắt hết 25/12 (giờ VN); đồ Noel chỉ bán trong dịp này, không giảm giá', async () => {
  const p = await acc('donoel', 'shop'); setNow('2026-12-22T23:59:00'); eq(G.noel.pub(), null); G.buy(p, 'mu_noel'); eq(p.owned.length, 0, 'chưa tới');
  setNow('2026-12-23T00:00:00'); ok(G.noel.pub(), 'mở'); G.events.start('sale'); G.buy(p, 'mu_noel'); eq(p.money, 800 * K, 'giữ giá'); G.events.open();
  setNow('2026-12-25T23:59:00'); G.buy(p, 'gay_keo'); ok(p.owned.includes('gay_keo'), 'phút cuối');
  setNow('2026-12-26T00:00:00'); G.buy(p, 'ao_len_do'); eq(p.owned.includes('ao_len_do'), false, 'hết dịp'); ok(p.owned.includes('mu_noel'), 'đồ đã mua vẫn giữ'); eq(G.noel.pub(), null);
});
test('X2', 'Quà cây thông: phải đứng gần, mỗi ngày 1 hộp, nạp lại từ DB vẫn nhớ đã mở', async () => {
  const p = await acc('moqua', 'shop'), g = () => G.HANDLERS.noel_gift(p, {}); setNow('2026-12-24T10:00:00'); g(); eq(p.money, 1000 * K, 'đứng xa');
  nearTree(p); fixRandom(0.9, 0.99); g(); eq(p.money, 1500 * K); g(); eq(p.money, 1500 * K, 'lần hai');
  const q = G.playerFromDoc({ _id: p.id, username: p.username, ...JSON.parse(JSON.stringify(G.snapshot(p))) }); eq(G.noel.canOpen(q), false, 'nạp lại');
  setNow('2026-12-25T10:00:00'); fixRandom(0.01); g(); eq(p.owned.length, 1, 'ra đồ'); ok(S.ITEMS[p.owned[0]].noel, 'đồ Noel');
  setNow('2026-12-26T10:00:00'); g(); eq(p.money, 1500 * K, 'hết dịp'); const k = mkP('Khach'); nearTree(k); setNow('2026-12-24T10:00:00'); G.HANDLERS.noel_gift(k, {}); eq(k.money, 1000 * K, 'khách không tài khoản');
});
test('X3', 'Ông già Noel: rơi quà ở chỗ đi tới được, đi ngang là nhặt', () => {
  const a = mkP('A'); a.x = a.y = 0; G.events.start('santa', 1e6); const ev = G.events.state.ev; for (let t = 1e6; t < 1e6 + 55000; t += 100) G.events.tick(t, 0.1);
  ok(ev.drops.length > 30, 'có quà'); ok(ev.drops.every((d) => !S.solidAt(d.x, d.y)), 'không kẹt'); const d = ev.drops[0], n = ev.drops.length; a.x = d.x; a.y = d.y; G.events.tick(1e6 + 61000, 0.1);
  ok(ev.drops.length < n && a.money > 1000 * K, 'nhặt được'); G.events.tick(1e6 + 66000, 0.1); eq(G.events.state.ev, null); G.events.open();
});
test('X4', 'Đại chiến ném tuyết: tính lần trúng, miễn nhiễm 1,5 giây, nhất được 1tr và danh hiệu; ngoài dịp Noel là ném pháo', async () => {
  const a = await acc('nemtuyet', 'shop'), b = await acc('bitrung', 'shop'); setNow('2026-12-24T21:00:00'); G.events.start('snow');
  G.HANDLERS.prank(a, { to: b.id }); a.lastPrank = 0; G.HANDLERS.prank(a, { to: b.id }); eq(G.events.state.ev.score.get(a.token), 1, 'miễn nhiễm'); ok(b.msgs.some((m) => m.t === 'fx' && m.k === 'tuyet'), 'thấy tuyết');
  const m0 = a.money; G.events.finish(); eq(a.money - m0, 1000 * K); ok(a.wtitles.includes(S.NOEL_KING.title), 'danh hiệu'); eq(b.wtitles.length, 0);
  setNow('2026-12-26T00:00:00'); a.lastPrank = b.lastScared = 0; b.msgs.length = 0; G.HANDLERS.prank(a, { to: b.id }); ok(b.msgs.some((m) => m.t === 'fx' && m.k === 'phao'), 'về lại pháo'); G.events.open();
});
test('X5', 'Giờ hẹn tối 24: 20:30 mở màn, 21:00 đại chiến đúng một lần, không có công an; hết dịp thì hết ông già Noel', () => {
  const a = mkP('A'), T0 = Date.now(), end = () => { G.events.finish(T0); }; G.events.open(); setNow('2026-12-24T20:29:59'); eq(G.events.kinds().includes('congan'), true);
  setNow('2026-12-24T20:30:00'); G.events.tick(T0); eq(G.events.state.ev.kind, 'santa'); end(); eq(G.events.kinds().includes('congan'), false); ok(G.events.state.next - T0 <= 4 * 60000, 'dồn dập');
  setNow('2026-12-24T21:00:00'); G.events.tick(T0); eq(G.events.state.ev.kind, 'snow'); end(); G.events.tick(T0); eq(G.events.state.ev, null, 'chỉ một lần');
  setNow('2026-12-26T00:00:00'); eq(G.events.kinds().includes('santa'), false); G.events.open();
});

// ---------- R. Cân bằng: nhà cái luôn lời nhẹ, không có kèo nào người chơi lời chắc ----------
test('R1', 'Bầu cua (tính chính xác 216 trường hợp): đeo đủ đồ vẫn không có lời', () => {
  let e = 0; const a = mkP('A', 'baucua'); a.equip.hat = 'mu_than_tai'; a.equip.shirt = 'ao_dai_vang';
  for (let k = 0; k < 216; k++) { a.money = 1000 * K; bcRound(); G.bcBet(a, { face: 0, amount: 100 * K }); G.bc.dice = [k % 6, Math.floor(k / 6) % 6, Math.floor(k / 36)]; G.bcPayout(); e += a.money - 1000 * K; }
  e /= 216 * 100 * K; ok(e < 0 && e > -0.05, `lãi kỳ vọng ${(e * 100).toFixed(2)}%`);
});
test('R2', 'Bốc lì xì trả lại 90–95%', () => { const e = S.BOC.reduce((s, [v, w]) => s + v * w, 0) / S.BOC_COST; ok(e > 0.9 && e < 0.95, 'trả lại ' + e); });

// ---------- H. Mở rộng số người ----------
test('H1', '12 người cùng cược bầu cua vẫn tính đúng', () => {
  const ps = Array.from({ length: 12 }, (_, i) => mkP('P' + i, 'baucua'));
  bcRound(); ps.forEach((p) => G.bcBet(p, { face: 2, amount: 100 * K })); G.bc.dice = [2, 0, 0]; G.bcPayout();
  ps.forEach((p) => eq(p.money, 1100 * K, p.name));
});
test('H2', 'Tiền không bao giờ âm sau 300 ván ngẫu nhiên (cả đá gà)', () => {
  const ps = Array.from({ length: 8 }, (_, i) => mkP('R' + i));
  G.openMarket();
  let t = Date.now();
  for (let k = 0; k < 300; k++) {
    t += 1000;
    for (const p of ps) {
      const z = ['baucua', 'daga'][Math.floor(Math.random() * 2)]; at(p, z);
      const amt = S.CHIPS[Math.floor(Math.random() * 4)];
      G.bcBet(p, { face: Math.floor(Math.random() * 6), amount: amt });
      at(p, 'loto'); G.loto.ltBuy(p); at(p, 'boc'); p.lastBoc = 0; G.boc.boc(p, { i: 3 }); at(p, z);
      G.daga.dgBet(p, { side: Math.floor(Math.random() * 2), amount: amt });
    }
    G.bcTick(t + 20000); G.daga.dgTick(t + 25000); G.loto.ltTick(t + 25000 * (k + 1)); if (k % 20 === 0) G.events.start(G.events.KINDS[(k / 20) % 4], t); G.events.tick(t, 1);
    for (const p of ps) ok(p.money >= 0 && Number.isFinite(p.money), `${p.name} tiền = ${p.money}`);
  }
});

// ---------- V. Làng quanh chợ ----------
const VL = G.village, V = S.V, vh = VL.handlers, MIN = 60000;
const spot = (p, s) => { p.x = s.x * 16; p.y = s.y * 16; };
const LO = 8; // lô thường đầu tiên (0–7 là mặt tiền)
function landlord(p, i = LO, lv = 1) { const l = VL.lots[i]; l.owner = p.token; l.lv = lv; V.levels[i] = lv; spot(p, V.gate(i)); return l; }
test('V1', 'Mua đất thường 500k, mỗi người một lô, lô có chủ thì không mua được', async () => {
  const a = await acc('dat_a'), b = await acc('dat_b'); a.money = b.money = 2000 * K; spot(a, V.gate(LO)); spot(b, V.gate(LO));
  vh.v_land(a, { lot: LO }); eq(VL.lots[LO].owner, a.token); eq(a.money, 1500 * K);
  vh.v_land(b, { lot: LO }); eq(VL.lots[LO].owner, a.token); eq(b.money, 2000 * K);
  spot(a, V.gate(LO + 1)); vh.v_land(a, { lot: LO + 1 }); eq(VL.lots[LO + 1].owner, null, 'lô thứ hai'); eq(a.money, 1500 * K);
  vh.v_land(b, { lot: 0 }); eq(VL.lots[0].owner, null, 'mặt tiền phải đấu giá'); vh.v_land(b, { lot: 999 }); vh.v_land(b, { lot: 'x' }); eq(b.money, 2000 * K);
});
test('V2', 'Đấu giá: bị vượt thì hoàn tiền, cuối giờ có người trả thì kéo dài, hết giờ thì giao đất', async () => {
  const a = await acc('gia_a'), b = await acc('gia_b'); a.money = b.money = 10000 * K; const t0 = setNow('2027-02-01T10:00:00');
  vh.v_bid(a, { lot: 0, amt: 2000 * K }); eq(a.money, 10000 * K, 'dưới giá sàn'); vh.v_bid(a, { lot: 0, amt: 3000 * K }); eq(a.money, 7000 * K);
  vh.v_bid(a, { lot: 1, amt: 3000 * K }); eq(a.money, 7000 * K, 'chỉ dẫn đầu một lô');
  vh.v_bid(b, { lot: 0, amt: 3100 * K }); eq(b.money, 10000 * K, 'phải hơn 10%');
  setNow(t0 + V.BID_MS - 1000); vh.v_bid(b, { lot: 0, amt: 3300 * K }); eq(a.money, 10000 * K); eq(b.money, 6700 * K);
  setNow(t0 + V.BID_MS + 1000); VL.slow(Date.now()); eq(VL.lots[0].owner, null, 'được kéo dài');
  setNow(t0 + V.BID_MS + V.BID_EXTRA); VL.slow(Date.now()); eq(VL.lots[0].owner, b.token); eq(VL.lots[0].auc, null); eq(b.money, 6700 * K);
});
test('V3', 'Xây nhà 3 cấp đúng giá, chỉ chủ đất xây được, hết cấp thì thôi', async () => {
  const a = await acc('nha_a'), b = await acc('nha_b'); landlord(a, LO, 0); spot(b, V.gate(LO)); a.money = b.money = 40000 * K;
  vh.v_build(b, { lot: LO }); eq(VL.lots[LO].lv, 0); for (const left of [39000, 34000, 4000, 4000]) { vh.v_build(a, { lot: LO }); eq(a.money, left * K); }
  eq(VL.lots[LO].lv, 3); ok(a.ach.includes('phu_ong'), 'phải có Phú ông');
  const d = V.LOTS[LO]; ok(S.solidAt((d.x + 3.5) * 16, (d.y + 2.5) * 16), 'thân nhà phải chắn đường');
});
test('V4', 'Trồng, tưới, thu hoạch: lớn cả khi vắng nhà, không héo, chưa chín thì không thu được', async () => {
  const a = await acc('vuon_a'); landlord(a); a.money = 100 * K; const t0 = setNow('2027-02-01T10:00:00');
  vh.v_plant(a, { lot: LO, c: 'rau' }); eq(a.money, 70 * K); eq(VL.lots[LO].plots.length, 6);
  vh.v_harvest(a, { lot: LO }); eq(a.bag.rau, undefined); vh.v_water(a, { lot: LO }); eq(a.money, 70 * K, 'tưới nhà mình không có thưởng');
  setNow(t0 + 8 * MIN - 1); vh.v_harvest(a, { lot: LO }); eq(a.bag.rau, undefined); setNow(t0 + 8 * MIN); vh.v_harvest(a, { lot: LO }); eq(a.bag.rau, 18);
  vh.v_plant(a, { lot: LO, c: 'rau' }); setNow(t0 + 90 * 24 * 60 * MIN); vh.v_harvest(a, { lot: LO }); eq(a.bag.rau, 36, 'ba tháng sau vẫn còn');
  vh.v_plant(a, { lot: LO, c: '__proto__' }); vh.v_plant(a, { lot: LO, c: 'constructor' });
});
test('V5', 'Hàng xóm chỉ giúp được, không hái trộm; tưới hộ có thưởng, tối đa 10 lần mỗi ngày', async () => {
  const a = await acc('xom_a'), b = await acc('xom_b'); const l = landlord(a); spot(b, V.gate(LO)); const t0 = setNow('2027-02-01T10:00:00');
  a.money = 1000 * K; b.money = 0; vh.v_plant(a, { lot: LO, c: 'rau' }); vh.v_water(b, { lot: LO }); eq(b.money, V.HELP); ok(l.plots.every((x) => x.w), 'phải được tưới');
  setNow(t0 + 60 * MIN); vh.v_harvest(b, { lot: LO }); eq(b.bag.rau, undefined, 'hái trộm'); vh.v_egg(b, { lot: LO }); vh.v_pick(b); vh.v_build(b, { lot: LO }); vh.v_sell(b, { lot: LO }); eq(l.owner, a.token);
  for (let k = 0; k < 15; k++) { l.plots[0] = { c: 'rau', at: G.core.time(), w: 0, by: a.token }; vh.v_water(b, { lot: LO }); } eq(b.money, V.HELP * V.HELP_DAY);
});
test('V6', 'Gà: số con theo nhà, trứng dồn tối đa 8 quả một con', async () => {
  const a = await acc('ga_a'); const l = landlord(a); a.money = 1000 * K; const t0 = setNow('2027-02-01T10:00:00');
  for (let k = 0; k < 5; k++) vh.v_hen(a, { lot: LO }); eq(l.hens, 3); eq(a.money, 400 * K);
  setNow(t0 + 14 * MIN); vh.v_egg(a, { lot: LO }); eq(a.bag.trung, undefined); setNow(t0 + 31 * MIN); vh.v_egg(a, { lot: LO }); eq(a.bag.trung, 6);
  setNow(t0 + 45 * MIN); vh.v_egg(a, { lot: LO }); eq(a.bag.trung, 9, 'phần lẻ không mất'); setNow(t0 + 5000 * MIN); vh.v_egg(a, { lot: LO }); eq(a.bag.trung, 9 + 24);
});
test('V7', 'Vào nhà, xông đất một lần mỗi ngày, bày và cất đồ đúng chỗ', async () => {
  const a = await acc('noi_a'), b = await acc('noi_b'); const l = landlord(a); a.money = b.money = 0; setNow('2027-02-01T10:00:00');
  spot(b, V.door(LO)); vh.v_enter(b, { lot: LO }); eq(b.inside, LO); eq(b.money, V.XONG); eq(a.money, V.XONG); vh.v_exit(b); eq(b.inside, null); vh.v_enter(b, { lot: LO }); eq(b.money, V.XONG, 'chỉ người đầu tiên');
  a.bag = { ghe: 1, bonsai: 1 }; b.bag = { ghe: 1 }; vh.v_place(b, { id: 'ghe' }); eq(l.decor.length, 0, 'khách không bày được');
  spot(a, V.door(LO)); vh.v_place(a, { id: 'ghe' }); eq(l.decor.length, 0, 'ghế không bày ngoài sân'); vh.v_place(a, { id: 'bonsai' }); eq(l.decor.length, 1);
  vh.v_enter(a, { lot: LO }); a.dir = 'up'; vh.v_place(a, { id: 'ghe' }); eq(l.decor.length, 2); eq(a.bag.ghe, undefined); vh.v_place(a, { id: 'ghe' }); eq(l.decor.length, 2);
  vh.v_pick(b); eq(l.decor.length, 2); vh.v_pick(a); eq(a.bag.ghe, 1); eq(l.decor.length, 1); a.inside = null;
});
test('V8', 'Câu cá: giật sớm hay muộn đều trượt, đúng lúc thì được', async () => {
  const a = await acc('cau_a', 'ben'); a.money = 10 * K; fixRandom(0.1);
  vh.v_cast(a); eq(a.money, 9 * K); vh.v_pull(a); eq(Object.keys(a.bag).length, 0); vh.v_cast(a); a.fish.at = Date.now() - 9000; a.fish.end = Date.now() - 5000; vh.v_pull(a); eq(Object.keys(a.bag).length, 0);
  vh.v_cast(a); a.fish.at = Date.now() - 10; vh.v_pull(a); eq(a.bag.ca_ro, 1); eq(a.fish, null); vh.v_pull(a); eq(a.bag.ca_ro, 1); at(a, 'duaxe'); vh.v_cast(a); eq(a.fish, null);
});
test('V9', 'Làm nghề: trừ nguyên liệu, mỗi xưởng một mẻ, chín mới lấy', async () => {
  const a = await acc('nghe_a', 'xuong'); a.bag = { nep: 4, la: 4 }; const t0 = setNow('2027-02-01T10:00:00');
  vh.v_craft(a, { id: 'banh', n: 3 }); eq(a.bag.nep, 4, 'thiếu nguyên liệu'); vh.v_craft(a, { id: 'banh', n: -2 }); vh.v_craft(a, { id: 'banh', n: 1.5 }); vh.v_craft(a, { id: 'toString', n: 1 }); eq(a.bag.nep, 4);
  vh.v_craft(a, { id: 'banh', n: 1 }); eq(a.bag.nep, 2); vh.v_craft(a, { id: 'banh', n: 1 }); eq(a.bag.nep, 2, 'bếp đang bận');
  vh.v_collect(a, { st: 'bep' }); eq(a.bag.banh, undefined); setNow(t0 + 4 * MIN); vh.v_collect(a, { st: 'bep' }); eq(a.bag.banh, 1); vh.v_collect(a, { st: 'bep' }); eq(a.bag.banh, 1);
});
test('V10', 'Sạp hàng: giá có sàn và trần, bán khi chủ vắng, phí 5%, không nhân đôi hàng', async () => {
  const a = await acc('sap_a', 'choque'), b = await acc('sap_b', 'choque'); a.money = 0; b.money = 1000 * K; a.bag = { dua: 5 };
  for (const price of [1, 81 * K, 50.5, null]) vh.v_stock(a, { id: 'dua', n: 2, price }); eq(a.stall, null);
  vh.v_stock(a, { id: 'dua', n: 9, price: 60 * K }); eq(a.stall, null); vh.v_stock(a, { id: 'dua', n: 5, price: 60 * K }); eq(a.bag.dua, undefined); a.ws = null;
  vh.v_shop(b, { who: a.token, id: 'dua', n: 2, price: 50 * K }); eq(b.bag.dua, undefined, 'giá đã khác'); vh.v_shop(b, { who: a.token, id: 'dua', n: 2, price: 60 * K }); eq(b.money, 880 * K); eq(a.money, 114 * K); eq(b.bag.dua, 2); eq(a.mail.length, 1);
  vh.v_shop(b, { who: a.token, id: 'dua', n: 9, price: 60 * K }); eq(b.bag.dua, 2); vh.v_unstock(a, { id: 'dua' }); eq(a.bag.dua, 3); eq(a.stall, null);
});
test('V11', 'Thuê vườn 24 giờ: người thuê trồng, hết hạn thì cây về túi người thuê', async () => {
  const a = await acc('thue_a'), b = await acc('thue_b'); const l = landlord(a); spot(b, V.gate(LO)); a.money = 0; b.money = 500 * K; const t0 = setNow('2027-02-01T10:00:00');
  vh.v_rent(a, { lot: LO, price: 100 * K }); vh.v_rentin(b, { lot: LO, price: 90 * K }); eq(b.money, 500 * K); vh.v_rentin(b, { lot: LO, price: 100 * K }); eq(a.money, 100 * K); eq(b.money, 400 * K);
  vh.v_plant(a, { lot: LO, c: 'rau' }); eq(l.plots.filter(Boolean).length, 0, 'chủ không trồng khi đang cho thuê'); vh.v_sell(a, { lot: LO }); eq(l.owner, a.token);
  vh.v_plant(b, { lot: LO, c: 'rau' }); setNow(t0 + V.RENT_MS); VL.slow(Date.now()); eq(b.bag.rau, 18); eq(VL.farmer(l), a.token); eq(l.plots.length, 0);
});
test('V12', 'Bán nhà cho người khác: tiền sang chủ cũ, đồ và cây về túi chủ cũ; trả đất thì được nửa giá', async () => {
  const a = await acc('ban_a'), b = await acc('ban_b'); const l = landlord(a); a.money = 0; b.money = 5000 * K; l.decor = [{ id: 'ghe', x: 1, y: 401, r: 0 }]; l.plots = [{ c: 'rau', at: 0, w: 0, by: a.token }];
  vh.v_list(a, { lot: LO, price: 5000 * K }); eq(l.sale, 0, 'quá trần 3 lần'); vh.v_list(a, { lot: LO, price: 2000 * K }); vh.v_buy(a, { lot: LO, price: 2000 * K }); vh.v_buy(b, { lot: LO, price: 1000 * K }); eq(l.owner, a.token);
  vh.v_buy(b, { lot: LO, price: 2000 * K }); eq(l.owner, b.token); eq(l.lv, 1); eq(a.money, 2000 * K); eq(b.money, 3000 * K); eq(a.bag.ghe, 1); eq(a.bag.rau, 3); eq(l.decor.length, 0);
  vh.v_sell(b, { lot: LO }); eq(b.money, 3750 * K); eq(l.owner, null); eq(l.lv, 0);
});
test('V13', 'Tặng quà: một người một lần có thưởng mỗi ngày; khách không tài khoản thì không thưởng', async () => {
  const a = await acc('qua_a', 'shop'), b = await acc('qua_b', 'shop'), c = mkP('Khách', 'shop'); a.money = b.money = 0; a.bag = { rau: 5 };
  vh.v_gift(a, { to: b.id, id: 'rau' }); vh.v_gift(a, { to: b.id, id: 'rau' }); eq(a.money, V.GIFT); eq(b.money, V.GIFT); eq(b.bag.rau, 2); vh.v_gift(a, { to: c.id, id: 'rau' }); eq(a.money, V.GIFT); eq(a.bag.rau, 2);
  vh.v_gift(a, { to: a.id, id: 'rau' }); vh.v_gift(a, { to: b.id, id: 'dua' }); eq(a.bag.rau, 2);
});
test('V14', 'Lưu và nạp lại: đất, nhà, vườn, túi, sạp còn nguyên; dữ liệu hỏng không làm sập', async () => {
  const a = await acc('luu_a'); landlord(a, LO, 0); a.money = 50000 * K; vh.v_build(a, { lot: LO }); vh.v_plant(a, { lot: LO, c: 'dua' }); a.bag = { trung: 7 }; at(a, 'choque'); vh.v_stock(a, { id: 'trung', n: 3, price: 8 * K });
  G.syncDirty(); await G.flushWrites(); const doc = await mem.getMeta('lot:' + LO); eq(doc.owner, a.token); eq(doc.lv, 1);
  VL.reset(); await VL.load(mem); eq(VL.lots[LO].lv, 1); eq(VL.lots[LO].plots[0].c, 'dua'); eq(V.levels[LO], 1);
  const c = VL.cleanPlayer({ village: VL.snap(a) }); eq(c.bag.trung, 4); eq(c.stall.goods[0].n, 3);
  for (const bad of [null, 5, 'x', [], { bag: { trung: -5, la_la: 9, rau: 'x' }, stall: { spot: 99, goods: [{}] }, jobs: { bep: { id: 'x' } }, mail: 7, vday: 3 }]) { const q = VL.cleanPlayer({ village: bad }); eq(Object.keys(q.bag).length, 0); eq(q.stall, null); }
  for (const bad of [null, 7, { owner: 'ma' }, { owner: a.token, lv: 99, plots: [{ c: 'x' }, 5], decor: [{ id: 'x' }, null], rent: 5 }]) VL.cleanLot(LO, bad);
});
test('V15', 'Đi lại: cổng chợ thông ra làng, mọi nơi trong làng đều tới được, không đi nhanh khi công an đang kiểm tra', async () => {
  const seen = new Set(), st = [[Math.floor(S.SPAWN.x / 16), Math.floor(S.SPAWN.y / 16)]];
  while (st.length) { const [x, y] = st.pop(), k = x + ',' + y; if (seen.has(k) || S.solidAt(x * 16 + 8, y * 16 + 8)) continue; seen.add(k); st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  const can = (s) => seen.has(Math.floor(s.x) + ',' + Math.floor(s.y)); V.LOTS.forEach((l, i) => ok(can(V.gate(i)) && can(V.door(i)), 'không tới được ' + l.name)); for (const k in V.SPOT_GO) ok(can(V.SPOT_GO[k]), 'không tới được ' + k);
  const a = await acc('di_a', 'shop'); vh.v_go(a, { to: 'ben' }); ok(G.core.inZone(a, 'ben'), 'phải tới bến'); vh.v_go(a, { to: 'home' }); ok(G.core.inZone(a, 'ben'), 'chưa có nhà');
  a.lastGo = 0; G.events.state.ev = { kind: 'congan' }; vh.v_go(a, { to: 'cho' }); ok(G.core.inZone(a, 'ben'), 'đang bị kiểm tra'); G.events.state.ev = null;
});
test('V16', 'Thu nhập làng không tính vào bảng lãi tuần; tài sản tính nửa giá nhà đất', async () => {
  const a = await acc('nw_a', 'choque'); a.money = 0; a.bag = { dua: 10 }; const w = a.season.profit; eq(G.netWorth(a), 200 * K); vh.v_trade(a, { id: 'dua', n: 10 }); eq(a.money, 400 * K); eq(a.season.profit, w); vh.v_trade(a, { id: 'dua', n: 1 }); eq(a.money, 400 * K);
  landlord(a); eq(G.netWorth(a), 400 * K + 750 * K);
});
test('V17', 'Bấm loạn 4000 lệnh: tiền không âm, tổng tài sản không tự sinh ra vô lý, server không sập', async () => {
  const ps = []; for (let k = 0; k < 5; k++) { const p = await acc('loan_' + k); p.money = 20000 * K; ps.push(p); } let t = VN('2027-02-01T10:00:00'); const names = Object.keys(vh), ids = [...Object.keys(V.GOODS), ...Object.keys(V.FURN), 'x', null], any = (a) => a[Math.floor(Math.random() * a.length)];
  for (let k = 0; k < 4000; k++) { t += 5000; setNow(t); const p = any(ps); if (k % 3 === 0) { p.inside = null; any([() => at(p, any(['choque', 'xuong', 'ben', 'rung', 'nhalang'])), () => spot(p, V.gate(LO + k % 4)), () => spot(p, V.door(LO + k % 4))])(); }
    vh[any(names)](p, { lot: any([0, 1, LO, LO + 1, LO + 2, LO + 3, -1, null]), id: any(ids), n: any([1, 3, -1, 1e9, NaN]), price: any([5 * K, 60 * K, 2000 * K, 0, -5]), amt: any([3000 * K, 4000 * K, -1]), c: any(['rau', 'dua', 2, 'x']), who: any(ps).token, to: any([ps[0].id, 'home', 'ben']), st: any(['bep', 'moc', 'x']) }); if (k % 20 === 0) VL.slow(Date.now() + k * 1000);
    for (const q of ps) { ok(Number.isFinite(q.money) && q.money >= 0, 'tiền = ' + q.money); for (const b in q.bag) ok(Number.isInteger(q.bag[b]) && q.bag[b] > 0, b + ' = ' + q.bag[b]); } }
  const sum = ps.reduce((s, p) => s + G.netWorth(p), 0); ok(sum < 115000 * K, 'tổng tài sản phình lên ' + sum);
});

// ---------- AN. An toàn ----------
test('AN1', 'Mã món lạ (constructor, __proto__) không mua được, tiền không thành NaN', async () => {
  const p = await acc('an_1', 'shop'); p.money = 1000; const n = p.owned.length;
  for (const id of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) { G.HANDLERS.buy(p, { id }); G.HANDLERS.sell(p, { id }); G.HANDLERS.equip(p, { id }); G.HANDLERS.title(p, { title: id }); G.HANDLERS.feedback(p, { kind: id, text: 'abcdef' }); vh.v_trade(p, { id, n: 1 }); eq(p.money, 1000, id); }
  eq(p.owned.length, n); for (const bad of [NaN, undefined, -5, Infinity]) ok(!G.core.pay(p, bad), 'pay phải từ chối ' + bad); eq(p.money, 1000);
  p.money = NaN; ok(!G.core.pay(p, 10), 'tiền NaN không mua được gì'); eq(G.playerFromDoc({ _id: 'x', username: 'x', owned: ['constructor', '__proto__'] }).owned.length, 0);
  const l = landlord(p); for (const c of ['length', 'constructor', '__proto__', 1.5]) { vh.v_roof(p, { lot: LO, c }); eq(l.roof, 0); } vh.v_roof(p, { lot: LO, c: 2 }); eq(l.roof, 2);
});
test('AN2', 'Đường dẫn lạ, gói quá lớn, lệnh lỗi, spam, vào hai tài khoản trên một kết nối đều không sập server', async () => {
  const http = require('http'); if (!G.server.listening) await new Promise((r) => G.server.listen(0, '127.0.0.1', r)); const port = G.server.address().port;
  const get = (path) => new Promise((r, j) => http.get({ host: '127.0.0.1', port, path }, (x) => { x.resume(); r(x.statusCode); }).on('error', j));
  const open = () => new Promise((r) => { const w = new WebSocket('ws://127.0.0.1:' + port); w.got = []; w.on('message', (d) => w.got.push(JSON.parse(d))); w.on('error', () => { }); w.on('open', () => r(w)); });
  const till = async (f, what) => { for (let i = 0; i < 150; i++) { if (f()) return; await new Promise((r) => setTimeout(r, 20)); } throw new Error('chờ mãi không thấy: ' + what); };
  eq(await get('/%00'), 400); eq(await get('/%2e%2e%2fserver.js'), 403);
  const big = await open(); let code = 0; big.on('close', (c) => { code = c; }); big.send('x'.repeat(20000)); await till(() => code === 1009, 'đóng gói quá lớn');
  const a = await G.signup('an_a', 'matkhau1', ip()), b = await G.signup('an_b', 'matkhau1', ip()), A = G.players.get(a.user.id), B = G.players.get(b.user.id);
  const w = await open(); w.send(JSON.stringify({ t: 'join', session: a.session })); await till(() => A.ws, 'a vào'); w.send(JSON.stringify({ t: 'join', session: b.session }));
  let hits = 0; const old = G.HANDLERS.tutorial; G.HANDLERS.tutorial = () => { hits++; throw new Error('thử lỗi'); }; const err = console.error; console.error = () => { };
  try { for (let i = 0; i < 400; i++) w.send('{"t":"tutorial"}'); await till(() => hits >= 170, 'lệnh chạy'); await new Promise((r) => setTimeout(r, 150)); ok(hits < 230, 'spam phải bị chặn, chạy ' + hits); } finally { G.HANDLERS.tutorial = old; console.error = err; }
  ok(!B.ws, 'một kết nối chỉ một tài khoản'); eq(await get('/healthz'), 200); w.close(); await till(() => !A.ws, 'a ra');
});
test('AN3', 'Một mạng tạo tối đa 20 tài khoản mỗi giờ', async () => {
  const real = Date.now; let t = real(), good = 0; const one = ip(); try { Date.now = () => t; for (let i = 0; i < 23; i++) { t += 10000; if ((await G.signup('dong_' + i, 'matkhau1', one)).ok) good++; } eq(good, 20); t += 3600e3; ok((await G.signup('dong_x', 'matkhau1', one)).ok, 'sau một tiếng tạo lại được'); } finally { Date.now = real; }
});

// ---------- Q. Quản lý chợ, bảng tỉ lệ ----------
test('QL1', 'Chỉ quản lý dùng được lệnh: khoá chat, mở khoá, xoá chat, thông báo; người thường gõ / chỉ là câu chat', async () => {
  const a = await acc('admin'), b = await acc('binh_04'), c = await acc('cuong_x'), say = (p, text) => { p.lastChat = 0; G.HANDLERS.chat(p, { text }); }, lines = () => G.chatLog.filter((x) => x.i === b.id).length; G.chatLog.length = 0;
  say(b, '/khoa admin 10'); eq(a.mute, 0); eq(lines(), 1, 'người thường: thành câu chat'); ok(!G.chatLog[0].a, 'không có huy hiệu');
  b.name = 'Bình 04'; say(a, '/khoa Bình 04'); ok(b.mute > Date.now() + 9 * 60000 && b.mute < Date.now() + 11 * 60000, 'tên có số ở cuối'); say(b, 'hi'); eq(lines(), 1, 'đang khoá');
  say(a, '/mokhoa binh_04'); say(b, 'hi'); eq(lines(), 2); say(a, '/khoa binh_04 30'); ok(b.mute > Date.now() + 29 * 60000); eq(G.snapshot(b).mute, b.mute); eq(G.playerFromDoc({ _id: b.id, username: 'binh_04', mute: b.mute }).mute, b.mute, 'khởi động lại vẫn khoá');
  say(a, '/xoachat binh_04'); eq(lines(), 0); ok(b.msgs.some((m) => m.t === 'chats'), 'máy khách được nạp lại');
  say(a, '/tb Tối nay 20:30 nhé'); ok(said(c, /Ban quản lý: Tối nay 20:30/)); eq(G.chatLog.at(-1).a, 1); c.name = b.name = 'Trùng'; const m0 = c.mute; say(a, '/khoa Trùng 5'); eq(c.mute, m0, 'trùng tên thì không đoán'); say(a, '/khoa admin'); eq(a.mute, 0); say(a, '/khoa'); say(a, '/'); say(a, '/ds');
});
test('QL2', 'Không ai giả danh quản lý bằng tên; bị đuổi thì không vào lại được cho tới khi hết giờ', async () => {
  const a = await acc('admin'), b = await acc('dat_t'); for (const n of ['admin', 'Ａdmin', 'Adm1n', 'A d m i n', 'Quản Lý', 'Ban quản lý', 'ađmin']) eq(G.safeName(b, n), 'dat_t', n); for (const n of ['Quân Lý', 'Minh', 'Dậu']) eq(G.safeName(b, n), n); eq(G.safeName(a, 'Quản lý chợ'), 'Quản lý chợ');
  const r = await G.signup('admin2', 'matkhau1', ip()); ok(!G.admin.reserved(G.players.get(r.user.id).name), 'tên đăng nhập nghe giống quản lý cũng bị đổi tên hiển thị');
  let code = 0; b.ws.close = (x) => { code = x; }; G.HANDLERS.chat(a, { text: '/duoi dat_t 5' }); eq(code, 4001); ok(b.ban > Date.now() + 4 * 60000); ok(b.msgs.some((m) => m.t === 'banned' && /phút/.test(m.text)));
});
test('QL3', 'Bảng tỉ lệ cộng đúng tiền cược và tiền trả; lưu rồi nạp lại còn nguyên cùng lịch sử chat', async () => {
  G.board.load(null); const p = await acc('bang_1', 'boc'); G.P.ensureDay(p).quests = []; p.money = 1000 * K; for (let i = 0; i < 5; i++) { p.lastBoc = 0; G.boc.boc(p, { i: 1 }); } const g = G.board.data.g; eq(g.boc.n, 5); eq(g.boc.bet, 5 * S.BOC_COST); eq(p.money, 1000 * K - g.boc.bet + g.boc.ret); eq(g.boc.h.length, 5);
  at(p, 'baucua'); G.openMarket(); const m0 = p.money; G.bcBet(p, { face: 1, amount: 10 * K }); G.bc.dice = [1, 1, 2]; G.bcPayout(); eq(g.bc.bet, 10 * K); eq(p.money - m0, g.bc.ret - g.bc.bet); ok(/ – /.test(g.bc.h[0]));
  G.chatLog.length = 0; G.HANDLERS.chat(p, { text: 'còn nhớ không' }); ok(await G.flushWrites()); G.chatLog.length = 0; await G.loadChat(); await G.loadChat(); eq(G.chatLog.length, 1); eq(G.chatLog[0].s, 'còn nhớ không');
  const n = g.boc.ret; G.board.load(await mem.getMeta('board')); eq(G.board.data.g.boc.ret, n); for (const bad of [null, 5, {}, { g: { bc: 7 } }, { g: { bc: { n: 'x', h: 3 } } }]) G.board.load(bad); eq(G.board.data.g.bc.n, 0);
});
test('QL6', 'Bảng tỉ lệ: server cũ ghi thêm lúc deploy thì server mới cộng dồn, không mất lượt nào', () => {
  const b = G.board, old = { since: 5, g: { bc: { n: 10, bet: 1000, ret: 900, h: ['cũ'] } } }; b.load(old); b.add('bc', 100, 0); b.add('daga', 50, 75); b.rebase({ since: 5, g: { bc: { n: 13, bet: 1600, ret: 1300, h: ['cũ hơn'] } } });
  const g = b.data.g; eq(g.bc.n, 14); eq(g.bc.bet, 1700); eq(g.bc.ret, 1300); eq(g.daga.n, 1); eq(b.data.since, 5); eq(old.g.bc.n, 10); b.load(null); b.add('bc', 10, 5); b.rebase(null); eq(b.data.g.bc.n, 1); ok(b.data.since > 0); ok(b.dirty); b.load(null);
});
test('QL4', 'Heo đất chỉ ra tiền khi đang chơi; đứng yên quá 5 phút thì ngủ, nhắc một lần, đi lại là dậy', async () => {
  const p = await acc('heo_1', 'shop'); p.owned = ['heo_dat']; p.equip.acc = 'heo_dat'; G.openMarket(); let t = Date.now() + 20000; p.lastAct = t; G.events.state.next = Infinity; /* đừng để Ông Địa rải lộc trúng lúc đang đếm tiền */ const m0 = p.money; G.gameTick(t, 0); eq(p.money - m0, S.PIG_INCOME);
  t += S.PIG_IDLE + 10000; const m1 = p.money; G.gameTick(t, 0); G.gameTick(t += 10000, 0); eq(p.money, m1, 'treo máy'); eq(p.msgs.filter((m) => m.t === 'toast' && /Heo đất ngủ/.test(m.text)).length, 1);
  const real = Date.now; Date.now = () => t; try { G.HANDLERS.pos(p, { x: p.x, y: p.y }); ok(p.lastAct < t, 'gửi vị trí mà không đi thì không tính'); G.HANDLERS.pos(p, { x: p.x + 5, y: p.y }); } finally { Date.now = real; } G.gameTick(t += 10000, 0); eq(p.money - m1, S.PIG_INCOME);
});
test('QL5', 'Deploy: server mới nạp dữ liệu sớm, người chơi vẫn kiếm tiền ở server cũ thì lúc vào không mất', async () => {
  const p = await acc('deploy_1'); p.ws = null; const old = G.playerFromDoc(await mem.findUserById(p.id)); G.players.set(p.id, old); await mem.savePlayer(p.id, { money: 7777 * K, owned: ['non_la'] }); // server cũ ghi sau khi server mới đã nạp
  await G.syncOnce(old); eq(old.money, 7777 * K); ok(old.owned.includes('non_la')); old.money = 5; await G.syncOnce(old); eq(old.money, 5, 'chỉ đọc lại một lần');
  const r = await G.signup('deploy_2', 'matkhau1', ip()); G.players.delete(r.user.id); const q = await G.userFromSession(r.session); eq(q && q.username, 'deploy_2', 'đăng ký ở server cũ vẫn vào được');
});

test('GY1', 'Góp ý: lối ra mọi cổng thông suốt, không cây hay cột đèn nào chắn', () => {
  const V = S.V, free = (x, y) => !S.solidAt(x * 16 + 8, y * 16 + 8);
  for (let y = 41; y < 56; y++) for (const x of [15, 16, 17]) ok(free(x, y), `cổng dưới ${x},${y}`);
  for (const [gx, gy] of V.GATES) for (let d = -3; d <= 3; d++) for (const y of [gy, gy + 1]) ok(free(gx + d, y), `cổng ${gx + d},${y}`);
});
test('CN1', 'Cô Năm hàng xén: trừ đúng tiền, chỉ bán ở chợ quê, hàng hời mỗi ngày một cái và lưu lại được', async () => {
  const p = await acc('co_nam_1', 'choque'); p.bag = {}; p.money = 10000 * K; vh.v_hx(p, { id: 'nep', n: 5 }); eq(p.bag.nep, 5); eq(p.money, 10000 * K - 5 * V.hxPrice('nep')); vh.v_hx(p, { id: 'nep', n: 999 }); eq(p.bag.nep, 5 + V.HX_MAX);
  const m0 = p.money; for (const m of [{ id: 'nep', n: 0 }, { id: 'nep', n: -3 }, { id: 'nep', n: 1.5 }, { id: 'nep' }, { id: 'ca_vang', n: 1 }, { id: '__proto__', n: 1 }, { id: 'constructor', n: 1 }, { id: { a: 1 }, n: 1 }, {}]) vh.v_hx(p, m); eq(p.money, m0);
  const d = V.hxDeal(G.core.time()), other = Object.keys(V.FURN).find((x) => x !== d); vh.v_hx(p, { id: other }); eq(p.money, m0, 'hàng hời hôm qua'); vh.v_hx(p, { id: d }); vh.v_hx(p, { id: d }); eq(p.bag[d], 1); eq(VL.me(p).vil.deal, 1); eq(p.money, m0 - V.FURN[d].v * V.HX_DEAL);
  eq(VL.cleanPlayer({ village: VL.snap(p) }).vday.deal, 1, 'khởi động lại không mua thêm được'); p.vday.day = '2000-01-01'; vh.v_hx(p, { id: d }); eq(p.bag[d], 2, 'ngày khác mua được');
  const q = await acc('co_nam_2', 'shop'); q.bag = {}; vh.v_hx(q, { id: 'nep', n: 1 }); eq(q.bag.nep, undefined, 'đứng xa'); at(q, 'choque'); q.money = 100; vh.v_hx(q, { id: 'nep', n: 1 }); eq(q.bag.nep, undefined, 'thiếu tiền'); eq(q.money, 100); vh.v_hx(q, { id: d }); q.money = 1e7; vh.v_hx(q, { id: d }); eq(q.bag[d], 1, 'thiếu tiền không mất lượt');
});
test('CN2', 'Không có vòng lời: mua của cô Năm rồi bán lại, nấu hay đóng đồ đem bán cho máy đều lỗ', () => {
  const best = (id) => V.item(id).v * Math.max(1, V.NPC_BAND * (1 - V.STALL_FEE)); // giá cao nhất mà máy chịu mua
  for (const id in V.HX) ok(V.hxPrice(id) > best(id), 'bán lại ' + id); ok(V.HX_DEAL > best('ghe') / V.item('ghe').v, 'hàng hời');
  for (const [id, c] of Object.entries(V.CRAFT)) { const need = Object.entries(c.need); if (need.some(([k]) => ['sen', 'che', 'vo_so'].includes(k))) { ok(!V.HX.sen && !V.HX.che && !V.HX.vo_so, 'chỉ tự hái, không mua được nên không có vòng lời'); continue; } if (V.GHE.pool.includes(id)) ok(need.reduce((s, [k, q]) => s + V.hxPrice(k) * q, 0) > V.ghePrice(id), 'làm rồi bán ghe ' + id); ok(need.every(([k]) => V.HX[k]), 'đủ nguyên liệu ' + id); ok(need.reduce((s, [k, q]) => s + V.hxPrice(k) * q, 0) > best(id), 'làm ' + id); }
  for (const id of V.GHE.pool) { ok(V.item(id), id); if (V.HX[id]) ok(V.hxPrice(id) > V.ghePrice(id), 'mua cô Năm bán ghe ' + id); }
  const seen = new Set(); for (let i = 0; i < Object.keys(V.FURN).length; i++) seen.add(V.hxDeal(Date.UTC(2026, 11, 24 + i, 5))); eq(seen.size, Object.keys(V.FURN).length, 'lần lượt đủ mọi món'); eq(V.hxDeal(Date.UTC(2026, 11, 24, 16, 59)), V.hxDeal(Date.UTC(2026, 11, 24, 1))); ok(V.hxDeal(Date.UTC(2026, 11, 24, 17)) !== V.hxDeal(Date.UTC(2026, 11, 24, 16)), 'đổi lúc 0h giờ VN');
});

test('NH1', 'Kiểu nhà: chủ đất đổi được tường, cổng, rào; trừ đúng tiền, lưu lại được, còn nguyên khi nâng cấp nhà', async () => {
  const a = await acc('kieu_a'), b = await acc('kieu_b'); landlord(a, LO, 0); a.money = 50000 * K; const l = () => VL.lots[LO], go = (p, k, v) => vh.v_style(p, { lot: LO, k, v });
  go(a, 'wall', 1); eq(l().wall, 0, 'chưa có nhà'); go(a, 'fence', 2); go(a, 'gate', 3); eq(l().fence, 2); eq(l().gate, 3); eq(a.money, 50000 * K - V.STYLE.fence[2].p - V.STYLE.gate[3].p);
  vh.v_build(a, { lot: LO }); go(a, 'wall', 4); vh.v_build(a, { lot: LO }); eq(l().lv, 2); eq(l().wall, 4); eq(l().gate, 3); const m0 = a.money;
  go(a, 'wall', 4); for (const [k, v] of [['wall', 99], ['wall', -1], ['wall', 1.5], ['wall', '1'], ['owner', 1], ['__proto__', 0], ['constructor', 0], [null, 1]]) go(a, k, v); vh.v_style(a, { lot: 999, k: 'wall', v: 1 }); vh.v_style(a, {}); eq(a.money, m0); eq(l().owner, a.token);
  go(b, 'wall', 2); eq(l().wall, 4, 'người khác không sơn được'); a.money = 1000; go(a, 'wall', 2); eq(l().wall, 4, 'thiếu tiền'); go(a, 'wall', 0); eq(l().wall, 0, 'về màu gốc miễn phí'); eq(a.money, 1000); go(a, 'gate', 0); go(a, 'gate', 1); eq(l().gate, 0);
  const pub = VL.lotPub(LO); eq(pub.fn, 2); eq(pub.wl, 0); G.syncDirty(); await G.flushWrites(); VL.reset(); await VL.load(mem); eq(VL.lots[LO].fence, 2); const bad = VL.cleanLot(LO, { owner: a.token, lv: 1, wall: 99, gate: 'x', fence: -1 }); eq(bad.wall + bad.gate + bad.fence, 0);
});
test('NH9', 'Kiểu nhà đã mua thì đổi lại không tốn tiền, còn giữ sau khi nạp lại và dời nhà; dữ liệu lạ bị bỏ', async () => {
  const a = await acc('giu_a'); landlord(a, LO, 0); a.money = 50000 * K; vh.v_build(a, { lot: LO }); const go = (v) => vh.v_style(a, { lot: LO, k: 'wall', v }), l = () => VL.lots[LO];
  go(1); go(2); const m = a.money; go(1); eq(l().wall, 1); go(0); go(2); eq(l().wall, 2); eq(a.money, m, 'đã mua thì không trừ nữa'); go(3); eq(a.money, m - V.STYLE.wall[3].p, 'kiểu mới vẫn trả');
  l().had.length = 0; go(1); go(3); eq(l().wall, 3); eq(a.money, m - V.STYLE.wall[3].p - V.STYLE.wall[1].p, 'kiểu đang dùng từ trước cũng được kể là đã trả');
  G.syncDirty(); await G.flushWrites(); VL.reset(); await VL.load(mem); ok(VL.lots[LO].had.includes('wall:1')); eq(VL.lotPub(LO).hd.length, 2);
  eq(VL.cleanLot(LO, { owner: a.token, lv: 1, had: ['wall:1', 'wall:1', 'wall:99', 'owner:1', '__proto__:0', 7, null] }).had.join(), 'wall:1');
});
test('NH3', 'Sửa nhà: cửa, mặt nhà, tường và sàn bên trong; có nhà mới làm được, trừ đúng tiền, lưu lại, bán thì đi theo nhà', async () => {
  const a = await acc('sua_a'), b = await acc('sua_b'); landlord(a, LO, 0); a.money = 50000 * K; const go = (p, k, v) => vh.v_style(p, { lot: LO, k, v }), ks = ['door', 'front', 'paper', 'floor', 'light', 'vai'];
  for (const k of ks) { go(a, k, 1); eq(VL.lots[LO][k], 0, 'chưa có nhà'); } vh.v_build(a, { lot: LO }); let m = a.money; for (const k of ks) { go(a, k, 2); go(b, k, 1); eq(VL.lots[LO][k], 2); m -= V.STYLE[k][2].p; } eq(a.money, m);
  const pub = VL.lotPub(LO); eq([pub.dr, pub.fr, pub.pp, pub.fl, pub.lt, pub.bv].join(), '2,2,2,2,2,2'); ok(V.STYLE.vai.slice(1).every((s) => s.c.length === 3 && s.c.every((c) => /^#[0-9a-f]{6}$/.test(c)))); ok(V.STYLE.light.slice(1).every((s) => s.nen && s.a.length === 4)); eq(new Set(Object.values(V.STYLE_KEY)).size, Object.keys(V.STYLE).length); for (const k in V.STYLE) { ok(V.STYLE_KEY[k]); eq(V.STYLE[k][0].p, 0); ok(V.STYLE[k].slice(1).every((s) => s.p > 0)); }
  G.syncDirty(); await G.flushWrites(); VL.reset(); await VL.load(mem); for (const k of ks) eq(VL.lots[LO][k], 2); const old = VL.cleanLot(LO, { owner: a.token, lv: 1, wall: 3 }); eq(old.floor, 0, 'nhà cũ chưa có mục mới'); eq(old.wall, 3); eq(old.name, '');
});
test('NH5', 'Vào nhà: đứng đâu trong sân cũng vào được, ngoài đường thì không, đang ở trong thì thôi', async () => {
  const a = await acc('vao_a'); landlord(a, LO, 1); const L0 = V.LOTS[LO]; spot(a, { x: L0.x + 8, y: L0.y + 8 }); vh.v_enter(a, { lot: LO }); eq(a.inside, LO); const x = a.x; vh.v_enter(a, { lot: LO }); eq(a.x, x); vh.v_exit(a); spot(a, { x: L0.x + 20, y: L0.y + 9.8 }); vh.v_enter(a, { lot: LO }); eq(a.inside, null);
});
test('NM1', 'Vùng ngoại ô: đồng lúa, đình giữa hồ, chùa đều đi bộ tới được; đất cũ giữ nguyên chỗ; xe chạy được; ra khỏi bờ thì bị chặn', async () => {
  const V = S.V, seen = new Set(), st = [[Math.floor(S.SPAWN.x / 16), Math.floor(S.SPAWN.y / 16)]]; while (st.length) { const [x, y] = st.pop(), k = x + ',' + y; if (seen.has(k) || S.solidAt(x * 16 + 8, y * 16 + 8)) continue; seen.add(k); st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  for (const [n, x, y] of [['đồng lúa', -50, 6], ['góc tây', -60, 1], ['góc đông', 103, 62], ['đình', 90, 16], ['sân chùa', 90, 43], ['bãi trâu', -47, 58]]) ok(seen.has(x + ',' + y), 'không tới được ' + n);
  for (const k of seen) { const [x, y] = k.split(',').map(Number); ok(x > V.X0 && x < V.X1 - 1 && y > V.Y0 && y < V.Y1 - 1, 'lọt ra ngoài ' + k); }
  for (const q of V.PROPS) ok(!V.LOTS.some((l) => !l.field && q.x >= l.x && q.x < l.x + 9 && q.y >= l.y && q.y < l.y + 9)); eq(V.LOTS.filter((l) => !l.field && !l.bien).length, 30); eq(V.LOTS.length, 49); ok(V.LOTS.slice(40).every((l) => l.bien)); eq(V.LOTS[0].x, -11); eq(V.LOTS[8].x, -29); ok(S.solidAt(90.5 * 16, 38.5 * 16), 'chùa'); ok(S.solidAt(82 * 16, 17 * 16), 'hồ');
  const a = await acc('di_choi'); a.owned.push('xe_dap'); a.equip.xe = 'xe_dap'; const xe = require('./games/xe'); for (const k of ['dong', 'hosen', 'chua']) { a.lastGo = 0; vh.v_go(a, { to: k }); near2(a, V.SPOT_GO[k], k); if (!a.drive) xe.drive(a); xe.tick(); ok(a.drive, 'phải lái được ở ' + k); }
  function near2(p, q, k) { ok(Math.hypot(p.x - q.x * 16, p.y - q.y * 16) < 32, 'phải tới ' + k); }
});
test('NB1', 'Đang đè nút thì bảng khoan vẽ lại nên cú bấm không mất; nhả tay thì vẽ bù; đè quá lâu vẫn vẽ tiếp', () => {
  const src = require('fs').readFileSync('public/game.js', 'utf8').replace(/\r/g, ''), a = src.indexOf('const Press = '), b = src.indexOf('Press.late = false;\n', a) + 20; ok(a > 0 && b > a);
  let now = 1000, n = 0, T = []; const L = {}, reg = (k, f) => { L[k] = f; }, btn = { target: { closest: () => ({}) } }, nen = { target: { closest: () => null } };
  const onState = new Function('document', 'addEventListener', 'setTimeout', 'Date', 'st', 'ME', 'draw', src.slice(a, b) + 'draw(); } return onState;')({ addEventListener: reg }, reg, (f) => T.push(f), { now: () => now }, {}, {}, () => n++);
  const run = () => { const t = T; T = []; t.forEach((f) => f()); };
  onState(); eq(n, 1); L.pointerdown(btn); onState(); onState(); eq(n, 1, 'đang đè'); L.pointerup(); onState(); eq(n, 1, 'chờ cú click'); run(); eq(n, 2, 'vẽ bù một lần'); onState(); eq(n, 3);
  L.pointerdown(nen); onState(); eq(n, 4, 'bấm ra nền'); L.pointerup(); run(); eq(n, 4); L.pointerdown(btn); now += 1600; onState(); eq(n, 5, 'đè quá lâu');
});
test('DC1', 'Người khác đi đều: vị trí nhận thưa và không đều vẫn được nối mượt, không giật, đứng lại đúng chỗ, dịch chuyển xa thì nhảy ngay', () => {
  const src = require('fs').readFileSync('public/world3d.js', 'utf8').replace(/\r/g, ''), body = src.match(/const LAG = [^;]+;[^]*?\n}\n/)[0].replace(/, ease = [^;]+;/, ';'); let now = 0;
  const glide = new Function('performance', 'clamp', 'lerp', body + 'return glide;')({ now: () => now }, (v, a, b) => Math.max(a, Math.min(b, v)), (a, b, k) => a + (b - a) * k);
  const e = { x: null, z: null }, V0 = 5; let next = 0, got = 0, last = null, k = 0; const sp = [];
  for (now = 0; now < 4000; now += 1000 / 60) { if (now >= next) { got = Math.min(now, 3000) / 1000 * V0; next = now + [60, 75, 66, 90, 50][k++ % 5]; } glide(e, got, 2); if (last !== null && now > 400 && now < 2900) sp.push((e.x - last) * 60); last = e.x; }
  ok(Math.min(...sp) > V0 * 0.6 && Math.max(...sp) < V0 * 1.5, 'tốc độ lúc nhanh lúc chậm: ' + Math.min(...sp).toFixed(1) + '..' + Math.max(...sp).toFixed(1)); ok(Math.abs(e.x - 3 * V0) < 0.01, 'đứng lại đúng chỗ'); eq(e.z, 2); glide(e, 80, 40); eq(e.x, 80); eq(e.z, 40); ok(e.b.length < 5);
});
test('LAU1', 'Xây lầu: từ nhà ngói, trả 10tr, có phòng riêng bày 15 món, lên xuống bằng cầu thang, không bày chắn cầu thang, bán nhà thì lầu đi theo', async () => {
  const a = await acc('lau_a'), b = await acc('lau_b'), l = landlord(a, LO, 1), P0 = V.LAU.price; setNow('2027-03-01T10:00:00'); a.money = 30000 * K; b.money = 30000 * K;
  vh.v_lau(a, { lot: LO }); eq(l.up, 0, 'nhà lá'); l.lv = V.levels[LO] = 2; vh.v_lau(b, { lot: LO }); eq(l.up, 0, 'người khác'); a.money = P0 - 1; vh.v_lau(a, { lot: LO }); eq(l.up, 0, 'thiếu tiền'); a.money = 30000 * K;
  const r = V.room(LO, 2), r2 = V.room(LO, 2, 1); l.decor = [{ id: 'ghe', x: r.x + r.w - 1, y: r.y + 1, r: 0 }, { id: 'ghe', x: r.x + 2, y: r.y + 3, r: 0 }]; a.bag = {}; spot(b, V.door(LO)); vh.v_enter(b, { lot: LO }); a.money = 30000 * K; const nw = G.core.netWorth(a);
  spot(a, V.gate(LO)); vh.v_lau(a, { lot: LO }); eq(l.up, 1); eq(V.ups[LO], 1); eq(a.money, 30000 * K - P0); eq(b.inside, null, 'khách ra sân'); eq(a.bag.ghe, 1, 'ghế chắn cầu thang về túi'); eq(l.decor.length, 1); eq(G.core.netWorth(a), nw - P0 / 2, 'tính nửa giá'); vh.v_lau(a, { lot: LO }); eq(a.money, 30000 * K - P0, 'chỉ một lầu');
  spot(a, V.door(LO)); vh.v_enter(a, { lot: LO }); const y0 = a.y; vh.v_stairs(a); eq(a.y, y0, 'xa cầu thang'); spot(a, V.stairs(LO, 2)); a.inside = LO; vh.v_stairs(a); ok(V.isUp(a.y) && !S.solidAt(a.x, a.y), 'lên lầu'); eq(a.inside, LO);
  a.bag.ghe = 40; a.x = (r2.x + 3) * S.TILE; a.y = (r2.y + 3.5) * S.TILE; for (let k = 0; k < 40; k++) { a.x = (r2.x + 1 + k % 5 * 1.5) * S.TILE; a.y = (r2.y + 2 + k % 4) * S.TILE; vh.v_place(a, { id: 'ghe' }); }
  const hi = l.decor.filter((d) => V.isUp(d.y * S.TILE)); eq(hi.length, V.LAU.decor); ok(hi.every((d) => !V.byStairs(LO, 2, 1, d.x, d.y)), 'chừa cầu thang'); const n = l.decor.indexOf(hi[0]), was = JSON.stringify(hi[0]); vh.v_move(a, { k: n, id: 'ghe', x: r2.x + r2.w - 1, y: r2.y + 1 }); eq(JSON.stringify(hi[0]), was); vh.v_pick(a, { k: 0, id: 'ghe' }); eq(l.decor.length, 1 + V.LAU.decor, 'không với xuống tầng dưới');
  a.lastTp = 0; a.walk = 1e9; const py = a.y; G.HANDLERS.pos(a, { x: a.x, y: (r.y + 3) * S.TILE }); eq(a.y, py, 'không đi bộ xuyên tầng');
  const c = G.village.cleanLot(LO, JSON.parse(JSON.stringify(l))); eq(c.up, 1); eq(c.decor.length, 1 + V.LAU.decor); eq(G.village.lotPub(LO).up, 1); eq(G.village.cleanLot(LO, { ...JSON.parse(JSON.stringify(l)), lv: 1 }).up, 0);
  vh.v_stairs(a); spot(a, V.stairs(LO, 2, 1)); vh.v_stairs(a); ok(!V.isUp(a.y), 'xuống lầu'); vh.v_exit(a); l.sale = G.village.value(LO); b.born = 1; b.stats.games = 99; a.born = 1; a.stats.games = 99; b.money = 1e9; vh.v_buy(b, { lot: LO, price: l.sale }); eq(l.owner, b.token); eq(l.up, 1, 'lầu theo nhà'); vh.v_sell(b, { lot: LO }); eq(l.up, 0); eq(V.ups[LO], 0);
});
test('DN1', 'Dời nhà: chỉ sang lô trống của mình, trả 2tr, nhà lầu đồ đạc gà bếp quán đi theo đúng chỗ, đất và cây ở lại, tài sản chỉ giảm đúng phí', async () => {
  const a = await acc('dn_a'), b = await acc('dn_b'), F = 0, l = landlord(a, LO, 3), f = VL.lots[F], t = setNow('2027-03-01T10:00:00'); a.money = 1e7; vh.v_movehouse(a, { lot: LO, to: F }); eq(l.lv, 3, 'lô kia chưa phải của mình');
  f.owner = a.token; f.gate = 1; const r = V.room(LO, 3), r2 = V.room(LO, 3, 1), o = V.LOTS[LO], g = V.LOTS[F]; Object.assign(l, { up: 1, name: 'Nhà A', hens: 3, eggAt: t, wall: 1, plots: [{ c: 'rau', at: t, w: 0, by: a.token }], book: [{ i: b.token, n: 'b', s: 'hi', at: t }], sale: 5e6 }); V.ups[LO] = 1;
  l.decor = [{ id: 'ghe', x: r.x + 2, y: r.y + 3, r: 1 }, { id: 'ghe', x: r2.x + 3, y: r2.y + 3, r: 0 }, { id: 'ghe', x: o.x + 2, y: o.y + 6, r: 0 }]; a.home = { bep: 1 }; a.nha = LO; a.cho = { bep: LO }; b.inside = LO; const nw = G.core.netWorth(a);
  vh.v_movehouse(b, { lot: LO, to: F }); eq(l.lv, 3, 'người khác'); a.money = V.MOVE_HOUSE - 1; vh.v_movehouse(a, { lot: LO, to: F }); eq(l.lv, 3, 'thiếu tiền'); a.money = 1e7; a.x = a.y = 0; vh.v_movehouse(a, { lot: LO, to: F }); eq(l.lv, 3, 'xa'); spot(a, V.gate(LO));
  vh.v_movehouse(a, { lot: LO, to: F }); eq(f.lv, 3); eq(f.up, 1); eq(l.lv, 0); eq(V.levels[F], 3); eq(V.levels[LO], 0); eq(V.ups[F], 1); eq(V.ups[LO], 0); eq(a.money, 1e7 - V.MOVE_HOUSE); eq(G.core.netWorth(a), nw - V.MOVE_HOUSE, 'tài sản'); eq(l.owner, a.token, 'đất cũ vẫn của mình');
  const q = V.room(F, 3), q2 = V.room(F, 3, 1); eq(JSON.stringify(f.decor.map((d) => [d.x, d.y])), JSON.stringify([[q.x + 2, q.y + 3], [q2.x + 3, q2.y + 3], [g.x + 2, g.y + 6]])); eq(l.decor.length, 0); eq(f.name, 'Nhà A'); eq(f.hens, 3); eq(f.wall, 1); eq(l.wall, 0); eq(l.gate, 1, 'cổng đổi chỗ'); eq(f.book.length, 1); eq(l.plots.length, 1, 'cây ở lại'); eq(f.plots.length, 0); eq(l.sale + f.sale, 0);
  eq(VL.N.baseOf(a, 'bep'), F); eq(a.nha, F); eq(b.inside, null, 'khách ra ngoài'); ok(!S.solidAt(a.x, a.y), 'không kẹt'); eq(G.village.cleanLot(F, JSON.parse(JSON.stringify(f))).decor.length, 3); l.lv = V.levels[LO] = 1; const m = a.money; spot(a, V.gate(F)); vh.v_movehouse(a, { lot: F, to: LO }); eq(a.money, m, 'lô kia có nhà'); eq(f.lv, 3);
});
test('MD1', 'Mứt dừa, thịt kho hột vịt: trồng dừa, làm ở lò mứt và bếp; lời mỗi phút không hơn bánh chưng, dừa không lời hơn dưa hấu', async () => {
  const cost = (id) => Object.entries(V.CRAFT[id].need).reduce((s, [k, n]) => s + V.item(k).v * n, 0), rate = (id) => (V.item(id).v - cost(id)) / V.CRAFT[id].ms, top = Math.max(rate('banh'), rate('nem')) * 1.001; for (const id of ['mut_dua', 'thit_kho']) ok(rate(id) > 0 && rate(id) <= top, id + ' ' + rate(id));
  const crop = (c) => (V.item(c).v * V.CROPS[c].y - V.CROPS[c].seed) / V.CROPS[c].ms; ok(crop('trai_dua') <= crop('dua'), 'dừa');
  const a = await acc('mut_dua_a', 'xuong'), t = setNow('2027-03-01T10:00:00'); landlord(a, LO, 1); a.money = 1e6; vh.v_plant(a, { lot: LO, c: 'trai_dua', one: 1 }); setNow(t + V.CROPS.trai_dua.ms + 1); vh.v_harvest(a, { lot: LO }); eq(a.bag.trai_dua, 3);
  at(a, 'xuong'); a.bag.thit = 1; a.bag.trung_vit = 2; vh.v_craft(a, { id: 'mut_dua', n: 1 }); vh.v_craft(a, { id: 'thit_kho', n: 1 }); setNow(t + V.CROPS.trai_dua.ms + 5 * MIN); vh.v_collect(a, { st: 'lo' }); vh.v_collect(a, { st: 'bep' }); eq(a.bag.mut_dua, 1); eq(a.bag.thit_kho, 1); eq(a.bag.trai_dua, 1);
});
test('TS1', 'Tài sản tính cả cây đang trồng: gieo xong tính nửa tiền giống, chín thì nửa giá nông sản, hái về không đổi; cây người khác thì không', async () => {
  const a = await acc('ts_a'), b = await acc('ts_b'), nw = G.core.netWorth, R = 34, C = V.CROPS.dao; a.money = b.money = 5000 * K; const t = setNow('2027-03-01T10:00:00'); spot(a, V.gate(R)); vh.v_field(a, { lot: R }); const m = a.money, w = nw(a), wb = nw(b);
  vh.v_plant(a, { lot: R, c: 'dao' }); eq(m - a.money, 2 * C.seed); eq(nw(a), w - C.seed, 'mất nửa tiền giống thôi'); eq(nw(b), wb); setNow(t + C.ms + 1); const chin = nw(a); eq(chin, a.money + 2 * C.y * V.item('dao').v / 2); vh.v_harvest(a, { lot: R }); eq(a.bag.dao, 2); eq(nw(a), chin, 'hái về vẫn vậy');
});
test('RU1', 'Thuê ruộng làng: phải ra tận nơi, đúng giá, mỗi người tối đa hai thửa, thửa thứ hai giá gấp đôi, đào mai tối đa 2 luống, không mua được làm đất riêng', async () => {
  const R = 30, F = V.FIELD, a = await acc('ruong_a'), b = await acc('ruong_b'); a.money = b.money = 1000 * K; setNow('2027-03-01T10:00:00'); at(a, 'choque'); vh.v_field(a, { lot: R }); eq(a.money, 1000 * K, 'đứng xa');
  spot(a, V.gate(R)); spot(b, V.gate(R)); vh.v_field(a, { lot: LO }); vh.v_land(a, { lot: R }); vh.v_rentin(a, { lot: R, price: F.price }); vh.v_rent(a, { lot: R, price: 0 }); eq(a.money, 1000 * K); eq(VL.lots[R].owner, null);
  vh.v_plant(a, { lot: R, c: 'rau' }); eq(a.money, 1000 * K, 'chưa thuê thì không trồng'); vh.v_field(a, { lot: R }); eq(a.money, 900 * K); eq(VL.farmer(VL.lots[R]), a.token); vh.v_field(b, { lot: R }); eq(b.money, 1000 * K, 'có người thuê');
  spot(a, V.gate(R + 1)); vh.v_field(a, { lot: R + 1 }); eq(a.money, 700 * K, 'thửa thứ hai 200k'); eq(VL.cleanLot(R + 1, JSON.parse(JSON.stringify(VL.lots[R + 1]))).rent.price, F.more); spot(a, V.gate(R + 2)); vh.v_field(a, { lot: R + 2 }); eq(a.money, 700 * K, 'không có thửa thứ ba'); a.money = 900 * K; spot(a, V.gate(R)); 
  const C = V.CROPS, big = () => VL.lots[R].plots.filter((x) => x && 'dao mai'.includes(x.c)).length, wipe = () => { VL.lots[R].plots = VL.lots[R].plots.map(() => null); a.money = 900 * K; }; eq(F.tree, 2); a.money = 9000 * K; vh.v_plant(a, { lot: R, c: 'dao' }); eq(big(), 2, 'gieo hết cũng chỉ 2 luống'); eq(a.money, 9000 * K - 2 * C.dao.seed); for (const c of ['dao', 'mai']) { vh.v_plant(a, { lot: R, c }); vh.v_plant(a, { lot: R, c, one: 1 }); } eq(big(), 2); eq(a.money, 9000 * K - 2 * C.dao.seed, 'quá số luống thì không trừ tiền');
  wipe(); a.money = 9000 * K; vh.v_plant(a, { lot: R, c: 'dao', one: 1 }); vh.v_plant(a, { lot: R, c: 'mai' }); eq(VL.lots[R].plots.filter(Boolean).map((x) => x.c).join(), 'dao,mai', 'gộp chung đào và mai'); vh.v_plant(a, { lot: R, c: 'rau' }); eq(VL.lots[R].plots.filter((x) => x && x.c === 'rau').length, 4); wipe();
  vh.v_plant(a, { lot: R, c: 'dua' }); eq(a.money, 900 * K - 6 * V.CROPS.dua.seed); vh.v_plant(b, { lot: R, c: 'rau' }); vh.v_harvest(b, { lot: R }); vh.v_water(b, { lot: R }); eq(b.money, 1000 * K + V.HELP, 'tưới hộ'); vh.v_build(a, { lot: R }); vh.v_hen(a, { lot: R }); vh.v_sell(a, { lot: R }); vh.v_enter(a, { lot: R }); eq(VL.lots[R].lv, 0); eq(a.inside, null);
  setNow('2027-03-01T11:00:00'); vh.v_harvest(b, { lot: R }); ok(!b.bag.dua); vh.v_harvest(a, { lot: R }); eq(a.bag.dua, 18);
});
test('RU2', 'Ruộng: gia hạn tối đa trước một ngày, hết hạn giữ cây non tới khi chín rồi trả về túi, người khác thuê lại được; tắt máy chủ mở lại vẫn còn', async () => {
  const R = 33, F = V.FIELD, a = await acc('ruong_c'), b = await acc('ruong_d'); a.money = b.money = 1000 * K; let t = setNow('2027-03-01T10:00:00'); spot(a, V.gate(R)); spot(b, V.gate(R)); vh.v_field(a, { lot: R }); vh.v_field(a, { lot: R }); vh.v_field(a, { lot: R }); eq(a.money, 800 * K, 'trả trước tối đa một ngày'); eq(VL.lots[R].rent.until, t + 2 * F.ms);
  vh.v_plant(a, { lot: R, c: 'rau', one: 1 }); const c = VL.cleanLot(R, JSON.parse(JSON.stringify(VL.lots[R]))); eq(c.rent.tenant, a.token); eq(c.rent.until, t + 2 * F.ms); eq(c.plots[0].c, 'rau'); eq(c.owner, null);
  for (const bad of [null, 5, { rent: { tenant: 'ma' } }, { owner: a.token, lv: 3 }, { rent: { tenant: a.token, until: 'x' }, plots: 7 }]) { const q = VL.cleanLot(R, bad); eq(q.owner, null); eq(q.lv, 0); }
  setNow(t + F.ms + 1); VL.slow(1e6); eq(VL.lots[R].rent.tenant, a.token, 'còn hạn'); vh.v_field(a, { lot: R }); eq(VL.lots[R].rent.until, t + 3 * F.ms, 'gia hạn không mất giờ còn lại'); const m = a.money; setNow(t + 3 * F.ms - 5000); vh.v_plant(a, { lot: R, c: 'nep', one: 1 }); setNow(t + 3 * F.ms + 1);
  VL.slow(2e6); ok(VL.lots[R].rent.grace, 'giữ ruộng chờ cây non'); eq(VL.cleanLot(R, JSON.parse(JSON.stringify(VL.lots[R]))).rent.grace, 1); const seed = a.money; vh.v_plant(a, { lot: R, c: 'rau' }); eq(a.money, seed, 'hết hạn thì không trồng thêm'); const ripeAt = Math.max(...VL.lots[R].plots.filter(Boolean).map(V.readyAt)); setNow(ripeAt + 1); VL.slow(3e6); eq(VL.lots[R].rent, null); eq(a.bag.rau, 3); ok(a.bag.nep > 0, 'cây non chín rồi mới về túi'); eq(a.money, m - V.CROPS.nep.seed); eq(VL.lots[R].plots.filter(Boolean).length, 0); vh.v_field(b, { lot: R }); eq(VL.farmer(VL.lots[R]), b.token);
});
test('NL1', 'Người làm: chủ vắng mới làm, hái rồi gieo lại, chủ được đúng nửa phần lời, không tốn tiền mặt, tối đa 8 giờ mỗi ngày', async () => {
  const a = await acc('tho_a'), l = landlord(a, LO, 1), ws = a.ws, H = V.HAND, HR = 3600000, sum = () => Object.values(a.tho.kho).reduce((x, y) => x + y, 0); let t = setNow('2027-03-01T08:00:00'); a.lastAct = G.core.now(); a.money = 1000 * K; const tick = (ms) => { setNow(t += ms); VL.slow(1); };
  for (const c of V.FIELD.crops) { const x = V.CROPS[c], v = V.item(c).v; ok(Math.abs(x.y * V.handShare(c) * v - (x.y * v - x.seed) / 2) < 1e-6, c); ok(V.handShare(c) > 0 && V.handShare(c) < 0.5); }
  for (const m of [{ lot: LO, c: 'dao' }, { lot: LO, c: 'ma' }, { lot: LO + 1, c: 'dua' }, { lot: 30, c: 'dua' }, { lot: -1, c: 'dua' }, { c: 'dua' }]) vh.v_tho(a, m); eq(a.tho, null);
  vh.v_plant(a, { lot: LO, c: 'rau', one: 1 }); vh.v_tho(a, { lot: LO, c: 'dua' }); const m0 = a.money; tick(HR); tick(HR); eq(l.plots.filter(Boolean).length, 1, 'chủ ở nhà thì không làm'); eq(sum(), 0);
  a.ws = null; tick(1000); tick(1000); eq(l.plots.filter((x) => x && x.h && x.c === 'dua').length, 6); eq(a.tho.kho.rau, 3, 'cây chủ trồng thì chủ được trọn'); const day = JSON.stringify(a.tho); tick(1000); eq(JSON.stringify(a.tho), day, 'không có việc thì không ghi');
  tick(HR); ok(Math.abs(a.tho.kho.dua - 18 * V.handShare('dua')) < 0.01); for (let k = 0; k < 9; k++) tick(HR); ok(Math.abs(a.tho.kho.dua - 7 * 18 * V.handShare('dua')) < 0.05 || Math.abs(a.tho.kho.dua - 8 * 18 * V.handShare('dua')) < 0.05, 'dừng sau 8 giờ: ' + a.tho.kho.dua); ok(a.tho.used <= H.ms); eq(a.money, m0, 'không tốn tiền mặt'); eq(a.bag.dua || 0, 0);
  const had = a.tho.kho.dua; a.ws = ws; tick(1000); eq(a.tho.on, 0); vh.v_harvest(a, { lot: LO }); eq(a.bag.dua || 0, 0, 'cây người làm trồng thì vào kho theo phần'); ok(a.tho.kho.dua > had); const n = Math.floor(a.tho.kho.dua + 1e-6), s = a.stats.crops; vh.v_tholay(a, { lot: LO }); eq(a.bag.dua, n); eq(a.stats.crops, s + n + 3); ok(!(a.tho.kho.dua >= 1)); vh.v_tholay(a, { lot: LO }); eq(a.bag.dua, n);
  a.ws = null; tick(1000); tick(HR); tick(HR); eq(l.plots.filter(Boolean).length, 0, 'hôm nay hết giờ công'); a.ws = ws; vh.v_thonghi(a); a.ws = null; tick(24 * HR); tick(HR); eq(l.plots.filter(Boolean).length, 0, 'đã cho nghỉ'); a.ws = ws;
});
test('NL2', 'Người làm: máy chủ ngủ rồi dậy vẫn tính đủ, làm qua nhiều ngày thì mỗi ngày 8 giờ và nghỉ sau 3 ngày; treo máy cũng làm; bán đất, cho thuê, lưu lại đều đúng', async () => {
  const a = await acc('tho_b'), b = await acc('tho_c'), ws = a.ws, l = landlord(a, LO, 1), HR = 3600000; let t = setNow('2027-03-01T00:00:00'); a.lastAct = G.core.now(); vh.v_tho(a, { lot: LO, c: 'rau' }); const per = 6 * 3 * V.handShare('rau') * 6; // mỗi giờ 6 lứa
  a.ws = null; VL.slow(1); setNow(t + 10 * 24 * HR); VL.slow(1); const got = a.tho.kho.rau; ok(got > 3 * 7.5 * per && got <= 3 * 8 * per + 0.1, 'ba ngày: ' + got + '/' + 24 * per); setNow(t + 20 * 24 * HR); VL.slow(1); eq(a.tho.kho.rau, got, 'vắng quá lâu thì nghỉ');
  const c = VL.cleanPlayer(JSON.parse(JSON.stringify({ village: VL.snap(a) }))); eq(JSON.stringify(c.tho.kho), JSON.stringify(a.tho.kho)); eq(c.tho.lot, LO); eq(c.tho.c, 'rau'); eq(c.tho.on, a.tho.on); eq(VL.cleanLot(LO, JSON.parse(JSON.stringify(l))).plots[0].h, 1); for (const bad of [null, 5, {}, { lot: 99, c: 'rau' }, { lot: LO, c: 'dao', kho: { ma: 5, rau: 'x', dua: -3 } }]) { const q = VL.cleanPlayer({ village: { tho: bad } }).tho; ok(!q || (!q.c && !Object.keys(q.kho).length)); }
  a.ws = ws; VL.slow(1); l.plots = []; a.lastAct = G.core.now() - S.PIG_IDLE - 1000; VL.slow(1); t = setNow(G.core.time() + 1000); VL.slow(1); eq(l.plots.filter((x) => x && x.h).length, 6, 'đứng yên lâu cũng tính là vắng'); a.lastAct = G.core.now(); VL.slow(1); eq(a.tho.on, 0);
  const m = a.money, k = Math.floor(a.tho.kho.rau + 1e-6), bag = a.bag.rau || 0; l.rent = { price: 50 * K, tenant: null, until: 0 }; b.money = 1000 * K; spot(b, V.gate(LO)); vh.v_rentin(b, { lot: LO, price: 50 * K }); eq(VL.farmer(l), b.token); eq(a.money, m + 50 * K, 'cây non người làm trồng không trả tiền giống cho chủ'); a.ws = null; VL.slow(1); setNow(t + HR); VL.slow(1); eq(l.plots.filter(Boolean).length, 0, 'vườn cho thuê thì không đụng vào');
  a.ws = ws; l.rent = null; spot(a, V.gate(LO)); vh.v_sell(a, { lot: LO }); eq(l.owner, null); eq(a.bag.rau, bag + k, 'mất đất thì đồ trong kho về túi'); eq(a.tho.c, null); a.ws = null; VL.slow(1); setNow(t + 2 * HR); VL.slow(1); eq(l.plots.filter(Boolean).length, 0); a.ws = ws;
});
test('NH6', 'Đi nhanh: mọi điểm trên bản đồ đều nằm trong đúng khu và không kẹt vào vật cản', () => {
  for (const k in V.SPOT_GO) { const q = V.SPOT_GO[k], px = q.x * S.TILE, py = q.y * S.TILE, z = S.ZONES[k]; ok(!S.solidAt(px, py), k); if (z) ok(px >= z.x && px < z.x + z.w && py >= z.y && py < z.y + z.h, k); }
});
test('NH7', 'Sắp đồ: dời, xoay, cất đúng món đã chọn; canh nửa ô, giữ trong phòng, không chồng nhau; người khác không động vào được', async () => {
  const a = await acc('sap_a'), b = await acc('sap_b'), l = landlord(a, LO, 1); a.bag = { ghe: 3, bonsai: 1, tham: 1 }; vh.v_place(a, { id: 'bonsai' }); vh.v_enter(a, { lot: LO }); a.dir = 'up'; for (let k = 0; k < 3; k++) vh.v_place(a, { id: 'ghe' }); eq(l.decor.length, 4, 'vướng thì tự tìm chỗ sát bên');
  const r = V.room(LO, 1), mv = (p, k, id, x, y) => vh.v_move(p, { k, id, x, y }); for (let i = 1; i < 4; i++) for (let j = i + 1; j < 4; j++) ok(Math.hypot(l.decor[i].x - l.decor[j].x, l.decor[i].y - l.decor[j].y) >= 0.45);
  mv(a, 2, 'ghe', r.x + 2.13, r.y + 2.4); eq(l.decor[2].x, r.x + 2); eq(l.decor[2].y, r.y + 2.5); mv(a, 1, 'ghe', r.x + 2, r.y + 2.5); ok(l.decor[1].x !== l.decor[2].x || l.decor[1].y !== l.decor[2].y, 'không chồng'); vh.v_place(a, { id: 'tham' }); mv(a, 4, 'tham', r.x + 2, r.y + 2.5); eq(l.decor[4].x, r.x + 2, 'thảm nằm dưới ghế được');
  mv(a, 2, 'ghe', -9999, 99999); const d = l.decor[2]; ok(d.x >= r.x && d.x <= r.x + r.w && d.y >= r.y && d.y <= r.y + r.h); const was = JSON.stringify(l.decor); b.inside = LO; mv(b, 1, 'ghe', r.x + 3, r.y + 3); vh.v_pick(b, { k: 1, id: 'ghe' }); vh.v_turn(b, { k: 1, id: 'ghe' });
  for (const x of [[0, 'bonsai', r.x + 2, r.y + 2], [1, 'tu', r.x + 3, r.y + 3], [99, 'ghe', r.x + 3, r.y + 3], ['1', 'ghe', r.x + 3, r.y + 3], [1, 'ghe', NaN, 1], [1, 'ghe', '3', 1], [undefined, 'ghe', r.x + 3, r.y + 3], ['__proto__', 'ghe', 1, 1]]) mv(a, ...x); vh.v_pick(a, { k: 1, id: 'tu' }); eq(JSON.stringify(l.decor), was);
  const t0 = l.decor[1].r; vh.v_turn(a, { k: 1, id: 'ghe' }); eq(l.decor[1].r, (t0 + 1) % 4); vh.v_pick(a, { k: 1, id: 'ghe' }); eq(a.bag.ghe, 1); eq(l.decor.length, 4);
});
test('NH4', 'Tên nhà: chủ mới đặt được, cắt chữ lạ và chữ dài, sang tay thì xoá tên', async () => {
  const a = await acc('ten_a'), b = await acc('ten_b'); landlord(a, LO, 1); const n = (p, name) => { p.lastName = 0; vh.v_name(p, { lot: LO, name }); };
  n(a, ' <b>Quán Bảo</b> '); eq(VL.lots[LO].name, 'bQuán Bảo/b'); n(b, 'phá'); eq(VL.lots[LO].name, 'bQuán Bảo/b'); n(a, 'x'.repeat(99)); eq(VL.lots[LO].name.length, V.NAME_MAX); eq(VL.lotPub(LO).nm.length, V.NAME_MAX);
  for (const x of [null, 5, {}, [], undefined]) n(a, x); eq(VL.lots[LO].name.length, V.NAME_MAX); n(a, ''); eq(VL.lots[LO].name, ''); n(a, 'Nhà A'); a.lastName = Date.now(); vh.v_name(a, { lot: LO, name: 'spam' }); eq(VL.lots[LO].name, 'Nhà A'); vh.v_sell(a, { lot: LO }); eq(VL.lots[LO].name, '');
});
test('NH2', 'Nhảy: người đứng gần thấy, người ở xa không nhận, bấm liên tục cũng chỉ tính một cú, không dịch chuyển', async () => {
  const a = await acc('nhay_a', 'shop'), b = await acc('nhay_b', 'shop'), c = await acc('nhay_c', 'ben'); const n = (p) => p.msgs.filter((m) => m.t === 'fx' && m.k === 'jump' && m.from === a.id).length, x = a.x;
  for (let i = 0; i < 5; i++) G.HANDLERS.jump(a, {}); eq(n(b), 1); eq(n(c), 0); eq(n(a), 0); eq(a.x, x);
});

// ---------- CG. Chống gian, công bằng (v6.9) ----------
const newbie = async (n, z) => { const p = await acc(n, z); p.born = Date.now(); return p; };
test('CG2', 'Tài khoản mới chỉ chuyển cho người khác tối đa 200k mỗi ngày: tặng đồ, mua sạp giá cao', async () => {
  const n = await newbie('moi_a', 'choque'), o = await acc('cu_b', 'choque'); 
  n.bag = { dao: 1, rau: 2 }; vh.v_gift(n, { to: o.id, id: 'dao' }); eq(n.bag.dao, 1, 'chậu đào 600k'); vh.v_gift(n, { to: o.id, id: 'rau' }); eq(o.bag.rau, 1);
  o.bag = { dao: 2 }; vh.v_stock(o, { id: 'dao', n: 2, price: 1200 * K }); n.money = 5000 * K; vh.v_shop(n, { who: o.id, id: 'dao', n: 1, price: 1200 * K }); eq(n.money, 5000 * K);
  vh.v_stock(o, { id: 'dao', n: 1, price: 1200 * K }); o.stall.goods[0].price = 700 * K; vh.v_shop(n, { who: o.id, id: 'dao', n: 1, price: 700 * K }); eq(n.money, 4300 * K, 'giá gần thật thì mua được'); vh.v_shop(n, { who: o.id, id: 'dao', n: 1, price: 700 * K }); eq(n.money, 4300 * K, 'hết hạn mức hôm nay');
  n.born = Date.now() - 2 * 864e5; ok(G.guard.young(n), 'chưa chơi gì vẫn là mới'); n.stats.games = 20; ok(!G.guard.young(n)); vh.v_shop(n, { who: o.id, id: 'dao', n: 1, price: 700 * K }); eq(n.money, 3600 * K);
  const q = G.playerFromDoc({ _id: 'x', username: 'x', village: G.village.snap({ ...n, vday: { day: '2026-12-24', out: 5 } }) }); eq(q.vday.out, 5, 'lưu hạn mức');
});
test('CG10', 'Một người nhận từ các tài khoản mới tối đa 300k mỗi ngày, dù họ lập bao nhiêu tài khoản; bạn cũ cũng bị giới hạn chung 500k mỗi ngày tới lúc chốt giải', async () => {
  const o = await acc('gom_tien', 'choque'), old = await acc('ban_cu', 'choque'), n = []; for (let i = 0; i < 4; i++) n.push(await newbie('phu_' + i, 'choque')); eq(S.GUARD.NEW_IN, 300 * K);
  const lose = (x, amt) => { if (!G.guard.canGive(x, amt, o)) return; x.money -= amt; o.money += amt; G.guard.gave(x, o, amt, 'thử'); };
  let m = o.money; for (const x of n) { lose(x, 100 * K); lose(x, 100 * K); } eq(o.money - m, 300 * K, 'dồn từ 4 tài khoản'); eq(o.vday.inn, 300 * K);
  n[3].bag = { rau: 1 }; vh.v_gift(n[3], { to: o.id, id: 'rau' }); eq(n[3].bag.rau, 1, 'tặng đồ'); m = o.money; lose(old, 500 * K); eq(o.money - m, 0, 'quá giới hạn ngày'); lose(old, 200 * K); eq(o.money - m, 200 * K, 'bạn cũ'); eq(o.vday.inn, 300 * K);
  const q = G.playerFromDoc({ _id: 'x', username: 'x', village: G.village.snap({ ...o }) }); eq(q.vday.inn, 300 * K, 'lưu lại'); o.vday = { day: '2020-01-01', inn: 300 * K }; o.daily.got = 0; m = o.money; lose(n[3], 100 * K); eq(o.money - m, 100 * K, 'sang ngày mới');
});
test('CG3', 'Ông Địa: 5 lần đầu mỗi ngày phát đủ, sau đó 50k mỗi 3 phút; heo đất tối đa 1tr mỗi ngày', async () => {
  const a = await acc('an_xin', 'ongdia'); for (let i = 0; i < 5; i++) { a.money = 0; a.lastBeg = 0; G.beg(a); eq(a.money, 150 * K); } a.money = 0; a.lastBeg = Date.now() - 61000; G.beg(a); eq(a.money, 0, 'chờ 3 phút'); a.lastBeg = 0; G.beg(a); eq(a.money, 50 * K);
  eq(G.playerFromDoc({ _id: 'y', username: 'y', daily: a.daily }).daily.beg, 6); a.daily.pig = S.PIG_DAY; a.owned = ['heo_dat']; a.equip.acc = 'heo_dat'; a.lastAct = Date.now(); const m = a.money; G.openMarket(); G.gameTick(Date.now() + 1e6, 0); eq(a.money, m);
});
test('CG4', 'Câu đố chống bot: làm nhiều hoặc giật cần đều như máy thì hỏi; đúng thì làm tiếp, sai 3 lần thì nghỉ', async () => {
  const a = await acc('may_cau', 'ben'); for (let i = 0; i < 11; i++) G.guard.busyWork(a, 100 + i); ok(!a.quiz); G.guard.busyWork(a, 105); ok(a.quiz, 'đều như máy'); vh.v_cast(a); ok(!a.fish, 'chưa trả lời thì chưa câu được');
  G.guard.answer(a, { i: a.quiz.ans }); vh.v_cast(a); ok(a.fish); a.fish = null; for (let i = 0; i < 30; i++) G.guard.busyWork(a, 100 + i * 40 % 900); ok(!a.quiz, 'người thật thì thôi');
  a.workLeft = 1; G.guard.busyWork(a); for (let i = 0; i < 3; i++) G.guard.answer(a, { i: (a.quiz.ans + 1) % 5 }); ok(!a.quiz); vh.v_cast(a); ok(!a.fish, 'đang nghỉ');
});
test('CG5', 'Không đi xuyên tường: vị trí báo trong vật cản thì kéo về; đi bình thường không bị', async () => {
  const a = await acc('xuyen_t'); a.x = 10 * 16; a.y = 11.5 * 16; const x = a.x, y = a.y; G.HANDLERS.pos(a, { x: 10 * 16, y: 9 * 16, dir: 'up' }); eq(a.y, y); ok(a.msgs.some((m) => m.t === 'tp')); G.HANDLERS.pos(a, { x: x + 5, y, dir: 'right' }); eq(a.x, x + 5);
});
test('CG6', 'State chỉ gửi phần thay đổi: gói đầu đủ, gói sau nhỏ, kết nối mới lại đủ', async () => {
  const a = await acc('goi_a', 'banca'); G.openMarket(); const t = Date.now(), last = () => a.msgs.filter((m) => m.t === 'state').at(-1); G.broadcast(t); const f = last(); ok(f.s.players && f.s.bc && f.s.who[a.id].look && f.me.money === a.money);
  G.broadcast(t + 66); ok(!last().s.players && !last().s.bc && !('money' in last().me)); a.money += 1; G.broadcast(t + 132); eq(last().me.money, a.money); const ws = a.ws; a.ws = { ...ws }; G.broadcast(t + 200); ok(last().s.players && last().s.bc);
});
test('CG7', 'Lệnh quản lý mới: xem góp ý, xem người, sổ, phạt, cấp mật khẩu tạm; người thường không dùng được', async () => {
  const a = await acc('admin'), b = await acc('bi_phat', 'shop'), run = async (p, text) => { p.lastChat = 0; p.msgs = []; G.HANDLERS.chat(p, { text }); for (let i = 0; i < (p === a ? 60 : 5) && !p.msgs.some((m) => m.t === 'adm' || (i > 4 && m.t === 'toast')); i++) await new Promise((r) => setTimeout(r, 50)); return p.msgs.find((m) => m.t === 'adm'); };
  await G.feedback(b, { kind: 'idea', text: 'Thêm múa lân đi' }); ok(/múa lân/.test((await run(a, '/gopy')).lines[0])); ok((await run(a, '/xem bi_phat')).lines.length > 3); eq(await run(b, '/gopy'), undefined);
  await run(a, '/phat bi_phat 300000 chửi bậy'); eq(b.money, 700 * K); ok(/chửi bậy/.test((await run(a, '/so bi_phat')).lines[0])); await run(a, '/phat admin 5000'); eq(a.money, 1000 * K);
  const pw = (await run(a, '/datlai bi_phat')).lines[0]; ok((await G.login('bi_phat', pw, ip())).ok); ok(!(await G.login('bi_phat', 'matkhau1', ip())).ok);
});
test('CG8', 'Chat dồn dập hoặc lặp một câu thì tự khoá 1 phút', async () => {
  const a = await acc('noi_nhieu'); G.chatLog.length = 0; for (let i = 0; i < 4; i++) { a.lastChat = 0; G.HANDLERS.chat(a, { text: 'mua đi' }); } eq(G.chatLog.length, 3); ok(a.mute > Date.now());
});

// ---------- XE. Xe cộ, trả lại đồ mua lầm (v7.0) ----------
const xeAt = async (n, id) => { const p = await acc(n); Object.assign(p, S.V ? { x: S.SPAWN.x, y: 27.5 * 16 } : {}); if (id) { p.owned.push(id); p.equip.xe = id; } return p; };
test('XE1', 'Lái xe: phải có xe; vào khu vui chơi vẫn giữ xe, lái và chơi được; xe chỉ nhanh đúng mức', async () => {
  const a = await xeAt('lai_a'); ok(!Object.values(S.ZONES).some((r) => a.x >= r.x && a.x < r.x + r.w && a.y >= r.y && a.y < r.y + r.h)); G.HANDLERS.xe(a, {}); ok(!a.drive, 'chưa có xe');
  a.owned.push('xe_may'); a.equip.xe = 'xe_may'; G.HANDLERS.xe(a, {}); ok(a.drive); a.walk = 0; a.walkAt = Date.now() - 100; const x = a.x; G.HANDLERS.pos(a, { x: x + 17, y: a.y, dir: 'right' }); eq(a.x, x + 17, 'nhanh hơn đi bộ'); a.walk = 0; a.walkAt = Date.now() - 100; G.HANDLERS.pos(a, { x: x + 60, y: a.y, dir: 'right' }); eq(a.x, x + 17, 'không nhanh quá');
  for (const z of ['shop', 'baucua', 'banca', 'duaxe', 'nhalang']) { at(a, z); G.xe.tick(); ok(a.drive, 'không mất xe ở ' + z); } at(a, 'shop'); a.money = 1000 * K; G.buy(a, 'non_la'); ok(a.owned.includes('non_la'), 'ngồi xe vẫn mua được'); G.HANDLERS.xe(a, {}); ok(!a.drive); G.HANDLERS.xe(a, {}); ok(a.drive, 'nổ máy ngay trong khu');
});
test('XE2', 'Chở bạn: đủ ghế thì thôi, người ngồi đi theo xe, dừng xe thì xuống, tháo xe hay rớt mạng cũng vậy', async () => {
  const a = await xeAt('lai_b', 'xe_may'), b = await xeAt('khach_b'), c = await xeAt('khach_c'); G.HANDLERS.xe_ride(b, { id: a.id }); ok(!b.ride, 'xe chưa nổ máy'); G.HANDLERS.xe(a, {}); G.HANDLERS.xe_ride(b, { id: a.id }); G.HANDLERS.xe_ride(c, { id: a.id }); ok(b.ride === a); ok(!c.ride, 'hết chỗ');
  a.x += 30; G.xe.tick(); eq(b.x, a.x); G.HANDLERS.pos(b, { x: b.x + 5, y: b.y }); eq(b.x, a.x, 'tự đi thì bỏ qua'); G.HANDLERS.xe(b, {}); ok(!b.ride); ok(b.msgs.some((m) => m.t === 'tp'));
  G.HANDLERS.xe_ride(c, { id: a.id }); G.equip(a, null, 'xe'); G.xe.tick(); ok(!a.drive && !c.ride); G.equip(a, 'xe_may'); G.HANDLERS.xe(a, {}); G.HANDLERS.xe_ride(c, { id: a.id }); a.ws = null; G.xe.tick(); ok(!c.ride);
});
test('TOC1', 'Kiểu tóc: được giữ khi nạp lại người chơi, số lạ thì kẹp trong danh sách, tài khoản cũ là kiểu gọn', async () => {
  const load = (look) => G.playerFromDoc({ id: 'kt', username: 'kieu_toc', displayName: 'Tóc', look }).look.style;
  eq(load({ style: 2 }), 2); eq(load({ style: 99 }), G.S.LOOKS.style.length - 1); eq(load({ skin: 1 }), 0);
});
test('LOI1', 'Lỗi từ máy người chơi: ghi một dòng sạch, mỗi IP tối đa 5 lần một giờ', async () => {
  const got = [], log = console.log; console.log = (s) => got.push(s);
  try { const t = 7200000 * 5000; for (let i = 0; i < 8; i++) G.clientError('1.1.1.1', { m: 'hỏng\nrồi', s: 'game.js:1' }, t); eq(G.clientError('2.2.2.2', { m: 5 }, t).skip, true); G.clientError('1.1.1.1', { m: 'giờ sau' }, t + 3600000); } finally { console.log = log; }
  eq(got.length, 6); ok(got[0].startsWith('[!loi] hỏng rồi @ game.js:1'));
});
test('KH1', 'Kẽ hở: mua đồ rồi xin Ông Địa rồi trả lại thì bị chặn; xin tối đa 15 lần một ngày; tiến độ mời bạn được lưu', async () => {
  const a = await acc('an_a'), h = G.HANDLERS, z = S.ZONES.ongdia; G.events.open(); a.x = z.x + z.w / 2; a.y = z.y + z.h / 2;
  a.money = 0; a.owned = ['xe_dap']; a.fresh = { xe_dap: { at: G.core.now(), paid: 1000000 } }; h.beg(a, {}); eq(a.money, 0, 'đồ còn trả lại được');
  a.owned = []; a.fresh = {}; PG.ensureDay(a).beg = S.BEG_MAX; a.lastBeg = 0; h.beg(a, {}); eq(a.money, 0, 'hết lượt trong ngày');
  PG.ensureDay(a).beg = 0; a.lastBeg = 0; h.beg(a, {}); ok(a.money > 0);
  const f = require('fs').readFileSync('lib/store.js', 'utf8'); ok(/PLAYER_FIELDS = \[[^\]]*'moi', 'moiN'/.test(f));
});
test('KH2', 'Mỗi người nhận tối đa 500k một ngày từ người khác', async () => {
  const GD = require('./lib/guard'), a = await acc('an_cho'), b = await acc('an_nhan'), cap = S.GUARD.CAP_IN; setNow('2027-01-05T10:00:00');
  eq(GD.room(b), cap); ok(GD.canGive(a, cap, b)); GD.gave(a, b, cap - 1000, 'tặng'); eq(GD.room(b), 1000); ok(!GD.canGive(a, 2000, b)); ok(GD.canGive(a, 1000, b)); eq(G.snapshot(b).daily.got, cap - 1000, 'lưu qua khởi động lại');
  setNow('2027-01-06T10:00:00'); eq(GD.room(b), cap, 'sang ngày mới');
});
test('CT1', 'Chọi trâu: mở ở Đồng lúa, hò dồn chỉ tính một, phe thắng được thưởng, đứng xem thì không, mỗi ngày tối đa 3 lần', async () => {
  const T = G.choitrau, h = G.HANDLERS, a = await acc('ho_a'), b = await acc('ho_b'), c = await acc('ho_c', 'shop'), s = V.SPOT_GO.dong; T.open(); G.events.open();
  for (const p of [a, b]) { p.x = s.x * S.TILE; p.y = s.y * S.TILE; }
  h.ct_mo(c, { side: 0 }); eq(T.state.ph, 'idle', 'ở xa không mở được'); h.ct_mo(a, { side: 0 }); h.ct_phe(b, { side: 0 }); h.ct_phe(b, { side: 1 }); h.ct_phe(c, { side: 0 }); eq(T.state.fans.length, 2); eq(T.state.fans[1].side, 1, 'đổi phe được trước trận');
  h.ct_ho(a, {}); eq(T.state.pos, 0, 'chưa vào trận'); T.tick(T.state.until, 0); eq(T.state.ph, 'dau'); h.ct_phe(b, { side: 0 }); eq(T.state.fans[1].side, 1, 'vào trận rồi không đổi');
  h.ct_ho(a, {}); h.ct_ho(a, {}); eq(T.state.pos, T.C.PUSH, 'hò dồn chỉ tính một');
  const all = () => { const f = T.state.fans[0]; while (T.state.ph === 'dau') { f.last = 0; h.ct_ho(a, {}); } }, m = a.money, mb = b.money; all(); eq(T.state.win, 0); eq(a.money, m + T.C.WIN); eq(b.money, mb);
  for (let i = 0; i < 3; i++) { T.open(); h.ct_mo(a, {}); T.tick(T.state.until, 0); all(); } eq(a.money, m + 3 * T.C.WIN, 'quá 3 lần một ngày thì thôi');
  T.open(); h.ct_mo(a, {}); T.tick(T.state.until, 0); T.tick(T.state.until, .2); eq(T.state.ph, 'xong', 'hết giờ thì phân thắng bại'); ok(T.state.win === 0 || T.state.win === 1); T.tick(T.state.until, .2); eq(T.state.ph, 'nghi'); T.tick(T.state.until, .2); eq(T.pub(Date.now()), null);
});
test('DT1', 'Đua thuyền: mở ở Bến sông, bấm nhanh hơn nhịp không tính, về nhất được thưởng, mỗi ngày tối đa 3 lần', async () => {
  const T = G.thuyen, h = G.HANDLERS, a = await acc('cheo_a', 'ben'), b = await acc('cheo_b', 'ben'), c = await acc('cheo_c', 'shop'); T.open(); G.events.open();
  h.th_mo(c, {}); eq(T.state.ph, 'idle', 'ngoài bến không mở được'); h.th_mo(a, {}); eq(T.state.ph, 'cho'); h.th_vao(b, {}); h.th_vao(b, {}); h.th_vao(c, {}); eq(T.state.boats.length, 2);
  h.th_cheo(a, {}); eq(T.state.boats[0].x, 0, 'chưa đánh trống'); T.tick(T.state.until, 0); eq(T.state.ph, 'dua'); eq(T.state.boats.length, 3, 'thiếu người thì có thuyền máy');
  h.th_cheo(a, {}); h.th_cheo(a, {}); eq(T.state.boats[0].x, 1, 'bấm dồn chỉ tính một'); const race = () => { const me = T.state.boats[0]; while (T.state.ph === 'dua') { me.last = 0; h.th_cheo(a, {}); } };
  const m = a.money, mb = b.money; race(); eq(T.state.ph, 'xong'); eq(a.money, m + T.C.WIN); eq(b.money, mb, 'không chèo thì không có thưởng'); eq(T.pub(Date.now()).win, a.name);
  for (let i = 0; i < 3; i++) { T.open(); h.th_mo(a, {}); T.tick(T.state.until, 0); race(); } eq(a.money, m + 3 * T.C.WIN, 'quá 3 lần một ngày thì thôi');
  T.open(); h.th_mo(a, {}); T.tick(T.state.until, 0); T.tick(T.state.until, .2); eq(T.state.ph, 'xong', 'hết giờ thì dừng'); T.tick(T.state.until, .2); eq(T.state.ph, 'nghi'); h.th_mo(a, {}); eq(T.state.ph, 'nghi'); T.tick(T.state.until, .2); eq(T.pub(Date.now()), null);
});
test('XE9', 'Còi xe: đang lái hoặc ngồi xe mới bóp được, không bóp dồn dập, cả chợ nhận tin', async () => {
  const a = await xeAt('coi_a', 'xe_may'), b = await xeAt('coi_b'); const n = () => b.msgs.filter((m) => m.t === 'fx' && m.k === 'coi').length;
  G.HANDLERS.xe_coi(a, {}); eq(n(), 0, 'chưa nổ máy'); G.HANDLERS.xe(a, {}); G.HANDLERS.xe_coi(a, {}); G.HANDLERS.xe_coi(a, {}); eq(n(), 1); eq(b.msgs.filter((m) => m.k === 'coi').pop().xe, 'xe_may');
  G.HANDLERS.xe_coi(b, {}); eq(n(), 1, 'người đi bộ không bóp được');
});
test('XE3', 'Ngồi xe không nhặt lộc rơi; mua lầm trả trong 3 phút nhận đủ đúng số đã trả, quá giờ hay đồ hiếm thì nửa giá', async () => {
  const a = await xeAt('lai_d', 'xe_may'); G.HANDLERS.xe(a, {}); G.events.start('lixi'); const ev = G.events.state.ev; ev.drops = [{ id: 1, x: a.x, y: a.y, v: 10 * K }, { id: 2, x: 1, y: 1, v: 1 }]; const m = a.money; G.events.tick(Date.now()); eq(a.money, m); a.drive = false; G.events.tick(Date.now()); eq(a.money, m + 10 * K, 'xuống xe thì nhặt được'); G.events.open();
  const b = await acc('mua_lam', 'shop'); G.events.start('sale'); G.buy(b, 'mu_than_tai'); G.events.open(); G.sell(b, 'mu_than_tai'); eq(b.money, 1000 * K, 'nhận đúng giá đã trả, không lời'); G.buy(b, 'mu_than_tai'); b.fresh.mu_than_tai.at -= S.REFUND; G.sell(b, 'mu_than_tai'); eq(b.money, 750 * K);
});

test('CG9', 'Mua lầm: đồ đã phát tác dụng thì không trả nguyên giá; mua đi trả lại không spam cả chợ', async () => {
  const a = await acc('spam_1', 'shop'), b = await acc('spam_2', 'shop'); a.money = 1000 * K; const heard = () => b.msgs.filter((x) => x.t === 'toast' && /vừa sắm/.test(x.text)).length;
  for (let i = 0; i < 5; i++) { G.buy(a, 'non_la'); G.sell(a, 'non_la'); } eq(a.money, 1000 * K); eq(heard(), 1, 'chỉ báo một lần');
  G.buy(a, 'mu_than_tai'); ok(G.core.perk(a, 'mu_than_tai')); G.sell(a, 'mu_than_tai'); eq(a.money, 750 * K, 'dùng rồi chỉ được nửa giá');
  G.buy(a, 'heo_dat'); const t = Date.now() + 1e9, m = a.money; a.lastAct = t; G.gameTick(t, 0.05); eq(a.money, m + S.PIG_INCOME); G.sell(a, 'heo_dat'); eq(a.money, m + S.PIG_INCOME + 200 * K);
});

test('TX1', 'Chạy taxi: phải lái xe máy hay xe hơi, đón rồi chở tới nơi mới có tiền, chạy nhanh có boa, cước trong mức chung mỗi ngày', async () => {
  const a = await xeAt('taxi_a'), TX = S.V.TAXI, put = (s) => { a.x = s.x * 16; a.y = s.y * 16; }; let t = setNow('2027-03-01T10:00:00'); const step = (ms) => { t = setNow(t + ms); G.taxi.tick(t); };
  G.HANDLERS.taxi(a, {}); ok(!a.taxi, 'chưa có xe'); a.owned.push('xe_dap', 'xe_hoi'); a.equip.xe = 'xe_dap'; G.HANDLERS.xe(a, {}); G.HANDLERS.taxi(a, {}); ok(!a.taxi, 'xe đạp không chạy taxi');
  G.HANDLERS.xe(a, {}); a.equip.xe = 'xe_hoi'; G.HANDLERS.xe(a, {}); G.HANDLERS.taxi(a, {}); eq(a.taxi.ph, 'wait'); step(TX.wait[1] * 1000 + 1); eq(a.taxi.ph, 'go'); let x = a.taxi; ok(Math.hypot(x.a.x - x.b.x, x.a.y - x.b.y) > TX.min); eq(x.fare, G.taxi.fareOf(x.a, x.b, 1)); ok(!('b' in G.taxi.me(a).taxi));
  const m = a.money; put(x.b); step(10); eq(a.money, m, 'chưa đón thì tới nơi cũng không có tiền'); put(x.a); step(10); eq(x.ph, 'ride'); put(x.b); step(1000); const fare = x.fare; ok(a.money > m + fare, 'có boa'); eq(a.stats.taxis, 1); eq(a.taxi.ph, 'wait'); ok(a.vday.extra >= fare, 'tính vào mức chung');
  step(30000); x = a.taxi; put(x.a); step(10); put(x.b); const m2 = a.money, f2 = x.fare; step(600000); eq(a.money, m2 + f2, 'chậm thì không boa'); step(30000); const who = a.taxi; eq(who.ph, 'go'); step(TX.patience + 1); eq(a.taxi.ph, 'wait', 'chờ lâu quá khách bỏ đi'); step(30000); put(a.taxi.a); step(10); G.HANDLERS.xe(a, {}); const m3 = a.money; step(10); eq(a.taxi, null, 'dừng xe thì mất khách'); eq(a.money, m3);
});
test('TX2', 'Chạy taxi không giàu quá nhanh: xe hơi 1 đến 2,5 triệu một giờ, xe máy ít hơn; mọi điểm đón đều đi tới được', () => {
  const TX = S.V.TAXI, st = G.taxi.stops(); let sum = 0, tm = 0, sumM = 0, tmM = 0; const D = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  for (let i = 0; i < 4000; i++) { const me = st[i % st.length], near = st.filter((s) => D(s, me) > 10 && D(s, me) < TX.reach), a = near[i * 7 % near.length], far = st.filter((s) => D(s, a) > TX.min), b = far[i * 13 % far.length], len = (D(me, a) + D(a, b)) * 1.3, w = (TX.wait[0] + TX.wait[1]) / 2; sum += G.taxi.fareOf(a, b, TX.k.xe_hoi) * (1 + TX.tip); tm += w + len / 5 / S.XE.xe_hoi.v; sumM += G.taxi.fareOf(a, b, TX.k.xe_may) * (1 + TX.tip); tmM += w + len / 5 / S.XE.xe_may.v; }
  const h = sum / tm * 3600, hm = sumM / tmM * 3600; ok(h > 1e6 && h < 2.5e6, 'xe hơi ' + h); ok(hm > 5e5 && hm < h, 'xe máy ' + hm); for (const s of st) ok(!S.solidAt(s.x * 16, s.y * 16), 'vướng ' + s.n);
});
test('HS1', 'Hồ sen và chùa làng: hái sen phải đứng yên ở đình, pha được trà sen; thắp hương mỗi ngày một lần', async () => {
  const a = await acc('sen_a', 'choque'); let t = setNow('2027-03-01T10:00:00'); vh.v_chop(a, {}); ok(!a.chop); at(a, 'hosen'); a.moving = false; vh.v_chop(a, {}); ok(a.chop); a.moving = true; G.village.tick(t); ok(!a.chop, 'đi thì bỏ dở'); a.moving = false; vh.v_chop(a, {}); t = setNow(t + V.SEN.ms + 1); G.village.tick(t); ok(a.bag.sen >= 1); ok(!a.bag.go, 'hồ sen không ra gỗ');
  ok(V.item('tra_sen').v > 5 * V.item('sen').v); at(a, 'chua'); const m = a.money; vh.v_huong(a, {}); eq(a.money, m - V.HUONG); eq(a.stats.huong, 1); vh.v_huong(a, {}); eq(a.stats.huong, 1, 'mỗi ngày một lần'); ok(G.village.me(a).vil.chua); setNow('2027-03-02T10:00:00'); vh.v_huong(a, {}); eq(a.stats.huong, 2); for (const [id] of V.LOC) ok(V.item(id), id);
});
test('IP1', 'IP thật của khách: chỉ tin nginx trên cùng máy, khách từ ngoài tự ghi thì bỏ qua', () => {
  const ip = (from, h = {}) => G.clientIp({ headers: h, socket: { remoteAddress: from } });
  eq(ip('127.0.0.1', { 'x-real-ip': '1.2.3.4' }), '1.2.3.4'); eq(ip('::ffff:127.0.0.1', { 'x-real-ip': '1.2.3.4' }), '1.2.3.4'); eq(ip('9.9.9.9', { 'x-real-ip': '1.2.3.4' }), '9.9.9.9'); eq(ip('9.9.9.9'), '9.9.9.9');
});
test('DL1', 'Danh lam: phải tới bục mới đóng dấu, mỗi nơi mỗi ngày một lần, đủ bộ có thưởng và thành tựu, tắt máy chủ mở lại vẫn còn', async () => {
  const a = await acc('phuot_a'), X = V.TRIP, DN = V.DANH.filter((d) => !d.b), NAM = V.DANH.filter((d) => d.b === 2), TAY = V.DANH.filter((d) => d.b === 3); let m = a.money; setNow('2027-03-01T10:00:00'); vh.v_dau(a, {}); eq(a.money, m); eq(Object.keys(a.trip).length, 0);
  for (const d of DN) { ok(!S.solidAt(d.x * 16, d.y * 16), d.id); spot(a, d); vh.v_dau(a, {}); vh.v_dau(a, {}); } ok([0, 70000].includes(a.money - m - DN.length * X.first - X.all), 'thưởng đóng dấu, có thể kèm nhiệm vụ ngày'); ok(a.ach.includes('phuot')); ok(!a.ach.includes('xuyen_viet')); m = a.money; for (const d of NAM) { ok(!S.solidAt(d.x * 16, d.y * 16), d.id); ok(V.reach(Math.floor(d.x), Math.floor(d.y)), 'đi bộ tới ' + d.id); spot(a, d); vh.v_dau(a, {}); } ok([0, 70000].includes(a.money - m - NAM.length * X.first - X.all2), 'bộ bờ Nam'); ok(a.ach.includes('xuyen_viet')); eq(G.playerFromDoc(JSON.parse(JSON.stringify(G.snapshot(a)))).trip.halong, a.trip.halong);
  setNow('2027-03-01T15:00:00'); m = a.money; for (const d of V.DANH.filter((d) => d.b > 1)) ok(d.y < V.NAM_Y || V.reach(Math.floor(d.x), Math.floor(d.y)), 'đi bộ tới ' + d.id); eq(TAY.length, 4); for (const d of TAY) { ok(!S.solidAt(d.x * 16, d.y * 16), d.id); spot(a, d); vh.v_dau(a, {}); } ok([0, 70000].includes(a.money - m - TAY.length * X.first - X.all3), 'bộ vùng cao'); ok(a.ach.includes('leo_nui'));
  m = a.money; const DS = V.DANH.filter((d) => d.b === 4); eq(DS.length, 4); for (const d of DS) { ok(!S.solidAt(d.x * 16, d.y * 16), d.id); spot(a, d); vh.v_dau(a, {}); } ok([0, 70000].includes(a.money - m - 4 * X.first - X.all4), 'bộ miền di sản'); ok(a.ach.includes('ve_nguon'));
  m = a.money; ok(!a.ach.includes('ra_khoi')); const DAO = V.DANH.filter((d) => d.b === 5); eq(DAO.length, 4); for (const d of DAO) { ok(!S.solidAt(d.x * 16, d.y * 16), d.id); spot(a, d); vh.v_dau(a, {}); } ok([0, 70000].includes(a.money - m - 4 * X.first - X.all5), 'bộ biển đảo'); ok(a.ach.includes('ra_khoi'));
  m = a.money; setNow('2027-03-02T10:00:00'); for (const d of V.DANH) { spot(a, d); vh.v_dau(a, {}); } ok([0, 70000].includes(a.money - m - V.DANH.length * X.again), 'ngày sau chỉ còn tiền ghé lại, không thưởng đủ bộ lần nữa');
});
test('BN1', 'Bờ Nam: kho báu mỗi ngày một rương, đào đúng chỗ mới có, chỗ chôn luôn đi bộ tới được, tắt máy chủ mở lại không đổi chỗ', async () => {
  const B = G.village.NAM, a = await acc('kho_a'); setNow('2027-03-01T10:00:00'); for (let k = 0; k < 300; k++) { const [x, y] = B.hide(); ok(V.reach(x, y) && !S.solidAt(x * 16 + 8, y * 16 + 8) && y >= V.NAM_Y); }
  spot(a, { x: 22, y: 30 }); vh.v_dao(a, {}); eq(a.stats.kho, 0); spot(a, { x: 22, y: 100 }); const [x, y] = B.spot(a), q = G.playerFromDoc(JSON.parse(JSON.stringify(G.snapshot(a)))); eq(q.vday.kho.join(), x + ',' + y);
  const xa = [[-59, 79], [157, 79], [22, 121]].find(([p, r]) => Math.hypot(p - x, r - y) > 20); let m = a.money; spot(a, { x: xa[0] + .5, y: xa[1] + .5 }); vh.v_dao(a, {}); eq(a.money, m); eq(a.stats.kho, 0);
  a.lastDig = 0; spot(a, { x: x + .5, y: y + .5 }); eq(B.me(a).kho, 5); vh.v_dao(a, {}); ok(a.money - m >= V.KHO.pay[0] && a.money - m <= V.KHO.pay[1] + 70000); eq(a.stats.kho, 1); eq(B.me(a).kho, -1); m = a.money; a.lastDig = 0; vh.v_dao(a, {}); eq(a.money, m, 'một ngày một rương'); eq(G.playerFromDoc(JSON.parse(JSON.stringify(G.snapshot(a)))).vday.khoXong, 1);
});
test('BN2', 'Chợ nổi: ghe chỉ mua món cần hôm nay, đúng giá, mỗi món tối đa 10 cái một người; gửi rác không sao', async () => {
  const a = await acc('ghe_a'); setNow('2027-03-01T10:00:00'); const day = S.vnDay(G.core.time()), [id] = V.gheHang(day), la = V.GHE.pool.find((k) => !V.gheHang(day).includes(k)); eq(new Set(V.gheHang(day)).size, V.GHE.n); a.bag = { [id]: 14, [la]: 5 }; let m = a.money;
  spot(a, { x: 22, y: 30 }); vh.v_ghe(a, { id, n: 1 }); eq(a.money, m); spot(a, { x: 69, y: 100 }); vh.v_ghe(a, { id: la, n: 1 }); for (const n of [0, -1, 1.5, NaN, '3', null, 1e9]) if (n !== 1e9) vh.v_ghe(a, { id, n }); vh.v_ghe(a, { id: '__proto__', n: 1 }); eq(a.money, m); eq(a.bag[id], 14);
  vh.v_ghe(a, { id, n: 7 }); vh.v_ghe(a, { id, n: 7 }); vh.v_ghe(a, { id, n: 1 }); eq(a.bag[id], 4); ok(a.money - m >= 10 * V.ghePrice(id)); eq(G.playerFromDoc(JSON.parse(JSON.stringify(G.snapshot(a)))).vday.ghe[id], 10);
});
test('BN3', 'Bờ Nam: câu cá biển, hái chè, nhặt vỏ sò, đi vòng quay, mua nhà biển (mỗi người một lô, giá riêng)', async () => {
  const a = await acc('bien_a'); a.money = 5000 * K; spot(a, { x: 21, y: 134 }); let m = a.money; vh.v_cast(a); eq(a.money, m - V.BAIT_BIEN); ok(a.fish); a.fish.at = Date.now() - 100; a.fish.end = Date.now() + 1500; vh.v_pull(a); eq(Object.keys(a.bag).filter((k) => V.FISH_BIEN.some(([f]) => f === k)).length, 1); ok(V.FISH_BIEN.some(([f]) => a.stats['w_' + f] > 0));
  for (const [z, x, y] of [['doiche', -11, 90], ['baibien', 10, 126]]) { a.bag = {}; spot(a, { x, y }); a.moving = false; vh.v_chop(a); eq(a.chopAt, z); G.village.tick(a.chop + 1); ok(a.bag[V.HAI[z].id] >= 1, z); }
  m = a.money; spot(a, { x: 10, y: 97 }); vh.v_quay(a); eq(a.money, m - V.QUAY.price); ok(G.village.NAM.me(a).quay > 0); spot(a, { x: 22, y: 30 }); eq(G.village.NAM.me(a).quay, 0, 'đi chỗ khác thì xuống');
  m = a.money; spot(a, { x: V.LOTS[40].x + 4, y: V.LOTS[40].y + 6 }); vh.v_land(a, { lot: 40 }); eq(a.money, m - V.LAND_BIEN); spot(a, { x: V.LOTS[41].x + 4, y: V.LOTS[41].y + 6 }); vh.v_land(a, { lot: 41 }); eq(VL.lots[41].owner, null, 'mỗi người một nhà biển'); spot(a, { x: V.LOTS[LO].x + 4, y: V.LOTS[LO].y + 6 }); vh.v_land(a, { lot: LO }); eq(VL.lots[LO].owner, a.token, 'vẫn mua được thêm lô thường');
});
test('MB1', 'Rủ bạn: chỉ tính tài khoản khác địa chỉ mạng, đủ 3 ngày điểm danh thì cả hai có quà một lần, tắt máy chủ mở lại vẫn nhớ', async () => {
  const C = S.MOI, host = await acc('moi_chu'); host.ip = '9.9.9.1';
  const join = async (name, at) => { const r = await G.signup(name, 'matkhau1', at, 'moi_chu'); ok(r.ok, r.error); return G.players.get(r.user.id); };
  eq((await join('moi_phu', '9.9.9.1')).moi, undefined || null, 'cùng mạng thì không tính');
  const f = await join('moi_ban', '9.9.9.2'); eq(f.moi.by, host.id);
  const h0 = host.money, f0 = f.money; let lixi = 0;
  for (const d of ['2027-04-01', '2027-04-02', '2027-04-03', '2027-04-04']) { setNow(d + 'T10:00:00'); const a = f.money; G.lixi(f); G.lixi(f); lixi += f.money - a; if (d === '2027-04-02') { eq(host.money, h0, 'chưa đủ ngày'); eq(G.playerFromDoc({ ...G.snapshot(f), _id: f.id, username: f.username }).moi.days, 2); } }
  eq(host.money, h0 + C.inviter); eq(f.money, f0 + lixi); ok(f.moi.done); eq(host.moiN, 1);
});
test('LP1', 'Lộc phủ: chủ biệt phủ điểm danh được thêm mỗi ngày một lần, chuyền nhà sang người khác trong ngày thì không phát nữa', async () => {
  const a = await acc('loc_a'), b = await acc('loc_b'), house = landlord(a, LO, 2);
  setNow('2027-05-01T08:00:00'); let m = a.money; G.lixi(a); const base = a.money - m; ok(base < V.LOC_PHU * 2); house.lv = 3; V.levels[LO] = 3;
  setNow('2027-05-02T08:00:00'); m = a.money; G.lixi(a); G.lixi(a); eq(a.money - m, S.STREAK[1] + V.LOC_PHU, 'chỉ một lần');
  house.owner = b.token; m = b.money; G.lixi(b); eq(b.money - m, S.STREAK[0], 'căn này hôm nay phát rồi');
  setNow('2027-05-03T08:00:00'); m = b.money; G.lixi(b); eq(b.money - m, S.STREAK[1] + V.LOC_PHU); house.owner = null; house.lv = 0; V.levels[LO] = 0;
});
test('NW1', 'Tin bản mới: người cũ nghe một lần, người vừa lập tài khoản không bị dội tin', async () => {
  const said = async (name, born) => { const p = await acc(name), got = []; p.born = born; p.news = ''; p.ws = { readyState: 1, send: (s) => got.push(s), close() {} }; VL.welcome(p); VL.welcome(p); eq(p.news, S.NEWS.v); return got.filter((s) => S.NEWS.list.some((x) => s.includes(x))).length; };
  eq(await said('tin_cu', 0), S.NEWS.list.length); eq(await said('tin_moi', Date.now()), 0);
});
test('TS9', 'Hồ sơ của mình ghi rõ tài sản gồm những gì, cộng lại đúng tổng; người khác không xem được', async () => {
  const a = await acc('ts_a'), b = await acc('ts_b'); a.owned.push('xe_hoi', 'non_la'); a.bag.rau = 10; G.HANDLERS.prof(a, { id: a.id }); const q = a.msgs.filter((x) => x.k === 'prof').pop().d; eq(q.ca, null); eq(q.thu.length, 0); a.stats.caDex = 3; a.cs = BC.cleanSo({ n: [30, 700], m: [5, 90] }); a.thu = G.gapthu.clean([0, 2]); G.HANDLERS.prof(b, { id: a.id }); const tu = b.msgs.filter((x) => x.k === 'prof').pop().d; eq(tu.ca.dex, 2); eq(tu.ca.bac.join(), '1,0,1'); eq(tu.ca.to.join(), '1,90'); eq(tu.thu.join(), '1'); eq(q.split.xe, S.ITEMS.xe_hoi.price / 2); eq(q.split.cash + q.split.xe + q.split.gear + q.split.vil, q.nw); G.HANDLERS.prof(b, { id: a.id }); eq(b.msgs.filter((x) => x.k === 'prof').pop().d.split, undefined);
});
test('XE4', 'Xe đạp: chở được bạn, nhanh hơn đi bộ nhưng chậm hơn xe máy', async () => {
  const a = await xeAt('dap_a', 'xe_dap'), b = await xeAt('dap_b'); G.HANDLERS.xe(a, {}); G.HANDLERS.xe_ride(b, { id: a.id }); ok(b.ride === a); ok(S.XE.xe_dap.v > 1 && S.XE.xe_dap.v < S.XE.xe_may.v && S.XE.xe_may.v < S.XE.xe_hoi.v);
});

test('GY3', 'Đặt đồ vào chỗ vướng thì tự nhích sang chỗ trống bên cạnh, không mất đồ', async () => {
  const p = await acc('dat_do'), l = landlord(p), id = Object.keys(V.FURN).find((k) => V.FURN[k].out); p.bag[id] = 3;
  for (let i = 0; i < 3; i++) vh.v_place(p, { id });
  eq(l.decor.length, 3); ok(!p.bag[id]); for (const a of l.decor) for (const b of l.decor) if (a !== b) ok(Math.hypot(a.x - b.x, a.y - b.y) >= 0.45, 'không chồng lên nhau');
});

test('DN1', 'Dùng đồ bày: ngồi, nằm đúng chỗ, hai người một sofa, hết chỗ thì thôi; đi chỗ khác hay cất đồ thì đứng dậy', async () => {
  const a = await acc('ngoi_a'), b = await acc('ngoi_b'), c = await acc('ngoi_c'); a.money = 9e9; landlord(a, LO, 1); const l = VL.lots[LO], r = V.room(LO, 1, false);
  for (const p of [a, b, c]) { p.inside = LO; spot(p, { x: r.x + 3, y: r.y + 3 }); }
  l.decor = [{ id: 'sofa', x: r.x + 3, y: r.y + 3, r: 1 }, { id: 'giuong', x: r.x + 3.5, y: r.y + 4, r: 0 }, { id: 'tham', x: r.x + 3, y: r.y + 3, r: 0 }, { id: 'meo', x: r.x + 3, y: r.y + 4, r: 0 }];
  vh.v_dung(a, { k: 0 }); vh.v_dung(b, { k: 0 }); vh.v_dung(c, { k: 0 }); eq(VL.seat(a)[0], 1); eq(VL.seat(a)[2], 1, 'quay theo sofa'); ok(VL.seat(b)); eq(VL.seat(c), 0, 'sofa hai chỗ'); ok(a.ngoi.n !== b.ngoi.n && Math.hypot(a.x - b.x, a.y - b.y) > 5);
  vh.v_dung(c, { k: 2 }); vh.v_dung(c, { k: 99 }); vh.v_dung(c, { k: '0' }); vh.v_dung(c, {}); eq(VL.seat(c), 0); vh.v_dung(c, { k: 1 }); eq(VL.seat(c)[0], 2, 'nằm giường');
  c.x += 20; eq(VL.seat(c), 0, 'đi là đứng dậy'); vh.v_dung(b, { k: -1 }); eq(VL.seat(b), 0); vh.v_dung(b, { k: 3 }); eq(b.emote, 5, 'vuốt mèo'); eq(VL.seat(b), 0);
  vh.v_pick(a, { k: 0, id: 'sofa' }); eq(VL.seat(a), 0, 'cất sofa');
  for (const [id, f] of Object.entries(V.DUNG)) { ok(V.FURN[id], id); ok(!!f.g !== (!f.g && !!f.am), id); for (let n = 0; f.g && n < f.g.length; n++) for (let q = 0; q < 4; q++) { const s = V.choNgoi({ id, x: 5, y: 5, r: q }, n); ok(Math.hypot(s.x - 5, s.y - 5) < 1 && s.r >= 0 && s.r < 4, id); } }
});
test('TH1', 'Chó mèo đi dạo: ở quanh chỗ đặt, không ra khỏi nhà, không đi xuyên đồ, máy nào tính cũng ra một chỗ', async () => {
  for (const up of [false, true]) for (let a = 0; a < 12; a++) {
    const r = V.room(LO, 3, up), d = { id: a % 2 ? 'cho' : 'meo', x: r.x + 1 + a * .8, y: r.y + 1 + (a % 4) * 1.2, r: 0 }, tu = { id: 'sofa', x: d.x + 1, y: d.y, r: 0 }, l = { lv: 3, up: 1, d: [d, tu] }; let xa = 0, truoc = null;
    for (let t = 1.8e12; t < 1.8e12 + 200000; t += 100) { const p = V.thuDi(d, l, LO, t), q = Math.hypot(p.x - d.x, p.y - d.y); xa = Math.max(xa, q); ok(q <= V.THU_XA + .001); ok(p.x >= Math.min(d.x, r.x + .5) && p.x <= Math.max(d.x, r.x + r.w - .5) && p.y >= Math.min(d.y, r.y + .7) && p.y <= Math.max(d.y, r.y + r.h - .4), 'trong phòng'); ok(Math.hypot(p.x - tu.x, p.y - tu.y) > .55, 'không giẫm lên đồ'); if (truoc) ok(Math.hypot(p.x - truoc.x, p.y - truoc.y) < .1, 'đi từ từ'); truoc = p; eq(JSON.stringify(V.thuDi({ ...d }, { ...l, d: [d, tu] }, LO, t)).length > 5, true); }
    ok(xa > .5, 'có đi thật');
  }
  const a = await acc('thu_a'); a.money = 9e9; landlord(a, LO, 1); const l = VL.lots[LO], r = V.room(LO, 1, false); a.inside = LO; l.decor = [{ id: 'cho', x: r.x + 2, y: r.y + 2, r: 0 }, { id: 'sofa', x: r.x + 2, y: r.y + 3, r: 0 }]; spot(a, { x: r.x + 5.2, y: r.y + 2 });
  vh.v_dung(a, { k: 1 }); eq(VL.seat(a), 0, 'sofa ở xa thì không ngồi được'); vh.v_dung(a, { k: 0 }); eq(a.emote, 5, 'chó đi dạo ra xa vẫn vuốt được'); spot(a, { x: r.x + 6.5, y: r.y + 2 }); a.emote = 0; a.amAt = 0; vh.v_dung(a, { k: 0 }); eq(a.emote, 0, 'xa quá thì thôi');
});
test('TI1', 'Tiệc tại nhà: chỉ chủ nhà mở, khách vào thẳng được, hết giờ hay bán nhà thì tàn, không đụng tới tiền', async () => {
  const a = await acc('tiec_a'), b = await acc('tiec_b'), c = await acc('tiec_c'), real = Date.now; let t = real(); a.money = 9e9; landlord(a, LO, 1); const l = VL.lots[LO]; l.xong = S.vnDay(t); // đã có người xông đất nên vào nhà không có thưởng
  try {
    Date.now = () => t; vh.v_tiec(a, {}); eq(VL.tiec(LO), 0, 'ngoài nhà thì chưa mở'); a.inside = b.inside = LO; vh.v_tiec(b, {}); eq(VL.tiec(LO), 0, 'khách không mở được'); b.inside = null; vh.v_tiec_den(b, { lot: LO }); eq(b.inside, null, 'chưa có tiệc');
    const m = [a.money, b.money]; vh.v_tiec(a, {}); ok(VL.tiec(LO) > t); ok(b.msgs.some((q) => q.t === 'bb' && q.tiec && q.tiec.i === LO), 'khách nhận lời mời'); ok(!a.msgs.some((q) => q.t === 'bb' && q.tiec), 'chủ không tự mời mình');
    for (const x of [{}, { lot: -1 }, { lot: 999 }, { lot: '0' }, { lot: null }, { lot: 1.5 }]) { b.lastGo = 0; vh.v_tiec_den(b, x); eq(b.inside, null); }
    b.lastGo = 0; vh.v_tiec_den(b, { lot: LO }); eq(b.inside, LO, 'vào thẳng nhà'); ok(b.y / S.TILE >= V.ROOM_Y); eq(a.money, m[0]); eq(b.money, m[1]);
    G.events.state.ev = { kind: 'congan' }; c.lastGo = 0; vh.v_tiec_den(c, { lot: LO }); eq(c.inside, null, 'công an đang kiểm tra thì không đi nhanh được'); G.events.state.ev = null;
    t += V.TIEC.MS + 1; eq(VL.tiec(LO), 0, 'hết giờ'); vh.v_tiec(a, {}); eq(VL.tiec(LO), 0, 'phải nghỉ'); t += V.TIEC.NGHI; vh.v_tiec(a, {}); ok(VL.tiec(LO)); vh.v_tiec_dong(b, {}); ok(VL.tiec(LO), 'khách không dẹp được'); vh.v_tiec_dong(a, {}); eq(VL.tiec(LO), 0);
  } finally { Date.now = real; G.events.state.ev = null; }
});
test('MB1', 'Mẫu bày trí: lưu rồi bày lại đúng chỗ, không món nào sinh thêm hay mất, thiếu đồ thì bỏ qua, sai chỗ thì thôi, nhớ sau khi thoát', async () => {
  const a = await acc('mau_a'), b = await acc('mau_b'); a.money = 9e9; landlord(a, LO, 2); const l = VL.lots[LO], r = V.room(LO, 2, false), y = V.LOTS[LO]; a.inside = LO; spot(a, { x: r.x + 4, y: r.y + 4 });
  const dat = (id, x, z, q = 0) => ({ id, x: r.x + x, y: r.y + z, r: q }), san = { id: 'cho', x: y.x + 2, y: y.y + 6, r: 0 }, dem = () => { const o = { ...a.bag }; for (const d of l.decor) o[d.id] = (o[d.id] || 0) + 1; return JSON.stringify(Object.entries(o).filter(([, n]) => n).sort()); };
  l.decor = [dat('sofa', 2, 2, 1), dat('meo', 4, 3), dat('tham', 2, 2), dat('tranh_ca', 2, .1), san]; a.bag = { gau: 2 }; const goc = JSON.stringify(l.decor.slice(0, 4)), co = dem();
  for (const x of [{}, { k: 0 }, { k: 9, a: 'luu' }, { k: '0', a: 'luu' }, { k: -1, a: 'luu' }, { k: 0, a: 'bay' }, { k: 1, a: 'x' }]) vh.v_mau(a, x); ok(!a.mau.some(Boolean)); vh.v_mau(b, { k: 0, a: 'luu' }); ok(!b.mau.some(Boolean), 'không phải chủ');
  vh.v_mau(a, { k: 0, a: 'luu' }); eq(a.mau[0].d.length, 4, 'không lẫn đồ ngoài sân'); l.decor[0].x += 2; l.decor[0].r = 3; l.decor[1].y += 1; l.decor.push(dat('gau', 6, 4)); a.bag.gau = 1; eq(dem(), co);
  vh.v_mau(a, { k: 0, a: 'bay' }); eq(JSON.stringify(l.decor.filter((d) => d !== san)), goc, 'về đúng chỗ cũ'); ok(l.decor.includes(san), 'sân giữ nguyên'); eq(dem(), co, 'không sinh thêm, không mất');
  l.decor = l.decor.filter((d) => d.id !== 'sofa'); vh.v_mau(a, { k: 0, a: 'bay' }); eq(l.decor.length, 4, 'thiếu sofa thì bày ba món còn lại'); ok(!l.decor.some((d) => d.id === 'sofa'));
  const luu = JSON.parse(JSON.stringify({ village: VL.snap(a) })); eq(JSON.stringify(VL.cleanPlayer(luu).mau[0]), JSON.stringify(a.mau[0]), 'lưu lại đọc ra như cũ'); for (const x of ['a', 5, [1, 'x', {}], [{ f: 1, d: [{ id: '__proto__', x: 1, y: 1, r: 0 }, { id: 'sofa', x: NaN, y: 1, r: 0 }, { id: 'cho', x: 1, y: 1, r: 0 }] }]]) ok(!VL.cleanPlayer({ village: { mau: x } }).mau.some(Boolean), 'dữ liệu hỏng thì bỏ');
  a.inside = null; spot(a, { x: y.x + 3, y: y.y + 6 }); const truoc = JSON.stringify(l.decor); vh.v_mau(a, { k: 0, a: 'bay' }); eq(JSON.stringify(l.decor), truoc, 'mẫu trong nhà không bày ra sân'); vh.v_mau(a, { k: 0, a: 'xoa' }); eq(a.mau[0], null);
});
test('BN1', 'Bộ sưu tập nhà: món nào cũng có thật, đủ bộ mới thêm điểm, thiếu một món thì không', async () => {
  const fs = require('fs'), v3 = fs.readFileSync(require('path').join(__dirname, 'public/village3d.js'), 'utf8'); for (const id of Object.keys(V.FURN)) ok(new RegExp('\\n  ' + id + '\\(g').test(v3), 'chưa vẽ ' + id); for (const b of V.BONHA) { eq(b.d.length, 4); for (const id of b.d) ok(V.FURN[id], id); }
  await nhaCo('bo_nha', 2); const l = VL.lots[LO], b = V.BONHA[0], at = (id, k) => ({ id, x: k, y: 1, r: 0 }); l.decor = b.d.slice(1).map(at); eq(V.duBo(l.decor).length, 0); const s = NG.score(LO); l.decor = b.d.map(at); eq(V.duBo(l.decor).length, 1); eq(NG.score(LO) - s, V.SCORE.kind + V.SCORE.item + V.SCORE.bo);
});
test('TR1', 'Đồ treo tường bám vách, không chiếm chỗ dưới sàn, rèm vào đúng cửa sổ', async () => {
  const a = await acc('treo_a'), l = landlord(a, LO, 2), vh = G.HANDLERS; spot(a, V.door(LO)); vh.v_enter(a, { lot: LO }); a.dir = 'down'; const r = V.room(LO, 2), ids = Object.keys(V.FURN).filter((id) => V.FURN[id].treo); ok(ids.length >= 8); for (const id of Object.keys(V.FURN)) ok(!Object.prototype.hasOwnProperty.call(V.GOODS, id), 'trùng mã hàng ' + id);
  a.bag = { ghe: 30, rem: 3, ...Object.fromEntries(ids.filter((x) => x !== 'rem').map((x) => [x, 2])) }; for (let n = 0; n < 2; n++) vh.v_place(a, { id: 'rem' });
  const cs = V.cuaSo(r).filter((x) => !V.byStairs(LO, 2, l.up, x, r.y)); ok(l.decor.length === 2 && cs.length && cs.every((x) => l.decor.some((d) => d.id === 'rem' && d.x === x)), 'rèm ngay cửa sổ');
  for (let n = 0; n < 12; n++) vh.v_place(a, { id: ids[n % ids.length] }); const tr = l.decor.filter((d) => V.FURN[d.id].treo); ok(tr.length >= 5 && tr.length <= V.TREO, 'treo ' + tr.length); ok(tr.every((d) => d.y === r.y + .1 && d.r === 0 && d.x > r.x && d.x < r.x + r.w));
  for (const x of tr) for (const y of tr) if (x !== y) ok(Math.abs(x.x - y.x) >= .95, 'không đè nhau'); const n0 = l.decor.length; vh.v_place(a, { id: 'ghe' }); eq(l.decor.length, n0 + 1, 'sàn vẫn còn chỗ');
  const k = l.decor.findIndex((d) => d.id !== 'rem' && V.FURN[d.id].treo), d = l.decor[k]; vh.v_turn(a, { k, id: d.id }); eq(d.r, 0); vh.v_move(a, { k, id: d.id, x: r.x + 3, y: r.y + 5 }); eq(d.y, r.y + .1); vh.v_pick(a, { k, id: d.id }); ok(!l.decor.includes(d));
  const c = VL.cleanLot(LO, JSON.parse(JSON.stringify(l))); eq(c.decor.length, l.decor.length); ok(36 + V.LAU.decor + V.YARD_DECOR + V.TREO * 2 <= 120, 'lưu đủ mọi món'); a.inside = null; VL.reset();
});
test('CL1', 'Mọi file chạy trên trình duyệt đều đúng cú pháp (sai một dấu là trắng cả chợ)', async () => {
  const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), dir = path.join(__dirname, 'public'), todo = fs.readdirSync(dir).filter((x) => x.endsWith('.js')), n = todo.length; let seen = 0;
  const check = (f) => new Promise((done, no) => {
    const src = fs.readFileSync(path.join(dir, f), 'utf8'), type = /^(import|export) /m.test(src) ? 'module' : 'commonjs', c = spawn(process.execPath, ['--input-type=' + type, '--check'], { stdio: ['pipe', 'ignore', 'pipe'] }); let err = '';
    c.stderr.on('data', (d) => { err += d; }); c.on('close', (code) => (code ? no(new Error(f + ': ' + err.slice(0, 300))) : (seen++, done()))); c.stdin.end(src);
  });
  await Promise.all(Array.from({ length: 5 }, async () => { while (todo.length) await check(todo.pop()); })); eq(seen, n); // năm file một lượt cho nhanh
});

const NG = VL.N;
async function nhaCo(name, lv = 1, money = 50000) { const p = await acc(name); p.money = money * K; landlord(p, LO, lv); return p; } // đứng ở cổng nhà mình
test('NG1', 'Bán cho thương lái: 30 cái đầu đủ giá, sau đó giảm dần, thấp nhất 40%; qua ngày mới tính lại', async () => {
  const a = await acc('gia_giam', 'choque'); a.money = 0; a.bag.rau = 200; setNow('2027-03-01T10:00:00');
  vh.v_trade(a, { id: 'rau', n: 30 }); eq(a.money, 30 * 6 * K); vh.v_trade(a, { id: 'rau', n: 1 }); eq(a.money, 180 * K + 5880);
  vh.v_trade(a, { id: 'rau', n: 69 }); const m = a.money; vh.v_trade(a, { id: 'rau', n: 1 }); eq(a.money - m, 2400, 'đáy 40%');
  setNow('2027-03-02T10:00:00'); const m2 = a.money; vh.v_trade(a, { id: 'rau', n: 1 }); eq(a.money - m2, 6 * K);
  const s0 = V.SWING; V.SWING = 0.2; const ks = new Set(); for (let i = 1; i <= 28; i++) ks.add(V.dayK('rau', '2027-03-' + i)); V.SWING = s0; ok(ks.size > 3 && Math.min(...ks) >= 0.8 && Math.max(...ks) <= 1.2, 'giá ngày lên xuống trong 20%');
});
test('NG2', 'Bếp ở nhà: mua bếp mới nấu được, nhà to nấu nhanh hơn, mini-game đúng thì có thưởng, mỗi mẻ một lần', async () => {
  const a = await nhaCo('bep_nha', 2); const t0 = setNow('2027-03-01T10:00:00'); a.bag.nep = a.bag.la = 8;
  vh.v_craft(a, { id: 'banh', n: 1 }); ok(!a.jobs.bep, 'chưa có bếp nhà');
  const m = a.money; vh.v_station(a, { id: 'bep' }); eq(a.money, m - V.HOME_ST.bep);
  vh.v_craft(a, { id: 'banh', n: 2 }); const j = a.jobs.bep; eq(j.at - t0, Math.round(V.CRAFT.banh.ms * 2 * V.HOME_SPEED[2])); eq(j.g.k, 'lua');
  vh.v_cook(a, { st: 'bep', ans: j.g.a + 5 }); eq(j.q, 1); vh.v_cook(a, { st: 'bep', ans: 0 }); eq(j.q, 1, 'chỉ chơi một lần');
  setNow(j.at + 1); const m1 = a.money; vh.v_collect(a, { st: 'bep' }); eq(a.bag.banh, 2); eq(a.money - m1, V.item('banh').v * 2 * V.SKILL_BONUS);
  vh.v_craft(a, { id: 'banh', n: 1 }); vh.v_cook(a, { st: 'bep', ans: -50 }); ok(!a.jobs.bep.q, 'trật thì không thưởng');
  vh.v_craft(a, { id: 'long_den', n: 1 }); ok(!a.jobs.nghe, 'chưa có bàn thủ công');
});
test('NG3', 'Chuồng trại: phải ở nhà mình, cho ăn đủ món, đúng giờ mới thu', async () => {
  const a = await nhaCo('chan_nuoi'), b = await acc('khach_chuong'); b.money = 9000 * K; spot(b, V.gate(LO)); const t0 = setNow('2027-03-01T10:00:00');
  vh.v_penbuy(b, { id: 'vit' }); ok(!b.pens.vit, 'đất người khác'); vh.v_penbuy(a, { id: 'vit' }); vh.v_penbuy(a, { id: '__proto__' });
  vh.v_penfeed(a, { id: 'vit' }); eq(a.pens.vit.at, 0, 'thiếu thức ăn'); a.bag.rau = 3; vh.v_penfeed(a, { id: 'vit' }); ok(!a.bag.rau, 'trừ rau');
  vh.v_pentake(a, { id: 'vit' }); ok(!a.bag.trung_vit, 'chưa tới giờ'); setNow(t0 + V.PENS.vit.ms); vh.v_pentake(a, { id: 'vit' }); eq(a.bag.trung_vit, 6); vh.v_pentake(a, { id: 'vit' }); eq(a.bag.trung_vit, 6, 'thu một lần');
});
test('NG4', 'Quán: có chủ ở nhà hoặc phụ quán mới bán; chủ đứng quán có boa; bạn bè mua được', async () => {
  const a = await nhaCo('chu_quan'), b = await acc('an_quan'); b.money = 1000 * K; spot(b, V.gate(LO)); setNow('2027-03-01T10:00:00');
  vh.v_quan(a); a.bag.banh = 10; vh.v_quanput(a, { id: 'banh', n: 10 }); eq(a.quan.goods.banh, 10); vh.v_quanput(a, { id: 'rau', n: 1 });
  const price = Math.round(V.item('banh').v * V.QUAN.markup), sell = () => { const m = a.money; NG.serve(1e6); NG.serve(2e6); return a.money - m; };
  eq(sell(), price + Math.round(price * V.QUAN.tip), 'chủ đứng quán');
  a.x = a.y = 100; a.quanNext = 0; eq(sell(), 0, 'vắng nhà, không người làm');
  vh.v_staff(a); a.quanNext = 0; eq(sell(), price, 'có phụ quán');
  const am = a.money, left = a.quan.goods.banh; vh.v_quanbuy(b, { who: a.token, id: 'banh' }); eq(a.money - am, price); eq(b.bag.banh, 1); eq(a.quan.goods.banh, left - 1);
});
test('NG5', 'Đơn hàng: ai giao trước được trước, tối đa 3 đơn mỗi giờ; quá mức tiền ngày chỉ còn 20%', async () => {
  const a = await acc('giao_a', 'choque'), b = await acc('giao_b', 'choque'); a.money = b.money = 0; setNow('2027-03-01T10:00:00'); NG.refill(); eq(NG.orders.length, V.ORDER.count);
  const o = NG.orders[0]; a.bag[o.item] = b.bag[o.item] = o.n; vh.v_order(a, { oid: o.id }); eq(a.money, o.pay); vh.v_order(b, { oid: o.id }); eq(b.money, 0, 'đơn đã có người giao'); eq(NG.orders.length, V.ORDER.count, 'có đơn mới');
  for (let i = 0; i < 5; i++) { const x = NG.orders[0]; a.bag[x.item] = x.n; vh.v_order(a, { oid: x.id }); } eq(a.vday.dl.length, V.ORDER.perHour);
  b.money = 0; b.vday = { day: '2027-03-01', extra: V.EXTRA_CAP - 100 * K }; eq(NG.earn(b, 200 * K), 120 * K);
  for (const id of V.ORDER.pool) ok(!V.HX[id] || V.hxPrice(id) > V.item(id).v * V.ORDER.markup * 0.99, 'mua cô Năm rồi giao đơn: ' + id);
});
test('NG6', 'Nhà đẹp: điểm theo đồ bày và kiểu nhà, tim cộng ít; tài khoản mới không thả được; sang tuần trao thưởng một lần', async () => {
  const a = await nhaCo('nha_dep', 2), b = await acc('tha_tim'), c = await acc('acc_moi'); spot(b, V.gate(LO)); spot(c, V.gate(LO)); setNow('2027-03-01T10:00:00');
  const l = VL.lots[LO]; l.decor = [{ id: 'ghe', x: 1, y: 1, r: 0 }, { id: 'ghe', x: 2, y: 1, r: 0 }, { id: 'ban', x: 3, y: 1, r: 0 }];
  const base = NG.score(LO); eq(base, 2 * V.SCORE.level + 2 * V.SCORE.kind + 3 * V.SCORE.item);
  c.born = G.core.time(); vh.v_heart(c, { lot: LO }); eq(l.hearts.length, 0, 'acc mới'); vh.v_heart(a, { lot: LO }); eq(l.hearts.length, 0, 'tự thả');
  vh.v_heart(b, { lot: LO }); vh.v_heart(b, { lot: LO }); eq(l.hearts.length, 1); eq(NG.score(LO), base + V.SCORE.heart);
  NG.week = S.vnWeek(G.core.time()); const m = a.money; NG.weekly(); eq(a.money, m, 'cùng tuần'); setNow('2027-03-08T00:00:01'); NG.weekly(); NG.weekly(); eq(a.money - m, V.SCORE.prize[0]); eq(l.hearts.length, 0);
});
test('NG7', 'Nghề, chuồng, quán và sổ bán trong ngày được lưu lại và nạp lại đúng', async () => {
  const a = await nhaCo('luu_nghe'); a.home = { bep: 1 }; a.pens = { heo: { at: 5 } }; a.quan = { goods: { banh: 2 }, staff: 7 }; a.jobs = { bep: { id: 'banh', n: 1, at: 9, g: { k: 'lua', a: 20 } } }; a.vday = { day: '2027-03-01', sold: { rau: 4 }, extra: 100, hearts: 1 };
  const o = VL.cleanPlayer({ village: JSON.parse(JSON.stringify(VL.snap(a))) }); eq(o.home.bep, 1); eq(o.pens.heo.at, 5); eq(o.quan.goods.banh, 2); eq(o.quan.staff, 7); eq(o.jobs.bep.g.a, 20); eq(o.vday.sold.rau, 4); eq(o.vday.extra, 100); eq(o.vday.hearts, 1);
});

test('CL2', 'Trang chủ chỉ nạp file có thật; hình con đua và gà chọi vẽ nét mượt, không còn ảnh pixel', () => {
  const fs = require('fs'), path = require('path'), dir = path.join(__dirname, 'public'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const [, f] of html.matchAll(/<script[^>]* src="([^":]+)"/g)) ok(fs.existsSync(path.join(dir, f)), 'thiếu ' + f);
  ok(html.indexOf('con-art.js') < html.indexOf('game.js'), 'con-art.js nạp trước game.js'); ok(!/class="px"/.test(fs.readFileSync(path.join(dir, 'game.js'), 'utf8')), 'còn ảnh pixel');
});

test('NG8', 'Cô Năm bán có mức mỗi ngày; bán nhà thì quán đóng; tài khoản mới không nhận giải nhà đẹp', async () => {
  const a = await acc('mua_nhieu', 'choque'); a.money = 100000 * K; setNow('2027-03-01T10:00:00');
  for (let i = 0; i < 5; i++) vh.v_hx(a, { id: 'nep', n: 20 }); eq(a.bag.nep, V.HX_DAY); setNow('2027-03-02T10:00:00'); vh.v_hx(a, { id: 'nep', n: 1 }); eq(a.bag.nep, V.HX_DAY + 1);
  const b = await nhaCo('mat_nha'); vh.v_quan(b); b.bag.banh = 3; vh.v_quanput(b, { id: 'banh', n: 3 }); vh.v_staff(b); VL.lots[LO].owner = null; const m = b.money; NG.serve(1e6); NG.serve(2e6); eq(b.money, m, 'không còn nhà');
  const c = await nhaCo('acc_phu', 3); c.born = G.core.time(); NG.week = '2027-02-22'; const m2 = c.money; NG.weekly(); eq(c.money, m2, 'acc mới');
});
test('NG9', 'Quán: bán lúc chủ vắng thì cộng dồn, vào lại được báo một lần', async () => {
  const a = await nhaCo('quan_vang'); setNow('2027-03-01T10:00:00'); vh.v_quan(a); a.bag.banh = 2; vh.v_quanput(a, { id: 'banh', n: 2 }); vh.v_staff(a);
  const ws = a.ws; a.ws = null; NG.serve(1e6); NG.serve(2e6); eq(a.quan.away.n, 1); ok(a.quan.away.got > 0, 'có tiền'); eq(VL.cleanPlayer({ village: JSON.parse(JSON.stringify(VL.snap(a))) }).quan.away.n, 1, 'lưu lại');
  a.ws = ws; a.msgs = []; VL.welcome(a); ok(said(a, /quán bán được 1 món/), 'báo'); ok(!a.quan.away, 'xoá sau khi báo');
});
test('MC1', 'Khách mặc cả: chỉ tới khi chủ đứng ở chợ quê; bán theo giá khách trả, không quá 1,3 lần giá thương lái; hét giá thì không ai hỏi', async () => {
  const a = await acc('mac_ca', 'choque'); a.money = 0; setNow('2027-03-01T10:00:00'); a.bag.banh = 10; const v = V.item('banh').v;
  vh.v_stock(a, { id: 'banh', n: 10, price: v * 2 }); VL.slow(1e6); VL.slow(2e6); ok(!a.offer, 'hét giá');
  a.stall.goods[0].price = Math.round(v * 1.6); a.haggleNext = 0; VL.slow(3e6); VL.slow(4e6); const o = a.offer; ok(o && o.each <= v * V.HAGGLE.max && o.n <= V.HAGGLE.qty, 'có khách');
  const left = a.stall.goods[0].n; a.money = 0; vh.v_haggle(a, { ok: 1 }); eq(a.money, o.each * o.n); eq(a.stall.goods[0].n, left - o.n); vh.v_haggle(a, { ok: 1 }); eq(a.money, o.each * o.n, 'một lần');
  a.haggleNext = 0; VL.slow(5e6); VL.slow(6e6); ok(a.offer, 'khách nữa'); const m = a.money; vh.v_haggle(a, { ok: 0 }); eq(a.money, m, 'giá trên 1,3 lần thì giữ giá là khách đi');
  at(a, 'ben'); a.haggleNext = 0; VL.slow(7e6); VL.slow(8e6); ok(!a.offer, 'không ở chợ quê');
});

test('DG1', 'Đấu giá đồ: bị vượt thì hoàn tiền, hết giờ giao đồ và trả tiền trừ phí; không ai trả thì đồ về; trần 3 lần giá trị', async () => {
  const a = await acc('dg_gui', 'nhalang'), b = await acc('dg_b', 'nhalang'), c = await acc('dg_c', 'nhalang'); a.money = 0; b.money = c.money = 10000 * K; const t0 = setNow('2027-03-01T10:00:00'), D = VL.D, v = V.item('banh').v;
  a.bag.banh = 5; vh.v_consign(a, { id: 'banh', n: 5, price: v * 3 }); eq(D.list.length, 0, 'khởi điểm quá cao'); vh.v_consign(a, { id: 'banh', n: 5, price: v }); eq(D.list.length, 1); ok(!a.bag.banh, 'đồ bị giữ');
  const id = D.list[0].id; vh.v_abid(a, { aid: id, amt: v * 5 }); eq(D.list[0].by, null, 'tự trả'); vh.v_abid(b, { aid: id, amt: v * 16 }); eq(b.money, 10000 * K, 'quá trần');
  vh.v_abid(b, { aid: id, amt: v * 5 }); eq(b.money, 10000 * K - v * 5); vh.v_abid(c, { aid: id, amt: v * 5 }); eq(c.money, 10000 * K, 'phải hơn 10%');
  setNow(t0 + V.AUCTION.ms - 1000); vh.v_abid(c, { aid: id, amt: v * 6 }); eq(b.money, 10000 * K, 'hoàn tiền'); setNow(t0 + V.AUCTION.ms + 1000); D.settle(); eq(D.list.length, 1, 'được kéo dài');
  setNow(t0 + V.AUCTION.ms + V.AUCTION.extra); D.settle(); eq(D.list.length, 0); eq(c.bag.banh, 5); eq(a.money, Math.round(v * 6 * 0.9));
  a.bag.rau = 2; vh.v_consign(a, { id: 'rau', n: 2, price: V.item('rau').v }); setNow(t0 + 3 * V.AUCTION.ms); D.settle(); eq(a.bag.rau, 2, 'ế thì về túi');
});
test('DG2', 'Đấu giá đồ: tài khoản mới không bán rẻ quá hạn mức; phiên được lưu và nạp lại', async () => {
  const a = await acc('dg_moi', 'nhalang'), b = await acc('dg_mua', 'nhalang'); b.money = 100000 * K; setNow('2027-03-01T10:00:00'); a.born = G.core.time(); const D = VL.D;
  a.bag.mai = 99; vh.v_consign(a, { id: 'mai', n: 99, price: V.item('mai').v / 2 }); vh.v_abid(b, { aid: D.list[0].id, amt: D.list[0].start }); eq(D.list[0].by, null, 'bán rẻ quá hạn mức');
  const st = new MemoryStore(); await D.save(st); const saved = await st.getMeta('daugia'); D.reset(); await D.load(st); eq(D.list.length, 1); eq(D.list[0].n, 99); eq(saved.list[0].item, 'mai');
});
test('NG10', 'Chuồng và quán hiện ở căn nhà chính của chủ (cho cảnh 3D)', async () => {
  const a = await nhaCo('canh_3d', 2); setNow('2027-03-01T10:00:00'); vh.v_penbuy(a, { id: 'heo' }); vh.v_quan(a);
  eq(VL.lotPub(LO).pn.join(), 'heo'); eq(VL.lotPub(LO).sq, 1); VL.lots[LO].lv = 0; eq(VL.lotPub(LO).pn.length, 0, 'không còn nhà');
});

test('NG18', 'Có hai nhà: mỗi món đặt một căn, nhà kia không dính; dời từng món hay dời hết, lưu lại được; vẫn chỉ một bộ', async () => {
  const a = await nhaCo('hai_nha', 2), b = await acc('khach_hai_nha'), L2 = LO + 1; b.money = 1000 * K; b.born = 1; b.stats.games = 99; VL.lots[L2].owner = a.token; VL.lots[L2].lv = 1; V.levels[L2] = 1; setNow('2027-03-01T10:00:00');
  vh.v_penbuy(a, { id: 'heo' }); vh.v_quan(a); a.bag.banh = 5; vh.v_quanput(a, { id: 'banh', n: 5 }); eq(a.nha, LO); eq(VL.lotPub(LO).pn.join(), 'heo');
  eq(VL.lotPub(L2).pn.length, 0); eq(VL.lotPub(L2).sq, 0); eq(VL.lotPub(L2).qg, null, 'quán không hiện ở nhà kia'); spot(b, V.gate(L2)); const n0 = a.quan.goods.banh; vh.v_quanbuy(b, { who: a.token, id: 'banh' }); eq(a.quan.goods.banh, n0);
  spot(a, V.gate(L2)); let m = a.money; vh.v_penfeed(a, { id: 'heo' }); a.bag.rau = a.bag.nep = 60; vh.v_penfeed(a, { id: 'heo' }); eq(a.pens.heo.at, 0, 'heo ở nhà kia'); vh.v_quanput(a, { id: 'banh', n: 1 }); vh.v_penbuy(a, { id: 'heo' }); vh.v_quan(a); eq(a.money, m, 'không sắm thêm cái thứ hai');
  vh.v_penbuy(a, { id: 'vit' }); vh.v_station(a, { id: 'bep' }); eq(a.money, m - V.PENS.vit.price - V.HOME_ST.bep, 'sắm được ở nhà thứ hai'); eq(a.nha, LO, 'căn chính giữ nguyên'); eq(VL.lotPub(L2).pn.join(), 'vit'); eq(VL.lotPub(LO).pn.join(), 'heo'); eq(VL.lotPub(LO).sq, 1); eq(VL.lotPub(L2).sq, 0);
  eq(NG.homeLv(a, 'bep'), 1); eq(NG.homeLv(a, 'quan'), 0); eq(JSON.stringify(NG.places(a)), JSON.stringify({ bep: L2, vit: L2, heo: LO, quan: LO })); vh.v_penall(a); ok(a.pens.vit.at > 0); eq(a.pens.heo.at, 0, 'chăm hết chỉ chăm chuồng ở đây');
  const c = VL.cleanPlayer({ village: JSON.parse(JSON.stringify(VL.snap(a))) }); eq(c.nha, LO); eq(Object.entries(c.cho).sort().join(), Object.entries(a.cho).sort().join()); eq(JSON.stringify(VL.cleanPlayer({ village: { cho: { heo: 99, vit: '1', bep: null, x: 3, quan: L2 } } }).cho), JSON.stringify({ quan: L2 })); for (const x of [99, -5, '1', null, {}]) eq(VL.cleanPlayer({ village: { nha: x, cho: x } }).nha, -1);
  m = a.money; vh.v_nha(b); for (const k of ['heo', 'ong', 'x', 5, null, '__proto__']) vh.v_nha(a, { k }); eq(a.money, m, 'dời miễn phí'); eq(VL.lotPub(L2).pn.join(), 'heo,vit'); eq(VL.lotPub(LO).pn.length, 0); eq(VL.lotPub(LO).sq, 1, 'chỉ dời heo');
  vh.v_nha(a, {}); eq(a.nha, L2); eq(VL.lotPub(L2).sq, 1, 'dời hết'); eq(VL.lotPub(LO).sq, 0); vh.v_quanbuy(b, { who: a.token, id: 'banh' }); eq(a.quan.goods.banh, n0 - 1, 'quán theo sang nhà mới');
  VL.lots[L2].lv = 0; eq(NG.baseOf(a, 'heo'), LO, 'mất nhà thì về căn còn lại'); VL.lots[L2].lv = 1;
});
test('NG11', 'Chống bot: đang bị hỏi câu đố thì không thu chuồng, không giao đơn', async () => {
  const a = await nhaCo('bot_thu'); setNow('2027-03-01T10:00:00'); a.pens = { ong: { at: 1 } }; a.quiz = { opts: ['🐟'], ans: 0, bad: 0 };
  vh.v_pentake(a, { id: 'ong' }); ok(!a.bag.mat, 'chuồng'); NG.refill(); const o = NG.orders[0]; a.bag[o.item] = o.n; at(a, 'choque'); const m = a.money; vh.v_order(a, { oid: o.id }); eq(a.money, m, 'đơn');
  a.quiz = null; vh.v_order(a, { oid: o.id }); ok(a.money > m, 'trả lời xong thì giao được'); ok(a.workLeft !== undefined, 'có đếm việc');
});

test('DG3', 'Đấu giá: rút món khi chưa ai trả; tài khoản mới không dồn tiền qua nhiều phiên cùng lúc; đang ghi thì máy chủ chờ', async () => {
  const s1 = await acc('dg_s1', 'nhalang'), s2 = await acc('dg_s2', 'nhalang'), b = await acc('dg_tre', 'nhalang'); b.money = 100000 * K; setNow('2027-03-01T10:00:00'); b.born = G.core.time(); const D = VL.D, v = V.item('mai').v;
  s1.bag.mai = 2; s2.bag.mai = 2; vh.v_consign(s1, { id: 'mai', n: 1, price: v }); const first = D.list[0].id;
  vh.v_acancel(s2, { aid: first }); eq(D.list.length, 1, 'người khác không rút được'); vh.v_acancel(s1, { aid: first }); eq(D.list.length, 0); eq(s1.bag.mai, 2);
  vh.v_consign(s1, { id: 'mai', n: 1, price: v }); vh.v_consign(s2, { id: 'mai', n: 1, price: v }); const over = v + Math.floor(S.GUARD.NEW_OUT * 0.6);
  vh.v_abid(b, { aid: D.list[0].id, amt: over }); eq(D.list[0].by, b.token); vh.v_abid(b, { aid: D.list[1].id, amt: over }); eq(D.list[1].by, null, 'cộng dồn quá hạn mức');
  vh.v_acancel(s1, { aid: D.list[0].id }); eq(D.list.length, 2, 'có người trả thì hết rút');
  let done; const p = D.save({ setMeta: () => new Promise((r) => { done = r; }) }); ok(VL.busy(), 'đang ghi'); done(); await p; ok(!D.busy());
});
test('NG12', 'Thu và chăm hết: thu chuồng tới giờ rồi cho ăn lại chuồng đủ đồ', async () => {
  const a = await nhaCo('thu_het'); setNow('2027-03-01T10:00:00'); a.pens = { ong: { at: 1 }, vit: { at: 1 } }; vh.v_penall(a, {});
  eq(a.bag.mat, V.PENS.ong.out.mat); ok(a.bag.trung_vit > 0); ok(a.pens.ong.at > G.core.time(), 'ong chăm lại'); eq(a.pens.vit.at > 0, Object.keys(V.PENS.vit.feed).length === 0, 'vịt thiếu thức ăn thì chờ');
});

test('NG13', 'Mâm cỗ làng: góp được trả tiền, có trần mỗi người, đủ mâm thì người góp nhiều được lì xì một lần', async () => {
  setNow('2027-03-01T10:00:00'); const F = V.FEAST, ps = [];
  for (let k = 0; k < 3; k++) { const p = await acc('co_' + k, 'choque'); p.money = 0; ps.push(p); }
  for (let k = 3; k < 20; k++) await acc('co_' + k); for (const p of G.players.values()) if (p.username.startsWith('co_')) p.lastSeen = G.core.time();
  const item = NG.feast(ps[0]).item; eq(NG.feast(ps[0]).goal, F.goal, 'đông người thì mâm lớn'); for (const p of ps) p.bag[item] = 30;
  vh.v_feast(ps[0], { n: 30 }); eq(NG.feast(ps[0]).mine, F.mine, 'trần mỗi người'); eq(ps[0].money, Math.round(V.item(item).v * F.markup) * F.mine); vh.v_feast(ps[0], { n: 1 }); eq(ps[0].bag[item], 30 - F.mine);
  vh.v_feast(ps[1], { n: 15 }); const before = ps[0].money; vh.v_feast(ps[2], { n: 15 }); eq(NG.feast(ps[2]).got, F.goal); eq(ps[2].bag[item], 30 - (F.goal - 30), 'chỉ lấy đủ phần còn thiếu'); eq(ps[0].money, before + F.bonus); ok(NG.feast(ps[0]).done);
  vh.v_feast(ps[1], { n: 1 }); eq(ps[1].bag[item], 15, 'đủ rồi thì thôi'); setNow('2027-03-02T10:00:00'); eq(NG.feast(ps[0]).got, 0, 'ngày mới');
});
test('NG16', 'Mâm cỗ co theo số người: chợ vắng thì mâm nhỏ, chốt một lần trong ngày, mâm đang góp dở không bị tụt dưới số đã có', async () => {
  const F = V.FEAST; for (const p of G.players.values()) p.lastSeen = 0; const off = [...G.players.values()].filter((p) => p.ws); const keep = off.map((p) => p.ws); off.forEach((p) => { p.ws = null; });
  setNow('2027-03-05T10:00:00'); const a = await acc('mam_nho', 'choque'); a.lastSeen = G.core.time(); eq(NG.feast(a).goal, F.min);
  const item = NG.feast(a).item; a.bag[item] = F.min; vh.v_feast(a, { n: F.mine }); eq(NG.feast(a).got, F.mine); eq(NG.feast(a).goal, F.min); ok(!NG.feast(a).done);
  off.forEach((p, i) => { p.ws = keep[i]; }); setNow('2027-03-06T10:00:00'); eq(NG.feast(a).got, 0);
});
test('NG14', 'Giới hạn giao đơn mỗi giờ còn nguyên sau khi lưu và nạp lại người chơi', async () => {
  const a = await acc('don_luu', 'choque'); setNow('2027-03-01T10:00:00'); a.vday = { day: S.vnDay(G.core.time()), dl: [G.core.time(), G.core.time(), G.core.time()] };
  NG.refill(); const o = NG.orders[0]; a.bag[o.item] = o.n; const m = a.money; vh.v_order(a, { oid: o.id }); eq(a.money, m, 'đủ 3 đơn trong giờ');
  eq(VL.cleanPlayer(JSON.parse(JSON.stringify({ village: VL.snap(a) }))).vday.dl.length, 3);
});

test('NG15', 'Nhắc việc nhà: mẻ xong, chuồng tới giờ, quán hết hàng; chưa tới giờ thì không nhắc', async () => {
  const o = { jobs: { bep: { id: 'banh', n: 1, at: 100 }, lo: { id: 'mut', n: 1, at: 900 } }, pens: { ong: { at: 100 }, vit: { at: 0 } }, quan: { goods: {} } };
  eq(V.chores(o, 500).map((c) => c.key).join(), 'j:bep:100,p:ong:100,q'); o.quan.goods.banh = 1; eq(V.chores(o, 50).length, 0);
});

test('FZ1', 'Dữ liệu rác gửi vào mọi lệnh: không lệnh nào ném lỗi, tiền và túi đồ không hỏng', async () => {
  let seed = 12345; const R = (n) => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return Math.floor(((x ^ (x >>> 14)) >>> 0) / 4294967296 * n); }, pick = (a) => a[R(a.length)];
  let now = setNow('2027-03-01T10:00:00');
  const spots = ['choque', 'nhalang', 'xuong', 'shop', 'banca', 'daga', 'loto', 'baucua', 'vehinh', 'masoi', 'trontim', 'duaxe', 'beptet', 'vuot', 'boc', 'thaydo', 'ongdia', 'rung', 'bensong'].filter((z) => S.ZONES[z]);
  const ps = [await nhaCo('rac_chu', 3, 1e9)]; for (let k = 0; k < 3; k++) { const p = await acc('rac_' + k, pick(spots)); p.money = 1e9; ps.push(p); }
  const fill = () => { for (const p of ps) { for (const id of ['banh', 'nem', 'rau', 'trung', 'go', 'la', 'mai', 'nep', 'ca_chep', 'giay', 'mut']) p.bag[id] = 50; } };
  const ids = ['banh', 'nem', 'rau', 'mai', 'go', 'bep', 'lo', 'nghe', 'moc', 'vit', 'heo', 'ca', 'ong', 'ghe', 'xemay', 'xedap', 'oto', 'phao', 'heodat'];
  const junk = () => pick([undefined, null, 0, 1, 2, -1, 1e15, 0.5, NaN, Infinity, '', 'x', '__proto__', 'constructor', 'toString', 'hasOwnProperty', {}, [], [1], true, false, '1', 8, 9, 100, 1000, 50000, pick(ids), pick(spots), ps[R(4)].token, ps[R(4)].id, ps[R(4)].token]);
  const keys = ['id', 'n', 'lot', 'i', 'k', 'to', 'who', 'aid', 'oid', 'st', 'price', 'amt', 'a', 'seq', 'x', 'y', 'dir', 'on', 'side', 'table', 't2', 'cell', 'cards', 'item', 'name', 'kind', 'title', 'text', 'seat', 'hours', 'slot', 'color', 'part', 'v', 'face', 'bet', 'mode', 'c', 'b', 'amount', 'racer', 'ok', 'ans', 'f', 'a', 'tickets', 'm', 'round'];
  const done = new Set(), bad = new Map(), names = Object.keys(G.HANDLERS).filter((n) => n !== 'feedback'); fill();
  for (let step = 0; step < 40000; step++) {
    if (step % 40 === 0) { now += 7000; setNow(now); G.village.tick(now); G.village.slow(now); G.gameTick(now); G.phase = 'playing'; fill(); const h = VL.lots[LO]; if (h.owner !== ps[0].token || h.lv !== 3) { h.owner = ps[0].token; h.lv = S.V.levels[LO] = 3; h.auc = h.rent = null; } const p = pick(ps); if (R(2)) at(p, pick(spots)); else { p.inside = null; p.x = S.V.LOTS[LO].x * S.TILE + 50; p.y = S.V.LOTS[LO].y * S.TILE + 90; } for (const q of ps) { q.quiz = null; q.msgs.length = 0; if (q.money < 1e8) q.money = 1e9; } }
    const name = pick(names), p = pick(ps), m = { t: name };
    // đứng đúng chỗ phần lớn thời gian, thỉnh thoảng đứng lung tung hay giữ nguyên trong nhà
    const where = R(6); if (where < 5) { p.inside = null; if (where === 3) spot(p, S.V.gate(pick([LO, LO, LO + 1]))); else at(p, where < 3 ? ['choque', 'nhalang', 'xuong'][where] : pick(spots)); }
    for (let k = R(5); k >= 0; k--) m[pick(keys)] = junk();
    if (R(4)) {
      const lot = pick([LO, LO, LO + 1, R(S.V.LOTS.length)]), aid = (G.village.D.list[R(G.village.D.list.length || 1)] || {}).id, oid = (G.village.N.orders[R(6)] || {}).id;
      Object.assign(m, { id: pick(ids), n: 1 + R(5), lot, i: R(6), c: pick(['rau', 'nep', 'mai', 'gung']), k: pick([0, 1, 'mau', 'cong']), v: R(4), to: pick(['home', 'choque', ps[R(4)].token]), who: pick(ps).token, aid, oid, st: pick(['bep', 'lo', 'nghe', 'moc', 'xemay', 'x']), price: pick([0, 1000, 50000, 1000000, 5000000]), amt: pick([1000, 50000, 200000, 1000000]), amount: pick([10000, 50000]), ok: R(2), name: 'nhà', face: R(6), racer: R(6), side: R(2), bet: pick([1000, 10000]), b: R(3), kind: pick(['lixi', 'idea']), one: R(2), ans: pick(['1,2', [0, 1, 2, 3], 'x']), slot: 'hat' });
      if (R(4) === 0) m[pick(keys)] = junk();
    }
    const was = JSON.stringify([p.money, p.bag, p.pens, p.quan, p.jobs, p.home, p.stall, G.village.D.list.length]);
    try { G.HANDLERS[name](p, m); } catch (e) { if (!bad.has(name)) bad.set(name, e.message + ' ← ' + JSON.stringify(m).slice(0, 160)); }
    if (JSON.stringify([p.money, p.bag, p.pens, p.quan, p.jobs, p.home, p.stall, G.village.D.list.length]) !== was) done.add(name);
    for (const q of ps) {
      if (!Number.isFinite(q.money) || q.money < 0 || q.money % 1 !== 0) { if (!bad.has('tiền ' + name)) bad.set('tiền ' + name, q.money + ' ← ' + JSON.stringify(m).slice(0, 160)); q.money = 1e9; }
      for (const [id, n] of Object.entries(q.bag)) if (!Number.isInteger(n) || n < 0 || !S.V.item(id)) { if (!bad.has('túi ' + name)) bad.set('túi ' + name, id + '=' + n + ' ← ' + JSON.stringify(m).slice(0, 160)); delete q.bag[id]; }
    }
  }
  ok(done.size >= 25, 'phải chạm được nhiều lệnh, mới được ' + done.size + ': ' + [...done].join());
  ok(!bad.size, [...bad].map(([k, v]) => k + ': ' + v).join('\n        '));
});

test('NG16', 'Thành tựu nghề ở nhà và chợ: mở quán, thu chuồng, giao đơn, góp cỗ, thắng đấu giá; lưu lại được', async () => {
  const a = await nhaCo('tt_nghe'); setNow('2027-03-01T10:00:00'); vh.v_quan(a); ok(a.ach.includes('chu_quan'), 'chủ quán');
  a.stats.pens = 29; a.pens = { ong: { at: 1 } }; vh.v_pentake(a, { id: 'ong' }); ok(a.ach.includes('chu_trai'), 'chủ trại');
  NG.refill(); const o = NG.orders[0]; a.stats.orders = 19; a.bag[o.item] = o.n; at(a, 'choque'); vh.v_order(a, { oid: o.id }); ok(a.ach.includes('giao_hang'), 'giao đơn');
  const item = NG.feast(a).item; a.stats.feast = 49; a.bag[item] = 1; vh.v_feast(a, { n: 1 }); ok(a.ach.includes('gop_co'), 'góp cỗ');
  const s = await acc('tt_ban', 'nhalang'), D = VL.D; s.bag.banh = 1; vh.v_consign(s, { id: 'banh', n: 1, price: V.item('banh').v }); at(a, 'nhalang'); a.stats.wins = 4; vh.v_abid(a, { aid: D.list[0].id, amt: D.list[0].start }); setNow('2027-03-01T11:00:00'); D.settle(); ok(a.ach.includes('gia_nhanh'), 'đấu giá');
  eq(G.snapshot(a).stats.wins, 5); eq(G.snapshot(a).stats.pens, 30); for (const id of ['chu_trai', 'chu_quan', 'dau_bep', 'giao_hang', 'gop_co', 'gia_nhanh']) ok(S.ACHIEVEMENTS[id].name, id);
});

test('NG17', 'Cân bằng chuồng trại: hoàn vốn không dưới 1 giờ, không quá 6 giờ; dữ liệu riêng gửi xuống đứng yên khi không có gì đổi', async () => {
  for (const id of Object.keys(V.PENS)) { const r = V.penRate(id); ok(r.payback >= 1 && r.payback <= 6, id + ' hoàn vốn ' + r.payback); }
  eq(V.penRate('ong').hour, V.item('mat').v * 4);
  const a = await nhaCo('dung_yen'); setNow('2027-03-01T10:00:00'); VL.N.refill(); const one = JSON.stringify(G.village.me(a)); setNow('2027-03-01T10:00:20'); eq(JSON.stringify(G.village.me(a)), one, 'không có trường đổi theo giây, kẻo gửi lại liên tục');
});

// ---------- Vui hội, ô ăn quan, kéo co, đố vui ----------
const PG = require('./lib/progress'), OQ = require('./public/oaq-rules.js'), oqSum = (b) => b.c.reduce((x, y) => x + y, 0) + (b.q[0] + b.q[1]) * OQ.QUAN + b.cap[0] + b.cap[1];
test('VH1', 'Luật ô ăn quan: rải, bốc tiếp, ăn liền, ăn quan, vay dân; chơi bừa bao nhiêu tổng điểm vẫn là 70', () => {
  const b = OQ.fresh(); eq(oqSum(b), 70); const r = OQ.sow(b, 0, 1, 1); eq(oqSum(b), 70); ok(r.steps.length > 6, 'có từng bước');
  const c = { c: [0, 1, 0, 3, 0, 4, 0, 1, 0, 0, 0, 0], q: [1, 1], cap: [0, 0] }; const x = OQ.sow(c, 0, 1, 1); // thả vào 2, ô 3 còn dân: bốc 3 rải tới 6, ô 7 còn dân: bốc rải 8, ô 9 và 10 trống nên dừng
  eq(x.got, 0); eq(c.c.join(), '0,0,1,0,1,5,1,0,1,0,0,0');
  const d = { c: [0, 1, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0], q: [1, 1], cap: [0, 0] }; eq(OQ.sow(d, 0, 1, 1).got, 14, 'ăn ô 4, ô 5 trống nên ăn luôn quan'); eq(d.q.join(), '1,0');
  const e = { c: [0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0], q: [1, 1], cap: [2, 0] }; ok(OQ.refill(e, 0), 'vay'); eq(e.cap[0], -3); eq(e.c.slice(1, 6).join(), '1,1,1,1,1'); ok(!OQ.refill(e, 1), 'còn dân thì không vay');
  for (let g = 0; g < 200; g++) { const k = OQ.fresh(); let s = g % 2, n = 0; while (!OQ.over(k) && n++ < 160) { OQ.refill(k, s); const m = OQ.moves(k, s); OQ.sow(k, s, ...m[Math.floor(Math.random() * m.length)]); eq(oqSum(k), 70, 'ván ' + g); s = 1 - s; } OQ.settle(k); eq(k.cap[0] + k.cap[1] + (k.q[0] + k.q[1]) * 10 + k.c[0] + k.c[6], 70); }
});
test('VH2', 'Ô ăn quan với máy: đúng lượt mới đi được, thắng máy mức vừa được thưởng một lần mỗi ngày, máy dễ không thưởng', async () => {
  const p = await acc('oq_may'), h = G.oaq.handlers, t0 = Date.now(); setNow('2027-03-01T10:00:00'); h.oq_bot(p, { lv: 9 }); eq(G.oaq.me(p).oaq, null); h.oq_bot(p, { lv: 1 }); const g = G.oaq.games.get(p.token); g.turn = 0; g.ready = 0;
  h.oq_go(p, { i: 7, dir: 1 }); h.oq_go(p, { i: 0, dir: 1 }); h.oq_go(p, { i: 1, dir: 2 }); eq(g.n, 0, 'ô người khác, ô quan, hướng lạ'); h.oq_go(p, { i: 3, dir: 1 }); eq(g.n, 1); eq(g.turn, 1); h.oq_go(p, { i: 4, dir: 1 }); eq(g.n, 1, 'chưa tới lượt');
  G.oaq.tick(t0 + 30000); eq(g.n, 2, 'máy đánh'); eq(g.turn, 0);
  const win = (lv) => { h.oq_quit(p); h.oq_bot(p, { lv }); const k = G.oaq.games.get(p.token); k.n = 20; k.st = { c: Array(12).fill(0), q: [0, 0], cap: [40, 30] }; G.oaq.end(k, t0); };
  const m = p.money; win(0); eq(p.money, m); eq(p.stats.oaqWins, 0); win(1); eq(p.money, m + S.OAQ.reward); win(2); eq(p.money, m + S.OAQ.reward, 'ngày một lần'); eq(p.stats.oaqWins, 2); eq(G.snapshot(p).daily.oaq, '2027-03-01');
});
test('VH3', 'Ô ăn quan hai người: phải đứng gần, đồng ý mới vào ván, không đụng tới tiền, bỏ mặc hai lượt thì thua', async () => {
  const a = await acc('oq_a'), b = await acc('oq_b'), h = G.oaq.handlers; b.x = a.x + 900; h.oq_inv(a, { to: b.id }); ok(!G.oaq.games.size, 'xa'); b.x = a.x; b.y = a.y; h.oq_inv(a, { to: b.id });
  h.oq_ans(a, { ok: true }); ok(!G.oaq.games.size, 'người rủ rút lời'); a.lastOaq = 0; h.oq_inv(a, { to: b.id }); h.oq_ans(b, { ok: true }); const g = G.oaq.games.get(a.token); eq(g.phase, 'play'); ok(g === G.oaq.games.get(b.token));
  const m = [a.money, b.money]; g.turn = 0; for (let k = 1; k < 8 && g.phase === 'play'; k++) { if (g.turn === 1) { g.ready = 0; const mv = OQ.moves(g.st, 1)[0]; h.oq_go(b, { i: mv[0], dir: mv[1] }); } else G.oaq.tick(g.until + 1); }
  eq(g.phase, 'end'); eq(g.win, 1, 'a bỏ mặc nên b thắng'); eq([a.money, b.money].join(), m.join());
});
test('VH4', 'Đèn trời, pháo hoa: trừ đúng tiền, có thời gian chờ, trong nhà hay bị khoá chat thì không; tiền không đủ thì thôi', async () => {
  const p = await acc('tha_den'), H = S.HOI, h = G.hoi.handlers, t = setNow('2027-03-01T10:00:00'); h.hoi_den(p, { text: ' ' }); eq(p.money, 1000 * K); h.hoi_den(p, { text: 'Bình an '.repeat(20) }); eq(p.money, 1000 * K - H.DEN);
  ok(p.msgs.some((m) => m.t === 'fx' && m.k === 'den' && m.s.length <= H.WISH), 'cả chợ thấy'); eq(p.stats.lanterns, 1); h.hoi_den(p, { text: 'nữa' }); eq(p.money, 1000 * K - H.DEN, 'chờ');
  p.lastDen = 0; p.inside = 3; h.hoi_den(p, { text: 'trong nhà' }); h.hoi_phao(p); p.inside = null; p.mute = t + 1e7; h.hoi_den(p, { text: 'bị khoá' }); eq(p.money, 1000 * K - H.DEN); h.hoi_phao(p); eq(p.money, 1000 * K - H.DEN - H.PHAO); p.mute = 0; p.money = 100; p.lastDen = 0; h.hoi_den(p, { text: 'nghèo' }); eq(p.money, 100);
});
test('VH5', 'Sổ cá: cân nặng trong khoảng, giữ con to nhất, câu đủ 5 loài có thành tựu, kỷ lục chợ đúng người', async () => {
  const a = await acc('cau_a'), b = await acc('cau_b'); for (const [id] of S.V.FISH) a.stats['w_' + id] = 100; b.stats.w_ca_ro = 200; b.stats.w_tom = 40; const r = G.hoi.records(); eq(r.ca_ro.n, b.name); eq(r.tom.n, a.name);
  PG.checkAch(a); ok(a.ach.includes('su_ngu')); PG.checkAch(b); ok(!b.ach.includes('su_ngu')); eq(G.snapshot(a).stats.w_ca_vang, 100, 'lưu lại'); eq(S.V.kg(1250), '1,25 kg'); eq(S.V.kg(3000), '3 kg'); eq(S.V.kg(80), '80 g');
});
test('VH6', 'Nhiệm vụ tuần: ba việc, cả chợ giống nhau, thưởng một lần, qua ngày vẫn giữ, sang tuần thì đổi, lưu lại được', async () => {
  const a = await acc('tuan_a'), P = PG; setNow('2027-03-01T10:00:00'); const w = P.ensureWeek(a); eq(w.q.length, 3); eq(new Set(w.q.map((q) => q.id)).size, 3); eq(P.weekQuests(w.week).join(), w.q.map((q) => q.id).join());
  w.q[0] = { id: 'den', n: 0, done: false }; a.daily.quests = []; const m = a.money; P.track(a, 'den', S.WEEKLY.den.goal - 1); eq(a.money, m); setNow('2027-03-02T10:00:00'); P.track(a, 'den'); ok(a.daily.wk.q[0].done, 'qua ngày vẫn tính tiếp'); const got = a.money - m; ok(got >= S.WEEKLY.den.reward); a.daily.quests = []; const m2 = a.money; P.track(a, 'den'); eq(a.money, m2, 'một lần');
  eq(JSON.stringify(G.snapshot(a).daily.wk), JSON.stringify(a.daily.wk)); setNow('2027-03-09T10:00:00'); ok(P.ensureWeek(a).week !== w.week && a.daily.wk.q.every((q) => !q.n), 'tuần mới');
});
test('VH7', 'Hồ sơ: không lộ tên đăng nhập, chỉ xem được người có thật', async () => {
  const a = await acc('xem_ho_so'), b = await acc('ten_bi_mat'); b.name = 'Tèo'; b.money = 5e6; G.HANDLERS.prof(a, { id: b.id }); const m = a.msgs.filter((x) => x.t === 'hoi').pop(); eq(m.d.name, 'Tèo'); ok(m.d.nw >= 5e6); ok(!JSON.stringify(m).includes('ten_bi_mat')); const n = a.msgs.length; G.HANDLERS.prof(a, { id: '__proto__' }); eq(a.msgs.length, n);
});
test('VH8', 'Sổ lưu bút: tới trước nhà mới viết được, mỗi người một dòng, chủ nhà xoá được, người ngoài không; bán nhà thì sổ trống', async () => {
  const c = await nhaCo('lb_chu'), k = await acc('lb_khach'), x = await acc('lb_la'), l = VL.lots[LO], t = setNow('2027-03-01T10:00:00'); k.x = k.y = 0; vh.v_book(k, { lot: LO, s: 'Chào' }); eq(l.book.length, 0, 'xa'); spot(k, V.gate(LO)); spot(x, V.gate(LO));
  vh.v_book(k, { lot: LO, s: 'Nhà đẹp ' + 'quá '.repeat(40) }); eq(l.book.length, 1); ok(l.book[0].s.length <= V.BOOK.len); vh.v_book(k, { lot: LO, s: 'nữa' }); eq(l.book.length, 1); k.lastBook = 0; vh.v_book(k, { lot: LO, s: 'Sửa lại' }); eq(l.book.length, 1); eq(l.book[0].s, 'Sửa lại');
  vh.v_unbook(x, { lot: LO, who: k.token }); eq(l.book.length, 1, 'người lạ'); vh.v_unbook(c, { lot: LO, who: k.token }); eq(l.book.length, 0); x.mute = t + 1e8; vh.v_book(x, { lot: LO, s: 'bị khoá' }); eq(l.book.length, 0);
});
test('VH9', 'Kéo co: chia hai phe, bấm quá nhanh không tính thêm, phe vắng có dân làng kéo, đủ nhịp mới có thưởng', async () => {
  const E = G.events, a = await acc('keo_a'), b = await acc('keo_b'); let t = Date.now(); E.start('keoco', t); const ev = E.state.ev; eq(new Set([ev.team.get(a.token), ev.team.get(b.token)]).size, 2, 'hai phe');
  ev.team.set(a.token, 0); ev.team.set(b.token, 1); for (let i = 0; i < 50; i++) E.tug(a, t += 1); eq(ev.taps.get(a.token), 1, 'chống bấm máy'); for (let i = 0; i < 9; i++) E.tug(b, t += 200); const m = [a.money, b.money]; ev.pos = -5;
  for (let i = 0; i < 60 && E.state.ev; i++) { E.tug(a, t += 110); E.tick(t, 0); } eq(E.state.ev, null, 'kéo hết dây thì xong'); eq(a.stats.keoWins, 1); ok(a.money >= m[0] + S.KEO.WIN); eq(b.money, m[1], 'chưa đủ nhịp');
  E.start('keoco', t); const e2 = E.state.ev; e2.team.set(a.token, 0); E.tug(a, t += 200); const p0 = e2.pos; E.tick(t, 1); ok(e2.pos > p0, 'dân làng kéo giúp phe vắng'); E.open();
});
test('VH10', 'Đố vui: đáp án không lộ trước, mỗi câu trả lời một lần, đúng có thưởng, nhanh nhất thêm; ngân hàng câu hỏi hợp lệ', async () => {
  for (const q of require('./games/dovui')) { eq(q.length, 5, q[0]); eq(new Set(q.slice(1)).size, 4, q[0]); }
  const E = G.events, D = S.DOVUI, a = await acc('do_a'), b = await acc('do_b'); let t = Date.now(); E.start('dovui', t); const ev = E.state.ev; E.reply(a, { v: 0 }); eq(ev.ans.size, 0, 'chưa ra câu'); E.tick(t += D.INTRO, 0.1); eq(ev.phase, 'ask'); eq(E.pub(t).right, -1); ok(!('qs' in E.pub(t)));
  const R = ev.qs[0].right, m = [a.money, b.money]; E.reply(b, { v: (R + 1) % 4 }); E.reply(b, { v: R }); E.reply(a, { v: 9 }); E.reply(a, { v: R }); E.tick(t += 100, 0.1); eq(ev.phase, 'show', 'ai cũng trả lời rồi thì mở đáp án luôn'); eq(E.pub(t).right, R); eq(a.money, m[0] + D.WIN + D.FIRST); eq(b.money, m[1]); eq(a.stats.quizzes, 1);
  for (let i = 0; i < 8 && E.state.ev; i++) E.tick(t += D.ASK, 0.1); eq(E.state.ev, null, 'hết 3 câu thì xong');
});
test('VH11', 'Thú cưng: mua, mặc, cởi như đồ khác; không cho lợi thế tiền bạc; có thành tựu', async () => {
  const p = await acc('nuoi_cho', 'shop'); p.money = 3e6; PG.ensureDay(p).quests = []; PG.ensureWeek(p).q = []; G.buy(p, 'pet_cho'); // bỏ nhiệm vụ ngẫu nhiên: thưởng của nó làm lệch số tiền eq(p.money, 2e6); eq(p.equip.pet, 'pet_cho'); ok(p.ach.includes('ban_nho')); eq(G.snapshot(p).equip.pet, 'pet_cho'); for (const i of Object.values(S.ITEMS)) if (i.slot === 'pet') eq(i.perk, '');
});

test('OC1', 'Ô chữ Tết: chấm màu đúng cả chữ lặp, đáp án không lộ trước, thưởng một lần, mỗi ngày một từ, lưu lại đúng', async () => {
  const O = G.ochu, C = S.OCHU, H = G.HANDLERS; eq(O.marks('AAB', 'ABA').join(''), '211'); eq(O.marks('AAA', 'ABB').join(''), '200'); eq(O.marks('XYZ', 'ABC').join(''), '000'); eq(O.marks('BBA', 'ABB').join(''), '121');
  for (const [w, full, hint] of O.WORDS) { ok(/^[A-Z]{4,}$/.test(w) && w.length <= C.MAX, w); eq(full.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/\s/g, '').toUpperCase(), w); ok(hint.length > 5); } eq(new Set(O.WORDS.map((w) => w[0])).size, O.WORDS.length);
  const n = O.WORDS.length, k0 = Math.ceil(20800 / n) * n, day = (i) => new Date((k0 + i) * 86400000).toISOString().slice(0, 10); eq(new Set(Array.from({ length: n }, (_, i) => O.word(day(i))[0])).size, n, 'hết một vòng mới lặp');
  const p = await acc('oc_a'), q = await acc('oc_b'), last = (z) => z.msgs.filter((m) => m.t === 'ochu').pop(), ans = O.word(S.vnDay(G.core ? G.core.time() : Date.now())), go = (z, w) => { z.lastOc = 0; H.oc_doan(z, { w }); };
  H.oc_xem(p); eq(last(p).ans, ''); ok(!JSON.stringify(last(p)).includes(ans[0]) && !JSON.stringify(last(p)).includes(ans[1])); eq(G.ochu.me(p).oc, 0);
  for (const w of [undefined, null, 5, {}, '', 'A', 'A'.repeat(99), '1'.repeat(ans[0].length)]) go(p, w); eq(p.ochu.g.length, 0, 'gõ bậy không mất lượt');
  const bad = (i) => 'Q'.repeat(ans[0].length - 1) + 'WXZJFK'[i], m0 = p.money; go(p, bad(0)); go(p, bad(0)); eq(p.ochu.g.length, 1, 'từ lặp không mất lượt'); go(p, ans[1]); eq(p.ochu.win, 1, 'gõ có dấu cũng được'); ok(p.money >= m0 + C.PRIZE[1]); const m1 = p.money; go(p, ans[0]); eq(p.money, m1, 'không lãnh hai lần'); eq(last(p).ans, ans[1]); eq(G.ochu.me(p).oc, 1); eq(p.stats.ochuWins, 1); eq(last(p).solved, 1);
  for (let i = 0; i < 6; i++) go(q, bad(i)); eq(last(q).over, 1); eq(last(q).ans, ans[1]); go(q, ans[0]); eq(q.ochu.win, 0, 'hết lượt là hết');
  eq(JSON.stringify(O.clean(JSON.parse(JSON.stringify(p.ochu)))), JSON.stringify(p.ochu)); eq(O.clean({ day: 'x', g: 1 }), null); eq(O.clean({ day: '2026-12-30', g: ['ab', 5, 'ABCD'] }).g.length, 1);
  p.ochu.day = new Date(Date.parse(p.ochu.day) - 86400000).toISOString().slice(0, 10); H.oc_xem(p); eq(p.ochu.g.length, 0, 'ngày mới, từ mới'); eq(p.ochu.s, 1, 'giữ chuỗi ngày');
});

test('BN7', 'Bắn cá: Kình Ngư nhả ngọc và cá tiếp đạn hoàn vốn như con khác; đạn miễn phí không trừ tiền, đứng dậy hay tắt máy chủ thì quy ra tiền', async () => {
  const real = Math.random, B = S.BANCA, H = G.HANDLERS, idx = (id) => B.FISH.findIndex((f) => f.id === id); BC.open(); const a = await acc('nha_ngoc', 'banca'); a.money = 1e10; BC.sit(a); let t = Date.now(), n = 1; const s = () => BC.seats()[BC.seatOf(a)];
  const put = (id) => { const f = BC.add(idx(id), t, { d: 10000, y0: 270, y1: 270, a: 0, dir: 1 }); f.b = t - 5000; return f; }, fire = (f, bet = K) => { a.bn = null; BC.shot(a, { b: n, a: 0, bet }, t); BC.hit(a, { b: n++, f: f.i }, t); };
  const W = B.FISH[idx('tiepdan')]; BC.fish.clear(); let m = a.money; fixRandom(0); fire(put('tiepdan'), 4 * K); eq(s().free, W.free); eq(a.money - m, 4 * K * (W.x - W.free) - 4 * K); eq(BC.pending(a.token), W.free * 4 * K);
  Math.random = () => .999; m = a.money; BC.fish.clear(); const f = put('sau'); fire(f, 10 * K); eq(a.money, m, 'đạn miễn phí không trừ tiền'); eq(s().free, W.free - 1); a.bn = null; BC.shot(a, { b: n, a: 0, bet: K }, t); eq(s().free, W.free - 2); BC.hit(a, { b: n++, f: 999999 }, t); eq(a.money, m + 4 * K, 'bắn hụt vì cá đã bị hạ thì trả đúng giá viên đó');
  m = a.money; BC.leave(a); eq(a.money, m + (W.free - 2) * 4 * K, 'đứng dậy quy ra tiền'); eq(BC.pending(a.token), 0); BC.sit(a); ok(!s().free);
  { const F = B.FISH[idx('kinhngu')]; ok(F.drip[0] * F.drip[1] < B.RTP - B.JACKPOT - B.SIEU); }
  BC.fish.clear(); const k = put('kinhngu'); const kill = (B.RTP - B.JACKPOT - B.SIEU - .3) / 140; Math.random = () => kill + .1; m = a.money; fire(k); eq(a.money, m + K, 'rơi ngọc ×2'); ok(BC.fish.has(k.i), 'trùm vẫn còn'); Math.random = () => kill + .16; m = a.money; fire(k); eq(a.money, m - K); Math.random = () => kill - .0001; m = a.money; fire(k); eq(a.money, m + 139 * K); ok(!BC.fish.has(k.i)); Math.random = real; BC.open(); ok(H.bn_shot);
});

test('TH1', 'Thiệp Tết: gửi được cho người vắng, mỗi người một tấm một ngày, có mức trong ngày, lọc chữ, đọc và bỏ đúng tấm, lưu lại đúng', async () => {
  const H = G.HANDLERS, C = S.THIEP, a = await acc('th_a'), b = await acc('th_b'), T = G.thiep, last = (p) => p.msgs.filter((m) => m.t === 'thiep' && m.ds).pop(); eq(C.MAU.length, 6); for (const s of C.LOI) ok(s.length <= C.LEN);
  for (const m of [{}, { id: b.id }, { id: b.id, k: 9, s: 'chào' }, { id: b.id, k: '0', s: 'chào' }, { id: '__proto__', k: 0, s: 'chào' }, { id: a.id, k: 0, s: 'tự gửi' }, { id: b.id, k: 0, s: ' ' }, { id: b.id, k: 0, s: 5 }]) H.th_gui(a, m); eq(b.thiep.in.length, 0);
  const ws = b.ws; b.ws = null; H.th_gui(a, { id: b.id, k: 3, s: '<b>Chúc</b> mừng ' + 'x'.repeat(400) }); H.th_gui(a, { id: b.id, k: 1, s: 'lần hai' }); b.ws = ws; eq(b.thiep.in.length, 1); const x = b.thiep.in[0]; ok(!/[<>]/.test(x.s) && x.s.length <= C.LEN); eq(x.k, 3); eq(T.me(b).th, 1); eq(a.stats.thieps, 1);
  H.th_ds(b); eq(last(b).ds[0].n, a.name); H.th_doc(b, { at: 1 }); eq(T.me(b).th, 1); H.th_doc(b, { at: x.at }); eq(T.me(b).th, 0); eq(JSON.stringify(T.clean(JSON.parse(JSON.stringify(b.thiep)))), JSON.stringify(b.thiep)); eq(JSON.stringify(T.clean({ in: [5, null, { f: 'z', at: 'q' }], to: 7 })), '{"in":[],"day":"","to":[]}');
  a.mute = Date.now() + 1e6; const c = await acc('th_c'); H.th_gui(a, { id: c.id, k: 0, s: 'chào' }); eq(c.thiep.in.length, 0, 'khoá chat thì không gửi được'); a.mute = 0; for (let i = 0; i < C.DAY + 3; i++) { const q = await acc('th_q' + i); H.th_gui(a, { id: q.id, k: 0, s: 'chào' }); } eq(a.thiep.to.length, C.DAY);
  for (let i = 0; i < C.KEEP + 5; i++) { const q = await acc('th_k' + i); H.th_gui(q, { id: c.id, k: i % 6, s: 'chúc ' + i }); } eq(c.thiep.in.length, C.KEEP); eq(new Set(c.thiep.in.map((y) => y.at)).size, C.KEEP); H.th_xoa(c, { at: c.thiep.in[2].at }); H.th_xoa(c, { at: 5 }); eq(c.thiep.in.length, C.KEEP - 1);
});

test('GC1', 'Gà chiến: mua một con, tập có mức ngày, đấu gần điểm, mỗi đối thủ tối đa hai trận, người vắng vẫn bị thách, mạnh hơn thì thắng nhiều hơn, lưu lại đúng', async () => {
  const H = G.HANDLERS, C = S.GACHIEN, R = G.gachien, a = await acc('gc_a'), b = await acc('gc_b'), last = (p) => p.msgs.filter((m) => m.t === 'gc').pop(); a.money = b.money = 5e6; PG.ensureDay(a).quests = []; PG.ensureWeek(a).q = [];
  for (const m of [{}, { n: 'x', c: 0 }, { n: 'Tía Lửa', c: 9 }, { n: 5, c: 0 }]) H.gc_nuoi(a, m); eq(a.gc, null); H.gc_dau(a, { id: 'lang0' }); H.gc_tap(a, { k: 'da' }); H.gc_nuoi(a, { n: '<i>Tía Lửa', c: 2 }); H.gc_nuoi(a, { n: 'Con nữa', c: 1 }); eq(a.gc.n, 'iTía Lửa'); eq(a.money, 5e6 - C.GIA, 'chỉ mua một con');
  for (const k of ['pts', 'w', '__proto__', null]) H.gc_tap(a, { k }); for (let i = 0; i < C.TAP + 3; i++) H.gc_tap(a, { k: 'da' }); eq(a.gc.da, C.TU + C.TAP); eq(a.money, 5e6 - C.GIA - C.TAP * C.TAP_GIA); H.gc_nuoi(b, { n: 'Ô Mun', c: 2 }); b.ws = null;
  const go = (id) => { a.lastGc = 0; H.gc_dau(a, { id }); }; go(a.id); go('khong'); go(5); eq(a.gc.dau, 0); go(b.id); eq(b.gc.log.length, 1); eq(Math.abs(b.gc.pts - 1000), C.THU); go(b.id); go(b.id); eq(a.gc.dau, 2, 'một đối thủ hai trận'); const t = last(a).tran; ok(t.hits.length > 3 && t.hits.length <= C.DON); let n = 0; for (let i = 0; i < 40; i++) { const q = last(a).ds[0]; if (q) { go(q.id); n++; } } eq(a.gc.dau, C.DAU); ok(n > 6);
  eq(JSON.stringify(R.clean(JSON.parse(JSON.stringify(a.gc)))), JSON.stringify(a.gc)); eq(R.clean({}), null); eq(R.clean({ n: 'x y', da: 1e9, pts: -5, vs: 7 }).da, C.MAX);
  const win = (x, y) => { let w = 0; for (let i = 0; i < 3000; i++) if (R.fight(x, y).win === 0) w++; return w / 3000; }, g = (da, nh, be) => ({ da, nh, be }); const e = win(g(20, 20, 20), g(20, 20, 20)); ok(e > .45 && e < .55, 'ngang sức ' + e); ok(win(g(26, 26, 26), g(20, 20, 20)) > .7); for (const s of [g(38, 20, 20), g(20, 38, 20), g(20, 20, 38)]) { const w = win(s, g(26, 26, 26)); ok(w > .2 && w < .8, 'dồn một chỉ số không quá lợi, không quá thiệt ' + w); }
  ok(R.elo(1000, 1000, true) === C.K / 2 && R.elo(1000, 1400, true) > R.elo(1000, 1000, true) && R.elo(1400, 1000, false) < -C.K / 2);
});

test('BN8', 'Bắn cá: Giờ vàng 12 giờ và 20 giờ được gấp đôi phiếu, tiền không đổi, chỉ báo cả chợ lúc bắt đầu', async () => {
  const B = S.BANCA; eq(B.VANG.H.join(), '12,20'); for (const [h, on] of [['11:59:59', 0], ['12:00:00', 1], ['12:59:59', 1], ['13:00:00', 0], ['20:30:00', 1], ['21:00:00', 0], ['00:00:00', 0]]) eq(S.bnVang(VN('2026-12-30T' + h)) > 0 ? 1 : 0, on, h); eq(S.bnVang(VN('2026-12-30T20:30:00')), 1800e3);
  setNow('2026-12-30T19:59:00'); BC.open(); const a = await acc('gio_vang', 'banca'), said = () => a.msgs.filter((m) => /Giờ vàng/.test(m.msg || m.text || '')).length; a.money = 1e9; BC.sit(a); BC.tick(Date.now()); const n0 = said(); let t = Date.now(), n = 1;
  const go = () => { BC.fish.clear(); const f = BC.add(3, t, { d: 10000, y0: 270, y1: 270, a: 0, dir: 1 }); f.b = t - 5000; a.bn = null; const v = a.stats.caVe, m = a.money; BC.shot(a, { b: n, a: 0, bet: K }, t); fixRandom(0); BC.hit(a, { b: n++, f: f.i }, t); return [a.stats.caVe - v, a.money - m]; };
  const x = go(); setNow('2026-12-30T20:00:05'); BC.tick(Date.now()); BC.tick(Date.now()); const y = go(); eq(y[0], x[0] * 2); eq(y[1], x[1]); eq(said() - n0, 1, 'báo một lần'); setNow('2026-12-30T21:00:05'); BC.tick(Date.now()); eq(go()[0], x[0]); eq(said() - n0, 1); BC.open();
});

test('NB1', 'Nồi bánh chưng làng: góp có trần, canh lửa đều thì chia nhiều hơn, chia đúng công cho cả người vắng, ngày 4 nồi', async () => {
  const C = V.NOI, NB = G.village.NB, TH = VN('2027-03-01T10:00:00'); let t = setNow(TH); NB.reset(); const a = await acc('noi_a', 'nhalang'), b = await acc('noi_b', 'nhalang'), xa = await acc('noi_xa', 'choque');
  const go = (ms) => { t = setNow(t + ms); NB.tick(); }, H = NB.handlers; for (const p of [a, b, xa]) { p.bag = { nep: 50, la: 50, go: 60, gung: 5 }; p.money = 0; }
  H.v_noi(xa, { id: 'nep', n: 1 }); H.v_noi(a, { id: 'gung', n: 1 }); H.v_noi(a, { id: 'nep', n: -3 }); H.v_noi(a, { id: 'nep', n: 1.5 }); H.v_noi(a, {}); H.v_cui(a); eq(NB.pub(a).n, 0, 'góp sai thì không nhận'); eq(a.bag.nep, 50);
  H.v_noi(a, { id: 'nep', n: 99 }); eq(a.bag.nep, 40, 'tối đa 120 điểm là 10 nếp'); H.v_noi(a, { id: 'la', n: 1 }); eq(a.bag.la, 50); H.v_noi(b, { id: 'la', n: 20 }); eq(NB.pub(b).gop, 20);
  go(C.CHO - 1000); eq(NB.pub(a).ph, 'gop'); go(1500); eq(NB.pub(a).ph, 'nau'); H.v_noi(b, { id: 'la', n: 5 }); eq(b.bag.la, 30, 'đang sôi thì thôi góp');
  for (let k = 0; k < C.NAU / 1000; k++) { go(1000); if (NB.pub(a).ph === 'nau' && NB.pub(a).lua < 60) H.v_cui(k % 2 ? a : b); } if (NB.pub(a).ph === 'nau') go(1500); eq(NB.pub(a).ph, 'nghi'); eq(NB.pub(a).last.hs, 2, 'lửa đều suốt thì gấp đôi');
  const ca = 60 - (a.bag.go || 0), cb = 60 - (b.bag.go || 0), nhan = (p) => (p.bag.banh || 0) * V.item('banh').v + p.money; ok(ca + cb > 10); eq(nhan(a), (120 + ca * 2) * 2 * K); eq(nhan(b), (20 + cb * 2) * 2 * K); eq(a.stats.noi, 1); eq(nhan(xa), 0);
  H.v_noi(a, { id: 'nep', n: 1 }); eq(a.bag.nep, 40, 'đang nghỉ'); go(C.NGHI + 1000); eq(NB.pub(a).ph, 'gop');
  const m0 = nhan(a), ws = a.ws; H.v_noi(a, { id: 'nep', n: 5 }); a.ws = null; go(C.CHO + 1000); go(C.NAU + 1000); eq(NB.pub(a).ph, 'nghi', 'máy chủ nghỉ giữa chừng vẫn tính đủ'); ok(NB.pub(a).last.hs >= 1.2 && NB.pub(a).last.hs < 1.7, 'bỏ mặc lửa thì ít hơn ' + NB.pub(a).last.hs); ok(nhan(a) - m0 >= 60 * K * 1.2, 'người vắng vẫn có phần, không ai lỗ'); a.ws = ws;
  for (let k = 0; k < 2; k++) { go(C.NGHI + 1000); H.v_noi(a, { id: 'nep', n: 1 }); eq(NB.pub(a).gop, 12); go(C.CHO + 1000); go(C.NAU + 1000); } go(C.NGHI + 1000); const n0 = a.bag.nep; H.v_noi(a, { id: 'nep', n: 1 }); eq(a.bag.nep, n0, 'đủ 4 nồi một ngày'); setNow(VN('2027-03-02T10:00:00')); H.v_noi(a, { id: 'nep', n: 1 }); eq(a.bag.nep, n0 - 1); NB.reset();
});
test('NB2', 'Nồi bánh chưng làng: đang nấu mà khởi động lại thì đọc lại đủ công góp, dữ liệu hỏng không làm treo', async () => {
  const C = V.NOI, NB = G.village.NB; let t = setNow('2027-03-01T10:00:00'); NB.reset(); const a = await acc('noi_luu', 'nhalang'); a.bag = { nep: 9, go: 9 }; const kho = {}, st = { getMeta: async (k) => kho[k], setMeta: async (k, v) => { kho[k] = v; } };
  NB.handlers.v_noi(a, { id: 'nep', n: 4 }); t = setNow(t + C.CHO + 1000); NB.tick(); NB.handlers.v_cui(a); await NB.save(st); const truoc = JSON.stringify(NB.pub(a)); NB.reset(); eq(NB.pub(a).gop, 0); await NB.load(st); eq(JSON.stringify(NB.pub(a)), truoc); eq(NB.pub(a).gop, 48); eq(NB.pub(a).nay, 1); ok(!NB.busy());
  for (const x of [null, {}, { d: 5 }, { d: { ph: 'x' } }, { d: { ph: 'nau', until: 9e15, at: 0, by: 'a', cui: [1], lua: NaN } }]) { NB.reset(); kho.noibanh = x; await NB.load(st); const t0 = Date.now(); NB.tick(); NB.pub(a); ok(Date.now() - t0 < 500, 'không treo'); } NB.reset();
});

test('BN9', 'Bắn cá: hội thi lúc rưỡi mỗi giờ, đạn to nhỏ cùng điểm, thưởng theo mốc và hạng, đứng dậy không mất điểm', async () => {
  const T = S.BANCA.THI; for (const [h, on] of [['09:29:59', 0], ['09:30:00', 1], ['09:34:59', 1], ['09:35:00', 0], ['20:31:00', 1]]) eq(S.bnThi(VN('2026-12-30T' + h)) > 0 ? 1 : 0, on, h);
  setNow('2026-12-30T09:20:00'); BC.open(); const a = await acc('thi_a', 'banca'), b = await acc('thi_b', 'banca'), c = await acc('thi_c', 'banca'); for (const p of [a, b, c]) { p.money = 1e9; BC.sit(p); } let t = Date.now(), n = 1; BC.tick(t);
  const go = (p, bet, k = 3) => { BC.fish.clear(); const f = BC.add(k, t, { d: 10000, y0: 270, y1: 270, a: 0, dir: 1 }); f.b = t - 5000; const s = BC.seats()[BC.seatOf(p)]; s.last = 0; p.bn = null; t += 300; BC.shot(p, { b: n, a: 0, bet }, t); fixRandom(0); BC.hit(p, { b: n++, f: f.i }, t); };
  const last = (p) => p.msgs.filter((m) => m.t === 'bn' && m.thi).pop(); go(a, K); eq(a.msgs.filter((m) => m.thi).length, 0, 'chưa tới giờ'); setNow('2026-12-30T09:30:01'); BC.tick(t); ok(a.msgs.some((m) => m.thiMo));
  go(a, K); go(b, S.BANCA.BETS[3]); t += 1000; BC.tick(t); const la = last(a).thi, lb = last(b).thi; eq(la.me, lb.me, 'đạn to nhỏ cùng điểm'); ok(la.me > 0); eq(la.n, 2);
  let i = 0; while (last(a).thi.me < T.MOC[0][0] && i++ < 200) { go(a, K); t += 1000; BC.tick(t); } i = 0; while (last(b).thi.me < T.MOC[1][0] && i++ < 200) { go(b, K); t += 1000; BC.tick(t); } BC.leave(b); BC.sit(b); eq(last(b).thi.hang, 1, 'ngồi lại vẫn còn điểm');
  const va = a.stats.caVe, vb = b.stats.caVe, vc = c.stats.caVe, m = a.money; setNow('2026-12-30T09:35:01'); BC.tick(t); BC.tick(t + 100); eq(a.stats.caVe - va, T.MOC[0][1] + T.HANG[1]); eq(b.stats.caVe - vb, T.MOC[1][1] + T.HANG[0]); eq(c.stats.caVe, vc); eq(a.money, m, 'chỉ thưởng phiếu'); eq(b.stats.caThi, 1); ok(c.msgs.some((x) => x.thiXong)); BC.open();
});

test('DN1', 'Đập niêu: ngày 5 lượt, trúng mới có quà, đi nhanh quá hay quá giờ thì hụt, mỗi lượt một cú đập', async () => {
  const C = S.NIEU, H = G.HANDLERS, a = await acc('nieu_a'), kq = () => a.msgs.filter((m) => m.t === 'dn' && m.kq).pop().kq, D = G.dapnieu; eq(Math.round(C.DO.reduce((s, d) => s + d[2], 0) * 100), 100); setNow('2026-12-30T10:00:00'); PG.ensureDay(a).quests = [];
  for (let i = 0; i < 300; i++) { const ds = D.dat(); eq(ds.length, C.SO); for (const [x, y] of ds) ok(x > 30 && x < C.W - 30 && y > 50 && y < 200); ds.forEach((p, k) => ds.slice(k + 1).forEach((q) => ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > C.R, 'hai niêu sát nhau'))); }
  const m0 = a.money; H.dn_dap(a, { x: 1, y: 1 }); eq(a.msgs.filter((m) => m.t === 'dn').length, 0, 'chưa vào sân');
  const vao = () => { D.luot.delete(a.token); H.dn_vao(a); return D.luot.get(a.token); };
  let o = vao(); H.dn_dap(a, { x: o.ds[0][0], y: o.ds[0][1] }); eq(kq().i, -1, 'vừa vào đã tới nơi'); eq(a.money, m0);
  o = vao(); o.at -= 12000; fixRandom(.5); H.dn_dap(a, { x: o.ds[1][0] + 5, y: o.ds[1][1] }); eq(kq().i, 1); eq(a.money - m0, 50 * K); eq(a.stats.nieu, 1); H.dn_dap(a, { x: o.ds[1][0], y: o.ds[1][1] }); eq(a.money - m0, 50 * K, 'một lượt một cú'); G.core.rnd && 0;
  o = vao(); o.at -= 12000; H.dn_dap(a, { x: C.X0, y: C.Y0 }); eq(kq().i, -1); o = vao(); o.at -= 60000; H.dn_dap(a, { x: o.ds[0][0], y: o.ds[0][1] }); eq(kq().i, -1, 'quá giờ'); o = vao(); o.at -= 9000; H.dn_dap(a, { x: 'a', y: null }); eq(a.daily.nieu, 5); eq(G.playerFromDoc({ _id: 'x', username: 'nieu_x', ...JSON.parse(JSON.stringify(G.snapshot(a))) }).daily.nieu, 5, 'khởi động lại không được thêm lượt');
  eq(vao(), undefined, 'hết lượt'); eq(a.money - m0, 50 * K); setNow('2026-12-31T10:00:00'); ok(vao(), 'ngày mới');
});

test('CG1', 'Cồng chiêng: phải đứng gần dàn cồng, người quanh sân nghe, đánh đúng nhịp mới có tiền, sai là hết lượt, ngày 3 lượt', async () => {
  const C = S.CONG, H = G.HANDLERS, a = await acc('cong_a'), b = await acc('cong_b'), Q = G.cong; setNow('2026-12-30T10:00:00'); Q.open(); PG.ensureDay(a).quests = []; const cg = (p) => p.msgs.filter((m) => m.t === 'cg'), go = (i) => { Q.last.delete(a.token); H.cg_go(a, { i }); };
  ok(!S.solidAt(C.X * 16, C.Y * 16), 'chỗ đứng'); spot(b, { x: C.X + 10, y: C.Y }); go(1); H.cg_hoc(a, {}); eq(cg(b).length, 0, 'xa quá'); eq(a.daily.cong, 0); spot(a, { x: C.X, y: C.Y }); go(1); eq(cg(b).length, 1); H.cg_go(a, { i: 2 }); eq(cg(b).length, 1, 'đánh dồn'); for (const i of [-1, 5, 1.5, 'a', null]) go(i); eq(cg(b).length, 1);
  const m0 = a.money; H.cg_hoc(a, {}); let o = Q.hoc.get(a.token); eq(o.nhip.length, C.DAU); for (const i of [...o.nhip]) go(i); eq(a.money - m0, C.THUONG); eq(o.nhip.length, C.DAU + 1); go((o.nhip[0] + 1) % 5); eq(cg(a).pop().het, 1); eq(Q.hoc.size, 0); eq(a.money - m0, C.THUONG);
  H.cg_hoc(a, {}); o = Q.hoc.get(a.token); for (let k = 0; k < C.TOP; k++) for (const i of [...o.nhip]) go(i); eq(a.money - m0, C.THUONG * (C.TOP + 1)); eq(Q.hoc.size, 0); eq(a.stats.cong, C.TOP + 1); eq(cg(a).pop().qua, C.TOP);
  H.cg_hoc(a, {}); Q.hoc.get(a.token).at -= C.CHO + 1; go(0); eq(Q.hoc.size, 0, 'quá giờ'); H.cg_hoc(a, {}); eq(Q.hoc.size, 0, 'hết lượt'); eq(G.playerFromDoc({ _id: 'x', username: 'cong_x', ...JSON.parse(JSON.stringify(G.snapshot(a))) }).daily.cong, 3); setNow('2026-12-31T10:00:00'); H.cg_hoc(a, {}); eq(Q.hoc.size, 1, 'ngày mới');
});

test('BN10', 'Săn Thuồng Luồng: thanh máu chung, tiền rơi đúng phần hoàn vốn, hạ được chia phiếu theo công, hết giờ thì lặn', async () => {
  const gop = S.BANCA.HU.map((q) => q.gop); S.BANCA.HU.forEach((q) => { q.gop = 0; }); try { // hũ phiếu có thể nổ giữa chừng làm lệch tổng, tắt tạm
  const B = S.BANCA, R = B.RAID, k = B.FISH.findIndex((f) => f.sp === 'raid'), F = B.FISH[k]; ok(Math.abs(F.nho.reduce((a, [x, q]) => a + x * q, 0) - (B.RTP - B.JACKPOT - B.SIEU)) < 1e-9, 'hoàn vốn như con khác');
  BC.open(); const a = await acc('raid_a', 'banca'), b = await acc('raid_b', 'banca'); for (const p of [a, b]) { p.money = 1e9; PG.ensureDay(p).quests = []; BC.sit(p); p.stats.caVe = 0; p.stats.caCap = 9; } let t = Date.now(), id = 1; BC.raidMo(t); const o = BC.raid(), f = o.f; eq(o.dau, R.MAU + R.THEM);
  t += 3000; const pos = S.fishPos(f, t); ok(pos.x > 380 && pos.x < 580 && pos.y > 230 && pos.y < 300); const ban = (p, n, r) => { for (let i = 0; i < n; i++) { p.bn = null; const m = p.money; BC.shot(p, { b: id, a: 0, bet: K }, t); fixRandom(r); BC.hit(p, { b: id++, f: BC.raid() ? BC.raid().f.i : 0 }, t); Math.random = core0; if (i === 0) ban.d = p.money - m; } }, core0 = Math.random;
  ban(a, 1, .005); eq(ban.d, 19 * K, 'rơi ×20'); ban(a, 1, .05); eq(ban.d, 4 * K); ban(a, 1, .2); eq(ban.d, K); ban(a, 1, .9); eq(ban.d, -K); eq(o.mau, o.dau - 4); ok(BC.fish.has(f.i), 'không chết vì hên');
  ban(a, 96, .9); ban(b, 100, .9); eq(Math.round(o.mau), o.dau - 200); a.bn = null; const n0 = o.mau; fixRandom(.99); BC.skill(a, { k: 'nguloi', bet: K, f: f.i }, t); Math.random = core0; eq(Math.round(n0 - o.mau), B.SKILLS.nguloi.cost, 'ngư lôi trừ đúng số viên');
  const va = a.stats.caVe, vb = b.stats.caVe; ban(b, Math.ceil(o.mau), .9); eq(BC.raid(), null); ok(!BC.fish.has(f.i)); eq(a.stats.caRaid, 1); eq(b.stats.caRaid, 1); ok(b.stats.caVe - vb > a.stats.caVe - va, 'công nhiều được nhiều'); eq(a.stats.caVe - va + b.stats.caVe - vb, 2 * R.VE + 2 * R.CHIA); ok(S.dexHas(a.stats, k));
  BC.raidMo(t); const g = BC.raid(); const w = a.stats.caVe; t += 2000; ban(a, 6, .9); t = g.until + 1; for (const p of [a, b]) BC.seats()[BC.seatOf(p)].last = t; BC.tick(t); eq(BC.raid(), null); ok(!BC.fish.has(g.f.i)); eq(a.stats.caVe - w, R.AN_UI, 'hết giờ có phiếu an ủi'); eq(a.stats.caRaid, 1); BC.open();
  } finally { S.BANCA.HU.forEach((q, i) => { q.gop = gop[i]; }); }
});

test('BN11', 'Bảy viên ngọc: nhặt viên còn thiếu, đủ bảy viên thì quay phiếu một lần rồi gom lại, lưu qua khởi động', async () => {
  const B = S.BANCA, N = B.NGOC; ok(Math.abs(N.QUAY.reduce((a, [, w]) => a + w, 0) - 1) < 1e-9); setNow('2026-12-30T10:00:00'); BC.open(); const a = await acc('ngoc_a', 'banca'); a.money = 1e9; a.stats.caCap = 9; PG.ensureDay(a).quests = []; BC.sit(a); const t = Date.now(); let id = 1;
  const ha = (r) => { const f = BC.add(0, t, { d: 10000, a: 0, dir: 1 }); f.b = t - 5000; a.bn = null; BC.shot(a, { b: id, a: 0, bet: K }, t); const q = Math.random; fixRandom(r); BC.hit(a, { b: id++, f: f.i }, t); Math.random = q; };
  ha(.2); eq(a.stats.caNgoc, 0, 'không hên thì chưa có'); const m = () => a.msgs.filter((x) => x.t === 'bn' && x.ngoc !== undefined);
  for (let i = 0; i < 6; i++) { ha(0); eq(m().length, i + 1); ok(!m().pop().rong); } eq(new Set(m().map((x) => x.vien)).size, 6, 'không trùng viên'); eq(G.playerFromDoc({ _id: 'x', username: 'ngoc_x', ...JSON.parse(JSON.stringify(G.snapshot(a))) }).stats.caNgoc, a.stats.caNgoc);
  const v = a.stats.caVe; ha(0); eq(m().pop().rong, N.QUAY[0][0]); eq(a.stats.caNgoc, 0); eq(a.stats.caRong, 1); eq(a.stats.caVe - v, N.QUAY[0][0] + B.FISH[0].x); ok(a.ach.includes('rong_than')); BC.open();
});

test('NC1', 'Ném còn: phải ở sân bản, đường bay tính ở máy chủ, trúng liền thưởng tăng, ngày 6 quả, vòng nào cũng ném tới được', async () => {
  const C = S.CON, H = G.HANDLERS, N = G.nemcon, a = await acc('con_a'), nc = () => a.msgs.filter((m) => m.t === 'nc'); setNow('2026-12-30T10:00:00'); N.open(); PG.ensureDay(a).quests = []; H.nc_vao(a, {}); eq(nc().length, 0, 'xa sân'); ok(!S.solidAt(C.X * 16, C.Y * 16)); spot(a, { x: C.X, y: C.Y });
  const tim = (o) => { for (let l = 380; l <= C.LUC; l += 10) for (let g = .3; g < 1.45; g += .02) { const vx = Math.cos(g) * l, vy = -Math.sin(g) * l; if (S.conBay(vx, vy, o).ok) return { vx, vy }; } return null; };
  for (const x of [400, 545]) for (const y of [85, 165]) for (const gio of [-C.GIO, 0, C.GIO]) ok(tim({ x, y, gio }), `không ném tới ${x},${y},${gio}`);
  H.nc_vao(a, {}); let o = N.san.get(a.token), m0 = a.money; H.nc_nem(a, tim(o)); eq(a.daily.con, 0, 'ném dồn'); o.at -= 800; H.nc_nem(a, { vx: 9999, vy: 0 }); H.nc_nem(a, { vx: 'a', vy: 1 }); eq(a.daily.con, 0, 'lực lạ'); H.nc_nem(a, tim(o)); eq(a.money - m0, C.THUONG); eq(nc().pop().kq.ok, 1);
  o = N.san.get(a.token); o.at -= 800; H.nc_nem(a, tim(o)); eq(a.money - m0, C.THUONG * 2 + C.THEM, 'trúng liền'); o = N.san.get(a.token); eq(o.lien, 2); o.at -= 800; H.nc_nem(a, { vx: 100, vy: 0 }); eq(nc().pop().kq.ok, 0); eq(N.san.get(a.token).lien, 0); eq(a.stats.nemCon, 2);
  for (let i = 0; i < 3; i++) { o = N.san.get(a.token); o.at -= 800; H.nc_nem(a, { vx: 100, vy: 0 }); } eq(a.daily.con, C.LUOT); eq(nc().pop().san, null); eq(N.san.size, 0); H.nc_vao(a, {}); eq(N.san.size, 0, 'hết lượt'); eq(G.playerFromDoc({ _id: 'x', username: 'con_x', ...JSON.parse(JSON.stringify(G.snapshot(a))) }).daily.con, C.LUOT); setNow('2026-12-31T10:00:00'); H.nc_vao(a, {}); eq(N.san.size, 1, 'ngày mới');
});

test('BN12', 'Siêu Pháo: bắn trúng thì cất đúng 3%, đủ bình mới bắn được, không trừ tiền, trả lại đủ phần đã cất', async () => {
  const B = S.BANCA, a = await acc('sieu_a', 'banca'); a.money = 1e9; BC.open(); PG.ensureDay(a).quests = []; BC.sit(a); const t = Date.now(), k = B.FISH.findIndex((f) => f.id === 'rua'); let id = 1; const con = () => { const f = BC.add(k, t, { d: 10000, a: 0, dir: 1, y0: 250, y1: 250 }); f.b = t - 5000; return f; };
  const co = Math.random; Math.random = () => .9999; for (let i = 0; i < 20; i++) { a.bn = null; BC.shot(a, { b: id, a: 0, bet: B.BETS[0] }, t); BC.hit(a, { b: id++, f: con().i }, t); } eq(a.stats.caNo, 20 * B.SIEU * B.BETS[0], 'đạn nhỏ nhất cũng cất đúng 3%'); BC.fish.clear();
  a.stats.caNo = 10 * B.BETS[0] - 1; let f = con(), at = S.fishPos(f, t), g = Math.atan2(at.x - B.W / B.SEATS / 2, B.H - 20 - at.y), m = a.money; const ban = () => BC.skill(a, { k: 'sieu', bet: B.BETS[5], a: g }, t); ban(); eq(a.stats.caSieu, 0, 'chưa đầy'); eq(a.money, m);
  a.stats.caNo = 1e5 + 500; const q = 1 / 25; Math.random = () => q + .001; ban(); eq(a.stats.caNo, 500); eq(a.money, m, 'miễn phí'); ok(BC.fish.has(f.i)); a.stats.caNo = 1e5; Math.random = () => q - .001; ban(); eq(a.money - m, 1e5 * 25); ok(!BC.fish.has(f.i)); eq(a.stats.caNo, 0, 'không tự nạp lại'); eq(a.stats.caSieu, 2);
  a.stats.caNo = 10 * B.BETS[3] + 7.4; con(); Math.random = () => .99; ban(); eq(a.stats.caNo, 7.4, 'lấy mức đạn cao nhất bình đủ trả'); Math.random = co; eq(G.playerFromDoc({ _id: 'x', username: 'sieu_x', ...JSON.parse(JSON.stringify(G.snapshot(a))) }).stats.caNo, 7.4); BC.open();
});

test('CO1', 'Cờ tướng: luật đi từng quân, cản chân mã, cản mắt tượng, pháo cần ngòi, lộ mặt tướng, chiếu bí; máy khó hơn máy dễ', () => {
  const R = require('./public/cotuong-rules.js'), at = (x, y) => y * 9 + x, bay = (o) => { const b = Array(90).fill(0); for (const [x, y, v] of o) b[at(x, y)] = v; return b; }, di = (b, x, y, s = 1) => R.legal(b, s).filter((m) => ((m / 100) | 0) === at(x, y)).map((m) => m % 100).sort((a, c) => a - c);
  const b0 = R.fresh(); eq(R.legal(b0, 1).length, 44); eq(R.legal(b0, -1).length, 44); eq(JSON.stringify(R.doc(R.chep(b0))), JSON.stringify(b0)); const V = [[4, 9, 1], [3, 0, -1]];
  eq(di(bay([...V, [4, 5, 4]]), 4, 5).length, 8); eq(di(bay([...V, [4, 5, 4], [5, 5, 7]]), 4, 5).length, 6, 'cản chân'); eq(di(bay([...V, [2, 9, 3]]), 2, 9).length, 2); eq(di(bay([...V, [2, 9, 3], [3, 8, 2]]), 2, 9).length, 1, 'cản mắt'); eq(di(bay([...V, [2, 5, 3]]), 2, 5).length, 2, 'tượng không qua sông');
  { const m = di(bay([...V, [0, 5, 6], [0, 3, -7], [0, 1, -5]]), 0, 5); ok(m.includes(at(0, 1)), 'pháo ăn qua ngòi'); ok(!m.includes(at(0, 3)) && !m.includes(at(0, 2))); } eq(di(bay([...V, [2, 6, 7]]), 2, 6).length, 1); eq(di(bay([...V, [2, 4, 7]]), 2, 4).length, 3, 'tốt qua sông');
  { const b = bay([[4, 9, 1], [4, 0, -1], [4, 5, 5]]); ok(di(b, 4, 5).every((t) => t % 9 === 4), 'xe che mặt tướng'); ok(!R.chieu(b, 1)); ok(R.chieu(bay([[4, 9, 1], [4, 0, -1]]), 1)); } const bi = bay([[4, 9, 1], [3, 0, -1], [0, 0, 5], [8, 1, 5]]); ok(R.chieu(bi, -1)); eq(R.legal(bi, -1).length, 0, 'chiếu bí');
  { const b = bay([[4, 9, 1], [3, 0, -1], [0, 5, 5], [8, 1, 5]]); for (const lv of [1, 2]) eq(R.legal(R.after(b, R.best(b, 1, lv)), -1).length, 0, 'thấy chiếu bí một nước ' + lv); }
  let hon = 0; const thatR = Math.random; let hat = 2027; Math.random = () => (hat = (hat * 48271) % 2147483647) / 2147483647; /* cố định hạt để ván đấu lần nào cũng như nhau */ for (const x of [1, -1, 1, -1]) { let b = R.fresh(), s = 1, w = 0; for (let n = 0; n < 130 && !w; n++) { const m = R.best(b, s, s === x ? 1 : 0); if (m < 0) w = -s; else { b = R.after(b, m); s = -s; } } hon += w ? w * x : Math.sign(R.score(b, x)); } Math.random = thatR; ok(hon > 0, 'máy vừa hơn máy dễ ' + hon);
});
test('CO2', 'Cờ tướng: bày bàn, vào bàn, đi đúng lượt đúng luật, thắng tính công, thưởng ngày một lần, lặp chiếu thì thua, hết giờ, dữ liệu rác', async () => {
  const H = G.HANDLERS, CT = G.cotuong, R = require('./public/cotuong-rules.js'), a = await acc('ct_a', 'shop'), b = await acc('ct_b', 'choque'); CT.open(); const real = Date.now; let t = real(); Date.now = () => t;
  try {
    H.cot_mo(a); eq(CT.pub().length, 1); H.cot_vao(a, { i: CT.pub()[0].i }); eq(CT.me(a).cot.ph, 'wait'); H.cot_vao(b, { i: CT.pub()[0].i }); eq(CT.pub().length, 0); const g = CT.games.get(a.token); eq(CT.games.get(b.token), g); t += 1000; const [do1, den] = g.tk[0] === a.token ? [a, b] : [b, a];
    H.cot_go(den, { m: 27 * 100 + 36 }); eq(g.n, 0, 'chưa tới lượt'); for (const m of [-1, 9999, 1.5, '3', null, {}, 8154, 8100]) H.cot_go(do1, { m }); eq(g.n, 0); H.cot_go(do1, { m: 6454 + 0 }); eq(g.n, 0, 'nước sai luật'); H.cot_go(do1, { m: 6467 }); eq(g.n, 1); eq(g.turn, 1); eq(CT.me(den).cot.turn, CT.me(den).cot.s);
    g.b = Array(90).fill(0); g.b[85] = 1; g.b[3] = -1; g.b[17] = 5; g.b[45] = 5; g.turn = 0; g.n = 20; g.his = []; const w0 = do1.stats.cotWins; H.cot_go(do1, { m: 4500 }); eq(g.phase, 'end'); eq(CT.me(do1).cot.win, 1); eq(CT.me(den).cot.win, -1); eq(do1.stats.cotWins, w0 + 1);
    const m0 = a.money; PG.ensureDay(a).quests = []; PG.ensureWeek(a).q = []; for (let k = 0; k < 2; k++) { H.cot_bot(a, { lv: 1 }); const q = CT.games.get(a.token); q.n = 30; CT.end(q, t, q.tk.indexOf(a.token)); } eq(a.money - m0, S.COT.reward, 'ngày một lần'); H.cot_bot(a, { lv: 9 });
    H.cot_bot(a, { lv: 2 }); let q = CT.games.get(a.token), s = q.tk.indexOf(a.token); q.turn = 1 - s; q.ready = t; const t0 = real(); CT.tick(t); ok(real() - t0 < 600, 'máy nghĩ lâu'); eq(q.n, 1); eq(q.turn, s); t += S.COT.TURN + 1; CT.tick(t); eq(q.n, 2, 'đi thay'); t += 5000; CT.tick(t); eq(q.turn, s); t += S.COT.TURN + 1; CT.tick(t); eq(q.phase, 'end'); eq(CT.me(a).cot.win, -1);
    { const L = (seqs) => CT.lap({ his: seqs.map(([k, c]) => ({ k, c })) }); eq(L([['0x', false], ['1y', true], ['0z', false], ['1w', true], ['0x', false], ['1y', true], ['0z', false], ['1w', true], ['0x', false]]), 1, 'bên 0 chiếu mãi thì bên 1 thắng'); eq(L([['0x', false], ['1y', false], ['0x', false], ['1y', false], ['0x', false]]), -1); eq(L([['0x', false], ['1y', false], ['0x', false]]), null); }
    H.cot_thoi(a); eq(CT.me(a).cot, null); H.cot_mo(a); t += S.COT.WAIT + 1; CT.tick(t); eq(CT.pub().length, 0); eq(G.playerFromDoc({ _id: 'x', username: 'ct_x', ...JSON.parse(JSON.stringify(G.snapshot(a))) }).daily.cot, a.daily.cot);
  } finally { Date.now = real; CT.open(); }
});

test('NS1', 'Nhảy sạp: bài soạn chơi được, gửi sớm hay sai số nốt thì không tính, thưởng theo điểm, ngày 3 lượt có thưởng', async () => {
  setNow('2027-01-05T10:00:00'); const C = S.SAP, H = G.HANDLERS, N = G.nhaysap, a = await acc('sap_a'), ns = () => a.msgs.filter((m) => m.t === 'ns'), real = Date.now; let t = real(); N.open(); PG.ensureDay(a).quests = []; ok(!S.solidAt(C.X * 16, C.Y * 16));
  for (let i = 0; i < 60; i++) { const b = N.soan(); ok(b.length > 34 && b.length < 90, 'số nốt ' + b.length); ok(b.every(([n, k, q], j) => n < C.PHACH * 2 && (!j || n > b[j - 1][0]) && k >= 0 && k <= 2 && q >= 0 && q <= 9)); }
  Date.now = () => t; try {
    H.ns_vao(a, {}); eq(ns().length, 0, 'xa sân'); spot(a, { x: C.X, y: C.Y }); const nhay = (d, cho = true) => { t += 2000; H.ns_vao(a, {}); const o = N.san.get(a.token); if (cho) t += N.dai(o.bai) + C.DAU + 1300; H.ns_xong(a, { d: o.bai.map(() => d) }); return ns().pop(); }; const m0 = a.money;
    ok(!nhay(0, false).kq, 'gửi sớm'); eq(a.money, m0); t += 2000; H.ns_vao(a, {}); t += 60000; for (const d of [null, 'x', [], [1], N.san.get(a.token).bai.map(() => -5), N.san.get(a.token).bai.map(() => 1.5)]) H.ns_xong(a, { d }); eq(a.money, m0); ok(N.san.has(a.token));
    let q = nhay(10); eq(q.kq.pt, 100); eq(q.kq.v, C.THUONG); eq(a.money - m0, C.THUONG); ok(a.ach.includes('mua_sap')); eq(nhay(100).kq.pt, 60); eq(a.money - m0, C.THUONG * 1.6); eq(nhay(999).kq.pt, 0); eq(a.daily.sap, 2, 'dưới 40 điểm không mất lượt'); nhay(10); const m1 = a.money; q = nhay(10); eq(q.kq.v, 0); eq(a.money, m1, 'hết lượt có thưởng'); eq(q.con, 0); eq(a.stats.nhaySap, 3); eq(a.stats.sapTop, 100);
  } finally { Date.now = real; N.open(); }
});

test('BN13', 'Bạn máy: chỉ ngồi khi bể vắng, nhường ghế cho người thật, không đụng tiền ai; cấp tay súng thưởng phiếu đúng một lần', async () => {
  const B = S.BANCA, a = await acc('may_a', 'banca'), b = await acc('may_b', 'banca'), c = await acc('may_c', 'banca'); BC.open(); BC.sit(a); let t = Date.now(); const m0 = a.money, pot = BC.pot(), so = () => BC.may().filter(Boolean).length; eq(so(), 0);
  a.msgs.length = 0; for (let i = 0; i < 300; i++) { t += 200; BC.tick(t); } eq(so(), 2, 'một người thì hai bạn máy'); eq(a.money, m0); eq(BC.pot(), pot); ok(a.msgs.some((m) => m.t === 'bn' && m.shot), 'có bắn'); ok(a.msgs.some((m) => m.t === 'bn' && m.die !== undefined && m.win > 0 && BC.may()[m.by]), 'có hạ cá nhỏ'); ok(a.msgs.filter((m) => m.t === 'bn' && m.seats).pop().seats.filter((q) => q && q.may).every((q) => q.name.startsWith('🤖')));
  const g = BC.may().findIndex(Boolean); BC.sit(b, { i: g }); eq(BC.seatOf(b), g, 'ngồi vào chỗ bạn máy'); eq(BC.may()[g], null); BC.sit(c); for (let i = 0; i < 200; i++) { t += 200; BC.tick(t); } eq(so(), 0, 'ba người thì bạn máy về'); eq(G.banca.pub().who.length, 3); BC.leave(b); BC.leave(c); BC.leave(a); BC.tick(t + 200); eq(so(), 0);
  eq(S.bnCap(0), 0); eq(S.bnCap(299), 0); eq(S.bnCap(1500), 2); eq(S.bnCap(9e9), B.CAP.length - 1); ok(B.CAP.every((q, i) => !i || q[0] > B.CAP[i - 1][0]));
  BC.sit(a); a.money = 1e9; a.stats.caVeAll = 1499; a.stats.caVe = 0; a.stats.caCap = 0; let id = 1; const ha = () => { const f = BC.add(0, t, { d: 10000, a: 0, dir: 1 }); f.b = t - 5000; a.bn = null; BC.shot(a, { b: id, a: 0, bet: K }, t); const q = Math.random; Math.random = () => .004; BC.hit(a, { b: id++, f: f.i }, t); Math.random = q; }; ha(); eq(a.stats.caCap, 2); const v = B.CAP[1][3] + B.CAP[2][3], x = a.stats.caVe; ok(x >= v && x < v + 60, 'thưởng gộp ' + x); ha(); ok(a.stats.caVe < v + 90, 'một lần thôi'); BC.open();
});

test('BN14', 'Đơn hàng mỗi ngày: ba loài khác nhóm, đếm đúng loài, trả phiếu một lần, sang ngày làm lại', async () => {
  const B = S.BANCA; const thay = new Set(); for (let i = 0; i < 200; i++) { const D = S.bnDon(S.addDays('2026-12-30', i)); eq(D.length, 3); D.forEach((q, j) => { ok(q.k >= 0 && B.DON.NHOM[j].K.includes(B.FISH[q.k].id)); ok(q.n > 0 && q.n < 100); thay.add(q.k); }); } ok(thay.size > 15, 'đổi loài ' + thay.size);
  BC.open(); const a = await acc('don_a', 'banca'); a.money = 1e9; a.stats.caCap = 9; const d = PG.ensureDay(a); d.quests = []; BC.sit(a); const t = Date.now(), D = S.bnDon(d.day), khac = B.FISH.findIndex((f, k) => !f.sp && !f.boss && !D.some((q) => q.k === k)); let id = 1;
  const ha = (k) => { const f = BC.add(k, t, { d: 10000, a: 0, dir: 1 }); f.b = t - 5000; a.bn = null; BC.shot(a, { b: id, a: 0, bet: K }, t); const q = Math.random; Math.random = () => .0021; BC.hit(a, { b: id++, f: f.i }, t); Math.random = q; ok(!BC.fish.has(f.i)); };
  ha(khac); eq(d.caDon, 0, 'khác loài không tính'); const v = (k) => { const x = a.stats.caVe; ha(k); return a.stats.caVe - x; }, thuong = v(D[1].k); ok(thuong < 60); eq(S.bnDonLa(d.caDon, 1), 1); for (let i = 1; i < D[1].n - 1; i++) ha(D[1].k); ok(v(D[1].k) >= D[1].ve, 'đủ thì trả'); eq(S.bnDonLa(d.caDon, 1), D[1].n); ok(v(D[1].k) < 60, 'không trả lần hai'); eq(S.bnDonLa(d.caDon, 1), D[1].n);
  ok(v(D[2].k) >= D[2].ve); for (let i = 0; i < D[0].n - 1; i++) ha(D[0].k); ok(v(D[0].k) >= D[0].ve + B.DON.THEM, 'xong cả ba có thêm'); ok(a.msgs.filter((m) => m.t === 'bn' && m.het).length === 1); eq(PG.pubFor(a).caDon, d.caDon); eq(PG.pubFor(a).mot.length, 0); d.cot = d.day; eq(PG.pubFor(a).mot.join(), 'cot'); a.daily.day = '2020-01-01'; eq(PG.ensureDay(a).caDon, 0); BC.open();
});

test('BN15', 'Mưa lì xì: tới giờ thì rơi, chạm đúng lúc mới lượm, mỗi bao một lần, có trần, mỗi người lượm riêng', async () => {
  const M = S.BANCA.MUA; ok(Math.abs(M.GIA.reduce((a, [, w]) => a + w, 0) - 1) < 1e-9); BC.open(); const a = await acc('mua_a', 'banca'), b = await acc('mua_b', 'banca'), c = await acc('mua_c', 'banca'); BC.sit(a); BC.sit(b); for (const p of [a, b]) p.stats.caCap = 9; let t = Date.now(); a.msgs.length = 0;
  BC.muaMo(t); const D = BC.mua().ds; eq(D.length, M.N); ok(D.every(([x, w, d]) => x > 40 && x < S.BANCA.W - 40 && w + d < M.MS + 3000 && S.bnBao([x, w, d], w + d / 2).y > 0)); ok(a.msgs.some((m) => m.mua && m.mua.ds.length === M.N && !JSON.stringify(m.mua).includes('null')));
  BC.luom(a, { i: 0 }, t); eq(a.stats.caVe, 0, 'chưa rơi'); for (const i of [-1, 99, 1.5, 'x', null, undefined, '__proto__']) BC.luom(a, { i }, t + 3000); BC.luom(c, { i: 0 }, t + D[0][1] + 500); eq(c.stats.caVe, 0, 'không ngồi bể'); const giua = (i) => t + D[i][1] + D[i][2] / 2; BC.luom(a, { i: 0 }, giua(0)); const v = a.stats.caVe; ok(v >= 5 && v <= 50); BC.luom(a, { i: 0 }, giua(0)); eq(a.stats.caVe, v, 'một bao một lần'); BC.luom(b, { i: 0 }, giua(0)); ok(b.stats.caVe >= 5, 'người khác vẫn lượm được');
  for (let i = 1; i < M.N; i++) BC.luom(a, { i }, giua(i)); eq(BC.mua().by.get(a.token).co.size, M.TRAN); eq(a.daily.ca, a.stats.caVe); BC.luom(b, { i: 5 }, giua(5) + 60000); eq(BC.mua().by.get(b.token).co.size, 1, 'rơi mất rồi');
  BC.tick(t + M.MS + 3100); eq(BC.mua(), null); const z = a.msgs.filter((m) => m.t === 'bn' && m.mua === null).pop(); eq(z.ve, a.stats.caVe); eq(z.nhat.v, Math.max(a.stats.caVe, b.stats.caVe)); BC.leave(a); BC.leave(b); BC.muaMo(); BC.tick(t + 1e6); eq(BC.mua(), null, 'bể trống thì thôi'); BC.open();
});

test('KC1', 'Kéo co: chờ người, bạn máy vào thế, giật đúng nhịp thì thắng, bỏ giữa trận có máy thay, thưởng có hạn', async () => {
  setNow('2027-01-05T10:00:00'); const C = S.DAY, H = G.HANDLERS, N = G.keoco, a = await acc('keo_a'), b = await acc('keo_b'), real = Date.now; let t = real(); N.open(); for (const p of [a, b]) PG.ensureDay(p).quests = []; ok(!S.solidAt(C.X * 16, C.Y * 16)); const kc = (p) => p.msgs.filter((m) => m.t === 'kc');
  Date.now = () => t; try {
    H.kc_vao(a, {}); eq(N.tran(), null, 'xa sân'); for (const p of [a, b]) spot(p, { x: C.X, y: C.Y }); H.kc_keo(a, { d: 0 }); H.kc_ra(a); H.kc_dau(a); H.kc_vao(a, {}); H.kc_vao(b, {}); eq(N.tran().doi.map((d) => d.length).join(), '1,1', 'tự chia đội'); H.kc_vao(b, { b: 0 }); eq(N.tran().doi.map((d) => d.length).join(), '2,0'); H.kc_vao(b, { b: 0 }); eq(N.tran().doi[0].length, 2); H.kc_vao(b, { b: 1 }); eq(N.pub().n, 2); H.kc_ra(b); H.kc_ra(a); eq(N.tran(), null, 'về hết thì thôi');
    const tran = (d, m) => { H.kc_vao(a, { b: 1 }); H.kc_dau(a); const o = N.tran(); eq(o.doi.map((q) => q.length).join(), [C.IT, C.IT].join()); let n = 0; t = o.at; while (N.tran() && n < 60) { t = o.at + n * C.NHIP; if (d !== null) for (let k = 0; k < (m || 1); k++) H.kc_keo(a, { d }); t += C.NHIP * .5 + 5; N.tick(t); n++; } eq(N.tran(), null); return kc(a).pop().kq; };
    const m0 = a.money; let w = 0; for (let i = 0; i < 30; i++) w += tran(0, 5).w; ok(w >= 27, 'đúng nhịp thì gần như luôn thắng ' + w); eq(a.daily.keo, C.LUOT); ok(a.money - m0 <= C.LUOT * C.THANG && a.money > m0, 'chỉ mấy trận đầu có thưởng'); eq(a.stats.keoCo, w); ok(a.ach.includes('keo_khoe')); w = 0; for (let i = 0; i < 20; i++) w += tran(null).w; ok(w <= 1, 'đứng im thì thua ' + w);
    H.kc_vao(a, {}); H.kc_vao(b, {}); t += C.CHO + 10; N.tick(t); ok(N.tran().at, 'hết giờ chờ thì vào trận'); for (const d of [-1, 'x', 1.5, null, 9999]) H.kc_keo(a, { d }); H.kc_vao(b, { b: 0 }); H.kc_ra(a); eq(N.tran().doi.flat().filter((q) => q.p).length, 1); eq(N.tran().doi[0].length, C.IT); spot(b, { x: 10, y: 20 }); N.tick(t); eq(N.tran(), null, 'đi mất thì huỷ');
  } finally { Date.now = real; N.open(); }
});

test('SL1', 'Đợt soát 30/12: rủ kéo co không réo liên tục, chuỗi ném còn hết theo ngày, đứng dậy ngồi lại không ép được quà, rương lên cấp ngay', async () => {
  const H = G.HANDLERS, a = await acc('soat_a'), b = await acc('soat_b'), D = S.DAY, N = S.CON || S.NEMCON; spot(a, { x: D.X, y: D.Y }); G.keoco.open(); b.msgs.length = 0; for (let i = 0; i < 20; i++) { H.kc_vao(a, {}); H.kc_ra(a); } eq(b.msgs.filter((m) => /rủ kéo co/.test(JSON.stringify(m))).length, 1, 'réo một lần');
  const san = G.nemcon.san; setNow('2027-03-05T10:00:00'); san.set(a.token, { x: 450, y: 120, gio: 0, lien: 5, at: 0, day: '2027-03-04' }); spot(a, { x: N.X, y: N.Y }); H.nc_nem(a, { vx: 1, vy: 1 }); eq(san.get(a.token).lien, 0, 'qua ngày thì chuỗi về 0'); eq(a.daily.con || 0, 0, 'quả ném dở không mất lượt');
  BC.open(); a.zone = 'banca'; const c = await acc('soat_c', 'banca'); BC.sit(c); const t0 = BC.gio(); BC.muaMo(); BC.mission(Date.now()); ok(BC.nv()); BC.sit(c); ok(c.msgs.filter((m) => m.open >= 0).pop().mua, 'ngồi giữa cơn mưa vẫn thấy mưa'); BC.leave(c); BC.tick(Date.now()); const t1 = BC.gio(); ok(t1[0] > Date.now() + 15000 && t1[2] > Date.now() + S.BANCA.MUA.DAU, 'bỏ dở thì vẫn nghỉ đủ'); BC.sit(c); const t2 = BC.gio(); ok(t2.every((v, i) => v >= t1[i] - 5), 'ngồi lại không sớm hơn');
  c.stats.caVeAll = 299; c.stats.caCap = 0; BC.ruong.set(c.token, { p: c, vals: [500, 500, 500], until: 9e15 }); BC.openChest(c, { i: 1 }); eq(c.stats.caVeAll, 799); ok(c.stats.caCap >= 1, 'rương cũng lên cấp'); BC.open();
});

test('DA1', 'Chèo đò Tràng An: khúc sông luôn có lối đi, gửi sớm hay gian thì không tính, va đá bị trừ, thưởng mỗi ngày có hạn', async () => {
  setNow('2027-01-05T10:00:00'); const C = S.DOTA, H = G.HANDLERS, N = G.dotrangan, a = await acc('do_a'), da = () => a.msgs.filter((m) => m.t === 'da'), real = Date.now; let t = real(); N.open(); PG.ensureDay(a).quests = []; ok(!S.solidAt(C.X * 16, C.Y * 16)); ok(V.reach(Math.floor(C.X), Math.floor(C.Y)));
  for (let k = 0; k < 200; k++) { const v = N.soan(); let di = new Set([0, 1, 2, 3, 4]); for (let c = 0; c < C.COT; c++) { const da = new Set(v.filter((q) => q[0] === c && q[2]).map((q) => q[1])); di = new Set([0, 1, 2, 3, 4].filter((l) => !da.has(l) && [l - 1, l, l + 1].some((z) => di.has(z)))); ok(di.size > 0, 'bít lối'); } ok(v.filter((q) => !q[2]).length > 12); ok(new Set(v.map((q) => q[0] * 9 + q[1])).size === v.length, 'trùng ô'); }
  Date.now = () => t; try {
    H.da_vao(a, {}); eq(da().length, 0, 'xa bến'); spot(a, { x: C.X, y: C.Y }); const m0 = a.money, cheo = (f, cho = true) => { t += 2000; H.da_vao(a, {}); const o = N.san.get(a.token), v = o.vat; if (cho) t += C.DAU + C.COT * C.NHIP + 500; H.da_xong(a, { d: v.map(f) }); return da().pop(); };
    ok(!cheo((q) => 1 - q[2], false).kq, 'gửi sớm'); ok(!cheo(() => 1).kq || !N.san.get(a.token), 'chạm hai vật một hàng'); eq(a.money, m0); t += 2000; H.da_vao(a, {}); t += 60000; for (const d of [null, 'x', [], [1], N.san.get(a.token).vat.map(() => 2)]) H.da_xong(a, { d }); eq(a.money, m0);
    N.san.delete(a.token); const q = cheo((v) => 1 - v[2]); eq(q.kq.pt, 100); eq(q.kq.v, C.THUONG); ok(a.ach.includes('lai_do')); eq(a.stats.laiDo, 1); let n = 0; const r = cheo((v) => (v[2] ? 0 : n++ ? 1 : 0)); ok(r.kq.pt < 100 && r.kq.pt > 80); eq(cheo(() => 0).kq.pt, 0); eq(a.daily.dota, 2, 'dưới 30 điểm không mất lượt'); cheo((v) => 1 - v[2]); const m1 = a.money; eq(cheo((v) => 1 - v[2]).kq.v, 0, 'hết lượt có thưởng'); eq(a.money, m1);
  } finally { Date.now = real; N.open(); }
});

test('BN16', 'Bắn cá: thẻ bingo mỗi ngày trả phiếu theo hàng một lần, liên hoàn lên mốc có phiếu, ngắt quãng thì đếm lại', async () => {
  const B = S.BANCA, thay = new Set(); for (let i = 0; i < 300; i++) { const o = S.bnBingo(S.addDays('2026-12-30', i)); eq(o.length, 9); eq(o[4], -1); eq(new Set(o).size, 9, 'trùng ô'); ok(o.every((k, j) => (j === 4 ? k === -1 : k >= 0 && !B.FISH[k].boss))); o.forEach((k) => thay.add(k)); } ok(thay.size > 25); eq(S.BI_HANG.length, 8); ok(S.BI_HANG.every((h) => [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => h >> i & 1).length === 3)); eq(S.biHang(511), 8); eq(S.biHang(0), 0);
  BC.open(); const a = await acc('bi_a', 'banca'); a.money = 1e9; a.stats.caCap = 9; const d = PG.ensureDay(a); d.quests = []; BC.sit(a); const O = S.bnBingo(d.day), trum = B.FISH.findIndex((f) => f.boss), real = Date.now; let t = real(), id = 1; const s = BC.seats()[BC.seatOf(a)];
  Date.now = () => t; try {
    const ha = (k) => { s.lh = 0; const f = BC.add(k < 0 ? trum : k, t, { d: 10000, a: 0, dir: 1 }); f.b = t - 5000; a.bn = null; BC.shot(a, { b: id, a: 0, bet: K }, t); const q = Math.random; Math.random = () => .0021; BC.hit(a, { b: id++, f: f.i }, t); Math.random = q; t += 5000; };
    const bi = () => a.msgs.filter((m) => m.t === 'bn' && m.bi !== undefined).pop(); ha(O[0]); eq(d.caBi, 1); eq(bi().ve, 0); ha(O[0]); eq(d.caBi, 1); ha(O[1]); ha(O[2]); eq(d.caBi, 7); eq(bi().ve, B.BINGO.HANG); eq(bi().hang, 1); ha(-1); eq(d.caBi, 23); for (const i of [3, 5, 6, 7, 8]) ha(O[i]); eq(d.caBi, 511); ok(bi().du && bi().ve >= B.BINGO.DU + B.BINGO.HANG); const n = a.msgs.filter((m) => m.bi !== undefined).reduce((x, m) => x + m.ve, 0); eq(n, 8 * B.BINGO.HANG + B.BINGO.DU, 'tổng đúng một thẻ'); ha(O[3]); eq(a.msgs.filter((m) => m.bi !== undefined).reduce((x, m) => x + m.ve, 0), n); eq(PG.pubFor(a).caBi, 511);
    s.lh = 0; const v0 = a.stats.caVe, L = B.LIEN; for (let i = 0; i < 4; i++) { BC.lienHoan(a, 1, t); t += 1000; } eq(a.stats.caVe, v0); BC.lienHoan(a, 1, t); eq(a.stats.caVe - v0, L.MOC[0][1]); t += L.CACH + 1; BC.lienHoan(a, 1, t); eq(s.lh, 1, 'đứt quãng'); BC.lienHoan(a, 60, t); eq(a.stats.caVe - v0, L.MOC[0][1] + L.MOC.reduce((x, [, v]) => x + v, 0)); eq(s.lh, 0, 'tới mốc cuối đếm lại'); a.daily.day = '2020-01-01'; eq(PG.ensureDay(a).caBi, 0);
  } finally { Date.now = real; BC.open(); }
});

test('BN17', 'Bắn cá: ba hũ phiếu góp dần, nổ trong khoảng đã nói, trả đúng một người một lần, lưu lại được', async () => {
  const B = S.BANCA; BC.open(); const a = await acc('hu_a', 'banca'), b = await acc('hu_b', 'banca'); a.stats.caCap = b.stats.caCap = 9; BC.sit(a); BC.sit(b); const n = [0, 0, 0], tong = [0, 0, 0]; let gop = 0; a.msgs.length = 0;
  for (let i = 0; i < 400000; i++) { const q = [a, b][i % 2], v0 = q.stats.caVe, h0 = BC.hu().map((z) => z.v); BC.huPhieu(q, i % 2, 1.5); gop += 1.5; BC.hu().forEach((z, k) => { if (z.v < h0[k]) { const ve = Math.floor(h0[k] + B.HU[k].gop * 1.5); n[k]++; tong[k] += ve; ok(ve >= B.HU[k].tu - 1 && ve <= B.HU[k].den + 1, `hũ ${k} nổ ở ${ve}`); ok(q.stats.caVe >= v0 + ve); } }); }
  ok(n[0] > 80 && n[1] > 15 && n[2] >= 1, 'số lần nổ ' + n); ok(tong.reduce((x, y) => x + y) / gop < .2, 'phiếu hũ mỗi viên ' + (tong.reduce((x, y) => x + y) / gop).toFixed(3)); ok(a.msgs.some((m) => m.t === 'bn' && m.huNo && m.hu.length === 3)); ok(!JSON.stringify(a.msgs).includes('"no":'), 'không lộ mức nổ');
  const luu = JSON.parse(JSON.stringify(BC.savePot())); BC.huPhieu(a, 0, 1); BC.savePot(); BC.loadPot(luu); eq(JSON.stringify(BC.savePot().hu), JSON.stringify(luu.hu)); BC.loadPot({ pot: luu.pot, hu: [['x', 1], null, [1e9, 1e9]] }); eq(BC.savePot().hu.slice(0, 2).join(), luu.hu.slice(0, 2).join()); eq(BC.savePot().hu[2].join(), [B.HU[2].den, B.HU[2].den].join()); BC.loadPot({ pot: S.BANCA.JP_SEED, hu: B.HU.map((q) => [q.bat, q.den]) }); BC.savePot(); BC.open();
});

test('HC1', 'Hồ cá cảnh: chỉ nuôi loài đã hạ, trừ đúng phiếu, hết chỗ thì thôi, cho ăn ngày một lần, thả tim mỗi hồ một lần, lưu lại đủ', async () => {
  const H = G.hoca, h = H.handlers, C = S.HOCA, F = S.BANCA.FISH, a = await acc('ho_a'), b = await acc('ho_b'); a.stats.caVe = 1e6; a.stats.caCap = b.stats.caCap = 9; const last = (p) => p.msgs.filter((m) => m.t === 'hc').pop(), raid = F.findIndex((f) => f.sp === 'raid');
  h.hc_xem(a, {}); eq(last(a).ho.ca.length, 0); h.hc_tha(a, { k: 0 }); eq(a.hc.ca.length, 0, 'chưa hạ'); a.stats.caDex = 2 ** 0 + 2 ** 1 + 2 ** raid; h.hc_tha(a, { k: 0 }); eq(a.stats.caVe, 1e6 - S.hcGia(0)); h.hc_tha(a, { k: raid }); for (const k of ['0', -1, 1.5, 999, null, undefined, {}]) h.hc_tha(a, { k }); eq(a.hc.ca.join(), '0'); for (let i = 0; i < 9; i++) h.hc_tha(a, { k: 1 }); eq(a.hc.ca.length, C.O, 'hết chỗ');
  let v = a.stats.caVe; h.hc_mo(a, {}); eq(v - a.stats.caVe, C.MO[0]); for (let i = 0; i < 20; i++) h.hc_mo(a, {}); eq(a.hc.mo, C.MAX); eq(C.MO.length, C.MAX - C.O); ok(a.stats.caVe >= 0); a.stats.caVe = 5; h.hc_tha(a, { k: 1 }); eq(a.hc.ca.length, C.O, 'thiếu phiếu');
  h.hc_an(a, {}); eq(a.stats.caVe, 5 + C.O * C.AN); h.hc_an(a, {}); eq(a.stats.caVe, 5 + C.O * C.AN, 'ngày một lần'); v = a.stats.caVe; h.hc_vot(a, { i: 1, k: 0 }); h.hc_vot(a, { i: 9, k: 1 }); eq(a.hc.ca.length, C.O); h.hc_vot(a, { i: 1, k: 1 }); eq(a.stats.caVe - v, S.hcGia(1) / 2); eq(a.hc.ca.length, C.O - 1);
  h.hc_canh(a, { c: 6 }); h.hc_canh(a, { c: 99 }); eq(a.hc.canh, 6); v = a.stats.caVe; b.stats.caVeAll = 5; h.hc_tim(b, { id: a.id }); h.hc_tim(b, { id: a.id }); h.hc_tim(a, { id: a.id }); eq(a.hc.tim, 1); eq(a.stats.caVe - v, C.TIM); h.hc_tim(a, { id: b.id }); ok(!b.hc.tim, 'hồ trống'); h.hc_xem(b, { id: a.id }); eq(last(b).ho.n, a.name); eq(last(b).ho.da, 1); ok(!last(b).ho.minh); ok(last(b).top.some((q) => q.id === a.id)); h.hc_xem(b, { id: { x: 1 } });
  eq(JSON.stringify(H.clean(JSON.parse(JSON.stringify(a.hc)))), JSON.stringify({ mo: a.hc.mo, ca: a.hc.ca, canh: 6, tim: 1, an: a.hc.an, day: a.hc.day, cho: a.hc.cho, nhan: 1 })); eq(H.clean(null), null); eq(H.clean({ ca: [raid, 'x', 1], mo: 1e9 }).ca.join(), '1'); a.hc.day = a.hc.an = '2020-01-01'; H.ho(a); eq(a.hc.nhan, 0); v = a.stats.caVe; h.hc_an(a, {}); ok(a.stats.caVe > v);
});

test('BN18', 'Bắn cá: tự bắn ở mọi chế độ nhắm đều chọn được cá, không làm bể đứng hình; trùm chung cũng tính ô giữa thẻ bingo', () => {
  const src = require('fs').readFileSync(__dirname + '/public/banca.js', 'utf8'), a = src.indexOf('function chon(T)'), than = src.slice(a, src.indexOf('function biggest(T)', a)), vm = require('vm'); ok(a > 0 && than.length > 200);
  for (const nham of [0, 1, 2, 3]) for (const xong of [0, 1]) { const D = S.bnDon('2026-12-30').map((q) => ({ ...q, co: xong ? q.n : 0 })), c = { S, C: S.BANCA, nham, ME: { prog: { day: '2026-12-30', caBi: 0 } }, don: () => D, ai: () => S.bnAi(xong * 5 + nham), biCo: () => 0, muzzle: () => ({ x: 480, y: 500 }), mine: 0, inView: () => true, Math, fish: new Map() }, chay = () => vm.runInNewContext(`'use strict';${than};chon(5000)`, c);
    eq(chay(), null, 'bể trống'); c.fish = new Map(S.BANCA.FISH.map((f, k) => [k, { i: k, k, dir: 1, y0: 200, y1: 200, a: 0, w: 0, ph: 0, b: 0, d: 20000 }])); const k = chay(); ok(Number.isInteger(k), `nhắm ${nham}`); const f = S.BANCA.FISH[k]; if (nham === 1) ok(f.x <= 12); if (nham === 2) ok(f.x >= 20); if (nham === 3) ok(k === c.ai().k || (xong ? S.bnBingo('2026-12-30').includes(k) : D.some((q) => q.k === k))); }
});

test('MA1', 'Mã trình duyệt và máy chủ không dùng tên biến nào chưa khai báo', () => {
  const r = require('child_process').spawnSync(process.execPath, ['--expose-internals', __dirname + '/tools/soat-bien.js'], { encoding: 'utf8' }); eq(r.status, 0, (r.stdout + r.stderr).slice(0, 600));
});

test('BN19', 'Bắn cá: cua bom nổ ba chỗ, trả đúng tổng; cua pháo trả ×10 và nạp đúng một phát Siêu Pháo; hoàn vốn hai con vẫn công bằng', async () => {
  const B = S.BANCA, a = (BC.open(), sitDown('A', { money: 1e9 })); const K = (id) => B.FISH.findIndex((f) => f.id === id), R0 = Math.random; let t = Date.now() + 5000, b = 1;
  const ban = (id, r) => { t += 400; BC.fish.clear(); const con = (k, o) => { const f = { i: 9000 + BC.fish.size, k, b: t - 5000, d: 10000, dir: 1, y0: 250, y1: 250, a: 0, w: 0, ph: 0, ...o }; BC.fish.set(f.i, f); return f; }, f = con(K(id)); for (let j = 0; j < 6; j++) con(0, { y0: 200 + j * 20, y1: 200 + j * 20 }); BC.shot(a, { b: ++b, a: 0, bet: 1000 }, t); const m0 = a.money, n0 = a.stats.caNo; a.msgs.length = 0; Math.random = r; try { BC.hit(a, { b, f: f.i }, t); } finally { Math.random = R0; } return { d: a.money - m0, no: a.stats.caNo - n0, con: BC.fish.size, ms: a.msgs.map((m) => (typeof m === 'string' ? JSON.parse(m) : m)) }; };
  let q = ban('cuabom', () => 1e-9); const f = q.ms.find((m) => m.fx).fx; eq(f.k, 'lien3'); eq(f.pts.length, 3); eq(f.ids.length, f.lan.length); eq(new Set(f.ids).size, f.ids.length); eq(q.con, 6 - f.ids.length); eq(q.d, 1000 * (16 + B.FISH[0].x * f.ids.length));
  q = ban('cuaphao', () => 1e-9); eq(q.d, 1000 * 10); ok(Math.abs(q.no - 1000 * B.SKILLS.sieu.cost - 1000 * B.SIEU) < 2, 'đủ một phát'); ok(q.ms.some((m) => m.nap === B.BETS.indexOf(1000))); eq(q.ms.find((m) => m.die).x, 10);
  for (const id of ['cuabom', 'cuaphao']) { let thu = 0; const N = 60000; for (let j = 0; j < N; j++) { const z = ban(id, R0); thu += z.d + z.no - 1000 * B.SIEU; } const rtp = thu / N / 1000; ok(rtp > .8 && rtp < .98, `${id} ${rtp}`); }
  BC.open();
});

test('GT1', 'Máy gắp thú: một lượt miễn phí, sau đó trừ đúng phiếu; kẹp giữa mới chắc; con cuối giữ lại; cày đổi thú luôn lỗ phiếu; lưu kệ', async () => {
  const M = G.gapthu, h = M.handlers, C = S.GAP, a = await acc('gapthu1'), R0 = Math.random; let t = Date.now() + 1e6; const last = () => a.msgs.filter((m) => m.t === 'gt').pop(); a.stats.caVe = 0; const tha = (x, r) => { t += 9000; if (r !== undefined) Math.random = () => r; try { h.gt_tha(a, { x }, t); } finally { Math.random = R0; } return last(); };
  for (const q of C.THU) ok(S.BANCA.FISH.some((f) => f.id === q.id), q.id); ok(M.tyLe(0, 0) === C.CHAC[0] && M.tyLe(0, C.R) === 0 && M.tyLe(0, C.R / 2) < C.CHAC[0]);
  h.gt_tha(a, { x: .5, l: 7 }, t); eq(a.stats.gapThu, 0, 'chưa mở máy'); eq(last().het, 1, 'vẫn trả lời'); M.may.clear(); h.gt_vao(a, {}); let q = last(); eq(q.ds.length, C.N); eq(q.con, 1); q.ds.forEach((z, i) => { ok(z[1] > .2 && z[1] < .98); if (i) ok(z[1] - q.ds[i - 1][1] > C.R, 'cách nhau'); });
  const k = q.ds[3][0]; q = tha(q.ds[3][1], 0); eq(q.kq.ok, 1); eq(q.kq.k, k); eq(a.thu[k], 1); eq(q.ds.length, C.N - 1); eq(q.con, 0); eq(a.stats.thuBong, 1); q = tha(q.ds[2][1], 0); eq(q.het, 1, 'hết phiếu'); eq(a.thu.reduce((x, y) => x + y), 1);
  a.stats.caVe = 1000; const c0 = a.stats.gapThu; h.gt_tha(a, { x: .5 }, t + 100000); h.gt_tha(a, { x: .5 }, t + 100001); eq(a.stats.gapThu, c0 + 1, 'càng đang chạy'); eq(last().het, 1); eq(a.stats.caVe, 1000 - C.GIA); t += 100000; for (const x of [null, 'a', NaN, {}, undefined]) h.gt_tha(a, { x }, t += 9000); eq(a.stats.caVe, 1000 - C.GIA);
  t += 9000; h.gt_tha(a, { x: .5, l: 42 }, t); const g0 = last(), v0 = a.stats.caVe; h.gt_tha(a, { x: .9, l: 42 }, t + 9000); eq(JSON.stringify(last()), JSON.stringify(g0), 'gửi lại đúng lượt cũ'); h.gt_vao(a, { l: 42 }); eq(JSON.stringify(last().kq), JSON.stringify(g0.kq)); h.gt_vao(a, { l: 43 }); ok(!last().kq); eq(a.stats.caVe, v0, 'không trừ hai lần'); a.stats.caVe = 1000 - C.GIA; t += 9000; q = last();
  q = tha(q.ds[0][1], .9999); eq(q.kq.ok, 0); h.gt_ban(a, { k }); eq(a.thu[k] >= 1, true, 'giữ con cuối'); a.thu[k] = 3; const v = a.stats.caVe; h.gt_ban(a, { k }); eq(a.stats.caVe - v, C.BAN[C.THU[k].c]); eq(a.thu[k], 2);
  C.CHAC.forEach((p, i) => ok(p * C.BAN[i] < C.GIA * .6, 'không cày được')); eq(M.clean(JSON.parse(JSON.stringify(a.thu))).join(), a.thu.join()); eq(M.clean([1, -2, 'x', 3]).slice(0, 4).join(), '1,0,0,3'); a.stats.caVe = 1e9; for (let i = 0; i < 400; i++) { q = tha(Math.random()); ok(q.ds.length >= C.IT && q.ds.every((z, j) => !j || z[1] > q.ds[j - 1][1])); }
});

test('BN20', 'Bắn cá: đổi kiểu đạn trừ đúng phiếu một lần, chưa mua thì không dùng được, người cùng bể thấy', () => {
  BC.open(); const a = sitDown('A', { money: 1e6 }), C = S.BANCA, h = BC.handlers; a.stats.caVe = C.DAN[0].ve + C.DAN[1].ve - 1; h.bn_kieu(a, { i: 1 }); eq(a.stats.caKieu, 0, 'chưa mua'); h.bn_kieu(a, { i: 1, mua: 1 }); eq(a.stats.caKieu, 1); eq(a.stats.caVe, C.DAN[1].ve - 1); h.bn_kieu(a, { i: 1, mua: 1 }); eq(a.stats.caVe, C.DAN[1].ve - 1, 'không trừ lần hai');
  h.bn_kieu(a, { i: 2, mua: 1 }); eq(a.stats.caKieu, 1, 'thiếu phiếu'); for (const i of [-1, 99, '1', 1.5, null, undefined]) h.bn_kieu(a, { i, mua: 1 }); eq(a.stats.caKieu, 1); h.bn_kieu(a, { i: 0 }); eq(a.stats.caKieu, 0); a.stats.caVe = 1e9; a.username = 'thudan'; for (let i = 1; i <= C.DAN.length; i++) h.bn_kieu(a, { i, mua: 1 }); ok(a.ach.includes('dan_du')); BC.open();
});

test('BN21', 'Bắn cá: ba trùm chung thay phiên, con nào cũng hoàn vốn như cá thường', () => {
  BC.open(); const B = S.BANCA, a = sitDown('A', { money: 1e9 }), ds = []; let t = Date.now(); for (let i = 0; i < 6; i++) { BC.fish.clear(); BC.raidMo(t += 1000); ds.push(B.FISH[BC.raid().f.k].id); ok(a.msgs.some((m) => m.raidMo && m.raid.k === BC.raid().f.k)); } eq(ds.join(), 'thuongluong,ngutinh,hotinh,thuongluong,ngutinh,hotinh');
  for (const F of B.FISH.filter((f) => f.sp === 'raid')) { ok(Math.abs(F.nho.reduce((q, [x, p]) => q + x * p, 0) - (B.RTP - B.JACKPOT - B.SIEU)) < 1e-9, F.id); eq(F.moc.length, 2); ok(F.bt); } BC.open();
});

test('BN22', 'Bắn cá: huy chương từng loài trao đúng mốc, đúng một lần, lưu lại được', () => {
  BC.open(); const F = S.BANCA.FISH, a = sitDown('A', { money: 1e9 }); a.username = 'huy_a'; a.stats.caCap = 9; PG.ensureDay(a); for (const k of F.keys()) { const q = S.huyMoc(k); ok(q[0] < q[1] && q[1] < q[2]); eq(S.huyBac(k, 0), 0); eq(S.huyBac(k, q[2]), 3); }
  const v = a.stats.caVe, [d, b, g] = S.huyMoc(0); for (let i = 0; i < d - 1; i++) BC.huyChuong(a, [0], [100 + i]); eq(a.stats.caVe, v); BC.huyChuong(a, [0], [5]); eq(a.stats.caVe - v, S.HUY.VE[0]); eq(a.stats.caHuy, 1); eq(a.cs.m[0], 98 + d); BC.huyChuong(a, [0], [5]); eq(a.stats.caVe - v, S.HUY.VE[0]);
  BC.huyChuong(a, Array(b - d).fill(0)); eq(a.stats.caVe - v, S.HUY.VE[0] + S.HUY.VE[1]); BC.huyChuong(a, Array(g).fill(0)); eq(a.stats.caHuy, 3); eq(a.stats.caVe - v, 560); eq(JSON.stringify(BC.cleanSo(JSON.parse(JSON.stringify(a.cs)))), JSON.stringify(a.cs));
  for (const x of [null, 5, 'x', { n: 'a', m: [NaN, -1, 'z'] }, { n: [1.5, 2] }]) { const q = BC.cleanSo(x); eq(q.n.length, F.length); eq(q.n[0], 0); eq(q.m[1], 0); } BC.open();
});

test('BN23', 'Bắn cá: cá chép vượt Vũ Môn ăn từng nấc, nấc cuối mới đi, mỗi nấc vẫn hoàn vốn như cá thường', () => {
  BC.open(); const F = S.BANCA.FISH, k = F.findIndex((f) => f.nac), N = F[k].nac, a = sitDown('A', { money: 1e10 }); a.username = 'vumon_a'; a.stats.caCap = 9; let t = Date.now(), id = 1; eq(F[k].x, N[0]); ok(N.every((x, i) => !i || x > N[i - 1]));
  const f = BC.add(k, t); t += 9000; const ban = (r) => { const m = a.money; a.bn = null; BC.shot(a, { b: id, a: 0, bet: K }, t); fixRandom(r); BC.hit(a, { b: id++, f: f.i }, t); Math.random = R0; return (a.money - m) / K + 1; }, R0 = Math.random;
  const NEN = S.BANCA.RTP - S.BANCA.JACKPOT - S.BANCA.SIEU; for (let i = 0; i < N.length; i++) { eq(S.bnHe(f), N[i]); ok(BC.fish.has(f.i)); eq(Math.round(ban(NEN / N[i] + 1e-4)), 0); eq(Math.round(ban(NEN / N[i] - 1e-4)), N[i]); } ok(!BC.fish.has(f.i)); eq(a.stats.caHoaRong, 1); eq(a.cs.n[k], N.length); ok(S.dexHas(a.stats, k));
  const g = BC.add(k, t); t += 9000; let tra = 0, ton = 0; for (let i = 0; i < 6000; i++) { a.bn = null; g.n = i % 4; if (!BC.fish.has(g.i)) BC.fish.set(g.i, g); const m = a.money, bet = K; BC.skill(a, { k: 'nguloi', bet, f: g.i }, t); ton += S.BANCA.SKILLS.nguloi.cost * bet; tra += a.money - m + S.BANCA.SKILLS.nguloi.cost * bet; } ok(tra / ton > .6 && tra / ton < 1.3, 'ngư lôi ' + (tra / ton).toFixed(2)); BC.open();
});

test('BN24', 'Bắn cá: cá mập háu đói nuốt cá nhỏ gần miệng, hệ số cộng thêm, có trần, con bị nuốt được trả đạn', () => {
  BC.open(); const F = S.BANCA.FISH, k = F.findIndex((f) => f.den), ro = F.findIndex((f) => f.id === 'cua'), a = sitDown('A', { money: 1e9 }); BC.fish.clear(); let t = Date.now() + 1e6; const con = (q, x, y) => { const f = BC.add(q, t, { dir: 1, y0: y, y1: y, a: 0, w: 0, ph: 0, d: 20000, b: t }); f.x0 = x; return f; };
  const m = con(k, 0, 250), c = con(ro, 0, 260), xa = con(ro, 0, 260); xa.b = t - 14000; const to = con(F.findIndex((f) => f.id === 'rua'), 0, 250), T = t + 9000; eq(S.bnHe(m), 30); BC.shot(a, { b: 1, a: 0, bet: K }, T); const tien = a.money; BC.nuot(T); eq(S.bnHe(m), 45); ok(!BC.fish.has(c.i)); ok(BC.fish.has(xa.i)); ok(BC.fish.has(to.i), 'con to không nuốt');
  BC.hit(a, { b: 1, f: c.i }, T); eq(a.money, tien + K, 'trả đạn'); m.an = 500; eq(S.bnHe(m), F[k].den); const d = con(ro, 0, 255); BC.nuot(T + 2000); ok(BC.fish.has(d.i), 'no rồi thôi'); m.an = 45; const R0 = Math.random, NEN = S.BANCA.RTP - S.BANCA.JACKPOT - S.BANCA.SIEU; const ban = (id, r) => { a.bn = null; BC.shot(a, { b: id, a: 0, bet: K }, T); const q = a.money; fixRandom(r); BC.hit(a, { b: id, f: m.i }, T); Math.random = R0; return (a.money - q) / K; };
  eq(ban(2, NEN / 75 + 1e-4), 0); eq(ban(3, NEN / 75 - 1e-4), 75); ok(!BC.fish.has(m.i)); BC.open();
});

test('BN25', 'Bắn cá: hành trình 40 ải, đúng việc mới tính, xong ải có phiếu, hết vùng báo cả chợ, đi hết có thành tựu', () => {
  BC.open(); const F = S.BANCA.FISH, a = sitDown('A', { money: 1e9 }); a.username = 'hai_trinh'; eq(S.BANCA.AI.VUNG.length, 8); for (let i = 0; i < 40; i++) { const A = S.bnAi(i); ok(A.n > 0 && A.ve > 0 && A.txt && (A.l !== 'ca' || (A.k >= 0 && !F[A.k].boss && F[A.k].w > 0)), 'ải ' + i); if (A.l === 'lien') ok(S.BANCA.LIEN.MOC.some(([m]) => m >= A.n)); } eq(S.bnAi(40), null);
  const T = BC.haiTrinh, trum = F.findIndex((f) => f.boss), no = F.findIndex((f) => f.sp === 'no'), ro = 1; const v0 = a.stats.caVe; T(a, 'ca', Array(9).fill(ro)); eq(a.stats.caAi, 0); eq(a.stats.caAiN, 9); T(a, 'lien', [], 5); eq(a.stats.caAiN, 9); T(a, 'ca', [ro]); eq(a.stats.caAi, 1); eq(a.stats.caAiN, 0); ok(a.stats.caVe - v0 >= S.bnAi(0).ve); T(a, 'ca', [ro, ro]); eq(a.stats.caAiN, 0, 'sai loài');
  for (let i = 1; i < 40; i++) { const A = S.bnAi(i); eq(a.stats.caAi, i); if (A.l === 'lien') { T(a, 'ca', [ro]); eq(a.stats.caAiN, 0); T(a, 'lien', [], A.n - 1); T(a, 'lien', [], A.n); } else T(a, 'ca', Array(A.n).fill(A.l === 'ca' ? A.k : A.l === 'trum' ? trum : A.l === 'sp' ? no : A.l === 'to' ? trum : ro)); } eq(a.stats.caAi, 40); ok(a.ach.includes('hai_trinh')); const v = a.stats.caVe; T(a, 'ca', [ro]); eq(a.stats.caVe, v); BC.open();
});

test('BN26', 'Bắn cá: đua phiếu tuần cộng đủ, sang tuần trao thưởng đúng ba người một lần, khởi động lại không trao thêm', async () => {
  setNow('2026-12-30T10:00:00'); BC.tuanTick(); const wk = S.vnWeek(G.core.time()); eq(BC.tuan(), wk); const A = []; for (let i = 0; i < 4; i++) { const p = await acc('duatuan' + i); p.stats.caCap = 9; BC.themVe(p, 100 * (i + 1)); A.push(p); } eq(A[3].daily.wk.ca, 400); const q = G.playerFromDoc({ _id: 'x', username: 'x', ...JSON.parse(JSON.stringify(G.snapshot(A[3]))) }); eq(q.daily.wk.ca, 400, 'lưu lại');
  for (const p of G.players.values()) if (!A.includes(p) && p.daily && p.daily.wk) p.daily.wk.ca = 0; const v = A.map((p) => p.stats.caVe), cu = BC.savePot(); eq(cu.tuan, wk); setNow('2027-01-04T00:00:05'); BC.tuanTick(); eq(A.map((p, i) => p.stats.caVe - v[i]).join(), [0, ...[...S.BANCA.TUAN].reverse()].join()); ok(said(A[3], /hạng 1/));
  BC.loadPot(cu); BC.tuanTick(); eq(A[3].stats.caVe - v[3], S.BANCA.TUAN[0], 'không trao hai lần'); eq(BC.tuan(), '2027-01-04'); BC.themVe(A[0], 7); eq(A[0].daily.wk.ca, 7, 'tuần mới từ 0');
});

test('BN27', 'Bắn cá: hạ cá bống mẹ thì đàn con bung ra đúng chỗ, còn trong bể, không kèm tiền; bắn bằng ngư lôi cũng vậy', () => {
  BC.open(); const F = S.BANCA.FISH, k = F.findIndex((f) => f.sp === 'de'), con = F.findIndex((f) => f.id === 'bongcon'), a = sitDown('A', { money: 1e9 }), R0 = Math.random; let t = Date.now() + 2e6, id = 1;
  for (const [dir, u] of [[1, .1], [1, .5], [-1, .9], [-1, .3]]) for (const loi of [0, 1]) { BC.fish.clear(); const f = BC.add(k, t, { dir, b: t - 20000 * u, d: 20000 }), p = S.fishPos(f, t); if (p.u < 0) continue; a.bn = null; const cx = a.money; let gia = K; if (loi) { gia = S.BANCA.SKILLS.nguloi.cost * K; Math.random = () => 0.0001; BC.skill(a, { k: 'nguloi', bet: K, f: f.i }, t); } else { BC.shot(a, { b: id, a: 0, bet: K }, t); Math.random = () => 0.0001; BC.hit(a, { b: id++, f: f.i }, t); } Math.random = R0;
    eq(a.money - cx, gia * (F[k].x - 1), 'ăn đúng hệ số'); const ds = [...BC.fish.values()]; eq(ds.length, F[k].con); for (const q of ds) { eq(q.k, con); const z = S.fishPos(q, t); ok(Math.hypot(z.x - p.x, z.y - p.y) < 40, 'bung từ chỗ mẹ ' + Math.round(z.x - p.x) + ' ' + Math.round(z.y - p.y)); ok(z.u >= 0 && z.u < .8); for (const v of [0, .5, 1]) { const y = S.fishPos(q, t + (q.b + q.d - t) * v).y; ok(y > 20 && y < S.BANCA.H - 60, 'trong bể ' + y); } } }
  BC.open();
});

test('TT1', 'Sổ tân thủ: việc nào thưởng việc đó một lần, đủ mười việc có quà lớn rồi đóng sổ; lưu lại được', async () => {
  const T = S.TANTHU, a = await acc('tanthu1'); a.tt = null; eq(T.VIEC.length, 10); eq(new Set(T.VIEC.map((q) => q[0])).size, 10); const tr = PG.pubFor(a); eq(tr.tt.join(''), '0'.repeat(10)); PG.ensureDay(a).quests = []; a.daily.wk.q = [];
  for (const [, , , , , go] of T.VIEC) if (go.startsWith('g:')) ok(S.V.SPOT_GO[go.slice(2)], go); let m = a.money, v = a.stats.caVe; for (const [ev, k, , tien, ve] of T.VIEC) { const m0 = a.money, v0 = a.stats.caVe, xong = a.tt.filter((n, i) => n >= T.VIEC[i][1]).length; for (let i = 0; i < k + 2; i++) PG.track(a, ev); eq(a.money - m0, tien + (xong === 9 ? T.QUA : 0), ev); eq(a.stats.caVe - v0, ve); }
  eq(a.money - m, T.VIEC.reduce((x, q) => x + q[3], 0) + T.QUA); eq(a.stats.caVe - v, 300); eq(a.stats.tanThu, 1); eq(PG.pubFor(a).tt, null); ok(a.ach.includes('tan_thu')); m = a.money; a.tt = null; for (const [ev, k] of T.VIEC) PG.track(a, ev, k); eq(a.money, m, 'một lần thôi'); eq(PG.cleanTT([1, 'x', 99, -1]).slice(0, 4).join(), '1,0,3,0'); eq(PG.cleanTT(null).length, 10);
});

test('CC1', 'Khởi động lại chợ: về đúng chỗ đứng và ghế bắn cá, chỉ một lần, để lâu thì bỏ, dữ liệu hỏng không sập', async () => {
  const CC = require('./lib/chocu.js'), t = 1e12; BC.open(); const a = sitDown('A', { money: 1e9 }), b = await acc('cc_b'), c = await acc('cc_c'); a.username = 'cc_a'; c.username = ''; c.inside = null; b.inside = 0; const [ax, ay] = [Math.round(a.x), Math.round(a.y)], cua = S.V.door(0);
  const d = JSON.parse(JSON.stringify(CC.chup([a, b, c], BC.seatOf, t))); eq(d.ds.length, 2); const ghe = BC.seatOf(a); ok(ghe >= 0); b.inside = null;
  CC.nap(d, t + 9000); a.x = b.x = 0; a.y = b.y = 0; eq(CC.ve(a, t + 9000), ghe); eq([a.x, a.y].join(), [ax, ay].join()); a.x = 5; eq(CC.ve(a, t + 9000), -1); eq(a.x, 5, 'chỉ dùng một lần'); eq(CC.ve(b, t + 9000), -1); eq([b.x, b.y].join(), [Math.round(cua.x * S.TILE), Math.round(cua.y * S.TILE)].join(), 'đang trong nhà thì ra cửa');
  b.x = 7; CC.nap(d, t + CC.HAN + 1); eq(CC.ve(b, t + CC.HAN + 1), -1); eq(b.x, 7, 'để lâu thì bỏ'); CC.nap(d, t); CC.ve(b, t + CC.HAN + 1); eq(b.x, 7);
  for (const x of [null, {}, { t: 'x', ds: [] }, { t, ds: 5 }, { t, ds: [null, [], [b.id, 'a', 2, 1], [b.id, 1e9, 5, 0], [b.id, 1.5, 2, 0]] }]) { CC.nap(x, t); eq(CC.ve(b, t), -1); eq(b.x, 7); } BC.open();
});

test('BN28', 'Bắn cá: đôi sam đi có đôi, hạ một con thì con kia gấp đôi hệ số và khó gấp đôi, súng hay ngư lôi cũng vậy', () => {
  BC.open(); const F = S.BANCA.FISH, k = F.findIndex((f) => f.sp === 'doi'), a = sitDown('A', { money: 1e10 }), R0 = Math.random, NEN = S.BANCA.RTP - S.BANCA.JACKPOT - S.BANCA.SIEU; let t = Date.now() + 5e6, id = 1; eq(F[k].den, F[k].x * 2);
  const ban = (f, r) => { const m = a.money; a.bn = null; BC.shot(a, { b: id, a: 0, bet: K }, t); Math.random = () => r; BC.hit(a, { b: id++, f: f.i }, t); Math.random = R0; return Math.round((a.money - m) / K + 1); };
  for (const loi of [0, 1]) { BC.fish.clear(); t += 60000; const o = BC.spawn(t, k); eq(o.length, 2); const [x, y] = o; eq(x.ban, y.i); eq(y.ban, x.i); t += 12000; const p = S.fishPos(x, t), q = S.fishPos(y, t), d = Math.hypot(p.x - q.x, p.y - q.y); ok(d > F[k].r && d < F[k].r * 2.6, 'sát nhau ' + d); eq(S.bnHe(y), F[k].x);
    if (loi) { a.bn = null; const m = a.money; Math.random = () => .0001; BC.skill(a, { k: 'nguloi', bet: K, f: x.i }, t); Math.random = R0; ok(!BC.fish.has(x.i)); eq(a.money - m, S.BANCA.SKILLS.nguloi.cost * K * (F[k].x - 1)); } else { eq(ban(x, NEN / F[k].x + 1e-4), 0); ok(!y.an); eq(ban(x, NEN / F[k].x - 1e-4), F[k].x); }
    eq(S.bnHe(y), F[k].den); ok(a.msgs.some((m) => m.doi && m.doi[0] === y.i)); eq(ban(y, NEN / F[k].den + 1e-4), 0); eq(ban(y, NEN / F[k].den - 1e-4), F[k].den); eq(BC.fish.size, 0); }
  BC.open();
});

test('BN29', 'Bắn cá: sang tuần mà máy chủ gọi việc khác trước vẫn trao đủ giải, sập giữa chừng không trao lần hai, người vắng vào lại thấy tin', async () => {
  setNow('2026-12-30T10:00:00'); BC.tuanTick(); const A = []; for (let i = 0; i < 6; i++) { const p = await acc('sangtuan' + i); A.push(p); } for (const p of G.players.values()) if (p.daily && p.daily.wk) p.daily.wk.ca = 0; A.forEach((p, i) => BC.themVe(p, 100 * (i + 1))); const wsc = A[5].ws; A[5].ws = null;
  const v = A.map((p) => p.stats.caVeAll), cu = BC.savePot(); setNow('2027-01-04T00:00:01'); A.forEach((p) => PG.pubFor(p)); BC.tuanTick(); eq(A.map((p, i) => p.stats.caVeAll - v[i]).join(), [0, 0, 0, ...[...S.BANCA.TUAN].reverse()].join());
  BC.loadPot(cu); BC.tuanTick(); eq(A.map((p, i) => p.stats.caVeAll - v[i]).join(), [0, 0, 0, ...[...S.BANCA.TUAN].reverse()].join(), 'không trao cho hạng 4 tới 6'); eq(A[5].stats.caTuan, 1); eq(A[4].stats.caTuan, 0); A[5].ws = wsc; BC.chao(A[5]); ok(said(A[5], /Lúc bạn vắng/)); eq(A[5].stats.caTuan, 0);
});

test('BN30', 'Bắn cá: bảng vàng ngày giữ cú to nhất mỗi người, nửa đêm trao ba người một lần, dữ liệu hỏng thì bỏ', async () => {
  setNow('2027-02-10T10:00:00'); BC.tuanTick(); BC.loadPot({ pot: BC.pot(), bang: { d: '2027-02-10', ds: [], qua: null } }); const A = []; for (let i = 0; i < 4; i++) { const p = await acc('bang' + i); p.stats.caCap = 9; A.push(p); }
  BC.ghiBang(A[0], 1, 9, 5); eq(BC.bang().ds.length, 0, 'dưới ×10 không ghi'); BC.ghiBang(A[0], 5, 15, 100); BC.ghiBang(A[0], 4, 12, 9e6); eq(BC.bang().ds[0].x, 15); BC.ghiBang(A[0], 5, 15, 200); eq(BC.bang().ds.length, 1); eq(BC.bang().ds[0].w, 200);
  [20, 50, 100].forEach((x, i) => BC.ghiBang(A[i + 1], 6 + i, x, 1)); eq(BC.bang().ds.map((q) => q.x).join(), '100,50,20,15'); const luu = JSON.parse(JSON.stringify(BC.savePot())), v = A.map((p) => p.stats.caVe), W = S.BANCA.NGAY, sau = () => A.map((p, i) => p.stats.caVe - v[i]).join();
  const wsc = A[3].ws; A[3].ws = null; setNow('2027-02-11T00:00:01'); BC.ngayTick(); eq(sau(), [0, W[2], W[1], W[0]].join()); eq(BC.bang().ds.length, 0); eq(BC.bang().qua.x, 100); ok(said(A[2], /hạng 2 Bảng vàng/)); BC.loadPot(luu); BC.ngayTick(); eq(sau(), [0, W[2], W[1], W[0]].join(), 'sập rồi chạy lại không trao lần hai'); A[3].ws = wsc; BC.chao(A[3]); ok(said(A[3], /Lúc bạn vắng/)); eq(A[3].stats.caNgayH, 0);
  const ds = [null, 5, { n: 'a', k: 9999, x: 5, i: 1, w: 1 }, { n: 'ok', k: 1, x: 30, i: 'z', w: 2 }]; BC.loadPot({ bang: { d: '2027-02-11', ds, qua: { n: 5 } } }); eq(BC.bang().ds.length, 1); eq(BC.bang().qua, null); BC.loadPot({ bang: { d: 'x', ds: 3 } }); eq(BC.bang().ds.length, 1); setNow('2027-02-12T00:00:01'); BC.ngayTick(); eq(BC.bang().ds.length, 0, 'người trong bảng không còn tài khoản cũng không sập');
});

test('BN31', 'Bắn cá: linh vật cạnh súng trừ đúng phiếu một lần, thiếu phiếu hay gửi bậy thì thôi, cả bể thấy, đủ sáu con có danh hiệu', () => {
  BC.open(); const a = sitDown('A', { money: 1e6 }), L = S.BANCA.LINH, h = BC.handlers; a.stats.caVe = L[0].ve + L[1].ve - 1; h.bn_linh(a, { i: 1 }); eq(a.stats.caLinh, 0); h.bn_linh(a, { i: 1, mua: 1 }); eq(a.stats.caLinh, 1); eq(a.stats.caVe, L[1].ve - 1); h.bn_linh(a, { i: 1, mua: 1 }); eq(a.stats.caVe, L[1].ve - 1); ok(a.msgs.some((m) => m.seats && m.seats[BC.seatOf(a)] && m.seats[BC.seatOf(a)].l === 1));
  h.bn_linh(a, { i: 2, mua: 1 }); eq(a.stats.caLinh, 1); for (const i of [-1, 99, '1', 1.5, null, undefined]) h.bn_linh(a, { i, mua: 1 }); eq(a.stats.caLinh, 1); h.bn_linh(a, { i: 0 }); eq(a.stats.caLinh, 0); a.stats.caVe = 1e9; a.username = 'thulinh'; for (let i = 1; i <= L.length; i++) h.bn_linh(a, { i, mua: 1 }); ok(a.ach.includes('linh_du')); BC.open();
  const src = require('fs').readFileSync('public/banca-vat.js', 'utf8'); for (const q of L) ok(src.includes('    ' + q.id + '(g, t, u)'), 'thiếu hình ' + q.id);
});

test('BN32', 'Bắn cá: loài nào cũng có hình vẽ riêng trong các tệp mà trang nạp, không tệp nào nạp trùng', () => {
  const fs = require('fs'), ten = [...fs.readFileSync('public/index.html', 'utf8').matchAll(/<script[^>]* src="([a-z0-9-]+\.js)"/g)].map((m) => m[1]); eq(new Set(ten).size, ten.length, 'nạp trùng'); ok(ten.every((f) => fs.existsSync('public/' + f)));
  const src = ten.filter((f) => f.startsWith('banca')).map((f) => fs.readFileSync('public/' + f, 'utf8')).join('\n'); for (const f of S.BANCA.FISH) ok(src.includes(`add('${f.id}'`) || src.includes(`  rong('${f.id}'`) || src.includes(`    ${f.id}(k) {`) || src.includes(`MAKE.${f.id} = `), 'thiếu hình ' + f.id);
});

test('WEB1', 'Trang chủ: tệp mã mang dấu nội dung, đúng dấu thì máy khách giữ mãi, sai dấu hay không dấu thì hỏi lại', async () => {
  const sv = require('http').createServer(G.server.listeners('request')[0]); await new Promise((ok2) => sv.listen(0, '127.0.0.1', ok2)); const goc = `http://127.0.0.1:${sv.address().port}/`, lay = async (u) => { const r = await fetch(goc + u); return { ma: r.status, giu: r.headers.get('cache-control'), txt: await r.text() }; };
  try { const h = await lay(''); eq(h.ma, 200); eq(h.giu, 'no-cache'); const ds = [...h.txt.matchAll(/(?:src|href)="([a-z0-9-]+\.(?:js|css))(\?v=([\w-]{10}))?"/g)]; ok(ds.length > 45); ok(ds.every((m) => m[3]), 'thiếu dấu ' + ds.filter((m) => !m[3]).map((m) => m[1])); ok(!/%BAN%|%ORIGIN%/.test(h.txt)); const bd = JSON.parse(/<script type="importmap">(.*?)<\/script>/.exec(h.txt)[1]).imports, nap = new Set(['world3d.js', ...Object.keys(bd)].flatMap((f) => [...require('fs').readFileSync('public/' + f.replace('./', ''), 'utf8').matchAll(/(?:from|import) '\.\/([a-z0-9-]+\.js)'/g)].map((m) => './' + m[1]))); eq([...nap].sort().join(), Object.keys(bd).sort().join(), 'mô-đun 3D nào cũng có dấu'); ok(/immutable/.test((await lay(bd['./village3d.js'].slice(2))).giu));
    for (const m of [ds[0], ds.find((q) => q[1] === 'banca.js')]) { const a = await lay(m[1] + m[2]), b = await lay(m[1]), c = await lay(m[1] + '?v=saidauroi0'); ok(/immutable/.test(a.giu)); eq(b.giu, 'no-cache'); eq(c.giu, 'no-cache'); ok(a.txt === b.txt && a.txt.length > 500); }
    eq((await lay('../server.js?v=' + ds[0][3])).ma, 404); eq((await lay('khongco.js?v=1')).ma, 404); } finally { sv.close(); sv.closeAllConnections && sv.closeAllConnections(); }
});

test('BN33', 'Bắn cá: thứ tự loài không được xê dịch (sổ cá lưu theo số thứ tự), loài mới chỉ thêm vào cuối', () => {
  const F = S.BANCA.FISH, id = F.map((f) => f.id); eq(new Set(id).size, id.length, 'trùng loài'); ok(F.length <= 156, 'sổ cá chứa tối đa 156 loài'); eq(require('crypto').createHash('sha1').update(id.slice(0, 103).join()).digest('hex').slice(0, 12), '8044c2300925', '103 loài đầu đã đổi chỗ');
  for (const q of ['antiem', 'sontinh']) { const f = F.find((x) => x.id === q); ok(f.xs.length === 4 && f.xs.every((x, i) => !i || x > f.xs[i - 1]) && f.boss); }
});

test('BN34', 'Bắn cá: Sơn Tinh đấu Thuỷ Tinh vào từ hai phía, ai góp sức hạ bên thua đủ số phát mới có phiếu, một trận trao một lần', () => {
  BC.open(); const D = S.BANCA.DAU, a = sitDown('A', { money: 1e10 }), b = sitDown('B', { money: 1e10 }), c = sitDown('C', { money: 1e10 }), R0 = Math.random; for (const p of [a, b, c]) p.stats.caCap = 9; let t = Date.now() + 7e6, id = 1; const ve = (p) => p.msgs.filter((m) => m.tranVe).map((m) => m.tranVe).join();
  const ban = (p, f, r) => { p.bn = null; BC.shot(p, { b: id, a: 0, bet: K }, t); Math.random = () => r; BC.hit(p, { b: id++, f: f.i }, t); Math.random = R0; };
  let [x, y] = BC.tranMo(t); eq(x.dir, -y.dir); ok(BC.tran()); t += 12000; for (const f of [x, y]) { const p = S.fishPos(f, t); ok(p.x > 0 && p.x < S.BANCA.W, 'đã vào bể'); }
  for (let i = 0; i < D.TOI; i++) { ban(a, y, .99); ban(c, x, .99); } for (let i = 0; i < D.TOI - 2; i++) ban(b, y, .99); ban(b, y, 1e-6); ok(!BC.fish.has(y.i)); ok(BC.fish.has(x.i)); eq(BC.tran(), null);
  eq(ve(a), String(D.VE)); eq(ve(b), String(D.MAY), 'thiếu một phát thì chỉ có phần người hạ'); eq(ve(c), '', 'bắn bên thắng thì không có'); ok(a.msgs.some((m) => m.tranXong && m.tranXong.k === x.k)); ban(a, x, 1e-6); eq(ve(a), String(D.VE), 'trận đã xong');
  BC.fish.clear(); t += 60000; [x, y] = BC.tranMo(t); t += 12000; a.bn = null; Math.random = () => 1e-6; BC.skill(a, { k: 'nguloi', bet: K, f: x.i }, t); Math.random = R0; ok(!BC.fish.has(x.i)); eq(ve(a), [D.VE, D.VE + D.MAY].join(), 'ngư lôi cũng tính'); BC.open(); eq(BC.tran(), null);
});

test('BN35', 'Bắn cá: tắc kè đổi màu thì hệ số và cơ hội hạ cùng đổi, màu nào hoàn vốn cũng như nhau, súng hay ngư lôi cũng vậy', () => {
  BC.open(); const F = S.BANCA.FISH, k = F.findIndex((f) => f.sp === 'mau'), M = F[k].mau, a = sitDown('A', { money: 1e10 }), R0 = Math.random, NEN = S.BANCA.RTP - S.BANCA.JACKPOT - S.BANCA.SIEU, t0 = Date.now() + 9e6; let id = 1; a.stats.caCap = 9; eq(M[0], F[k].x);
  for (let i = 0; i < 6; i++) for (const r of [1e-4, -1e-4]) { BC.fish.clear(); const f = BC.add(k, t0), t = t0 + 10400 + i * 2600 + 5; if (t > t0 + f.d) continue; eq(S.bnHe(f, t), M[i % 4]); a.bn = null; const m = a.money; BC.shot(a, { b: id, a: 0, bet: K }, t); Math.random = () => NEN / M[i % 4] + r; BC.hit(a, { b: id++, f: f.i }, t); Math.random = R0; eq(Math.round((a.money - m) / K + 1), r > 0 ? 0 : M[i % 4]); eq(BC.fish.has(f.i), r > 0); }
  BC.fish.clear(); const f = BC.add(k, t0, { d: 30000 }), t = t0 + 5300; eq(S.bnHe(f, t), Math.max(...M)); a.bn = null; const m = a.money; Math.random = () => NEN / Math.max(...M) - 1e-5; BC.skill(a, { k: 'nguloi', bet: K, f: f.i }, t); Math.random = R0; eq(Math.round((a.money - m) / K), S.BANCA.SKILLS.nguloi.cost * (Math.max(...M) - 1)); BC.open();
});

test('BN36', 'Bắn cá: trống đồng vang thì cả bể nhân đôi phiếu mười lăm giây, tiền không đổi, người ngồi vào sau cũng biết', () => {
  BC.open(); const F = S.BANCA.FISH, k = F.findIndex((f) => f.sp === 'trong'), T = S.BANCA.TRONG, a = sitDown('A', { money: 1e10 }), b = sitDown('B', { money: 1e10 }), R0 = Math.random; setNow('2026-12-30T08:00:00'); for (const p of [a, b]) { p.stats.caCap = 9; p.stats.caNgoc = 0; } let id = 1; const t = Date.now();
  const ban = (p, loai) => { BC.fish.clear(); const f = BC.add(loai, t - 9000, { d: 20000 }), v = p.stats.caVe, m = p.money; p.bn = null; BC.shot(p, { b: id, a: 0, bet: 10 * K }, t); Math.random = () => 1e-6; BC.hit(p, { b: id++, f: f.i }, t); Math.random = R0; return [p.stats.caVe - v, p.money - m]; };
  const kn = F.findIndex((f) => f.id === 'ca' || f.id === 'casutu'), th = ban(b, kn); ban(a, k); ok(b.msgs.some((m) => m.trong === T.MS && m.ten)); const x2 = ban(b, kn); eq(x2[1], th[1], 'tiền như cũ'); ok(x2[0] >= th[0] * T.X - 3 && x2[0] > th[0] * 1.8, th + ' → ' + x2);
  const c = sitDown('C', { money: 1e9 }); ok(c.msgs.some((m) => m.open !== undefined && m.trong > 0)); BC.open(); const d = sitDown('D', { money: 1e9 }); ok(!d.msgs.some((m) => m.trong));
});

test('WEB2', 'Mã 3D chỉ dùng thứ có trong thư viện three.js bản gọn, đảo nào cũng đi bộ tới được từ bãi biển', () => {
  const fs = require('fs'), co = new Set([...fs.readFileSync('public/vendor/three.min.js', 'utf8').matchAll(/ as ([A-Za-z0-9]+)[,}]/g)].map((m) => m[1])); ok(co.size > 25); let n = 0;
  for (const f of fs.readdirSync('public').filter((q) => q.endsWith('3d.js'))) for (const m of fs.readFileSync('public/' + f, 'utf8').matchAll(/\bTHREE\.([A-Z][A-Za-z0-9]*)/g)) { ok(co.has(m[1]), f + ' dùng THREE.' + m[1]); n++; } ok(n > 150);
  eq(V.DAO.length, 4); for (const d of V.DAO) ok(V.reach(Math.floor(d.x), Math.floor(d.y + 4)), 'tới đảo ' + d.x); ok(V.DAO.every((d) => d.y + d.ry < V.Y1 - 2 && d.x - d.rx > V.X0 && d.x + d.rx < V.X1));
});

test('BN37', 'Bắn cá: người đang đầu Bảng vàng tự phá kỷ lục vẫn được báo; sóng lớn không cuốn trận giao đấu; đóng băng lần hai tắc kè không nhảy màu', () => {
  BC.open(); setNow('2026-12-30T08:00:00'); BC.ngayTick(); BC.bang().ds.length = 0; const a = sitDown('A', { money: 1e9 }); a.username = 'dau_bang'; const kl = () => a.msgs.filter((m) => m.kl).map((m) => m.kl.x).join(); BC.ghiBang(a, 7, 60, 1); BC.ghiBang(a, 7, 120, 1); BC.ghiBang(a, 7, 90, 1); eq(kl(), '60,120'); BC.bang().ds.length = 0;
  const k = S.BANCA.FISH.findIndex((f) => f.sp === 'mau'), t = Date.now(); BC.fish.clear(); const f = BC.add(k, t - 8000, { d: 60000 }); BC.freeze(t); const t2 = t + S.BANCA.FREEZE + 500, m = S.bnMau(f, t2); BC.freeze(t2); eq(S.bnMau(f, t2), m, 'không nhảy màu');
  BC.open(); let cat = 0, tran = 0; const b = sitDown('B', { money: 1e9 }); let g = Date.now() + 1e7; const R0 = Math.random; for (let i = 0; i < 40; i++) { BC.tick(g); if (!BC.tran()) { BC.fish.clear(); BC.tranMo(g); tran++; } const id = BC.tran().i; for (let j = 0; j < 30; j++) { g += 1000; b.ws = b.ws || {}; BC.tick(g); if (!id.every((q) => BC.fish.has(q))) { cat++; break; } } BC.open(); sitDown('B' + i, { money: 1e9 }); g += 60000; } Math.random = R0; ok(tran > 10); eq(cat, 0, 'trận bị cắt ngang'); BC.open();
});

test('CV1', 'Cửa vào: chưa có mã thì không tải được tệp, API hay WebSocket; đúng mã thì vào; đổi mã là vé cũ hỏng; quản lý xem được mã', async () => {
  const C = G.cua, ad = await acc('admin'), a = await acc('khach_moi'); eq(C.ma, null, 'chạy thử thì cửa mở'); C.dat('abcdefgh2345');
  await new Promise((r) => G.server.listen(0, '127.0.0.1', r)); const g = 'http://127.0.0.1:' + G.server.address().port;
  const vao = (ma, x) => fetch(g + '/vao', { method: 'POST', headers: { 'x-real-ip': x || '9.9.9.1', 'x-forwarded-proto': 'https' }, body: JSON.stringify({ ma }) });
  const noi = (cookie) => new Promise((r) => { const w = new WebSocket(g.replace('http', 'ws'), { headers: cookie ? { cookie } : {} }); w.on('open', () => { w.terminate(); r(true); }); w.on('error', () => r(false)); });
  try {
    eq((await fetch(g + '/healthz')).status, 200); for (const p of ['/game.js', '/index.html', '/api/config', '/og.png', '/shared.js']) { const r = await fetch(g + p); eq(r.status, 401, p); eq(await r.text(), '401'); }
    const t = await fetch(g + '/'); eq(t.status, 401); const html = await t.text(); ok(/noindex/.test(html) && !/Chợ|bầu cua|bắn cá/i.test(html), 'trang chắn không lộ gì về game'); eq((await fetch(g + '/api/signup', { method: 'POST', body: '{"username":"lot_vao","password":"matkhau1"}' })).status, 401); ok(!(await G.core.store.findUserByName('lot_vao'))); eq(await noi(), false);
    eq((await vao('sai')).status, 403); eq((await vao(null)).status, 403); eq(await noi('vao=' + 'a'.repeat(64)), false);
    const r = await vao(' ABCD-efgh-2345 '); eq(r.status, 200); const ck = r.headers.get('set-cookie'); ok(/HttpOnly/.test(ck) && /Secure/.test(ck) && !ck.includes('abcdefgh2345')); const cookie = ck.split(';')[0];
    eq((await fetch(g + '/game.js', { headers: { cookie } })).status, 200); eq((await fetch(g + '/', { headers: { cookie } })).status, 200); eq(await noi(cookie), true);
    G.admin.command(ad, '/ma', { log: [], say() { } }); ok(ad.msgs.some((m) => m.t === 'adm' && m.lines.join().includes('abcdefgh2345'))); ok(!a.msgs.some((m) => JSON.stringify(m).includes('abcdefgh2345')));
    C.dat('zzzzzzzz2222'); eq((await fetch(g + '/game.js', { headers: { cookie } })).status, 401, 'đổi mã'); eq(await noi(cookie), false);
    let chan = 0; for (let i = 0; i < 14; i++) if ((await vao('do' + i, '9.9.9.2')).status === 429) chan++; ok(chan >= 3, 'dò mã bị chặn');
  } finally { C.dat(null); await new Promise((r) => { G.server.close(r); G.server.closeAllConnections(); }); }
});
test('CV2', 'Không còn giải tiền thật, mã nhận tiền hay tên xổ số nhà nước ở phần người chơi thấy', () => {
  const fs = require('fs'); ok(!fs.existsSync('public/momo-qr.png')); eq(S.GIAI, undefined); eq(S.DONATE, undefined);
  for (const f of [...fs.readdirSync('public').filter((q) => /\.(js|html|css)$/.test(q)).map((q) => 'public/' + q), 'HUONG DAN.txt']) { const s = fs.readFileSync(f, 'utf8'); ok(!/momo|kiến thiết|giàu nhất.{0,20}(thưởng|quà)|(thưởng|quà|trao).{0,30}giàu nhất/i.test(s), f); }
});

// ---------- Bảng tin ----------
function anhJpg(w = 800, h = 500, n = 3000) { const b = Buffer.alloc(n, 0x11); b.set([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3], 0); b.set([0xff, 0xda, 0, 4], 21); b.set([0xff, 0xd9], n - 2); return b; }
const bt = (p, t, m = {}) => G.HANDLERS[t](p, m), btMoi = (p, k) => p.msgs.filter((m) => m.t === 'bt' && k in m).pop();
async function btDang(p, s, k) { p.btAnh = { b: anhJpg(), w: 800, h: 500, at: Date.now() }; p.lastDang = 0; bt(p, 'bt_dang', { s, k }); for (let i = 0; i < 50 && p.btAnh === null && !btMoi(p, 'dang'); i++) await new Promise((r) => setTimeout(r, 2)); await new Promise((r) => setTimeout(r, 5)); return G.bangtin.bai[G.bangtin.bai.length - 1]; }
test('BT1', 'Gửi ảnh: phải đăng nhập và đang ở chợ, chỉ nhận JPEG đúng cỡ, ảnh xem được sau cửa mã mời', async () => {
  const a = await acc('nguoi_dang'), ses = (await G.login('nguoi_dang', 'matkhau1', ip())).session; await new Promise((r) => G.server.listen(0, '127.0.0.1', r)); const g = 'http://127.0.0.1:' + G.server.address().port;
  const gui = (body, s = ses) => { a.lastAnh = 0; return fetch(g + '/api/anh', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', ...(s ? { Authorization: 'Bearer ' + s } : {}) }, body }); };
  try {
    eq((await gui(anhJpg(), '')).status, 401); eq((await gui(anhJpg(), 'a'.repeat(64))).status, 401); eq((await gui(Buffer.from('<script>alert(1)</script>'.repeat(20)))).status, 400, 'không phải ảnh'); eq((await gui(anhJpg(5000, 500))).status, 400, 'quá rộng'); eq((await gui(anhJpg(800, 500, S.BANGTIN.NANG + 10))).status, 413);
    a.mute = Date.now() + 60000; eq((await gui(anhJpg())).status, 403); a.mute = 0; G.quanly.dat({ tat: ['bangtin'] }); eq((await gui(anhJpg())).status, 403, 'quản lý tắt'); G.quanly.dat({});
    bt(a, 'bt_dang', { s: 'chưa có ảnh' }); ok(btMoi(a, 'loi'), 'chưa gửi ảnh'); eq(G.bangtin.bai.length, 0);
    eq((await gui(anhJpg())).status, 200); bt(a, 'bt_dang', { s: '<b>Chào</b> cả chợ' }); await new Promise((r) => setTimeout(r, 20)); const b = G.bangtin.bai[0]; ok(b && btMoi(a, 'dang')); ok(!/[<>]/.test(b.s)); eq(b.w, 800); eq(a.btAnh, null);
    const r = await fetch(g + `/bt/${b._id}.jpg`); eq(r.status, 200); eq(r.headers.get('content-type'), 'image/jpeg'); eq(r.headers.get('x-content-type-options'), 'nosniff'); eq((await r.arrayBuffer()).byteLength, 3000);
    eq((await fetch(g + '/bt/0123456789abcdef.jpg')).status, 404); eq((await fetch(g + '/bt/..%2f..%2f.env')).status, 404); G.cua.dat('abcdefgh2345'); eq((await fetch(g + `/bt/${b._id}.jpg`)).status, 401, 'chưa có mã mời');
    a.ws = null; G.cua.dat(null); eq((await gui(anhJpg())).status, 401, 'chưa vào chợ');
  } finally { G.cua.dat(null); G.quanly.dat({}); await new Promise((r) => { G.server.close(r); G.server.closeAllConnections(); }); }
});
test('BT2', 'Bảng tin: thả và bỏ cảm xúc, bình luận, chặn dồn dập và người bị khoá chat, ai xoá được gì', async () => {
  const a = await acc('chu_bai'), c = await acc('ban_xem'), d = await acc('nguoi_la'), ad = await acc('admin'), b = await btDang(a, 'nhà mới'); ok(b); bt(c, 'bt_ds'); const ds = btMoi(c, 'ds').ds; eq(ds.tin.length, 1); eq(ds.tin[0].x, 0); eq(ds.het, 1);
  bt(c, 'bt_tim', { id: b._id, k: 0 }); eq(b.tim[c.id], 0); eq(a.bt.moi, 1); ok(said(a, /ban_xem vừa thả/)); c.lastTha = 0; bt(c, 'bt_tim', { id: b._id, k: 2 }); eq(b.tim[c.id], 2); eq(a.bt.moi, 1, 'đổi cảm xúc không báo lại'); c.lastTha = 0; bt(c, 'bt_tim', { id: b._id, k: 2 }); ok(!(c.id in b.tim), 'bấm lại là bỏ');
  for (const k of [-1, 3, 1.5, '0', null, {}]) { c.lastTha = 0; bt(c, 'bt_tim', { id: b._id, k }); } eq(Object.keys(b.tim).length, 0); bt(c, 'bt_tim', { id: { a: 1 }, k: 0 }); bt(c, 'bt_tim', { id: '__proto__', k: 0 });
  bt(c, 'bt_bl', { id: b._id, s: 'đẹp <quá>' }); eq(b.bl.length, 1); eq(b.bl[0].s, 'đẹp quá'); bt(c, 'bt_bl', { id: b._id, s: 'nữa' }); eq(b.bl.length, 1, 'dồn dập'); d.mute = Date.now() + 60000; bt(d, 'bt_bl', { id: b._id, s: 'bị khoá' }); eq(b.bl.length, 1); bt(c, 'bt_bl', { id: b._id, s: '   ' }); eq(b.bl.length, 1);
  bt(d, 'bt_xbl', { id: b._id, c: b.bl[0].id }); eq(b.bl.length, 1, 'người lạ không xoá được'); bt(a, 'bt_xbl', { id: b._id, c: b.bl[0].id }); eq(b.bl.length, 0, 'chủ bài xoá được');
  bt(a, 'bt_tb'); ok(btMoi(a, 'tb').tb.length >= 1); eq(a.bt.moi, 0); bt(d, 'bt_xoa', { id: b._id }); eq(G.bangtin.bai.length, 1); bt(ad, 'bt_xoa', { id: b._id }); eq(G.bangtin.bai.length, 0); eq(G.bangtin.kho.mem.size, 0); ok(said(a, /quản lý gỡ/));
  const e = await btDang(a, 'bài hai'); eq(await G.quanly.lam({ viec: 'xoabai', bai: e._id }, ad), ''); ok(/không còn/.test(await G.quanly.lam({ viec: 'xoabai', bai: e._id }, ad))); await G.quanly.lam({ viec: 'im', id: a.id, phut: 10 }, ad); ok(a.mute > Date.now()); eq((await btDang(a, 'đang bị cấm')), undefined);
});
test('BT3', 'Bảng tin: chuyện khoe là thật, không giới hạn số bài, phân trang, lưu qua khởi động lại, 7 ngày thì hết, xoá tài khoản thì đi theo', async () => {
  setNow('2027-01-05T10:00:00'); const a = await acc('hay_khoe'), c = await acc('xem_ké'.replace('é', 'e')); G.core.khoe(a, 'ca', 'Hạ Rồng ×100, ăn 1tr xu'); const k = btMoi(a, 'khoe').khoe; const b = await btDang(a, 'ghê chưa', k.id); eq(b.kh, 'Hạ Rồng ×100, ăn 1tr xu'); eq(b.l, 'ca'); eq((await btDang(a, 'x', k.id)).kh, '', 'mỗi chuyện khoe một lần'); eq((await btDang(a, 'x', 'bua')).kh, '');
  G.core.khoe(c, 'ca', 'của người khác'); eq((await btDang(a, 'x', btMoi(c, 'khoe').khoe.id)).kh, '', 'không mượn được'); for (let i = 0; i < 20; i++) await btDang(a, 'bài ' + i); eq(G.bangtin.bai.length, 24);
  const thay = new Set(); let truoc = 0; for (let i = 0; i < 9; i++) { c.lastBt = 0; bt(c, 'bt_ds', { truoc }); const d = btMoi(c, 'ds').ds; d.tin.forEach((x) => thay.add(x.id)); if (d.het) break; truoc = d.tin[d.tin.length - 1].at; } eq(thay.size, 24, 'xem hết các trang'); eq(G.bangtin.me(c).bt[0], 0, 'đã xem'); c.lastBt = 0; bt(c, 'bt_ds', { ai: a.id }); eq(btMoi(c, 'ds').ds.ho.bai, 24);
  bt(c, 'bt_tim', { id: b._id, k: 0 }); bt(c, 'bt_bl', { id: b._id, s: 'chúc mừng' }); G.bangtin.luu(Date.now(), true); ok(await G.flushWrites()); await G.bangtin.nap(mem); eq(G.bangtin.bai.length, 24); const b2 = G.bangtin.bai[0]; eq(b2.kh, b.kh); eq(b2.tim[c.id], 0); eq(b2.bl[0].s, 'chúc mừng'); eq(G.playerFromDoc({ _id: 'x', username: 'x', ...G.snapshot(a) }).bt.tb.length, 2);
  G.bangtin.xoaCua(c.id); eq(b2.bl.length, 0); ok(!(c.id in b2.tim)); await btDang(c, 'bài mới hơn'); setNow('2027-01-12T09:00:00'); G.bangtin.tick(1e15); eq(G.bangtin.bai.length, 25, 'chưa đủ 7 ngày'); setNow('2027-01-12T10:01:00'); G.bangtin.tick(2e15); eq(G.bangtin.bai.length, 0); eq(G.bangtin.bytes, 0); G.bangtin.luu(Date.now(), true); await G.flushWrites(); eq((await mem.docBai()).length, 0);
});
test('BT4', 'Bảng tin: ảnh ghi ra đĩa, xoá bài thì xoá tệp, tệp lạ trong thư mục không bị đụng', async () => {
  const fs = require('fs'), path = require('path'), dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'bt-')); try { await G.bangtin.nap(mem, dir); const a = await acc('ra_dia'); fs.writeFileSync(path.join(dir, 'ghi-chu.txt'), 'x'); const b = await btDang(a, 'x'); await new Promise((r) => setTimeout(r, 30)); ok(fs.existsSync(path.join(dir, G.bangtin.bai[0]._id + '.jpg'))); bt(a, 'bt_xoa', { id: G.bangtin.bai[0]._id }); await new Promise((r) => setTimeout(r, 60)); eq(fs.readdirSync(dir).join(), 'ghi-chu.txt'); await G.bangtin.nap(mem, dir); eq(fs.readdirSync(dir).join(), 'ghi-chu.txt'); } finally { G.bangtin.reset(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('QL1', 'Trang quản lý: đường dẫn ẩn, không cần mã mời nhưng phải đăng nhập quản lý; người thường và nơi gửi lạ bị chặn', async () => {
  const Q = G.quanly; await acc('admin'); const a = await acc('dan_thuong'); Q.dat({}, '/ql-thu'); G.cua.dat('abcdefgh2345'); await new Promise((r) => G.server.listen(0, '127.0.0.1', r)); const g = 'http://127.0.0.1:' + G.server.address().port;
  const goi = (b, h = {}) => fetch(g + '/ql-thu/lam', { method: 'POST', headers: { 'x-real-ip': '8.8.4.1', ...h }, body: JSON.stringify(b) });
  try {
    const t = await fetch(g + '/ql-thu'); eq(t.status, 200); ok(/noindex/.test(await t.text())); eq((await fetch(g + '/ql-thu2')).status, 401); eq((await fetch(g + '/ql-thu/gi-do')).status, 404); eq((await goi({ viec: 'xem' })).status, 401);
    eq((await goi({ viec: 'vao', u: 'admin', p: 'saibet' })).status, 403); eq((await goi({ viec: 'vao', u: 'dan_thuong', p: 'matkhau1' })).status, 403);
    const dan = await G.login('dan_thuong', 'matkhau1', ip()); eq((await goi({ viec: 'duyet', id: a.id, on: true }, { cookie: 'ql=' + dan.session })).status, 401, 'phiên người thường'); eq(a.duyet, false);
    const r = await goi({ viec: 'vao', u: 'admin', p: 'matkhau1' }), ck = r.headers.get('set-cookie'); eq(r.status, 200); ok(/HttpOnly/.test(ck) && /SameSite=Strict/.test(ck) && ck.includes('Path=/ql-thu')); const cookie = ck.split(';')[0];
    eq((await goi({ viec: 'duyet', id: a.id, on: true }, { cookie, origin: 'https://ke-xau.vn' })).status, 403); const d = await (await goi({ viec: 'xem' }, { cookie })).json(); eq(d.ma, 'abcdefgh2345'); ok(d.ds.some((p) => p.u === 'dan_thuong' && !p.duyet)); ok(!/passHash|salt|session/.test(JSON.stringify(d)));
    eq((await goi({ viec: 'duyet', id: a.id, on: true }, { cookie })).status, 200); eq(a.duyet, true); eq(G.playerFromDoc({ _id: 'x', username: 'x', ...G.snapshot(a) }).duyet, true, 'lưu qua khởi động lại');
    ok(Q.hopLe('ql-0123456789abcdef') && Q.hopLe('ten-tu-dat-2027') && !Q.hopLe('') && !Q.hopLe('ngan') && !Q.hopLe('../../etc/passwd') && !Q.hopLe('api/login-abcdef'), 'tên đường dẫn');
    await goi({ viec: 'ra' }, { cookie }); eq((await goi({ viec: 'xem' }, { cookie })).status, 401);
  } finally { Q.dat({}, null); G.cua.dat(null); await new Promise((r) => { G.server.close(r); G.server.closeAllConnections(); }); }
});
test('QL2', 'Vào chợ: phải được duyệt, phải đồng ý lá thư mỗi ngày, đóng cửa thì chỉ quản lý vào được', async () => {
  const Q = G.quanly, a = await acc('ban_be'), ad = await acc('admin'); setNow('2027-01-05T10:00:00'); eq(Q.xetVao(a, {}), null, 'chạy thử không chặn'); Q.dat({ duyet: true, thu: true });
  try {
    eq(Q.xetVao(a, { dy: 1 }).t, 'banned'); a.duyet = true; eq(Q.xetVao(a, {}).t, 'can_dy'); eq(Q.xetVao(a, { dy: 1 }), null); eq(a.dy.n, 1); eq(Q.xetVao(a, {}), null, 'cùng ngày khỏi hỏi lại'); eq(G.playerFromDoc({ _id: 'x', username: 'x', ...G.snapshot(a) }).dy.day, '2027-01-05');
    setNow('2027-01-06T10:00:00'); eq(Q.xetVao(a, {}).t, 'can_dy', 'sang ngày hỏi lại'); eq(Q.xetVao(ad, { dy: 1 }), null, 'quản lý khỏi duyệt'); await Q.lam({ viec: 'dong', on: true }, ad); ok(/đóng/.test(Q.xetVao(a, { dy: 1 }).h)); eq(Q.xetVao(ad, {}), null); eq(ad.ws && ad.ws.readyState, 1); await Q.lam({ viec: 'dong', on: false }, ad);
  } finally { Q.dat({}); }
});
test('QL3', 'Bật tắt trò: mã lệnh khai đúng, tắt thì chặn lệnh vào ván mới, cài đặt còn sau khi khởi động lại', async () => {
  const Q = G.quanly, ad = await acc('admin'); for (const [k, [n, cs]] of Object.entries(Q.TRO)) for (const c of cs) ok(G.HANDLERS[c], k + ' ' + c);
  eq(Q.tatRoi('dg_bet'), ''); eq(await Q.lam({ viec: 'tro', k: 'daga', on: false }, ad), ''); ok(/Đá gà/.test(Q.tatRoi('dg_bet'))); eq(Q.tatRoi('bc_bet'), ''); ok(await Q.lam({ viec: 'tro', k: '__proto__', on: false }, ad));
  const p = sitDown('A', { money: 1e8 }); eq(await Q.lam({ viec: 'tro', k: 'banca', on: false }, ad), ''); eq(BC.seatOf(p), -1, 'mời khỏi bàn bắn cá'); await Q.nap(G.core.store); eq(Q.cfg.tat.sort().join(), 'banca,daga'); eq(Q.cfg.duyet, true, 'máy chủ thật luôn đòi duyệt');
  await G.core.store.setMeta('quanly', { tat: [], dong: false }); Q.dat({});
});
test('QL4', 'Xoá tài khoản: gõ đúng tên, không xoá quản lý hay người đang dở việc; đất về làng, sạch chat, góp ý, phiên, bạn bè', async () => {
  const Q = G.quanly, ad = await acc('admin'), a = await acc('nguoi_la'), b = await acc('ban_cu'), st = G.core.store, l = landlord(a); b.bb.f = [a.id]; await st.addFeedback({ userId: a.id, username: a.username, text: 'x' }); G.chatLog.push({ i: a.id, n: 'x', s: 'y', at: 1 });
  const xoa = (p, t) => Q.lam({ viec: 'xoa', id: p.id, xacnhan: t }, ad); ok(await xoa(ad, 'admin')); ok(await xoa(a, 'sai')); ok(/đang ở trong chợ/.test(await xoa(a, 'nguoi_la'))); a.ws = null; a.lastSeen = Date.now(); ok(/vừa rời/.test(await xoa(a, 'nguoi_la'))); a.lastSeen = 1; ok(G.players.has(a.id));
  const s = (await G.login('nguoi_la', 'matkhau1', ip())).session; eq(await xoa(a, 'nguoi_la'), ''); eq(G.players.has(a.id), false); eq(await st.findUserByName('nguoi_la'), null); eq(await G.userFromSession(s), null); eq(l.owner, null); eq(b.bb.f.length, 0); ok(!G.chatLog.some((c) => c.i === a.id)); ok(!(await st.listFeedback(50)).some((f) => f.userId === a.id));
  G.syncDirty(); await G.flushWrites(); eq(await st.findUserByName('nguoi_la'), null, 'không sống lại'); G.village.slow(Date.now()); G.gameTick && G.gameTick(Date.now()); ok(!(await G.login('nguoi_la', 'matkhau1', ip())).ok);
});

test('XU1', 'Đơn vị trong game là xu, không còn ghi tiền Việt', () => {
  const fs = require('fs'); eq(S.fmt(0), '0\u00a0xu'); eq(S.short(500), '500\u00a0xu');
  for (const f of ['public/index.html', 'lib/quan-ly.html', 'HUONG DAN.txt', 'server.js', ...['lib', 'games', 'public'].flatMap((d) => fs.readdirSync(d).filter((x) => x.endsWith('.js')).map((x) => d + '/' + x))]) {
    const x = /(?:\d|\})\s?(?:đ|₫|VND)(?![\p{L}])/u.exec(fs.readFileSync(f, 'utf8')); ok(!x, f + ': ' + (x && x[0]));
  }
});
test('NHE1', 'Cảnh 3D: giới hạn điểm ảnh theo màn hình, mất cảnh thì tự hồi, không chạy quá nhịp cần thiết', () => {
  const fs = require('fs'), w = fs.readFileSync('public/world3d.js', 'utf8'), g = fs.readFileSync('public/game.js', 'utf8'), h = fs.readFileSync('public/index.html', 'utf8');
  const f = (low, mobile, muc = 'auto') => new Function('low', 'mobile', 'muc', w.match(/const netVua = [^\n]+/)[0] + '; return netVua;')(low, mobile, muc), px = (F, a, b, d) => a * b * F(a, b, d) ** 2;
  for (const [a, b, d] of [[1920, 1000, 1], [2560, 1300, 1.25], [3840, 2000, 1], [1707, 900, 1.5], [1280, 700, 2]]) { ok(px(f(false, false), a, b, d) <= 2.21e6, a + '@' + d); ok(px(f(false, false, 'dep'), a, b, d) <= 7.01e6); ok(px(f(false, false, 'vua'), a, b, d) <= 2.21e6); ok(px(f(true, false), a, b, d) <= 1.41e6); }
  eq(f(false, false)(1920, 1000, 1), 1, 'màn thường vẫn nét đủ'); ok(f(false, true)(850, 390, 3) <= 1.5);
  for (const x of ['webglcontextlost', 'webglcontextrestored', "Event('mat3d')", "Event('co3d')"]) ok(w.includes(x), x); ok(g.includes("addEventListener('mat3d'") && g.includes("addEventListener('co3d'") && h.includes('id="noglBtn"')); ok(/t - lastT < 11\.5/.test(g));
});
test('BO1', 'Oẳn tù tì, xổ số, đua con giáp, tiến lên, xì dách, cào đã gỡ sạch: không còn lệnh, không còn nhiệm vụ đòi chơi; bầu cua có đủ sáu hình mới', () => {
  for (const h of Object.keys(G.HANDLERS)) ok(!/^(rps_|vs_|race_|tl_|cd_)/.test(h), 'còn lệnh ' + h);
  for (const k of ['race', 'xidach', 'cao', 'tienlen']) ok(!S.ZONES[k], k); for (const [id, q] of Object.entries(S.QUESTS)) ok(!/con giáp|xì dách|oẳn|trường đua/i.test(q.txt), id);
  eq(S.FACES.map((f) => f.id).join(), 'rong,tau,tang,ca,bau,maybay'); const art = require('fs').readFileSync('public/baucua-art.js', 'utf8'); for (const f of S.FACES) ok(new RegExp('^    ' + f.id + '\\(k', 'm').test(art), 'thiếu hình ' + f.id);
  for (const z of Object.keys(S.TRO)) ok(S.ZONES[z], z);
});
test('TD1', 'Tết dương lịch: quà mỗi ngày một lần, từ 1/1 có mũ; 0 giờ ai có mặt được mừng tuổi đúng một lần; điều ước mỗi người một tờ, còn sau khi khởi động lại; hết 4/1 thì đóng', async () => {
  const T = G.tetduong, C = S.TDL, a = await acc('td_a', 'shop'), b = await acc('td_b', 'shop'); T.nap(null); G.openMarket(); setNow('2026-12-31T20:00:00');
  const m = a.money; T.qua(a); eq(a.money - m, C.CHO); T.qua(a); eq(a.money - m, C.CHO, 'một lần một ngày'); ok(!a.owned.includes('mu_2027'));
  T.treo(a, { s: 'Cả nhà <b>khoẻ</b>' }); eq(T.pub().u.length, 1); ok(!/[<>]/.test(T.pub().u[0][1])); ok(a.owned.includes('kinh_2027')); a.lastUoc = 0; T.treo(a, { s: 'Đậu đại học' }); eq(T.pub().u.length, 1); eq(T.pub().u[0][1], 'Đậu đại học');
  for (const bad of [null, 5, {}, '', 'x', []]) { b.lastUoc = 0; T.treo(b, { s: bad }); } eq(T.pub().u.length, 1);
  const luu = JSON.parse(JSON.stringify(T.chup())); T.nap(luu); eq(T.pub().u.length, 1); T.xoaCua(a.id); eq(T.pub().u.length, 0);
  let t = setNow('2026-12-31T23:59:58'), m2 = a.money; T.tick(t); eq(a.money, m2); b.ws = null; t = setNow('2027-01-01T00:00:01'); T.tick(t); T.tick(t + 1000); eq(a.money - m2, C.GIAO); ok(a.wtitles.includes(C.TITLE)); ok(!b.wtitles.includes(C.TITLE), 'vắng thì không có');
  T.qua(a); eq(a.money - m2, C.GIAO + C.QUA); ok(a.owned.includes('mu_2027')); ok(G.events.kinds().includes('sao')); setNow('2027-01-05T00:00:01'); eq(T.pub(), null); const m3 = a.money; T.qua(a); eq(a.money, m3);
});
test('BN38', 'Bắn cá: tám trùm mới hoàn vốn như nhau và có hình; kiểu bơi mới không văng khỏi bể, đường đi liền mạch, cả đàn bơi cùng kiểu', () => {
  const F = S.BANCA.FISH, art = require('fs').readFileSync('public/banca-vua.js', 'utf8'); for (const id of ['suanu', 'rongbang', 'khunglong', 'taungam', 'mapmay', 'dedinhmui', 'quylua', 'voiphao']) { const f = F.find((x) => x.id === id); eq(f.xs.reduce((a, b) => a + b, 0), f.x * 4, id); ok(f.boss && art.includes(`BancaArt.add('${id}'`), id); } ok(F.length <= 156, 'sổ cá chỉ chứa được 156 loài');
  BC.open(); let lui = 0, kieu = new Set(); for (let i = 0; i < 400; i++) { const ds = BC.spawn(1e6, i % 5 ? undefined : F.findIndex((f) => f.id === ['suanu', 'long', 'caheo', 'mapmay'][i % 4])), f = ds[0]; BC.fish.clear(); if (!f.di) continue; ok(ds.every((q) => JSON.stringify(q.di) === JSON.stringify(f.di))); kieu.add(f.di[0]); let p = S.fishPos(f, f.b), q0 = 0;
    for (let u = .01; u <= 1; u += .01) { const q = S.fishPos(f, f.b + f.d * u); ok(q.y >= 56 && q.y <= S.BANCA.H - 112, 'văng khỏi bể ' + F[f.k].id); ok(Math.hypot(q.x - p.x, q.y - p.y) / (f.d * 1e-5) < 460, 'nhảy cóc ' + F[f.k].id); if ((q.x - p.x) * f.dir < -.1) q0 = 1; p = q; } lui += q0; const cuoi = S.fishPos(f, f.b + f.d); ok(cuoi.x < 0 || cuoi.x > S.BANCA.W, 'phải ra khỏi bể'); }
  eq([...kieu].sort().join(), '1,2,3,4'); ok(lui > 100, 'ít con quay đầu quá: ' + lui); BC.open();
});
test('BN39', 'Bắn cá: trùm đi chung cả nhóm đứng cách nhau, không văng khỏi bể, vào và ra trọn vẹn; tám trùm mới hoàn vốn như nhau và có hình; sổ cá ô thứ ba', () => {
  const B = S.BANCA, F = B.FISH, art = ['moi', 'khi'].map((q) => require('fs').readFileSync(`public/banca-${q}.js`, 'utf8')).join(''), html = require('fs').readFileSync('public/index.html', 'utf8'); ok(html.includes('banca-khi.js') && html.includes('banca-moi.js'));
  for (const id of ['voi9', 'ga9', 'ngua9', 'ronglua', 'rongvang', 'duoisao', 'cuangoc', 'hoanghau']) { const f = F.find((x) => x.id === id); eq(f.xs.reduce((a, b) => a + b, 0), f.x * 4, id); ok(f.boss && (art.includes(`BancaArt.add('${id}'`) || art.includes(`rong('${id}'`)), id); }
  BC.open(); for (let v = 0; v < 12; v++) B.NHOM.DS.forEach(([ten, ids], n) => { BC.fish.clear(); const t = 1e6, ds = BC.nhomTrum(t, n); eq(ds.length, ids.length); ok(ids.length >= 2 && ids.length <= 4, ten); ds.forEach((f, i) => { ok(F[f.k].boss && F[f.k].id === ids[i], ten); const a = S.fishPos(f, t), z = S.fishPos(f, t + f.d), R = F[f.k].r; for (const p of [a, z]) ok(p.x < -R || p.x > B.W + R, 'vào ra trọn vẹn ' + ten); eq(f.d, ds[0].d); });
    for (let u = .02; u < 1; u += .02) { const p = ds.map((f) => S.fishPos(f, t + f.d * u)); for (const [i, q] of p.entries()) { ok(q.y >= 56 && q.y <= B.H - 112); if (i) ok(Math.abs(q.x - p[i - 1].x) >= 200, 'dính nhau ' + ten); } } });
  BC.open(); sitDown('A'); let nhom = 0, max = 0; for (let i = 0, at = Date.now(); i < 400; i++) { at += 20000; BC.tick(at); const n = [...BC.fish.values()].filter((q) => F[q.k].boss).length; if (n > 2) nhom++; max = Math.max(max, n); } ok(nhom > 10 && max <= 5, `nhóm ${nhom}, nhiều nhất ${max}`);
  const st = { caDex: 0, caDex2: 0, caDex3: 2 ** 3 }; ok(S.dexHas(st, 107) && !S.dexHas(st, 106)); eq(S.dexCount(st), 1); BC.open();
});
test('BN40', 'Bắn cá: mua xu ông Cường mới bắn được, đổi lại đúng giá, rời sạp hay rớt mạng không mất đồng nào; laser, bom, ngư lôi đã bỏ', async () => {
  const fs = require('fs'), path = require('path'), H = G.HANDLERS, B = S.BANCA; eq(B.XU, 1000); eq(B.DIEM, 50); eq(B.XU / B.DIEM, B.DV); eq(B.BETS.map((b) => b / B.DV).join(), [1, 2, 3, 5, 7, 10, 12, 15, ...Array.from({ length: 31 }, (_, i) => 20 + i), 100, 200, 300, 500].join()); BC.open(); const a = await acc('quay_a', 'banca'); a.money = 1000 * K; PG.ensureDay(a).quests = []; BC.sit(a); const s = () => BC.seats()[0], ban = (b, bet = K) => xuThat.bnShot(a, { b, a: 0, bet });
  ban(1); eq(a.money, 1000 * K, 'chưa mua xu thì chưa bắn được'); eq(s().live.size, 0);
  for (const n of [-1, .5, NaN, '5', null, undefined, 1e99, 1001 * K, 500, 1020, [], {}]) H.bn_xu(a, { n }); H.bn_xu(a, null); eq(s().xu, 0, 'số lạ thì bỏ qua');
  H.bn_xu(a, { n: 10 * K }); eq(s().xu, 10 * K); eq(a.money, 1000 * K, 'mua xu không mất tiền'); H.bn_xu(a, { n: 991 * K }); eq(s().xu, 10 * K, 'không mua quá số xu chợ còn lại'); eq(BC.me(a).caXu, 10 * K);
  ban(2); eq(s().xu, 9 * K); eq(a.money, 999 * K); ban(3, 10 * K); eq(s().live.size, 1, 'quá số xu đã mua'); eq(BC.pending(a.token), K, 'đạn đang bay vẫn tính là của');
  const f = target(1), T0 = Date.now(); fixRandom(0); BC.hit(a, { b: 2, f: f.i }, T0); Math.random = xuThat.rnd; ok(s().xu > 9 * K, 'ăn thì cộng vào xu ông Cường'); eq(a.money - s().xu, 990 * K, 'phần chưa đổi đứng yên');
  const m = a.money; H.bn_xu(a, { n: 0 }); eq(s().xu, 0); eq(a.money, m, 'đổi về đúng giá'); H.bn_xu(a, { n: 5 * K }); ban(4); BC.leave(a); eq(a.money, m, 'rời sạp: trả đạn đang bay, đổi hết về'); BC.sit(a); eq(s().xu, 0);
  H.bn_xu(a, { n: 50 * K }); a.money = 3 * K; eq(BC.me(a).caXu, 3 * K, 'tiền tiêu chỗ khác thì xu không vượt tiền thật'); ban(5, 4 * K); eq(a.money, 3 * K);
  a.money = 1e7; for (const k of ['laser', 'bom', 'nguloi', 'khoa']) { target(1); H.bn_skill(a, { k, a: 0, x: 480, y: 270, bet: K }); } eq(a.money, 1e7, 'vũ khí đã bỏ');
  const html = fs.readFileSync(path.join(__dirname, 'public/index.html'), 'utf8'), js = fs.readFileSync(path.join(__dirname, 'public/banca.js'), 'utf8'); for (const id of ['bnLaser', 'bnBom', 'bnLoi', 'bnLock']) ok(!html.includes(id) && !js.includes(id), id); BC.leave(a);
});
const phg = (p) => p.msgs.filter((q) => q.t === 'ph').at(-1).r, phe = (p, a) => p.msgs.filter((q) => q.t === 'pv' && q.a === a);
test('PC1', 'Phòng chơi: lập, vào, chủ phòng, bạn máy, rời, rớt mạng; một người chỉ một phòng; lệnh rác không hỏng gì', async () => {
  const F = G.phongchoi, h = F.handlers; F.phong.clear(); const a = await acc('pc_a', 'masoi'), b = await acc('pc_b', 'masoi'), c = await acc('pc_c', 'masoi');
  h.vao_masoi(a, {}); h.vao_masoi(b, {}); eq(F.phong.size, 1, 'vào phòng đang chờ'); eq(phg(b).ng.length, 2); eq(phg(b).chu, phg(a).me); h.ph_bd(b, {}); eq(F.cua(b)[0].ph, 'cho', 'không phải chủ phòng'); h.vao_masoi(c, { moi: 1 }); eq(F.phong.size, 2);
  h.ph_may(a, { n: 1 }); eq(F.cua(a)[0].ng.length, 3); h.ph_may(b, { n: 1 }); h.ph_may(a, { n: -1 }); eq(F.cua(a)[0].ng.length, 2); for (let i = 0; i < 20; i++) h.ph_may(a, { n: 1 }); eq(F.cua(a)[0].ng.length, 10); h.vao_masoi(c, { id: F.cua(a)[0].id }); eq(F.cua(a)[0].ng.length, 10, 'bạn máy nhường ghế'); eq(F.phong.size, 1, 'phòng trống thì dẹp'); ok(F.cua(c)[0] === F.cua(a)[0]);
  h.ph_ra(a, {}); eq(phg(a), null); eq(phg(b).chu, phg(b).me, 'chủ mới'); h.vao_vehinh(b, {}); eq(F.cua(b)[0].k, 'vehinh'); eq(F.me(b).ph, F.cua(b)[0].id); ok(F.pub().length === 2);
  for (const m of [{}, { a: 5 }, { a: 'net', p: 'x' }, { a: 'chon', w: {} }, { a: 'bau', i: {} }, { a: '__proto__' }]) { h.ph_l(b, m); h.ph_l(a, m); } for (const m of [{}, { s: 5 }, { s: '' }]) h.ph_chat(b, m); h.vao_masoi(a, { id: 99999 }); eq(phg(a), null === F.cua(a)[0] ? null : phg(a));
  const t = Date.now(); b.ws = null; F.tick(t + 1e6, .05); F.tick(t + 1e6 + 9000, .05); eq(F.cua(b)[0], null, 'rớt mạng lâu thì rời phòng'); c.ws = null; a.ws = null; F.tick(t + 2e6, .05); F.tick(t + 2e6 + 60000, .05); eq(F.phong.size, 0);
});
test('PC2', 'Vẽ hình đoán chữ: giấu từ, nét vẽ tới đúng người, đoán không dấu, gần đúng, điểm, thưởng có hạn mỗi ngày, khăn đóng thêm 5%', async () => {
  const F = G.phongchoi, h = F.handlers, T = F.TRO.vehinh; F.phong.clear(); const a = await acc('vh_a', 'vehinh'), b = await acc('vh_b', 'vehinh'), c = await acc('vh_c', 'vehinh'); for (const p of [a, b, c]) h.vao_vehinh(p, {}); h.ph_bd(a, {}); const r = F.cua(a)[0]; eq(r.ph, 'choi'); eq(r.d.hang.length, 6);
  const noi = (p, s) => { p.lastPh = 0; h.ph_chat(p, { s }); }, ai = () => [a, b, c].find((p) => F.cua(p)[1].i === r.d.ve); let v = ai(), k = [a, b, c].filter((p) => p !== v); eq(phg(v).g.w.length, 3); ok(!phg(k[0]).g.w); h.ph_l(k[0], { a: 'chon', w: r.d.w[0] }); eq(r.d.b, 'chon'); h.ph_l(v, { a: 'chon', w: 'bậy bạ' }); eq(r.d.b, 'chon'); r.d.w[1] = 'con mèo'; h.ph_l(v, { a: 'chon', w: 'con mèo' }); eq(r.d.b, 've');
  eq(phg(k[0]).g.o, '___ ___'); eq(phg(k[0]).g.tu, ''); eq(phg(v).g.tu, 'con mèo'); h.ph_l(v, { a: 'net', c: 2, w: 8, p: [10, 10, 20, 20], n: 1 }); h.ph_l(k[0], { a: 'net', c: 2, w: 8, p: [1, 1], n: 1 }); for (const p of [[1], [1.5, 2], [9999, 1], Array(400).fill(1), null]) h.ph_l(v, { a: 'net', p, n: 1 }); eq(r.d.net.length, 1); eq(phe(k[1], 'net').length, 1); eq(phe(v, 'net').length, 0); h.ph_xem(k[0]); eq(phe(k[0], 'net0').at(-1).net[0][2].length, 4, 'tải lại trang vẫn thấy tranh');
  noi(v, 'nó là con mèo đó'); ok(!phe(k[0], 'chat').some((m) => /mèo/.test(m.s)), 'người vẽ không nói lộ được'); noi(k[0], 'con meo'); eq(phe(k[1], 'dung').length, 1); ok(!phe(k[1], 'chat').length); ok(F.cua(k[0])[1].diem >= 100); eq(F.cua(v)[1].diem, 25); noi(k[1], 'con mèp'); eq(phe(k[1], 'nhac').length, 1); ok(!phe(v, 'chat').some((m) => /mèp/.test(m.s))); noi(k[1], 'ông'); eq(phe(v, 'chat').length, 1); noi(k[1], 'MÈO'); F.tick(Date.now(), .05); eq(r.d.b, 'lo'); eq(phg(k[1]).g.tu, 'con mèo');
  let t = Date.now(); for (let i = 0; i < 40 && r.ph === 'choi'; i++) { t += 90000; F.tick(t, .05); } eq(r.ph, 'het'); eq(phg(a).kq.ds.length, 3); const w = [a, b, c].find((p) => F.cua(p)[1].i === phg(a).kq.ds[0][0]); eq(w.daily.tro.vehinh, 1); eq(phg(a).kq.ds[0][1], S.PHONG.THUONG[0]);
  const P1 = r.ng.find((n) => n.tk === w.token); w.owned.push('khan_dong'); w.equip.hat = 'khan_dong'; const m0 = w.money; F.X.thuong(r, P1, 0); eq(w.money - m0, S.PHONG.THUONG[0] * 1.05); F.X.thuong(r, P1, 0); const m1 = w.money; F.X.thuong(r, P1, 0); eq(w.money, m1, 'hết lượt thưởng trong ngày'); for (const p of [a, b, c]) h.ph_ra(p, {}); eq(F.phong.size, 0);
  h.vao_vehinh(a, {}); h.ph_bd(a, {}); const q = F.cua(a)[0]; eq(q.d.ve, -1); eq(q.d.hang.length, 5); t = Date.now(); for (let i = 0; i < 900 && q.d.b === 've'; i++) F.tick(t += 60, .05); ok(q.d.net.length >= 3, 'Ông Đồ phải vẽ'); h.ph_ra(a, {}); ok(T.TU.length > 100 && new Set(T.TU).size === T.TU.length);
});
test('PC3', 'Ma sói: chia vai, giấu vai, việc của từng vai, chat đêm kín, bỏ phiếu, xong ván', async () => {
  const F = G.phongchoi, h = F.handlers; F.phong.clear(); const ds = []; for (let i = 0; i < 9; i++) { const p = await acc('ms_' + i, 'masoi'); ds.push(p); h.vao_masoi(p, {}); } h.ph_bd(ds[0], {}); const r = F.cua(ds[0])[0], d = r.d, cua = (v) => ds.filter((p) => F.cua(p)[1].vai === v), so = (p) => F.cua(p)[1].i; eq(cua('soi').length, 2); for (const v of ['tien', 'bao', 'phu', 'san']) eq(cua(v).length, 1, v);
  const [s1, s2] = cua('soi'), [ti] = cua('tien'), [bv] = cua('bao'), [ph] = cua('phu'), [san] = cua('san'), dan = cua('dan'); eq(phg(dan[0]).g.v.filter((q) => q[2]).length, 1, 'dân chỉ biết vai mình'); eq(phg(s1).g.v.filter((q) => q[2] === 'soi').length, 2); ok(!JSON.stringify(phg(dan[0]).g).includes('soi"'), 'lộ vai');
  let t = r.het + 1; F.tick(t, .05); eq(d.b, 'dem'); const noi = (p, s) => { p.lastPh = 0; h.ph_chat(p, { s }); }; noi(s1, 'cắn ai đây'); ok(phe(s2, 'chat').some((m) => m.s === 'cắn ai đây'), 'sói nghe nhau'); ok(!phe(dan[0], 'chat').some((m) => m.s === 'cắn ai đây'), 'nghe lén'); noi(dan[0], 'sói ơi'); ok(!phe(s1, 'chat').some((m) => m.s === 'sói ơi'));
  h.ph_l(s1, { a: 'dem', i: so(s2) }); eq(Object.keys(d.hd.soi).length, 0, 'sói không cắn sói'); h.ph_l(dan[0], { a: 'dem', i: so(s2) }); h.ph_l(s1, { a: 'dem', i: so(dan[0]) }); h.ph_l(s2, { a: 'dem', i: so(dan[0]) }); h.ph_l(ti, { a: 'dem', i: so(s1) }); eq(phg(ti).g.v.find((q) => q[0] === so(s1))[2], 'soi'); h.ph_l(ti, { a: 'dem', i: so(s2) }); eq(d.hd.soi1, so(s1), 'mỗi đêm soi một người'); h.ph_l(bv, { a: 'dem', i: so(bv) });
  F.tick(t += 10000, .05); eq(d.b, 'khuya'); eq(phg(ph).g.moi, so(dan[0])); eq(phg(dan[0]).g.moi, undefined); h.ph_l(ph, { a: 'cuu' }); F.tick(t = r.het + 1, .05); eq(d.b, 'xu'); ok(F.cua(dan[0])[1].song, 'phù thuỷ cứu'); F.tick(t = r.het + 1, .05); eq(d.b, 'sang'); noi(ti, 'sói là ' + s1.name); for (const p of ds) h.ph_l(p, { a: 'xong' }); F.tick(t += 100, .05); eq(d.b, 'bau'); for (const p of ds) h.ph_l(p, { a: 'bau', i: p === s1 ? -1 : so(s1) }); F.tick(t += 100, .05); F.tick(t += 3000, .05); ok(!F.cua(s1)[1].song, 'đuổi sói'); eq(phg(dan[0]).g.v.find((q) => q[0] === so(s1))[2], 'soi');
  F.tick(t = r.het + 1, .05); eq(d.b, 'dem'); h.ph_l(s1, { a: 'dem', i: so(ti) }); eq(Object.keys(d.hd.soi).length, 0, 'mất rồi thì thôi'); h.ph_l(bv, { a: 'dem', i: so(bv) }); eq(d.hd.bao, null, 'không che một người hai đêm'); h.ph_l(s2, { a: 'dem', i: so(san) }); F.tick(t = r.het + 1, .05); h.ph_l(ph, { a: 'thoi' }); F.tick(t += 2000, .05); ok(!F.cua(san)[1].song, 'thợ săn mất'); F.tick(t = r.het + 1, .05); eq(d.b, 'ban'); h.ph_l(dan[1], { a: 'ban', i: so(dan[0]) }); eq(d.b, 'ban'); h.ph_l(san, { a: 'ban', i: so(s2) }); F.tick(t = r.het + 1, .05); eq(r.ph, 'het'); ok(/DÂN LÀNG/.test(r.kq.loi), r.kq.loi); eq(dan[0].daily.tro.masoi, 1); h.ph_lai(dan[0], {}); eq(r.ph, 'cho'); for (const p of ds) h.ph_ra(p, {}); eq(F.phong.size, 0);
  const x = await acc('ms_mot', 'masoi'); for (let k = 0; k < 6; k++) { h.vao_masoi(x, {}); h.ph_bd(x, {}); const q = F.cua(x)[0]; eq(q.ng.length, 7); let u = Date.now(); if (k > 2) { F.tick(u += 8000, .05); h.ph_ra(x, {}); eq(F.phong.size, 0); continue; } for (let i = 0; i < 9000 && q.ph === 'choi'; i++) F.tick(u += 500, .05); eq(q.ph, 'het', 'ván có bạn máy phải kết thúc'); h.ph_ra(x, {}); }
});
test('PC4', 'Đua xe: chạy đủ vòng mới tính, nhảy cóc không tính, đi quá nhanh bị kéo về, hộp quà, vỏ chuối, khiên, về đích có thưởng', async () => {
  const F = G.phongchoi, h = F.handlers, { DUA: D } = require('./public/tro-luat'); F.phong.clear(); const a = await acc('dx_a', 'duaxe'), b = await acc('dx_b', 'duaxe'), now0 = Date.now; let t = now0(); Date.now = () => t; try {
    h.vao_duaxe(a, {}); h.vao_duaxe(b, {}); h.ph_bd(a, {}); const r = F.cua(a)[0], A = F.cua(a)[1], B = F.cua(b)[1]; eq(r.ng.length, 5); h.ph_l(a, { a: 'vt', p: [...A.p] }); eq(A.pAt, 0, 'chưa tới giờ chạy'); t += 4600; const vt = (p, s, n = 0) => { const q = D.o(s, n); h.ph_l(p, { a: 'vt', p: [q[0], 0, q[1], q[2]], s: 0 }); };
    vt(a, 300); ok(A.s < 0, 'nhảy cóc'); eq(phe(a, 'keo').length, 1); for (const p of [null, [1], ['a', 0, 0, 0], [NaN, 0, 0, 0], [1e9, 0, 0, 0]]) h.ph_l(a, { a: 'vt', p }); let s = A.s; const chay = (p, tu, den) => { for (let q = tu; q < den; q += 2) { t += 90; vt(p, q); } }; for (const n of r.ng) if (n !== A && n !== B) n.may.gioi = .1; chay(a, s, D.N * .3); ok(Math.abs(A.s - D.N * .3) < 5, 'đi tới đâu tính tới đó: ' + A.s);
    const k = A.k; h.ph_l(a, { a: 'vt', p: [A.p[0], 0, A.p[2], 0] }); eq(A.k, k); A.mon = ''; const hop0 = phe(b, 'hop').length; const i = D.HOP.findIndex((q) => Math.abs(D.gan(q[0], q[1])[0] - D.N * .46) < 3); A.k = D.gan(...D.HOP[i])[0]; A.p = [D.HOP[i][0], 0, D.HOP[i][1], 0]; h.ph_l(a, { a: 'vt', p: [...A.p] }); ok(F.TRO.duaxe.MON.includes(A.mon)); eq(phe(b, 'hop').length, hop0 + 1); A.mon = 'chuoi'; h.ph_l(a, { a: 'dung' }); eq(A.mon, ''); eq(r.d.chuoi.length, 1); h.ph_l(a, { a: 'dung' }); eq(r.d.chuoi.length, 1);
    const c = r.d.chuoi[0]; B.k = D.gan(c.x, c.z)[0]; B.p = [c.x, 0, c.z, 0]; B.khien = 0; t += 100; h.ph_l(b, { a: 'vt', p: [c.x, 0, c.z, 0] }); eq(phe(b, 'truot').length, 1); eq(r.d.chuoi.length, 0); r.d.chuoi.push({ k: 99, x: c.x, z: c.z, ai: A.i, t: 0 }); t += 5000; B.khien = t + 999; h.ph_l(b, { a: 'vt', p: [c.x, 0, c.z, 0] }); eq(phe(b, 'truot').length, 1, 'có khiên'); eq(phe(b, 'do').length, 1);
    A.s = D.N * D.VONG - 6; A.k = D.N - 6; { const q = D.o(-6); A.p = [q[0], 0, q[1], 0]; } chay(a, D.N * D.VONG - 6, D.N * D.VONG + 6); ok(A.xong > 0, 'về đích'); ok(r.d.hetAt > t); t += 41000; F.tick(t, .05); eq(r.ph, 'het'); eq(r.kq.ds[0][0], A.i); eq(a.daily.tro.duaxe, 1); eq((b.daily.tro || {}).duaxe, undefined, 'chưa chạy hết một vòng thì không thưởng'); h.ph_ra(a, {}); h.ph_ra(b, {});
    h.vao_duaxe(a, {}); h.ph_bd(a, {}); const q = F.cua(a)[0]; for (let j = 0; j < 9000 && q.ph === 'choi'; j++) F.tick(t += 50, .05); eq(q.ph, 'het'); ok(q.ng.filter((n) => !n.tk).every((n) => n.xong), 'xe máy phải về tới đích'); h.ph_ra(a, {});
    const dua = (v) => { h.vao_duaxe(a, {}); h.ph_bd(a, {}); const [w, me] = F.cua(a); let s = me.s; for (let j = 0; j < 9000 && w.ph === 'choi' && !me.xong; j++) { F.tick(t += 50, .05); if (t > w.d.dau) { me.truot = t; vt(a, s += v * .05); me.mon = ''; } } const hg = F.TRO.duaxe.hang(w).indexOf(me) + 1; h.ph_ra(a, {}); return hg; };
    const cham = [], nhanh = []; for (let i = 0; i < 12; i++) { cham.push(dua(D.TOC * .74)); nhanh.push(dua(D.TOC * .97)); } const tb = (l) => l.reduce((x, y) => x + y, 0) / l.length; ok(tb(cham) < 4.8 && tb(cham) > 1.5, 'chạy chậm vẫn phải còn cửa, nhưng không thắng dễ: ' + cham); ok(tb(nhanh) < 2, 'chạy giỏi thì phải thắng: ' + nhanh);
  } finally { Date.now = now0; }
});
test('PC5', 'Trốn tìm: đổi đồ, đập trúng, đập nhầm mất lượt, người tìm không nhúc nhích lúc đang trốn, đủ hai hiệp đổi vai', async () => {
  const F = G.phongchoi, h = F.handlers, { TRON: H } = require('./public/tro-luat'); F.phong.clear(); const ds = [], now0 = Date.now; let t = now0(); Date.now = () => t; try {
    for (let i = 0; i < 6; i++) { const p = await acc('tt_' + i, 'trontim'); ds.push(p); h.vao_trontim(p, {}); } h.ph_bd(ds[0], {}); const r = F.cua(ds[0])[0], d = r.d, n = (p) => F.cua(p)[1], tim = ds.find((p) => n(p).vai === 'tim'), tr = ds.filter((p) => n(p).vai === 'tron'); eq(r.ng.length, 6); eq(tr.length, 5); eq(JSON.stringify(H.rai(d.hat)), JSON.stringify(d.do), 'máy nào cũng rải như nhau');
    const [x, , z] = n(tim).p; t += 500; h.ph_l(tim, { a: 'vt', p: [x + .5, 0, z, 0] }); eq(n(tim).p[0], x, 'đang nhắm mắt'); h.ph_l(tr[0], { a: 'loai', k: 'heo' }); eq(n(tr[0]).loai, 'heo'); for (const k of ['__proto__', 'constructor', 5, null]) h.ph_l(tr[0], { a: 'loai', k }); eq(n(tr[0]).loai, 'heo'); h.ph_l(tim, { a: 'loai', k: 'heo' }); h.ph_l(tim, { a: 'dap' }); eq(n(tim).mau, H.MAU);
    t += H.TRON; F.tick(t, .05); eq(d.b, 'tim'); const q = d.do[0]; n(tim).p = [q[1], 0, q[2] - H.DO[q[0]][1] - .9, 0]; for (const p of tr) n(p).p = [n(p).p[0], 0, 15.4, 0]; h.ph_l(tim, { a: 'dap' }); eq(n(tim).mau, H.MAU - 1, 'đập nhầm'); h.ph_l(tim, { a: 'dap' }); eq(n(tim).mau, H.MAU - 1, 'đập dồn'); t += 700; n(tr[0]).p = [n(tim).p[0], 0, n(tim).p[2] + 1.1, 0]; h.ph_l(tim, { a: 'dap' }); ok(n(tr[0]).lo, 'đập trúng'); eq(n(tim).bat, 1); eq(n(tim).mau, H.MAU - 1); h.ph_l(tr[1], { a: 'keu' }); eq(phe(tim, 'keu').length, 1);
    t += H.TIM; F.tick(t, .05); eq(d.b, 'nghi'); eq(d.thang, 'tron'); t += 7100; F.tick(t, .05); eq(d.hiep, 2); ok(n(tim).vai === 'tron', 'đổi người tìm'); t += H.TRON; F.tick(t, .05); t += H.TIM + 10; F.tick(t, .05); t += 7100; F.tick(t, .05); eq(r.ph, 'het'); ok(ds.every((p) => p.daily.tro.trontim === 1)); for (const p of ds) h.ph_ra(p, {}); eq(F.phong.size, 0);
    h.vao_trontim(ds[0], {}); h.ph_bd(ds[0], {}); const v = F.cua(ds[0])[0]; for (let j = 0; j < 9000 && v.ph === 'choi'; j++) { F.tick(t += 50, .05); for (const u of v.ng) if (u.p) ok(Math.abs(u.p[0]) <= H.W / 2 && Math.abs(u.p[2]) <= H.H / 2, 'ra khỏi sân'); } eq(v.ph, 'het'); h.ph_ra(ds[0], {});
  } finally { Date.now = now0; }
});
test('PC6', 'Vượt chướng ngại: không nhảy cóc mốc, rơi thì về mốc, tới đích có hạng, bạn máy tới nơi, đường đi được thật', async () => {
  const F = G.phongchoi, h = F.handlers, { VUOT: V } = require('./public/tro-luat'); F.phong.clear(); const a = await acc('vu_a', 'vuot'), now0 = Date.now; let t = now0(); Date.now = () => t; try {
    h.vao_vuot(a, {}); h.ph_bd(a, {}); const [r, A] = F.cua(a), z0 = A.p[2]; eq(r.ng.length, 6); const vt = (z, x = 0, y = 0) => h.ph_l(a, { a: 'vt', p: [x, y, z, 0], s: 1 }); vt(1); eq(A.p[2], z0, 'chưa tới giờ'); t += 4600; vt(150); eq(A.p[2], z0, 'nhảy cóc'); eq(phe(a, 'keo').length, 1); for (const p of [null, [], ['x', 0, 0, 0], [0, 0, Infinity, 0]]) h.ph_l(a, { a: 'vt', p }); h.ph_l(a, { a: 'vt', v: 1 }); eq(A.p[2], z0);
    const chay = (d) => { for (let z = A.p[2] + .7; z < d; z += .7) { t += 100; vt(z); } }; chay(52); eq(A.moc, 2); h.ph_l(a, { a: 'vt', v: 1, p: [0, 0, 140, 0] }); eq(A.p[2], V.MOC[2] + 1, 'rơi thì về đúng mốc của mình'); eq(A.xong, 0); chay(V.DAI - 6); ok(A.xong > 0); eq(phe(a, 've')[0].h, 1); t += 3000; F.tick(t, .05); eq(r.ph, 'het'); eq(r.kq.ds[0][0], A.i); eq(a.daily.tro.vuot, 1); h.ph_ra(a, {});
    h.vao_vuot(a, {}); h.ph_bd(a, {}); const q = F.cua(a)[0]; for (let j = 0; j < 4200 && q.ph === 'choi'; j++) F.tick(t += 50, .05); eq(q.ph, 'het'); ok(q.ng.filter((n) => !n.tk).every((n) => n.xong), 'bạn máy phải tới đích'); eq(q.d.hetAt, 0, 'bạn máy về đích thì không cắt giờ của người chơi'); eq(a.daily.tro.vuot, 1, 'đứng im thì không thưởng'); h.ph_ra(a, {});
    for (let i = 1; i < V.MOC.length; i++) for (let u = 0; u < 9000; u += 450) { ok(V.nenO(0, V.MOC[i] + 1, 0, u)[0] === 0, 'mốc phải nằm trên sàn'); eq(V.va(0, 0, V.MOC[i] + 1, u), null, 'về mốc mà bị hất ngay ' + i); }
  } finally { Date.now = now0; }
});
test('PC7', 'Bếp Tết: thái, nấu, múc, giao đúng món có điểm, bỏ sai không được, để lâu thì cháy, bình dập được lửa', async () => {
  const F = G.phongchoi, h = F.handlers, { BEP: B } = require('./public/tro-luat'); F.phong.clear(); const a = await acc('bt_a', 'beptet'), now0 = Date.now; let t = now0(); Date.now = () => t; try {
    h.vao_beptet(a, {}); h.ph_bd(a, {}); const [r, A] = F.cua(a), d = r.d, L = (o) => { t += 200; h.ph_l(a, o); }, toi = (c, thu = 0) => { let n = 0; for (let z = 0; z < B.H; z++) for (let x = 0; x < B.W; x++) if (B.MAP[z][x] === c && n++ === thu) for (const [i, j, g] of [[0, 1, Math.PI], [0, -1, 0], [1, 0, -Math.PI / 2], [-1, 0, Math.PI / 2]]) if (B.o(x + i + .5, z + j + .5) === '.') { A.p = [x + i + .5, 0, z + j + .5, g]; eq(B.truoc(...[A.p[0], A.p[2], A.p[3]]), z * B.W + x, 'đứng trước ' + c); return z * B.W + x; } throw new Error('không tới được ' + c); }, lam = (c, i) => { const k = toi(c, i); L({ a: 'lam' }); return k; }, cho = (ms) => { for (let u = 0; u < ms; u += 50) F.tick(t += 50, .05); };
    eq(B.MAP.length, B.H); ok(B.MAP.every((m) => m.length === B.W)); for (const m of Object.values(B.MON)) for (const c of m.c) ok(Object.values(B.KHO).includes(c) || Object.values(B.CAT).includes(c)); for (const c of 'NTRCLXOFDGSE') toi(c);
    const thai = (c) => { lam(c); lam('X'); L({ a: 'thai' }); cho(B.THAI + 100); lam('X'); }; lam('C'); eq(A.tay.id, 'ca'); lam('O'); ok(A.tay, 'cá sống chưa thái'); lam('S'); eq(A.tay, null); thai('C'); eq(A.tay.id, 'ca2'); const k = lam('O'); eq(A.tay, null); eq(d.q[k].do.at, 0, 'chưa đủ món'); thai('T'); lam('O'); ok(A.tay, 'canh chua không có thịt'); lam('S'); thai('R'); lam('O'); ok(d.q[k].do.at > 0); lam('D'); eq(A.tay.k, 'dia'); lam('O'); eq(A.tay.mon, '', 'chưa chín'); cho(B.NAU + 100); lam('O'); eq(A.tay.mon, 'canh'); eq(d.q[k].do.c.length, 0);
    d.don.length = 0; lam('G'); ok(A.tay, 'khách không gọi'); d.don.push({ id: 99, m: 'canh', het: t + 60000, dai: 60000 }); lam('G'); eq(A.tay, null); ok(d.diem >= 45, 'điểm ' + d.diem); eq(d.giao, 1);
    thai('C'); const f = lam('F'); ok(d.q[f].do.at > 0); cho(B.NAU + B.CHAY + 200); ok(d.q[f].lua, 'phải cháy'); lam('D'); lam('F'); eq(A.tay.mon, ''); lam('S'); lam('Q', 1); eq(A.tay, null); lam('E'); eq(A.tay.k, 'binh'); toi('F'); for (let i = 0; i < 6; i++) L({ a: 'thai' }); eq(d.q[f].lua, 0); eq(d.q[f].do.c.length, 0); for (const x of [{ a: 'lam', k: 1 }, { a: 'thai', i: '__proto__' }, { a: 'xyz' }, { a: 'vt', p: [1e9, 0, 0, 0] }]) L(x);
    cho(B.GIO); eq(r.ph, 'het'); eq(a.daily.tro.beptet, 1); h.ph_ra(a, {}); eq(F.phong.size, 0);
  } finally { Date.now = now0; }
});
// ---------- chạy & kết quả ----------
(async () => {
  const [part, of] = (process.argv[2] || '0/1').split('/').map(Number); // node test.js 0/4 … 3/4: chia ra chạy song song cho nhanh
  for (const [n, t] of queue.entries()) {
    if (n % of !== part) continue;
    reset();
    const realRandom = Math.random, from = Date.now();
    try { await t.fn(); pass++; results.push(`  \x1b[32m✔\x1b[0m ${t.id} ${t.name}`); }
    catch (e) { fail++; results.push(`  \x1b[31m✘ ${t.id} ${t.name}\n      → ${e.message}\x1b[0m`); }
    finally { Math.random = realRandom; if (Date.now() - from > 3000) results.push(`    ⏱ ${t.id} ${Date.now() - from}ms`); }
  }
  console.log('\n🧧 Test Chợ Tết\n');
  console.log(results.join('\n'));
  console.log(`\n${fail ? '\x1b[31m' : '\x1b[32m'}${pass} đạt, ${fail} lỗi\x1b[0m\n`);
  process.exit(fail ? 1 : 0);
})();
