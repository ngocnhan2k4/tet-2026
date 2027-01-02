/* LÀNG QUANH CHỢ 3D: đất, nhà, vườn, trong nhà, sạp hàng, sông, rừng tre. world3d.js nạp file này và đưa sẵn bộ đồ nghề (env).
   Mỗi lô đất là một cụm riêng, chỉ dựng khi người chơi tới gần và ẩn đi khi ở xa, nên làng đông nhà máy vẫn chạy nổi. */
const V = S.V, T = S.TILE;
let E, scene, river, lots = [], stalls = {}, stallMesh = {}, room = null, henGeo = null, checkAt = 0, vilNow = () => Date.now();

import { buildDanh } from './danhlam3d.js';
import { buildNam, tickNam } from './nam3d.js';
import { buildTay, tickTay } from './tay3d.js';
import { buildDiSan, tickDiSan } from './disan3d.js';
import { buildDao, tickDao } from './dao3d.js';
const SOIL = '#7a4f2e', WET = '#54341e', WOOD = '#9a6334', DARK = '#6b4226';
function post(g, x, z, h = 2.3, c = '#c1121f') { g.cyl(x, 0, z, .09, .11, h, c, { seg: 8 }); g.sph(x, h + .05, z, .11, '#ffd23f', { seg: 8 }); }

