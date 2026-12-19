'use strict';
/* CHỢ TẾT BỊP BỢM — client */
const T = S.TILE, MW = S.MAP_W, MH = S.MAP_H;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = S.fmt, sh = S.short; // 1.250.000đ · 1,25tr
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { } },
};

/* =================== PIXEL ART =================== */
function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function drawPattern(c, pat, pal, x, y, s = 1) {
  for (let j = 0; j < pat.length; j++) for (let i = 0; i < pat[j].length; i++) {
    const ch = pat[j][i]; if (ch === '.' || !pal[ch]) continue;
    rect(c, x + i * s, y + j * s, s, s, pal[ch]);
  }
}
const FACE_ART = {
  nai: [['a.a..a.a', '.aa..aa.', '..bbbb..', '.bkbbkb.', '.bbbbbb.', '..bbbb..', '..bnnb..', '...bb...'],
    { a: '#7a4a1f', b: '#c98a4a', k: '#111', n: '#3a2a1a' }],
  bau: [['....s...', '...gg...', '..gggg..', '...gg...', '..gggg..', '.gglggg.', '.gglggg.', '..gggg..'],
    { s: '#5a3a1a', g: '#5cae38', l: '#b7f08a' }],
  ga: [['..rr....', '.rww....', 'owkw....', '.www...t', '..wwwwtt', '..wwwwwt', '...www..', '...y.y..'],
    { r: '#e23b3b', w: '#fafafa', k: '#111', o: '#f39c12', t: '#2f7a3a', y: '#e0a020' }],
  ca: [['........', '...bbb..', 'b.bbbbb.', 'bbbbbbkb', 'bbbbbbbb', 'b.bbbbb.', '...bbb..', '........'],
    { b: '#3a8fd8', k: '#111' }],
  cua: [['r......r', 'rr....rr', '.r.kk.r.', '..rrrr..', '.rrrrrr.', 'rrrrrrrr', 'r.r..r.r', '........'],
    { r: '#e0402a', k: '#111' }],
  tom: [['......o.', '.....o..', '..oooo..', '.ooooko.', 'oooooo..', 'o.oooo..', '..o..o..', '.o......'],
    { o: '#ff8a3d', k: '#111' }],
};
function drawFace(c, i, x, y, s = 1) { const [p, pal] = FACE_ART[S.FACES[i].id]; drawPattern(c, p, pal, x, y, s); }

function drawAnimal(c, x, y, i, f) {
  const R = S.RACERS[i], b = R.c, d = R.d;
  const leg = f % 2;
  const r = (dx, dy, w, h, col) => rect(c, x + dx, y + dy, w, h, col);
  const legC = i === 2 || i === 3 ? '#7a4a1f' : d;
  // đuôi
  if (i === 0) { r(0, 5, 1, 1, '#e8a0a8'); r(1, 4, 2, 1, '#e8a0a8'); }
  else if (i === 3) { r(1, 1, 1, 3, b); }
  else if (i === 4) { r(0, 3, 3, 2, b); r(0, 2, 1, 1, d); }
  else r(1, 3, 2, 1, d);
  // thân
  const bl = i === 4 ? 9 : 8;
  r(2, 3, bl, 4, b);
  r(2, 6, bl, 1, 'rgba(0,0,0,.18)');
  // chân
  r(3, 7, 1, 2 - leg, legC); r(5, 7, 1, 1 + leg, legC); r(bl - 1, 7, 1, 2 - leg, legC); r(bl + 1, 7, 1, 1 + leg, legC);
  // đầu
  const hx = bl + 1;
  r(hx, 1, 4, 4, b); r(hx + 2, 2, 1, 1, '#111'); r(hx + 4, 3, 1, 1, i === 1 ? '#888' : '#e59aa0');
  switch (i) {
    case 0: r(hx, 0, 2, 1, '#e8a0a8'); break;
    case 1: r(hx - 1, 0, 1, 1, '#eee'); r(hx - 1, -1, 1, 1, '#eee'); r(hx + 3, 0, 1, 1, '#eee'); r(hx + 3, -1, 1, 1, '#eee'); break;
    case 2: r(4, 3, 1, 3, d); r(6, 3, 1, 3, d); r(8, 3, 1, 3, d); r(hx + 1, 1, 1, 1, d); r(hx, 0, 1, 1, b); r(hx + 3, 0, 1, 1, b); break;
    case 3: r(hx, 0, 1, 1, d); r(hx + 3, 0, 1, 1, d); break;
    case 4: r(3, 2, 1, 1, d); r(5, 2, 1, 1, d); r(7, 2, 1, 1, d); r(9, 2, 1, 1, d); r(hx + 1, 0, 1, 1, '#ffd23f'); r(hx + 3, 0, 1, 1, '#ffd23f'); r(hx + 4, 4, 2, 1, '#ffd23f'); break;
    case 5: r(hx, 0, 3, 1, d); r(hx - 1, 1, 1, 1, d); r(hx + 3, 5, 1, 2, '#d8d8d8'); break;
  }
}

function drawChar(c, x, y, look, eq, dir, frame, moving) {
  x = Math.round(x); y = Math.round(y);
  eq = eq || {};
  const L = S.LOOKS;
  const skin = L.skin[look.skin] || L.skin[0], hair = L.hair[look.hair] || L.hair[0];
  const shirtC = L.shirt[look.shirt] || L.shirt[0], pants = L.pants[look.pants] || L.pants[0];
  const r = (dx, dy, w, h, col) => rect(c, x + dx, y + dy, w, h, col);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 4, y - 1, 8, 2);
  const step = moving ? (frame % 2 ? 1 : -1) : 0;
  r(-3, -5, 2, step > 0 ? 4 : 5, pants); r(1, -5, 2, step < 0 ? 4 : 5, pants);
  r(-3, step > 0 ? -2 : -1, 2, 1, '#2a1a10'); r(1, step < 0 ? -2 : -1, 2, 1, '#2a1a10');
  let sc = shirtC, long = false, trim = null;
  switch (eq.shirt) {
    case 'ao_dai_do': sc = '#d62828'; long = true; trim = '#ffd23f'; break;
    case 'ao_dai_vang': sc = '#f4c430'; long = true; trim = '#c1121f'; break;
    case 'ao_ba_ba': sc = '#7a5a40'; trim = '#4a3322'; break;
    case 'vest': sc = '#5b2c8f'; trim = '#ffd700'; break;
    case 'ao_tu_than': sc = '#7a4a2a'; long = true; trim = '#e63946'; break;
    case 'ao_long_bao': sc = '#f4c430'; long = true; trim = '#c1121f'; break;
    case 'ao_dai_rong': sc = '#ffd23f'; long = true; trim = '#d62828'; break;
  }
  if (long) {
    r(-4, -12, 8, 9, sc); r(-1, -12, 2, 1, trim); r(-4, -4, 8, 1, trim);
    r(-2, -10, 1, 1, trim); r(1, -8, 1, 1, trim); r(-2, -6, 1, 1, trim); r(2, -6, 1, 1, trim);
    if (eq.shirt === 'ao_long_bao' || eq.shirt === 'ao_dai_rong') { // rồng uốn lượn
      r(-3, -9, 2, 1, trim); r(-1, -8, 2, 1, trim); r(1, -9, 2, 1, trim); r(2, -10, 1, 1, '#fff'); if (eq.shirt === 'ao_long_bao') { r(-4, -12, 1, 9, '#c1121f'); r(3, -12, 1, 9, '#c1121f'); }
    } else if (eq.shirt === 'ao_tu_than') { r(-4, -7, 8, 1, '#e63946'); r(-1, -12, 2, 8, '#5a3420'); }
  } else {
    r(-4, -12, 8, 7, sc); r(-4, -6, 8, 1, 'rgba(0,0,0,.2)');
    if (eq.shirt === 'vest') { r(-1, -12, 2, 4, '#fff'); r(-3, -10, 1, 1, trim); r(2, -11, 1, 1, trim); r(-2, -7, 1, 1, trim); r(3, -8, 1, 1, trim); r(0, -8, 1, 1, '#e63946'); }
    else if (eq.shirt === 'ao_ba_ba') { r(0, -11, 1, 5, trim); r(-1, -12, 3, 1, trim); }
  }
  const sw = moving ? step : 0;
  r(-5, -12 + sw, 1, 5, sc); r(4, -12 - sw, 1, 5, sc);
  r(-5, -7 + sw, 1, 1, skin); r(4, -7 - sw, 1, 1, skin);
  // đầu
  r(-3, -18, 6, 6, skin);
  r(-3, -19, 6, 2, hair);
  if (dir === 'up') r(-3, -17, 6, 4, hair);
  else if (dir === 'left') { r(1, -17, 2, 3, hair); r(-2, -15, 1, 1, '#111'); }
  else if (dir === 'right') { r(-3, -17, 2, 3, hair); r(1, -15, 1, 1, '#111'); }
  else { r(-3, -17, 1, 2, hair); r(2, -17, 1, 2, hair); r(-2, -15, 1, 1, '#111'); r(1, -15, 1, 1, '#111'); r(-3, -14, 1, 1, 'rgba(240,110,110,.6)'); r(2, -14, 1, 1, 'rgba(240,110,110,.6)'); }
  if (eq.acc === 'kinh_ram' && dir !== 'up') {
    if (dir === 'down') { r(-3, -15, 2, 2, '#111'); r(1, -15, 2, 2, '#111'); r(-1, -15, 2, 1, '#111'); }
    else r(dir === 'left' ? -3 : 0, -15, 3, 2, '#111');
  }
  switch (eq.hat) {
    case 'non_la': r(-6, -19, 12, 1, '#b89c5e'); r(-5, -20, 10, 1, '#e9d8a6'); r(-4, -21, 8, 1, '#e9d8a6'); r(-3, -22, 6, 1, '#efe0b4'); r(-2, -23, 4, 1, '#f5e8c0'); r(-1, -24, 2, 1, '#f5e8c0'); break;
    case 'sung_de': r(-4, -21, 1, 2, '#9a9a9a'); r(-5, -23, 1, 2, '#bdbdbd'); r(-4, -24, 1, 1, '#d0d0d0'); r(3, -21, 1, 2, '#9a9a9a'); r(4, -23, 1, 2, '#bdbdbd'); r(3, -24, 1, 1, '#d0d0d0'); break;
    case 'khan_dong': r(-4, -21, 8, 4, '#1f3f8f'); r(-4, -20, 8, 1, '#3a63c4'); r(-4, -18, 8, 1, '#3a63c4'); break;
    case 'mu_than_tai': r(-3, -24, 6, 5, '#c1121f'); r(-3, -20, 6, 1, '#ffd23f'); r(-6, -22, 3, 1, '#111'); r(3, -22, 3, 1, '#111'); r(-1, -23, 2, 1, '#ffd23f'); break;
    case 'non_quai_thao': r(-7, -20, 14, 1, '#2a1a10'); r(-6, -21, 12, 1, '#3a2a1a'); r(-4, -22, 8, 1, '#4a3622'); r(-7, -19, 1, 3, '#ffd23f'); r(6, -19, 1, 3, '#ffd23f'); r(-2, -21, 4, 1, '#ffd23f'); break;
    case 'vuong_mien': r(-4, -21, 8, 2, '#ffd23f'); r(-4, -23, 1, 2, '#ffd23f'); r(-1, -24, 2, 3, '#ffd23f'); r(3, -23, 1, 2, '#ffd23f'); r(-2, -21, 1, 1, '#e63946'); r(1, -21, 1, 1, '#3a8fd8'); r(-4, -19, 8, 1, '#c99a00'); break;
    case 'mao_ngoc_hoang': r(-4, -23, 8, 4, '#f4c430'); r(-4, -20, 8, 1, '#c1121f'); r(-6, -24, 12, 1, '#2b2d42'); r(-6, -23, 1, 3, '#ffd23f'); r(5, -23, 1, 3, '#ffd23f'); r(-1, -22, 2, 1, '#c1121f'); break;
  }
  switch (eq.acc) {
    case 'quat': r(5, -11, 3, 1, '#e63946'); r(5, -10, 4, 1, '#ffd23f'); r(5, -9, 3, 1, '#e63946'); r(5, -8, 1, 1, '#6b4226'); break;
    case 'canh_mai': r(5, -14, 1, 8, '#6b4226'); r(4, -15, 1, 1, '#ffd23f'); r(6, -14, 1, 1, '#ffd23f'); r(5, -16, 1, 1, '#ffb000'); r(6, -12, 1, 1, '#ffd23f'); r(4, -11, 1, 1, '#ffd23f'); break;
    case 'heo_dat': r(5, -9, 4, 3, '#ff9ebb'); r(9, -8, 1, 1, '#ff7aa2'); r(5, -6, 1, 1, '#ff7aa2'); r(8, -6, 1, 1, '#ff7aa2'); r(8, -9, 1, 1, '#111'); r(6, -10, 2, 1, '#c25a7a'); break;
    case 'den_long': r(5, -17, 1, 9, '#6b4226'); r(5, -17, 4, 1, '#6b4226'); r(7, -16, 3, 4, '#e01e2a'); r(7, -16, 3, 1, '#ffd23f'); r(7, -13, 3, 1, '#ffd23f'); r(8, -12, 1, 2, '#ffd23f'); r(8, -15, 1, 1, '#ffe9a8'); break;
    case 'quat_long_cong': r(5, -14, 5, 5, '#1f7a6b'); r(6, -15, 3, 1, '#2a9d8f'); r(6, -13, 1, 1, '#3a8fd8'); r(8, -12, 1, 1, '#3a8fd8'); r(7, -10, 1, 1, '#ffd23f'); r(5, -9, 1, 2, '#6b4226'); break;
    case 'thoi_vang': r(5, -9, 4, 2, '#ffd23f'); r(6, -10, 2, 1, '#ffe680'); r(5, -7, 4, 1, '#c99a00'); r(9, -11, 1, 1, '#fff'); break;
    case 'canh_dao': r(5, -14, 1, 8, '#6b4226'); r(4, -15, 1, 1, '#ff8fb1'); r(6, -14, 1, 1, '#ff5c8a'); r(5, -16, 1, 1, '#ff8fb1'); r(6, -12, 1, 1, '#ff8fb1'); r(4, -11, 1, 1, '#ff5c8a'); r(7, -15, 1, 1, '#ff8fb1'); break;
    case 'day_phao': r(5, -15, 1, 1, '#6b4226'); for (let k = 0; k < 8; k++) r(5 + (k % 2), -14 + k, 2, 1, k % 2 ? '#ffd23f' : '#e01e2a'); break;
  }
}

function drawOngDia(c, x, y, t) {
  const r = (dx, dy, w, h, col) => rect(c, x + dx, y + dy, w, h, col);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 7, y - 1, 14, 2);
  r(-5, -3, 3, 3, '#8a4a1a'); r(2, -3, 3, 3, '#8a4a1a');
  r(-7, -14, 14, 11, '#f4a024'); r(-7, -14, 2, 11, '#d9851a'); r(5, -14, 2, 11, '#d9851a');
  r(-4, -11, 8, 7, '#ffd2a1'); r(-1, -8, 2, 1, '#e0a070');
  r(-5, -23, 10, 9, '#ffd2a1'); r(-3, -22, 3, 1, '#fff0d8');
  r(-3, -19, 2, 1, '#5a2a10'); r(1, -19, 2, 1, '#5a2a10');
  r(-3, -16, 6, 1, '#7a2a10'); r(-2, -15, 4, 1, '#c0392b');
  r(-5, -17, 1, 1, '#f08080'); r(4, -17, 1, 1, '#f08080');
  const fy = Math.round(Math.sin(t * 4) * 1.5);
  r(7, -14 + fy, 4, 1, '#c0392b'); r(7, -13 + fy, 5, 1, '#ffd23f'); r(7, -12 + fy, 4, 1, '#c0392b'); r(7, -11, 1, 3, '#6b4226');
  r(-11, -11, 4, 5, '#e01e2a'); r(-10, -10, 2, 1, '#ffd23f');
}

