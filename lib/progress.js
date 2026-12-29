'use strict';
// Giữ chân người chơi: lì xì điểm danh, nhiệm vụ ngày, thành tựu + danh hiệu, BXH tuần.
// Mọi mốc ngày/tuần tính theo giờ Việt Nam (S.vnDay / S.vnWeek).
const core = require('./core');
const { S, players, toast, toastAll, netWorth, fmt, short } = core;

const STAT_OF = {
  bc_win: 'bcWins', race_win: 'raceWins', cd_win: 'cdWins', daga_win: 'dagaWins',
  rps_win: 'rpsWins', loto_win: 'lotoWins', boc: 'bocs', boc_jackpot: 'jackpots', pick: 'picks', nien: 'niens', prank: 'pranks', ban_ca: 'bancas',
  beg: 'begs', que: 'ques', rare: 'rareBought', tet: 'tetBought', den: 'lanterns', oaq_win: 'oaqWins', ngua_win: 'nguaWins', caro_win: 'caroWins', cot_win: 'cotWins', ochu_win: 'ochuWins', thiep: 'thieps', noi: 'noi', nieu: 'nieu', cong: 'cong', nem_con: 'nemCon', nhay_sap: 'nhaySap', lai_do: 'laiDo', cho_ca: 'choCa', gap: 'gapThu', keo_co: 'keoCo', gc_win: 'gcWins', keo_win: 'keoWins', quiz: 'quizzes', taxi: 'taxis',
};
const BIEN = ['ca_nuc', 'muc', 'ca_thu', 'tom_hum', 'ca_ngu'];
const FISH = ['ca_ro', 'ca_chep', 'tom', 'ca_loc', 'ca_vang']; // cân nặng con to nhất từng loài nằm ở stats.w_<loài>
const ACH_RULES = {
  tan_binh: (p) => p.stats.games >= 1,
  dai_gia: (p) => netWorth(p) >= 10e6,
  ty_phu: (p) => netWorth(p) >= 50e6,
  dong_doi: (p) => p.stats.caNv >= 10,
  an_dam: (p) => p.stats.bestWin >= 1e6,
  chay_tui: (p) => p.money <= 0 && p.stats.games >= 1,
  con_no: (p) => p.stats.begs >= 10,
  vua_bau_cua: (p) => p.stats.bcWins >= 30,
  than_dua: (p) => p.stats.raceWins >= 15,
  than_bai: (p) => p.stats.cdWins >= 20,
  chien_than_ga: (p) => p.stats.dagaWins >= 15,
  ke_bua: (p) => p.stats.rpsWins >= 10,
  trum_loto: (p) => p.stats.lotoWins >= 5,
  tay_nhanh: (p) => p.stats.picks >= 50,
  diet_nien: (p) => p.stats.niens >= 5,
  trung_doc_dac: (p) => p.stats.jackpots >= 1,
  sat_ca: (p) => p.stats.bancas >= 200,
  du_bo_ca: (p) => S.dexCount(p.stats) >= S.BANCA.FISH.length,
  nghich_phao: (p) => p.stats.pranks >= 30,
  chuyen_can: (p) => p.daily.streak >= 7,
  tin_que: (p) => p.stats.ques >= 7,
  so_huong: (p) => p.stats.daicat >= 1,
  suu_tam: (p) => p.owned.some((id) => S.ITEMS[id] && S.ITEMS[id].rare),
  dan_choi_tet: (p) => p.stats.tetBought >= 1,
  ban_nho: (p) => p.owned.some((id) => S.ITEMS[id] && S.ITEMS[id].slot === 'pet'),
  su_ngu: (p) => FISH.every((id) => p.stats['w_' + id] > 0), ky_thu: (p) => p.stats.oaqWins >= 5, dong_vui: (p) => p.bb.f.length >= 3, su_ke: (p) => p.stats.gcWins >= 20, kheo_chuc: (p) => p.stats.thieps >= 10, hay_chu: (p) => p.stats.ochuWins >= 7, ky_vuong: (p) => p.stats.cotWins >= 5, cao_co: (p) => p.stats.caroWins >= 5, ky_ma: (p) => p.stats.nguaWins >= 5, keo_co: (p) => p.stats.keoWins >= 3,
  trang_nguyen: (p) => p.stats.quizzes >= 20, thap_den: (p) => p.stats.lanterns >= 10,
  cham_chi: (p) => p.stats.quests >= 20,
  an_cu: (p) => core.houseOf(p) >= 1, phu_ong: (p) => core.houseOf(p) >= 3,
  nong_dan: (p) => p.stats.crops >= 200, can_thu: (p) => p.stats.fish >= 100, ca_than: (p) => p.stats.goldfish >= 1,
  chu_trai: (p) => p.stats.pens >= 30, chu_quan: (p) => !!p.quan, dau_bep: (p) => p.stats.skill >= 10,
  giao_hang: (p) => p.stats.orders >= 20, vo_dich_ca: (p) => p.stats.caThi >= 3, gop_co: (p) => p.stats.feast >= 50, do_doc: (p) => p.stats.caCap >= 5, rong_than: (p) => p.stats.caRong >= 1, diet_luong: (p) => p.stats.caRaid >= 5, keo_khoe: (p) => p.stats.keoCo >= 10, lai_do: (p) => p.stats.doTop >= 95, tan_thu: (p) => p.stats.tanThu >= 1, hai_trinh: (p) => p.stats.caAi >= 40, hoa_rong: (p) => p.stats.caHoaRong >= 1, huy_ca: (p) => p.stats.caHuy >= 30, linh_du: (p) => p.stats.caLinhCo === (1 << S.BANCA.LINH.length) - 1, dan_du: (p) => p.stats.caDanCo === 2 ** S.BANCA.DAN.length - 1, thu_bong: (p) => p.stats.thuBong >= 6, thu_du: (p) => p.stats.thuBong >= S.GAP.THU.length, ho_dep: (p) => p.stats.hoCa >= 8, ho_thuong: (p) => !!p.hc && p.hc.tim >= 20, mua_sap: (p) => p.stats.sapTop >= 95, tay_con: (p) => p.stats.nemCon >= 25, nghe_cong: (p) => p.stats.cong >= 60, mat_than: (p) => p.stats.nieu >= 20, canh_noi: (p) => p.stats.noi >= 10, gia_nhanh: (p) => p.stats.wins >= 5,
  ra_khoi: (p) => require('../public/shared.js').V.DANH.every((d) => d.b !== 5 || (p.trip && p.trip[d.id])), phuot: (p) => require('../public/shared.js').V.DANH.every((d) => d.b || (p.trip && p.trip[d.id])), xuyen_viet: (p) => require('../public/shared.js').V.DANH.every((d) => d.b > 2 || (p.trip && p.trip[d.id])), ve_nguon: (p) => require('../public/shared.js').V.DANH.every((d) => d.b !== 4 || (p.trip && p.trip[d.id])), leo_nui: (p) => require('../public/shared.js').V.DANH.every((d) => d.b !== 3 || (p.trip && p.trip[d.id])),
  tho_san: (p) => p.stats.kho >= 5, ngu_phu: (p) => BIEN.every((id) => p.stats['w_' + id] > 0),
  tai_xe: (p) => p.stats.taxis >= 30, tam_an: (p) => p.stats.huong >= 7,
  nghe_nhan: (p) => p.stats.crafts >= 50, tieu_thuong: (p) => p.stats.sales >= 50, hang_xom: (p) => p.stats.helps >= 30,
};

