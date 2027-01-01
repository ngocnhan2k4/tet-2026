'use strict';
// BẢNG TIN: đăng ảnh chụp trong game cho cả chợ xem, thả cảm xúc, bình luận, trang riêng của từng người. Ảnh giữ 30 ngày, không giới hạn số bài.
// Ảnh gửi qua POST /api/anh (ổ cắm chỉ nhận gói nhỏ) rồi lệnh bt_dang mới thành bài. Ảnh nằm trên đĩa máy chủ, phần chữ nằm trong kho dữ liệu.
// Chuyện đáng khoe do máy chủ ghi (core.khoe), nên số tiền, tên con cá trên bài là thật, không tự gõ vào được.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const core = require('../lib/core'), admin = require('../lib/admin'), quanly = require('../lib/quanly'), TG = require('../lib/telegram');
const { S, players, now, time, online, send, toast, toastAll, cleanText } = core;
const C = S.BANGTIN, MA = /^[a-f0-9]{16}$/, LOAI = ['anh', 'ca', 'tro', 'nha', 'do'];
let bai = [], dang = new Set(), xoa = new Set(), ghi = 0, lastGhi = 0, lastDon = 0, bytes = 0, baoDay = 0; // bai xếp từ cũ tới mới
const kho = { // ảnh: chạy thật thì ra tệp, chạy thử thì giữ trong bộ nhớ
  dir: null, mem: new Map(), tep: (id) => path.join(kho.dir, id + '.jpg'),
  async cat(id, b) { if (!kho.dir) return void kho.mem.set(id, b); await fs.promises.writeFile(kho.tep(id) + '.tam', b); await fs.promises.rename(kho.tep(id) + '.tam', kho.tep(id)); },
  async lay(id) { if (!kho.dir) return kho.mem.get(id) || null; try { return await fs.promises.readFile(kho.tep(id)); } catch { return null; } },
  bo(id) { if (!kho.dir) return void kho.mem.delete(id); fs.promises.unlink(kho.tep(id)).catch((e) => { if (e.code !== 'ENOENT') console.error('[!] Không xoá được ảnh bảng tin:', e.message); }); },
};
const tim = (id) => (typeof id === 'string' && bai.find((b) => b._id === id)) || null;
const ten = (uid, cu) => { const q = players.get(uid); return q ? q.name : cu || 'Người cũ'; };
const sua = (b) => { dang.add(b); };
const clean = (d) => ({ xem: d && Number.isFinite(d.xem) ? d.xem : 0, moi: d && Number.isInteger(d.moi) && d.moi > 0 ? Math.min(99, d.moi) : 0, tb: d && Array.isArray(d.tb) ? d.tb.filter((x) => x && typeof x.u === 'string' && typeof x.id === 'string' && (x.k === 'tim' || x.k === 'bl') && Number.isFinite(x.at)).slice(-C.BAO) : [] });