/* ---- đồ bày: vẽ quanh gốc (0,0), mặt quay về +Z ---- */
let VAI = null; const vai = (k, c) => (VAI ? VAI[k] : c); // bộ vải của căn nhà đang vẽ: 0 màu chính, 1 màu đậm, 2 màu viền; không có thì giữ màu gốc
const FURN = {
  ghe(g) { g.box(0, .3, 0, .46, .07, .46, WOOD); g.box(0, .37, -.2, .46, .45, .06, WOOD); for (const a of [-.18, .18]) for (const b of [-.18, .18]) g.box(a, 0, b, .06, .3, .06, DARK); },
  ban(g) { g.box(0, .36, 0, 1, .07, .6, WOOD); for (const a of [-.42, .42]) for (const b of [-.24, .24]) g.box(a, 0, b, .07, .36, .07, DARK); g.sph(0, .52, 0, .1, '#f4f0e6'); g.bar(.08, .5, 0, .17, .56, 0, .02, '#f4f0e6'); for (const a of [-.25, .27]) g.cyl(a, .43, .12, .05, .035, .07, '#3a6fb5'); },
  giuong(g) { g.box(0, 0, 0, 1.3, .32, 1.9, WOOD); g.box(0, .32, .02, 1.2, .14, 1.8, '#f3e3e0'); g.box(0, .33, .4, 1.24, .17, 1.1, vai(0, '#c1272d')); if (VAI) { g.box(0, .34, -.1, 1.25, .175, .16, VAI[2]); g.box(0, .34, .86, 1.25, .175, .06, VAI[1]); } g.box(0, .44, -.7, .8, .12, .32, '#fff'); g.box(0, 0, -.96, 1.3, .85, .08, DARK); },
  tu(g) { g.box(0, 0, 0, 1.3, .85, .5, '#7a3f1e'); g.box(0, .85, 0, 1.45, .07, .6, '#5a2c14'); for (const a of [-.32, .32]) { g.box(a, .12, .26, .54, .6, .02, '#94532a'); g.sph(a * .4, .42, .28, .03, '#ffd23f', { seg: 6 }); } g.cyl(0, .92, 0, .12, .09, .16, '#ffd23f'); for (const a of [-.03, .03]) g.cyl(a, 1.05, 0, .008, .008, .25, '#c0392b', { seg: 4 }); for (const s of [-.5, .5]) { g.cyl(s, .92, 0, .03, .05, .22, '#ffd23f', { seg: 8 }); g.sph(s, 1.2, 0, .05, '#ff9a4a', { sy: 1.6, seg: 6 }); } },
  sap(g) { g.box(0, .26, 0, 1.9, .12, 1.2, '#5a2c14'); g.box(0, .38, 0, 1.8, .02, 1.1, '#8a4a24'); for (const a of [-.8, .8]) for (const b of [-.45, .45]) g.cyl(a, 0, b, .11, .07, .26, '#5a2c14', { seg: 8 }); g.box(0, .4, 0, .6, .16, .4, '#7a3f1e'); },
  ke(g) { g.box(0, 0, -.12, 1, 1.5, .06, DARK); for (let k = 0; k < 4; k++) g.box(0, .02 + k * .48, 0, 1, .05, .3, WOOD); for (const a of [-.49, .49]) g.box(a, 0, 0, .05, 1.52, .3, WOOD); for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) g.box(-.4 + i * .1, .07 + k * .48, 0, .07, .24 + (i * 7 + k * 3) % 4 * .03, .2, ['#c1272d', '#2a9d8f', '#e9a020', '#3a63c4', '#7a3f8f'][(i + k * 2) % 5]); },
  tham(g) { g.box(0, .005, 0, 1.9, .015, 1.2, vai(1, '#a4161a')); g.box(0, .012, 0, 1.6, .012, .9, vai(2, '#e0b040')); g.box(0, .016, 0, 1.5, .012, .8, vai(0, '#c1272d')); g.box(0, .02, 0, .5, .012, .3, vai(2, '#e0b040'), { ry: .78 }); },
  tranh(g) { for (const a of [-.35, .35]) g.bar(a, 0, -.1, a * .6, 1.35, 0, .03, DARK); g.bar(0, 0, -.45, 0, 1.2, -.02, .03, DARK); g.box(0, .5, .05, .95, .7, .05, WOOD); g.box(0, .56, .08, .82, .58, .02, '#f6e7b8'); g.sph(-.1, .8, .09, .18, '#e07a5f', { sz: .1 }); g.sph(.12, .9, .09, .1, '#e07a5f', { sz: .1 }); g.box(0, .62, .092, .6, .04, .01, '#3f7d4a'); },
  binh(g) { g.cyl(0, 0, 0, .1, .14, .08, '#3a6fb5'); g.sph(0, .3, 0, .22, '#eef3f8', { sy: 1.15 }); g.tor(0, .3, 0, .22, .015, '#3a6fb5', { rx: Math.PI / 2 }); g.cyl(0, .5, 0, .11, .08, .14, '#eef3f8'); for (let k = 0; k < 5; k++) { g.bar(0, .6, 0, Math.cos(k * 1.3) * .2, 1.05 + (k % 2) * .12, Math.sin(k * 1.3) * .2, .012, '#6b4630'); g.ico(Math.cos(k * 1.3) * .2, 1.08 + (k % 2) * .12, Math.sin(k * 1.3) * .2, .09, '#ff8fb1', { d: 0 }); } },
  den(g) { g.cyl(0, 0, 0, .18, .2, .06, DARK); g.cyl(0, .05, 0, .025, .025, .9, DARK, { seg: 6 }); g.sph(0, 1.1, 0, .22, '#ff6a3a', { sy: 1.1 }); g.cyl(0, 1.3, 0, .1, .1, .05, '#ffd23f'); g.cyl(0, .84, 0, .1, .1, .05, '#ffd23f'); },
  tivi(g) { g.box(0, 0, 0, 1.3, .4, .4, DARK); g.box(0, .45, 0, 1.2, .72, .07, '#1a1a1f'); g.box(0, .5, .04, 1.1, .62, .02, '#3f8fd0'); g.sph(.2, .75, .05, .14, '#ffd23f', { sz: .1 }); g.box(0, .5, .052, 1.1, .16, .01, '#3f9b45'); },
  ca_canh(g) { g.box(0, 0, 0, 1.1, .5, .45, '#7a3f1e'); g.box(0, .5, 0, 1.05, .55, .42, '#7fd0ec'); g.box(0, 1.05, 0, 1.1, .06, .46, '#222'); for (const [a, y, c] of [[-.3, .7, '#ff7a1f'], [.1, .85, '#e63946'], [.32, .66, '#ffd23f']]) g.sph(a, y, .215, .07, c, { sz: .3, sx: 1.5, seg: 8 }); g.box(0, .52, .2, 1, .05, .04, '#e2cb80'); },
  bonsai(g) { g.box(0, 0, 0, .7, .22, .45, '#8a3f2a'); g.bar(0, .2, 0, .12, .5, 0, .05, '#6b4630'); g.bar(.12, .5, 0, -.12, .8, 0, .04, '#6b4630'); for (const [a, y, r] of [[.25, .58, .2], [-.2, .72, .2], [-.05, .95, .24]]) g.ico(a, y, 0, r, '#3f8339', { sy: .55 }); },
  xich_du(g) { for (const a of [-.8, .8]) { g.bar(a, 0, -.45, a, 1.7, 0, .045, WOOD); g.bar(a, 0, .45, a, 1.7, 0, .045, WOOD); } g.bar(-.9, 1.7, 0, .9, 1.7, 0, .05, WOOD); for (const a of [-.4, .4]) g.bar(a, 1.7, 0, a, .5, 0, .012, '#c9b48a'); g.box(0, .45, 0, 1, .06, .36, vai(0, '#c1272d')); g.box(0, .5, -.17, 1, .35, .04, vai(1, '#c1272d')); },
  cong_hoa(g) { for (const a of [-.85, .85]) for (const b of [-.15, .15]) g.cyl(a, 0, b, .04, .04, 1.9, WOOD, { seg: 6 }); for (let k = 0; k < 26; k++) { const a = k / 25 * Math.PI, x = Math.cos(a) * .85, y = 1.8 + Math.sin(a) * .6; g.ico(x, y, (k % 3 - 1) * .12, .17, k % 3 ? '#4c9443' : ['#ff5c8a', '#ffd23f', '#fff'][k % 9 / 3], { d: 0 }); } for (let k = 0; k < 10; k++) g.ico((k % 2 ? 1 : -1) * .85, .3 + k * .16, .1, .13, k % 3 ? '#5ba54c' : '#ff5c8a', { d: 0 }); },
  ho_ca(g) { g.cyl(0, 0, 0, .85, .9, .2, '#a8a29a', { seg: 20 }); g.cyl(0, .16, 0, .74, .74, .06, '#3f9fc8', { seg: 20 }); g.cyl(0, .2, 0, .1, .14, .5, '#bdb7ae'); g.cyl(0, .68, 0, .32, .12, .1, '#bdb7ae'); for (let k = 0; k < 4; k++) g.sph(Math.cos(k * 1.7) * .5, .235, Math.sin(k * 1.7) * .5, .08, k % 2 ? '#ff7a1f' : '#fff', { sy: .3, sx: 1.7, seg: 8 }); },
  tuong(g) { g.box(0, 0, 0, .7, .3, .8, '#8f8a84'); g.sph(0, .62, -.08, .28, '#bdb7ae', { sy: 1.2 }); g.sph(0, 1.02, .1, .26, '#c9c3ba'); for (let k = 0; k < 9; k++) g.sph(Math.cos(k * .7) * .24, 1.05 + Math.sin(k * .7) * .24, -.02, .09, '#a8a29a', { seg: 7 }); g.box(0, .92, .32, .2, .1, .12, '#a8a29a'); for (const s of [-1, 1]) { g.sph(s * .1, 1.1, .32, .03, '#222', { seg: 6 }); g.cyl(s * .16, .3, .2, .07, .09, .4, '#bdb7ae'); } },
  cho(g) { const c = '#d99a3a'; g.sph(0, .34, 0, .19, c, { sz: 1.6 }); g.sph(0, .56, .3, .16, c); g.sph(0, .5, .44, .08, '#f3d9a8'); g.sph(0, .53, .51, .03, '#1a1a1a', { seg: 6 }); for (const s of [-1, 1]) { g.cone(s * .1, .66, .27, .06, .14, '#b5772a', { seg: 5 }); g.sph(s * .07, .6, .43, .02, '#111', { seg: 6 }); for (const b of [-.18, .18]) g.cyl(s * .1, 0, b, .045, .045, .25, c, { seg: 7 }); } g.bar(0, .4, -.28, 0, .66, -.42, .035, c); },
  // đồ treo tường: gốc ở mặt vách, cao tính từ sàn
  lien_doi(g) { for (const s of [-.27, .27]) { g.box(s, .72, 0, .25, 1.36, .03, '#c1121f'); g.box(s, 2.06, .005, .31, .05, .05, '#ffd23f'); g.box(s, .69, .005, .31, .05, .05, '#ffd23f'); for (let n = 0; n < 4; n++) { const y = .84 + n * .3; g.box(s, y + .07, .02, .15, .025, .01, '#ffd23f'); g.box(s, y, .02, .025, .16, .01, '#ffd23f'); g.box(s + (n % 2 ? .05 : -.05), y + .01, .02, .07, .022, .01, '#ffd23f'); } } },
  tranh_ca(g) { g.box(0, .98, 0, 1, .92, .05, '#7a3f1e'); g.box(0, 1.04, .03, .88, .8, .01, '#f6e7b8'); for (const [x, y, s, c] of [[-.16, 1.56, 1, '#e0442c'], [.15, 1.3, -1, '#f08a2c']]) { g.sph(x, y, .04, .17, c, { sy: .5, sz: .15, seg: 10 }); g.cone(x - s * .25, y - .07, .04, .07, .14, c, { seg: 4 }); g.sph(x + s * .1, y + .025, .06, .02, '#2a1a10', { seg: 6 }); } for (const x of [-.3, 0, .3]) g.box(x, 1.1, .038, .2, .03, .01, '#4f86b8'); g.sph(.28, 1.66, .04, .07, '#4c9443', { sy: .6, sz: .15, seg: 8 }); g.sph(-.3, 1.24, .04, .07, '#ff9ac0', { sz: .15, seg: 8 }); },
  day_phao(g) { for (const s of [-.16, .16]) { g.bar(s, 2.12, .05, s, .9, .05, .01, '#8a5a1a'); for (let n = 0; n < 9; n++) for (const q of [-1, 1]) g.bar(s, 2.02 - n * .12, .05, s + q * .09, 1.93 - n * .12, .06, .032, n % 3 === 2 ? '#ffb52e' : '#d8182a'); g.sph(s, .88, .05, .05, '#ffd23f', { seg: 6 }); } g.box(0, 2.08, .03, .5, .07, .05, '#ffd23f'); },
  lich(g) { g.box(0, .98, 0, .56, .86, .03, '#c1121f'); g.box(0, 1.02, .02, .46, .36, .02, '#fffaf0'); g.box(0, 1.32, .032, .46, .07, .01, '#ffd23f'); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) g.box(-.16 + a * .107, 1.06 + b * .08, .034, .05, .04, .008, a === 3 ? '#d8182a' : '#5a4a40'); g.sph(0, 1.6, .03, .13, '#ffd23f', { sz: .15, seg: 14 }); g.sph(0, 1.6, .05, .08, '#e0442c', { sz: .15, seg: 10 }); g.sph(0, 1.88, .02, .025, '#444', { seg: 6 }); },
  rem(g) { g.bar(-.78, 2.1, .06, .78, 2.1, .06, .025, '#8a5a1a'); for (const s of [-.8, .8]) g.sph(s, 2.1, .06, .05, '#ffd23f', { seg: 8 }); for (const s of [-1, 1]) for (let n = 0; n < 4; n++) g.cyl(s * (.7 - n * .095), .72 + n * .035, .05, .055, .05, 1.36 - n * .035, n % 2 ? vai(0, '#d9536a') : vai(1, '#c93c56'), { seg: 8 }); for (const s of [-1, 1]) g.box(s * .55, 1.2, .07, .42, .06, .1, vai(2, '#ffd23f')); for (let n = 0; n < 7; n++) g.sph(-.66 + n * .22, 2.0, .07, .12, vai(0, '#e26a80'), { sy: .7, sz: .4, seg: 8 }); },
  dong_ho_tuong(g) { g.cyl(0, 1.5, 0, .3, .3, .05, '#7a3f1e', { rx: Math.PI / 2, seg: 20 }); g.sph(0, 1.5, .035, .25, '#fffaf0', { sz: .12, seg: 20 }); for (let n = 0; n < 12; n++) g.box(Math.sin(n * .5236) * .2, 1.49 + Math.cos(n * .5236) * .2, .065, .02, .02, .01, n % 3 ? '#8a7a6a' : '#c1121f'); g.bar(0, 1.5, .075, -.1, 1.58, .075, .014, '#2a1a10'); g.bar(0, 1.5, .08, .13, 1.6, .08, .009, '#2a1a10'); g.sph(0, 1.5, .08, .02, '#ffd23f', { seg: 6 }); },
  tranh_phong(g) { g.box(0, 1.1, 0, 1.24, .76, .05, '#8a5a1a'); g.box(0, 1.15, .03, 1.12, .66, .01, '#bfe0ea'); g.sph(.3, 1.66, .035, .07, '#ff8a4a', { sz: .1, seg: 10 }); for (const [x, r, h, c] of [[-.3, .22, .42, '#5d8f78'], [.02, .26, .34, '#7aa88f'], [.34, .2, .28, '#4c7f68']]) g.cone(x, 1.28, .036, r, h, c, { sz: .06, seg: 8 }); g.box(0, 1.15, .037, 1.12, .15, .01, '#4f9ab8'); g.box(-.12, 1.22, .046, .22, .035, .01, '#5a2c14'); g.box(-.08, 1.25, .046, .1, .13, .008, '#fffaf0'); },
  guong(g) { g.sph(0, 1.45, 0, .36, '#d9a02a', { sy: 1.35, sz: .1, seg: 22 }); g.sph(0, 1.45, .02, .3, '#d4ecf5', { sy: 1.38, sz: .1, seg: 22 }); g.bar(-.13, 1.5, .055, .05, 1.72, .05, .012, '#fff'); g.bar(-.02, 1.38, .055, .12, 1.56, .052, .01, '#fff'); g.sph(0, 1.95, .02, .06, '#c1121f', { seg: 8 }); },
  bep_lo(g) { // bếp ga hai lò, nồi canh và chảo
    g.box(0, 0, -.02, 1.3, .72, .6, '#e9e4da'); g.box(0, 0, -.02, 1.26, .07, .56, '#3a3430'); g.box(0, .72, 0, 1.38, .06, .66, '#5b5148'); for (const a of [-.33, .33]) { g.box(a, .12, .29, .58, .5, .02, '#d9d0c0'); g.box(a, .54, .31, .3, .03, .03, '#b08a4a'); }
    g.box(0, .78, -.3, 1.38, .5, .05, '#f6f1e6'); for (let a = 0; a < 6; a++) for (let b = 0; b < 2; b++) if ((a + b) % 2) g.box(-.575 + a * .23, .8 + b * .23, -.27, .2, .2, .01, '#9cc7c0');
    for (const a of [-.32, .32]) { g.cyl(a, .78, .02, .2, .2, .025, '#1f1c1c', { seg: 16 }); for (let n = 0; n < 7; n++) g.cone(a + Math.cos(n * .9) * .13, .8, .02 + Math.sin(n * .9) * .13, .025, .06, '#5bb7ff', { seg: 4 }); }
    g.cyl(-.32, .84, .02, .18, .17, .22, '#c9ced3', { seg: 18 }); g.cyl(-.32, 1.06, .02, .19, .19, .025, '#e3e7ea', { seg: 18 }); g.sph(-.32, 1.11, .02, .035, '#2a1a10', { seg: 8 }); for (const s of [-1, 1]) g.box(-.32 + s * .2, .98, .02, .06, .03, .08, '#2a1a10');
    g.cyl(.32, .84, .02, .2, .14, .07, '#2b2b30', { seg: 18 }); g.bar(.48, .9, .1, .74, .95, .24, .022, '#7a3f1e'); g.sph(.28, .915, .0, .075, '#fffdf5', { sy: .25, seg: 10 }); g.sph(.28, .93, .0, .032, '#ffb82e', { sy: .5, seg: 8 });
  },
  tu_lanh(g) { const c = '#cfe3e6'; g.box(0, .05, 0, .78, 1.72, .62, c); g.box(0, 0, 0, .7, .06, .54, '#3a3f44'); g.box(0, 1.2, .32, .74, .55, .03, '#e2f0f2'); g.box(0, .08, .32, .74, 1.08, .03, '#e2f0f2'); g.box(-.29, 1.28, .36, .035, .3, .04, '#8d9aa0'); g.box(-.29, .68, .36, .035, .4, .04, '#8d9aa0'); g.box(.12, .86, .342, .2, .24, .008, '#fff6dc'); g.box(.12, 1.05, .35, .06, .04, .012, '#e63946'); g.sph(.2, 1.5, .345, .04, '#ffd23f', { seg: 8 }); g.sph(.05, 1.42, .345, .035, '#5fbf4a', { seg: 8 }); g.cyl(.15, 1.77, 0, .12, .09, .16, '#c8553d', { seg: 12 }); for (let n = 0; n < 5; n++) g.sph(.15 + Math.cos(n * 1.26) * .08, 2, Math.sin(n * 1.26) * .08, .08, '#4c9f4a', { seg: 7 }); },
  chan_bat(g) { // chạn gỗ kiểu xưa: dưới hai cánh cửa, trên để bát đĩa
    const c = '#8a5230', d = '#6b3a1e'; for (const a of [-.55, .55]) g.box(a, 0, 0, .07, 1.7, .46, d); g.box(0, .1, 0, 1.1, .62, .44, c); for (const a of [-.27, .27]) { g.box(a, .16, .23, .5, .5, .02, '#a86a3e'); g.sph(a * .16, .42, .26, .03, '#ffd23f', { seg: 7 }); } g.box(0, .72, -.2, 1.1, .95, .03, d); for (const y of [.72, 1.14, 1.64]) g.box(0, y, 0, 1.12, .05, .44, c);
    for (let n = 0; n < 5; n++) { const x = -.42 + n * .21; g.cyl(x, .9, -.08, .1, .1, .018, n % 2 ? '#3f7fb0' : '#fdfdf5', { rx: Math.PI / 2 - .2, seg: 14 }); g.cyl(x, .9, -.066, .055, .055, .018, n % 2 ? '#fdfdf5' : '#3f7fb0', { rx: Math.PI / 2 - .2, seg: 12 }); } for (let n = 0; n < 3; n++) for (let b = 0; b < 2; b++) { g.cyl(-.34 + n * .3, 1.19 + b * .07, .02, .1, .055, .08, b ? '#fdfdf5' : '#dfeaf2', { seg: 12 }); } g.sph(.38, 1.78, 0, .1, '#a8553a', { seg: 10 }); g.cyl(.38, 1.86, 0, .05, .06, .05, '#7a3f1e', { seg: 8 });
  },
  lo_suoi(g) { // lò gạch, củi cháy, trên bệ có nến và khung ảnh
    const c = '#b5533c', d = '#933f2c'; for (const s of [-1, 1]) for (let y = 0; y < 6; y++) for (let a = 0; a < 2; a++) g.box(s * (.5 + a * .17), y * .16, 0, .165, .15, .5, (y + a) % 2 ? c : d); g.box(0, .74, 0, .84, .22, .5, d); g.box(0, 0, -.2, .84, .76, .08, '#2a1a14'); g.box(0, -.0, .04, .84, .04, .48, '#4a3a34'); g.box(0, .96, .02, 1.62, .1, .6, '#6b3a1e'); g.box(0, 1.06, -.12, .9, .75, .26, c); g.box(0, 1.8, -.12, 1, .07, .32, d); g.box(0, .0, .34, 1.5, .05, .24, '#8f8a82');
    g.bar(-.26, .1, .06, .26, .12, .0, .055, '#5f4030'); g.bar(-.22, .12, -.06, .24, .2, .08, .05, '#7a5238'); for (const [x, z, h, k] of [[-.18, .02, .34, '#ff7a1a'], [0, 0, .5, '#ff9a2a'], [.17, .03, .36, '#ff7a1a'], [-.06, .07, .3, '#ffd23f'], [.09, .08, .26, '#ffe88a']]) g.cone(x, .12, z, .1, h, k, { seg: 7 });
    for (const s of [-.62, .62]) { g.cyl(s, 1.06, .1, .035, .035, .2, '#fdf3dc', { seg: 8 }); g.cone(s, 1.26, .1, .022, .07, '#ffb82e', { seg: 6 }); } g.box(0, 1.2, .03, .46, .36, .03, '#d9a02a'); g.box(0, 1.24, .05, .38, .28, .01, '#bfe0ea'); g.cone(-.06, 1.25, .056, .12, .18, '#5d8f78', { sz: .05, seg: 6 }); g.sph(.1, 1.44, .056, .035, '#ff8a4a', { sz: .2, seg: 8 });
  },
  ghe_banh(g) { const c = vai(0, '#3f7f6e'), d = vai(1, '#2f6356'); g.box(0, .1, 0, .92, .2, .8, d); g.box(0, .28, .06, .6, .14, .62, c); g.box(0, .28, -.32, .92, .82, .18, d); g.box(0, .44, -.2, .6, .56, .1, c); for (const s of [-1, 1]) { g.box(s * .4, .1, .04, .16, .5, .74, d); g.cyl(s * .4, .6, .41, .09, .09, .74, c, { rx: -Math.PI / 2, seg: 12 }); g.sph(s * .4, 1.02, -.3, .13, d, { seg: 10 }); for (const b of [-.3, .32]) g.box(s * .38, 0, b, .08, .1, .08, DARK); } for (const a of [-.15, .15]) for (const b of [.62, .82]) g.sph(a, b, -.14, .022, d, { seg: 6 }); g.box(.1, .44, -.06, .34, .3, .1, vai(2, '#ffd23f'), { rx: -.25 }); },
  den_cay(g) { g.cyl(0, 0, 0, .2, .24, .05, '#3a2a20', { seg: 16 }); g.cyl(0, .05, 0, .022, .026, 1.45, '#b08a4a', { seg: 8 }); g.cyl(0, 1.36, 0, .17, .3, .36, '#fff0c4', { seg: 18 }); g.cyl(0, 1.35, 0, .3, .3, .025, '#d9a02a', { seg: 18 }); g.cyl(0, 1.71, 0, .18, .18, .02, '#d9a02a', { seg: 18 }); g.bar(.14, 1.36, .14, .14, 1.1, .14, .007, '#ffd23f'); g.sph(.14, 1.09, .14, .022, '#c1121f', { seg: 7 }); },
  ban_hoc(g) { // bàn có máy tính, sách, đèn bàn; ghế đẩu phía trước
    const c = '#a86a3e'; g.box(0, .66, 0, 1.4, .06, .64, c); g.box(-.5, 0, 0, .36, .66, .56, '#8a5230'); for (let n = 0; n < 3; n++) { g.box(-.5, .06 + n * .2, .285, .31, .17, .02, '#b5794a'); g.sph(-.5, .145 + n * .2, .305, .02, '#ffd23f', { seg: 6 }); } for (const z of [-.26, .26]) g.box(.63, 0, z, .07, .66, .07, '#8a5230');
    g.box(.02, .72, .06, .44, .018, .28, '#c9ced3'); g.box(.02, .739, .07, .38, .006, .17, '#3a3f44'); g.box(.02, .74, -.09, .44, .3, .018, '#3a3f44', { rx: -.2 }); g.box(.02, .765, -.075, .39, .25, .012, '#8fd3ff', { rx: -.2 }); g.cyl(.4, .72, .12, .05, .045, .1, '#c1121f', { seg: 10 }); for (const [k, h] of [['#c1272d', 0], ['#2a9d8f', .05], ['#ffb82e', .1]]) g.box(-.48, .72 + h, -.06, .32, .045, .22, k, { ry: h * 3 });
    g.cyl(.56, .72, -.18, .09, .1, .03, '#2f6356', { seg: 12 }); g.bar(.56, .74, -.18, .6, 1, -.24, .014, '#b08a4a'); g.bar(.6, 1, -.24, .46, 1.14, -.1, .014, '#b08a4a'); g.cone(.42, 1.02, -.06, .11, .15, '#2f6356', { seg: 12 }); g.cyl(0, .32, .68, .22, .22, .08, vai(0, '#c8553d'), { seg: 16 }); g.cyl(0, 0, .68, .05, .18, .32, DARK, { seg: 8 });
  },
  sofa(g) { const c = vai(0, '#c8553d'), d = vai(1, '#a8402c'); g.box(0, .1, 0, 1.9, .24, .8, d); for (const a of [-.42, .42]) g.box(a, .32, .06, .8, .12, .62, c); g.box(0, .3, -.32, 1.9, .58, .2, d); for (const a of [-.42, .42]) g.box(a, .44, -.2, .76, .4, .12, c); for (const a of [-.9, .9]) g.box(a, .1, .02, .18, .5, .78, d); for (const a of [-.82, .82]) for (const b of [-.3, .3]) g.box(a, 0, b, .08, .1, .08, DARK); g.box(-.62, .46, -.06, .32, .3, .1, vai(2, '#ffd23f'), { rz: .2 }); },
  ban_an(g) { g.cyl(0, .5, 0, .62, .62, .06, WOOD, { seg: 22 }); g.cyl(0, 0, 0, .1, .26, .5, DARK, { seg: 10 }); for (const [a, b] of [[0, -.85], [0, .85], [-.85, 0], [.85, 0]]) { g.cyl(a, .28, b, .2, .2, .07, vai(0, '#c1272d'), { seg: 14 }); g.cyl(a, 0, b, .05, .14, .28, DARK, { seg: 8 }); } g.cyl(0, .56, 0, .16, .12, .09, '#fdfdf5', { seg: 14 }); g.sph(0, .66, 0, .12, '#e9a020', { sy: .5 }); for (const [a, b, c] of [[.3, .22, '#4c9443'], [-.32, .16, '#e07a5f'], [.02, -.36, '#f3e3c8']]) { g.cyl(a, .56, b, .14, .1, .03, '#fdfdf5', { seg: 12 }); g.sph(a, .6, b, .09, c, { sy: .5, seg: 8 }); } },
  tu_ao(g) { g.box(0, .06, 0, 1.2, 1.75, .55, '#8a5230'); g.box(0, 0, 0, 1.1, .08, .48, DARK); g.box(0, 1.8, 0, 1.32, .08, .64, '#6b3a1e'); for (const a of [-.29, .29]) { g.box(a, .16, .28, .54, 1.56, .03, '#a86a3e'); g.box(a, .9, .3, .38, .66, .02, '#8a5230'); g.box(a, .28, .3, .38, .48, .02, '#8a5230'); g.sph(a * .18, .95, .32, .035, '#ffd23f', { seg: 7 }); } },
  dong_ho(g) { g.box(0, 0, 0, .6, .3, .4, '#5a2c14'); g.box(0, .3, 0, .44, 1, .3, '#7a3f1e'); g.box(0, 1.25, 0, .6, .55, .38, '#5a2c14'); g.cone(0, 1.8, 0, .36, .22, '#7a3f1e', { seg: 4, ry: Math.PI / 4 }); g.cyl(0, 1.52, .17, .21, .21, .05, '#fffdf0', { rx: Math.PI / 2, seg: 18 }); g.box(0, 1.52, .24, .025, .15, .01, '#222'); g.box(.05, 1.51, .24, .11, .025, .01, '#222'); g.box(0, .42, .155, .3, .74, .01, '#2a1508'); g.bar(0, 1.12, .17, .05, .68, .17, .012, '#ffd23f'); g.sph(.055, .64, .17, .075, '#ffd23f', { sz: .3, seg: 10 }); },
  dan(g) { const c = '#1d1a1f'; g.box(0, 0, -.18, 1.5, 1.05, .34, c); g.box(0, .52, .14, 1.5, .12, .4, c); g.box(0, .64, .2, 1.36, .025, .24, '#fffdf5'); for (let k = 0; k < 13; k++) if (k % 7 !== 2 && k % 7 !== 6) g.box(-.58 + k * .097, .66, .14, .05, .03, .13, '#111'); for (const a of [-.7, .7]) g.box(a, 0, .28, .09, .54, .09, c); g.box(0, .8, .01, .5, .2, .02, '#fff6dc'); g.sph(-.55, 1.12, -.18, .09, '#eef3f8'); g.ico(-.55, 1.27, -.18, .12, '#ff8fb1', { d: 0 }); g.box(0, .32, .74, .6, .08, .34, '#a4161a'); for (const a of [-.24, .24]) for (const b of [.62, .86]) g.box(a, 0, b, .05, .32, .05, c); },
  may_hat(g) { g.box(0, 0, 0, .7, .55, .55, DARK); g.box(0, .55, 0, .62, .2, .5, '#8a4a24'); g.cyl(-.05, .75, .04, .2, .2, .025, '#16161a', { seg: 18 }); g.cyl(-.05, .775, .04, .06, .06, .01, '#e63946', { seg: 12 }); g.bar(.22, .76, -.16, .1, 1.1, -.18, .025, '#ffd23f'); g.cone(.02, 1.06, .02, .3, .46, '#e0b040', { rx: -2, seg: 14 }); },
  gau(g) { const c = '#b5783e', l = '#e6c08a'; g.sph(0, .26, 0, .22, c); g.sph(0, .25, .1, .15, l); g.sph(0, .6, .02, .19, c); g.sph(0, .55, .17, .085, l); g.sph(0, .58, .25, .028, '#222', { seg: 6 }); for (const s of [-1, 1]) { g.sph(s * .14, .76, 0, .075, c, { seg: 8 }); g.sph(s * .07, .65, .18, .022, '#111', { seg: 6 }); g.sph(s * .22, .34, .08, .09, c, { sy: 1.4 }); g.sph(s * .13, .09, .2, .1, c, { sz: 1.3 }); } g.box(0, .44, .16, .2, .07, .05, '#c1272d'); },
  meo(g) { const c = '#8d8378', l = '#f0e8dc'; g.sph(0, .17, 0, .16, c, { sz: 1.5 }); g.sph(0, .31, .24, .13, c); g.sph(0, .27, .34, .06, l); g.sph(0, .29, .395, .016, '#e07f92', { seg: 5 }); for (const s of [-1, 1]) { g.cone(s * .075, .39, .22, .045, .1, c, { seg: 4 }); g.sph(s * .05, .34, .345, .02, '#5fbf4a', { seg: 6 }); g.sph(s * .08, .04, .2, .05, l, { seg: 7 }); } for (let k = 0; k < 3; k++) g.box(0, .3, -.14 + k * .1, .2, .03, .03, '#5f574e'); g.bar(0, .16, -.22, .16, .1, -.34, .035, c); g.bar(.16, .1, -.34, .26, .2, -.22, .03, c); },
  mam_qua(g) { g.cyl(0, 0, 0, .3, .38, .5, '#a4161a', { seg: 14 }); g.cyl(0, .5, 0, .46, .3, .07, '#ffd23f', { seg: 20 }); g.sph(0, .8, 0, .2, '#e2c238', { sy: 1.3 }); for (let k = 0; k < 5; k++) g.cyl(Math.cos(k * .5 + .6) * .24, .58, Math.sin(k * .5 + .6) * .24, .04, .05, .3, '#6fae3e', { seg: 6 }); for (const [a, b, r, c] of [[-.26, .1, .12, '#e63946'], [-.22, -.18, .13, '#f08a1f'], [.24, -.2, .12, '#8f4fa8'], [0, -.3, .11, '#f08a1f'], [-.06, .28, .11, '#e63946']]) g.sph(a, .64, b, r, c, { seg: 10 }); g.ico(0, 1.1, 0, .09, '#3f8339', { d: 0 }); },
  chau_cay(g) { g.cyl(0, 0, 0, .24, .17, .34, '#fdf8ee', { seg: 14 }); g.cyl(0, .32, 0, .21, .21, .03, '#4a2f1c', { seg: 12 }); for (let k = 0; k < 9; k++) { const a = k * .7, r = .2 + (k % 3) * .07, y = .8 + (k % 4) * .16; g.bar(0, .34, 0, Math.cos(a) * r * .6, y - .14, Math.sin(a) * r * .6, .014, '#3f7d3a'); g.sph(Math.cos(a) * r, y, Math.sin(a) * r, .13, k % 2 ? '#4c9f4a' : '#35803d', { sy: 1.25, sx: .8, seg: 7 }); } },
  ban_da(g) { const c = '#b4b0a8', d = '#8f8a82'; g.cyl(0, .5, 0, .58, .54, .1, c, { seg: 20 }); g.cyl(0, 0, 0, .18, .26, .5, d, { seg: 10 }); for (const [a, b] of [[0, -.85], [0, .85], [-.85, 0], [.85, 0]]) { g.cyl(a, .26, b, .21, .19, .09, c, { seg: 14 }); g.cyl(a, 0, b, .12, .16, .26, d, { seg: 9 }); } g.sph(0, .68, 0, .09, '#a8553a'); g.bar(.07, .67, 0, .15, .72, 0, .018, '#a8553a'); for (const a of [-.24, .26]) g.cyl(a, .6, .14, .05, .035, .07, '#fdfdf5', { seg: 9 }); },
  cot_den(g, gl = g) { g.cyl(0, 0, 0, .16, .2, .12, '#2c3330', { seg: 10 }); g.cyl(0, .1, 0, .035, .05, 1.5, '#2c3330', { seg: 8 }); g.cyl(0, 1.6, 0, .14, .08, .05, '#2c3330', { seg: 10 }); gl.sph(0, 1.78, 0, .15, '#ffd98a', { seg: 12 }); g.cone(0, 1.9, 0, .2, .14, '#2c3330', { seg: 10 }); },
  cay_dao(g) { canhHoa(g, ['#ff8fb1', '#ff6f9c', '#ffc2d4']); },
  cay_mai(g) { canhHoa(g, ['#ffd23f', '#ffc21a', '#ffe88a']); },
  chum(g) { g.cyl(0, 0, 0, .3, .22, .1, '#7a4428', { seg: 14 }); g.sph(0, .42, 0, .4, '#94532f', { sy: .95 }); g.cyl(0, .74, 0, .29, .27, .1, '#7a4428', { seg: 16 }); g.cyl(0, .8, 0, .24, .24, .045, '#4aa8d0', { seg: 16 }); g.sph(.1, .85, .06, .08, '#4c9443', { sy: .25, seg: 8 }); g.sph(-.06, .88, -.04, .055, '#ff8fb1', { seg: 7 }); g.bar(.1, .84, -.16, .44, .98, -.3, .02, DARK); },
  vong(g) { for (const b of [-1.05, 1.05]) { for (const s of [-.3, .3]) g.bar(s, 0, b, 0, 1.3, b, .045, '#b9a14a'); g.sph(0, 1.3, b, .07, '#9a8436', { seg: 7 }); g.bar(0, 1.25, b, 0, .78, b * .78, .014, '#e6d9b0'); } g.bar(0, .05, -1.05, 0, .05, 1.05, .035, '#9a8436'); for (let k = 0; k < 9; k++) { const z = -.8 + k * .2, y = .44 + z * z * .5; g.box(0, y, z, .62, .035, .21, k % 2 ? '#2a9d8f' : '#f3e3c8', { rx: -z * .8 }); } },
};
function canhHoa(g, c) { // cây đào, cây mai lớn ngoài sân: gốc uốn, tán hoa
  g.cyl(0, 0, 0, .44, .36, .26, '#a8402c', { seg: 16 }); g.cyl(0, .24, 0, .4, .4, .03, '#4a2f1c', { seg: 14 }); g.bar(0, .2, 0, .12, .8, .04, .08, '#5f4030'); g.bar(.12, .8, .04, -.04, 1.3, 0, .06, '#5f4030');
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = .3 + (k % 3) * .14, y = 1.15 + k * .1, x = Math.cos(a) * r, z = Math.sin(a) * r; g.bar(0, y - .25, 0, x, y, z, .025, '#5f4030'); g.ico(x, y, z, .2, c[k % 3], { d: 0 }); for (let n = 0; n < 4; n++) g.ico(x + Math.cos(n * 1.6 + k) * .19, y + (n % 2 ? .1 : -.07), z + Math.sin(n * 1.6 + k) * .19, .085, c[(k + n) % 3], { d: 0 }); }
  for (const s of [-1, 1]) { g.bar(s * .3, 1.3, .22, s * .3, 1.12, .24, .008, '#ffd23f'); g.box(s * .3, .98, .24, .1, .15, .02, '#c1121f'); }
}