// Gà chọi: side 0 = Đỏ (lông đỏ cam), 1 = Xanh (lông xanh đen). face: 1 nhìn phải, -1 nhìn trái
function drawRooster(c, x, y, side, face, t, lunge) {
  x = Math.round(x + lunge * face); y = Math.round(y);
  const body = side ? '#2c4a5e' : '#c0392b', wing = side ? '#1b2f3d' : '#8e2a1e', neck = side ? '#4f7a94' : '#f39c12', tail = side ? '#173a2a' : '#1d1a1a';
  const r = (dx, dy, w, h, col) => rect(c, x + (face > 0 ? dx : -dx - w), y + dy, w, h, col);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 6, y - 1, 12, 2);
  const step = Math.floor(t * 6) % 2;
  r(-2, -3, 1, 3, '#e0a020'); r(1, -3 + step, 1, 3 - step, '#e0a020'); r(-3, 0, 3, 1, '#e0a020'); r(1, 0, 3, 1, '#e0a020');
  r(-7, -12, 3, 2, tail); r(-8, -10, 3, 3, tail); r(-7, -14, 2, 2, side ? '#2f6b4a' : '#2f7a3a'); r(-9, -8, 2, 2, tail);
  r(-5, -9, 9, 6, body); r(-4, -10, 7, 1, body); r(-3, -8, 5, 3, wing); r(-4, -4, 7, 1, 'rgba(0,0,0,.2)');
  r(2, -13, 3, 5, neck); r(3, -15, 3, 3, neck);
  r(4, -17, 2, 2, '#e23b3b'); r(3, -16, 1, 1, '#e23b3b'); r(5, -12, 1, 2, '#e23b3b'); // mào, yếm
  r(6, -14, 2, 1, '#f1c40f'); r(4, -14, 1, 1, '#111'); // mỏ, mắt
}
// Ông đồ ngồi viết chữ
function drawOngDo(c, x, y, t) {
  drawChar(c, x, y, { skin: 1, hair: 3, shirt: 5, pants: 0 }, { hat: 'khan_dong', shirt: 'ao_ba_ba' }, 'down', 0, false);
  const r = (dx, dy, w, h, col) => rect(c, x + dx, y + dy, w, h, col);
  r(-2, -13, 4, 3, '#eeeeee'); r(-1, -10, 2, 2, '#eeeeee'); // râu bạc
  const by = Math.round(Math.sin(t * 3) * 1.5);
  r(5, -9 + by, 1, 5, '#6b4226'); r(5, -4 + by, 1, 1, '#111'); // bút lông
}
// Múa lân trên sân khấu
function drawLion(c, x, y, t) {
  x = Math.round(x + Math.sin(t * 1.3) * 10); const bob = Math.round(Math.abs(Math.sin(t * 5)) * -3); y = Math.round(y);
  const r = (dx, dy, w, h, col) => rect(c, x + dx, y + dy, w, h, col);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 12, y - 1, 24, 2);
  r(-12, -9, 16, 6, '#e01e2a'); for (let k = 0; k < 4; k++) r(-12 + k * 4, -9, 2, 6, '#ffd23f'); // thân
  r(-11, -3, 2, 3, '#2b2d42'); r(-5, -3, 2, 3, '#2b2d42'); r(1, -3, 2, 3, '#2b2d42');
  r(3, -15 + bob, 10, 9, '#e01e2a'); r(3, -16 + bob, 10, 2, '#ffd23f'); r(5, -13 + bob, 2, 2, '#fff'); r(9, -13 + bob, 2, 2, '#fff');
  r(6, -12 + bob, 1, 1, '#111'); r(10, -12 + bob, 1, 1, '#111'); r(7, -9 + bob, 4, 1, '#ffd23f'); r(12, -14 + bob, 2, 6, '#fff3d6'); r(8, -17 + bob, 1, 2, '#3fbf5f');
}

/* ========== icon dataURL cho bảng ========== */
const iconCache = {};
function iconURL(kind, i) {
  const k = kind + i; if (iconCache[k]) return iconCache[k];
  const cv = document.createElement('canvas');
  if (kind === 'face') { cv.width = 8; cv.height = 8; drawFace(cv.getContext('2d'), i, 0, 0); }
  else if (kind === 'cock') { cv.width = 20; cv.height = 20; drawRooster(cv.getContext('2d'), 10, 19, i, i ? -1 : 1, 0, 0); }
  else { cv.width = 16; cv.height = 11; drawAnimal(cv.getContext('2d'), 0, 2, i, 0); }
  return (iconCache[k] = cv.toDataURL());
}

/* =================== BẢN ĐỒ =================== */
let seed = 7;
const srand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const grid = [];
for (let y = 0; y < MH; y++) { grid.push([]); for (let x = 0; x < MW; x++) grid[y].push(x === 0 || y === 0 || x === MW - 1 || y === MH - 1 ? '#' : '.'); }
const fill = (x, y, w, h, ch) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (grid[j] && grid[j][i] !== undefined) grid[j][i] = ch; };
fill(1, 15, 42, 2, ',');           // đường chính
fill(9, 13, 3, 2, ',');            // lối vào bầu cua
fill(6, 5, 9, 8, ',');             // sân bầu cua
fill(8, 7, 4, 3, 'T');             // bàn
fill(22, 11, 20, 4, ',');          // khán đài
fill(22, 3, 20, 1, 'F'); fill(22, 10, 20, 1, 'F');
fill(22, 4, 20, 6, '=');           // đường đua
fill(7, 17, 3, 4, ',');            // lối vào shop
fill(3, 21, 11, 4, ',');           // sân shop
fill(4, 18, 9, 3, 'S');            // shop
fill(21, 17, 2, 1, ',');
fill(19, 18, 6, 5, ',');           // sân ông địa
fill(21, 19, 2, 1, 'A');           // bàn thờ
fill(28, 18, 15, 9, 'c');          // thảm sòng bài
fill(27, 17, 16, 1, 'K'); fill(27, 17, 1, 10, 'K');
fill(34, 17, 2, 1, 'c');           // cửa sòng bài
fill(29, 20, 4, 2, 'X');           // bàn xì dách
fill(36, 20, 4, 2, 'C');           // bàn cào
// v4: dãy phía dưới
fill(1, 27, 42, 2, ',');           // đường dưới
fill(15, 17, 2, 10, ',');          // lối xuống giữa shop và ông địa
fill(26, 17, 1, 10, ',');          // lối xuống cạnh sòng bài
fill(5, 31, 8, 6, 'f'); fill(6, 32, 6, 4, 'r'); // sới gà: rào + sân đất
fill(18, 30, 7, 1, 'H');           // giá treo chữ
fill(19, 31, 5, 2, 'p');           // chiếu ông đồ
fill(20, 33, 3, 1, 'B');           // bàn viết
fill(30, 30, 11, 3, 'P');          // sân khấu
fill(29, 33, 1, 1, 'N');           // cây nêu
fill(31, 33, 9, 1, ',');           // lối trước sân khấu
fill(30, 29, 11, 1, 'H');          // sau sân khấu (chắn, để không đi xuyên bảng đếm ngược)
[[6, 5], [14, 5], [6, 12], [14, 12], [5, 14], [16, 14], [18, 17], [25, 17], [30, 14], [28, 26], [42, 26],
  [15, 30], [27, 30], [15, 37], [27, 37], [42, 37], [3, 37]].forEach(([x, y]) => { grid[y][x] = 'l'; });
[[2, 2, 'm'], [17, 3, 'd'], [17, 11, 'm'], [2, 12, 'd'], [3, 7, 'm'], [17, 25, 'd'],
  [42, 12, 'd'], [20, 25, 'm'], [2, 25, 'm'], [19, 2, 'm'], [12, 2, 'd'], [24, 25, 'd'],
  [1, 30, 'm'], [1, 35, 'd'], [16, 38, 'd'], [26, 38, 'm'], [42, 31, 'd'], [28, 38, 'm']].forEach(([x, y, ch]) => { grid[y][x] = ch; });
const SOLID = new Set(['#', 'T', 'F', '=', 'S', 'A', 'w', 'm', 'd', 'l', 'K', 'X', 'C', 'f', 'B', 'H', 'P', 'N']);
function solidAt(px, py) {
  const tx = Math.floor(px / T), ty = Math.floor(py / T);
  if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true;
  return SOLID.has(grid[ty][tx]);
}

const mapCv = document.createElement('canvas');
mapCv.width = MW * T; mapCv.height = MH * T;
(function renderMap() {
  const c = mapCv.getContext('2d');
  const grass = (x, y) => {
    rect(c, x, y, T, T, '#5c9e47');
    for (let k = 0; k < 6; k++) rect(c, x + Math.floor(srand() * T), y + Math.floor(srand() * T), 1, 1 + (srand() < .5 ? 1 : 0), srand() < .5 ? '#6fb35a' : '#4f8a3c');
    if (srand() < .06) { const fx = x + 3 + Math.floor(srand() * 10), fy = y + 3 + Math.floor(srand() * 10); rect(c, fx, fy, 1, 1, srand() < .5 ? '#ffd23f' : '#ff8fb1'); }
  };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const ch = grid[y][x], px = x * T, py = y * T;
    switch (ch) {
      case ',':
        rect(c, px, py, T, T, '#d4ab7c');
        for (let j = 0; j < 4; j++) { rect(c, px, py + j * 4 + 3, T, 1, '#b88d5d'); const off = (j % 2) * 4; rect(c, px + off + 3, py + j * 4, 1, 3, '#b88d5d'); rect(c, px + off + 11, py + j * 4, 1, 3, '#b88d5d'); }
        break;
      case '#':
        rect(c, px, py, T, T, '#2e6b35');
        for (let k = 0; k < 10; k++) rect(c, px + Math.floor(srand() * 15), py + Math.floor(srand() * 15), 2, 2, srand() < .5 ? '#3f8a45' : '#22522a');
        if (srand() < .15) rect(c, px + 5 + Math.floor(srand() * 6), py + 5 + Math.floor(srand() * 6), 2, 2, '#e63946');
        break;
      case 'F': grass(px, py); rect(c, px, py + 6, T, 2, '#8b5a2b'); rect(c, px, py + 11, T, 2, '#8b5a2b'); rect(c, px + 2, py + 4, 2, 11, '#6b4226'); rect(c, px + 10, py + 4, 2, 11, '#6b4226'); break;
      case '=': {
        const lane = y - 4;
        rect(c, px, py, T, T, lane % 2 ? '#bd8848' : '#c99558');
        for (let k = 0; k < 3; k++) rect(c, px + Math.floor(srand() * 15), py + Math.floor(srand() * 15), 1, 1, '#a8743a');
        break;
      }
      case 'c':
        rect(c, px, py, T, T, '#6e0d12');
        rect(c, px + 7, py + 7, 2, 2, '#c9a227'); rect(c, px, py, 1, 1, '#c9a227'); rect(c, px + 15, py + 15, 1, 1, '#8a1a1f');
        if ((x + y) % 2) { rect(c, px + 3, py + 3, 1, 1, '#8a1a1f'); rect(c, px + 12, py + 12, 1, 1, '#8a1a1f'); }
        break;
      case 'K':
        rect(c, px, py, T, T, '#4a2a14'); rect(c, px, py, T, 2, '#c9a227'); rect(c, px, py + 14, T, 2, '#2a160a');
        for (let k = 0; k < T; k += 4) rect(c, px + k, py + 3, 1, 11, '#3a200e');
        break;
      case 'f': // rào sới gà
        grass(px, py); rect(c, px, py + 7, T, 2, '#8b5a2b'); rect(c, px, py + 11, T, 1, '#6b4226');
        rect(c, px + 1, py + 4, 2, 10, '#6b4226'); rect(c, px + 9, py + 4, 2, 10, '#6b4226'); rect(c, px + 1, py + 4, 2, 1, '#a8743a'); rect(c, px + 9, py + 4, 2, 1, '#a8743a');
        break;
      case 'r':
        rect(c, px, py, T, T, '#c8a26a');
        for (let k = 0; k < 5; k++) rect(c, px + Math.floor(srand() * 15), py + Math.floor(srand() * 15), 1, 1, srand() < .5 ? '#b08850' : '#dcbc86');
        break;
      case 'p': // chiếu cói
        rect(c, px, py, T, T, '#d9c27a');
        for (let k = 0; k < T; k += 3) rect(c, px, py + k, T, 1, '#c4aa5e');
        rect(c, px, py, 1, T, '#b23a2a');
        break;
      case 'B': rect(c, px, py, T, T, '#d4ab7c'); break; // nền dưới bàn, bàn vẽ sau
      case 'H': grass(px, py); break;
      case 'N': grass(px, py); break;
      case 'P': // sàn sân khấu
        rect(c, px, py, T, T, '#8b4a2b');
        for (let k = 0; k < T; k += 4) rect(c, px, py + k, T, 1, '#6e3820');
        rect(c, px + ((x * 7) % 12), py + 1, 1, 3, '#6e3820');
        if (y === 32) { rect(c, px, py + 8, T, 8, '#b3122e'); rect(c, px, py + 8, T, 2, '#ffd23f'); for (let k = 2; k < T; k += 5) rect(c, px + k, py + 11, 2, 2, '#ffd23f'); }
        break;
      case 'w':
        rect(c, px, py, T, T, '#3d8fd6');
        if (srand() < .5) rect(c, px + Math.floor(srand() * 10), py + Math.floor(srand() * 14), 4, 1, '#6bb2ea');
        if (srand() < .12) { const lx = px + 4, ly = py + 5; rect(c, lx, ly, 6, 4, '#2f8a3a'); rect(c, lx + 2, ly - 1, 2, 2, '#ff8fb1'); }
        break;
      default: grass(px, py);
    }
  }
  // bàn bài
  for (const tx of [29, 36]) {
    const x = tx * T, y = 20 * T, w = 4 * T, h = 2 * T;
    rect(c, x + 2, y + h, w - 2, 3, 'rgba(0,0,0,.35)');
    rect(c, x, y, w, h, '#5a3418'); rect(c, x + 2, y + 2, w - 4, h - 4, '#1f6b3a');
    c.strokeStyle = '#c9a227'; c.lineWidth = 1; c.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);
    rect(c, x + w - 12, y + 5, 7, 9, '#fff'); rect(c, x + w - 11, y + 6, 5, 7, '#c1121f'); rect(c, x + w - 12, y + 14, 7, 1, '#999');
  }
  // vạch xuất phát / đích
  rect(c, S.TRACK.x0 - 1, 4 * T, 2, 6 * T, '#fff');
  for (let j = 0; j < 24; j++) for (let i = 0; i < 2; i++) rect(c, S.TRACK.x1 + 6 + i * 4, 4 * T + j * 4, 4, 4, (i + j) % 2 ? '#111' : '#fff');
  for (let i = 0; i < 6; i++) { rect(c, 22 * T + 2, 4 * T + i * T + 4, 8, 8, S.RACERS[i].c); rect(c, 22 * T + 2, 4 * T + i * T + 4, 8, 1, '#0004'); }
  // bàn bầu cua
  {
    const x = 8 * T, y = 7 * T, w = 4 * T, h = 3 * T;
    rect(c, x + 2, y + h - 1, w - 2, 3, 'rgba(0,0,0,.3)');
    rect(c, x, y, w, h, '#6b3a1f'); rect(c, x + 2, y + 2, w - 4, h - 4, '#b3122e');
    c.strokeStyle = '#ffd23f'; c.lineWidth = 1;
    const cw = (w - 4) / 3, chh = (h - 4) / 2;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
      c.strokeRect(x + 2 + i * cw + .5, y + 2 + j * chh + .5, cw - 1, chh - 1);
      drawFace(c, j * 3 + i, Math.round(x + 2 + i * cw + (cw - 16) / 2), Math.round(y + 2 + j * chh + (chh - 16) / 2), 2);
    }
  }
  // shop
  {
    const x = 4 * T, y = 18 * T, w = 9 * T, h = 3 * T;
    rect(c, x, y + 10, w, h - 10, '#f2e1c0');
    for (let i = 0; i < w; i += 4) rect(c, x + i, y + 10, 2, h - 10, '#e9d3a8');
    rect(c, x - 3, y - 2, w + 6, 13, '#c0392b');
    for (let i = 0; i < w + 6; i += 6) rect(c, x - 3 + i, y - 2, 3, 13, '#a93226');
    rect(c, x - 3, y + 10, w + 6, 2, '#7b1e16');
    rect(c, x + 62, y + 28, 20, 20, '#7a4a1f'); rect(c, x + 64, y + 30, 16, 18, '#5a3418'); rect(c, x + 77, y + 38, 2, 2, '#ffd23f');
    // tủ kính trưng đồ
    for (const wx of [x + 10, x + 100]) {
      rect(c, wx, y + 18, 34, 22, '#3a2a1a'); rect(c, wx + 2, y + 20, 30, 18, '#bfe3f2');
      rect(c, wx + 6, y + 23, 7, 13, '#d62828'); rect(c, wx + 8, y + 22, 3, 2, '#f6d2ab'); rect(c, wx + 6, y + 27, 7, 1, '#ffd23f');
      rect(c, wx + 20, y + 23, 7, 13, '#f4c430'); rect(c, wx + 22, y + 22, 3, 2, '#f6d2ab'); rect(c, wx + 20, y + 27, 7, 1, '#c1121f');
    }
  }
  // bàn thờ ông địa
  {
    const x = 21 * T, y = 19 * T;
    rect(c, x - 2, y, 2 * T + 4, T, '#a4161a'); rect(c, x - 2, y, 2 * T + 4, 2, '#ffd23f'); rect(c, x - 2, y + T - 2, 2 * T + 4, 2, '#5a0a0c');
    rect(c, x + 4, y - 4, 10, 4, '#c9a24a'); rect(c, x + 5, y - 7, 3, 3, '#f39c12'); rect(c, x + 8, y - 8, 3, 4, '#5cae38'); rect(c, x + 11, y - 6, 2, 2, '#e23b3b');
    rect(c, x + 20, y - 6, 1, 6, '#c0392b'); rect(c, x + 23, y - 7, 1, 7, '#c0392b'); rect(c, x + 26, y - 6, 1, 6, '#c0392b');
  }
  // v4: sới gà (vạch tròn), bàn ông đồ, giá treo chữ, bảng đếm ngược, cây nêu
  c.strokeStyle = '#f4e2b8'; c.lineWidth = 1; c.beginPath(); c.ellipse(S.RING.x, S.RING.y, 40, 26, 0, 0, Math.PI * 2); c.stroke();
  rect(c, S.RING.x - 1, S.RING.y - 10, 2, 20, 'rgba(255,255,255,.25)');
  {
    const x = 20 * T, y = 33 * T;
    rect(c, x + 2, y + 12, 3 * T - 4, 3, 'rgba(0,0,0,.3)'); rect(c, x, y + 3, 3 * T, 9, '#5a3418'); rect(c, x, y + 3, 3 * T, 2, '#7a4a24');
    rect(c, x + 6, y + 1, 14, 6, '#fff8e0'); rect(c, x + 9, y + 2, 2, 3, '#111'); rect(c, x + 13, y + 3, 3, 1, '#111');
    rect(c, x + 26, y + 2, 5, 3, '#222'); rect(c, x + 36, y, 6, 6, '#e01e2a');
  }
  for (let i = 0; i < 7; i++) { // giá treo chữ đỏ
    const x = 18 * T + i * T, y = 30 * T;
    rect(c, x, y + 1, T, 1, '#5a3418'); rect(c, x + 3, y + 2, 10, 13, '#c1121f'); rect(c, x + 3, y + 2, 10, 1, '#ffd23f'); rect(c, x + 3, y + 14, 10, 1, '#ffd23f');
    rect(c, x + 7, y + 5, 2, 2, '#ffd23f'); rect(c, x + 6, y + 8, 4, 1, '#ffd23f'); rect(c, x + 7, y + 10, 2, 2, '#ffd23f');
  }
  rect(c, 18 * T - 1, 30 * T, 2, T, '#5a3418'); rect(c, 25 * T - 1, 30 * T, 2, T, '#5a3418');
  { // bảng đếm ngược ở sau sân khấu (chữ số vẽ động)
    const x = 31 * T, y = 29 * T + 2, w = 9 * T, h = 26;
    rect(c, x + 6, y + h, 3, 10, '#3a200e'); rect(c, x + w - 9, y + h, 3, 10, '#3a200e');
    rect(c, x - 2, y - 2, w + 4, h + 4, '#ffd23f'); rect(c, x, y, w, h, '#3a0508'); rect(c, x + 2, y + 2, w - 4, h - 4, '#5a080c');
  }
  { // cây nêu: cột tre cao, tán lá, dây phướn và khánh
    const x = 29 * T + 7, y0 = 33 * T + 14, y1 = 27 * T;
    rect(c, x - 3, y0 - 2, 8, 3, 'rgba(0,0,0,.3)');
    for (let y = y1; y < y0; y += 6) { rect(c, x, y, 2, 6, '#c9b26a'); rect(c, x, y, 2, 1, '#8a7a40'); }
    rect(c, x - 4, y1 - 4, 10, 5, '#3f8a45'); rect(c, x - 2, y1 - 6, 6, 3, '#5cae38'); rect(c, x + 2, y1 + 1, 1, 30, '#e63946');
    for (let k = 0; k < 5; k++) rect(c, x + 3, y1 + 4 + k * 6, 4, 3, ['#ffd23f', '#e63946', '#2a9d8f'][k % 3]);
    rect(c, x - 5, y1 + 6, 4, 3, '#ffd23f'); rect(c, x - 4, y1 + 9, 2, 2, '#c99a00');
  }

  // cây & đèn lồng (vẽ sau để tán đè lên ô trên)
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const ch = grid[y][x], px = x * T, py = y * T;
    if (ch === 'm' || ch === 'd') {
      const [a, b] = ch === 'm' ? ['#ffd23f', '#f4a300'] : ['#ff9ebb', '#ff5c8a'];
      rect(c, px + 3, py + 13, 10, 3, 'rgba(0,0,0,.25)');
      rect(c, px + 6, py + 6, 4, 9, '#6b4226'); rect(c, px + 4, py + 4, 2, 4, '#6b4226'); rect(c, px + 10, py + 3, 2, 4, '#6b4226');
      for (let k = 0; k < 40; k++) {
        const ang = srand() * Math.PI * 2, rr = srand() * 8;
        rect(c, Math.round(px + 8 + Math.cos(ang) * rr * 1.1), Math.round(py + 1 + Math.sin(ang) * rr * .8), 2, 2, srand() < .6 ? a : b);
      }
    } else if (ch === 'l') {
      rect(c, px + 7, py + 2, 2, 14, '#5a3a1a'); rect(c, px + 4, py + 2, 8, 1, '#5a3a1a');
      rect(c, px + 3, py + 3, 3, 4, '#e01e2a'); rect(c, px + 3, py + 3, 3, 1, '#ffd23f'); rect(c, px + 4, py + 7, 1, 2, '#ffd23f');
      rect(c, px + 10, py + 3, 3, 4, '#e01e2a'); rect(c, px + 10, py + 3, 3, 1, '#ffd23f'); rect(c, px + 11, py + 7, 1, 2, '#ffd23f');
    }
  }
  // dây cờ / câu đối ở trường đua
  for (let i = 0; i < 40; i++) rect(c, 22 * T + i * 8 + 2, 2 * T + 10 + (i % 2), 4, 4, ['#e63946', '#ffd23f', '#2a9d8f'][i % 3]);
})();

