'use strict';
// QUẢN LÝ BẰNG TRANG WEB: đường dẫn ngẫu nhiên (tệp .duong-quan-ly, không lên git) và vẫn phải đăng nhập tài khoản quản lý.
// Duyệt từng người, khoá, đuổi, xoá tài khoản, bật tắt từng trò, đóng cửa chợ, xem và đổi mã mời. Cài đặt lưu ở meta 'quanly'.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const core = require('./core'), admin = require('./admin'), cua = require('./cua'), TG = require('./telegram');
const { S, players, now } = core;
const FILE = path.join(__dirname, '..', '.duong-quan-ly'), HTML = path.join(__dirname, 'quan-ly.html');
// Tắt trò chỉ chặn lệnh vào ván mới: ván đang dở vẫn chạy nốt và trả tiền đủ
const TRO = {
  baucua: ['Bầu cua', ['bc_bet']],
  daga: ['Đá gà', ['dg_bet']], loto: ['Lô tô', ['lt_buy']], boc: ['Bốc lì xì', ['boc']], banca: ['Bắn cá', ['bn_sit', 'bn_shot', 'bn_skill']],
  vehinh: ['Vẽ hình đoán chữ', ['vao_vehinh']], masoi: ['Ma sói', ['vao_masoi']], trontim: ['Trốn tìm', ['vao_trontim']], duaxe: ['Đua xe', ['vao_duaxe']], beptet: ['Bếp Tết', ['vao_beptet']], vuot: ['Vượt chướng ngại vật', ['vao_vuot']],
  bangtin: ['Đăng ảnh, bình luận ở bảng tin', ['bt_dang', 'bt_bl']],
};
const CUA = new Map(Object.entries(TRO).flatMap(([k, [, cs]]) => cs.map((c) => [c, k])));
const blank = () => ({ tat: [], dong: false, duyet: false, thu: false }); // chạy thử thì không chặn gì; máy chủ thật bật duyet và thu trong nap()
let cfg = blank(), duong = null, X = null;

const luu = () => core.store.setMeta('quanly', { tat: cfg.tat, dong: cfg.dong });
async function nap(st) { const d = await st.getMeta('quanly'); cfg = { tat: d && Array.isArray(d.tat) ? d.tat.filter((k) => TRO[k]) : [], dong: !!(d && d.dong), duyet: true, thu: true }; }
const hopLe = (s) => /^[a-z0-9-]{12,60}$/.test(s); // chủ chợ tự đặt trong tệp được: chữ thường, số, gạch ngang, từ 12 ký tự
function mo() {
  let cu = ''; try { cu = fs.readFileSync(FILE, 'utf8').trim(); } catch { }
  if (!hopLe(cu)) { cu = 'ql-' + crypto.randomBytes(8).toString('hex'); try { fs.writeFileSync(FILE, cu + '\n', { mode: 0o600 }); } catch (e) { console.error('[!] Không ghi được đường dẫn quản lý:', e.message); } }
  duong = '/' + cu;
}
const tatRoi = (cmd) => { const k = CUA.get(cmd); return k && cfg.tat.includes(k) ? TRO[k][0] : ''; };
const homNay = () => S.vnDay(core.time());

// Trước khi cho vào chợ: null là được vào, còn không thì là gói tin báo lý do
function xetVao(p, m) {
  if (!admin.isAdmin(p)) {
    if (cfg.dong) return { t: 'banned', h: '🚪 Chợ đang đóng cửa', text: 'Ngọc Nhân tạm đóng chợ, lúc nào mở lại bạn vào sau nhé. Tiền và đồ của bạn vẫn giữ nguyên.' };
    if (cfg.duyet && !p.duyet) return { t: 'banned', h: '⏳ Chờ Ngọc Nhân duyệt', text: 'Chợ chỉ mở cho bạn bè. Nhắn Ngọc Nhân tên đăng nhập của bạn để được duyệt, rồi bấm nút dưới đây.' };
  }
  if (cfg.thu && p.dy.day !== homNay()) {
    if (m.dy !== 1) return { t: 'can_dy' };
    p.dy = { day: homNay(), at: Date.now(), n: p.dy.n + 1 };
  }
  return null;
}
const cleanDy = (d) => ({ day: d && typeof d.day === 'string' ? d.day.slice(0, 10) : '', at: d && Number.isFinite(d.at) ? d.at : 0, n: d && Number.isInteger(d.n) && d.n > 0 ? d.n : 0 });