/* ---- cây trong vườn theo 4 độ lớn ---- */
function crop(g, c, x, z, st) {
  if (st === 0) { for (const a of [-.2, .2]) for (const b of [-.2, .2]) g.cone(x + a, .1, z + b, .04, .12, '#8fd05a', { seg: 5 }); return; }
  const k = [0, .5, .8, 1][st], ripe = st === 3;
  if (c === 'rau') for (const a of [-.22, .22]) for (const b of [-.22, .22]) { g.ico(x + a, .16, z + b, .17 * k, '#5cb84a', { d: 0, sy: .8 }); if (ripe) g.ico(x + a, .22, z + b, .1, '#c8f0a0', { d: 0 }); }
  else if (c === 'nep') for (let i = 0; i < 12; i++) { const a = x - .33 + (i % 4) * .22, b = z - .28 + Math.floor(i / 4) * .28; g.cone(a, .08, b, .05, .6 * k, ripe ? '#e0b83a' : '#7cc05c', { seg: 4 }); if (ripe) g.sph(a + .05, .62, b, .05, '#f0cc50', { sy: 1.8, seg: 5 }); }
  else if (c === 'gung') for (let i = 0; i < 8; i++) { const a = x - .3 + (i % 4) * .2, b = z + (i > 3 ? .2 : -.2); g.cone(a, .08, b, .07, .5 * k, '#3f9b45', { seg: 3 }); if (ripe) g.sph(a, .11, b + .08, .07, '#d9a45a', { sx: 1.4, seg: 6 }); }
  else if (c === 'trai_dua') { g.cyl(x, .05, z, .045, .07, .55 * k, '#9a7448', { seg: 7 }); for (let i = 0; i < 7; i++) { const a = i * .9, y = .05 + .55 * k; g.bar(x, y, z, x + Math.cos(a) * .22 * k, y + .1 * k, z + Math.sin(a) * .22 * k, .035, '#4c9443'); g.bar(x + Math.cos(a) * .22 * k, y + .1 * k, z + Math.sin(a) * .22 * k, x + Math.cos(a) * .42 * k, y - .06 * k, z + Math.sin(a) * .42 * k, .03, '#5cb84a'); } if (ripe) for (let i = 0; i < 3; i++) g.sph(x + Math.cos(i * 2.1) * .1, .5, z + Math.sin(i * 2.1) * .1, .075, '#7a4a26', { seg: 8 }); }
  else if (c === 'dua') { for (let i = 0; i < 7; i++) g.ico(x + Math.cos(i * .9) * .28, .13, z + Math.sin(i * .9) * .28, .13 * k, '#4c9443', { d: 0, sy: .5 }); if (st > 1) for (const [a, b] of [[-.18, .1], [.2, -.12], [.08, .24]]) { const r = ripe ? .17 : .08; g.sph(x + a, .08 + r, z + b, r, '#2f7d3a', { sx: 1.2 }); g.tor(x + a, .08 + r, z + b, r * .98, r * .1, '#174f22', { ry: 1.57 }); } }
  else { const f = c === 'mai' ? ['#ffd23f', '#ffc21f'] : ['#ff9ebb', '#ff7ba3']; g.cyl(x, .05, z, .2, .15, .22, '#a4502f'); g.cyl(x, .25, z, .03, .05, .5 * k, '#6b4630', { seg: 6 }); for (let i = 0; i < 6; i++) { const a = i * 1.05, r = .28 * k, y = .35 + (.35 + (i % 3) * .16) * k; g.bar(x, .3 + .2 * k, z, x + Math.cos(a) * r, y, z + Math.sin(a) * r, .02, '#6b4630'); g.ico(x + Math.cos(a) * r, y, z + Math.sin(a) * r, (ripe ? .16 : .09), ripe ? f[i % 2] : '#7cc05c', { d: 0 }); } }
}
const stageOf = (pl) => { const f = (vilNow() - pl.at) / (V.readyAt(pl) - pl.at); return f >= 1 ? 3 : f > .66 ? 2 : f > .33 ? 1 : 0; };