function blankStats() {
  return { games: 0, cong: 0, cotWins: 0, nemCon: 0, nhaySap: 0, laiDo: 0, doTop: 0, choCa: 0, hoCa: 0, gapThu: 0, thuBong: 0, caDanCo: 0, caKieu: 0, caHuy: 0, caHoaRong: 0, caLinh: 0, caLinhCo: 0, caTuan: 0, caNgay: 0, caNgayH: 0, caAi: 0, caAiN: 0, tanThu: 0, sapTop: 0, keoCo: 0, bestWin: 0, bcWins: 0, raceWins: 0, cdWins: 0, dagaWins: 0, rpsWins: 0, lotoWins: 0, bocs: 0, jackpots: 0, picks: 0, niens: 0, pranks: 0, bancas: 0, caDex2: 0, caDex: 0, caVe: 0, caVeAll: 0, caSung: 0, caNv: 0, caThi: 0, caRaid: 0, caNgoc: 0, caNo: 0, caSieu: 0, caCap: 0, caRong: 0, sung: 0, begs: 0, ques: 0, daicat: 0, pens: 0, skill: 0, orders: 0, feast: 0, noi: 0, nieu: 0, wins: 0, quests: 0, rareBought: 0, tetBought: 0, crops: 0, fish: 0, goldfish: 0, crafts: 0, sales: 0, helps: 0, lanterns: 0, oaqWins: 0, nguaWins: 0, caroWins: 0, ochuWins: 0, thieps: 0, gcWins: 0, keoWins: 0, quizzes: 0, taxis: 0, huong: 0, kho: 0, ...Object.fromEntries([...FISH, ...BIEN].map((id) => ['w_' + id, 0])) };
}
function blankDaily() { return { day: '', claimed: false, quests: [], fb: 0, beg: 0, pig: 0, thuyen: 0, trau: 0, got: 0, tl: 0, ca: 0, nieu: 0, cong: 0, con: 0, sap: 0, dota: 0, keo: 0, gap: 0, caDon: 0, caBi: 0, que: null, streak: 0, streakDay: '', gift: '', oaq: '', ngua: '', caro: '', cot: '', wk: { week: '', q: [] } }; }
// Nhiệm vụ tuần: cả chợ chung 3 việc, chọn theo tuần
function weekQuests(wk) { const r = core.seeded('tuan|' + wk), pool = Object.keys(S.WEEKLY), out = []; while (out.length < S.WEEKLY_N) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; }
function ensureWeek(p, t = core.time()) { const wk = S.vnWeek(t); if (p.daily.wk.week !== wk) { if (core.sangTuan) core.sangTuan(); /* trao giải đua phiếu tuần cũ trước khi ai bị xoá số */ p.daily.wk = { week: wk, q: weekQuests(wk).map((id) => ({ id, n: 0, done: false })) }; } return p.daily.wk; }