function duoi(p, goi) { if (!p.ws) return; const w = p.ws; core.send(p, goi); try { w.close(4001, 'quanly'); } catch { } }
function duoiHet(tru, goi, code = 4001) { for (const p of [...players.values()]) if (p.ws && p !== tru && !(goi && admin.isAdmin(p))) { const w = p.ws; if (goi) core.send(p, goi); try { w.close(code, 'quanly'); } catch { } } }

async function xoa(p) { // xoá hẳn: trả đất, gỡ khỏi danh sách bạn bè, xoá chat, góp ý, phiên đăng nhập và tài khoản
  if (p.ws) { p.ban = now() + 600000; duoi(p, admin.banned(p)); return 'Người này đang ở trong chợ, đã mời ra ngoài. Đợi 10 giây rồi bấm Xoá lại.'; }
  if (now() - (p.lastSeen || 0) < 10000) return 'Người này vừa rời chợ, đợi 10 giây cho các ván đang dở kết thúc rồi xoá.';
  if (core.pendingFor(p.token) > 0) return 'Người này còn tiền trong một ván đang chạy, vài phút nữa xoá lại nhé.';
  if (X.village.vuong(p)) return 'Người này đang ở trong một phiên đấu giá, đợi phiên kết thúc rồi xoá.';
  X.village.traDat(p); players.delete(p.id);
  for (const q of players.values()) if (q.bb) for (const k of ['f', 'x']) if (Array.isArray(q.bb[k])) q.bb[k] = q.bb[k].filter((i) => i !== p.id);
  for (let i = X.chat.log.length - 1; i >= 0; i--) if (X.chat.log[i].i === p.id) X.chat.log.splice(i, 1);
  X.chat.changed(); X.uoc.xoaCua(p.id); X.bangtin.xoaCua(p.id); await X.choGhi(p.id); await core.store.deleteUser(p.id);
  return '';
}

const bang = () => ({
  tro: Object.entries(TRO).map(([k, [n]]) => ({ k, n, on: !cfg.tat.includes(k) })), dong: cfg.dong, ma: cua.ma, tin: X.bangtin.moiNhat(40),
  ds: [...players.values()].filter((p) => p.username).map((p) => ({ id: p.id, u: p.username, n: p.name, tien: p.money, vao: p.lastSeen || 0, tao: p.born || 0, on: !!p.ws, duyet: !!p.duyet, ql: admin.isAdmin(p), ban: p.ban > now() ? p.ban : 0, im: p.mute > now() ? p.mute : 0, dy: p.dy })),
});
async function lam(b, ai) {
  const p = b.id === undefined ? null : players.get(String(b.id));
  if (b.id !== undefined && (!p || !p.username)) return 'Không thấy tài khoản này nữa.';
  if (p && admin.isAdmin(p)) return 'Không làm việc này với tài khoản quản lý được.';
  if (b.viec === 'duyet' && p) { p.duyet = !!b.on; if (!p.duyet) duoi(p, { t: 'banned', h: '⏳ Chờ Ngọc Nhân duyệt', text: 'Tài khoản của bạn đang chờ duyệt lại.' }); X.luuNguoi(); }
  else if (b.viec === 'khoa' && p) { const m = core.clamp(Number(b.phut) | 0, 0, 525600); p.ban = m ? now() + m * 60000 : 0; if (m) duoi(p, admin.banned(p)); X.luuNguoi(); }
  else if (b.viec === 'im' && p) { const m = core.clamp(Number(b.phut) | 0, 0, 525600); p.mute = m ? now() + m * 60000 : 0; X.luuNguoi(); }
  else if (b.viec === 'xoabai') { if (!X.bangtin.xoaBai(b.bai, ai)) return 'Bài này không còn nữa.'; }
  else if (b.viec === 'duoi' && p) duoi(p, { t: 'banned', h: 'Bạn vừa được mời ra ngoài', text: 'Bấm nút dưới đây để vào lại.' });
  else if (b.viec === 'xoa' && p) { if (b.xacnhan !== p.username) return 'Gõ đúng tên đăng nhập để xác nhận xoá.'; const e = await xoa(p); if (e) return e; }
  else if (b.viec === 'tro' && Object.prototype.hasOwnProperty.call(TRO, b.k)) { cfg.tat = cfg.tat.filter((k) => k !== b.k); if (!b.on) { cfg.tat.push(b.k); if (b.k === 'banca') X.dungBanCa(); } await luu(); core.toastAll(`${b.on ? '🔓 Đã mở lại' : '🔒 Tạm đóng'} trò ${TRO[b.k][0]}`); }
  else if (b.viec === 'dong') { cfg.dong = !!b.on; await luu(); if (cfg.dong) duoiHet(null, { t: 'banned', h: '🚪 Chợ đang đóng cửa', text: 'Ngọc Nhân tạm đóng chợ. Tiền và đồ của bạn vẫn giữ nguyên.' }); }
  else if (b.viec === 'mamoi') { if (!cua.ma) return 'Cửa đang mở tự do, chưa dùng mã.'; cua.doi(); duoiHet(null, null, 4003); }
  else return 'Không hiểu lệnh.';
  console.log(`[quản lý] ${ai.username}: ${b.viec}${p ? ' ' + p.username : ''}${b.k ? ' ' + b.k : ''}${b.on === undefined ? '' : b.on ? ' bật' : ' tắt'}`);
  return '';
}