/* ---- nhà ngoài trời ---- */
const LED = ['#ff4b4b', '#ffd23f', '#57d66b', '#4fb3ff', '#ff7ad1'];
function facade(g, gl, x, z, lv, k) { // trang trí mặt nhà, treo ngay dưới mái hiên
  const y = [0, 1.32, 1.62, 1.72][lv], zz = z + [0, 1.72, 1.9, 1.95][lv], w = [0, 2.2, 2.45, 2.55][lv];
  if (k === 1) for (const s of [-1, 1]) { const a = x + s * [0, .72, .8, 1][lv], b = z + [0, 1.53, 1.86, 1.87][lv]; g.box(a, .3, b, .26, 1.1, .03, '#c1121f'); g.box(a, .34, b + .012, .2, 1.02, .02, '#d9222e'); for (let n = 0; n < 4; n++) { g.box(a, .43 + n * .24, b + .028, .11, .03, .01, '#ffd23f'); g.box(a, .49 + n * .24, b + .028, .03, .1, .01, '#ffd23f'); } }
  else if (k === 2) { g.bar(x - w, y, zz, x + w, y, zz, .015, '#5a3420'); for (let n = 0; n < 13; n++) g.cone(x - w + .2 + n * (w * 2 - .4) / 12, y - .28, zz, .13, .28, ['#e63946', '#ffd23f', '#2a9d8f', '#ff7a1f'][n % 4], { rz: Math.PI, seg: 4 }); }
  else if (k === 3) for (let n = 0; n <= 22; n++) { const t = n / 22 * 2 - 1, px = x + t * w, dy = Math.abs(t) > .85 ? .5 : .12 + (n % 3) * .06; for (let e = 0; e * .24 <= dy; e++) g.ico(px, y + .08 - e * .24, zz, .17, n % 2 ? '#4f9b4a' : '#3f8a45', { d: 0 }); g.ico(px, y + .02 - dy * .6, zz + .12, .1, n % 3 ? '#e0408a' : '#ff9ccb', { d: 0 }); g.ico(px + .06, y + .16, zz + .1, .08, '#e0408a', { d: 0 }); }
  else if (k === 4) for (let n = 0; n < 6; n++) { const px = x - w + .25 + n * (w * 2 - .5) / 5; g.bar(px, y + .1, zz, px, y - .05, zz, .012, '#5a3420'); gl.sph(px, y - .22, zz, .15, n % 2 ? '#ffb02e' : '#ff3b2a', { seg: 10 }); g.cyl(px, y - .1, zz, .07, .07, .05, '#ffd23f', { seg: 8 }); g.cone(px, y - .46, zz, .035, .13, '#ffd23f', { seg: 5 }); }
  else if (k === 5) { for (let n = 0; n <= 24; n++) { const t = n / 24 * 2 - 1; gl.sph(x + t * w, y - .05 - Math.abs(Math.sin(n * Math.PI / 6)) * .16, zz, .055, LED[n % 5], { seg: 6 }); } for (const s of [-1, 1]) for (let n = 1; n < 7; n++) gl.sph(x + s * w, y - .05 - n * .2, zz, .055, LED[(n + 2) % 5], { seg: 6 }); }
}
function flowerPath(g, x, z) { // hàng rào hoa hai bên lối từ cửa ra cổng (nguoibian góp ý); (x, z) là tâm nhà
  for (const s of [-1, 1]) { const a = x + s * .95;
    g.bar(a, .34, z + 2.8, a, .34, z + 5.6, .025, '#8a5a32');
    for (let n = 0; n <= 7; n++) g.box(a, 0, z + 2.8 + n * .4, .07, .42, .07, '#8a5a32');
    for (let n = 0; n < 14; n++) { const b = z + 2.9 + n * .2; g.ico(a, .22 + (n % 2) * .05, b, .13, n % 3 ? '#4f9b4a' : '#3f8a45', { d: 0 }); g.ico(a + s * (n % 2 ? .05 : -.05), .38 + (n % 3) * .05, b, .08, ['#ff5d8f', '#ffd23f', '#ff7a1f', '#ffffff', '#e63946'][n % 5], { d: 0 }); } }
}
function storey(g, x, z, y, w, wall, post, rail, dc) { // tầng lầu: sàn, thân nhà, ban công có lan can
  g.box(x, y, z + .2, w + .4, .14, 3.7, '#cfc8ba'); g.box(x, y + .14, z - .1, w, 1.5, 2.6, wall);
  const f = z + 1.2, b = z + 1.98; g.box(x, y + .14, f + .01, 1.1, 1.22, .06, post); for (const s of [-1, 1]) { g.box(x + s * .25, y + .16, f + .05, .47, 1.14, .04, dc); g.sph(x + s * .07, y + .7, f + .09, .03, '#ffd23f', { seg: 6 }); g.box(x + s * 1.55, y + .5, f + .01, .94, .8, .05, post); g.box(x + s * 1.55, y + .57, f + .03, .8, .66, .05, '#ffe7a8'); g.box(x + s * 1.55, y + .57, f + .06, .04, .66, .03, post); }
  g.box(x, y + .58, b, w + .3, .07, .09, rail); for (let n = 0; n <= 14; n++) g.box(x - w / 2 - .1 + n * (w + .2) / 14, y + .14, b, .05, .46, .05, rail);
  for (const s of [-1, 1]) { g.box(x + s * (w / 2 + .12), y + .58, z + 1.6, .07, .07, .8, rail); for (const q of [1.35, 1.65]) g.box(x + s * (w / 2 + .12), y + .14, z + q, .05, .46, .05, rail); g.cyl(x + s * (w / 2 + .02), y + .14, b, .06, .07, 1.5, post, { seg: 8 }); g.sph(x + s * 1.2, y + .28, b - .16, .14, '#4f9b4a', { seg: 7 }); g.sph(x + s * 1.2, y + .4, b - .14, .07, '#ff8fb1', { seg: 6 }); }
}
// Biệt phủ 30 củ phải ra dáng: nghê đá, thảm đỏ, biển vàng, cờ hội, đào mai, lưỡng long chầu nguyệt trên nóc
function manor(g, gl, x, z, h) {
  g.box(x, .29, z + 1.62, 1.3, .015, .2, '#b3121c'); g.box(x, .205, z + 1.77, 1.3, .015, .2, '#b3121c'); g.box(x, .105, z + 1.97, 1.3, .015, .2, '#b3121c'); g.box(x, .012, z + 2.35, 1.3, .015, .55, '#b3121c');
  for (const s of [-1, 1]) {
    const a = x + s * 1.2, b = z + 2.25; // nghê đá
    g.box(a, 0, b, .5, .34, .55, '#8f8a80'); g.box(a, .34, b - .05, .3, .3, .36, '#d8d2c4'); g.sph(a, .78, b + .06, .19, '#d8d2c4'); g.sph(a, .72, b + .22, .09, '#c4beb4'); g.sph(a, .45, b + .26, .1, '#ffd23f');
    for (const e of [-.12, .12]) g.cone(a + e, .9, b + .02, .07, .16, '#c4beb4', { seg: 6 });
    const p = x + s * 1.9; // chậu đào bên trái, mai bên phải
    g.cyl(p, 0, b, .2, .15, .34, '#1f5f8b', { seg: 10 }); g.cyl(p, .34, b, .04, .06, .5, '#6b4226', { seg: 6 });
    for (const [u, v, w, r] of [[0, 1.05, 0, .27], [-.2, .88, .05, .16], [.21, .93, -.04, .17]]) g.ico(p + u, v, b + w, r, s < 0 ? '#ff8fb1' : '#ffd23f', { d: 1 });
    const q = x + s * 2.85; // cờ hội
    g.cyl(q, 0, z + 1.55, .045, .055, 3.3, '#7a3f1e', { seg: 7 }); g.sph(q, 3.36, z + 1.55, .09, '#ffd23f'); g.box(q - s * .3, 2.45, z + 1.55, .52, .8, .03, '#c1121f'); g.box(q - s * .3, 2.6, z + 1.55, .3, .5, .045, '#ffd23f'); g.box(q - s * .3, 2.33, z + 1.55, .52, .12, .03, '#2f8f4a');
    gl.sph(x + s * 3.05, 2.12 + h, z + 2.2, .13, '#ff3b2a'); // đèn lồng đầu đao
    for (let n = 0; n < 4; n++) g.sph(x + s * (.28 + n * .17), 5.02 + h + Math.sin(n * 1.9) * .13 - n * .02, z, .19 - n * .02, '#f2c14e', { seg: 8 }); // thân rồng
    g.cone(x + s * .28, 5.16 + h, z, .08, .3, '#ffd23f', { seg: 6 });
  }
  gl.sph(x, 5.24 + h, z, .27, '#ffb52e'); // mặt nguyệt
  g.box(x, 1.66, z + 1.8, 1.7, .4, .06, '#5a2f17'); g.box(x, 1.71, z + 1.84, 1.52, .3, .03, '#ffd23f'); for (const u of [-.45, 0, .45]) g.box(x + u, 1.76, z + 1.862, .24, .2, .015, '#7a0f14');
}
function house(g, gl, x, z, lv, roof, wall, dc, front, up) { // tâm thân nhà (x, z), bề ngang 5, sâu 3
  const door = (w, h, c1, c2) => { g.box(x, 0, z + 1.5, w + .2, h + .12, .06, c1); g.box(x - w / 4, .04, z + 1.54, w / 2 - .03, h, .05, c2); g.box(x + w / 4, .04, z + 1.54, w / 2 - .03, h, .05, c2); for (const s of [-1, 1]) g.sph(x + s * .08, h * .5, z + 1.59, .035, '#ffd23f', { seg: 6 }); };
  const win = (dx, w = .7) => { g.box(x + dx, .6, z + 1.51, w + .14, .74, .05, '#5a2f17'); g.box(x + dx, .67, z + 1.53, w, .6, .05, '#ffe7a8'); for (let i = -1; i < 2; i++) g.box(x + dx + i * w * .28, .67, z + 1.56, .03, .6, .03, '#5a2f17'); };
  facade(g, gl, x, z, lv, front); if (front === 6) flowerPath(g, x, z);
  if (lv === 1) {
    g.box(x, 0, z, 4.6, 1.5, 2.9, wall || '#d9b676'); for (let i = 0; i < 9; i++) g.box(x - 2.2 + i * .55, 0, z + 1.46, .06, 1.5, .04, '#a8803f'); door(.9, 1.2, '#7a4a24', dc || '#a8743a'); win(-1.45); win(1.45);
    for (let k = 0; k < 6; k++) { const w = 1 - k * .17; g.box(x, 1.42 + k * .22, z, 5.5 - k * .32, .24, 4 * w, k % 2 ? '#c9a255' : '#b89045', { jit: .02 }); } g.bar(x - 2.05, 2.76, z, x + 2.05, 2.76, z, .1, '#9a7434'); return;
  }
  const c = V.ROOFS[roof] || V.ROOFS[0];
  if (lv === 2) {
    g.box(x, 0, z, 5, .16, 3.1, '#b0a898'); g.box(x, .1, z, 4.8, 1.8, 2.9, wall || '#fbe8c0'); g.box(x, .1, z + 1.46, 4.8, .3, .04, '#c98a50'); door(1, 1.35, '#6a2f17', dc || '#a5432a'); win(-1.5); win(1.5);
    for (const s of [-2.3, -.8, .8, 2.3]) g.cyl(x + s, .1, z + 1.75, .08, .1, 1.8, '#8a3a20', { seg: 8 }); if (up) storey(g, x, z, 1.9, 4.7, wall || '#fbe8c0', '#6a2f17', '#8a3a20', dc || '#a5432a'); g.roof(x, up ? 3.55 : 1.95, z + .1, 5.9, 4.1, 1.5, c, undefined, .62); return;
  }
  g.box(x, 0, z, 5.2, .28, 3.3, '#cfc8ba'); for (const k of [0, 1]) g.box(x, 0, z + 1.75 + k * .2, 1.8, .2 - k * .1, .2, '#cfc8ba'); g.box(x, .28, z, 4.9, 1.7, 2.9, wall || '#fff3d6'); door(1.2, 1.6, '#7a0f14', dc || '#c1272d'); win(-1.6, .9); win(1.6, .9);
  for (const s of [-2.4, -1, 1, 2.4]) { g.cyl(x + s, .28, z + 1.72, .11, .13, 1.75, '#c1121f'); g.sph(x + s, .36, z + 1.72, .16, '#ffd23f', { sy: .5 }); } const h = up ? 1.65 : 0; if (up) storey(g, x, z, 1.98, 4.9, wall || '#fff3d6', '#7a0f14', '#c1121f', dc || '#c1272d'); g.roof(x, 2 + h, z + .1, 6.3, 4.4, 1.2, c, undefined, .7); g.box(x, 2.7 + h, z, 3, 1, 1.7, wall || '#fff3d6'); g.box(x, 2.95 + h, z + .87, 2.2, .4, .04, '#7a0f14'); g.roof(x, 3.65 + h, z, 4, 2.7, 1.2, c, undefined, .62);
  manor(g, gl, x, z, h);
  for (const s of [-1.7, 1.7]) { gl.sph(x + s, 1.6, z + 1.95, .17, '#ff3b2a'); g.cyl(x + s, 1.76, z + 1.95, .08, .08, .05, '#ffd23f'); g.cone(x + s, 1.3, z + 1.95, .04, .16, '#ffd23f', { seg: 6 }); }
}