/* ---- ảnh ---- */
function khoAnh(b) { // đúng là JPEG thì trả [rộng, cao], không thì null
  if (!Buffer.isBuffer(b) || b.length < 200 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff || b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) return null;
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) return null; const m = b[i + 1]; if (m === 0xff) { i++; continue; }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { const h = b.readUInt16BE(i + 5), w = b.readUInt16BE(i + 7); return w >= 160 && h >= 120 && w <= C.RONG && h <= C.RONG ? [w, h] : null; }
    if (m === 0xda || m === 0xd9) return null; const l = b.readUInt16BE(i + 2); if (l < 2) return null; i += 2 + l;
  }
  return null;
}
async function nhan(req, res, { sendJson, userFromSession }) {
  const thoi = (ma, error) => { sendJson(res, ma, { ok: false, error }); req.resume(); };
  const phien = (/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '') || [])[1], p = phien ? await userFromSession(phien) : null;
  if (!p || !p.ws || p.ban > now()) return thoi(401, 'Vào chợ rồi mới đăng ảnh được');
  if (quanly.tatRoi('bt_dang')) return thoi(403, 'Ngọc Nhân đang tạm đóng việc đăng ảnh');
  if (p.mute > now()) return thoi(403, 'Bạn đang bị khoá chat nên chưa đăng được');
  if (Number(req.headers['content-length']) > C.NANG) return thoi(413, 'Ảnh nặng quá');
  if (now() - (p.lastAnh || 0) < 2000) return thoi(429, 'Từ từ, chờ vài giây rồi gửi lại nhé'); p.lastAnh = now();
  const b = await new Promise((xong) => {
    const ds = []; let n = 0, du = false;
    req.on('data', (c) => { n += c.length; if (n <= C.NANG) ds.push(c); else if (!du) { du = true; ds.length = 0; xong(null); } });
    req.on('end', () => xong(du ? null : Buffer.concat(ds))); req.on('error', () => xong(null)); req.on('close', () => xong(null));
  });
  if (res.destroyed) return; if (!b) return sendJson(res, 413, { ok: false, error: 'Ảnh nặng quá' });
  const k = khoAnh(b); if (!k) return sendJson(res, 400, { ok: false, error: 'Ảnh này không đọc được' });
  p.btAnh = { b, w: k[0], h: k[1], at: now() }; sendJson(res, 200, { ok: true });
}
async function tra(req, res, p) { // ảnh nằm sau cửa mã mời như mọi tệp khác
  const id = (/^\/bt\/([a-f0-9]{16})\.jpg$/.exec(p) || [])[1], b = id && tim(id) ? await kho.lay(id) : null;
  if (!b) { res.writeHead(404, { 'Cache-Control': 'no-store' }); return res.end('404'); }
  res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': b.length, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'", 'X-Robots-Tag': 'noindex' }); res.end(req.method === 'HEAD' ? undefined : b);
}

/* ---- xem ---- */
const cmt = (p, b, c) => ({ id: c.id, u: c.u, n: ten(c.u, c.n), s: c.s, at: c.at, x: c.u === p.id || b.u === p.id || admin.isAdmin(p) ? 1 : 0 });
function xemBai(p, b, du) {
  const q = players.get(b.u), t = [0, 0, 0]; for (const k of Object.values(b.tim)) t[k]++;
  return { id: b._id, u: b.u, n: ten(b.u, b.n), lk: q ? q.look : null, ti: q ? q.title || '' : '', l: b.l, s: b.s, kh: b.kh, at: b.at, w: b.w, h: b.h, t, toi: Object.prototype.hasOwnProperty.call(b.tim, p.id) ? b.tim[p.id] : -1, nb: b.bl.length, bl: (du ? b.bl : b.bl.slice(-2)).map((c) => cmt(p, b, c)), x: b.u === p.id || admin.isAdmin(p) ? 1 : 0 };
}
function danhSach(p, m) {
  const t = now(); if (t - (p.lastBt || 0) < 150) return; p.lastBt = t; p.btMo = t;
  const ai = typeof m.ai === 'string' ? m.ai : '', q = ai ? players.get(ai) : null; if (ai && (!q || !q.username)) return send(p, { t: 'bt', ds: { ai, truoc: 0, tin: [], het: 1, ho: null } });
  const truoc = Number.isFinite(m.truoc) && m.truoc > 0 ? m.truoc : 0, ra = [], cua = ai ? bai.filter((b) => b.u === ai) : bai;
  let i = cua.length - 1; while (truoc && i >= 0 && cua[i].at >= truoc) i--; for (; i >= 0 && ra.length < C.TRANG; i--) ra.push(xemBai(p, cua[i]));
  if (!ai && !truoc) p.bt.xem = Math.max(p.bt.xem, bai.length ? bai[bai.length - 1].at : 0);
  send(p, { t: 'bt', ds: { ai, truoc, tin: ra, het: i < 0 ? 1 : 0, ho: q && !truoc ? { id: q.id, n: q.name, lk: q.look, ti: q.title || '', on: q.ws ? 1 : 0, bai: cua.length, tim: cua.reduce((s, b) => s + Object.keys(b.tim).length, 0), bl: cua.reduce((s, b) => s + b.bl.length, 0) } : undefined } });
}
function mot(p, m) { const b = tim(m.id), t = now(); if (t - (p.lastBt1 || 0) < 120) return; p.lastBt1 = t; p.btMo = t; if (!b) return send(p, { t: 'bt', mat: String(m.id).slice(0, 16) }); send(p, { t: 'bt', tin: xemBai(p, b, true), du: 1 }); }
function bao(b) { const t = now(); for (const q of online()) if (q.btMo && t - q.btMo < 1800000) send(q, { t: 'bt', tin: xemBai(q, b) }); }
function baoChu(b, p, k, chu) { // báo cho chủ bài, lúc vắng thì vào chợ sẽ thấy
  const q = players.get(b.u); if (!q || q === p) return; if (k === 'tim' && q.bt.tb.some((x) => x.k === 'tim' && x.u === p.id && x.id === b._id)) return;
  q.bt.tb.push({ k, u: p.id, id: b._id, at: time(), s: k === 'tim' ? b.tim[p.id] : chu.slice(0, 60) }); if (q.bt.tb.length > C.BAO) q.bt.tb.shift(); q.bt.moi = Math.min(99, q.bt.moi + 1);
  if (q.ws) toast(q, k === 'tim' ? `${C.TIM[b.tim[p.id]]} ${p.name} vừa thả cảm xúc vào ảnh của bạn` : `💬 ${p.name} bình luận ảnh của bạn: ${chu}`);
}
function thongBao(p) { const t = now(); if (t - (p.lastBtB || 0) < 300) return; p.lastBtB = t; p.bt.moi = 0; send(p, { t: 'bt', tb: p.bt.tb.filter((x) => tim(x.id)).map((x) => ({ k: x.k, u: x.u, n: ten(x.u), id: x.id, at: x.at, s: x.s })).reverse() }); }

