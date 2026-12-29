'use strict';
// NỒI BÁNH CHƯNG LÀNG ở Nhà làng: cả chợ góp nếp, lá dong, thịt rồi cùng canh lửa, chín thì chia bánh theo công góp. Số liệu ở V.NOI.
// Góp tính theo giá trị món (1 điểm = 1k). Lửa giữ trong vạch xanh càng lâu bánh càng ngon, phần chia càng nhiều. Không ai mất trắng: hệ số thấp nhất vẫn trên 1.
const S = require('../public/village-data.js');
const core = require('../lib/core');
const guard = require('../lib/guard');
const { checkAch } = require('../lib/progress');
const { players, toast, toastAll, inZone, fmt } = core;
const V = S.V, K = 1000;

module.exports = (vil) => { // vil: { time, give, take, itemName, tell, earn }
  const { time, give, take, itemName, tell, earn } = vil, C = V.NOI;
  const blank = () => ({ ph: 'gop', until: 0, by: {}, cui: {}, lua: C.LUA0, at: 0, dep: 0, tong: 0 });
  let d = blank(), cnt = { day: '', by: {} }, last = null, dirty = false, writing = 0, nhac = 0;
  const pt = (id) => Math.round(V.item(id).v / K);
  const nap = (p) => { const day = S.vnDay(time()); if (cnt.day !== day) cnt = { day, by: {} }; return cnt.by[p.token] || 0; }; // số nồi đã góp hôm nay
  const cong = (o) => Object.values(o).reduce((a, b) => a + b, 0);

  function check(p) {
    if (!core.playing()) return false;
    if (!inZone(p, 'nhalang')) { toast(p, 'Tới sân Nhà làng, chỗ nồi bánh chưng'); return false; }
    if (!d.by[p.token] && !d.cui[p.token] && nap(p) >= C.NGAY) { toast(p, `Hôm nay bạn góp đủ ${C.NGAY} nồi rồi, nhường bà con với`); return false; }
    return !guard.blocked(p);
  }
  function joined(p) { if (!d.by[p.token] && !d.cui[p.token]) { const n = nap(p); cnt.by[p.token] = n + 1; } }
  function gop(p, m) {
    const id = m.id, n = Number.isInteger(m.n) && m.n > 0 ? m.n : 0; if (!C.GOP.includes(id) || !n || !check(p)) return;
    if (d.ph !== 'gop') return toast(p, d.ph === 'nau' ? 'Nồi đang sôi rồi, giờ chỉ cần thêm củi' : 'Đang vớt bánh, chờ nồi sau nghen');
    const mine = d.by[p.token] || 0, k = Math.min(n, Math.floor((C.TOI_DA - mine) / pt(id))); if (k < 1) return toast(p, 'Bạn góp nhiều rồi, để phần cho người khác');
    if (!take(p, id, k)) return toast(p, `Cần đủ ${itemName(id, k)}`);
    joined(p); if (!d.until) { d.until = time() + C.CHO; toastAll(`🍲 ${p.name} vừa nhóm nồi bánh chưng ở Nhà làng! Còn ${C.CHO / 60000} phút góp nếp, lá dong, thịt`, 'big'); }
    d.by[p.token] = mine + k * pt(id); dirty = true; guard.busyWork(p); toast(p, `🍲 Đã góp ${itemName(id, k)} vào nồi`, 'win');
  }
  function cui(p) {
    if (!check(p)) return; if (d.ph !== 'nau') return toast(p, 'Nồi chưa bắc lên bếp');
    burn(time()); const da = d.cui[p.token] || 0; if (da >= C.CUI_MAX) return toast(p, 'Bạn canh lửa giỏi lắm, để người khác thêm củi với');
    if (d.lua > 100 - C.CUI / 2) return toast(p, 'Lửa đang lớn lắm, thêm nữa là khê nồi!');
    if (!take(p, 'go', 1)) return toast(p, 'Hết củi rồi, vào Rừng tre đốn thêm');
    joined(p); d.cui[p.token] = da + 1; d.lua = Math.min(100, d.lua + C.CUI); dirty = true;
  }
  function burn(t) { // tính lửa theo từng giây tới bây giờ, máy chủ có nghỉ giữa chừng cũng không lệch
    const end = Math.min(t, d.until);
    while (d.at + 1000 <= end) { d.at += 1000; d.tong++; d.lua = Math.max(0, d.lua - C.TAT); if (d.lua < C.NHO) d.lua += C.CUI; if (d.lua >= C.XANH[0] && d.lua <= C.XANH[1]) d.dep++; }
  }
  const heso = () => C.HE[0] + (C.HE[1] - C.HE[0]) * (d.tong ? d.dep / d.tong : 0);
  function vot(t) {
    const hs = heso(), gia = V.item('banh').v, ds = new Set([...Object.keys(d.by), ...Object.keys(d.cui)]); let banh = 0;
    for (const id of ds) {
      const p = players.get(id); if (!p) continue;
      const v = Math.round(((d.by[id] || 0) + (d.cui[id] || 0) * pt('go')) * K * hs), n = Math.floor(v / gia); banh += n;
      if (n) give(p, 'banh', n); const du = v - n * gia ? earn(p, v - n * gia) : 0; p.stats.noi++; checkAch(p);
      tell(p, `🍲 Vớt bánh! Phần của bạn: ${[n ? itemName('banh', n) : '', du ? '+' + fmt(du) : ''].filter(Boolean).join(' và ')}`, 'win');
    }
    last = { n: ds.size, hs: Math.round(hs * 100) / 100 };
    toastAll(`🍲 Nồi bánh chưng làng đã chín${hs > (C.HE[0] + C.HE[1]) / 2 ? ', xanh đều dền dẻo' : ''}! ${ds.size} người cùng canh nồi`, 'big');
    d = { ...blank(), ph: 'nghi', until: t + C.NGHI }; dirty = true;
  }
  function tick() {
    const t = time();
    if (d.ph === 'gop') { if (d.until && t >= d.until) { d.ph = 'nau'; d.at = t; d.until = t + C.NAU; d.lua = C.LUA0; dirty = true; nhac = t; toastAll(`🔥 Nồi bánh chưng đã lên bếp ở Nhà làng, ai có củi ra canh lửa với! ${C.NAU / 60000} phút nữa chín`, 'big'); } return; }
    if (d.ph === 'nau') { burn(t); if (t >= d.until) return vot(t); if (t - nhac > 15000) { nhac = t; dirty = true; } return; } // lưu lửa mỗi 15 giây
    if (t >= d.until) { d = blank(); dirty = true; }
  }
  const pub = (p) => ({ ph: d.ph, until: d.until, lua: Math.round(d.lua), he: Math.round(heso() * 100) / 100, n: new Set([...Object.keys(d.by), ...Object.keys(d.cui)]).size, tong: cong(d.by) + cong(d.cui) * pt('go'), gop: d.by[p.token] || 0, cui: d.cui[p.token] || 0, nay: nap(p), last });
  const worthOf = (p) => Math.floor(((d.by[p.token] || 0) + (d.cui[p.token] || 0) * pt('go')) * K / 2);

  async function load(st) {
    if (dirty) return; const o = await st.getMeta('noibanh'); if (dirty || !o || !o.d) return;
    const int = (v) => (core.isNum(v) ? Math.max(0, Math.round(v)) : 0), map = (m, max) => Object.fromEntries(Object.entries(m || {}).filter(([k]) => players.has(k)).map(([k, n]) => [k, Math.min(max, int(n))]).filter(([, n]) => n));
    const q = o.d; if (!['gop', 'nau', 'nghi'].includes(q.ph)) return;
    d = { ph: q.ph, until: int(q.until), by: map(q.by, C.TOI_DA), cui: map(q.cui, C.CUI_MAX), lua: Math.min(100, core.isNum(q.lua) ? Math.max(0, q.lua) : C.LUA0), at: int(q.at), dep: int(q.dep), tong: int(q.tong) };
    d.until = Math.min(d.until, time() + C.NAU); if (d.ph === 'nau' && d.until - d.at > C.NAU) d.at = d.until - C.NAU; // số liệu lạ thì không để vòng lặp chạy quá một nồi
    if (o.cnt && typeof o.cnt.day === 'string') cnt = { day: o.cnt.day, by: map(o.cnt.by, 99) };
  }
  async function save(st) {
    if (!dirty) return; dirty = false; writing++;
    try { await st.setMeta('noibanh', JSON.parse(JSON.stringify({ d, cnt }))); } catch (e) { dirty = true; console.error('[!] Lỗi lưu nồi bánh:', e.message); } finally { writing--; }
  }
  return { tick, pub, worthOf, load, save, busy: () => writing > 0, reset() { d = blank(); cnt = { day: '', by: {} }; last = null; dirty = false; }, handlers: { v_noi: gop, v_cui: cui } };
};