function dispose(o) { if (!o) return; scene.remove(o); if (o.material !== E.MAT && o.material !== E.GLOW) o.material.dispose(); o.geometry.dispose(); const k = E.faders.findIndex((f) => f.mesh === o); if (k >= 0) E.faders.splice(k, 1); }
const put = (g, on, mat, shadow) => { if (!g.p.length) return null; const m = g.build(mat, shadow); m.visible = on; scene.add(m); return m; };
// hàng rào quanh lô, chừa lối vào ở giữa mặt trước; chỉ để đẹp, không chắn đường
function fence(g, x, z, kind) {
  const part = (px, pz, side) => { // một đoạn dài 1 ô
    const b = (a, y, w, h, d, c) => (side ? g.box(px, y, pz + a, d, h, w, c) : g.box(px + a, y, pz, w, h, d, c));
    if (kind === 1) { for (const a of [-.35, 0, .35]) b(a, 0, .07, .62, .07, '#b9a14a'); for (const y of [.2, .46]) b(0, y, 1, .05, .09, '#9a8436'); }
    else if (kind === 2) { for (const a of [-.375, -.125, .125, .375]) b(a, 0, .15, .55, .05, '#fdf8ee'); for (const y of [.14, .36]) b(0, y, 1, .06, .08, '#e6ddcb'); }
    else if (kind === 3) { b(0, .05, 1, .32, .3, '#3f8a45'); for (let n = 0; n < 4; n++) { const a = -.38 + n * .25, o = n % 2 ? .1 : -.1; g.sph(side ? px + o : px + a, .4, side ? pz + a : pz + o, .085, ['#ff8fb1', '#ffd23f', '#fff', '#e63946'][(n + Math.round(px + pz)) & 3], { seg: 6 }); } }
    else { b(0, 0, 1, .5, .17, '#b5563c'); b(0, .17, 1, .02, .18, '#d99a82'); b(0, .34, 1, .02, .18, '#d99a82'); b(0, .5, 1.02, .07, .26, '#8e3f2c'); }
  };
  for (let k = 0; k < 9; k++) { part(x + k + .5, z + .16, 0); part(x + .16, z + k + .5, 1); part(x + 8.84, z + k + .5, 1); if (k < 2 || k > 4) part(x + k + .5, z + 8.84, 0); }
}
function gateway(g, gl, x, z, kind) { // cổng nhà, lối đi rộng 3 ô ở giữa
  const S2 = [-1.5, 1.5];
  if (kind === 1) { for (const s of S2) for (const o of [-.08, .08]) g.cyl(x + s + o, 0, z, .06, .07, 2, '#b9a14a', { seg: 7 }); for (const y of [1.65, 1.9]) g.box(x, y, z, 3.7, .09, .1, '#9a8436'); for (let n = -3; n < 4; n++) g.box(x + n * .4, 1.7, z, .05, .24, .05, '#b9a14a'); }
  else if (kind === 2) { for (const s of S2) { g.box(x + s, 0, z, .36, 1.9, .36, '#fbe8c0'); g.box(x + s, 0, z, .44, .25, .44, '#8a3a20'); } g.box(x, 1.75, z, 3.5, .2, .3, '#7a3f1e'); g.roof(x, 1.95, z, 4.2, 1.1, .55, '#b5452c'); }
  else if (kind === 3) { for (const s of S2) g.box(x + s, 0, z, .16, 1.7, .16, '#fdf8ee'); for (let n = 0; n <= 14; n++) { const a = Math.PI * n / 14, px = x - Math.cos(a) * 1.55, py = 1.55 + Math.sin(a) * .6; g.sph(px, py, z, .19, n % 3 ? '#3f8a45' : '#4f9b4a', { seg: 7 }); g.sph(px, py + .06, z + .15, .1, n % 2 ? '#e0408a' : '#ff8fb1', { seg: 6 }); } for (const s of S2) for (let n = 0; n < 4; n++) g.sph(x + s, .35 + n * .35, z + .1, .12, n % 2 ? '#e0408a' : '#3f8a45', { seg: 6 }); }
  else { for (const s of S2) { g.box(x + s, 0, z, .5, .3, .5, '#8f8a80'); g.box(x + s, .3, z, .38, 1.6, .38, '#b8b2a6'); g.box(x + s, 1.9, z, .56, .12, .56, '#8f8a80'); g.sph(x + s, 2.14, z, .17, '#ffd23f'); gl.sph(x + s, 1.35, z + .36, .15, '#ff3b2a'); g.box(x + s, 1.55, z + .27, .05, .05, .24, '#5a3420'); } }
}
// chuồng trại sau nhà (dải đất bên trái) và quán trước nhà
function pen(g, id, x, z) {
  g.box(x, .005, z, .96, .03, .98, id === 'ca' ? '#cfc4a8' : id === 'heo' ? '#9a6b42' : '#e2c56a'); // nền rơm, bùn, đá
  if (id !== 'ca') { for (const [a, b] of [[-.45, -.46], [.45, -.46], [-.45, .46], [.45, .46]]) { g.box(x + a, 0, z + b, .09, .44, .09, '#c1121f'); g.sph(x + a, .48, z + b, .055, '#ffd23f', { seg: 7 }); }
    for (const y of [.16, .32]) { for (const t of [-.46, .46]) g.box(x, y, z + t, .84, .05, .04, '#f3e3c8'); for (const t of [-.45, .45]) g.box(x + t, y, z, .04, .05, .86, '#f3e3c8'); } }
  const hut = (col) => { g.box(x - .2, .03, z - .22, .42, .4, .36, '#f3dca8'); g.box(x - .2, .05, z - .035, .18, .24, .02, '#5a3420'); g.box(x - .2, .43, z - .22, .56, .05, .5, col); g.box(x - .2, .48, z - .22, .36, .05, .34, col); g.box(x - .2, .53, z - .22, .16, .04, .18, '#ffd23f'); };
  if (id === 'vit') { hut('#2f8f4a'); g.cyl(x + .16, .03, z + .2, .25, .25, .03, '#4aa8d0', { seg: 14 }); for (const [a, b, w] of [[.2, .22, '#fdfdf5'], [-.24, .24, '#ffe066'], [.26, -.2, '#fdfdf5']]) { g.sph(x + a, .14, z + b, .105, w, { sz: 1.3 }); g.sph(x + a, .28, z + b + .1, .066, w); g.cone(x + a, .25, z + b + .18, .03, .07, '#f1801a', { rx: Math.PI / 2 }); g.sph(x + a + .035, .3, z + b + .15, .012, '#222', { seg: 5 }); g.sph(x + a - .035, .3, z + b + .15, .012, '#222', { seg: 5 }); } }
  else if (id === 'heo') { hut('#b5452c'); g.box(x + .26, .03, z - .28, .2, .1, .28, '#7a4a24'); g.box(x + .26, .1, z - .28, .15, .04, .22, '#8fbf4a'); for (const [a, b, k] of [[.12, .12, 1], [-.24, .24, .7]]) { g.sph(x + a, .2 * k + .02, z + b, .18 * k, '#f2a9b4', { sz: 1.35 }); g.sph(x + a, .27 * k, z + b + .24 * k, .115 * k, '#f2a9b4'); g.cyl(x + a, .24 * k, z + b + .35 * k, .05 * k, .05 * k, .05 * k, '#e07f92', { rx: Math.PI / 2, seg: 8 }); for (const t of [-1, 1]) { g.cone(x + a + t * .07 * k, .35 * k, z + b + .22 * k, .035 * k, .08 * k, '#e88fa0', { seg: 5 }); g.sph(x + a + t * .045 * k, .3 * k, z + b + .345 * k, .013, '#222', { seg: 5 }); } } }
  else if (id === 'ca') { g.cyl(x, .02, z, .4, .4, .05, '#3f9fc8', { seg: 18 }); for (let k = 0; k < 12; k++) g.ico(x + Math.cos(k * .524) * .43, .06, z + Math.sin(k * .524) * .43, .085, ['#a8a29a', '#c4beb4', '#8f8a84'][k % 3], { d: 0 }); for (const [a, b, w] of [[-.15, -.08, '#e8772a'], [.14, .14, '#fdfdf5'], [.1, -.2, '#e8372a']]) { g.sph(x + a, .085, z + b, .06, w, { sz: 1.9 }); g.cone(x + a, .085, z + b - .14, .05, .08, w, { rx: Math.PI / 2, seg: 4 }); } g.cyl(x - .2, .075, z + .2, .1, .1, .015, '#4c9443', { seg: 9 }); g.sph(x - .2, .12, z + .2, .045, '#ff8fb1', { seg: 7 }); }
  else { for (const [a, b, w] of [[-.18, -.16, '#ffd23f'], [.2, .12, '#8fd0e8']]) { for (const t of [-.13, .13]) g.box(x + a + t, .03, z + b, .05, .12, .3, '#8e5a2a'); g.box(x + a, .15, z + b, .34, .17, .34, w); g.box(x + a, .33, z + b, .34, .15, .34, '#fff6dc'); g.box(x + a, .48, z + b, .42, .06, .42, '#b5452c'); g.box(x + a, .18, z + b + .175, .16, .03, .02, '#3b2418'); } for (const [a, h, b] of [[-.02, .62, .1], [.34, .7, -.1], [-.34, .55, .16]]) { g.sph(x + a, h, z + b, .035, '#ffc21a', { sz: 1.5, seg: 7 }); g.sph(x + a, h + .03, z + b, .03, '#ffffff', { sx: 1.6, seg: 6 }); } for (const [a, b, w] of [[-.32, .34, '#ff6b81'], [-.1, .36, '#c98aff'], [.32, -.32, '#ff8fb1']]) { g.cyl(x + a, .03, z + b, .012, .012, .16, '#4c9443', { seg: 4 }); g.sph(x + a, .22, z + b, .05, w, { seg: 7 }); } }
}
function quan(g, gl, x, z) {
  g.box(x, 0, z, 1.5, .55, .55, '#a8743a'); g.box(x, .55, z, 1.66, .08, .7, '#d9b377');
  for (const s of [-.74, .74]) g.cyl(x + s, 0, z - .3, .04, .04, 1.45, DARK, { seg: 6 });
  for (let k = 0; k < 6; k++) g.box(x - .7 + k * .28, 1.42, z - .02, .28, .07, .95, k % 2 ? '#fff6dc' : '#c1121f');
  for (const a of [-.45, 0, .45]) { g.cyl(x + a, .63, z + .06, .12, .08, .1, '#fdfdf5', { seg: 10 }); g.sph(x + a, .76, z + .06, .07, '#e9a020', { seg: 8 }); }
  gl.sph(x + .74, 1.2, z + .2, .1, '#ff5a3a', { seg: 8 });
}
function buildLot(i) { // phần ít đổi: viền đất, biển, nhà, đồ ngoài sân
  const q = lots[i], l = q.d, L = V.LOTS[i], g = new E.Geo(), h = new E.Geo(), gl = new E.Geo(), edge = l.o ? (L.front ? '#d9a02a' : '#c9c0b0') : '#a89878';
  for (const m of [q.base, q.house, q.glow]) dispose(m);
  if (L.field) { const t = l.rent && l.rent.tenant, c = t ? '#2f8f4a' : '#e9a020'; for (const [a, b, w, d] of [[2.5, 4.98, 3.3, .12], [2.5, 7.1, 3.3, .12], [.9, 6, .12, 2.2], [4.1, 6, .12, 2.2]]) g.box(L.x + a, 0, L.y + b, w, .16, d, '#8a6a42'); g.cyl(L.x + 4.6, 0, L.y + 7.2, .05, .05, 1.1, DARK, { seg: 6 }); g.box(L.x + 4.6, .75, L.y + 7.23, .95, .55, .06, c); g.box(L.x + 4.6, .82, L.y + 7.27, .8, .4, .02, '#fff6dc'); g.box(L.x + 4.6, .98, L.y + 7.285, .5, .07, .01, c); q.base = put(g, true); q.house = q.glow = null; q.hens = []; q.dirty = false; q.plantKey = ''; return; }
  for (let k = 0; k < 9; k++) { g.box(L.x + k + .5, 0, L.y + .12, .92, .13, .16, edge); if (k < 2 || k > 4) g.box(L.x + k + .5, 0, L.y + 8.88, .92, .13, .16, edge); for (const s of [.12, 8.88]) g.box(L.x + s, 0, L.y + k + .5, .16, .13, .92, edge); }
  if (l.fn) fence(g, L.x, L.y, l.fn); if (l.gt) gateway(g, gl, L.x + 3.5, L.y + 8.85, l.gt);
  else for (const s of [2, 5]) l.o ? post(g, L.x + s, L.y + 8.85, l.lv > 2 ? 1.7 : 1.1, l.lv > 1 ? '#c1121f' : WOOD) : g.cyl(L.x + s, 0, L.y + 8.85, .06, .06, .5, WOOD, { seg: 6 });
  g.box(L.x + 3.5, .004, L.y + 6.6, 1.1, .015, 4.4, '#d6b082');
  if (!l.o || l.sale || l.rent) { const c = !l.o ? (L.front ? '#c1121f' : '#e9a020') : l.sale ? '#2f8f4a' : '#2a7fb8'; g.cyl(L.x + 5.6, 0, L.y + 8.3, .05, .05, 1.1, DARK, { seg: 6 }); g.box(L.x + 5.6, .75, L.y + 8.33, .95, .55, .06, c); g.box(L.x + 5.6, .82, L.y + 8.37, .8, .4, .02, '#fff6dc'); g.box(L.x + 5.6, 1.0, L.y + 8.385, .5, .07, .01, c); g.box(L.x + 5.6, .88, L.y + 8.385, .34, .05, .01, c); }
  VAI = V.STYLE.vai[l.bv || 0].c || null;
  for (const d of l.d) if (d.y < V.ROOM_Y && FURN[d.id] && !V.laThu(d.id)) { for (const q of [g, gl]) q.at(d.x, 0, d.y, d.r * Math.PI / 2); FURN[d.id](g, gl); g.pop(); gl.pop(); } VAI = null;
  if (l.h) { g.box(L.x + 7.6, 0, L.y + 6.4, 1.3, .7, .9, '#a8743a'); g.box(L.x + 7.6, .7, L.y + 6.4, 1.6, .1, 1.2, '#8e2a1e'); g.box(L.x + 7.6, .05, L.y + 6.86, .5, .45, .03, '#2a1a10'); }
  (l.pn || []).forEach((id) => { const k = Object.keys(V.PENS).indexOf(id); if (k >= 0) pen(g, id, L.x + .62, L.y + 1.25 + k * 1.05); });
  if (l.sq) quan(g, gl, L.x + 7.5, L.y + 5.35);
  if (l.lv) house(h, gl, L.x + 3.5, L.y + 2.5, l.lv, l.rf, V.STYLE.wall[l.wl || 0].c, V.STYLE.door[l.dr || 0].c, l.fr, l.up);
  q.base = put(g, true); q.glow = put(gl, true, E.GLOW, false); q.house = h.p.length ? h.build() : null;
  if (q.house) E.fader(q.house, 0, 0, 0, 0);
  for (const m of q.hens || []) scene.remove(m); q.hens = []; for (let k = 0; k < l.h; k++) { const m = new E.THREE.Mesh(henMesh(), E.MAT); m.castShadow = true; m.userData = { u: k * 7.3, x: 0, z: 0 }; scene.add(m); q.hens.push(m); }
  boThu(q.thu); q.thu = dungThu(l, i, (d) => d.y < V.ROOM_Y);
  q.dirty = false; q.plantKey = '';
}
// Chó mèo: thân, bốn chân và đuôi rời nhau để lúc đi thì bước, lúc nghỉ thì mèo nằm cuộn, chó vẫy đuôi
let thuGeo = null;
function hinhThu() {
  if (thuGeo) return thuGeo; const h = (f) => { const g = new E.Geo(); f(g); return g.build().geometry; }, D = '#d99a3a', M = '#8d8378', L = '#f0e8dc';
  return thuGeo = {
    cho: { than: h((g) => { g.sph(0, .36, 0, .17, D, { sz: 1.7 }); g.sph(0, .33, .12, .13, '#f3d9a8', { sz: 1.1 }); g.sph(0, .56, .3, .155, D); g.sph(0, .5, .43, .08, '#f3d9a8', { sz: 1.15 }); g.sph(0, .53, .52, .03, '#1a1a1a', { seg: 6 }); for (const s of [-1, 1]) { g.cone(s * .1, .66, .27, .06, .15, '#b5772a', { seg: 5 }); g.sph(s * .07, .6, .425, .021, '#111', { seg: 6 }); } g.tor(0, .45, .2, .1, .018, '#c1121f', { rx: Math.PI / 2 - .5 }); g.sph(0, .385, .315, .025, '#ffd23f', { seg: 6 }); }), chan: h((g) => { g.cyl(0, -.24, 0, .034, .045, .24, D, { seg: 7 }); g.sph(0, -.23, .02, .045, '#f3d9a8', { sz: 1.3, seg: 7 }); }), cao: .26, rong: .09, truoc: .19, sau: -.2, duoi: h((g) => { g.bar(0, 0, 0, 0, .2, -.12, .035, D); g.sph(0, .22, -.13, .045, '#f3d9a8', { seg: 7 }); }), dz: -.26, dy: .42 },
    meo: { nam: h((g) => FURN.meo(g)), than: h((g) => { g.sph(0, .25, 0, .115, M, { sz: 1.9 }); for (let k = 0; k < 3; k++) g.box(0, .335, -.12 + k * .09, .14, .03, .03, '#5f574e'); g.sph(0, .38, .25, .12, M); g.sph(0, .345, .345, .055, L); g.sph(0, .36, .395, .015, '#e07f92', { seg: 5 }); for (const s of [-1, 1]) { g.cone(s * .07, .455, .23, .042, .1, M, { seg: 4 }); g.sph(s * .047, .405, .345, .019, '#5fbf4a', { seg: 6 }); } }), chan: h((g) => { g.cyl(0, -.18, 0, .024, .03, .18, M, { seg: 6 }); g.sph(0, -.17, .015, .034, L, { sz: 1.3, seg: 6 }); }), cao: .2, rong: .06, truoc: .16, sau: -.15, duoi: h((g) => { g.bar(0, 0, 0, 0, .18, -.1, .024, M); g.bar(0, .18, -.1, 0, .33, -.05, .022, '#5f574e'); }), dz: -.2, dy: .29 },
  };
}
function dungThu(l, i, loc) {
  return l.d.filter((d) => V.laThu(d.id) && loc(d)).map((d) => {
    const H = hinhThu()[d.id], o = new E.THREE.Group(), v = (geo, cha) => { const m = new E.THREE.Mesh(geo, E.MAT); m.castShadow = true; cha.add(m); return m; }, dung = new E.THREE.Group(); o.add(dung); v(H.than, dung);
    const chan = [[-1, H.truoc], [1, H.truoc], [1, H.sau], [-1, H.sau]].map(([s, z]) => { const m = v(H.chan, dung); m.position.set(s * H.rong, H.cao, z); return m; }), duoi = v(H.duoi, dung); duoi.position.set(0, H.dy, H.dz);
    const nam = H.nam ? v(H.nam, o) : null, p = V.thuDi(d, l, i, Date.now() + (window.gioLech || 0)); o.position.set(p.x, 0, p.y); o.rotation.y = d.r * Math.PI / 2; scene.add(o); return { d, l, i, o, dung, nam, chan, duoi, nghi: 9 };
  });
}
function boThu(ds) { for (const t of ds || []) scene.remove(t.o); } // hình dùng chung nên không huỷ
function tickThu(ds, time, dt) {
  for (const t of ds || []) {
    const P = t.o.position, c = V.thuYen && V.thuYen(t.i) ? t.d : V.thuDi(t.d, t.l, t.i, Date.now() + (window.gioLech || 0)), x = c.x - P.x, z = c.y - P.z, q = Math.hypot(x, z), b = Math.min(q, dt * (q > 2.5 ? 99 : 1.4)), di = q > .004;
    if (di) { P.x += x / q * b; P.z += z / q * b; const a = Math.atan2(x, z) - t.o.rotation.y; t.o.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 7); t.nghi = 0; } else t.nghi += dt;
    const nam = !!t.nam && t.nghi > 1.2; if (t.nam) t.nam.visible = nam; t.dung.visible = !nam; const w = time * 11;
    t.chan.forEach((m, k) => { m.rotation.x = di ? Math.sin(w + (k % 2) * Math.PI) * .55 : m.rotation.x * .8; }); t.dung.position.y = di ? Math.abs(Math.sin(w)) * .018 : 0;
    t.duoi.rotation.z = Math.sin(time * (t.d.id === 'cho' ? 9 : 2)) * (t.d.id === 'cho' ? .5 : .2); if (nam) t.nam.scale.y = 1 + Math.sin(time * 2) * .02;
  }
}
function henMesh() { if (henGeo) return henGeo; const g = new E.Geo(); g.sph(0, .2, 0, .13, '#f3e3c8', { sz: 1.35 }); g.sph(0, .36, .14, .075, '#f3e3c8'); g.cone(0, .33, .22, .025, .07, '#f1a020', { rx: Math.PI / 2, seg: 5 }); g.sph(0, .44, .13, .03, '#e23b3b', { seg: 6 }); g.cone(0, .24, -.18, .07, .16, '#c98a50', { rx: -.9, seg: 5 }); for (const s of [-1, 1]) { g.sph(s * .11, .21, -.01, .08, '#d9b48a', { sx: .4, sz: 1.3, seg: 8 }); g.cyl(s * .05, 0, 0, .012, .012, .1, '#e0a020', { seg: 5 }); } return henGeo = g.build().geometry; }
function buildPlants(i) {
  const q = lots[i], k = q.d.pl.map((p) => (p ? p.c + stageOf(p) + p.w : '-')).join(); if (k === q.plantKey) return; q.plantKey = k; dispose(q.plants);
  const g = new E.Geo(); q.d.pl.forEach((p, n) => { const s = V.plotPos(i, n); g.box(s.x, 0, s.y, .9, .08, .9, p && p.w ? WET : SOIL); for (const b of [-.25, 0, .25]) g.box(s.x, .07, s.y + b, .84, .03, .12, p && p.w ? '#6a452a' : '#8f6038'); if (p) crop(g, p.c, s.x, s.y, stageOf(p)); }); q.plants = put(g, true);
}