async function trang(req, res, p, { readJson, login, logout, userFromSession, ip }) {
  const tra = (code, type, body, them) => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', ...them }); res.end(body); };
  const json = (code, o, them) => tra(code, 'application/json', JSON.stringify(o), them);
  if (req.method === 'GET' && p === duong) return tra(200, 'text/html', fs.readFileSync(HTML));
  if (req.method !== 'POST' || p !== duong + '/lam') return tra(404, 'text/plain', '404');
  // lệnh chỉ nhận từ chính trang này: cookie SameSite=Strict, cộng thêm đối chiếu nơi gửi
  const o = req.headers.origin; if (o && o.replace(/^https?:\/\//, '') !== req.headers.host) return json(403, { loi: 'Sai nơi gửi' });
  const b = await readJson(req); if (!b || typeof b !== 'object') return json(400, { loi: 'Dữ liệu không hợp lệ' });
  const giu = (v, tuoi) => ({ 'Set-Cookie': `ql=${v}; Path=${duong}; Max-Age=${tuoi}; HttpOnly; SameSite=Strict${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}` });
  const phien = (/(?:^|;\s*)ql=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '') || [])[1];
  if (b.viec === 'vao') {
    if (!admin.isAdmin({ username: String(b.u || '').trim().toLowerCase() })) { await login('', '', ip); return json(403, { loi: 'Sai tên hoặc mật khẩu quản lý' }); } // vẫn đi qua bộ đếm thử sai
    const d = await login(b.u, b.p, ip); if (!d.ok) return json(403, { loi: d.error });
    TG.notify(`🔑 Có người vừa đăng nhập trang quản lý chợ (${TG.esc(String(b.u))})`);
    return json(200, { ok: 1 }, giu(d.session, 7 * 86400));
  }
  const ai = await userFromSession(phien); if (!ai || !admin.isAdmin(ai)) return json(401, { loi: 'Đăng nhập lại nhé' }, giu('', 0));
  if (b.viec === 'ra') { await logout(phien); return json(200, { ok: 1 }, giu('', 0)); }
  if (b.viec !== 'xem') { const e = await lam(b, ai); if (e) return json(400, { loi: e }); }
  return json(200, bang());
}

module.exports = { TRO, nap, mo, hopLe, noi(x) { X = x; }, tatRoi, xetVao, cleanDy, duoiHet, trang, lam, xoa, FILE, get duong() { return duong; }, get cfg() { return cfg; }, dat(c, d) { cfg = { ...blank(), ...c }; if (d !== undefined) duong = d; } };
