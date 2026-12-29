'use strict';
// Ô CHỮ TẾT: mỗi ngày một từ chung cho cả chợ, sáu lần đoán. Chữ không dấu; ô xanh là đúng chữ đúng chỗ, ô vàng là có chữ đó nhưng sai chỗ.
// Đáp án chỉ nằm ở máy chủ, người chơi chỉ nhận màu từng ô; đoán xong (đúng hoặc hết lượt) mới được xem đáp án.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, send, toast, toastAll, fmt, playing, now } = core;
const C = S.OCHU;
// [từ không dấu viết liền, viết đủ dấu, gợi ý]
const WORDS = [
  ['BANHCHUNG', 'Bánh chưng', 'Vuông vức, gói lá dong'], ['HOADAO', 'Hoa đào', 'Sắc hồng ngày Tết miền Bắc'], ['HOAMAI', 'Hoa mai', 'Sắc vàng ngày Tết miền Nam'], ['LIXI', 'Lì xì', 'Bao đỏ trao tay'], ['PHAOHOA', 'Pháo hoa', 'Rực trời lúc giao thừa'],
  ['MUTDUA', 'Mứt dừa', 'Sợi trắng ngọt bùi trong khay mời khách'], ['DUAHANH', 'Dưa hành', 'Đi cùng thịt mỡ, câu đối đỏ'], ['CAUDOI', 'Câu đối', 'Hai vế treo hai bên'], ['GIAOTHUA', 'Giao thừa', 'Phút chuyển từ năm cũ sang năm mới'], ['XONGDAT', 'Xông đất', 'Người khách đầu tiên của năm'],
  ['MAMNGUQUA', 'Mâm ngũ quả', 'Cầu vừa đủ xài'], ['ONGTAO', 'Ông Táo', 'Cưỡi cá chép về trời'], ['CACHEP', 'Cá chép', 'Vượt vũ môn thì hoá rồng'], ['MUALAN', 'Múa lân', 'Trống giục rộn ràng, đầu to mắt lớn'], ['BANHTET', 'Bánh tét', 'Đòn dài, cắt khoanh tròn'],
  ['AODAI', 'Áo dài', 'Thướt tha đi chúc Tết'], ['CAYNEU', 'Cây nêu', 'Dựng trước sân để xua điều xấu'], ['THITKHO', 'Thịt kho', 'Nồi thịt với trứng ăn mấy ngày Tết'], ['HATDUA', 'Hạt dưa', 'Cắn tí tách, đỏ cả môi'], ['CHUCTET', 'Chúc Tết', 'Mùng một đến nhà nhau làm việc này'],
  ['TATNIEN', 'Tất niên', 'Bữa cơm cuối năm sum họp'], ['BAUCUA', 'Bầu cua', 'Lắc ba con xúc xắc có hình con vật'], ['LOTO', 'Lô tô', 'Cờ ra con mấy, con mấy gì đây'], ['ONGDO', 'Ông đồ', 'Bày mực tàu giấy đỏ bên phố đông'], ['HAILOC', 'Hái lộc', 'Đầu năm xin một nhành non'],
  ['CHONOI', 'Chợ nổi', 'Ghe thuyền treo hàng lên cây bẹo'], ['RUOUNEP', 'Rượu nếp', 'Thơm nồng, uống nhiều là say'], ['GIOCHA', 'Giò chả', 'Khoanh tròn trên mâm cỗ'], ['XOIGAC', 'Xôi gấc', 'Đĩa xôi đỏ lấy may'], ['NEMRAN', 'Nem rán', 'Cuốn bánh tráng, chiên vàng giòn'],
  ['CHOHOA', 'Chợ hoa', 'Hai mươi ba tháng Chạp trở đi là rực rỡ'], ['DENLONG', 'Đèn lồng', 'Treo cao, sáng ấm phố xưa'], ['CONGAI', 'Con gái', 'Nửa kia của con trai'], ['CHOITRAU', 'Chọi trâu', 'Hai ông trâu so sừng'], ['DUATHUYEN', 'Đua thuyền', 'Khua mái chèo trên sông ngày hội'],
  ['KEOCO', 'Kéo co', 'Hai đội, một sợi dây'], ['OANQUAN', 'Ô ăn quan', 'Rải sỏi trên mười hai ô'], ['CANHMANG', 'Canh măng', 'Nấu với chân giò, nghi ngút mâm cỗ'], ['TRANHTET', 'Tranh Tết', 'Đông Hồ có đàn lợn âm dương'], ['CHUADAUNAM', 'Chùa đầu năm', 'Nơi người ta đi lễ cầu an'],
].filter((w) => w[0] !== 'CONGAI' && w[0].length <= C.MAX);