/* =================== TRẠNG THÁI =================== */
const cv = $('#game'), ctx = cv.getContext('2d');
let SCALE = 4;
// Điện thoại/máy tính bảng: màn cảm ứng và không có chuột. Thêm ?mobile=1 vào link để ép giao diện điện thoại.
const IS_MOBILE = /[?&]mobile=1/.test(location.search) ||
  (matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches);
document.body.classList.toggle('mobile', IS_MOBILE);
if (IS_MOBILE) { const h = document.querySelector('#lookStep .hint'); if (h) h.textContent = 'Cầm ngang điện thoại · kéo joystick góc trái để đi · bấm 💬 để chat · đi tới khu nào thì bảng chơi khu đó hiện ra'; }
function resize() {
  cv.width = innerWidth; cv.height = innerHeight;
  SCALE = IS_MOBILE
    ? clamp(Math.round(Math.min(innerWidth / (22 * T), innerHeight / (13 * T))), 2, 4)
    : clamp(Math.round(Math.min(innerWidth / (24 * T), innerHeight / (15 * T))), 2, 6);
  ctx.imageSmoothingEnabled = false;
  const portrait = innerHeight > innerWidth;
  document.body.classList.toggle('portrait', portrait);
  document.body.classList.toggle('landscape', !portrait);
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();

let ws = null, joined = false, myId = null, everWelcomed = false, kicked = false;
let session = store.get('chotet_session'), user = null;
try { user = JSON.parse(store.get('chotet_user') || 'null'); } catch { }
let st = null, ME = null;
const me = { x: S.SPAWN.x, y: S.SPAWN.y, dir: 'down', moving: false, walkT: 0 };
let look = { skin: 0, hair: 0, shirt: 0, pants: 0 };
let myName = '';
const ghosts = {};
let selChip = 50000;
// cài đặt riêng từng máy: âm lượng nhạc, hiệu ứng, chế độ máy yếu
const settings = Object.assign({ music: 0.45, sfx: 0.7, low: false }, (() => { try { return JSON.parse(store.get('chotet_settings') || '{}'); } catch { return {}; } })());
const saveSettings = () => store.set('chotet_settings', JSON.stringify(settings));
Sound.setVolume('music', settings.music); Sound.setVolume('sfx', settings.sfx);
try { const l = JSON.parse(store.get('chotet_look') || 'null'); if (l) look = Object.assign(look, l); } catch { }

/* =================== MÀN HÌNH VÀO =================== */
function showAuth(msg) {
  $('#lookStep').classList.add('hidden'); $('#authStep').classList.remove('hidden');
  $('#authErr').textContent = msg || '';
  setTimeout(() => $('#aUser').focus(), 50);
}
function showLook() {
  $('#authStep').classList.add('hidden'); $('#lookStep').classList.remove('hidden');
  $('#whoUser').textContent = user ? user.username : '';
  $('#name').value = (user && user.displayName) || '';
  if (user && user.look) look = Object.assign(look, user.look);
  document.querySelectorAll('#pickers .sw').forEach((el) => el.classList.toggle('on', look[el.dataset.k] === +el.dataset.i));
  $('#joinBtn').disabled = false; $('#joinBtn').textContent = 'VÀO CHỢ ▶';
}
function clearSession() { session = null; user = null; store.set('chotet_session', ''); store.set('chotet_user', ''); }
async function doLogout() {
  const s = session; clearSession();
  try { await fetch('/api/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session: s }) }); } catch { }
  location.reload();
}
(function setupAuth() {
  let mode = 'login';
  const setMode = (m) => {
    mode = m;
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === m));
    $('#aPass2Wrap').classList.toggle('hidden', m !== 'signup');
    $('#aPass').autocomplete = m === 'signup' ? 'new-password' : 'current-password';
    $('#authBtn').textContent = m === 'signup' ? 'TẠO TÀI KHOẢN ▶' : 'ĐĂNG NHẬP ▶';
    $('#authHint').textContent = m === 'signup'
      ? 'Tên đăng nhập 3–20 ký tự: chữ thường không dấu, số, dấu _. Mật khẩu tối thiểu 6 ký tự. Quên mật khẩu là không lấy lại được.'
      : 'Chưa có tài khoản? Chọn tab Đăng ký.';
    $('#authErr').textContent = '';
  };
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => setMode(t.dataset.tab)));
  $('#aUser').addEventListener('input', (e) => { const v = e.target.value.toLowerCase().replace(/\s/g, ''); if (v !== e.target.value) e.target.value = v; });
  $('#authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = $('#aUser').value.trim().toLowerCase(), password = $('#aPass').value;
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return ($('#authErr').textContent = 'Tên đăng nhập 3–20 ký tự, chỉ gồm chữ thường không dấu, số và dấu _');
    if (password.length < 6) return ($('#authErr').textContent = 'Mật khẩu tối thiểu 6 ký tự');
    if (mode === 'signup' && password !== $('#aPass2').value) return ($('#authErr').textContent = 'Hai lần nhập mật khẩu không khớp');
    const btn = $('#authBtn'); btn.disabled = true; $('#authErr').textContent = '';
    try {
      const r = await fetch('/api/' + mode, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const d = await r.json();
      if (!d.ok) { $('#authErr').textContent = d.error || 'Có lỗi, thử lại'; return; }
      session = d.session; user = d.user;
      Analytics.log(mode === 'signup' ? 'sign_up' : 'login', { method: 'password' });
      store.set('chotet_session', session); store.set('chotet_user', JSON.stringify(user));
      $('#aPass').value = ''; $('#aPass2').value = '';
      showLook();
    } catch { $('#authErr').textContent = 'Không kết nối được máy chủ'; }
    finally { btn.disabled = false; }
  });
  $('#logoutLink').addEventListener('click', (e) => { e.preventDefault(); doLogout(); });
  $('#rejoinBtn').addEventListener('click', () => { kicked = false; $('#kicked').classList.add('hidden'); connect(); });
  if (session && user) showLook(); else showAuth();
})();
(function setupJoin() {
  const labels = { skin: 'Da', hair: 'Tóc', shirt: 'Áo', pants: 'Quần' };
  const wrap = $('#pickers');
  for (const k of Object.keys(labels)) {
    const row = document.createElement('div'); row.className = 'pick';
    row.innerHTML = `<span>${labels[k]}</span>` + S.LOOKS[k].map((col, i) => `<div class="sw" data-k="${k}" data-i="${i}" style="background:${col}"></div>`).join('');
    wrap.appendChild(row);
  }
  const mark = () => wrap.querySelectorAll('.sw').forEach((el) => el.classList.toggle('on', look[el.dataset.k] === +el.dataset.i));
  wrap.addEventListener('click', (e) => { const s = e.target.closest('.sw'); if (!s) return; look[s.dataset.k] = +s.dataset.i; mark(); });
  mark();
  const pc = $('#preview').getContext('2d');
  let pt = 0;
  (function prev() {
    if (joined) return;
    pt++;
    pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, 96, 120);
    pc.setTransform(4, 0, 0, 4, 0, 0);
    drawChar(pc, 12, 27, look, {}, ['down', 'right', 'up', 'left'][Math.floor(pt / 90) % 4], Math.floor(pt / 10), true);
    requestAnimationFrame(prev);
  })();
  const go = () => {
    if (!session) return showAuth();
    myName = $('#name').value.trim() || (user && user.username) || 'Khách';
    store.set('chotet_look', JSON.stringify(look));
    $('#joinBtn').disabled = true; $('#joinBtn').textContent = 'Đang vào...';
    Sound.start(); // trình duyệt chỉ cho phát tiếng sau khi người chơi bấm
    if (IS_MOBILE) { // Android: vào toàn màn hình và khoá ngang. iPhone không hỗ trợ, bỏ qua.
      try {
        const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
        const p = rq && rq.call(el, { navigationUI: 'hide' });
        if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { });
      } catch { }
    }
    connect();
  };
  $('#joinBtn').addEventListener('click', go);
  $('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
})();

/* =================== MẠNG =================== */
function sendMsg(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onopen = () => {
    $('#conn').classList.add('hidden');
    sendMsg({ t: 'join', session, name: myName, look });
  };
  ws.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.t === 'auth_fail') { // phiên hết hạn hoặc bị đăng xuất
      clearSession(); kicked = true; try { ws.close(); } catch { }
      if (joined) location.reload(); else showAuth('Phiên đăng nhập đã hết hạn, đăng nhập lại nhé.');
      return;
    }
    if (m.t === 'kicked') { kicked = true; $('#conn').classList.add('hidden'); $('#kicked').classList.remove('hidden'); return; }
    if (m.t === 'error') { addFeed(m.text); if (!joined) { $('#joinBtn').disabled = false; $('#joinBtn').textContent = 'VÀO CHỢ ▶'; } return; }
    if (m.t === 'welcome') {
      myId = m.id;
      if (user) { user.displayName = myName; user.look = { ...look }; store.set('chotet_user', JSON.stringify(user)); }
      if (!everWelcomed) { me.x = m.x; me.y = m.y; everWelcomed = true; }
      if (!joined) { joined = true; document.body.classList.add('joined'); $('#join').classList.add('hidden'); $('#hud').classList.remove('hidden'); Analytics.setUser(myId); Analytics.log('join_market', { device: IS_MOBILE ? 'mobile' : 'desktop' }); }
    } else if (m.t === 'state') {
      st = m.s; ME = m.me; onState();
    } else if (m.t === 'toast') {
      addFeed(m.text, m.kind);
      Sound.play({ win: 'coin', lose: 'lose', big: 'notify', ach: 'ach', secret: 'secret' }[m.kind] || 'click', 150);
      if (m.kind === 'ach' && m.text.includes(myName)) Analytics.log('achievement', { text: m.text.slice(0, 90) });
    } else if (m.t === 'fb_result') {
      const msg = $('#fbMsg'), btn = $('#fbSend');
      if (msg) { msg.textContent = m.text; msg.classList.toggle('okmsg', !!m.ok); }
      if (btn) btn.disabled = false;
      if (m.ok) { const ta = $('#fbText'); if (ta) ta.value = ''; const fc = $('#fbCount'); if (fc) fc.textContent = '0/500'; const fl = $('#fbLeft'); if (fl) fl.textContent = Math.max(0, (+fl.dataset.n || 1) - 1), fl.dataset.n = Math.max(0, (+fl.dataset.n || 1) - 1); Analytics.log('feedback_sent', { kind: fbKind }); Sound.play('coin'); }
      else addFeed(m.text);
    }
  };
  ws.onclose = (ev) => {
    if (kicked || ev.code === 4001) { kicked = true; return; } // bị đá hoặc hết phiên: không tự nối lại
    if (joined) $('#conn').classList.remove('hidden');
    else { $('#joinBtn').disabled = false; $('#joinBtn').textContent = 'VÀO CHỢ ▶'; addFeed('Không kết nối được server'); }
    setTimeout(() => { if (joined && !kicked) connect(); }, 1500);
  };
}