/* ---- trong nhà ---- */
function stairs(g, r, up) { // cầu thang góc phải trong cùng; trên lầu thì là ô thang đi xuống có lan can
  const x0 = r.x + r.w - 2.5, z = r.y + .55, W1 = '#a8743a', W2 = '#8a5a2c';
  if (!up) { for (let k = 0; k < 9; k++) g.box(x0 + .14 + k * .27, 0, z, .27, .25 * (k + 1), .9, k % 2 ? W1 : W2); g.bar(x0 + .1, .85, z + .48, x0 + 2.3, 2.85, z + .48, .04, '#5a2f17'); for (let k = 0; k < 9; k += 2) g.cyl(x0 + .14 + k * .27, .25 * (k + 1), z + .48, .025, .025, .62, '#5a2f17', { seg: 5 }); return; }
  g.box(x0 + 1.22, .005, z, 2.4, .02, .95, '#1c110b'); for (let k = 0; k < 5; k++) g.box(x0 + 2.2 - k * .3, .03, z, .24, .01, .86, ['#a8743a', '#86592c', '#64421f', '#452c14', '#2c1b0d'][k]);
  g.box(x0 + .9, .62, z + .5, 1.8, .07, .08, '#8a3a20'); g.box(x0, .62, z, .08, .07, 1.05, '#8a3a20'); for (let k = 0; k <= 6; k++) g.box(x0 + k * .3, 0, z + .5, .05, .64, .05, '#8a3a20'); for (const q of [-.4, 0]) g.box(x0, 0, z + q, .05, .64, .05, '#8a3a20');
}
function denPhong(g, gl, r, cx, k) { // đèn đóm theo kiểu ánh sáng của nhà: treo sát vách trong để không che người
  const z = r.y + .32;
  if (k === 1) for (const s of [-.5, 0, .5]) { const x = cx + s * r.w * .62; g.bar(x, 2.4, z, x, 2.05, z, .015, '#5a3420'); g.tor(x, 2.03, z, .2, .025, '#d9a02a', { rx: Math.PI / 2 }); for (let n = 0; n < 5; n++) gl.sph(x + Math.cos(n * 1.257) * .2, 2.1, z + Math.sin(n * 1.257) * .2, .055, '#ffe2a0', { sy: 1.5, seg: 7 }); }
  else if (k === 2) { g.bar(r.x + .2, 2.36, z, r.x + r.w - .2, 2.36, z, .014, '#5a3420'); const n = Math.floor(r.w); for (let a = 0; a < n; a++) { const x = r.x + (a + .5) * r.w / n; gl.sph(x, 2.12, z, .15, '#ff4a35', { sy: 1.1, seg: 10 }); g.cyl(x, 2.27, z, .07, .07, .04, '#ffd23f', { seg: 8 }); g.cyl(x, 1.93, z, .07, .07, .04, '#ffd23f', { seg: 8 }); g.cyl(x, 1.74, z, .012, .03, .18, '#ffd23f', { seg: 5 }); } }
  else if (k === 3) { gl.sph(cx - r.w * .3, 2.95, r.y - .3, .42, '#fff3c4', { sz: .3, seg: 18 }); for (const [a, b, q] of [[-.38, -.1, .2], [-.05, -.16, .26], [.3, -.1, .18]]) g.sph(cx - r.w * .3 + a, 2.9 + b, r.y - .1, q, '#c9d6ff', { sy: .5, sz: .4, seg: 9 }); }
  else if (k === 4) { const n = Math.round(r.w); for (let a = 0; a < n; a++) gl.box(r.x + (a + .5) * r.w / n, 2.24, r.y + .07, r.w / n * .96, .07, .05, a % 2 ? '#ff5ccf' : '#8a7bff'); for (const s of [r.x + .05, r.x + r.w - .05]) for (let b = 0; b < r.h; b++) gl.box(s, .98, r.y + b + .5, .05, .05, .94, b % 2 ? '#8a7bff' : '#ff5ccf'); }
  else if (k === 5) for (let n = 0; n < 46; n++) { const a = (n * .618) % 1, b = (n * .414) % 1, back = n < 32; gl.ico(back ? r.x + a * r.w : n % 2 ? r.x + .03 : r.x + r.w - .03, back ? .5 + b * 2.4 : .3 + b * .7, back ? r.y + (b > .74 ? -.25 : .05) : r.y + a * r.h, .028 + (n % 4) * .011, ['#fff6cf', '#cfe0ff', '#ffe08a'][n % 3], { d: 0 }); }
}
const sangPhong = () => (room && room.a && room.a.a ? room.a : null);
// TIỆC: dây cờ và chùm bóng bay trên vách, quả cầu gương rọi đốm màu chạy quanh sàn, giấy vụn rơi
const MAU = ['#ff4f6d', '#ffd23f', '#3fc1ff', '#5fe08a', '#c58bff', '#ff9a3c'];
function dayTiec(g, r, cx, lau) {
  const n = Math.round(r.w * 2.2); for (let a = 0; a < n; a++) { const u = (a + .5) / n, x = r.x + u * r.w, y = 2.3 - Math.abs(Math.sin(u * Math.PI * 3)) * .28; g.cone(x, y - .2, r.y + .16, .085, .2, MAU[a % 6], { rx: Math.PI, seg: 3 }); }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const X = cx + s * (r.w / 2 - .45) - (s > 0 && lau ? 2.5 : 0), x = X + (k % 3 - 1) * .2, // có cầu thang thì bóng bay dịch vào
       y = 1.55 + (k % 2) * .3 + k * .05; g.sph(x, y, r.y + .3 + (k % 2) * .12, .15, MAU[(k + (s > 0 ? 3 : 0)) % 6], { sy: 1.2, seg: 10 }); g.bar(x, y - .17, r.y + .3, X, .75, r.y + .25, .006, '#f4f4f4'); }
}
function doTiec(r, cx) {
  const T3 = E.THREE, nhom = new T3.Group(), cz = r.y + r.h * .42, them = (f, mat) => { const g = new E.Geo(); f(g); const m = new T3.Mesh(g.build().geometry, mat); nhom.add(m); return m; };
  const cau = them((g) => { for (let a = 0; a < 5; a++) for (let b = 0; b < 10; b++) { const p = (a + .5) / 5 * Math.PI, t = b / 10 * Math.PI * 2; g.box(Math.sin(p) * Math.cos(t) * .2, Math.cos(p) * .2 - .05, Math.sin(p) * Math.sin(t) * .2, .09, .09, .09, (a + b) % 2 ? '#ffffff' : '#a9d8ff', { ry: -t }); } }, E.GLOW); cau.position.set(cx, 2.3, r.y + .55);
  const dom = Array.from({ length: 10 }, (_, k) => them((g) => g.cyl(0, 0, 0, .26, .26, .006, MAU[k % 6], { seg: 14 }), E.GLOW));
  const giay = Array.from({ length: 44 }, (_, k) => them((g) => g.box(0, 0, 0, .1, .012, .065, MAU[k % 6]), E.MAT));
  scene.add(nhom); return { nhom, cau, dom, giay, r, cx, cz };
}
function boTiec(t) { if (!t) return; scene.remove(t.nhom); for (const m of t.nhom.children) m.geometry.dispose(); }
function tickTiec(t, time) {
  if (!t) return; const { r, cx, cz } = t; t.cau.rotation.y = time * 1.3;
  t.dom.forEach((m, k) => { const a = time * (k % 2 ? .5 : -.42) + k * .63, q = .45 + (k % 3) * .25; m.position.set(cx + Math.cos(a) * r.w * .46 * q, .008 + k * .0008, cz + Math.sin(a) * r.h * .42 * q); m.scale.setScalar(.75 + Math.sin(time * 3 + k) * .25); });
  t.giay.forEach((m, k) => { const u = (time * (.16 + (k % 5) * .02) + k * .137) % 1; m.position.set(r.x + .3 + ((k * .618) % 1) * (r.w - .6) + Math.sin(time * 2 + k) * .12, 2.7 * (1 - u), r.y + .3 + ((k * .414) % 1) * (r.h - .6)); m.rotation.set(time * 3 + k, time * 2 + k, 0); });
}
function buildRoom(i, up) {
  const l = lots[i].d; if (room) { for (const m of room.m) dispose(m); boThu(room.thu); boTiec(room.tiec); room = null; } if (!l || !l.lv) return;
  const pp = V.STYLE.paper[l.pp || 0], fs = V.STYLE.floor[l.fl || 0], r = V.room(i, l.lv, up), g = new E.Geo(), wall = new E.Geo(), cx = r.x + r.w / 2, wc = pp.c || V.STYLE.wall[l.wl || 0].c || ['', '#d9b676', '#fbe8c0', '#fff3d6'][l.lv], tr = ['', '#8a6030', '#8a3a20', '#a4161a'][l.lv], fl = fs.c || ['', ['#b98f63', '#ad8458'], ['#c96f4a', '#bd6440'], ['#8a4a24', '#7d4120']][l.lv];
  for (let a = 0; a < r.w; a++) for (let b = 0; b < r.h; b++) g.box(r.x + a + .5, -.1, r.y + b + .5, .98, .1, .98, fl[(a + b) % 2]); if (fs.d) for (let a = 0; a < r.w; a++) for (let b = 0; b < r.h; b++) { const X = r.x + a + .5, Z = r.y + b + .5; g.box(X, -.008, Z, .34, .012, .34, fs.d, { ry: Math.PI / 4 }); g.box(X, -.004, Z, .16, .012, .16, fl[0], { ry: Math.PI / 4 }); }
  if (pp.k === 'soc') for (let a = .25; a < r.w; a += .5) wall.box(r.x + a, .18, r.y, .2, 2.17, .02, pp.c2);
  if (pp.k === 'hoa') for (let a = 0; a < r.w * 2; a++) for (let b = 0; b < 4; b++) { const X = r.x + .28 + a * .5, Y = .42 + b * .52 + (a % 2) * .26; if (Y > 2.25) continue; for (let n = 0; n < 5; n++) wall.sph(X + Math.cos(n * 1.257) * .05, Y + Math.sin(n * 1.257) * .05, r.y + .004, .036, pp.c2, { sz: .3, seg: 6 }); }
  g.box(cx, -.14, r.y + r.h / 2, r.w, .05, r.h, '#4a2a18');
  for (const s of [r.x - .08, r.x + r.w + .08]) { g.box(s, -.1, r.y + r.h / 2, .16, 1.15, r.h + .3, wc); g.box(s, 1.05, r.y + r.h / 2, .22, .08, r.h + .3, tr); }
  for (const s of [-1, 1]) g.box(cx + s * (r.w / 4 + .35), -.1, r.y + r.h + .05, r.w / 2 - .7, .45, .14, wc); if (up) g.box(cx, -.1, r.y + r.h + .05, 1.4, .45, .14, wc); else { g.box(cx, 0, r.y + r.h - .45, 1.2, .02, .7, '#a4161a'); g.box(cx, .005, r.y + r.h - .45, 1, .02, .5, '#e0b040'); }
  if (l.up) stairs(g, r, up);
  wall.box(cx, -.1, r.y - .08, r.w + .3, 2.5, .16, wc); wall.box(cx, 2.35, r.y - .06, r.w + .4, .12, .24, tr); wall.box(cx, 0, r.y + .02, r.w, .18, .05, tr);
  for (const s of [-1, 1]) { const x = cx + s * r.w * .3; wall.box(x, .95, r.y + .01, 1, .85, .05, tr); wall.box(x, 1.02, r.y + .03, .84, .7, .04, '#bfe6f5'); wall.box(x, 1.02, r.y + .055, .05, .7, .03, tr); wall.box(x, 1.35, r.y + .055, .84, .05, .03, tr); }
  wall.box(cx, 1.05, r.y + .02, .8, .95, .04, '#c1121f'); wall.sph(cx, 1.52, r.y + .05, .24, '#ffd23f', { sz: .1 });
  VAI = V.STYLE.vai[l.bv || 0].c || null;
  for (const d of l.d) if (d.y >= V.ROOM_Y && V.isUp(d.y * T) === up && FURN[d.id] && !V.laThu(d.id)) { const tr = V.FURN[d.id].treo, q = tr ? wall : g; q.at(d.x, 0, tr ? r.y + .09 : d.y, tr ? 0 : d.r * Math.PI / 2); FURN[d.id](q); q.pop(); } VAI = null;
  const gl = new E.Geo(), vui = l.tc > Date.now() + (window.gioLech || 0); denPhong(g, gl, r, cx, l.lt || 0); if (vui) dayTiec(g, r, cx, l.up);
  const m1 = put(g, true), m2 = wall.build(); E.fader(m2, 0, 0, 0, 0); room = { i, up, m: [m1, m2, put(gl, true, E.GLOW, false)], a: V.STYLE.light[l.lt || 0], thu: dungThu(l, i, (d) => d.y >= V.ROOM_Y && V.isUp(d.y * T) === up), tiec: vui ? doTiec(r, cx) : null }; lots[i].roomDirty = false;
}

/* ---- sạp hàng ở chợ quê ---- */
const GCOL = { rau: '#5cb84a', nep: '#f0e0b0', gung: '#d9a45a', trai_dua: '#7a4a26', mut_dua: '#fbe3ea', thit_kho: '#a8541f', dua: '#2f7d3a', dao: '#ff8fb1', mai: '#ffd23f', trung: '#f6e2c8', ca_ro: '#8a9aa8', ca_chep: '#ff8a3a', tom: '#ff9a7a', ca_loc: '#4a5560', ca_vang: '#ffd23f', go: '#8a5a30', la: '#3f8339', banh: '#4c9443', mut: '#f0c060', nem: '#c98a40', ca_kho: '#8a4a24' };
function buildStall(k) {
  const s = stalls[k], old = stallMesh[k]; if (old) dispose(old.m); delete stallMesh[k]; if (!s) return;
  const p = V.SPOTS[s.spot], g = new E.Geo(), c = ['#e63946', '#2a9d8f', '#e9a020', '#3a63c4', '#7a3f8f', '#ff7a1f'][s.spot % 6], x = p.x, z = p.y;
  for (const a of [-1.35, 1.35]) for (const b of [-.42, .42]) g.cyl(x + a, 0, z + b, .045, .045, b < 0 ? 2.1 : 1.8, DARK, { seg: 6 }); for (let n = 0; n < 12; n++) g.box(x - 1.38 + n * .251, 1.9, z, .25, .05, 1.35, n % 2 ? '#fff3d6' : c, { rx: .24 });
  s.g.forEach((it, n) => { const gx = x - 1.1 + n * .44, f = V.FURN[it.id], m = Math.min(6, it.n); g.box(gx, .7, z, .4, .05, .7, '#d9b676'); if (f) { g.at(gx, f.treo ? .5 : .74, z, 0, .32); FURN[it.id](g); g.pop(); } else for (let j = 0; j < m; j++) g.sph(gx - .09 + (j % 2) * .18, .82, z - .22 + Math.floor(j / 2) * .22, .1, GCOL[it.id], { seg: 8 }); });
  stallMesh[k] = { m: put(g, true), x, z };
}