/* ---- đăng, thả cảm xúc, bình luận, xoá ---- */
function camNoi(p) { if (p.mute > now()) { toast(p, `🔇 Bạn đang bị khoá chat, còn ${admin.left(p.mute)} phút`, 'lose'); return true; } return false; }
async function dangBai(p, m) {
  const a = p.btAnh, t = now(); if (!p.username || camNoi(p)) return; if (!a) return send(p, { t: 'bt', loi: 'Ảnh chưa gửi xong, bấm đăng lại nhé' });
  if (t - (p.lastDang || 0) < C.CACH) return send(p, { t: 'bt', loi: `Vừa đăng xong, chờ ${Math.ceil((C.CACH - t + p.lastDang) / 1000)} giây nữa nhé` });
  if (bytes + a.b.length > C.KHO) { if (t - baoDay > 6 * 3600e3) { baoDay = t; TG.notify('⚠️ Kho ảnh bảng tin đã đầy, chưa nhận thêm ảnh được.'); } return send(p, { t: 'bt', loi: 'Kho ảnh của chợ đang đầy, chờ ảnh cũ hết hạn nhé' }); }
  p.btAnh = null; p.lastDang = t; const k = (p.khoe || []).find((x) => x.id === m.k && t - x.at < C.KHOE), id = crypto.randomBytes(8).toString('hex');
  const b = { _id: id, u: p.id, n: p.name, l: k ? k.l : 'anh', s: cleanText(m.s, C.CHU), kh: k ? k.s : '', at: 0, w: a.w, h: a.h, b: a.b.length, tim: {}, bl: [] }; bytes += b.b; ghi++;
  try { await kho.cat(id, a.b); } catch (e) { bytes -= b.b; p.lastDang = 0; console.error('[!] Không lưu được ảnh bảng tin:', e.message); return send(p, { t: 'bt', loi: 'Máy chủ chưa lưu được ảnh, thử lại nhé' }); } finally { ghi--; }
  if (!players.has(p.id)) { bytes -= b.b; return kho.bo(id); } // tài khoản vừa bị xoá trong lúc lưu
  if (k) p.khoe = p.khoe.filter((x) => x !== k); b.at = Math.max(time(), bai.length ? bai[bai.length - 1].at + 1 : 0); bai.push(b); sua(b);
  send(p, { t: 'bt', dang: id }); toastAll(`📸 ${p.name} vừa đăng ảnh lên bảng tin${b.kh ? ': ' + b.kh : b.s ? ': ' + b.s : ''}`);
}
function tha(p, m) {
  const b = tim(m.id), t = now(); if (!b || !p.username || !Number.isInteger(m.k) || m.k < 0 || m.k >= C.TIM.length || t - (p.lastTha || 0) < 250) return; p.lastTha = t;
  if (Object.prototype.hasOwnProperty.call(b.tim, p.id) && b.tim[p.id] === m.k) delete b.tim[p.id]; else { b.tim[p.id] = m.k; baoChu(b, p, 'tim'); } sua(b); bao(b);
}
function binhLuan(p, m) {
  const b = tim(m.id), t = now(), s = cleanText(m.s, C.BL); if (!b || !s || !p.username || camNoi(p)) return;
  if (t - (p.lastBl || 0) < 1500) return toast(p, 'Từ từ, chờ một chút rồi bình luận tiếp nhé'); const cuoi = b.bl[b.bl.length - 1]; if (cuoi && cuoi.u === p.id && cuoi.s === s) return;
  if (b.bl.length >= C.BLMAX) return toast(p, 'Bài này đủ bình luận rồi'); p.lastBl = t; b.bl.push({ id: crypto.randomBytes(5).toString('hex'), u: p.id, n: p.name, s, at: time() }); sua(b); baoChu(b, p, 'bl', s); bao(b); send(p, { t: 'bt', tin: xemBai(p, b, true), du: 1 });
}
function xoaBl(p, m) {
  const b = tim(m.id), c = b && typeof m.c === 'string' ? b.bl.find((x) => x.id === m.c) : null; if (!c || !(c.u === p.id || b.u === p.id || admin.isAdmin(p))) return;
  b.bl = b.bl.filter((x) => x !== c); sua(b); bao(b); send(p, { t: 'bt', tin: xemBai(p, b, true), du: 1 });
}
function bo(b) { const i = bai.indexOf(b); if (i < 0) return; bai.splice(i, 1); dang.delete(b); xoa.add(b._id); bytes -= b.b; kho.bo(b._id); for (const q of online()) if (q.btMo) send(q, { t: 'bt', mat: b._id }); }
function xoaBai(id, ai) { // ai: người bấm xoá, là chủ bài hoặc quản lý
  const b = tim(id); if (!b || !(b.u === ai.id || admin.isAdmin(ai))) return false; bo(b); if (b.u !== ai.id) { console.log(`[bảng tin] ${ai.username} xoá bài của ${ten(b.u, b.n)}`); const q = players.get(b.u); if (q && q.ws) toast(q, '🗑️ Một ảnh của bạn trên bảng tin đã được quản lý gỡ xuống'); } return true;
}
function xoaCua(uid) { // xoá tài khoản: bài, bình luận, cảm xúc của người đó đi theo
  for (const b of bai.filter((x) => x.u === uid)) bo(b); for (const b of bai) { const n = b.bl.length; b.bl = b.bl.filter((c) => c.u !== uid); const co = Object.prototype.hasOwnProperty.call(b.tim, uid); delete b.tim[uid]; if (co || b.bl.length !== n) sua(b); }
  for (const q of players.values()) if (q.bt) q.bt.tb = q.bt.tb.filter((x) => x.u !== uid);
}