/* =================== INPUT =================== */
const keys = {};
const chatEl = $('#chat');
addEventListener('keydown', (e) => {
  if (!joined) return;
  if (modalKind) { if (e.key === 'Escape') closeModal(); return; } // đang mở cửa sổ: không đi, không chat
  if (document.activeElement === chatEl) {
    if (e.key === 'Escape') { chatEl.classList.add('hidden'); chatEl.blur(); }
    return;
  }
  if (e.key === 'Enter') { openChat(); e.preventDefault(); return; }
  keys[e.code] = true;
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function openChat() { chatEl.classList.remove('hidden'); chatEl.focus(); }
$('#chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const s = chatEl.value.trim(); if (s) sendMsg({ t: 'chat', text: s });
  chatEl.value = ''; chatEl.classList.add('hidden'); chatEl.blur();
});
chatEl.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== chatEl) chatEl.classList.add('hidden'); }, 100));

/* ---- điều khiển điện thoại ---- */
const joy = { active: false, id: null, cx: 0, cy: 0, x: 0, y: 0 };
(function setupTouch() {
  const zone = $('#joyZone'), base = $('#joy'), knob = $('#knob'), R = 52;
  const move = (e) => {
    let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy;
    const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    joy.x = dx / R; joy.y = dy / R;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  };
  zone.addEventListener('pointerdown', (e) => {
    if (joy.active) return;
    const r = base.getBoundingClientRect();
    joy.active = true; joy.id = e.pointerId; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2;
    try { zone.setPointerCapture(e.pointerId); } catch { }
    zone.classList.add('active'); move(e); e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => { if (joy.active && e.pointerId === joy.id) move(e); });
  const end = (e) => { if (e.pointerId !== joy.id) return; joy.active = false; joy.x = joy.y = 0; knob.style.transform = ''; zone.classList.remove('active'); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  $('#chatBtn').addEventListener('click', openChat);
  $('#boardBtn').addEventListener('click', () => $('#board').classList.toggle('open'));
  $('#board').addEventListener('click', () => $('#board').classList.remove('open'));
  // chặn kéo trang / zoom ngoài các vùng cuộn được
  document.addEventListener('touchmove', (e) => { if (IS_MOBILE && !e.target.closest('#side, #board, .overlay, input')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
})();

function updateMe(dt) {
  let vx = 0, vy = 0;
  if (document.activeElement !== chatEl && !modalKind) {
    if (keys.KeyA || keys.ArrowLeft) vx -= 1;
    if (keys.KeyD || keys.ArrowRight) vx += 1;
    if (keys.KeyW || keys.ArrowUp) vy -= 1;
    if (keys.KeyS || keys.ArrowDown) vy += 1;
  }
  let mag = 1;
  if (joy.active) {
    const jm = Math.hypot(joy.x, joy.y);
    if (jm > 0.15) { vx = joy.x; vy = joy.y; mag = Math.min(1, 0.35 + jm); }
  }
  me.moving = !!(vx || vy);
  if (me.moving) {
    const l = Math.hypot(vx, vy), sp = 80 * dt * mag;
    const nx = me.x + (vx / l) * sp, ny = me.y + (vy / l) * sp;
    const free = (x, y) => !solidAt(x - 4, y - 3) && !solidAt(x + 4, y - 3) && !solidAt(x - 4, y) && !solidAt(x + 4, y);
    if (free(nx, me.y)) me.x = nx;
    if (free(me.x, ny)) me.y = ny;
    if (Math.abs(vx) > Math.abs(vy)) me.dir = vx < 0 ? 'left' : 'right'; else me.dir = vy < 0 ? 'up' : 'down';
    me.walkT += dt;
  }
}
let lastSend = 0, lastSent = '';
function netSend(t) {
  if (t - lastSend < 66) return;
  const k = `${Math.round(me.x)},${Math.round(me.y)},${me.dir},${me.moving}`;
  if (k === lastSent && t - lastSend < 1000) return;
  lastSend = t; lastSent = k;
  sendMsg({ t: 'pos', x: me.x, y: me.y, dir: me.dir, moving: me.moving });
}
function currentZone() {
  for (const z of Object.keys(S.ZONES)) { const r = S.ZONES[z]; if (me.x >= r.x && me.x < r.x + r.w && me.y >= r.y && me.y < r.y + r.h) return z; }
  return null;
}

/* =================== RENDER =================== */
const petals = [];
for (let i = 0; i < 40; i++) petals.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, v: 20 + Math.random() * 30, w: Math.random() * 6, c: Math.random() < .5 ? '#ffd23f' : '#ff9ebb' });
let lastT = performance.now();
function frame(t) {
  const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t;
  if (joined) { updateMe(dt); netSend(t); }
  render(t / 1000, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function render(time, dt) {
  const vw = cv.width / SCALE, vh = cv.height / SCALE;
  const sideEl = $('#side');
  const visW = IS_MOBILE && !sideEl.classList.contains('hidden') ? cv.width - sideEl.offsetWidth - 12 : cv.width;
  const camX = MW * T <= vw ? (MW * T - vw) / 2 : clamp(me.x - visW / SCALE / 2, 0, MW * T - vw);
  const camY = MH * T <= vh ? (MH * T - vh) / 2 : clamp(me.y - vh / 2, 0, MH * T - vh);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1a0f0a'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.imageSmoothingEnabled = false;
  const ox = Math.round(camX * SCALE), oy = Math.round(camY * SCALE);
  selfSX = me.x * SCALE - ox;
  ctx.setTransform(SCALE, 0, 0, SCALE, -ox, -oy);
  ctx.drawImage(mapCv, 0, 0);

  // bầu cua động
  const bc = st && st.bc;
  if (bc) {
    const cx = 10 * T, cy = 8 * T + 8;
    if (bc.phase === 'roll') {
      const jx = Math.round(Math.sin(time * 40) * 2), jy = Math.round(Math.cos(time * 33) * 1);
      rect(ctx, cx - 13 + jx, cy - 6 + jy, 26, 14, '#e8e8f0'); rect(ctx, cx - 10 + jx, cy - 9 + jy, 20, 4, '#d0d0dc'); rect(ctx, cx - 13 + jx, cy + 6 + jy, 26, 2, '#9a9aac');
      rect(ctx, cx - 6 + jx, cy - 2 + jy, 12, 2, '#3d6fb5');
    } else if (bc.phase === 'result' && bc.dice) {
      rect(ctx, cx - 19, cy - 8, 38, 16, 'rgba(255,255,255,.85)');
      bc.dice.forEach((d, i) => { const dx = cx - 17 + i * 12; rect(ctx, dx, cy - 6, 10, 10, '#fff'); rect(ctx, dx, cy + 4, 10, 1, '#999'); drawFace(ctx, d, dx + 1, cy - 5, 1); });
    }
  }
  // đua
  const race = st && st.race;
  const span = S.TRACK.x1 - S.TRACK.x0;
  for (let i = 0; i < 6; i++) {
    const r = race ? race.racers[i] : { pos: 0, st: '' };
    const g = ghosts['r' + i] || (ghosts['r' + i] = { x: r.pos });
    g.x += (r.pos - g.x) * Math.min(1, dt * 10);
    const px = Math.round(S.TRACK.x0 + g.x * span) - 14, py = S.TRACK.y0 + i * T + 4;
    const running = race && race.phase === 'run' && r.st !== 'stun';
    if (r.st === 'boost') for (let k = 0; k < 3; k++) rect(ctx, px - 4 - k * 3, py + 2 + k * 2, 3, 1, '#ffffffaa');
    drawAnimal(ctx, px, py, i, running ? Math.floor(time * 10 + i) : 0);
    if (r.st === 'stun') { const a = time * 8; rect(ctx, px + 8 + Math.round(Math.cos(a) * 4), py - 3, 2, 2, '#ffd23f'); rect(ctx, px + 8 - Math.round(Math.cos(a) * 4), py - 2, 2, 2, '#fff'); }
    if (race && race.phase === 'result' && race.winner === i) { rect(ctx, px + 10, py - 4, 5, 2, '#ffd23f'); rect(ctx, px + 10, py - 5, 1, 1, '#ffd23f'); rect(ctx, px + 12, py - 5, 1, 1, '#ffd23f'); rect(ctx, px + 14, py - 5, 1, 1, '#ffd23f'); }
  }
  // bài trên bàn
  const cds = st && st.cards;
  if (cds) for (const [kind, tx] of [['xidach', 29], ['cao', 36]]) {
    const tb = cds[kind]; if (!tb || tb.phase === 'bet') continue;
    const n = tb.dealer.cards ? tb.dealer.cards.length : tb.dealer.n;
    for (let i = 0; i < n; i++) {
      const x = tx * T + 8 + i * 8, y = 20 * T + 5;
      if (tb.dealer.cards) { const cc = tb.dealer.cards[i]; rect(ctx, x, y, 7, 9, '#fff'); rect(ctx, x + 2, y + 3, 3, 3, Math.floor(cc / 13) >= 2 ? '#d62828' : '#111'); }
      else { rect(ctx, x, y, 7, 9, '#fff'); rect(ctx, x + 1, y + 1, 5, 7, '#c1121f'); }
    }
    tb.seats.forEach((se, i) => { for (let k = 0; k < se.n; k++) rect(ctx, tx * T + 4 + i * 10 + k * 2, 21 * T + 8, 5, 6, se.cards ? '#fff' : '#c1121f'); });
  }
  // NPC
  const ents = [];
  ents.push({ y: 20 * T, draw: () => drawChar(ctx, 31 * T, 20 * T, { skin: 1, hair: 0, shirt: 5, pants: 3 }, { shirt: 'vest', acc: 'kinh_ram' }, 'down', 0, false) });
  ents.push({ y: 20 * T, draw: () => drawChar(ctx, 38 * T, 20 * T, { skin: 0, hair: 4, shirt: 0, pants: 0 }, { shirt: 'ao_dai_vang', acc: 'quat' }, 'down', 0, false) });
  ents.push({ y: 19 * T, draw: () => drawOngDia(ctx, 22 * T, 19 * T, time) });
  ents.push({ y: 20 * T + 14, draw: () => drawChar(ctx, 8 * T + 4, 20 * T + 14, { skin: 0, hair: 0, shirt: 0, pants: 3 }, { shirt: 'ao_dai_do', hat: 'non_la', acc: 'quat' }, 'down', 0, false) });
  ents.push({ y: 32 * T + 14, draw: () => drawOngDo(ctx, 21.5 * T, 32 * T + 14, time) });
  ents.push({ y: 31 * T + 10, draw: () => drawLion(ctx, 35.5 * T, 31 * T + 10, time) });
  // gà trong sới
  const dgs = st && st.daga;
  for (let side = 0; side < 2; side++) {
    const face = side ? -1 : 1, hit = dgs && dgs.hit;
    let lunge = 0;
    if (dgs && dgs.phase === 'fight') { lunge = hit && hit.by === side ? 8 : 0; if (hit && hit.by !== side && !hit.miss) lunge = -3; }
    const lose = dgs && dgs.phase === 'result' && dgs.winner !== side;
    const gx = S.RING.x - face * (lose ? 22 : 14), gy = S.RING.y + 6 + (dgs && dgs.phase === 'fight' ? Math.round(Math.sin(time * 9 + side) * 1) : 0);
    ents.push({ y: gy, draw: () => {
      drawRooster(ctx, gx, gy, side, face, dgs && dgs.phase === 'fight' ? time : 0, lunge);
      if (dgs && dgs.phase === 'fight' && hit && hit.by !== side && !hit.miss) for (let k = 0; k < 4; k++) rect(ctx, gx + Math.round(Math.cos(time * 20 + k) * 7), gy - 10 + Math.round(Math.sin(time * 17 + k) * 6), 1, 2, side ? '#4f7a94' : '#f39c12');
      if (dgs && dgs.phase === 'result' && dgs.winner === side) { rect(ctx, gx - 2, gy - 22, 5, 2, '#ffd23f'); rect(ctx, gx - 2, gy - 23, 1, 1, '#ffd23f'); rect(ctx, gx, gy - 23, 1, 1, '#ffd23f'); rect(ctx, gx + 2, gy - 23, 1, 1, '#ffd23f'); }
    } });
  }
  // người chơi
  const plist = st ? st.players : [];
  for (const p of plist) {
    if (p.id === myId) continue;
    const g = ghosts[p.id] || (ghosts[p.id] = { x: p.x, y: p.y, wt: 0 });
    g.x += (p.x - g.x) * Math.min(1, dt * 12); g.y += (p.y - g.y) * Math.min(1, dt * 12);
    if (p.moving) g.wt += dt;
    ents.push({ y: g.y, p, g, draw: () => drawChar(ctx, g.x, g.y, p.look, p.equip, p.dir, Math.floor(g.wt * 8), p.moving) });
  }
  if (joined) ents.push({ y: me.y, self: true, draw: () => drawChar(ctx, me.x, me.y, look, ME ? ME.equip : {}, me.dir, Math.floor(me.walkT * 8), me.moving) });
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.draw());

  // ---- ngày đêm (toạ độ màn hình) ----
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawSky(time, dt, ox, oy, ents);
  // ---- lớp chữ (toạ độ màn hình) ----
  const sx = (wx) => wx * SCALE - ox, sy = (wy) => wy * SCALE - oy;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  const label = (txt, x, y, size, col, bg) => {
    ctx.font = `900 ${size}px "Segoe UI", Tahoma, sans-serif`;
    if (bg) { const w = ctx.measureText(txt).width + 14; ctx.fillStyle = bg; ctx.fillRect(x - w / 2, y - size - 6, w, size + 8); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.strokeRect(x - w / 2, y - size - 6, w, size + 8); }
    ctx.lineWidth = 4; ctx.strokeStyle = '#2a0306'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y);
  };
  const ls = Math.max(13, SCALE * 4);
  label('🎲 BẦU CUA BỊP', sx(10 * T), sy(5 * T + 4), ls, '#ffd75e', '#7a0f14');
  label('🏇 TRƯỜNG ĐUA CON GIÁP', sx(31.5 * T), sy(2 * T + 6), ls, '#ffd75e', '#7a0f14');
  label('🛍️ SHOP ĐỒ TẾT', sx(8.5 * T), sy(18 * T - 4), ls, '#ffd75e', '#7a0f14');
  label('🧧 ÔNG ĐỊA', sx(22 * T), sy(17 * T + 6), ls, '#ffd75e', '#7a0f14');
  label('🃏 SÒNG BÀI TẾT', sx(35 * T), sy(17 * T - 2), ls, '#ffd75e', '#1f6b3a');
  label('XÌ DÁCH · ' + S.DEALERS.xidach, sx(31 * T), sy(18 * T + 10), Math.max(11, SCALE * 3), '#fff');
  label('CÀO 3 LÁ · ' + S.DEALERS.cao, sx(38 * T), sy(18 * T + 10), Math.max(11, SCALE * 3), '#fff');
  label('🐓 SỚI ĐÁ GÀ', sx(9 * T), sy(29 * T + 12), ls, '#ffd75e', '#7a0f14');
  label('🖌️ THẦY ĐỒ', sx(21.5 * T), sy(29 * T + 12), ls, '#ffd75e', '#7a0f14');
  { // bảng đếm ngược giao thừa
    const cd = countdownParts();
    ctx.font = `900 ${Math.max(12, SCALE * 4.6)}px "Segoe UI", Tahoma, sans-serif`; ctx.textBaseline = 'middle';
    const txt = cd ? `${cd.d} ngày ${cd.hh}:${cd.mm}:${cd.ss}` : '🎆 CHÚC MỪNG NĂM MỚI 🎆';
    ctx.lineWidth = 3; ctx.strokeStyle = '#2a0306'; ctx.strokeText(txt, sx(35.5 * T), sy(29 * T + 16)); ctx.fillStyle = '#ffd23f'; ctx.fillText(txt, sx(35.5 * T), sy(29 * T + 16));
    ctx.font = `800 ${Math.max(10, SCALE * 2.4)}px "Segoe UI", Tahoma, sans-serif`; ctx.fillStyle = '#ffcf9e';
    ctx.fillText(cd ? 'ĐẾM NGƯỢC GIAO THỪA ĐINH MÙI' : 'XUÂN ĐINH MÙI 2027', sx(35.5 * T), sy(29 * T + 6));
    ctx.textBaseline = 'bottom';
  }
  if (dgs && dgs.phase !== 'bet') { // thanh máu gà
    dgs.cocks.forEach((ck, side) => {
      const x = sx(S.RING.x - (side ? -14 : 14)) - 10 * SCALE / 2, y = sy(S.RING.y - 20), w = 10 * SCALE, h = Math.max(4, SCALE);
      ctx.fillStyle = '#2a0306'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = side ? '#4f9fd8' : '#e63946'; ctx.fillRect(x, y, w * Math.max(0, ck.hp / ck.maxHp), h);
    });
    if (dgs.hit && !dgs.hit.miss) { const hx = sx(S.RING.x + (dgs.hit.by ? -14 : 14)), hy = sy(S.RING.y - 26); ctx.font = `900 ${Math.max(12, SCALE * 4)}px "Segoe UI", sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText((dgs.hit.crit ? 'CỰA! ' : '') + '-' + dgs.hit.dmg, hx, hy); ctx.fillStyle = dgs.hit.crit ? '#ffd23f' : '#fff'; ctx.fillText((dgs.hit.crit ? 'CỰA! ' : '') + '-' + dgs.hit.dmg, hx, hy); }
  }
  // sự kiện đua
  if (race) {
    ctx.font = `700 ${Math.max(11, SCALE * 3)}px "Segoe UI", sans-serif`;
    race.racers.forEach((r, i) => {
      if (!r.ev) return;
      const g = ghosts['r' + i];
      const x = sx(S.TRACK.x0 + g.x * span - 7), y = sy(S.TRACK.y0 + i * T + 2);
      ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(r.ev, x, y); ctx.fillStyle = '#fff'; ctx.fillText(r.ev, x, y);
    });
  }
  // tên + bong bóng chat
  const nameSize = Math.max(12, SCALE * 3);
  for (const e of ents) {
    let x, y, name, chat, title = '', chu = null, isMe = false;
    if (e.self) { x = me.x; y = me.y; name = myName; const mp = plist.find((p) => p.id === myId); chat = mp ? mp.chat : ''; title = mp ? mp.title : ''; chu = ME && ME.equip.chu; isMe = true; }
    else if (e.p) { x = e.g.x; y = e.g.y; name = e.p.name; chat = e.p.chat; title = e.p.title; chu = e.p.equip && e.p.equip.chu; }
    else continue;
    const hy = sy(y - 25 - (ME_HAT_TALL[(e.self ? (ME && ME.equip.hat) : e.p.equip && e.p.equip.hat)] || 0));
    ctx.font = `800 ${nameSize}px "Segoe UI", sans-serif`;
    ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(name, sx(x), hy); ctx.fillStyle = isMe ? '#ffd75e' : '#fff'; ctx.fillText(name, sx(x), hy);
    let top = hy - nameSize;
    if (title) {
      const ts = Math.max(10, Math.round(nameSize * 0.78));
      ctx.font = `italic 800 ${ts}px "Segoe UI", sans-serif`;
      ctx.lineWidth = 3; ctx.strokeStyle = '#2a0306'; ctx.strokeText('«' + title + '»', sx(x), top - 1); ctx.fillStyle = '#ffcf5e'; ctx.fillText('«' + title + '»', sx(x), top - 1);
      top -= ts + 2;
    }
    if (chu && S.ITEMS[chu]) { // chữ thư pháp trên giấy đỏ xoay chéo
      const cs = Math.max(16, nameSize * 1.5), cx = sx(x), cy = top - cs * 0.75;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#c1121f'; ctx.fillRect(-cs / 2, -cs / 2, cs, cs); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.strokeRect(-cs / 2, -cs / 2, cs, cs);
      ctx.restore();
      ctx.font = `900 ${Math.round(cs * 0.5)}px "Segoe UI", serif`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffd23f'; ctx.fillText(S.ITEMS[chu].glyph, cx, cy + 1); ctx.textBaseline = 'bottom';
      top -= cs * 1.5;
    }
    if (chat) {
      ctx.font = `600 ${nameSize}px "Segoe UI", sans-serif`;
      const w = Math.min(320, ctx.measureText(chat).width + 16), bx = sx(x) - w / 2, by = top - 22;
      ctx.fillStyle = '#fff'; ctx.fillRect(bx, by, w, nameSize + 10); ctx.fillRect(sx(x) - 4, by + nameSize + 10, 8, 5);
      ctx.strokeStyle = '#2a0306'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, w, nameSize + 10);
      ctx.fillStyle = '#2a0306'; ctx.fillText(chat, sx(x), by + nameSize + 6, w - 10);
    }
  }
  // hoa rơi
  if (!settings.low) for (const p of petals) {
    p.y += p.v * dt; p.x += Math.sin(time + p.w) * 15 * dt;
    if (p.y > cv.height) { p.y = -10; p.x = Math.random() * cv.width; }
    ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), SCALE, SCALE);
  }
  drawCelebration(time, dt);
}

const ME_HAT_TALL = { non_la: 3, sung_de: 3, mu_than_tai: 3, vuong_mien: 3, mao_ngoc_hoang: 3, khan_dong: 1, non_quai_thao: 1 };
function countdownParts() { // null nếu đã qua giao thừa
  const diff = TET - clockNow(); if (diff <= 0) return null;
  const s2 = Math.floor(diff / 1000), p2 = (n) => String(n).padStart(2, '0');
  return { d: Math.floor(s2 / 86400), hh: p2(Math.floor(s2 / 3600) % 24), mm: p2(Math.floor(s2 / 60) % 60), ss: p2(s2 % 60), diff };
}

/* =================== HUD =================== */
function addFeed(text, kind) {
  const el = document.createElement('div');
  el.textContent = text; if (kind) el.className = kind;
  const f = $('#feed'); f.appendChild(el);
  while (f.children.length > (IS_MOBILE ? 4 : 7)) f.removeChild(f.firstChild);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 700); }, kind === 'big' || kind === 'secret' ? 12000 : 8000);
}
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

let topKey = '', sideKey = '', selfSX = 0, sideLeft = false;
function onState() {
  if (!st || !ME) return;
  const mine = st.players.find((p) => p.id === myId);
  // ô của tôi
  const eqNames = ['hat', 'shirt', 'acc'].map((s) => ME.equip[s]).filter(Boolean).map((id) => S.ITEMS[id].name);
  $('#me').innerHTML = `<div>🧑 <b>${esc(myName)}</b> <a href="#" data-act="logout" style="font-size:11px">Đăng xuất</a></div>
    <div class="money">🧧 ${fmt(ME.money)}</div>
    <div style="font-size:12px;opacity:.85">Tài sản: ${fmt(mine ? mine.nw : ME.money)}${eqNames.length ? ' · Đang mặc: ' + esc(eqNames.join(', ')) : ''}</div>`;
  // bảng xếp hạng mọi lúc (cả người đang offline)
  const top = st.top || [];
  const wk = (st.week && st.week.top) || [];
  const bkey = JSON.stringify([top, wk, st.players.length, myId]);
  if (bkey !== boardKey) {
    boardKey = bkey;
    $('#board').innerHTML = `<b style="color:#ffd75e">🏆 BXH tài sản</b> <span style="font-size:11px;opacity:.8">· ${st.players.length} đang trong chợ</span>` + top.map((p, i) =>
      `<div class="row ${p.id === myId ? 'you' : ''} ${p.on ? '' : 'off'}"><span>${i === 0 ? '👑' : i + 1 + '.'} ${esc(p.name)}${p.on ? ' <i class="dot"></i>' : ''}</span><span>${fmt(p.nw)}</span></div>`).join('') +
      `<div class="wkhead">🔥 Lãi ${esc(S.weekLabel(st.week.key))}</div>` + (wk.length ? wk.slice(0, 3).map((p, i) =>
        `<div class="row ${p.id === myId ? 'you' : ''}"><span>${['🥇', '🥈', '🥉'][i]} ${esc(p.name)}</span><span class="${p.profit >= 0 ? 'pos' : 'neg'}">${p.profit >= 0 ? '+' : ''}${sh(p.profit)}</span></div>`).join('') : '<div class="row off"><span>Chưa ai có lãi tuần này</span></div>');
  }
  $('#questBtn').classList.toggle('alert', !!(ME.prog && !ME.prog.claimed));
  renderTopbar();
  renderSide();
  if (modalKind === 'quest') renderQuestModal();
  stateSounds();
}
let boardKey = '';


function renderSide() {
  const side = $('#side');
  const z = currentZone();
  const zb = $('#zoneBtn');
  if (z !== mobZone) { mobOpen = false; mobZone = z; }
  if (!z) { side.classList.add('hidden'); sideKey = ''; zb.classList.add('hidden'); document.body.classList.remove('sideopen'); return; }
  if (IS_MOBILE && !mobOpen) { // điện thoại: chỉ hiện nút, bấm mới mở bảng
    side.classList.add('hidden'); sideKey = ''; document.body.classList.remove('sideopen');
    zb.classList.remove('hidden'); zb.textContent = zoneBtnLabel(z); zb.classList.toggle('alert', zoneAlert(z));
    return;
  }
  zb.classList.add('hidden');
  side.classList.remove('hidden');
  document.body.classList.toggle('sideopen', IS_MOBILE);
  if (IS_MOBILE) sideLeft = false;
  else if (!sideLeft && selfSX > cv.width * 0.6) sideLeft = true; else if (sideLeft && selfSX < cv.width * 0.4) sideLeft = false;
  side.classList.toggle('left', sideLeft);
  if (z === 'baucua') sideBauCua(side);
  else if (z === 'race') sideRace(side);
  else if (z === 'shop') sideShop(side);
  else if (z === 'ongdia') sideOngDia(side);
  else if (z === 'xidach' || z === 'cao') sideCards(side, z);
  else if (z === 'daga') sideDaga(side);
  else if (z === 'thaydo') sideThayDo(side);
  else if (z === 'countdown') sideCountdown(side);
}
const chipsHTML = () => `<div class="chips">Mức: ${S.CHIPS.map((v) => `<button class="btn sm chip ${v === selChip ? 'on' : ''}" data-act="chip" data-v="${v}">${sh(v)}</button>`).join('')}</div>`;
let mobOpen = false, mobZone = null;
function zoneBtnLabel(z) {
  const sec = (ms) => Math.ceil(ms / 1000) + 's';
  if (z === 'baucua' && st.bc) return `🎲 Bầu cua · ${{ bet: 'cược', roll: 'lắc', result: 'kết quả' }[st.bc.phase]} ${sec(st.bc.left)}`;
  if (z === 'race' && st.race) return `🏇 Đua · ${st.race.phase === 'run' ? 'đang đua!' : st.race.phase === 'bet' ? 'cược ' + sec(st.race.left) : 'kết quả'}`;
  if ((z === 'xidach' || z === 'cao') && st.cards[z]) { const tb = st.cards[z]; return `🃏 ${z === 'xidach' ? 'Xì dách' : 'Cào 3 lá'} · ${{ bet: 'cược', play: 'chơi', result: 'lật bài' }[tb.phase]} ${sec(tb.left)}`; }
  if (z === 'daga' && st.daga) return `🐓 Đá gà · ${st.daga.phase === 'fight' ? 'hiệp ' + st.daga.hiep : st.daga.phase === 'bet' ? 'cược ' + sec(st.daga.left) : 'kết quả'}`;
  if (z === 'thaydo') return '🖌️ Xin quẻ · xin chữ';
  if (z === 'countdown') { const cd = countdownParts(); return cd ? `🎆 Còn ${cd.d} ngày tới Tết` : '🎆 Chúc mừng năm mới'; }
  if (z === 'shop') return '🛍️ Mở shop';
  if (z === 'ongdia') return '🧧 Xin lì xì';
  return S.ZONES[z].label;
}
function zoneAlert(z) { // có việc cần làm: làm nhà cái gian, có lá trong tay áo, đang có ván mình cược
  if (z === 'baucua') return !!ME.cheater;
  if (z === 'thaydo') return !!(ME.prog && !ME.prog.que);
  if (z === 'xidach' || z === 'cao') { const my = ME.cards && ME.cards[z]; const tb = st.cards[z]; return !!(my && my.hand && tb && tb.phase === 'play' && ((my.sleeve !== null && my.sleeve !== undefined && !my.swapped) || (z === 'xidach' && !my.done))); }
  return false;
}
$('#zoneBtn').addEventListener('click', () => { mobOpen = true; renderSide(); });
$('#sideClose').addEventListener('click', () => { mobOpen = false; renderSide(); });

function sideBauCua(side) {
  const bc = st.bc; if (!bc) return;
  const key = `bc|${bc.phase}|${bc.round}|${ME.cheater}|${ME.accused}`;
  if (key !== sideKey) {
    sideKey = key;
    let h = `<h3>🎲 BẦU CUA BỊP — Ván ${bc.round}</h3><div class="phaseline"><span id="bcPh"></span><b id="bcLeft"></b></div>`;
    if (bc.phase !== 'bet') h += `<div class="dicebox" id="bcDice"></div>`;
    h += `<div class="faces">` + S.FACES.map((f, i) => `<div class="face" data-act="bcbet" data-i="${i}" id="bcF${i}"><span class="mine" id="bcM${i}"></span><img class="px" src="${iconURL('face', i)}"><div class="nm">${f.name}</div><div class="tot" id="bcT${i}"></div><div class="who" id="bcW${i}"></div></div>`).join('') + `</div>`;
    if (bc.phase === 'bet') h += chipsHTML() + `<button class="btn sm" data-act="bcundo">↩ Huỷ cược ván này</button>`;
    if (ME.cheater) {
      h += `<div class="cheat"><b>🤫 BẠN LÀ NHÀ CÁI GIAN ván này!</b><br><small>Chọn 1 mặt: chắc chắn có ít nhất 1 viên ra mặt đó. Nhớ đặt cược vào mặt đó, nhưng đừng lộ quá kẻo bị tố (bị bắt là phải đền ${sh(S.ACCUSE_REWARD)} cho mỗi người tố).</small><div class="row">` +
        S.FACES.map((f, i) => `<button class="btn sm cheatb" data-act="cheat" data-i="${i}">${f.name}</button>`).join('') + `<button class="btn sm cheatb" data-act="cheat" data-i="-1">Không bịp</button></div></div>`;
    }
    if (bc.phase === 'result') {
      h += ME.accused ? `<p>🚨 Đã tố! Chờ phán quyết cuối ván...</p>`
        : `<p style="margin:8px 0 4px"><button class="btn red" data-act="accuse">🚨 TỐ BỊP (${sh(S.ACCUSE_COST)})</button></p><small>Nếu ván này có lắc gian, nhà cái đền bạn ${sh(S.ACCUSE_REWARD)}. Nếu không có, bạn mất ${sh(S.ACCUSE_COST)}.</small>`;
    }
    if (bc.phase === 'bet') h += `<p style="font-size:12px;opacity:.8;margin:6px 0 0">Bấm vào ô để đặt cược. Mỗi viên ra trúng mặt bạn cược thì ăn x1 tiền cược. Mỗi ván có thể có người lắc gian 👀</p>`;
    side.innerHTML = h;
  }
  const ph = { bet: '💰 Đặt cược đi!', roll: '🥣 Đang lắc...', result: '🎯 Kết quả' }[bc.phase];
  $('#bcPh').textContent = ph; $('#bcLeft').textContent = Math.ceil(bc.left / 1000) + 's';
  const dbox = $('#bcDice');
  if (dbox) {
    const k = bc.dice ? bc.dice.join() : 'roll';
    if (dbox.dataset.k !== k) { dbox.dataset.k = k; dbox.innerHTML = bc.dice ? bc.dice.map((d) => `<img class="px" src="${iconURL('face', d)}">`).join('') : '<span style="font-size:28px">🥣 lắc lắc lắc...</span>'; }
  }
  for (let i = 0; i < 6; i++) {
    const my = ME.bcBets ? ME.bcBets[i] : 0, t = bc.totals[i];
    $('#bcM' + i).textContent = my ? sh(my) : ''; $('#bcM' + i).style.display = my ? '' : 'none';
    $('#bcT' + i).textContent = t.sum ? `Tổng: ${sh(t.sum)}` : 'Chưa ai cược';
    $('#bcW' + i).textContent = t.who.join(', ');
    $('#bcF' + i).classList.toggle('hit', !!(bc.dice && bc.dice.includes(i)));
  }
  document.querySelectorAll('.cheatb').forEach((b) => b.classList.toggle('on', +b.dataset.i === (ME.cheatFace === null ? -1 : ME.cheatFace)));
}

function sideRace(side) {
  const r = st.race; if (!r) return;
  const key = `race|${r.phase}|${r.round}`;
  const cost = ME.equip.shirt === 'vest' ? S.ITEM_COST / 2 : S.ITEM_COST;
  if (key !== sideKey) {
    sideKey = key;
    let h = `<h3>🏇 ĐUA CON GIÁP — Lượt ${r.round}</h3><div class="phaseline"><span id="rPh"></span><b id="rLeft"></b></div>`;
    if (r.phase === 'bet') h += chipsHTML();
    if (r.phase === 'run') h += `<p style="font-size:12px;margin:0 0 6px">🧨 Pháo: đứng hình 1.5s · 🧧 Lì xì: tăng tốc 2s · giá ${sh(cost)} mỗi lần</p>`;
    h += S.RACERS.map((rc, i) => `<div class="racer" id="rc${i}"><img class="px" src="${iconURL('racer', i)}"><div><div><span class="nm">${rc.name}</span> <span class="odds">x${r.racers[i].odds}</span> <span class="sub2" id="rcB${i}"></span></div><div class="sub2" id="rcE${i}"></div><div class="bar"><i id="rcP${i}"></i></div></div><div class="acts">` +
      (r.phase === 'bet' ? `<button class="btn sm" data-act="rbet" data-i="${i}">Cược</button>` : r.phase === 'run' ? `<button class="btn sm red" data-act="phao" data-i="${i}" title="Ném pháo">🧨</button><button class="btn sm" data-act="lixi" data-i="${i}" title="Lì xì tăng tốc">🧧</button>` : '') +
      `</div></div>`).join('');
    if (r.phase === 'bet') h += `<button class="btn sm" data-act="rundo">↩ Huỷ cược lượt này</button><p style="font-size:12px;opacity:.8;margin:6px 0 0">Tỉ lệ thấp = con đó đang sung. Nhưng sự kiện Tết có thể lật kèo bất cứ lúc nào!</p>`;
    side.innerHTML = h;
  }
  $('#rPh').textContent = { bet: '💰 Đặt cược!', run: '🏁 ĐANG ĐUA!', result: `🏆 ${S.RACERS[r.winner] ? S.RACERS[r.winner].name : ''} thắng!` }[r.phase];
  $('#rLeft').textContent = r.phase === 'run' ? '' : Math.ceil(r.left / 1000) + 's';
  for (let i = 0; i < 6; i++) {
    const my = ME.raceBets ? ME.raceBets[i] : 0, t = r.totals[i];
    $('#rcB' + i).textContent = (my ? `· bạn cược ${sh(my)}` : '') + (t.sum ? ` · tổng ${sh(t.sum)}` : '');
    $('#rcE' + i).textContent = r.racers[i].ev || (t.who.length ? t.who.join(', ') : '');
    $('#rcP' + i).style.width = Math.min(100, r.racers[i].pos * 100) + '%';
    $('#rc' + i).classList.toggle('win', r.phase === 'result' && r.winner === i);
  }
}

function itemRow(id, it, { canBuy = true, note = '' } = {}) {
  const own = ME.owned.includes(id), on = ME.equip[it.slot] === id;
  return `<div class="item ${it.rare ? 'rare' : it.tet ? 'tet' : ''}"><div><div><b>${it.name}</b> <span class="price">${sh(it.price)}</span>${on ? ' · <span style="color:#9fe6a0">đang dùng</span>' : ''}</div>${it.perk ? `<div class="perk">✨ ${it.perk}</div>` : ''}${note ? `<div class="perk note">${note}</div>` : ''}</div><div class="acts">` +
    (!own ? (canBuy ? `<button class="btn sm" data-act="buy" data-id="${id}">Mua</button>` : '')
      : (on ? `<button class="btn sm" data-act="unequip" data-slot="${it.slot}">Tháo</button>` : `<button class="btn sm green" data-act="equip" data-id="${id}">Dùng</button>`) + `<button class="btn sm red" data-act="sell" data-id="${id}">Bán</button>`) +
    `</div></div>`;
}
function sideShop(side) {
  const sp = st.shop || { rare: [], tetOpen: false };
  const key = `shop|${ME.owned.join()}|${S.SLOTS.map((k) => ME.equip[k]).join()}|${JSON.stringify(sp)}`;
  if (key === sideKey) return;
  sideKey = key;
  const groups = { hat: '🎩 Mũ', shirt: '👘 Áo', acc: '✨ Phụ kiện' };
  let h = `<h3>🛍️ SHOP ĐỒ TẾT</h3><p style="font-size:12px;margin:0 0 8px">Mua xong mặc luôn. Món có ✨ chỉ có tác dụng khi đang mặc. Tài sản = tiền + nửa giá đồ đang có (bán lại được nửa giá).</p>`;
  // đồ hiếm hôm nay
  h += `<div class="shopgrp"><b>💎 Đồ hiếm hôm nay</b> <span class="sub3">mỗi món ${S.RARE_STOCK} cái cho cả chợ · đổi đợt lúc 00:00</span>`;
  for (const r of sp.rare) { const it = S.ITEMS[r.id]; h += itemRow(r.id, it, { canBuy: r.left > 0, note: r.left > 0 ? `Còn ${r.left}/${S.RARE_STOCK} cái` : '😢 Đã bán hết' }); }
  for (const id of ME.owned) if (S.ITEMS[id].rare && !sp.rare.some((r) => r.id === id)) h += itemRow(id, S.ITEMS[id]);
  h += '</div>';
  // đồ Tết
  const tetIds = Object.keys(S.ITEMS).filter((id) => S.ITEMS[id].tet);
  h += `<div class="shopgrp"><b>🧧 Đồ giới hạn dịp Tết</b> <span class="sub3">${sp.tetOpen ? 'ĐANG BÁN tới hết mùng 5 Tết (10/02)' : 'chỉ bán 23 tháng Chạp → mùng 5 (31/01 – 10/02/2027)'}</span>`;
  for (const id of tetIds) if (sp.tetOpen || ME.owned.includes(id)) h += itemRow(id, S.ITEMS[id], { canBuy: sp.tetOpen });
  if (!sp.tetOpen) h += `<div class="item"><div class="perk note">${tetIds.map((id) => S.ITEMS[id].name).join(' · ')}: qua Tết là không bao giờ bán lại.</div></div>`;
  h += '</div>';
  for (const slot of Object.keys(groups)) {
    h += `<div class="shopgrp"><b>${groups[slot]}</b>`;
    for (const [id, it] of Object.entries(S.ITEMS)) if (it.slot === slot && !it.rare && !it.tet) h += itemRow(id, it);
    h += '</div>';
  }
  side.innerHTML = h;
}
function sideOngDia(side) {
  if (sideKey === 'ongdia') return;
  sideKey = 'ongdia';
  side.innerHTML = `<h3>🧧 ÔNG ĐỊA PHÁT LỘC</h3><p>"Cháy túi rồi hả con? Lại đây ông lì xì cho!"</p>
    <p style="font-size:12px">Chỉ phát cho ai còn dưới ${sh(S.BEG_LIMIT)}. Mỗi lần ${sh(S.BEG_AMOUNT)} (gấp đôi nếu mặc Áo dài đỏ), mỗi phút được xin 1 lần.</p>
    <button class="btn big" data-act="beg">🙏 XIN LÌ XÌ</button>`;
}

/* ---- ĐÁ GÀ ---- */
function sideDaga(side) {
  const d = st.daga; if (!d) return;
  const SIDE = ['Đỏ', 'Xanh'], myB = ME.dgBets || [0, 0];
  const bar = (v, max, col) => `<span class="sbar"><i style="width:${Math.round(Math.max(0, v) / max * 100)}%;background:${col}"></i></span>`;
  let h = `<h3>🐓 SỚI ĐÁ GÀ — Trận ${d.round}</h3><div class="phaseline"><span>${{ bet: '💰 Đặt cược!', fight: `⚔️ Hiệp ${d.hiep}/12`, result: `🏆 ${SIDE[d.winner] || ''} thắng!` }[d.phase]}</span><b id="dgLeft"></b></div>`;
  h += `<div class="cocks">` + d.cocks.map((c, i) => `<div class="cock ${i ? 'blue' : 'red'} ${d.phase === 'result' && d.winner === i ? 'win' : ''}">
    <div class="ctop"><img class="px" src="${iconURL('cock', i)}"><div><b>${esc(c.name)}</b><div class="sub3">Gà ${SIDE[i]} · <span class="odds">x${c.odds}</span></div></div></div>
    <div class="stat">Máu ${bar(c.hp, c.maxHp, i ? '#4f9fd8' : '#e63946')} <small>${c.hp}/${c.maxHp}</small></div>
    <div class="stat">Sức ${bar(c.pow, 10, '#ffd75e')} <small>${c.pow}</small></div><div class="stat">Tốc ${bar(c.spd, 10, '#9fe6a0')} <small>${c.spd}</small></div>
    <div class="sub3">${d.totals[i].sum ? 'Tổng cược ' + sh(d.totals[i].sum) : 'Chưa ai cược'}${myB[i] ? ` · <b>bạn ${sh(myB[i])}</b>` : ''}</div>
    ${d.phase === 'bet' ? `<button class="btn sm ${i ? '' : 'red'}" data-act="dgbet" data-i="${i}">Cược ${SIDE[i]} ${sh(selChip)}</button>` : ''}</div>`).join('') + `</div>`;
  if (d.phase === 'bet') {
    h += chipsHTML() + (ME.dgBets ? `<button class="btn sm" data-act="dgundo">↩ Huỷ cược trận này</button>` : '');
    h += ME.dgDoped !== null && ME.dgDoped !== undefined
      ? `<div class="cheat">💊 Bạn đã lén cho gà ${SIDE[ME.dgDoped]} uống thuốc. Cầu cho không ai tố...</div>`
      : `<div class="cheat"><b>💊 Cho gà uống thuốc</b> <small>(${sh(S.DOPE_COST)}, gà mạnh hơn 25%). Bị tố trúng thì mất tiền thắng trận này và đền ${sh(S.ACCUSE_REWARD)} cho mỗi người tố.</small><div class="row"><button class="btn sm cheatb" data-act="dgdope" data-i="0">Cho gà Đỏ</button><button class="btn sm cheatb" data-act="dgdope" data-i="1">Cho gà Xanh</button></div></div>`;
  }
  if (d.log && d.log.length) h += `<div class="dglog">${d.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`;
  if (d.phase === 'result' && (ME.dgDoped === null || ME.dgDoped === undefined)) {
    h += ME.dgAccused ? `<p>🚨 Đã tố! Chờ phán quyết...</p>` : `<p style="margin:8px 0 2px"><button class="btn red" data-act="dgaccuse">🚨 TỐ GÀ UỐNG THUỐC (${sh(S.ACCUSE_COST)})</button></p><small>Có ai cho gà uống thuốc thì kẻ đó đền bạn ${sh(S.ACCUSE_REWARD)}, không có thì mất ${sh(S.ACCUSE_COST)}.</small>`;
  }
  if (d.phase === 'bet') h += `<p style="font-size:12px;opacity:.8;margin:6px 0 0">Tỉ lệ tính theo chỉ số: gà mạnh tỉ lệ thấp. Trúng cựa đánh gấp đôi. Hết 12 hiệp thì gà còn nhiều máu hơn thắng.</p>`;
  const key = 'dg' + h;
  if (key !== sideKey) { sideKey = key; side.innerHTML = h; }
  const l = $('#dgLeft'); if (l) l.textContent = d.phase === 'fight' ? '' : Math.ceil(d.left / 1000) + 's';
}
/* ---- THẦY ĐỒ ---- */
function sideThayDo(side) {
  const pr = ME.prog || {};
  const key = `td|${JSON.stringify(pr.que)}|${ME.owned.join()}|${ME.equip.chu}`;
  if (key === sideKey) return;
  sideKey = key;
  let h = `<h3>🖌️ THẦY ĐỒ</h3><p style="font-size:12px;margin:0 0 6px">"Đầu năm xin quẻ cầu may, xin chữ treo nhà lấy hên."</p>`;
  h += `<div class="queBox">`;
  if (pr.que) h += `<div class="que ${pr.que.kind}">Quẻ hôm nay: <b>${S.QUE[pr.que.kind].name}</b></div><p class="verse">“${esc(pr.que.verse)}”</p><div class="perk">${S.QUE[pr.que.kind].effect}</div><small>Mỗi ngày xin 1 quẻ. Mai (sau 00:00) quay lại nhé.</small>`;
  else h += `<p>Mỗi ngày xin được 1 quẻ: <b>Đại cát · Cát · Bình · Hung</b>. Quẻ có hiệu lực tới hết ngày.</p><button class="btn big" data-act="que">🙏 XIN QUẺ (${sh(S.QUE_COST)})</button>`;
  h += `</div><div class="shopgrp"><b>🧧 Xin chữ thư pháp</b> <span class="sub3">treo trên đầu nhân vật</span>`;
  for (const [id, it] of Object.entries(S.ITEMS)) if (it.slot === 'chu') h += itemRow(id, it);
  h += '</div>';
  side.innerHTML = h;
}
/* ---- SÂN KHẤU GIAO THỪA ---- */
function sideCountdown(side) {
  const cd = countdownParts(), pr = ME.prog || {};
  const key = 'cdn|' + (cd ? cd.ss : 'tet') + '|' + (st.shop && st.shop.tetOpen);
  if (key === sideKey) return;
  sideKey = key;
  side.innerHTML = cd
    ? `<h3>🎆 SÂN KHẤU GIAO THỪA</h3><p style="margin:0 0 6px">Còn tới giao thừa Xuân Đinh Mùi (00:00 ngày 06/02/2027):</p>
       <div class="bigcd"><div><b>${cd.d}</b><span>ngày</span></div><div><b>${cd.hh}</b><span>giờ</span></div><div><b>${cd.mm}</b><span>phút</span></div><div><b>${cd.ss}</b><span>giây</span></div></div>
       <p style="font-size:12px">🎇 Đúng giao thừa cả chợ cùng đếm ngược 60 giây cuối rồi bắn pháo hoa suốt 1 giờ. Hẹn ae có mặt ở đây nhé!</p>
       <p style="font-size:12px">${st.shop && st.shop.tetOpen ? '🧧 Shop đang bán đồ giới hạn dịp Tết, qua mùng 5 là hết!' : '🧧 Từ 23 tháng Chạp (31/01) Shop bán đồ giới hạn dịp Tết.'}</p>`
    : `<h3>🎆 CHÚC MỪNG NĂM MỚI</h3><p>Xuân Đinh Mùi 2027 · An khang thịnh vượng · Vạn sự như ý!</p>`;
}

/* ---- SÒNG BÀI ---- */
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['♠', '♣', '♦', '♥'];
function cardHTML(c, extra = '', attrs = '') {
  if (c === null || c === undefined) return `<span class="card back ${extra}" ${attrs}></span>`;
  const su = Math.floor(c / 13);
  return `<span class="card ${su >= 2 ? 'red' : ''} ${extra}" ${attrs}>${RANKS[c % 13]}<i>${SUITS[su]}</i></span>`;
}
function sideCards(side, kind) {
  const tb = st.cards && st.cards[kind]; if (!tb) return;
  const my = (ME.cards && ME.cards[kind]) || {};
  const seated = !!my.hand;
  const xd = kind === 'xidach';
  const title = xd ? '🃏 XÌ DÁCH' : '🃏 CÀO 3 LÁ';
  let h = `<h3>${title} — Ván ${tb.round}</h3><div class="phaseline"><span>${{ bet: '💰 Đặt cược!', play: xd ? '🎴 Rút hay dằn?' : '🎴 Nặn bài...', result: '🎯 Lật bài' }[tb.phase]}</span><b id="cdLeft"></b></div>`;
  // nhà cái
  h += `<div class="cdrow"><div class="cdlbl">🎩 ${S.DEALERS[kind]}${tb.dealer.label ? ` · <b>${tb.dealer.label}</b>` : ''}</div><div class="hand">`;
  if (tb.dealer.cards) h += tb.dealer.cards.map((c) => cardHTML(c)).join('');
  else for (let i = 0; i < tb.dealer.n; i++) {
    const pk = (my.peeks || []).find((x) => x.idx === i);
    h += pk ? cardHTML(pk.card, 'peek') : `<span class="cardwrap">${cardHTML(null)}${seated && tb.phase === 'play' ? `<button class="btn sm peekb" data-act="cdpeek" data-k="${kind}" data-i="${i}" title="Nhìn trộm (${sh(S.PEEK_COST)}), 30% bị bắt">👀${sh(S.PEEK_COST)}</button>` : ''}</span>`;
  }
  h += `</div></div>`;
  // bài của tôi
  if (seated) {
    h += `<div class="cdrow mine"><div class="cdlbl">🫵 Bài của bạn · cược ${sh(my.bet)}${my.label ? ` · <b>${my.label}</b>` : ''}</div><div class="hand">`;
    if (tb.phase === 'bet') h += '<span style="opacity:.7">Chờ chia bài...</span>';
    else h += my.hand.map((c, i) => cardHTML(c, '', my.sleeve !== null && my.sleeve !== undefined && !my.swapped && tb.phase === 'play' ? `data-act="cdswap" data-k="${kind}" data-i="${i}" title="Đổi lá này bằng lá trong tay áo"` : '')).join('');
    h += `</div>`;
    if (tb.phase === 'play' && xd) {
      const next = (my.peeks || []).find((x) => x.next);
      h += `<div class="cdacts">` + (my.done ? '<span>✋ Đã dằn, chờ lật bài...</span>' :
        `<button class="btn green" data-act="cdhit" data-k="${kind}">🃏 Rút</button><button class="btn" data-act="cdstand" data-k="${kind}" ${my.total < 16 ? 'disabled title="Dưới 16 điểm phải rút"' : ''}>✋ Dằn</button>` +
        `<button class="btn sm" data-act="cdpeek" data-k="${kind}" data-t="next" title="30% bị bắt">👀 Xem lá sắp rút (${sh(S.PEEK_COST)})</button>${next ? ` <span>Lá kế: ${cardHTML(next.card, 'peek mini')}</span>` : ''}`) + `</div>`;
    }
    if (my.sleeve !== null && my.sleeve !== undefined && !my.swapped && tb.phase === 'play')
      h += `<div class="cheat">🎴 <b>Lá trong tay áo:</b> ${cardHTML(my.sleeve, 'sleeve mini')} → bấm vào 1 lá bài của bạn để tráo. Không bịp thì cứ kệ nó.<br><small>Bị tố trúng thì đền ${sh(S.ACCUSE_REWARD)} cho mỗi người tố.</small></div>`;
    if (my.swapped) h += `<div style="font-size:12px;color:#d9b3ff">🤫 Bạn đã tráo bài ván này.</div>`;
    h += `</div>`;
  }
  if (tb.phase === 'bet') {
    h += chipsHTML() + `<button class="btn green" data-act="cdbet" data-k="${kind}">💰 Đặt ${sh(selChip)}</button> ${seated ? `<button class="btn sm" data-act="cdundo" data-k="${kind}">↩ Huỷ cược</button>` : ''}`;
  } else if (!seated && tb.phase === 'play') h += `<p style="opacity:.8">Ván này bạn không cược, chờ ván sau nhé.</p>`;
  // người cùng bàn
  const others = tb.seats.filter((s) => s.name !== myName || !seated);
  if (tb.seats.length) {
    h += `<div class="cdlbl" style="margin-top:8px">👥 Cùng bàn</div>` + tb.seats.map((s) => `<div class="seat"><span><b>${esc(s.name)}</b> · ${sh(s.bet)}${s.label ? ` · ${s.label}` : ''}</span><span class="hand smallh">${s.cards ? s.cards.map((c) => cardHTML(c, 'mini')).join('') : Array(s.n).fill(cardHTML(null, 'mini')).join('')}</span>${s.out !== null && s.out !== undefined ? `<b class="${s.out > 0 ? 'pos' : s.out < 0 ? 'neg' : ''}">${s.out > 0 ? '+' : ''}${sh(s.out)}</b>` : ''}</div>`).join('');
  }
  if (tb.phase === 'result' && !my.swapped) {
    h += my.accused ? `<p>🚨 Đã tố! Chờ phán quyết...</p>` : `<p style="margin:8px 0 2px"><button class="btn red" data-act="cdaccuse" data-k="${kind}">🚨 TỐ BỊP (${sh(S.ACCUSE_COST)})</button></p><small>Có ai tráo bài thì kẻ đó đền bạn ${sh(S.ACCUSE_REWARD)}, không có thì mất ${sh(S.ACCUSE_COST)}.</small>`;
  }
  if (tb.phase === 'bet') h += `<p style="font-size:12px;opacity:.8;margin:6px 0 0">${xd
    ? 'Luật Việt: dưới 16 phải rút, quá 21 là quắc. Xì bàn, xì dách, ngũ linh ăn x2. Nhà cái úp cả 2 lá, muốn biết thì... nhìn trộm 👀'
    : 'Cộng điểm 3 lá lấy hàng đơn vị, 9 nút là cao nhất. Ba tiên (3 lá J/Q/K) ăn x3. Ai muốn thì nhìn trộm bài nhà cái 👀'}</p>`;
  const key = 'cd' + kind + h;
  if (key !== sideKey) { sideKey = key; side.innerHTML = h; }
  const l = $('#cdLeft'); if (l) l.textContent = Math.ceil(tb.left / 1000) + 's';
}

// click chung
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || !joined) return;
  const i = +b.dataset.i, a = b.dataset.act;
  switch (a) {
    case 'chip': selChip = +b.dataset.v; if (sideKey.startsWith('cd')) { sideKey = ''; renderSide(); } document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', +c.dataset.v === selChip)); break;
    case 'bcbet': if (st && st.bc && st.bc.phase === 'bet') sendMsg({ t: 'bc_bet', face: i, amount: selChip }); break;
    case 'bcundo': sendMsg({ t: 'bc_undo' }); break;
    case 'cheat': sendMsg({ t: 'bc_cheat', face: i < 0 ? null : i }); break;
    case 'accuse': sendMsg({ t: 'bc_accuse' }); break;
    case 'rbet': sendMsg({ t: 'race_bet', racer: i, amount: selChip }); break;
    case 'rundo': sendMsg({ t: 'race_undo' }); break;
    case 'phao': sendMsg({ t: 'race_item', kind: 'phao', racer: i }); break;
    case 'lixi': sendMsg({ t: 'race_item', kind: 'lixi', racer: i }); break;
    case 'buy': sendMsg({ t: 'buy', id: b.dataset.id }); break;
    case 'sell': sendMsg({ t: 'sell', id: b.dataset.id }); break;
    case 'equip': sendMsg({ t: 'equip', id: b.dataset.id }); break;
    case 'unequip': sendMsg({ t: 'equip', id: null, slot: b.dataset.slot }); break;
    case 'beg': sendMsg({ t: 'beg' }); break;
    case 'logout': e.preventDefault(); if (confirm('Đăng xuất khỏi tài khoản này?')) doLogout(); break;
    case 'cdbet': sendMsg({ t: 'cd_bet', kind: b.dataset.k, amount: selChip }); break;
    case 'cdundo': sendMsg({ t: 'cd_undo', kind: b.dataset.k }); break;
    case 'cdhit': sendMsg({ t: 'cd_hit', kind: b.dataset.k }); break;
    case 'cdstand': sendMsg({ t: 'cd_stand', kind: b.dataset.k }); break;
    case 'cdswap': sendMsg({ t: 'cd_swap', kind: b.dataset.k, idx: i }); break;
    case 'cdpeek': sendMsg(b.dataset.t === 'next' ? { t: 'cd_peek', kind: b.dataset.k, target: 'next' } : { t: 'cd_peek', kind: b.dataset.k, idx: i }); break;
    case 'cdaccuse': sendMsg({ t: 'cd_accuse', kind: b.dataset.k }); break;
    case 'dgbet': if (st && st.daga && st.daga.phase === 'bet') { sendMsg({ t: 'dg_bet', side: i, amount: selChip }); Analytics.log('bet', { game: 'daga', amount: selChip }); } break;
    case 'dgundo': sendMsg({ t: 'dg_undo' }); break;
    case 'dgdope': sendMsg({ t: 'dg_dope', side: i }); break;
    case 'dgaccuse': sendMsg({ t: 'dg_accuse' }); break;
    case 'que': sendMsg({ t: 'que' }); Analytics.log('xin_que'); break;
    // cửa sổ nhiệm vụ / cài đặt / góp ý
    case 'mclose': closeModal(); break;
    case 'qtab': questTab = b.dataset.tab; modalKey = ''; renderQuestModal(); break;
    case 'claimlixi': sendMsg({ t: 'lixi' }); Analytics.log('lixi_claim', { streak: (ME.prog && ME.prog.streak) + 1 }); break;
    case 'settitle': sendMsg({ t: 'title', title: b.dataset.title }); break;
    case 'fbkind': fbKind = b.dataset.k; document.querySelectorAll('[data-act=fbkind]').forEach((x) => x.classList.toggle('on', x === b)); break;
    case 'fbsend': {
      const ta = $('#fbText'), txt = ta ? ta.value.trim() : '';
      if (txt.length < 5) { $('#fbMsg').textContent = 'Viết dài thêm chút nhé (ít nhất 5 ký tự).'; break; }
      b.disabled = true; $('#fbMsg').textContent = 'Đang gửi...';
      sendMsg({ t: 'feedback', kind: fbKind, text: txt });
      break;
    }
  }
  if (['bcbet', 'rbet', 'cdbet', 'dgbet', 'buy', 'chip', 'cdhit', 'cdstand', 'phao', 'lixi', 'claimlixi', 'dgdope', 'que'].includes(a)) Sound.play('click');
  if (a === 'bcbet' || a === 'rbet' || a === 'cdbet') Analytics.log('bet', { game: { bcbet: 'baucua', rbet: 'race', cdbet: b.dataset.k }[a], amount: selChip });
  if (a === 'buy') Analytics.log('shop_buy', { item: b.dataset.id });
  b.blur();
});

/* =================== CỬA SỔ: NHIỆM VỤ · CÀI ĐẶT · GÓP Ý =================== */
let modalKind = null, modalKey = '', questTab = 'today', fbKind = 'idea';
function openModal(kind) {
  modalKind = kind; modalKey = '';
  $('#modal').classList.remove('hidden');
  if (kind === 'quest') renderQuestModal(); else if (kind === 'settings') renderSettings(); else if (kind === 'feedback') renderFeedback();
  Analytics.log('open_panel', { panel: kind });
}
function closeModal() { modalKind = null; $('#modal').classList.add('hidden'); $('#modalBody').innerHTML = ''; }
$('#questBtn').addEventListener('click', () => openModal('quest'));
$('#setBtn').addEventListener('click', () => openModal('settings'));
$('#fbBtn').addEventListener('click', () => openModal('feedback'));
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

function renderQuestModal() {
  const pr = ME && ME.prog; if (!pr) return;
  const key = questTab + JSON.stringify(pr) + JSON.stringify(st.week);
  if (key === modalKey) return; modalKey = key;
  const tabs = [['today', '📜 Hôm nay'], ['ach', `🏅 Thành tựu ${pr.ach.length}/${Object.keys(S.ACHIEVEMENTS).length}`], ['title', '🎖️ Danh hiệu'], ['week', '🔥 BXH tuần']];
  let h = `<h2>📜 NHIỆM VỤ & THÀNH TỰU</h2><div class="tabs mtabs">${tabs.map(([k, l]) => `<button class="tab ${questTab === k ? 'on' : ''}" data-act="qtab" data-tab="${k}">${l}</button>`).join('')}</div><div class="mscroll">`;
  if (questTab === 'today') {
    const cur = pr.claimed ? pr.streak : pr.streak + 1; // ngày sẽ nhận / đã nhận
    h += `<div class="lixiRow">${S.STREAK.map((v, i) => `<div class="lx ${i + 1 < cur || (pr.claimed && i + 1 === cur) ? 'got' : ''} ${i + 1 === cur ? 'cur' : ''}"><span>Ngày ${i + 1}</span><b>${sh(v)}</b></div>`).join('')}</div>`;
    h += pr.claimed ? `<p class="center">✅ Hôm nay đã điểm danh. Mai vào tiếp để nhận <b>${sh(S.STREAK[pr.streak % 7])}</b> (bỏ 1 ngày là về ngày 1).</p>`
      : `<button class="btn big" data-act="claimlixi">🧧 ĐIỂM DANH NHẬN ${sh(S.STREAK[cur - 1])}</button>`;
    h += `<h4>Nhiệm vụ hôm nay <small>· làm mới lúc 00:00</small></h4>` + pr.quests.map((q) => {
      const def = S.QUESTS[q.id];
      return `<div class="quest ${q.done ? 'done' : ''}"><div><b>${q.done ? '✅' : '▫️'} ${esc(S.questText(q.id))}</b><span class="qbar"><i style="width:${Math.round(q.n / def.goal * 100)}%"></i></span></div><div class="qr"><small>${q.n}/${def.goal}</small><b>+${sh(def.reward)}</b></div></div>`;
    }).join('') + `<p class="sub3 center">Xong là tự cộng tiền, không cần bấm nhận.</p>`;
  } else if (questTab === 'ach') {
    h += `<div class="achGrid">` + Object.entries(S.ACHIEVEMENTS).map(([id, a]) => `<div class="ach ${pr.ach.includes(id) ? 'on' : ''}"><b>${pr.ach.includes(id) ? '🏅' : '🔒'} ${a.name}</b><small>${a.desc}</small></div>`).join('') + `</div>`;
  } else if (questTab === 'title') {
    h += `<p>Danh hiệu hiện dưới tên bạn cho cả chợ thấy. Mở khoá thành tựu hoặc vào top 3 BXH tuần để có thêm.</p>`;
    h += `<div class="titleList"><button class="btn ${!pr.title ? 'on' : ''}" data-act="settitle" data-title="">Không hiện</button>` +
      (pr.titles.length ? pr.titles.map((t) => `<button class="btn ${pr.title === t ? 'on' : ''}" data-act="settitle" data-title="${esc(t)}">${esc(t)}</button>`).join('') : '<p class="sub3">Chưa có danh hiệu nào. Chơi thêm đi!</p>') + `</div>`;
  } else if (questTab === 'week') {
    const wk = st.week || { top: [] };
    h += `<p>Xếp theo <b>lãi từ cược và tố bịp</b> trong ${esc(S.weekLabel(wk.key))} (thứ Hai → Chủ nhật). Lì xì, nhiệm vụ, Ông Địa không tính. Ví tiền không bị reset.</p>
      <p>Chốt lúc 00:00 thứ Hai: 🥇 ${sh(S.SEASON_REWARD[0])} · 🥈 ${sh(S.SEASON_REWARD[1])} · 🥉 ${sh(S.SEASON_REWARD[2])} + danh hiệu tuần.</p>
      <p>Lãi của bạn tuần này: <b class="${pr.profit >= 0 ? 'pos' : 'neg'}">${pr.profit >= 0 ? '+' : ''}${fmt(pr.profit)}</b></p>`;
    h += `<div class="wkList">` + (wk.top.length ? wk.top.map((p, i) => `<div class="row ${p.id === myId ? 'you' : ''}"><span>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1 + '.'} ${esc(p.name)}${p.on ? ' <i class="dot"></i>' : ''}</span><span class="${p.profit >= 0 ? 'pos' : 'neg'}">${p.profit >= 0 ? '+' : ''}${fmt(p.profit)}</span></div>`).join('') : '<p class="sub3">Chưa ai có lãi tuần này.</p>') + `</div>`;
    if (wk.last && wk.last.top && wk.last.top.length) h += `<h4>Tuần trước (${esc(S.weekLabel(wk.last._id))})</h4>` + wk.last.top.slice(0, 3).map((p) => `<div class="row"><span>${['🥇', '🥈', '🥉'][p.rank - 1]} ${esc(p.name)}</span><span class="pos">+${fmt(p.profit)}</span></div>`).join('');
  }
  h += `</div>`;
  $('#modalBody').innerHTML = h;
}
function renderSettings() {
  $('#modalBody').innerHTML = `<h2>⚙ CÀI ĐẶT</h2><p class="sub3 center">Lưu riêng trên máy này.</p>
    <label for="volMusic">🎵 Nhạc nền <span id="vmV"></span></label><input type="range" id="volMusic" min="0" max="100" value="${Math.round(settings.music * 100)}">
    <label for="volSfx">🔔 Hiệu ứng âm thanh <span id="vsV"></span></label><input type="range" id="volSfx" min="0" max="100" value="${Math.round(settings.sfx * 100)}">
    <label class="chk"><input type="checkbox" id="lowFx" ${settings.low ? 'checked' : ''}> 🐢 Chế độ máy yếu <small>(tắt hoa rơi và ánh sáng ban đêm cho mượt hơn)</small></label>
    <button class="btn big" data-act="mclose">XONG</button>`;
  const upd = () => { $('#vmV').textContent = Math.round(settings.music * 100) + '%'; $('#vsV').textContent = Math.round(settings.sfx * 100) + '%'; };
  upd();
  $('#volMusic').addEventListener('input', (e) => { settings.music = e.target.value / 100; Sound.setVolume('music', settings.music); saveSettings(); upd(); });
  $('#volSfx').addEventListener('input', (e) => { settings.sfx = e.target.value / 100; Sound.setVolume('sfx', settings.sfx); saveSettings(); upd(); });
  $('#volSfx').addEventListener('change', () => Sound.play('coin'));
  $('#lowFx').addEventListener('change', (e) => { settings.low = e.target.checked; saveSettings(); });
}
function renderFeedback() {
  const left = ME && ME.prog ? ME.prog.fbLeft : S.FEEDBACK_LIMIT;
  $('#modalBody').innerHTML = `<h2>📮 GÓP Ý CHO CHỢ</h2><p class="center">Thấy lỗi, có ý tưởng hay, hay chỉ muốn nhắn gì đó? Ban quản lý chợ đọc hết!</p>
    <div class="fbKinds">${[['bug', '🐞 Báo lỗi'], ['idea', '💡 Ý tưởng'], ['other', '💬 Khác']].map(([k, l]) => `<button class="btn ${fbKind === k ? 'on' : ''}" data-act="fbkind" data-k="${k}">${l}</button>`).join('')}</div>
    <textarea id="fbText" maxlength="500" rows="5" placeholder="Viết góp ý ở đây (tối đa 500 ký tự)..."></textarea>
    <div class="fbFoot"><small id="fbCount">0/500</small><small>Còn <span id="fbLeft" data-n="${left}">${left}</span>/${S.FEEDBACK_LIMIT} lượt hôm nay</small></div>
    <p id="fbMsg" class="err"></p>
    <button class="btn big" data-act="fbsend" id="fbSend" ${left ? '' : 'disabled'}>GỬI GÓP Ý</button>`;
  $('#fbText').addEventListener('input', (e) => { $('#fbCount').textContent = e.target.value.length + '/500'; });
  setTimeout(() => $('#fbText').focus(), 50);
}

/* =================== ÂM THANH THEO DIỄN BIẾN =================== */
const prevPh = {};
function stateSounds() {
  const z = currentZone(), near = (k) => z === k;
  const ph = (k, v) => { const changed = prevPh[k] !== undefined && prevPh[k] !== v; prevPh[k] = v; return changed; };
  if (st.bc && ph('bc', st.bc.phase) && st.bc.phase === 'roll' && near('baucua')) Sound.play('dice');
  if (st.race && ph('race', st.race.phase) && st.race.phase === 'run' && (near('race') || z === null)) Sound.play('phao');
  for (const k of ['xidach', 'cao']) { const tb = st.cards[k]; if (tb && ph(k, tb.phase) && tb.phase === 'play' && ME.cards[k] && ME.cards[k].hand) Sound.play('deal'); }
  const d = st.daga;
  if (d) {
    if (ph('dg', d.phase) && d.phase === 'result' && near('daga')) setTimeout(() => Sound.play('crow'), 300);
    if (d.phase === 'bet' && prevPh.dgStart !== d.round && near('daga')) { prevPh.dgStart = d.round; }
    const hk = d.hit ? d.hiep + ':' + d.hit.by + ':' + d.hit.dmg : '';
    if (hk && ph('dghit', hk) && near('daga')) Sound.play(d.hit.miss ? 'miss' : 'hit');
  }
  if (z !== lastZoneA) { lastZoneA = z; Analytics.zoneChange(z); }
}
let lastZoneA = null;


/* =================== NGÀY ĐÊM (theo giờ thật) =================== */
// Thử giờ khác: thêm ?time=21:30 vào link. Thử giao thừa: ?time=giaothua (bắt đầu từ 23:59:45 đêm 30 Tết).
const TET = new Date(S.TET_AT); // 0h mùng 1 Tết Đinh Mùi (giờ Việt Nam)
const CLOCK_OFFSET = (() => {
  const m = location.search.match(/[?&]time=([^&]+)/); if (!m) return 0;
  const v = decodeURIComponent(m[1]);
  if (v === 'giaothua') return TET - 15000 - Date.now();
  const hm = v.match(/^(\d{1,2}):(\d{2})$/); if (!hm) return 0;
  const d = new Date(); d.setHours(+hm[1], +hm[2], 0, 0); return d - Date.now();
})();
const clockNow = () => new Date(Date.now() + CLOCK_OFFSET);
// màu trời theo giờ: [giờ, màu, độ phủ]
const SKY = [[0, [10, 15, 46], .6], [4.5, [10, 15, 46], .58], [6, [255, 150, 120], .2], [7.5, [255, 255, 255], 0], [16, [255, 255, 255], 0],
  [17.3, [255, 170, 70], .14], [18.4, [200, 80, 77], .3], [19.4, [30, 25, 85], .5], [21, [10, 15, 46], .6], [24, [10, 15, 46], .6]];
function skyAt(h) {
  let i = 0; while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++;
  const [h0, c0, a0] = SKY[i], [h1, c1, a1] = SKY[i + 1], k = (h - h0) / (h1 - h0 || 1);
  const c = c0.map((v, j) => Math.round(v + (c1[j] - v) * k));
  const a = a0 + (a1 - a0) * k;
  return { c, a, dark: clamp((a - 0.18) / 0.38, 0, 1) };
}
function dayName(d) {
  const h = d.getHours();
  if (Math.abs(d - TET) < 3600000) return '🎆 Giao thừa!';
  if (h >= 5 && h < 11) return '🌅 Buổi sáng';
  if (h >= 11 && h < 13) return '☀️ Buổi trưa';
  if (h >= 13 && h < 17) return '🌤️ Buổi chiều';
  if (h >= 17 && h < 19) return '🌇 Hoàng hôn';
  if (h >= 19 && h < 23) return '🏮 Buổi tối';
  return '🌙 Đêm khuya';
}
let topMinute = '';
function renderTopbar() {
  const d = clockNow(), hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (hm === topMinute) return; topMinute = hm;
  $('#topbar').innerHTML = `<div class="timer">${hm}</div><div style="font-size:12px">${dayName(d)}</div>`;
}
setInterval(() => { if (joined) renderTopbar(); }, 1000);

// nguồn sáng ban đêm: [x, y, bán kính, độ mạnh]
const LIGHTS = [];
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (grid[y][x] === 'l') LIGHTS.push([x * T + 8, y * T + 6, 46, 1]);
LIGHTS.push([10 * T, 8.5 * T, 62, 1], [31 * T, 21 * T, 54, 1], [38 * T, 21 * T, 54, 1], [22 * T, 19 * T, 48, 1],
  [4 * T + 27, 18 * T + 29, 30, .8], [4 * T + 117, 18 * T + 29, 30, .8], [4 * T + 72, 18 * T + 40, 26, .7]);
for (let x = 23; x <= 41; x += 6) LIGHTS.push([x * T, 3 * T + 8, 44, .9], [x * T, 11 * T, 44, .9]);
LIGHTS.push([S.RING.x, S.RING.y, 64, 1], [21.5 * T, 32.5 * T, 52, 1], [35.5 * T, 31 * T, 80, 1], [35.5 * T, 29.8 * T, 50, .9], [29.5 * T, 30 * T, 40, .8]);
const LANTERN_GLOW = LIGHTS.filter((l) => l[2] === 46);
const lightCv = document.createElement('canvas'), lc = lightCv.getContext('2d');
const flies = Array.from({ length: 36 }, () => ({ x: Math.random() * MW * T, y: Math.random() * MH * T, p: Math.random() * 6.28, s: 0.5 + Math.random() }));
function drawSky(time, dt, ox, oy, ents) {
  if (settings.low) return; // chế độ máy yếu: tắt ánh sáng đêm
  const sky = skyAt(clockNow().getHours() + clockNow().getMinutes() / 60);
  if (sky.a < 0.01) return;
  if (lightCv.width !== cv.width || lightCv.height !== cv.height) { lightCv.width = cv.width; lightCv.height = cv.height; }
  const sx = (wx) => wx * SCALE - ox, sy = (wy) => wy * SCALE - oy;
  lc.globalCompositeOperation = 'source-over';
  lc.clearRect(0, 0, lightCv.width, lightCv.height);
  lc.fillStyle = `rgba(${sky.c[0]},${sky.c[1]},${sky.c[2]},${sky.a})`;
  lc.fillRect(0, 0, lightCv.width, lightCv.height);
  if (sky.dark > 0) {
    lc.globalCompositeOperation = 'destination-out';
    const hole = (wx, wy, r, k) => {
      const x = sx(wx), y = sy(wy), R = r * SCALE;
      if (x < -R || y < -R || x > cv.width + R || y > cv.height + R) return;
      const g = lc.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, `rgba(0,0,0,${0.95 * k * sky.dark})`); g.addColorStop(0.5, `rgba(0,0,0,${0.55 * k * sky.dark})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = g; lc.fillRect(x - R, y - R, R * 2, R * 2);
    };
    const flick = 1 + Math.sin(time * 7) * 0.03;
    for (const [x, y, r, k] of LIGHTS) hole(x, y, r * flick, k);
    for (const e of ents) {
      const eqp = e.self ? ME && ME.equip : e.p && e.p.equip, lantern = eqp && eqp.acc === 'den_long';
      if (e.self) hole(me.x, me.y - 8, lantern ? 60 : 34, lantern ? 1 : .75); else if (e.g) hole(e.g.x, e.g.y - 8, lantern ? 56 : 28, lantern ? 1 : .6);
    }
  }
  ctx.drawImage(lightCv, 0, 0);
  if (sky.dark > 0.2) { // ánh đèn lồng ấm + đom đóm
    ctx.globalCompositeOperation = 'lighter';
    for (const [x0, y0] of LANTERN_GLOW) {
      const x = sx(x0), y = sy(y0), R = 22 * SCALE;
      if (x < -R || y < -R || x > cv.width + R || y > cv.height + R) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, `rgba(255,120,40,${0.32 * sky.dark})`); g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
    }
    for (const f of flies) {
      f.p += dt * f.s; f.x += Math.cos(f.p * 1.3) * 6 * dt; f.y += Math.sin(f.p) * 5 * dt;
      const a = (0.5 + 0.5 * Math.sin(time * 3 + f.p * 4)) * sky.dark;
      const x = sx(f.x), y = sy(f.y);
      if (x < 0 || y < 0 || x > cv.width || y > cv.height) continue;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 3 * SCALE);
      g.addColorStop(0, `rgba(220,255,140,${a})`); g.addColorStop(1, 'rgba(220,255,140,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 3 * SCALE, y - 3 * SCALE, 6 * SCALE, 6 * SCALE);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

/* ---- giao thừa: đếm ngược 60 giây cuối + pháo hoa 1 giờ ---- */
const sparks = [], rockets = [];
let nextRocket = 0;
const FW_COLORS = ['#ffd23f', '#ff4d4d', '#ff9ebb', '#7ee8fa', '#b8ff6a', '#ffffff', '#ff8a3d'];
function drawCelebration(time, dt) {
  if (!joined) return;
  const diff = TET - clockNow();
  if (diff > 0 && diff <= 60000) {
    const n = Math.ceil(diff / 1000);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.min(cv.width, cv.height) * (n <= 10 ? 0.3 : 0.12)}px "Segoe UI", sans-serif`;
    ctx.lineWidth = 8; ctx.strokeStyle = '#3a0508'; ctx.fillStyle = n <= 10 ? '#ffd23f' : 'rgba(255,215,94,.85)';
    const y = cv.height * (n <= 10 ? 0.45 : 0.25);
    ctx.strokeText(n <= 10 ? n : `Giao thừa sau ${n}s`, cv.width / 2, y); ctx.fillText(n <= 10 ? n : `Giao thừa sau ${n}s`, cv.width / 2, y);
    return;
  }
  if (diff > 0 || diff < -3600000) return;
  // pháo hoa
  if (time > nextRocket) {
    nextRocket = time + 0.25 + Math.random() * 0.5;
    rockets.push({ x: cv.width * (0.1 + Math.random() * 0.8), y: cv.height, ty: cv.height * (0.1 + Math.random() * 0.35), v: cv.height * (0.9 + Math.random() * 0.4), c: FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)] });
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.y -= r.v * dt;
    ctx.fillStyle = r.c; ctx.fillRect(r.x - SCALE / 2, r.y, SCALE, SCALE * 3);
    if (r.y <= r.ty) {
      const n = 50 + Math.floor(Math.random() * 30), sp = cv.height * (0.25 + Math.random() * 0.2);
      Sound.play('pop', 120);
      for (let k = 0; k < n; k++) { const a = (k / n) * 6.283, v = sp * (0.4 + Math.random() * 0.6); sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.4 + Math.random() * 0.6, c: Math.random() < 0.2 ? '#ffffff' : r.c }); }
      rockets.splice(i, 1);
    }
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i]; p.life -= dt; if (p.life <= 0) { sparks.splice(i, 1); continue; }
    p.vy += cv.height * 0.35 * dt; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
    ctx.globalAlpha = Math.min(1, p.life); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, SCALE + 1, SCALE + 1);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const fs = Math.max(18, Math.min(cv.width / 22, 44));
  ctx.font = `900 ${fs}px "Segoe UI", sans-serif`; ctx.lineWidth = 6; ctx.strokeStyle = '#3a0508';
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.save(); ctx.translate(cv.width / 2, cv.height * 0.2); ctx.scale(pulse, pulse);
  ctx.strokeText('🎆 CHÚC MỪNG NĂM MỚI 🎆', 0, 0); ctx.fillStyle = '#ffd23f'; ctx.fillText('🎆 CHÚC MỪNG NĂM MỚI 🎆', 0, 0);
  ctx.font = `800 ${fs * 0.55}px "Segoe UI", sans-serif`; ctx.lineWidth = 4;
  ctx.strokeText('Xuân Đinh Mùi 2027 · An khang thịnh vượng', 0, fs * 0.9); ctx.fillStyle = '#fff3d6'; ctx.fillText('Xuân Đinh Mùi 2027 · An khang thịnh vượng', 0, fs * 0.9);
  ctx.restore();
}