/* ---- cảnh cố định ---- */
function groundTex(y0, y1, Q) { // vẽ mặt đất từ hàng y0 tới y1, Q điểm ảnh mỗi ô
  const w = V.X1 - V.X0, h = y1 - y0, north = y0 === 0, { rnd, pickR } = E;
  return E.canvasTex(w * Q, h * Q, (x, W, H) => {
    x.fillStyle = '#6fae4e'; x.fillRect(0, 0, W, H); for (let i = 0; i < 1100; i++) { x.fillStyle = `rgba(${pickR(['120,185,80', '84,146,62', '150,196,92'])},.22)`; x.beginPath(); x.arc(rnd(W), rnd(H), rnd(8, 40), 0, 7); x.fill(); }
    for (let i = 0; i < 9000; i++) { x.fillStyle = pickR(['rgba(60,120,50,.35)', 'rgba(170,215,110,.35)']); x.fillRect(rnd(W), rnd(H), 1.2, rnd(1, 4)); }
    const each = (cs, f) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (cs.includes(V.GRID[j + y0][i])) f(i * Q, j * Q, i, j + y0); };
    x.fillStyle = '#a98055'; each(',x', (a, b) => { x.beginPath(); x.roundRect(a - 2, b - 2, Q + 4, Q + 4, 5); x.fill(); }); x.fillStyle = '#d2ab78'; each(',x', (a, b) => x.fillRect(a, b, Q, Q));
    each(',x', (a, b) => { for (let k = 0; k < 7; k++) { x.fillStyle = pickR(['rgba(140,100,60,.3)', 'rgba(245,220,170,.4)']); x.fillRect(a + rnd(Q), b + rnd(Q), rnd(1, 3), rnd(1, 2)); } });
    x.fillStyle = '#8d9a4a'; each('u', (a, b) => x.fillRect(a, b, Q, Q)); x.fillStyle = 'rgba(120,175,190,.35)'; each('u', (a, b) => x.fillRect(a, b + 5, Q, 5));
    x.fillStyle = '#d9c08a'; each('w', (a, b, i, j) => { if (j < 60 || (j >= V.NAM_Y && j < V.BIEN_Y)) x.fillRect(a - 6, b - 6, Q + 12, Q + 12); }); x.fillStyle = '#3f9fc8'; each('wb', (a, b, i, j) => { if (j < 60 || j >= V.NAM_Y) x.fillRect(a, b, Q, Q); });
    if (!north) { x.fillStyle = '#ecd59a'; each('sS', (a, b, i, j) => { if (j >= 124 || V.GRID[j][i] === 's') x.fillRect(a - 1, b - 1, Q + 2, Q + 2); }); each('s', (a, b) => { for (let k = 0; k < 3; k++) { x.fillStyle = pickR(['rgba(200,165,95,.45)', 'rgba(255,244,210,.6)']); x.fillRect(a + rnd(Q), b + rnd(Q), rnd(1, 4), 1); } });
      x.fillStyle = '#bdb5a8'; each('q', (a, b) => x.fillRect(a, b, Q, Q)); each('q', (a, b, i, j) => { x.fillStyle = (i + j) % 2 ? '#d6cfc2' : '#c9c1b3'; x.fillRect(a + .5, b + .5, Q - 1, Q - 1); }); x.fillStyle = '#7a9a4a'; each('n', (a, b) => x.fillRect(a, b, Q, Q)); }
    if (north) { x.fillStyle = '#7fa04e'; each('h', (a, b) => x.fillRect(a, b, Q, Q)); each('h', (a, b) => { for (let k = 0; k < 9; k++) { x.fillStyle = pickR(['rgba(240,160,205,.75)', 'rgba(222,120,175,.6)', 'rgba(252,214,230,.75)']); x.beginPath(); x.arc(a + rnd(Q), b + rnd(Q), rnd(1, 2.6), 0, 7); x.fill(); } }); }
    for (const l of V.LOTS) if (!l.field && l.y >= y0 && l.y < y1) { x.fillStyle = l.front ? 'rgba(255,225,140,.35)' : 'rgba(200,220,140,.35)'; x.fillRect((l.x - V.X0) * Q, (l.y - y0) * Q, 9 * Q, 9 * Q); }
    if (north) { x.fillStyle = '#d9c08a'; x.fillRect(Q, 64.6 * Q, W - 2 * Q, 1.8 * Q); x.fillRect(Q, 73.6 * Q, W - 2 * Q, 1.2 * Q); }
    if (S.noelOpen(Date.now())) { x.fillStyle = 'rgba(238,246,255,.62)'; each('.#t', (a, b) => x.fillRect(a, b, Q, Q)); for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(244,250,255,.16)'; x.beginPath(); x.arc(rnd(W), rnd(H), rnd(8, 40), 0, 7); x.fill(); } } // dịp Noel phủ tuyết
  });
}
function outskirts(G, gl) { // ngoại ô: đồng lúa phía tây, hồ sen và chùa làng phía đông
  const { THREE, Geo, rnd, pickR } = E;
  V.GRID.forEach((row, z0) => row.forEach((ch, i) => { const x = i + V.X0 + .5, z = z0 + .5;
    if (ch === 'u') { const g = G(x, z); for (let k = 0; k < 3; k++) { const a = x + rnd(-.42, .42), b = z + rnd(-.42, .42), h = rnd(.4, .62); g.cone(a, 0, b, .07, h, pickR(['#9fbf4a', '#b9c24a', '#d6c04a']), { seg: 4 }); } }
    else if (ch === 'w' && z < 60 && (x < 106 || (x < 123 && z < 34)) && rnd() < .4) { const g = G(x, z), a = rnd(-.25, .25); g.cyl(x + a, .01, z, .34, .34, .03, pickR(['#4c9443', '#5ba54c', '#3f8339']), { seg: 9 }); if (rnd() < .45) { g.sph(x + a, .24, z, .12, '#ffd6e4', { seg: 7 }); for (let k = 0; k < 5; k++) g.ico(x + a + Math.cos(k * 1.26) * .13, .2, z + Math.sin(k * 1.26) * .13, .1, pickR(['#ff8fb1', '#ffb3c9']), { d: 0, sy: 1.3 }); } }
  }));
  for (const p of V.PROPS) { const x = p.x + .5, z = p.y + .5, g = G(x, z);
    if (p.k === 'bunhin') { g.cyl(x, 0, z, .04, .05, 1.5, WOOD, { seg: 6 }); g.box(x, 1.02, z, 1.2, .07, .07, WOOD); g.box(x, .62, z, .46, .55, .22, '#3a63c4'); g.sph(x, 1.35, z, .19, '#e9c48a', { seg: 8 }); g.cone(x, 1.44, z, .4, .26, '#e6cf8a', { seg: 10 }); }
    else if (p.k === 'trau') { g.box(x, .4, z, 1.25, .62, .62, '#5a5560'); for (const a of [-.45, .45]) for (const b of [-.2, .2]) g.box(x + a, 0, z + b, .16, .42, .16, '#4a4650'); g.box(x + .82, .62, z, .46, .4, .4, '#5a5560'); for (const s of [-1, 1]) g.bar(x + .8, 1, z + s * .15, x + .55, 1.22, z + s * .48, .05, '#e6e0d0'); }
    else if (p.k === 'rom') { g.cyl(x, 0, z, .62, .75, .8, '#d9b95a', { seg: 10 }); g.cone(x, .8, z, .78, .9, '#e3c76a', { seg: 10 }); g.cyl(x, 1.6, z, .03, .03, .35, WOOD, { seg: 5 }); }
    else { g.cyl(x, 0, z, .34, .24, .55, '#b98a3a', { seg: 10 }); g.cyl(x, .55, z, .4, .4, .08, '#d9a94a', { seg: 10 }); for (const a of [-.1, 0, .1]) { g.cyl(x + a, .62, z, .015, .015, .4, '#c1272d', { seg: 4 }); gl.sph(x + a, 1.04, z, .03, '#ff9a3a'); } } }
  { const g = G(90, 25); for (let k = 0; k < 22; k++) g.box(90, .08, 19.25 + k * .5, 2, .07, .46, k % 2 ? '#c08a4e' : '#b07a40'); for (const s of [-1, 1]) { g.box(90 + s, .62, 24.5, .07, .07, 11, '#c1121f'); for (let k = 0; k < 8; k++) g.cyl(90 + s, 0, 19.1 + k * 1.55, .06, .06, .7, '#c1121f', { seg: 6 }); } } // cầu
  { const f = new Geo(), x = 90, z = 17; for (const a of [-1.7, 1.7]) for (const b of [-1.5, 1.5]) f.cyl(x + a, 0, z + b, .1, .12, 2, '#c1121f'); f.roof(x, 2, z, 5, 4.4, 1.4, '#1f7a4a'); E.fader(f.build(), 0, 0, 0, 0); const g = G(x, z); g.cyl(x, .0, z, .5, .4, .5, '#a8a29a', { seg: 10 }); for (const a of [-1.15, 1.15]) g.box(x + a, .28, z, .4, .1, 1.6, WOOD); } // đình giữa hồ
  { const f = new Geo(); f.box(90, 0, 39.5, 10, .35, 5, '#cfc8ba'); f.box(90, .35, 39.3, 8.4, 2, 3.6, '#f3dca8'); f.box(90, .35, 41.14, 2, 1.7, .06, '#7a0f14'); for (const s of [-1, 1]) { f.box(90 + s * .47, .4, 41.18, .88, 1.6, .05, '#a5432a'); f.cyl(90 + s * 2.9, .9, 41.12, .5, .5, .9, '#7a3f1e', { seg: 12 }); } for (const s of [-4.2, -1.6, 1.6, 4.2]) f.cyl(90 + s, .35, 41.6, .13, .15, 2, '#c1121f');
    f.roof(90, 2.35, 39.5, 11.4, 6.4, 1.5, '#b5452c'); f.box(90, 3.3, 39.3, 4.4, 1.3, 2.2, '#f3dca8'); f.roof(90, 4.5, 39.3, 6.4, 4, 1.5, '#b5452c'); E.fader(f.build(), 0, 0, 0, 0); } // chùa
  const sign = (x, z, t, turn) => { // cổng chào có chữ hai mặt; turn: đường chạy ngang (đông tây)
    const g = G(x, z), dx = turn ? 0 : 1.5, dz = turn ? 1.5 : 0; post(g, x - dx, z - dz, 2.7); post(g, x + dx, z + dz, 2.7);
    const tex = E.canvasTex(256, 56, (c, w, h) => { c.fillStyle = '#7a0f14'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd23f'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#ffe08a'; c.font = '900 32px "Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h / 2 + 2); });
    for (const s of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, .64), new THREE.MeshLambertMaterial({ map: tex })); m.position.set(x, 2.35, z); m.rotation.y = s * Math.PI + (turn ? Math.PI / 2 : 0); scene.add(m); } };
  sign(104.6, 33, 'DANH LAM', 1); sign(-31, 33, 'ĐỒNG LÚA', 1); sign(-61.6, 33, 'VÙNG CAO', 1); sign(-61.6, 105, 'MIỀN DI SẢN', 1); sign(74.5, 33, 'HỒ SEN', 1); sign(90, 52.6, 'CHÙA LÀNG', 0);
}
function build(env) {
  E = env; scene = E.scene; const { THREE, Geo, rnd, pickR } = E, W = V.X1 - V.X0, H = V.Y1 - V.Y0, chunks = new Map();
  const G = (x, z) => { const k = Math.floor((x + 30) / 21) + ',' + Math.floor(z / 26); if (!chunks.has(k)) chunks.set(k, new Geo()); return chunks.get(k); }, gl = E.gl;
  for (const [a, b, q] of [[0, V.NAM_Y, 14], [V.NAM_Y, V.Y1, 10]]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(W, b - a), new THREE.MeshLambertMaterial({ map: groundTex(a, b, q) })); gr.rotation.x = -Math.PI / 2; gr.position.set((V.X0 + V.X1) / 2, -.03, (a + b) / 2); gr.receiveShadow = true; scene.add(gr); }
  river = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 8, 96, 5), new THREE.MeshLambertMaterial({ color: '#3f9fc8' })); river.rotation.x = -Math.PI / 2; river.position.set((V.X0 + V.X1) / 2, .03, 70); river.receiveShadow = true; scene.add(river);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (V.GRID[j][i] === '#' && j < V.BIEN_Y) { const x = i + V.X0 + .5, z = j + .5, g = G(x, z); g.box(x, 0, z, 1, .5, 1, '#3f7d3a', { jit: .03 }); g.ico(x, .55, z, rnd(.45, .6), pickR(['#4c9443', '#3f8339', '#5ba54c']), { d: 0, sy: .75 }); }
  for (const t of V.TREES) { const x = t.x + .5, z = t.y + .5, g = G(x, z);
    if (t.k === 'tre') { for (let k = 0; k < 6; k++) { const a = k * 1.05, r = .12 + (k % 3) * .12, hh = rnd(1.5, 2.3), x0 = x + Math.cos(a) * r, z0 = z + Math.sin(a) * r, x1 = x + Math.cos(a) * (r + .5), z1 = z + Math.sin(a) * (r + .5); g.bar(x0, 0, z0, x1, hh, z1, .045, k % 2 ? '#8fb04a' : '#a4bf5a'); for (let n = 0; n < 4; n++) g.ico(lerp(x0, x1, .5 + n * .16) + rnd(-.25, .25), hh * (.5 + n * .16), lerp(z0, z1, .5 + n * .16) + rnd(-.25, .25), rnd(.13, .22), pickR(['#58a84a', '#6dbb52', '#4c9443']), { d: 0, sy: .6 }); } }
    else if (t.k === 'dua') { g.bar(x, 0, z, x + .3, 1.6, z, .11, '#8a6a48'); g.bar(x + .3, 1.6, z, x + .75, 3, z, .09, '#8a6a48'); for (let k = 0; k < 8; k++) { const a = k * .785, X = x + .75; g.bar(X, 3, z, X + Math.cos(a) * .7, 3.2, z + Math.sin(a) * .7, .06, '#4c9443'); g.bar(X + Math.cos(a) * .7, 3.2, z + Math.sin(a) * .7, X + Math.cos(a) * 1.35, 2.7, z + Math.sin(a) * 1.35, .045, '#5ba54c'); } for (let k = 0; k < 4; k++) g.sph(x + .75 + Math.cos(k * 1.6) * .16, 2.9, z + Math.sin(k * 1.6) * .16, .12, '#7a9a3a', { seg: 7 }); }
    else if (t.k === 'dao') { g.cyl(x, 0, z, .09, .16, 1, '#5a3a2a', { seg: 6 }); for (let k = 0; k < 4; k++) { const a = k * 1.6 + x; g.bar(x, .8, z, x + Math.cos(a) * .55, 1.5, z + Math.sin(a) * .55, .05, '#5a3a2a'); g.ico(x + Math.cos(a) * .52, 1.6 + (k % 2) * .28, z + Math.sin(a) * .52, rnd(.4, .56), pickR(['#ff8fb1', '#ffb3c9', '#f77aa2']), { d: 1, jit: .03 }); } g.ico(x, 2.05, z, .5, '#ffc6d8', { d: 1 }); }
    else if (t.k === 'thong') { const s = rnd(.85, 1.2); g.cyl(x, 0, z, .1, .17, 1.2 * s, '#6b4a2e', { seg: 6 }); for (let k = 0; k < 3; k++) g.cone(x, (.75 + k * .72) * s, z, (1 - k * .25) * s, 1.15 * s, pickR(['#2f6b45', '#3a7a4e', '#28603c']), { seg: 7 }); }
    else { g.cyl(x, 0, z, .12, .2, 1.1, '#6b4a2e', { seg: 7 }); for (let k = 0; k < 4; k++) g.ico(x + Math.cos(k * 1.6) * .45, 1.7 + (k % 2) * .35, z + Math.sin(k * 1.6) * .45, rnd(.55, .75), pickR(['#4f8f3f', '#3f7f3f', '#6aa84a'])); } }
  for (let k = 0; k < 145; k++) { const x = rnd(V.X0 + 2, V.X1 - 2), z = k % 2 ? 66 : 74, g = G(x, z); if (V.DOCKS.some((d) => Math.abs(d + 1 - x) < 1.6) && z === 66) continue; if (V.CAU.some((c) => x > c.x - 1 && x < c.x + c.w + 1)) continue; g.ico(x, .02, z, rnd(.2, .36), pickR(['#a8a29a', '#8f8a84', '#bdb7ae']), { d: 0, sy: .6 }); if (k % 5 === 0) for (let n = 0; n < 4; n++) g.cone(x + rnd(-.3, .3), 0, z + rnd(-.2, .2), .03, rnd(.5, .9), '#6dbb52', { seg: 4 }); }
  for (const d of V.DOCKS) { const g = G(d, 66); for (let k = 0; k < 12; k++) g.box(d + 1, .1, 64.25 + k * .5, 2, .07, .46, k % 2 ? '#c08a4e' : '#b07a40'); for (const s of [0, 2]) for (const z of [64.2, 67, 69.9]) g.cyl(d + s, -.1, z, .08, .08, .75, DARK, { seg: 7 }); }
  { const g = G(26, 70); g.box(26, .02, 71, 2.6, .28, .9, '#7a4a24'); g.box(26, .24, 71, 2.3, .1, .65, '#4a2a14'); for (const s of [-1, 1]) g.cone(26 + s * 1.3, .05, 71, .42, .8, '#7a4a24', { rz: -s * 1.25, seg: 4 }); } // thuyền neo
  // đèn đường làng
  for (const [x, z] of [...[10, 21, 32, 43].flatMap((y) => [[-20, y + .3], [-2.3, y + .3], [46.3, y + .3], [55, y + .3]]), [-20, 54.2], [2, 54.2], [28, 54.2], [44, 62.6], [62, 54.2], [-10, 62.6], [8, 64.1], [22, 62.6], [53, 64.1], ...[10, 32, 54].flatMap((y) => [[-34.3, y + 2.3], [-57.7, y + 2.3], [78.3, y + 2.3], [101.7, y + 2.3]]), [88.6, 30.5], [91.4, 30.5], [84.3, 47.6], [95.7, 47.6]]) { const g = G(x, z); g.cyl(x, 0, z, .05, .07, 2.2, '#5a3420', { seg: 7 }); g.box(x + .25, 2.1, z, .6, .06, .06, '#5a3420'); E.lantern(g, gl, x + .45, 1.8, z, .9); }
  // cổng từ chợ ra làng
  for (const [gx, gy] of V.GATES) { const x = gx + .5, g = G(x, gy); for (const z of [gy - .1, gy + 2.1]) post(g, x, z, 2.4); const f = new Geo(); f.roof(x, 2.45, gy + 1, .9, 3, .6, '#1f7a4a'); E.fader(f.build(), 0, 0, 0, 0); }
  { const g = G(16, 52); for (const x of [14.9, 18.1]) post(g, x, 52.5, 2.7); const f = new Geo(); f.roof(16.5, 2.75, 52.5, 4.4, 1.4, .8, '#1f7a4a'); f.box(16.5, 2.2, 52.5, 3, .45, .1, '#7a0f14'); E.fader(f.build(), 0, 0, 0, 0); }
  // nhà làng, xưởng nghề
  { const f = new Geo(); f.box(35, 0, 57.5, 8.6, .3, 3.2, '#cfc8ba'); f.box(35, .3, 57.4, 7.6, 1.9, 2.5, '#fbe8c0'); f.box(35, .3, 58.68, 1.6, 1.6, .06, '#7a0f14'); for (const s of [-1, 1]) { f.box(35 + s * .37, .34, 58.72, .7, 1.5, .05, '#c1272d'); f.box(35 + s * 2.4, .8, 58.68, 1.2, .9, .05, '#7a3f1e'); } for (const s of [-3.9, -1.4, 1.4, 3.9]) f.cyl(35 + s, .3, 58.95, .12, .14, 1.9, '#c1121f'); f.roof(35, 2.25, 57.5, 9.8, 4.6, 1.8, '#b5452c'); E.fader(f.build(), 0, 0, 0, 0); const g = G(35, 57); g.box(38.9, 0, 60.4, 1.7, .1, .3, DARK); for (const s of [-.75, .75]) g.cyl(38.9 + s, 0, 60.4, .05, .05, 1.6, DARK, { seg: 6 }); g.box(38.9, .7, 60.4, 1.6, .85, .08, WOOD); for (const [a, b, c] of [[-.45, .82, '#fff3d6'], [.05, .9, '#ffe27a'], [.5, .8, '#fff']]) g.box(38.9 + a, b, 60.46, .38, .48, .02, c); }
  { const f = new Geo(), g = G(54, 57); f.box(54.5, 0, 57, 10.6, 1.9, 1.8, '#c9a066'); for (let k = 0; k < 14; k++) f.box(49.6 + k * .75, 0, 57.92, .06, 1.9, .04, '#8a5a30'); for (const s of [-5, -1.7, 1.7, 5]) f.cyl(54.5 + s, 0, 58.9, .1, .12, 1.95, DARK, { seg: 8 }); f.roof(54.5, 1.95, 57.6, 11.8, 3.8, 1.5, '#8a6030'); E.fader(f.build(), 0, 0, 0, 0);
    g.box(50.8, 0, 58.6, 1.6, .6, .8, '#8a4a34'); g.cyl(50.8, .6, 58.6, .42, .36, .5, '#333'); g.cyl(50.8, 1.08, 58.6, .44, .44, .05, '#555'); gl.sph(50.8, .2, 59.02, .16, '#ff7a1f', { sz: .3 }); g.box(54.5, 0, 58.6, 1.5, .7, .8, '#a89878'); g.sph(54.5, .8, 58.6, .5, '#d9a45a', { sy: .5 }); gl.sph(54.5, .22, 59.02, .14, '#ff9a3a', { sz: .3 }); g.box(58.3, .55, 58.6, 2, .12, .8, WOOD); for (const a of [-.9, .9]) g.box(58.3 + a, 0, 58.6, .12, .55, .7, DARK); g.box(58, .67, 58.6, 1, .08, .2, '#e9c48a'); for (let k = 0; k < 6; k++) g.bar(60.2 + (k % 3) * .24, .12 + Math.floor(k / 3) * .22, 58.7, 60.2 + (k % 3) * .24, .12 + Math.floor(k / 3) * .22, 60.1, .12, '#8a5a30'); }
  // chợ quê: bàn trống, cổng chào
  for (const p of V.SPOTS) { const g = G(p.x, p.y); g.box(p.x, 0, p.y, 2.8, .62, .8, '#a8743a'); g.box(p.x, .62, p.y, 2.95, .07, .95, '#c08a4e'); for (let k = 0; k < 6; k++) g.box(p.x - 1.2 + k * .48, .1, p.y + .41, .05, .42, .02, DARK); }
  { const g = G(26, 59); g.box(25.4, 0, 59.4, 1, .55, 2, '#7a4a24'); for (let k = 0; k < 6; k++) g.sph(25.2 + (k % 2) * .4, .68, 58.7 + Math.floor(k / 2) * .6, .2, ['#e9c48a', '#5cb84a', '#ff8a3a'][k % 3], { sy: .7 }); }
  { const g = G(3, 59); g.box(2.8, 0, 59.4, 1, .55, 2, '#7a4a24'); g.box(2.8, .55, 59.4, 1.1, .05, 2.1, '#c1272d'); for (let k = 0; k < 8; k++) g.sph(2.6 + (k % 2) * .4, .7, 58.6 + Math.floor(k / 2) * .53, .17, ['#5cb84a', '#f6e2c8', '#d9a45a', '#4c9443', '#ff8a3a'][k % 5], { sy: .7 }); } // sạp cô Năm hàng xén
  { const g = G(31, 61), x = 31, z = 61.5; for (let k = 0; k < 3; k++) { const a = k * 2.09 + .5; g.box(x + Math.cos(a) * .5, 0, z + Math.sin(a) * .4, .26, .34, .26, '#8d8478'); } for (let k = 0; k < 4; k++) g.bar(x - .55 + k * .3, .07, z + .75, x - .2 + k * .18, .1, z - .2, .07, k % 2 ? '#7a4f2c' : '#6b4424'); g.cyl(x, .34, z, .6, .52, .85, '#3b3f45', { seg: 14 }); g.cyl(x, 1.15, z, .65, .62, .07, '#596068', { seg: 14 }); for (const s of [-1, 1]) g.box(x + s * .68, .85, z, .16, .08, .3, '#596068'); for (let k = 0; k < 5; k++) g.box(x + (k % 3 - 1) * .27, 1.17 + (k > 2 ? .13 : 0), z + (k % 2 - .5) * .3, .24, .14, .24, k % 2 ? '#4f9a3e' : '#3f8433');
    for (let k = 0; k < 7; k++) g.cyl(32.9 + (k % 4) * .2, k > 3 ? .16 : 0, 62.3, .09, .09, .16, '#9a6a3c', { seg: 6 });
    noi = [0, 1, 2, 3, 4].map((k) => { const m = new THREE.Mesh(new THREE.ConeGeometry(.17, .6, 6), new THREE.MeshBasicMaterial({ color: k % 2 ? '#ffd23f' : '#ff7a1f', transparent: true, opacity: .9 })); m.position.set(x + (k - 2) * .2, .2, z + .32 + (k % 2) * .12); m.visible = false; scene.add(m); return m; });
    hoi = [0, 1, 2, 3].map((k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.22, 7, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.userData.k = k / 4; m.position.set(x, 1.3, z); m.visible = false; scene.add(m); return m; }); }
  // một khu dựng lỗi thì chỉ thiếu khu đó, chợ vẫn mở được; lỗi vẫn báo về máy chủ như mọi lỗi khác
  for (const dung of [() => outskirts(G, gl), buildDanh, buildNam, buildTay, buildDiSan, buildDao]) try { dung({ E, G, gl, post, WOOD, DARK }); } catch (e) { console.error(e); if (window.reportError) window.reportError(e); }
  for (const g of chunks.values()) scene.add(g.build());
  lots = V.LOTS.map(() => ({ d: null, dirty: false, roomDirty: false, plantKey: '' }));
}
const lerp = (a, b, k) => a + (b - a) * k;