function genQuests(id, day) {
  const r = core.seeded(id + '|' + day), pool = Object.keys(S.QUESTS);
  const out = [];
  while (out.length < S.QUESTS_PER_DAY && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out.map((q) => ({ id: q, n: 0, done: false }));
}
// Sang ngày mới (00:00 giờ VN) thì làm mới lì xì, nhiệm vụ, quẻ, lượt góp ý
function ensureDay(p, t = core.time()) {
  const day = S.vnDay(t);
  if (p.daily.day === day) return p.daily;
  Object.assign(p.daily, { day, claimed: false, quests: genQuests(p.id, day), fb: 0, beg: 0, pig: 0, thuyen: 0, trau: 0, got: 0, tl: 0, ca: 0, nieu: 0, cong: 0, con: 0, sap: 0, dota: 0, keo: 0, gap: 0, caDon: 0, caBi: 0, que: null });
  return p.daily;
}

function claimLixi(p, t = core.time()) {
  const d = ensureDay(p, t);
  if (d.claimed) return toast(p, '🧧 Hôm nay bạn điểm danh rồi, mai quay lại nhé!');
  d.streak = d.streakDay === S.addDays(d.day, -1) ? (d.streak % 7) + 1 : 1;
  d.streakDay = d.day; d.claimed = true;
  const amt = S.STREAK[d.streak - 1];
  p.money += amt;
  toast(p, `🧧 Điểm danh ngày ${d.streak}/7: nhận ${fmt(amt)}!${d.streak < 7 ? ` Mai vào tiếp được ${short(S.STREAK[d.streak])}.` : ' Đủ 7 ngày, mai quay lại vòng mới.'}`, 'win');
  checkAch(p);
}

// Ghi nhận một việc vừa làm: cộng thống kê, tiến độ nhiệm vụ, kiểm tra thành tựu
const cleanTT = (d) => S.TANTHU.VIEC.map(([, k], i) => (Array.isArray(d) && Number.isInteger(d[i]) && d[i] > 0 ? Math.min(d[i], k) : 0));
function tanThu(p, ev, n) { // sổ tân thủ: xong việc nào thưởng việc đó, đủ mười việc có quà lớn, mỗi tài khoản một lần
  if (p.stats.tanThu) return; const V = S.TANTHU.VIEC, i = V.findIndex((q) => q[0] === ev); if (i < 0) return; const d = p.tt || (p.tt = cleanTT()), [, k, txt, tien, ve] = V[i]; if (d[i] >= k) return;
  d[i] = Math.min(k, d[i] + n); if (d[i] < k) return; p.money += tien; p.stats.caVe += ve; const con = V.filter((q, j) => d[j] < q[1]).length;
  toast(p, `🌱 Sổ tân thủ: ${txt}. Thưởng ${tien ? fmt(tien) : ve + ' phiếu'}${con ? `, còn ${con} việc` : ''}`, 'win');
  if (!con) { p.stats.tanThu = 1; p.money += S.TANTHU.QUA; toast(p, `🌱 Bạn làm xong Sổ tân thủ, chợ tặng ${fmt(S.TANTHU.QUA)} và danh hiệu Dân chợ chính hiệu!`, 'big'); toastAll(`🌱 ${p.name} đã quen hết đường đi nước bước trong chợ, chào mừng dân chợ chính hiệu!`); }
}
function track(p, ev, n = 1, t = core.time()) {
  if (!p || !p.daily) return;
  if (STAT_OF[ev]) p.stats[STAT_OF[ev]] += n;
  if (!p.username) return; // nhiệm vụ & thành tựu chỉ dành cho tài khoản
  tanThu(p, ev, n);
  const d = ensureDay(p, t);
  for (const q of d.quests) {
    if (q.id !== ev || q.done) continue;
    const def = S.QUESTS[q.id];
    q.n = Math.min(def.goal, q.n + n);
    if (q.n >= def.goal) {
      q.done = true; p.money += def.reward; p.stats.quests++;
      toast(p, `📜 Xong nhiệm vụ "${S.questText(q.id)}": +${fmt(def.reward)}`, 'win');
    }
  }
  for (const q of ensureWeek(p, t).q) {
    if (q.id !== ev || q.done) continue; const def = S.WEEKLY[q.id]; q.n = Math.min(def.goal, q.n + n);
    if (q.n >= def.goal) { q.done = true; p.money += def.reward; toast(p, `🗓️ Xong nhiệm vụ tuần "${def.txt.replace('{n}', def.goal)}": +${fmt(def.reward)}`, 'big'); }
  }
  checkAch(p);
}

// Kết thúc một ván có cược: game = bc / race / cd / daga / loto, net = lãi (âm là lỗ)
function round(p, game, net, t = core.time()) {
  if (!p || !p.stats) return;
  p.stats.games++;
  if (net > p.stats.bestWin) p.stats.bestWin = net;
  seasonNet(p, net, t);
  track(p, game + '_play', 1, t);
  if (net > 0) track(p, game + '_win', 1, t);
  if (net >= 300000) track(p, 'big_win', 1, t);
  checkAch(p);
}

// Lãi BXH tuần: chỉ tiền thắng thua từ cược với nhà cái (không tính lì xì, nhiệm vụ, sự kiện, oẳn tù tì)
function seasonNet(p, delta, t = core.time()) {
  if (!p.season) return;
  const wk = S.vnWeek(t);
  if (p.season.week !== wk) p.season = { week: wk, profit: 0, prev: p.season.week ? { week: p.season.week, profit: p.season.profit } : null };
  p.season.profit += Math.round(delta);
}
const profitIn = (p, wk) => (!p.season ? 0 : p.season.week === wk ? p.season.profit : p.season.prev && p.season.prev.week === wk ? p.season.prev.profit : 0);

function checkAch(p) {
  if (!p || !p.username) return;
  for (const id of Object.keys(ACH_RULES)) {
    if (p.ach.includes(id)) continue;
    let ok = false; try { ok = ACH_RULES[id](p); } catch { }
    if (ok) {
      p.ach.push(id);
      toastAll(`🏅 ${p.name} mở khoá thành tựu "${S.ACHIEVEMENTS[id].name}"!`, 'ach');
    }
  }
}
const titlesOf = (p) => [...p.ach.map((id) => S.ACHIEVEMENTS[id].name), ...p.wtitles];
function setTitle(p, label) {
  if (label === '' || label === null) { p.title = ''; return; }
  if (typeof label === 'string' && titlesOf(p).includes(label)) p.title = label;
}
const luck = (p, t = core.time()) => (p.daily && p.daily.que && p.daily.day === S.vnDay(t) ? p.daily.que.kind : null); // 'daicat' | 'cat' | 'binh' | 'hung' | null

// ---------- BXH tuần ----------
const season = { week: '', closed: new Set(), store: null, last: null, busy: 0 };
function weekTop(t = core.time(), n = 10) {
  const wk = S.vnWeek(t);
  return [...players.values()].filter((p) => p.username).map((p) => ({ id: p.id, name: p.name, profit: profitIn(p, wk), on: !!p.ws }))
    .filter((x) => x.profit !== 0).sort((a, b) => b.profit - a.profit).slice(0, n);
}
// Chốt một tuần: trao thưởng + danh hiệu cho top 3 (lãi phải dương). Gọi lại nhiều lần cũng chỉ chốt một lần.
function closeSeason(wk) {
  if (season.closed.has(wk)) return null;
  season.closed.add(wk);
  const rows = [...players.values()].filter((p) => p.username).map((p) => ({ p, profit: profitIn(p, wk) }))
    .filter((x) => x.profit > 0).sort((a, b) => b.profit - a.profit);
  const top = rows.slice(0, 10).map((x, i) => ({ rank: i + 1, id: x.p.id, name: x.p.name, profit: x.profit }));
  rows.slice(0, 3).forEach(({ p }, i) => {
    const title = `${S.SEASON_TITLES[i]} ${S.weekLabel(wk)}`;
    if (p.wtitles.includes(title)) return; // danh hiệu ghi cùng lúc với tiền: có rồi nghĩa là tuần này đã thưởng
    p.money += S.SEASON_REWARD[i]; p.wtitles.push(title);
    toast(p, `🏆 Bạn đứng hạng ${i + 1} BXH ${S.weekLabel(wk)}: thưởng ${fmt(S.SEASON_REWARD[i])} và danh hiệu "${title}"!`, 'big');
  });
  const doc = { _id: wk, top, closedAt: new Date() };
  season.last = doc;
  if (top.length) toastAll(`🏆 Chốt BXH ${S.weekLabel(wk)}: ${top.slice(0, 3).map((x) => `${x.rank}. ${x.name} +${short(x.profit)}`).join(' · ')}`, 'big');
  if (season.store) keepSeason(doc);
  return doc;
}
async function keepSeason(doc) { // ghi cho bằng được, lỗi thì 3 giây sau thử lại
  season.busy++;
  for (; ;) try { await season.store.saveSeason(doc); break; } catch (e) { console.error('[!] Lỗi lưu BXH tuần, thử lại sau 3 giây:', e.message); await new Promise((r) => setTimeout(r, 3000).unref()); }
  season.busy--;
}
// Gọi mỗi tick: sang tuần mới thì chốt các tuần cũ còn dang dở
function tickSeason(t = core.time()) {
  const wk = S.vnWeek(t);
  if (wk === season.week) return;
  season.week = wk;
  const old = new Set();
  for (const p of players.values()) {
    if (!p.season) continue;
    if (p.season.week && p.season.week < wk) old.add(p.season.week);
    if (p.season.prev && p.season.prev.week < wk) old.add(p.season.prev.week);
  }
  for (const w of [...old].sort()) closeSeason(w);
}

function pubFor(p, t = core.time()) { // phần riêng gửi cho từng người
  const d = ensureDay(p, t);
  return {
    tt: p.username && !p.stats.tanThu ? p.tt || (p.tt = cleanTT()) : null, day: d.day, claimed: d.claimed, streak: d.claimed ? d.streak : (d.streakDay === S.addDays(d.day, -1) ? d.streak % 7 : 0),
    wk: ensureWeek(p, t).q, quests: d.quests, caDon: d.caDon, caBi: d.caBi, mot: ['oaq', 'ngua', 'caro', 'cot'].filter((k) => d[k] === d.day), que: d.que, fbLeft: Math.max(0, S.FEEDBACK_LIMIT - d.fb),
    ach: p.ach, title: p.title, titles: titlesOf(p), stats: p.stats, profit: profitIn(p, S.vnWeek(t)),
  };
}

module.exports = {
  cleanTT,
  blankStats, blankDaily, genQuests, weekQuests, ensureWeek, ensureDay, claimLixi, track, round, seasonNet, profitIn, checkAch,
  titlesOf, setTitle, luck, weekTop, closeSeason, tickSeason, season, pubFor, ACH_RULES,
};