/* ---- chuyện đáng khoe, do các trò gọi ---- */
function khoe(p, l, s) { if (!p || !p.username || !p.ws || !LOAI.includes(l)) return; const k = { id: crypto.randomBytes(5).toString('hex'), l, s: String(s).slice(0, 90), at: now() }; p.khoe = [...(p.khoe || []).slice(-7), k]; send(p, { t: 'bt', khoe: { id: k.id, l, s: k.s } }); }
core.khoe = khoe;

/* ---- lưu trữ ---- */
function luu(t, het) {
  const st = core.store; if (!st || (!het && t - lastGhi < 2000) || (!dang.size && !xoa.size)) return; lastGhi = t;
  for (const b of dang) { ghi++; st.luuBai(JSON.parse(JSON.stringify(b))).catch((e) => { if (bai.includes(b)) dang.add(b); console.error('[!] Lỗi lưu bảng tin:', e.message); }).finally(() => { ghi--; }); } dang.clear();
  for (const id of xoa) { ghi++; st.xoaBai(id).catch((e) => { xoa.add(id); console.error('[!] Lỗi xoá bài bảng tin:', e.message); }).finally(() => { ghi--; }); } xoa.clear();
}
function tick(t) {
  luu(t); if (Math.abs(t - lastDon) < 60000) return; lastDon = t;
  for (const p of players.values()) if (p.btAnh && t - p.btAnh.at > 300000) p.btAnh = null; while (bai.length && time() - bai[0].at > C.GIU) bo(bai[0]);
}
async function nap(st, dir) {
  kho.dir = dir || null; if (dir) fs.mkdirSync(dir, { recursive: true }); const ds = await st.docBai(); bai = []; bytes = 0; dang.clear(); xoa.clear();
  for (const d of ds) { const at = +new Date(d.at); if (!MA.test(d._id) || typeof d.u !== 'string' || !at) continue; bai.push({ _id: d._id, u: d.u, n: String(d.n || ''), l: LOAI.includes(d.l) ? d.l : 'anh', s: cleanText(d.s, C.CHU), kh: String(d.kh || ''), at, w: d.w | 0, h: d.h | 0, b: d.b | 0, tim: Object.fromEntries(Object.entries(d.tim || {}).filter(([, k]) => k >= 0 && k < C.TIM.length)), bl: (Array.isArray(d.bl) ? d.bl : []).filter((c) => c && typeof c.s === 'string' && typeof c.u === 'string') }); }
  bai.sort((a, b) => a.at - b.at); bytes = bai.reduce((s, b) => s + b.b, 0);
  if (dir) for (const f of fs.readdirSync(dir)) { const id = f.slice(0, 16); if (!/^[a-f0-9]{16}\.jpg(\.tam)?$/.test(f) || tim(id)) continue; try { if (Date.now() - fs.statSync(path.join(dir, f)).mtimeMs > C.GIU + 86400000) fs.unlinkSync(path.join(dir, f)); } catch { } } // ảnh mồ côi: quá hạn mới dọn
}
const moi = (p) => { let n = 0; for (let i = bai.length - 1; i >= 0 && bai[i].at > p.bt.xem && n < 99; i--) if (bai[i].u !== p.id) n++; return n; };
module.exports = {
  clean, kho, khoAnh, nhan, tra, khoe, luu, nap, tick, xoaBai, xoaCua, busy: () => ghi > 0 || dang.size > 0 || xoa.size > 0, soBai: (uid) => bai.reduce((n, b) => n + (b.u === uid), 0), moiNhat: (n) => bai.slice(-n).reverse().map((b) => ({ id: b._id, n: ten(b.u, b.n), s: b.s, kh: b.kh, at: b.at })),
  open() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { bt: [moi(p), p.bt.moi] }; }, get bai() { return bai; }, get bytes() { return bytes; }, reset() { bai = []; dang.clear(); xoa.clear(); bytes = 0; kho.dir = null; kho.mem.clear(); },
  handlers: { bt_ds: danhSach, bt_xem: mot, bt_tb: thongBao, bt_dang(p, m) { dangBai(p, m).catch((e) => console.error('[!] Lỗi đăng ảnh:', e)); }, bt_tim: tha, bt_bl: binhLuan, bt_xbl: xoaBl, bt_xoa(p, m) { xoaBai(m.id, p); } },
};