/* ---- dữ liệu từ server ---- */
function update(m, now) { vilNow = now; for (const k in m.l) { const q = lots[k]; if (!q) continue; q.d = m.l[k]; q.dirty = q.roomDirty = true; } if (m.full) for (const k in stalls) if (!m.s[k]) { stalls[k] = null; buildStall(k); } for (const k in m.s) { stalls[k] = m.s[k]; buildStall(k); } }
let aheadAt = 0, noi = [], hoi = []; // lửa và hơi nước của nồi bánh chưng làng
const show = (q, v) => { for (const m of [q.base, q.house, q.glow, q.plants, ...(q.hens || []), ...(q.thu || []).map((t) => t.o)]) if (m) m.visible = v; };
function tick(f, camT, low) {
  const { time, dt } = f, far = low ? 28 : 40;
  if (camT.z > V.ROOM_Y - 10) { const i = V.roomAt(camT.x * T, camT.z * T), up = V.isUp(camT.z * T); if (lots[i] && lots[i].d && (!room || room.i !== i || room.up !== up || lots[i].roomDirty)) buildRoom(i, up); if (room) { tickThu(room.thu, time, dt); tickTiec(room.tiec, time); } return; }
  { const o = window.NOI, on = !!o && o.ph === 'nau' && Math.hypot(31 - camT.x, 61.5 - camT.z) < far; noi.forEach((m, k) => { m.visible = on; if (on) { const s = .35 + o.lua / 75 + Math.sin(time * 11 + k * 1.9) * .13; m.scale.set(.75 + s * .3, s, .75 + s * .3); m.position.y = .05 + s * .3; } }); hoi.forEach((m) => { m.visible = on; if (on) { const u = (time * .35 + m.userData.k) % 1; m.position.set(31 + Math.sin(u * 5 + m.userData.k * 9) * .2, 1.25 + u * 1.7, 61.5); m.scale.setScalar(.6 + u * 1.3); m.material.opacity = .34 * (1 - u); } }); }
  tickNam(time, dt, camT); tickTay(time, camT); tickDiSan(time, camT); tickDao(time, camT); if (!low && camT.z > 40 && camT.z < 100) { const p = river.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * .9 + time * 1.4) * .02 + Math.cos(p.getY(i) * 2 + time) * .012); p.needsUpdate = true; }
  let budget = 1; const check = time - checkAt > .5; if (check) checkAt = time; // mỗi khung hình dựng tối đa một lô để khỏi giật
  const order = lots.map((q, i) => [Math.hypot(V.LOTS[i].x + 4.5 - camT.x, V.LOTS[i].y + 4.5 - camT.z), q, i]).sort((a, b) => a[0] - b[0]);
  for (const [d, q, i] of order) {
    if (!q.d) continue; const on = d < far; if (on !== q.on) { q.on = on; show(q, on); } if (!on) continue;
    if (q.dirty && budget > 0) { budget--; buildLot(i); buildPlants(i); aheadAt = time + .3; } else if (check && !q.dirty) buildPlants(i);
    if (d < 24) tickThu(q.thu, time, dt); if (d < 24) (q.hens || []).forEach((m, k) => { const u = m.userData; u.u += dt * .35; const L = V.LOTS[i], x = L.x + 7 + Math.sin(u.u * 1.3 + k) * 1.4, z = L.y + 7.7 + Math.cos(u.u * .9 + k * 2) * .8; if (Math.hypot(x - u.x, z - u.z) > .002) m.rotation.y = Math.atan2(x - u.x, z - u.z); u.x = x; u.z = z; m.position.set(x, Math.abs(Math.sin(time * 5 + k)) * .03, z); m.rotation.x = Math.sin(time * 2.3 + k * 1.7) > .5 ? .5 : 0; });
  }
  // rảnh thì dựng sẵn các lô ở xa, lúc đi tới khỏi khựng
  if (budget && time > aheadAt) { const o = order.find(([, q]) => q.d && q.dirty); if (o) { buildLot(o[2]); buildPlants(o[2]); show(o[1], !!o[1].on); aheadAt = time + .15; } }
  for (const k in stallMesh) stallMesh[k].m.visible = Math.hypot(stallMesh[k].x - camT.x, stallMesh[k].z - camT.z) < far;
}
export { build, update, tick, sangPhong };