const dayNo = (day) => Math.round(Date.parse(day + 'T00:00:00Z') / 86400000);
const word = (day) => { const n = WORDS.length, d = dayNo(day), r = Math.floor(d / n), order = WORDS.map((w, i) => [core.seeded('ochu' + r + ':' + i)(), i]).sort((a, b) => a[0] - b[0]); return WORDS[order[((d % n) + n) % n][1]]; }; // hết một vòng mới lặp lại, vòng sau xáo thứ tự khác
function marks(guess, ans) { // 2 đúng chỗ, 1 có nhưng sai chỗ, 0 không có; chữ lặp chỉ tính đủ số lần có trong đáp án
  const out = Array(ans.length).fill(0), left = {}; for (let i = 0; i < ans.length; i++) if (guess[i] === ans[i]) out[i] = 2; else left[ans[i]] = (left[ans[i]] || 0) + 1;
  for (let i = 0; i < ans.length; i++) if (!out[i] && left[guess[i]] > 0) { out[i] = 1; left[guess[i]]--; } return out;
}
const today = () => S.vnDay(core.time());
const mine = (p) => { const d = today(), o = p.ochu; if (!o || o.day !== d) p.ochu = { day: d, g: [], win: 0, s: o && o.win && dayNo(d) - dayNo(o.day) === 1 ? o.s : 0 }; return p.ochu; }; // s: số ngày giải được liên tiếp
const clean = (d) => (d && /^\d{4}-\d\d-\d\d$/.test(d.day) && Array.isArray(d.g) ? { day: d.day.slice(0, 10), g: d.g.filter((x) => typeof x === 'string' && /^[A-Z]{2,12}$/.test(x)).slice(0, C.TRIES), win: d.win ? 1 : 0, s: Math.max(0, d.s | 0) } : null);
const solved = () => { const d = today(); let n = 0; for (const p of core.players.values()) if (p.ochu && p.ochu.win && p.ochu.day === d) n++; return n; };
function view(p) {
  const o = mine(p), w = word(o.day), over = o.win || o.g.length >= C.TRIES;
  send(p, { t: 'ochu', day: o.day, n: w[0].length, hint: w[2], g: o.g.map((x) => [x, marks(x, w[0]).join('')]), win: o.win, over: over ? 1 : 0, ans: over ? w[1] : '', s: o.s, solved: solved() });
}
function guess(p, m) {
  if (!playing() || !p.username || typeof m.w !== 'string') return; const o = mine(p), w = word(o.day); if (o.win || o.g.length >= C.TRIES) return view(p); if (now() - (p.lastOc || 0) < 400) return; p.lastOc = now();
  const s = m.w.slice(0, 40).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toUpperCase().replace(/\s+/g, ''); if (s.length !== w[0].length || !/^[A-Z]+$/.test(s)) return toast(p, `Cần đúng ${w[0].length} chữ cái`); if (o.g.includes(s)) return toast(p, 'Từ này bạn đoán rồi');
  o.g.push(s);
  if (s === w[0]) {
    o.win = 1; o.s++; const v = C.PRIZE[o.g.length - 1]; p.money += v; P.track(p, 'ochu_win');
    toast(p, `🧩 Đúng rồi: ${w[1]}! +${fmt(v)}`, 'win'); toastAll(`🧩 ${p.name} giải được ô chữ hôm nay sau ${o.g.length} lần đoán!`);
  } else if (o.g.length >= C.TRIES) toast(p, `🧩 Đáp án là "${w[1]}". Mai có ô chữ mới nhé!`, 'lose');
  view(p);
}
module.exports = { WORDS, word, marks, clean, open() { }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { const o = p.ochu; return { oc: o && o.day === today() && (o.win || o.g.length >= C.TRIES) ? 1 : 0 }; }, handlers: { oc_xem: (p) => { if (p.username) view(p); }, oc_doan: guess } };
