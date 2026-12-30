/* CHỢ TẾT 3D: dựng và vẽ toàn bộ cảnh bằng three.js. game.js lo luật di chuyển, mạng, chữ và bảng chơi.
   Quy ước: 1 ô bản đồ = 1 đơn vị. Toạ độ game (px) x → X = x/16, y → Z = y/16, chiều cao là Y. */
import * as THREE from './vendor/three.min.js';
import * as Village from './village3d.js';
import * as Nam from './nam3d.js';

const T = S.TILE, MW = S.MAP_W, MH = S.MAP_H, GRID = S.GRID;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SNOW = S.noelOpen(Date.now()); // dịp Noel: phủ tuyết, cây thông, đèn màu
let sd = 11; const rnd = (a = 1, b) => { sd = (sd * 16807) % 2147483647; const r = sd / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const pickR = (a) => a[Math.floor(rnd(a.length))];

/* ================= BỘ DỰNG HÌNH: gộp nhiều khối có màu thành một mesh ================= */
const M4 = new THREE.Matrix4(), O3 = new THREE.Object3D(), COL = new THREE.Color();
const cacheGeo = {};
const geo = (k, f) => cacheGeo[k] || (cacheGeo[k] = ((g) => (g.index ? g.toNonIndexed() : g))(f()));
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.stack = [new THREE.Matrix4()]; }
  at(x, y, z, ry = 0, s = 1) { O3.position.set(x, y, z); O3.rotation.set(0, ry, 0); O3.scale.setScalar(s); O3.updateMatrix(); this.stack.push(this.stack[this.stack.length - 1].clone().multiply(O3.matrix)); return this; }
  pop() { this.stack.pop(); return this; }
  add(g, x, y, z, sx, sy, sz, color, o = {}) {
    O3.position.set(x, y, z); O3.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); O3.scale.set(sx, sy, sz); O3.updateMatrix();
    M4.multiplyMatrices(this.stack[this.stack.length - 1], O3.matrix);
    const g2 = g.clone().applyMatrix4(M4), p = g2.attributes.position.array, n = g2.attributes.normal.array;
    COL.set(color); if (o.jit) COL.offsetHSL(rnd(-.01, .01), 0, rnd(-o.jit, o.jit));
    for (let i = 0; i < p.length; i++) { this.p.push(p[i]); this.n.push(n[i]); }
    for (let i = 0; i < p.length; i += 3) {
      const k = o.shade ? lerp(o.shade, 1, clamp((g.attributes.position.array[i + 1] + .5), 0, 1)) : 1;
      this.c.push(COL.r * k, COL.g * k, COL.b * k);
    }
    g2.dispose(); return this;
  }
  // phủ tuyết lên các mặt ngửa từ đỉnh thứ i0, cao hơn minY
  snow(i0, minY = -99, k = .85) { for (let i = i0; i < this.p.length; i += 3) if (this.p[i + 1] > minY && Math.abs(this.n[i + 1]) > .3) { const a = k * clamp((Math.abs(this.n[i + 1]) - .3) * 2.2, 0, 1); this.c[i] = lerp(this.c[i], .9, a); this.c[i + 1] = lerp(this.c[i + 1], .95, a); this.c[i + 2] = lerp(this.c[i + 2], 1, a); } return this; }
  // y luôn là đáy của khối
  box(x, y, z, w, h, d, c, o) { return this.add(geo('box', () => new THREE.BoxGeometry(1, 1, 1)), x, y + h / 2, z, w, h, d, c, o); }
  cyl(x, y, z, rt, rb, h, c, o = {}) { const s = o.seg || 12, k = rb ? rt / rb : 1; return this.add(geo('cyl' + s + ':' + k.toFixed(3), () => new THREE.CylinderGeometry(k, 1, 1, s)), x, y + h / 2, z, rb || rt, h, rb || rt, c, o); }
  cone(x, y, z, r, h, c, o = {}) { const s = o.seg || 12; return this.add(geo('cone' + s, () => new THREE.ConeGeometry(1, 1, s)), x, y + h / 2, z, r, h, r, c, o); }
  sph(x, y, z, r, c, o = {}) { const s = o.seg || 14; return this.add(geo('sph' + s, () => new THREE.SphereGeometry(1, s, Math.ceil(s * .7))), x, y, z, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), c, o); }
  ico(x, y, z, r, c, o = {}) { const i0 = this.p.length; this.add(geo('ico' + (o.d ?? 1), () => new THREE.IcosahedronGeometry(1, o.d ?? 1)), x, y, z, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), c, o); if (SNOW && r > .24) { for (let i = i0; i < this.p.length; i += 3) if (this.n[i + 1] > .25) { const a = Math.min(.9, (this.n[i + 1] - .25) * 1.6); this.c[i] = lerp(this.c[i], .9, a); this.c[i + 1] = lerp(this.c[i + 1], .95, a); this.c[i + 2] = lerp(this.c[i + 2], 1, a); } } return this; }
  tor(x, y, z, r, t, c, o = {}) { const k = (t / r).toFixed(2); return this.add(geo('tor' + k, () => new THREE.TorusGeometry(1, +k, 8, 28)), x, y, z, r, r, r, c, o); }
  bar(x1, y1, z1, x2, y2, z2, r, c) { // thanh tròn nối hai điểm
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, l = Math.hypot(dx, dy, dz);
    O3.position.set(0, 0, 0); O3.rotation.set(0, 0, 0); O3.scale.set(1, 1, 1);
    const ry = Math.atan2(dx, dz), rx = Math.acos(clamp(dy / l, -1, 1));
    const g = geo('cyl6:1.000', () => new THREE.CylinderGeometry(1, 1, 1, 6));
    M4.makeRotationY(ry); const b = new THREE.Matrix4().makeRotationX(rx); M4.multiply(b).scale(new THREE.Vector3(r, l, r)); M4.setPosition((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    const g2 = g.clone().applyMatrix4(M4); this.add(g2, 0, 0, 0, 1, 1, 1, c); g2.dispose(); return this;
  }
  roof(x, y, z, w, d, h, color, gold = '#f2c14e', frost = .1) { // frost: tuyết phủ từ mức nào của mái trở lên // mái đình: võng ở giữa, bốn góc đao cong vút
    const i0 = this.p.length, U = 28, V = 14, P = [], ridge = Math.max(0, (w - d) / w);
    const f = (i, j) => { const u = i / U * 2 - 1, v = j / V * 2 - 1, m = Math.max(Math.abs(v), Math.max(0, Math.abs(u) - ridge) / (1 - ridge)); return [u * w / 2, h * Math.pow(1 - m, 1.45) + h * .42 * Math.pow(Math.abs(u * v), 5), v * d / 2]; };
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = f(i, j), b = f(i + 1, j), c = f(i + 1, j + 1), e = f(i, j + 1); P.push([i, a, e, c, a, c, b]); }
    for (const [i, ...t] of P) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t.flat()), 3)); g.computeVertexNormals();
      this.add(g, x, y, z, 1, 1, 1, color, { jit: 0 }); if (i % 2) for (let k = this.c.length - 18; k < this.c.length; k++) this.c[k] *= .82; g.dispose();
    }
    if (SNOW) this.snow(i0, y + h * frost + this.stack[this.stack.length - 1].elements[13], .9);
    this.box(x, y + h - .06, z, w * ridge + .3, .16, .16, gold); for (const s of [-1, 1]) this.cone(x + s * (w * ridge / 2 + .15), y + h, z, .1, .35, gold, { rz: -s * .5 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.cone(x + a * w / 2, y + h * .38, z + b * d / 2, .09, .4, gold, { rz: -a * .7, rx: b * .7 });
    this.box(x, y - .1, z, w * .94, .12, d * .94, '#7a2a1c'); return this;
  }
  // cảnh đứng yên trải rộng: cắt thành ô vuông để card đồ hoạ chỉ vẽ những ô đang nhìn thấy (cả lúc vẽ bóng)
  pieces(cell, mat = MAT, shadow = true) {
    const by = new Map(), { p, n, c } = this;
    for (let i = 0; i < p.length; i += 9) { const k = Math.floor((p[i] + p[i + 3] + p[i + 6]) / 3 / cell) * 1000 + Math.floor((p[i + 2] + p[i + 5] + p[i + 8]) / 3 / cell); let q = by.get(k); if (!q) by.set(k, q = new Geo()); for (let j = i; j < i + 9; j++) { q.p.push(p[j]); q.n.push(n[j]); q.c.push(c[j]); } }
    return [...by.values()].map((q) => q.build(mat, shadow));
  }
  build(mat = MAT, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = shadow; return m;
  }
}
// Vật nào chắn giữa máy quay và nhân vật (cây, cột đèn, cờ...) thì khoét thưa dần quanh đường nhìn, để góc nhìn thấp vẫn luôn thấy mình.
const CUT = { cutA: { value: new THREE.Vector3() }, cutB: { value: new THREE.Vector3() }, cutOn: { value: 0 } };
const cutter = (m) => { m.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, CUT);
  s.vertexShader = 'varying vec3 vCutW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 cutW = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n cutW = instanceMatrix * cutW;\n #endif\n vCutW = (modelMatrix * cutW).xyz;');
  s.fragmentShader = 'varying vec3 vCutW; uniform vec3 cutA; uniform vec3 cutB; uniform float cutOn;\n' + s.fragmentShader.replace('void main() {', `void main() {
  if (cutOn > .5 && vCutW.y > .35) { vec3 ab = cutB - cutA; float h = dot(vCutW - cutA, ab) / dot(ab, ab);
    if (h > -.05 && h < .9) { float d = length(vCutW - cutA - ab * clamp(h, 0., 1.)), keep = smoothstep(.55, 1.15, d);
      vec2 q = mod(floor(gl_FragCoord.xy), 4.); float b = mod(q.x * 2. + q.y * 3. + mod(q.x * q.y, 2.) * 4., 8.) / 8. + .06; if (keep < b) discard; } }`);
}; m.customProgramCacheKey = () => 'cut'; return m; };
const MAT = cutter(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
const GLOW = cutter(new THREE.MeshBasicMaterial({ vertexColors: true })); // đèn lồng: sáng dần khi trời tối

/* ================= NHÂN VẬT ================= */
const DIR = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
const ROBE = { ao_dai_do: ['#d62828', '#ffd23f'], ao_dai_vang: ['#f4c430', '#c1121f'], ao_tu_than: ['#8a5530', '#e63946'], ao_long_bao: ['#f2b705', '#c1121f'], ao_dai_rong: ['#ffd23f', '#d62828'], ao_noel: ['#d3202c', '#ffffff'] };
const TOP = { ao_ba_ba: ['#8a6a4c', '#4a3322'], vest: ['#5b2c8f', '#ffd700'], ao_len_do: ['#c8202c', '#ffffff'] };
function makeChar(look = {}, eq = {}) {
  const L = S.LOOKS, skin = L.skin[look.skin] || L.skin[0], hair = L.hair[look.hair] || L.hair[0], pants = L.pants[look.pants] || L.pants[0];
  let sh = L.shirt[look.shirt] || L.shirt[0], trim = null; const robe = ROBE[eq.shirt], top = TOP[eq.shirt];
  if (robe) [sh, trim] = robe; if (top) [sh, trim] = top;
  const g = new THREE.Group(), part = (px, py, pz, fn) => { const b = new Geo(); fn(b); const m = b.build(); m.position.set(px, py, pz); g.add(m); return m; };
  const leg = (s) => part(s * .1, .42, 0, (b) => { b.cyl(0, -.36, 0, .085, .075, .36, pants, { seg: 10 }); b.sph(0, -.36, .04, .09, '#2a1a10', { sy: .6, sz: 1.4, seg: 10 }); });
  const legL = leg(-1), legR = leg(1);
  const body = part(0, .4, 0, (b) => {
    if (robe) {
      b.cyl(0, -.24, 0, .2, .27, .4, sh, { seg: 14 }); b.cyl(0, .14, 0, .15, .2, .3, sh, { seg: 14 }); b.cyl(0, -.25, 0, .275, .28, .05, trim, { seg: 14 }); b.cyl(0, .41, 0, .1, .13, .06, trim);
      for (let i = 0; i < 4; i++) b.sph(.05, .34 - i * .08, .165 + i * .012, .018, trim, { seg: 6 });
      if (eq.shirt === 'ao_long_bao' || eq.shirt === 'ao_dai_rong') { // rồng uốn quanh thân
        for (let i = 0; i < 26; i++) { const a = i * .42 - 1.2, y = -.16 + i * .019, r = .275 - i * .0045; b.sph(Math.sin(a) * r, y, Math.cos(a) * r, .034 - i * .0006, eq.shirt === 'ao_long_bao' ? '#c1121f' : '#e8352b', { seg: 6 }); }
        b.sph(0, .3, .17, .055, trim, { seg: 8 });
      }
      if (eq.shirt === 'ao_long_bao') { b.sph(-.2, .34, 0, .09, '#c1121f', { sy: .5, seg: 8 }); b.sph(.2, .34, 0, .09, '#c1121f', { sy: .5, seg: 8 }); b.cyl(0, .08, 0, .212, .212, .06, '#c1121f'); }
      if (eq.shirt === 'ao_tu_than') { b.cyl(0, .06, 0, .215, .22, .08, '#3fae6a'); b.box(.06, -.2, .24, .06, .28, .02, '#3fae6a'); b.cyl(0, .3, 0, .155, .16, .08, '#fff3d6'); }
    } else {
      b.cyl(0, 0, 0, .15, .19, .42, sh, { seg: 14 }); b.cyl(0, -.03, 0, .195, .19, .06, pants, { seg: 14 });
      if (eq.shirt === 'vest') { b.box(0, .12, .165, .1, .28, .03, '#ffffff'); b.box(0, .1, .185, .035, .24, .02, '#e63946'); for (let i = 0; i < 14; i++) { const a = rnd(6.28); b.sph(Math.sin(a) * .18, rnd(.05, .38), Math.cos(a) * .18, .014, trim, { seg: 5 }); } }
      else if (eq.shirt === 'ao_len_do') { for (const y of [.08, .24]) for (let i = 0; i < 14; i++) { const a = i * .449; b.box(Math.sin(a) * (.185 - y * .09), y + (i % 2) * .035, Math.cos(a) * (.185 - y * .09), .05, .035, .03, y > .2 ? '#3fae6a' : '#ffffff', { ry: a }); } b.cyl(0, .38, 0, .11, .13, .07, '#ffffff'); b.cyl(0, -.02, 0, .198, .196, .06, '#ffffff'); }
      else if (eq.shirt === 'ao_ba_ba') { b.box(0, .03, .175, .02, .36, .02, trim); b.cyl(0, .4, 0, .1, .12, .03, trim); }
      else b.cyl(0, .4, 0, .09, .12, .04, '#fff3d6');
    }
    b.cyl(0, .4, 0, .06, .07, .1, skin);
  });
  const arm = (s) => part(s * .2, .76, 0, (b) => {
    b.sph(0, -.02, 0, .07, sh, { seg: 10 }); b.cyl(s * .02, -.26, 0, .055, robe ? .085 : .06, .26, sh, { seg: 10 }); if (robe) b.cyl(s * .02, -.27, 0, .087, .088, .03, trim, { seg: 10 }); b.sph(s * .02, -.31, 0, .055, skin, { seg: 10 });
    if (s > 0) acc(b, eq.acc);
  });
  const armL = arm(-1), armR = arm(1);
  const head = part(0, 1.08, 0, (b) => {
    b.sph(0, 0, 0, .27, skin, { sy: .96, seg: 22 });
    b.sph(0, .055, -.03, .285, hair, { sy: .92, seg: 20 }); b.sph(0, -.03, .055, .262, skin, { sy: .86, seg: 22 }); // tóc ôm sau, mặt chồi ra trước
    b.sph(-.13, .16, .17, .1, hair, { sy: .6, seg: 10 }); b.sph(.06, .18, .18, .12, hair, { sy: .55, seg: 10 });
    if (look.style === 1) { b.sph(0, -.13, -.12, .25, hair, { sy: 1.25, sz: .7, seg: 16 }); for (const s of [-1, 1]) b.sph(s * .24, -.13, .02, .085, hair, { sy: 2.1, seg: 10 }); }
    else if (look.style === 2) { b.sph(0, .27, -.12, .14, hair, { seg: 14 }); b.tor(0, .22, -.11, .09, .022, '#d3202c', { rx: Math.PI / 2 - .4 }); }
    else if (look.style === 3) { b.sph(0, .1, -.3, .09, hair, { seg: 12 }); b.sph(0, -.09, -.37, .09, hair, { sy: 2.1, seg: 12 }); b.sph(0, .04, -.34, .05, '#d3202c', { sy: .7, seg: 8 }); }
    if (look.style) for (const s of [-1, 1]) b.box(s * .112, .036, .3, .062, .014, .012, '#1a1210');
    for (const s of [-1, 1]) {
      b.sph(s * .1, -.02, .295, .036, '#1a1210', { sy: 1.35, sz: .5, seg: 10 }); b.sph(s * .09, .005, .312, .012, '#ffffff', { seg: 6 });
      b.sph(s * .165, -.09, .255, .04, '#f08a86', { sy: .6, sz: .4, seg: 8 }); b.sph(s * .27, -.02, 0, .05, skin, { seg: 8 });
    }
    b.sph(0, -.115, .29, .035, '#a8382e', { sy: .45, sz: .4, seg: 8 });
    if (eq.acc === 'kinh_ram') { for (const s of [-1, 1]) b.box(s * .105, -.065, .3, .15, .1, .04, '#111318'); b.box(0, -.02, .31, .08, .025, .03, '#111318'); for (const s of [-1, 1]) b.box(s * .235, -.02, .16, .02, .03, .28, '#111318'); }
    hat(b, eq.hat);
  });
  const blob = new THREE.Mesh(BLOB_G, BLOB_M); blob.position.y = .012; blob.rotation.x = -Math.PI / 2; g.add(blob);
  g.userData = { legL, legR, body, armL, armR, head, t: rnd(9), ry: 0 };
  return g;
}
function hat(b, id) {
  const G2 = '#ffd23f';
  switch (id) {
    case 'mu_noel': b.tor(0, .13, 0, .255, .055, '#ffffff', { rx: Math.PI / 2 }); b.sph(0, .16, -.02, .272, '#d3202c', { sy: .85 }); b.cone(0, .24, 0, .2, .24, '#d3202c', { seg: 16 }); b.bar(0, .43, 0, .2, .42, -.05, .06, '#d3202c'); b.bar(.18, .42, -.05, .32, .26, -.06, .045, '#d3202c'); b.sph(.33, .22, -.06, .075, '#ffffff', { seg: 10 }); break;
    case 'sung_tuan_loc': b.tor(0, .13, 0, .262, .025, '#7a4a2a', { rx: Math.PI / 2 }); for (const s of [-1, 1]) { b.bar(s * .13, .2, 0, s * .27, .52, -.02, .028, '#8a5a30'); b.bar(s * .19, .34, 0, s * .36, .4, .04, .022, '#8a5a30'); b.bar(s * .24, .45, 0, s * .17, .62, .02, .02, '#8a5a30'); b.sph(s * .3, .13, -.02, .07, '#a8743a', { sx: 1.3, sy: .7, seg: 8 }); } b.sph(0, -.05, .32, .05, '#ff2a2a', { seg: 10 }); break;
    case 'kinh_lan': b.tor(0, .03, 0, .262, .03, '#1b2a3a', { rx: Math.PI / 2 }); b.box(0, -.04, .27, .36, .15, .07, '#ff7a1a'); b.box(0, -.04, .3, .3, .1, .04, '#9fe6ff'); b.bar(.27, -.12, .1, .3, .42, .02, .03, '#ffcf1a'); b.sph(.3, .43, .02, .04, '#e01e2a', { seg: 8 }); break;
    case 'mu_map': b.sph(0, .13, -.02, .3, '#5d8099', { sy: .95, sz: 1.15 }); b.sph(0, .07, .1, .27, '#eef5fa', { sy: .5, sz: .9 }); b.cone(0, .36, -.08, .1, .26, '#456579', { seg: 6, rx: -.35 }); for (const s of [-1, 1]) { b.sph(s * .2, .2, .19, .042, '#ffffff', { seg: 8 }); b.sph(s * .215, .2, .225, .022, '#111318', { seg: 6 }); b.cone(s * .32, .06, -.06, .06, .16, '#456579', { seg: 5, rz: -s * 1.9 }); } for (let i = -3; i <= 3; i++) b.cone(i * .055, .035, .31 - Math.abs(i) * .018, .025, .06, '#ffffff', { seg: 4, rx: Math.PI }); break;
    case 'non_la': b.cone(0, .1, 0, .46, .32, '#ecdcae', { seg: 24 }); for (let i = 1; i < 5; i++) b.tor(0, .1 + i * .055, 0, .46 - i * .078, .008, '#c9ae6d', { rx: Math.PI / 2 }); break;
    case 'sung_de': for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i * .38; b.sph(s * (.2 + Math.sin(a) * .13), .16 + i * .012 + (1 - Math.cos(a)) * .05, -.02 - Math.sin(a * .7) * .08, .06 - i * .0045, i % 2 ? '#8f8a86' : '#c9c4be', { seg: 8 }); } break;
    case 'khan_dong': for (let i = 0; i < 4; i++) b.tor(0, .1 + i * .045, -.01, .25 + (i === 1 ? .015 : 0), .045, i % 2 ? '#3a63c4' : '#1f3f8f', { rx: Math.PI / 2 }); break;
    case 'mu_than_tai': b.cyl(0, .12, 0, .22, .27, .14, '#c1121f'); b.sph(0, .27, 0, .2, '#c1121f', { sy: .8 }); b.tor(0, .13, 0, .265, .02, G2, { rx: Math.PI / 2 }); b.sph(0, .22, .23, .05, G2); for (const s of [-1, 1]) { b.box(s * .42, .16, -.05, .3, .1, .02, '#1a1a1a'); b.sph(s * .57, .21, -.05, .05, G2, { seg: 8 }); } break;
    case 'non_quai_thao': b.cyl(0, .16, 0, .52, .52, .09, '#4a3622', { seg: 28 }); b.cyl(0, .245, 0, .4, .52, .02, '#6b5033', { seg: 28 }); b.cyl(0, .15, 0, .3, .3, .02, '#d9c08a'); for (const s of [-1, 1]) { b.cyl(s * .44, -.18, .05, .02, .02, .34, G2, { seg: 6 }); b.cone(s * .44, -.32, .05, .04, .16, '#e63946', { seg: 8 }); } break;
    case 'vuong_mien': b.cyl(0, .13, 0, .27, .25, .1, G2, { seg: 20 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.cone(Math.sin(a) * .24, .22, Math.cos(a) * .24, .05, .17, G2, { seg: 6 }); b.sph(Math.sin(a) * .24, .4, Math.cos(a) * .24, .026, i % 2 ? '#e63946' : '#49b6ff', { seg: 6 }); } b.sph(0, .18, .265, .04, '#e63946', { seg: 8 }); break;
    case 'mao_ngoc_hoang': b.cyl(0, .12, 0, .24, .27, .2, '#f4c430'); b.box(0, .33, .02, .42, .035, .74, '#2b2d42'); b.tor(0, .14, 0, .265, .022, '#c1121f', { rx: Math.PI / 2 }); for (let i = -3; i <= 3; i++) for (const z of [-.33, .37]) { b.cyl(i * .055, .16, z, .006, .006, .17, G2, { seg: 4 }); b.sph(i * .055, .16, z, .016, i % 2 ? '#e63946' : '#fff3d6', { seg: 5 }); } break;
  }
}
function acc(b, id) { // cầm ở tay phải, bàn tay ở (0.02, -0.31, 0)
  const x = .03, y = -.31, G2 = '#ffd23f';
  const branch = (c1, c2) => { b.bar(x, y - .05, .04, x + .03, y + .5, .12, .016, '#6b4226'); b.bar(x + .01, y + .2, .07, x + .16, y + .42, .1, .011, '#6b4226'); b.bar(x + .01, y + .28, .08, x - .1, y + .48, .14, .011, '#6b4226'); for (let i = 0; i < 16; i++) b.ico(x + rnd(-.13, .19), y + rnd(.18, .56), .1 + rnd(-.06, .08), rnd(.025, .045), i % 3 ? c1 : c2, { d: 0 }); };
  switch (id) {
    case 'gay_keo': for (let i = 0; i < 9; i++) b.cyl(x, y - .1 + i * .065, .06, .03, .03, .067, i % 2 ? '#ffffff' : '#e01e2a', { seg: 8 }); for (let i = 0; i < 7; i++) { const a = i * .5; b.sph(x + .09 - Math.cos(a) * .09, y + .5 + Math.sin(a) * .09, .06, .034, i % 2 ? '#e01e2a' : '#ffffff', { seg: 8 }); } break;
    case 'gau_bong': { const c = '#b97a43', d = '#e9c79a', yy = y + .12; b.sph(x, yy, .12, .1, c, { sy: 1.15, seg: 12 }); b.sph(x, yy - .01, .18, .06, d, { seg: 10 }); b.sph(x, yy + .17, .13, .09, c, { seg: 12 }); b.sph(x, yy + .15, .2, .035, d, { seg: 8 }); b.sph(x, yy + .165, .235, .012, '#1a1210', { seg: 5 }); for (const s of [-1, 1]) { b.sph(x + s * .07, yy + .245, .12, .032, c, { seg: 8 }); b.sph(x + s * .035, yy + .19, .21, .011, '#1a1210', { seg: 5 }); b.sph(x + s * .1, yy + .03, .15, .038, c, { sy: 1.4, seg: 8 }); b.sph(x + s * .06, yy - .11, .17, .042, c, { seg: 8 }); } b.box(x, yy + .085, .2, .09, .03, .02, '#e01e2a'); break; }
    case 'quat': for (let i = 0; i < 9; i++) { const a = (i - 4) * .2; b.box(x + Math.sin(a) * .16, y + Math.cos(a) * .16 - .1, .07, .045, .26, .012, i % 2 ? '#ffd23f' : '#e63946', { rz: -a }); } break;
    case 'canh_mai': branch('#ffd23f', '#ffb000'); break;
    case 'canh_dao': branch('#ff8fb1', '#ff5c8a'); break;
    case 'heo_dat': b.sph(x + .02, y, .16, .13, '#ff9ebb', { sz: 1.2 }); b.cyl(x + .02, y - .03, .3, .045, .045, .05, '#ff7aa2', { rx: Math.PI / 2 }); for (const s of [-1, 1]) { b.cone(x + .02 + s * .07, y + .08, .2, .035, .08, '#ff7aa2', { seg: 6 }); b.sph(x + .02 + s * .05, y + .04, .29, .014, '#111', { seg: 5 }); } b.box(x + .02, y + .125, .14, .07, .01, .02, '#8a3a55'); break;
    case 'den_long': b.bar(x, y - .05, .03, x, y + .45, .3, .014, '#6b4226'); b.sph(x, y + .22, .32, .12, '#ff3a30', { sy: 1.15 }); b.cyl(x, y + .33, .32, .06, .06, .03, G2); b.cyl(x, y + .06, .32, .06, .06, .03, G2); b.cone(x, y - .06, .32, .03, .12, G2, { seg: 6 }); break;
    case 'quat_long_cong': for (let i = 0; i < 9; i++) { const a = (i - 4) * .26; b.sph(x + Math.sin(a) * .24, y + .06 + Math.cos(a) * .24, .07, .06, '#1f8a72', { sx: .7, sy: 2, sz: .2, rz: -a, seg: 8 }); b.sph(x + Math.sin(a) * .31, y + .06 + Math.cos(a) * .31, .085, .028, '#3a8fd8', { sz: .4, seg: 6 }); b.sph(x + Math.sin(a) * .31, y + .06 + Math.cos(a) * .31, .097, .013, G2, { seg: 5 }); } break;
    case 'thoi_vang': b.box(x, y - .02, .1, .24, .08, .13, G2); b.sph(x, y + .08, .1, .07, '#ffe680', { sy: .8 }); for (const s of [-1, 1]) b.sph(x + s * .13, y + .07, .1, .05, G2, { sy: 1.2, seg: 8 }); break;
    case 'day_phao': for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.cyl(x + s * .035, y - .36 + i * .055, .06, .018, .018, .07, i % 3 === 1 ? '#ffd23f' : '#e01e2a', { rz: s * .7, seg: 6 }); break;
  }
}
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const BLOB_G = new THREE.PlaneGeometry(.85, .7), BLOB_M = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false });
function hop(ch, k) { const u = ch.userData; ch.position.y += Math.sin(k * Math.PI) * .75; u.legL.rotation.x = -.7; u.legR.rotation.x = .5; u.armL.rotation.z = -1.7; u.armR.rotation.z = 1.7; } // k: 0 → 1 là một cú nhảy
function animChar(ch, dt, { moving = false, face = null, emote = -1, stun = false } = {}) {
  const u = ch.userData; u.t += dt * (moving ? 11 : 2.2);
  if (face !== null) { let d = face - u.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); u.ry += d * Math.min(1, dt * 14); }
  ch.rotation.y = u.ry; ch.position.y = 0;
  const s = Math.sin(u.t), w = moving ? .75 : 0;
  u.legL.rotation.x = s * w; u.legR.rotation.x = -s * w; u.armL.rotation.set(-s * w * .9, 0, -.08); u.armR.rotation.set(s * w * .9, 0, .08);
  u.head.rotation.set(0, 0, 0); u.body.rotation.x = moving ? .1 : 0; u.body.scale.y = moving ? 1 : 1 + s * .012; u.head.position.y = 1.08 + (moving ? Math.abs(s) * .035 : s * .008);
  const q = performance.now() / 1000;
  if (stun) { u.armL.rotation.z = -2.6; u.armR.rotation.z = 2.6; ch.position.y = Math.abs(Math.sin(q * 18)) * .18; ch.rotation.y = u.ry + Math.sin(q * 40) * .15; }
  else if (emote === 0) { u.armR.rotation.set(0, 0, 2.6 + Math.sin(q * 12) * .4); }
  else if (emote === 1) { u.armL.rotation.set(-1.5, .5, 0); u.armR.rotation.set(-1.5, -.5, 0); u.body.rotation.x = u.head.rotation.x = .25 + Math.sin(q * 5) * .2; }
  else if (emote === 2) { ch.rotation.y = u.ry + q * 5; ch.position.y = Math.abs(Math.sin(q * 9)) * .16; u.armL.rotation.z = -2.2 + Math.sin(q * 9) * .6; u.armR.rotation.z = 2.2 + Math.sin(q * 9) * .6; }
  else if (emote === 3) { u.head.rotation.x = -.25 + Math.sin(q * 22) * .06; ch.position.y = Math.abs(Math.sin(q * 16)) * .05; }
  else if (emote === 4) { u.head.rotation.x = .4; u.armL.rotation.set(-2, .6, 0); u.armR.rotation.set(-2, -.6, 0); }
  else if (emote === 5) { u.armL.rotation.set(-2.4, .4, 0); u.armR.rotation.set(-2.4, -.4, 0); ch.position.y = Math.abs(Math.sin(q * 7)) * .08; }
}

/* ================= CON VẬT ================= */
function makeRacer(i) { // quay mặt về +X
  const R = S.RACERS[i], g = new THREE.Group(), c = R.c, d = R.d, legs = [];
  const b = new Geo(), big = i === 1 || i === 2 ? 1.12 : i === 0 || i === 3 ? .88 : 1;
  b.sph(0, .42, 0, .26, c, { sx: 1.45, sy: .95, sz: .9 }); b.sph(-.02, .33, 0, .22, i === 5 ? '#ffffff' : i === 2 ? '#fff0d8' : c, { sx: 1.4, sy: .8, sz: .86 });
  b.sph(.42, .66, 0, .21, c); b.sph(.58, .6, 0, .1, i === 1 ? '#c9b8a8' : i === 2 ? '#fff0d8' : c, { sz: 1.1 });
  for (const s of [-1, 1]) { b.sph(.565, .73, s * .1, .032, '#111', { seg: 8 }); b.sph(.585, .74, s * .1, .011, '#fff', { seg: 5 }); }
  b.sph(.68, .62, 0, .03, i === 3 || i === 0 ? '#ff8fa6' : '#2a1a14', { seg: 6 });
  if (i === 0) { for (const s of [-1, 1]) { b.sph(.36, .86, s * .15, .11, c, { sx: .5 }); b.sph(.385, .86, s * .15, .075, '#f0a8b0', { sx: .5 }); } for (let k = 0; k < 8; k++) b.sph(-.4 - k * .055, .42 + Math.sin(k * .7) * .06, 0, .025, '#e8a0a8', { seg: 6 }); }
  if (i === 1) { for (const s of [-1, 1]) { b.bar(.36, .82, s * .12, .4, .92, s * .26, .035, '#efe6d2'); b.bar(.4, .92, s * .26, .48, 1.08, s * .27, .024, '#efe6d2'); b.sph(.33, .74, s * .22, .06, c, { sz: 1.5 }); } b.bar(-.36, .5, 0, -.44, .2, 0, .018, d); }
  if (i === 2) { for (let k = 0; k < 5; k++) b.tor(-.28 + k * .13, .43, 0, .235, .022, d, { ry: Math.PI / 2 }); for (const s of [-1, 1]) b.sph(.36, .85, s * .13, .065, c); b.box(.43, .855, 0, .03, .02, .14, d); b.box(.38, .87, 0, .03, .02, .18, d); for (let k = 0; k < 7; k++) b.sph(-.38 - k * .035, .48 + k * .055, 0, .036, k % 2 ? d : c, { seg: 6 }); }
  if (i === 3) { for (const s of [-1, 1]) { b.sph(.34, 1.02, s * .08, .065, c, { sy: 3.2, sx: .7 }); b.sph(.36, 1.02, s * .08, .036, '#ffb3c0', { sy: 3.8, sx: .7 }); } b.sph(-.38, .5, 0, .09, '#ffffff'); }
  if (i === 4) { for (let k = 0; k < 9; k++) b.sph(-.3 - k * .07, .44 + Math.sin(k * .8) * .08, 0, .13 - k * .011, c, { seg: 8 }); for (let k = 0; k < 7; k++) b.cone(-.45 + k * .13, .6 + (k > 4 ? .12 : 0), 0, .045, .13, d, { seg: 5 }); for (const s of [-1, 1]) { b.bar(.38, .82, s * .09, .26, 1.05, s * .15, .02, '#ffd23f'); b.bar(.64, .6, s * .06, .82, .74, s * .2, .009, '#ffd23f'); } b.sph(.4, .5, 0, .12, '#ffd23f', { sy: .5 }); }
  if (i === 5) { for (let k = 0; k < 22; k++) b.ico(-.32 + rnd(.6), .4 + rnd(.26), rnd(-.2, .2), .1, '#ffffff', { d: 1, jit: .02 }); for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const a = k * .55; b.sph(.34 - Math.sin(a) * .1, .84 - (1 - Math.cos(a)) * .06, s * (.13 + k * .018), .038 - k * .003, d, { seg: 6 }); } b.cone(.54, .4, 0, .04, .14, '#d8d8d8', { rx: Math.PI, seg: 6 }); }
  const m = b.build(); g.add(m);
  for (const [x, z] of [[.22, .13], [.22, -.13], [-.24, .13], [-.24, -.13]]) { const l = new Geo(); l.cyl(0, -.28, 0, .05, .045, .28, i === 5 ? '#4a4a4a' : i === 1 ? d : c, { seg: 8 }); l.sph(0, -.28, 0, .055, d, { sy: .5, seg: 8 }); const lm = l.build(); lm.position.set(x, .3, z); g.add(lm); legs.push(lm); }
  g.scale.setScalar(big); g.userData = { legs, m }; return g;
}
function makeRooster(side) {
  const g = new THREE.Group(), b = new Geo(), body = side ? '#2f6f9a' : '#c0392b', wing = side ? '#1b3f5d' : '#8e2a1e', neck = side ? '#7fc4e8' : '#f39c12', tail = side ? ['#173a5a', '#2f9b8a', '#1d2430'] : ['#1d1a1a', '#2f7a3a', '#5a1a14'];
  b.sph(0, .42, 0, .22, body, { sx: 1.3, sy: 1, sz: .85 }); for (const s of [-1, 1]) b.sph(-.03, .45, s * .16, .15, wing, { sx: 1.3, sz: .4 });
  b.bar(.17, .48, 0, .28, .74, 0, .1, neck); b.sph(.3, .8, 0, .11, neck); for (let i = 0; i < 4; i++) b.sph(.24 + i * .045, .92 + (i === 1 ? .02 : 0), 0, .045, '#e23b3b', { sz: .5, seg: 8 });
  b.cone(.43, .76, 0, .04, .12, '#f1c40f', { rz: -Math.PI / 2, seg: 8 }); b.sph(.38, .69, 0, .035, '#e23b3b', { sy: 1.6, seg: 8 });
  for (const s of [-1, 1]) { b.sph(.36, .82, s * .08, .02, '#111', { seg: 6 }); b.bar(.02, .28, s * .08, .02, .02, s * .08, .02, '#e0a020'); b.box(.06, 0, s * .08, .14, .025, .06, '#e0a020'); b.cone(-.05, .1, s * .08, .015, .09, '#fff3d6', { rz: 1.4, seg: 5 }); }
  for (let i = 0; i < 9; i++) { const a = .5 + i * .16; b.bar(-.2, .5, (i - 4) * .02, -.2 - Math.cos(a) * .42, .5 + Math.sin(a) * .42, (i - 4) * .05, .03, tail[i % 3]); }
  g.add(b.build()); return g;
}
function makeNien() { // Niên thú: sư tử lửa khổng lồ
  const g = new THREE.Group(), b = new Geo(), red = '#d6342a', gold = '#ffc233';
  b.sph(0, 1.15, -.2, .8, red, { sx: .95, sz: 1.45 }); b.sph(0, .95, -.2, .7, '#f08a3a', { sx: .9, sz: 1.35 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; b.cone(Math.cos(a) * .68, 1.75 + Math.sin(a) * .68, .85, .17, .62, i % 2 ? gold : '#ff7a1f', { rz: a - Math.PI / 2, seg: 6 }); }
  b.sph(0, 1.75, 1, .66, red); b.sph(0, 1.5, 1.5, .4, '#ffd9a0', { sy: .75 }); b.sph(0, 1.66, 1.88, .13, '#2a0a08'); b.box(0, 1.18, 1.5, .62, .16, .4, '#5a0a08'); for (const s of [-1, 1]) for (const k of [.1, .24]) b.cone(s * k, 1.24, 1.82, .05, k > .2 ? .28 : .14, '#fffdf0', { rx: Math.PI, seg: 6 });
  for (const s of [-1, 1]) { b.sph(s * .28, 2.02, 1.46, .17, '#fff8d8'); b.sph(s * .27, 2.02, 1.6, .08, '#1a0a05'); b.box(s * .3, 2.22, 1.5, .36, .09, .1, gold, { rz: s * -.35 }); b.bar(s * .3, 2.3, .95, s * .55, 2.95, .8, .09, gold); b.sph(s * .62, 2.1, .85, .16, red); }
  for (let i = 0; i < 7; i++) b.cone(0, 1.75 - i * .06, .3 - i * .28, .13, .45, gold, { seg: 6 }); for (let i = 0; i < 8; i++) b.sph(Math.sin(i) * .05, 1.2 + i * .13, -1.35 - i * .1, .2 - i * .012, i % 2 ? gold : red, { seg: 8 }); b.ico(0, 2.3, -2.2, .3, '#ff7a1f', { d: 0 });
  g.add(b.build()); const legs = [];
  for (const [x, z] of [[.42, .45], [-.42, .45], [.42, -.85], [-.42, -.85]]) { const l = new Geo(); l.cyl(0, -.75, 0, .22, .2, .75, red); l.sph(0, -.68, .08, .25, gold, { sy: .5, sz: 1.2 }); for (const k of [-1, 0, 1]) l.cone(k * .12, -.72, .36, .04, .14, '#fffdf0', { rx: Math.PI / 2, seg: 5 }); const m = l.build(); m.position.set(x, .8, z); g.add(m); legs.push(m); }
  g.userData.legs = legs; return g;
}
function makeSanta() { // ông già Noel: thân nhân vật thường + râu, bụng và bao quà
  const g = makeChar({ skin: 0, hair: 3, shirt: 0, pants: 0 }, { hat: 'mu_noel', shirt: 'ao_noel' }), u = g.userData, b = new Geo(), s = new Geo();
  b.sph(0, -.15, .2, .17, '#ffffff', { sy: 1.15, sz: .6 }); b.sph(0, -.3, .19, .1, '#ffffff', { sz: .6 }); for (const k of [-1, 1]) { b.sph(k * .07, -.09, .29, .055, '#ffffff', { sx: 1.5, sy: .6, sz: .6 }); b.sph(k * .1, .07, .285, .04, '#ffffff', { sx: 1.4, sy: .5, sz: .5 }); }
  s.sph(0, .1, .06, .24, '#d3202c', { sy: .95 }); s.cyl(0, .06, .05, .245, .245, .06, '#1a1a1a'); s.box(0, .05, .27, .09, .08, .05, '#ffd23f'); s.sph(-.1, .24, -.32, .3, '#8a5a30', { sy: 1.15 }); s.cyl(-.1, .54, -.3, .13, .08, .1, '#8a5a30'); s.box(-.02, .58, -.3, .16, .16, .16, '#3fae6a', { ry: .5 }); s.box(-.2, .56, -.32, .14, .14, .14, '#ffd23f', { ry: .2 });
  u.head.add(b.build()); u.body.add(s.build()); g.scale.setScalar(1.35); return g;
}
function makeLion() { // múa lân: đầu lân + hai người
  const g = new THREE.Group(), h = new Geo(), t = new Geo();
  h.sph(0, 0, 0, .42, '#e01e2a', { sy: .9 }); h.sph(0, -.1, .26, .3, '#ffd23f', { sy: .55 }); h.box(0, -.3, .26, .5, .07, .34, '#c1121f'); h.cone(0, .33, 0, .1, .34, '#3fbf5f'); for (const s of [-1, 1]) { h.sph(s * .19, .13, .34, .12, '#fff'); h.sph(s * .19, .13, .44, .055, '#111'); h.sph(s * .38, .25, -.05, .12, '#ffd23f', { sx: .5 }); } for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; h.sph(Math.cos(a) * .42, Math.sin(a) * .38, .02, .085, i % 2 ? '#fff3d6' : '#ff8a1f', { seg: 8 }); }
  for (let i = 0; i < 6; i++) { t.sph(0, .72 - i * .02, -i * .24, .33 - i * .012, i % 2 ? '#ffd23f' : '#e01e2a', { sy: .7, sz: .6 }); } t.cone(0, .7, -1.5, .1, .4, '#3fbf5f', { rx: -1.9 }); for (const z of [0, -1.1]) for (const s of [-1, 1]) { t.cyl(s * .13, 0, z, .07, .07, .5, '#ffd23f'); t.sph(s * .13, .05, z + .04, .09, '#c1121f', { sy: .6 }); }
  const hm = h.build(); hm.position.set(0, 1.02, .35); g.add(hm, t.build()); g.userData.head = hm; return g;
}
function makeOngDia() {
  const g = new THREE.Group(), b = new Geo(); // ngồi bệ vệ trên bàn thờ
  b.sph(0, .5, 0, .48, '#f4a024', { sy: .95 }); b.sph(0, .5, .2, .38, '#ffd2a1'); b.sph(0, .48, .575, .025, '#b87a50', { seg: 6 }); for (const s of [-1, 1]) { b.sph(s * .32, .14, .3, .2, '#8a4a1a', { sz: 1.5, sy: .7 }); b.sph(s * .32, .12, .6, .11, '#ffd2a1', { sy: .7 }); b.sph(s * .44, .72, .08, .17, '#f4a024', { sy: 1.4 }); }
  b.sph(0, 1.22, .04, .36, '#ffd2a1'); b.sph(0, 1.32, -.04, .35, '#f8c793', { sy: .85 }); for (const s of [-1, 1]) { b.box(s * .13, 1.29, .37, .11, .025, .03, '#5a2a10', { rz: s * .35 }); b.sph(s * .21, 1.14, .32, .06, '#f08080', { sz: .5 }); b.sph(s * .36, 1.18, .02, .08, '#ffd2a1', { sy: 1.7, sx: .6 }); } b.sph(0, 1.09, .37, .12, '#8a1a12', { sy: .55, sz: .35 }); b.box(0, 1.11, .4, .18, .025, .02, '#fff'); b.sph(-.5, .5, .4, .14, '#ffd23f', { sy: .7 }); g.add(b.build());
  const f = new Geo(); for (let i = 0; i < 9; i++) { const a = (i - 4) * .22; f.box(Math.sin(a) * .24, Math.cos(a) * .24 - .05, 0, .075, .42, .015, i % 2 ? '#ffd23f' : '#c0392b', { rz: -a }); } const fm = f.build(); fm.position.set(.6, .72, .35); g.add(fm); g.userData.fan = fm; return g;
}

/* ================= MẶT ĐẤT ================= */
function groundTexture() {
  const Q = 32, c = document.createElement('canvas'); c.width = MW * Q; c.height = MH * Q; const x = c.getContext('2d');
  x.fillStyle = '#6fae4e'; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 900; i++) { const r = rnd(20, 90), px = rnd(c.width), py = rnd(c.height), g = x.createRadialGradient(px, py, 0, px, py, r); const col = pickR(['120,185,80', '84,146,62', '150,196,92', '92,160,72']); g.addColorStop(0, `rgba(${col},.4)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  for (let i = 0; i < 9000; i++) { x.fillStyle = pickR(['rgba(60,120,50,.35)', 'rgba(170,215,110,.35)']); x.fillRect(rnd(c.width), rnd(c.height), 1.5, rnd(2, 5)); }
  const each = (ch, f) => { for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) if (ch.includes(GRID[j][i])) f(i, j, i * Q, j * Q); };
  // đường lát đá: viền tối mềm rồi từng viên bo góc
  const PAVE = ',lTLQYB';
  x.fillStyle = '#a98055'; each(',TLQYB', (i, j, px, py) => { x.beginPath(); x.roundRect(px - 3, py - 3, Q + 6, Q + 6, 8); x.fill(); });
  each(',TLQYB', (i, j, px, py) => {
    x.fillStyle = '#b98f63'; x.fillRect(px, py, Q, Q);
    for (let a = 0; a < 2; a++) for (let b = -1; b < 2; b++) { const ox = ((j * 2 + a) % 2) * 8, X = px + b * 16 + ox; const l = clamp(X + 1, px - (i ? 0 : 0), px + Q), r = clamp(X + 15, px, px + Q); if (r - l < 3) continue; x.fillStyle = pickR(['#dcb98a', '#d6b082', '#e2c295', '#d0a878', '#dbb58c']); x.beginPath(); x.roundRect(l, py + a * 16 + 1, r - l, 14, 3); x.fill(); x.fillStyle = 'rgba(255,240,210,.25)'; x.fillRect(l + 2, py + a * 16 + 2, r - l - 4, 2); }
  });
  each('=', (i, j, px, py) => { x.fillStyle = j % 2 ? '#c98f52' : '#d49c5e'; x.fillRect(px, py, Q, Q); for (let k = 0; k < 26; k++) { x.fillStyle = pickR(['rgba(120,75,35,.3)', 'rgba(245,205,150,.3)']); x.fillRect(px + rnd(Q), py + rnd(Q), rnd(1, 4), 1.5); } });
  x.fillStyle = 'rgba(255,255,255,.65)'; for (let k = 1; k < 6; k++) x.fillRect(22 * Q, (4 + k) * Q - 1, 20 * Q, 2);
  x.fillStyle = '#fff'; x.fillRect(S.TRACK.x0 / T * Q - 4, 4 * Q, 5, 6 * Q); for (let a = 0; a < 24; a++) for (let b = 0; b < 3; b++) { x.fillStyle = (a + b) % 2 ? '#1a1a1a' : '#fff'; x.fillRect((S.TRACK.x1 / T + .35) * Q + b * 8, 4 * Q + a * 8, 8, 8); }
  // thảm sòng bài
  x.fillStyle = '#8e1420'; x.fillRect(28 * Q, 17.5 * Q, 15 * Q, 9.5 * Q); x.strokeStyle = '#e0b040'; x.lineWidth = 5; x.strokeRect(28.4 * Q, 18.4 * Q, 14.2 * Q, 8.2 * Q); x.lineWidth = 1.5; x.strokeRect(28.65 * Q, 18.65 * Q, 13.7 * Q, 7.7 * Q);
  x.fillStyle = 'rgba(224,176,64,.5)'; for (let a = 0; a < 14; a++) for (let b = 0; b < 8; b++) { const px = (29 + a) * Q, py = (19 + b) * Q; x.save(); x.translate(px, py); x.rotate(Math.PI / 4); x.strokeStyle = 'rgba(224,176,64,.45)'; x.strokeRect(-5, -5, 10, 10); x.fillRect(-1.5, -1.5, 3, 3); x.restore(); }
  // sới gà
  x.fillStyle = '#c89f66'; x.fillRect(5 * Q, 31 * Q, 8 * Q, 6 * Q); for (let k = 0; k < 900; k++) { x.fillStyle = pickR(['rgba(140,100,55,.35)', 'rgba(238,208,150,.4)']); x.fillRect(rnd(5, 13) * Q, rnd(31, 37) * Q, 2, 2); }
  x.strokeStyle = '#fff3d6'; x.lineWidth = 4; x.beginPath(); x.ellipse(S.RING.x / T * Q, S.RING.y / T * Q, 2.6 * Q, 1.75 * Q, 0, 0, 7); x.stroke();
  // chiếu ông đồ
  x.fillStyle = '#e2cb80'; x.fillRect(19 * Q, 31 * Q, 5 * Q, 2 * Q); x.fillStyle = 'rgba(150,115,50,.35)'; for (let k = 0; k < 16; k++) x.fillRect(19 * Q, 31 * Q + k * 4, 5 * Q, 1); x.strokeStyle = '#b23a2a'; x.lineWidth = 5; x.strokeRect(19 * Q + 3, 31 * Q + 3, 5 * Q - 6, 2 * Q - 6);
  // vòng hoa văn dưới cây lì xì
  x.save(); x.translate(24.5 * Q, 45.5 * Q); for (const [r, w, col] of [[104, 8, '#c1121f'], [90, 3, '#ffd23f'], [62, 3, '#ffd23f']]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } for (let k = 0; k < 16; k++) { x.rotate(Math.PI / 8); x.fillStyle = k % 2 ? '#c1121f' : '#ffd23f'; x.beginPath(); x.ellipse(76, 0, 9, 4, 0, 0, 7); x.fill(); } x.restore();
  for (let k = 0; k < 260; k++) { const i = Math.floor(rnd(1, MW - 1)), j = Math.floor(rnd(1, MH - 1)); if (GRID[j][i] !== '.') continue; const px = (i + rnd()) * Q, py = (j + rnd()) * Q, col = pickR(['#ffd23f', '#ff8fb1', '#fff', '#ff6b6b']); x.fillStyle = col; for (let a = 0; a < 5; a++) { x.beginPath(); x.arc(px + Math.cos(a * 1.256) * 2.6, py + Math.sin(a * 1.256) * 2.6, 1.9, 0, 7); x.fill(); } x.fillStyle = '#f0a020'; x.beginPath(); x.arc(px, py, 1.4, 0, 7); x.fill(); }
  if (SNOW) { // tuyết đọng: dày trên cỏ, lấm tấm trên đường
    each('.#mdlH', (i, j, px, py) => { x.fillStyle = 'rgba(238,246,255,.62)'; x.fillRect(px, py, Q, Q); });
    for (let k = 0; k < 420; k++) { const r = rnd(16, 60), px = rnd(c.width), py = rnd(c.height), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(244,250,255,.55)'); g.addColorStop(1, 'rgba(244,250,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const plane = (tex, w, h, x, y, z, flat = true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: true })); m.position.set(x, y, z); if (flat) m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; };

/* ================= DỰNG CHỢ ================= */
const FAR = 85, FAR_LOW = 60; // tầm nhìn; máy yếu thì nhìn gần hơn cho nhẹ
let renderer, scene, camera, sun, hemi, ground, water, stars, glowPts, lights = [], lanternPos = [], faders = [], D = {}, charCache = new Map(), W = 1, H = 1, ready = false;
let rideK = -1, rideY = 0, rx = 0, rz = 0; // đang ngồi cabin nào của vòng quay
let scale = 1, yaw = 0, pitch = .74, dist = 13.5, camT = new THREE.Vector3(), dark = 0, pitchTo = null, watchK = 0, watchX = 0, low = false, mobile = false, visW = 0, orbit = 0, follow = true, handAt = -9, turned = 0, stillAt = 0, faceNow = Math.PI, turnV = 0;
const lantern = (g, gl, x, y, z, s = 1) => { gl.sph(x, y, z, .2 * s, '#ff3b2a', { sy: 1.05, seg: 12 }); g.cyl(x, y + .17 * s, z, .1 * s, .1 * s, .05 * s, '#ffd23f', { seg: 8 }); g.cyl(x, y - .23 * s, z, .1 * s, .1 * s, .05 * s, '#ffd23f', { seg: 8 }); g.cone(x, y - .45 * s, z, .05 * s, .24 * s, '#ffd23f', { seg: 6 }); lanternPos.push([x, y, z, s]); };
function fader(mesh, x0, z0, x1, z1) { mesh.material = cutter(mesh.material.clone()); mesh.material.transparent = true; scene.add(mesh); faders.push({ mesh, x0, z0, x1, z1, k: 1 }); }

function buildWorld() {
  const g = new Geo(), gl = new Geo();
  ground = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshLambertMaterial({ map: groundTexture() })); ground.rotation.x = -Math.PI / 2; ground.position.set(MW / 2, 0, MH / 2); ground.receiveShadow = true; scene.add(ground);
  const out = new THREE.Mesh(new THREE.PlaneGeometry(640, 420), new THREE.MeshLambertMaterial({ color: SNOW ? '#d3e0e6' : '#5f9c46' })); out.rotation.x = -Math.PI / 2; out.position.set(MW / 2, -.12, MH / 2); scene.add(out);
  for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283, r = rnd(88, 115); if (Math.sin(a) > .35) continue; /* phía nam là biển */ g.cone(MW / 2 + Math.cos(a) * r * 1.5 + (Math.cos(a) > .3 ? 54 : Math.cos(a) < -.3 ? -66 : 0), -1, 39 + Math.sin(a) * r, rnd(14, 24), rnd(10, 24), pickR(SNOW ? ['#e6eef5', '#d3e0ea', '#c4d6e0', '#eef5fa'] : ['#4f8a4a', '#5f9a58', '#6aa58a', '#4a7f62']), { seg: 7 }); }
  for (const x of [-92, -70, -48, 76, 98]) g.cone(x, -1, rnd(-58, -48), rnd(15, 22), rnd(12, 22), pickR(SNOW ? ['#e6eef5', '#d3e0ea'] : ['#4f8a4a', '#6aa58a', '#4a7f62']), { seg: 7 }); // lấp khoảng trống giữa dãy núi phía bắc
  for (let k = 0; k < 90; k++) { const a = rnd(6.283), r = rnd(42, 78), x = MW / 2 + Math.cos(a) * r * 1.6, z = 39 + Math.sin(a) * r; if (x > S.V.X0 - 2 && x < S.V.X1 + 2 && z > -2 && z < S.V.Y1 + 2) continue; g.cyl(x, 0, z, .12, .18, 1, '#6b4a2e', { seg: 6 }); g.ico(x, 1.9, z, rnd(.9, 1.6), pickR(['#4f8f3f', '#3f7f3f', '#6aa84a']), { sy: 1.2 }); }
  const T1 = new Geo();
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const ch = GRID[j][i], x = i + .5, z = j + .5;
    if (ch === '#') { g.box(x, 0, z, 1, .55, 1, '#3f7d3a', { jit: .03 }); for (let k = 0; k < 2; k++) g.ico(x + rnd(-.3, .3), .62, z + rnd(-.3, .3), rnd(.38, .52), pickR(['#4c9443', '#3f8339', '#5ba54c']), { sy: .75 }); if (rnd() < .2) g.ico(x, 1, z, .09, '#ff6b81', { d: 0 }); }
    else if (ch === 'm' || ch === 'd') tree(T1, x, z, ch === 'm');
    else if (ch === 'l' && SNOW && i === 18 && j === 17) continue; // chỗ này dựng cây thông Noel
    else if (ch === 'l') { g.cyl(x, 0, z, .16, .2, .12, '#8b8378', { seg: 8 }); g.cyl(x, .1, z, .05, .065, 2.35, '#5a3420', { seg: 8 }); g.box(x, 2.3, z, 1.05, .07, .07, '#5a3420'); g.cone(x, 2.42, z, .1, .2, '#ffd23f', { seg: 6 }); lantern(g, gl, x - .42, 1.98, z, .85); lantern(g, gl, x + .42, 1.98, z, .85); }
    else if (ch === 'F' || ch === 'f') { const v = ch === 'f' && (i === 5 || i === 12) && j > 31 && j < 36; g.cyl(x, 0, z, .07, .08, .72, '#8a5a30', { seg: 7 }); g.sph(x, .74, z, .085, '#e63946', { seg: 7 }); for (const y of [.24, .5]) v ? g.box(x, y, z, .06, .08, 1, '#c08a4e') : g.box(x, y, z, 1, .08, .06, '#c08a4e'); }
    else if (ch === '.' && rnd() < .12) { for (let k = 0; k < 3; k++) g.cone(x + rnd(-.3, .3), 0, z + rnd(-.3, .3), .03, rnd(.15, .3), pickR(['#5da04a', '#7cc05c']), { seg: 4, rz: rnd(-.3, .3) }); }
  }
  // cờ hội trường đua, cổng đích
  for (let k = 0; k <= 5; k++) { const x = 22.3 + k * 3.9; g.cyl(x, 0, 3.2, .04, .05, 2.6, '#7a4a24', { seg: 6 }); for (let a = 0; a < 5; a++) { const s = 1 - a * .18; g.box(x + .45, 2.05 - .4 * s, 3.2, .8 * s, .8 * s, .02 + a * .012, ['#2a9d8f', '#ffd23f', '#e63946', '#f4f4f4', '#3a63c4'][a]); } }
  for (const z of [3.7, 10.3]) { g.cyl(40.8, 0, z, .12, .14, 2.9, '#c1121f'); g.sph(40.8, 3, z, .18, '#ffd23f'); }
  const F1 = new Geo(); F1.box(40.8, 2.45, 7, .14, .5, 6.6, '#c1121f'); F1.box(40.8, 2.9, 7, .2, .08, 6.8, '#ffd23f'); F1.box(40.8, 2.4, 7, .2, .08, 6.8, '#ffd23f'); fader(F1.build(), 36, 3, 41, 11);
  for (let i = 0; i < 6; i++) { g.box(22.35, 0, 4.5 + i, .5, .3, .8, S.RACERS[i].c); }
  // bàn bầu cua
  g.box(10, 0, 8.5, 3.6, .55, 2.6, '#6b3a1f'); g.box(10, .5, 8.5, 4, .16, 3, '#8a4a24'); for (const a of [-1, 1]) for (const b of [-1, 1]) g.sph(10 + a * 1.95, .68, 8.5 + b * 1.45, .09, '#ffd23f', { seg: 8 });
  scene.add(plane(canvasTex(1152, 864, (x, w, h) => { // bàn giấy: viền đỏ, sáu ô giấy vàng, có tên từng con
    x.fillStyle = '#b3122e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd23f'; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24);
    for (let i = 0; i < 6; i++) { const cx = 30 + (i % 3) * 368, cy = 30 + Math.floor(i / 3) * 406, q = x.createRadialGradient(cx + 178, cy + 170, 30, cx + 178, cy + 190, 270); q.addColorStop(0, '#fffbe9'); q.addColorStop(1, '#ffdf94'); x.fillStyle = q; x.beginPath(); x.roundRect(cx, cy, 356, 392, 22); x.fill(); x.strokeStyle = '#7a0a14'; x.lineWidth = 7; x.stroke(); x.strokeStyle = '#d8a63a'; x.lineWidth = 3; x.beginPath(); x.roundRect(cx + 12, cy + 12, 332, 368, 14); x.stroke();
      window.drawFace(x, i, cx + 34, cy + 20, 36); x.textAlign = 'center'; x.fillStyle = '#a30f1e'; x.font = '900 58px "Segoe UI",sans-serif'; x.fillText(S.FACES[i].name.toUpperCase(), cx + 178, cy + 366); } }), 3.8, 2.8, 10, .668, 8.5));
  canopy(g, gl, 10, 8.5, 0);
  // sòng bài: vách gỗ, hai bàn, cổng
  for (let x = 27.5; x < 43; x += 1) if (x < 34 || x > 36) { g.box(x, 0, 17.5, 1, .95, .28, '#6a3a1c', { jit: .02 }); g.box(x, .95, 17.5, 1.02, .1, .38, '#c9a227'); g.box(x, .2, 17.34, .5, .5, .04, '#8a4a24'); }
  for (let z = 18; z < 27; z += 1) { g.box(27.5, 0, z, .28, .95, 1, '#6a3a1c', { jit: .02 }); g.box(27.5, .95, z, .38, .1, 1.02, '#c9a227'); }
  for (const x of [33.9, 36.1]) { g.cyl(x, 0, 17.5, .13, .15, 2.6, '#c1121f'); g.sph(x, 2.7, 17.5, .16, '#ffd23f'); }
  const F2 = new Geo(); F2.roof(35, 2.55, 17.5, 3.6, 1.5, .8, '#1f7a4a'); fader(F2.build(), 32, 13, 38, 17.4);
  for (const x of [31, 38]) {
    g.cyl(x, 0, 21, .5, .7, .5, '#4a2a14'); for (const s of [-1, 1]) { g.cyl(x + s, .48, 21, 1, 1, .16, '#7a4420', { seg: 24 }); g.cyl(x + s, .62, 21, .9, .9, .04, '#1f7a42', { seg: 24 }); } g.box(x, .48, 21, 2, .16, 2, '#7a4420'); g.box(x, .62, 21, 2, .04, 1.8, '#1f7a42');
    for (const s of [-1.5, -.5, .5, 1.5]) { g.cyl(x + s, 0, 22.7, .2, .2, .36, '#c1121f'); g.cyl(x + s, .36, 22.7, .23, .23, .07, '#ffd23f'); }
    g.box(x + 1.45, .66, 20.75, .22, .12, .32, '#c1121f'); for (let k = 0; k < 4; k++) g.cyl(x - 1.5 + k * .16, .66, 20.6, .07, .07, .06 + (k % 3) * .05, ['#e63946', '#3a8fd8', '#3fbf5f', '#ffd23f'][k], { seg: 10 });
  }
  // shop
  const sp = new Geo(); sp.box(8.5, 0, 19.3, 8.6, 1.9, 2.2, '#f7e6c4'); sp.box(8.5, 0, 20.42, 8.7, .3, .1, '#b0683a'); for (const x of [4.3, 6.6, 10.4, 12.7]) { sp.cyl(x, 0, 20.75, .11, .13, 1.95, '#c1121f'); sp.sph(x, .1, 20.75, .19, '#8b8378', { sy: .6 }); }
  sp.box(8.5, 0, 20.44, 1.5, 1.45, .1, '#5a2f17'); sp.box(8.12, .06, 20.5, .66, 1.3, .06, '#a5552a'); sp.box(8.88, .06, 20.5, .66, 1.3, .06, '#a5552a'); for (const s of [-1, 1]) sp.sph(8.5 + s * .12, .7, 20.56, .05, '#ffd23f', { seg: 6 });
  for (const x of [5.45, 11.55]) { sp.box(x, .42, 20.43, 1.7, 1.1, .08, '#8a4a24'); sp.box(x, .5, 20.47, 1.5, .94, .04, '#cfeaf5'); for (const [dx, c1, c2] of [[-.4, '#d62828', '#ffd23f'], [.35, '#f4c430', '#c1121f']]) { sp.cone(x + dx, .52, 20.56, .2, .7, c1, { seg: 10 }); sp.sph(x + dx, 1.22, 20.56, .09, '#f6d2ab', { seg: 8 }); sp.cyl(x + dx, .54, 20.56, .2, .21, .05, c2, { seg: 10 }); } }
  sp.roof(8.5, 1.95, 19.75, 10, 3.6, 1.7, '#c0392b'); sp.box(8.5, 1.5, 20.9, 2.6, .42, .08, '#7a0f14'); fader(sp.build(), 2.5, 13, 14.5, 18.6);
  lantern(g, gl, 5.4, 1.55, 21.2); lantern(g, gl, 11.6, 1.55, 21.2);
  stall(g, gl, 12.2, 23.2, '#2a9d8f', ['#ff8a1f', '#e63946', '#ffd23f']); stall(g, gl, 4.6, 23.2, '#e9a020', ['#3f9b45', '#3f9b45', '#c1121f']);
  // bàn thờ ông Địa
  g.box(22, 0, 19.45, 2.5, .62, .95, '#a4161a'); g.box(22, .62, 19.45, 2.7, .08, 1.08, '#ffd23f'); g.box(22, .1, 19.94, 2.1, .42, .03, '#c1272d'); g.sph(22, .32, 19.96, .15, '#ffd23f', { sz: .3 });
  for (const [x, c] of [[21, '#ff8a1f'], [21.14, '#ffd23f'], [21.04, '#5cae38'], [23, '#e23b3b'], [22.86, '#ff8a1f']]) g.sph(x, .8 + rnd(.1), 19.7 + rnd(-.1, .1), .1, c, { seg: 8 }); for (const s of [-.07, 0, .07]) g.cyl(22.55 + s, .7, 19.85, .012, .012, .35, '#c0392b', { seg: 4 });
  const od = new Geo(); for (const s of [-1, 1]) od.cyl(22 + s * 1.5, 0, 19, .1, .12, 2.5, '#c1121f'); od.box(22, .7, 18.7, 3, 1.75, .1, '#7a0f14'); od.sph(22, 1.75, 18.75, .75, '#ffb82e', { sz: .08 }); od.roof(22, 2.45, 19.2, 4.2, 2.4, 1.1, '#e0962a', '#c1121f'); fader(od.build(), 18.5, 13, 25.5, 18.4);
  // sới gà
  for (const [x, z] of [[4.1, 32.5], [4.1, 34.5], [13.9, 32.5], [13.9, 34.5], [7, 37.9], [9, 37.9], [11, 37.9]]) { g.cyl(x, 0, z, .26, .3, .34, '#a8743a', { seg: 9 }); g.cyl(x, .34, z, .3, .3, .06, '#e63946', { seg: 9 }); }
  for (const x of [4.2, 13.8]) { g.sph(x, .3, 30.6, .42, '#c9a05c', { sy: 1, seg: 9 }); g.tor(x, .1, 30.6, .42, .03, '#8a5a30', { rx: Math.PI / 2 }); g.cyl(x, .68, 30.6, .1, .12, .06, '#8a5a30'); }
  // ông đồ: giá chữ, bàn viết
  for (const x of [18.1, 24.9]) g.cyl(x, 0, 30.5, .07, .08, 2.2, '#5a3418', { seg: 8 }); g.box(21.5, 2.12, 30.5, 7.2, .1, .1, '#5a3418');
  const chu = ['Phúc', 'Lộc', 'Thọ', 'An', 'Khang', 'Tài', 'Phát'];
  chu.forEach((w, i) => { const x = 18.65 + i * .95; const m = plane(canvasTex(96, 200, (c, W2, H2) => { c.fillStyle = '#c1121f'; c.fillRect(0, 0, W2, H2); c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.strokeRect(8, 8, W2 - 16, H2 - 16); c.fillStyle = '#ffd23f'; c.font = '900 34px Georgia, serif'; c.textAlign = 'center'; c.fillText(w, W2 / 2, 90); c.font = '26px serif'; c.fillText('✿', W2 / 2, 145); }), .75, 1.55, x, 1.28, 30.56, false); m.material.side = THREE.DoubleSide; scene.add(m);  m.material = cutter(m.material); });
  g.box(21.5, .42, 33.5, 2.9, .09, .85, '#7a4a24'); for (const s of [-1, 1]) for (const b of [-1, 1]) g.box(21.5 + s * 1.3, 0, 33.5 + b * .32, .1, .42, .1, '#5a3418'); g.box(21.2, .51, 33.5, 1, .012, .55, '#fff8e0'); g.box(22.3, .51, 33.45, .3, .06, .22, '#1c1c22'); g.cyl(20.4, .51, 33.4, .09, .08, .2, '#3a63c4'); for (const s of [-.05, .04]) g.cyl(20.4 + s, .6, 33.4, .012, .012, .35, '#a8743a', { seg: 4, rz: s * 4 });
  // ba chiếu tiến lên trước sân khấu
  for (const [x, c] of [[35, '#c1272d'], [37.7, '#1f7a4a'], [40.4, '#2f6f8f']]) {
    g.box(x, .005, 36.3, 2.3, .03, 2.3, '#e2c48a'); g.box(x, .012, 36.3, 2.1, .03, 2.1, c); g.box(x, .02, 36.3, 1.75, .03, 1.75, '#ecd6a4'); g.box(x, .06, 36.3, .95, .16, .95, '#7a4420'); g.box(x, .22, 36.3, 1.05, .05, 1.05, '#94532a');
    for (let k = 0; k < 5; k++) g.box(x - .22 + k * .11, .275 + k * .004, 36.3 + (k % 2) * .05, .15, .008, .22, '#fffaf0', { ry: .3 - k * .15 }); for (const [a, b] of [[-.36, -.36], [.36, .36]]) { g.box(x + a, .27, 36.3 + b, .16, .03, .22, '#c1121f'); }
    for (const [a, b] of [[-.82, 0], [.82, 0], [0, .82]]) g.cyl(x + a, .05, 36.3 + b, .2, .22, .09, '#d62828', { seg: 12 });
  }
  // sân khấu
  g.box(35.5, 0, 31.5, 11, .5, 3, '#9a5230'); g.box(35.5, .5, 31.5, 11.1, .05, 3.1, '#b8683e'); g.box(35.5, 0, 33.02, 11, .48, .05, '#b3122e'); for (let k = 0; k < 11; k++) g.sph(30.5 + k, .3, 33.05, .1, '#ffd23f', { sz: .3, seg: 8 });
  D.boardCv = document.createElement('canvas'); D.boardCv.width = 1024; D.boardCv.height = 176; D.boardTex = new THREE.CanvasTexture(D.boardCv); D.boardTex.colorSpace = THREE.SRGBColorSpace; const bp = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 1.25), new THREE.MeshBasicMaterial({ map: D.boardTex, transparent: true, depthWrite: false })); bp.renderOrder = 2; bp.position.set(35.5, 2.075, 29.95); scene.add(bp); D.boardMesh = bp;
  const sk = new Geo(); for (const x of [30.2, 40.8]) { sk.cyl(x, 0, 30.2, .14, .16, 3.5, '#c1121f'); for (let k = 0; k < 14; k++) sk.sph(x + Math.sin(k * .8) * .16, .7 + k * .19, 30.2 + Math.cos(k * .8) * .16, .055, '#ffd23f', { seg: 6 }); } sk.box(35.5, .5, 29.75, 10.4, 2.7, .12, '#8a1420'); sk.box(35.5, 1.35, 29.84, 7.6, 1.45, .08, '#ffd23f'); sk.box(35.5, 1.43, 29.88, 7.4, 1.29, .08, '#3a0508'); for (const x of [31, 40]) { sk.ico(x, 1.4, 29.95, .35, '#ff8fb1', { d: 1 }); sk.ico(x + .2, 1.75, 29.95, .25, '#ffd23f', { d: 1 }); } sk.roof(35.5, 3.4, 30.2, 12, 2.6, 1.1, '#c0392b'); fader(sk.build(), 29, 24.5, 42, 29.2); faders[faders.length - 1].link = D.boardMesh;
  for (let k = 0; k < 6; k++) lantern(g, gl, 31 + k * 1.8, 3, 31.2, .8);
  // cây nêu
  for (let k = 0; k < 11; k++) { g.cyl(29.5, k * .52, 33.5, .055 - k * .003, .06 - k * .003, .5, '#b9c46a', { seg: 8 }); g.tor(29.5, k * .52 + .5, 33.5, .06, .015, '#8a9a40', { rx: Math.PI / 2 }); } for (let k = 0; k < 14; k++) g.ico(29.5 + rnd(-.5, .5), 5.7 + rnd(-.25, .4), 33.5 + rnd(-.4, .4), rnd(.12, .24), '#58a84a', { d: 0, sy: 1.6 }); g.tor(29.5, 4.7, 33.5, .4, .035, '#ffd23f', { rx: Math.PI / 2 }); for (let k = 0; k < 8; k++) { const a = k * .785; g.box(29.5 + Math.cos(a) * .4, 4.2, 33.5 + Math.sin(a) * .4, .1, .45, .02, ['#e63946', '#ffd23f', '#2a9d8f'][k % 3], { ry: -a }); }
  lantern(g, gl, 29.95, 3.9, 33.5, .8);
  // lô tô: bục, bàn dò số
  g.box(10, 0, 42.5, 6, .42, 1, '#b8683e'); g.box(10, .05, 43.02, 6, .32, .04, '#ffd23f'); const lt = new Geo(); for (const x of [7.2, 12.8]) lt.cyl(x, 0, 42.3, .1, .12, 3, '#2a7fb8'); lt.box(10, 2.3, 42.15, 5.6, .7, .1, '#1f5f9a'); lt.roof(10, 3, 42.4, 6.8, 2, .8, '#2f8fd0'); fader(lt.build(), 6, 37.5, 14, 41.9);
  for (const [x, z] of [[7.5, 45.5], [12.5, 45.5], [7.5, 48.5], [12.5, 48.5]]) { g.box(x, .42, z, 2.8, .09, .8, '#e9a86a'); for (const s of [-1, 1]) g.box(x + s * 1.15, 0, z, .1, .42, .6, '#8a5a30'); g.box(x, .24, z + .85, 2.6, .08, .3, '#3a8fd8'); for (const s of [-1, 1]) g.box(x + s, 0, z + .85, .08, .24, .24, '#2a5f8a'); for (const s of [-.8, 0, .8]) { g.box(x + s, .512, z, .5, .01, .36, pickR(['#ff9ebb', '#9fe6a0', '#ffe27a', '#a8d8ff'])); g.sph(x + s + .33, .54, z + .12, .035, '#e63946', { seg: 6 }); } }
  // cây lì xì
  const bt = new Geo(); bt.cyl(24.5, 0, 45.5, .26, .46, 1.6, '#7a4a2a', { seg: 10 }); for (let k = 0; k < 7; k++) { const a = k * .9; bt.bar(24.5, 1.3 + k * .08, 45.5, 24.5 + Math.cos(a) * 1.5, 2.5 + rnd(.8), 45.5 + Math.sin(a) * 1.3, .09, '#7a4a2a'); } for (let k = 0; k < 60; k++) { const a = rnd(6.283), r = Math.sqrt(rnd()) * 2, y = 2.6 + (1 - r / 2.2) * 1.3 + rnd(-.3, .3); bt.ico(24.5 + Math.cos(a) * r, y, 45.5 + Math.sin(a) * r * .9, rnd(.35, .6), pickR(['#ffd23f', '#ffc21f', '#ffdf6a', '#ffb000']), { jit: .03 }); }
  for (let k = 0; k < 26; k++) { const a = k * 2.4, r = .7 + (k % 5) * .33, x = 24.5 + Math.cos(a) * r, z = 45.5 + Math.sin(a) * r; bt.cyl(x, 1.85, z, .008, .008, .7, '#c1121f', { seg: 4 }); bt.box(x, 1.5, z, .24, .36, .03, '#e01e2a', { ry: a }); bt.box(x, 1.64, z, .1, .1, .036, '#ffd23f', { ry: a }); }
  fader(bt.build(), 22, 42.5, 27, 45); g.tor(24.5, .08, 45.5, .85, .12, '#b0a898', { rx: Math.PI / 2 });
  // ao sen + cầu
  water = new THREE.Mesh(new THREE.PlaneGeometry(10, 7, 20, 14), new THREE.MeshLambertMaterial({ color: '#3f9fc8', transparent: true, opacity: .92 })); water.rotation.x = -Math.PI / 2; water.position.set(37, .06, 46.5); water.receiveShadow = true; scene.add(water);
  for (let k = 0; k < 34; k++) { const e = k < 20 ? [32 + k * .52, k % 2 ? 43 : 50] : [k % 2 ? 32 : 42, 43.3 + (k - 20) * .5]; if ((Math.abs(e[0] - 37) < 1.1 && k < 20) || (e[0] > 37 && e[1] > 43.8)) continue; g.ico(e[0], .06, e[1], rnd(.22, .36), pickR(['#a8a29a', '#8f8a84', '#bdb7ae']), { d: 0, sy: .7 }); }
  for (let k = 0; k < 40; k++) { let x = rnd(32.5, 41.5), z = rnd(43.5, 49.5); if (Math.abs(x - 37) < 1.4 || (x > 37 && z > 43.6)) continue; g.cyl(x, .075, z, .3, .3, .02, pickR(['#3f9b45', '#58b053', '#2f8a4a']), { seg: 10 }); if (k % 3 === 0) { for (let a = 0; a < 7; a++) g.sph(x + Math.cos(a * .9) * .1, .2, z + Math.sin(a * .9) * .1, .08, a % 2 ? '#ff9ebb' : '#ffc4d4', { sy: 1.7, seg: 6 }); g.sph(x, .24, z, .05, '#ffd23f', { seg: 6 }); } }
  for (let k = 0; k < 14; k++) { const z = 43.25 + k * .5; g.box(37, .1, z, 2, .06, .46, k % 2 ? '#c08a4e' : '#b07a40'); } for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const z = 43 + k; if (s > 0 && k > 3) continue; g.cyl(37 + s, 0, z, .05, .06, .75, '#c1121f', { seg: 7 }); g.sph(37 + s, .78, z, .07, '#ffd23f', { seg: 7 }); if (k < (s > 0 ? 3 : 7)) g.box(37 + s, .58, z + .5, .06, .07, 1, '#c1121f'); }
  buildBanca(g, gl); buildGap(g, gl);
  // dây cờ + đèn lồng ngang phố
  for (const [x, z0, len = 3.2] of [[4, 14.4], [13, 14.4], [19.5, 14.4], [27, 14.4], [34, 14.4], [41, 14.4], [7, 27.05, 1.9], [19, 27.05, 1.9], [31, 27.05, 1.9], [39, 27.05, 1.9], [8, 38.4], [21, 38.4], [33, 38.4]]) {
    for (const z of [z0, z0 + len]) if (!'STKlcF'.includes(GRID[Math.floor(z)][Math.floor(x)])) g.cyl(x, 0, z, .05, .06, 3.2, '#6b4226', { seg: 7 }); else g.cyl(x, 0, z, .03, .03, 3.2, '#6b4226', { seg: 5 });
    let py = 3.15, pz = z0; for (let k = 1; k <= 8; k++) { const u = k / 8, z = z0 + u * len, y = 3.15 - Math.sin(u * Math.PI) * .45; g.bar(x, py, pz, x, y, z, .012, '#5a3420'); if (k < 8 && k % 2) g.box(x, y - .24, z, .02, .22, .2, ['#ffd23f', '#e63946', '#3fbf5f'][k % 3]); if (k === 4) lantern(g, gl, x, y - .3, z, .9); py = y; pz = z; }
  }
  if (SNOW) buildNoel();
  Village.build({ THREE, Geo, MAT, GLOW, scene, rnd, pickR, lantern, canvasTex, fader, faders, gl });
  scene.add(...g.pieces(14), ...T1.pieces(14), ...gl.pieces(28, GLOW, false));
  // hào quang đèn lồng
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lanternPos.flatMap(([x, y, z]) => [x, y, z])), 3));
  glowPts = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTex('255,130,50'), size: 3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, color: '#ffb070' })); scene.add(glowPts);
  const sg = new Float32Array(900); for (let i = 0; i < 300; i++) { const a = Math.random() * 6.283, e = Math.random() * 1.3 + .05; sg.set([Math.cos(a) * Math.cos(e) * 120, Math.sin(e) * 120, Math.sin(a) * Math.cos(e) * 120], i * 3); }
  const stg = new THREE.BufferGeometry(); stg.setAttribute('position', new THREE.BufferAttribute(sg, 3)); stars = new THREE.Points(stg, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, color: '#fff8e0', transparent: true, fog: false })); scene.add(stars);
}
/* ---- Sạp bắn cá ông Cường: nhà sàn trên ao sen, bể kính có cá bơi ---- */
function buildBanca(g, gl) {
  for (let k = 0; k < 8; k++) g.box(40, .1, 46.25 + k * .5, 4, .06, .46, k % 2 ? '#c08a4e' : '#b07a40'); // sàn gỗ
  for (const [x, z] of [[42, 46], [42, 48], [42, 50], [40, 50], [38, 50]]) { g.cyl(x, 0, z, .05, .06, .75, '#1f6f9a', { seg: 7 }); g.sph(x, .78, z, .07, '#ffd23f', { seg: 7 }); }
  for (const z of [47, 49]) g.box(42, .58, z, .06, .07, 2, '#1f6f9a'); for (const x of [39, 41]) g.box(x, .58, 50, 2, .07, .06, '#1f6f9a');
  g.box(40, .1, 45, 4, .08, 2, '#8a5a30'); for (const x of [38.12, 41.88]) for (const z of [44.15, 45.85]) g.cyl(x, 0, z, .09, .11, 2.75, '#1f6f9a');
  g.box(40, .18, 45.62, 3.7, .5, .5, '#16608a'); g.box(40, .66, 45.62, 3.8, .07, .6, '#ffd23f'); // quầy
  for (let i = 0; i < 9; i++) g.sph(38.4 + i * .4, .42, 45.9, .13, i % 2 ? '#3fa7d6' : '#8fd8ee', { sz: .3, seg: 8 }); // vảy cá trang trí
  g.box(40, .18, 44.12, 3.7, 2.4, .08, '#0f4a6e'); // vách sau
  for (const x of [38.75, 41.25]) { g.cyl(x, .73, 45.62, .13, .17, .12, '#8a0a14'); g.bar(x, .85, 45.6, x + (x < 40 ? .1 : -.1), 1.2, 45.95, .07, '#e0a93a'); g.sph(x, .88, 45.6, .13, '#c1121f'); } // súng đặt trên quầy
  const r = new Geo(); r.roof(40, 2.65, 45, 5, 2.9, 1.15, '#1c86b8'); r.sph(40, 4.12, 45, .34, '#ff7a2f', { sx: 1.7, seg: 14 }); r.cone(39.2, 3.93, 45, .3, .5, '#ffb04a', { rz: -1.57 }); r.cone(40, 4.38, 45, .16, .32, '#ffb04a', { rz: .4 }); for (const s of [-1, 1]) { r.sph(40.36, 4.2, 45 + s * .26, .085, '#ffffff', { seg: 8 }); r.sph(40.41, 4.21, 45 + s * .31, .045, '#111111', { seg: 6 }); } // cá chép trên nóc
  fader(r.build(), 0, 0, 0, 0);
  for (const x of [38.3, 41.7]) lantern(g, gl, x, 2.2, 46.15, .85);
  scene.add(plane(canvasTex(768, 128, (x) => { const q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#c1121f'); q.addColorStop(1, '#7a0a14'); x.fillStyle = q; x.beginPath(); x.roundRect(4, 4, 760, 120, 26); x.fill(); x.strokeStyle = '#ffd23f'; x.lineWidth = 8; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 62px "Segoe UI",sans-serif'; x.fillStyle = '#ffe27a'; x.strokeStyle = '#4a0508'; x.lineWidth = 9; const s = 'BẮN CÁ ÔNG CƯỜNG'; x.strokeText(s, 384, 68, 700); x.fillText(s, 384, 68, 700); }), 3.3, .55, 40, 2.3, 46.02, false));
  // bể kính sau quầy, cá bơi bên trong
  const tk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.15, .34), new THREE.MeshLambertMaterial({ color: '#6fd0ec', transparent: true, opacity: .38, depthWrite: false })); tk.position.set(40, 1.38, 44.4); scene.add(tk); g.box(40, .72, 44.4, 3.3, .08, .42, '#e0a93a'); g.box(40, 1.94, 44.4, 3.3, .07, .42, '#e0a93a');
  D.tank = [['#ff7a2f', .13], ['#ffd23f', .1], ['#e63946', .11], ['#8dff9a', .09], ['#ffffff', .1]].map(([c, s], i) => { const b = new Geo(); b.sph(0, 0, 0, s, c, { sx: 1.6, sz: .6, seg: 10 }); b.cone(-s * 2, -s * .7, 0, s * .8, s * 1.4, c, { rz: -1.57, seg: 5 }); b.sph(s, s * .25, s * .45, s * .2, '#111111', { seg: 6 }); const m = b.build(MAT, false); m.position.set(40, 1 + i * .17, 44.4); scene.add(m); return m; });
}
/* ---- máy gắp thú bông: tủ kính, càng thép, đống thú bên trong ---- */
function buildGap(g, gl) {
  const x = 42.5, z = 44.5; g.box(x, 0, z, .96, .82, .92, '#c81e3c'); g.box(x, .8, z, 1, .06, .96, '#ffd23f'); g.box(x, 2.02, z, 1, .34, .96, '#c81e3c'); g.box(x, 2.34, z, 1.06, .06, 1.02, '#ffd23f'); g.box(x, .86, z - .44, .96, 1.18, .05, '#7a4ae0');
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(x + a * .46, .84, z + b * .43, .06, 1.2, .06, '#ffd23f');
  g.box(x - .2, .16, z + .47, .4, .34, .03, '#1c0628'); g.box(x - .2, .5, z + .47, .46, .05, .05, '#ffd23f'); g.cyl(x + .24, .82, z + .42, .02, .02, .16, '#e8ecf6', { seg: 6 }); g.sph(x + .24, 1, z + .42, .05, '#ff3b4a', { seg: 8 }); g.cyl(x + .4, .84, z + .4, .05, .05, .04, '#3fe07a', { seg: 8 });
  const C = ['#ff9a3a', '#5ac8ff', '#ff6aa8', '#ffe27a', '#8affc0', '#c88aff', '#ffffff']; for (let i = 0; i < 12; i++) { const a = x - .34 + (i % 4) * .22, b = z - .28 + Math.floor(i / 4) * .24, h = .95 + (i * 7 % 5) * .025, c = C[i % 7]; g.sph(a, h, b, .125, c, { seg: 9 }); g.sph(a, h + .15, b + .02, .09, c, { seg: 8 }); for (const s of [-1, 1]) { g.sph(a + s * .06, h + .23, b, .034, c, { seg: 6 }); g.sph(a + s * .034, h + .165, b + .1, .015, '#111111', { seg: 5 }); } }
  g.box(x, 1.98, z, .9, .03, .05, '#d8dce8'); g.cyl(x + .1, 1.62, z, .012, .012, .36, '#e8ecf6', { seg: 5 }); g.box(x + .1, 1.55, z, .12, .08, .12, '#e8303f'); for (let i = 0; i < 3; i++) { const a = i * 2.094; g.bar(x + .1, 1.57, z, x + .1 + Math.cos(a) * .12, 1.47, z + Math.sin(a) * .12, .022, '#f4f6ff'); g.bar(x + .1 + Math.cos(a) * .12, 1.47, z + Math.sin(a) * .12, x + .1 + Math.cos(a) * .05, 1.36, z + Math.sin(a) * .05, .02, '#f4f6ff'); }
  const k = new THREE.Mesh(new THREE.BoxGeometry(.94, 1.16, .9), new THREE.MeshLambertMaterial({ color: '#d8f4ff', transparent: true, opacity: .2, depthWrite: false })); k.position.set(x, 1.44, z); scene.add(k);
  for (let i = 0; i < 7; i++) gl.sph(x - .42 + i * .14, 2.1, z + .5, .032, i % 2 ? '#ffe27a' : '#ff9ad0', { seg: 6 });
  scene.add(plane(canvasTex(256, 64, (c) => { c.fillStyle = '#7a0a14'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#ffe27a'; c.font = '900 38px "Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GẮP THÚ', 128, 35); }), .8, .2, x, 2.19, z + .505, false));
}
/* ---- Noel: cây thông, hộp quà, đèn màu dọc phố ---- */
function buildNoel() {
  const cx = S.NOEL.tree.x / T, cz = S.NOEL.tree.y / T, t = new Geo(), B = [new Geo(), new Geo(), new Geo()], bulb = (i, x, y, z, r = .07) => B[i % 3].sph(x, y, z, r, ['#ff3b3b', '#ffd23f', '#3fe07a', '#4fb8ff', '#ff7ad9'][i % 5], { seg: 7 });
  t.cyl(cx, 0, cz, .17, .22, .7, '#6b4630');
  for (let k = 0; k < 5; k++) { const i0 = t.p.length, r = 1.4 - k * .25, y = .55 + k * .78; t.cone(cx, y, cz, r, 1.25 - k * .06, k % 2 ? '#1f6b3a' : '#267a44', { seg: 14 }); t.snow(i0, y + .5, .8); for (let a = 0; a < 11 - k; a++) { const q = a / (11 - k) * 6.283 + k * .4; bulb(a + k, cx + Math.cos(q) * r * .93, y + .08, cz + Math.sin(q) * r * .93, .075); if (a % 2) t.sph(cx + Math.cos(q + .25) * r * .7, y + .3, cz + Math.sin(q + .25) * r * .7, .1, ['#e01e2a', '#ffd23f', '#3a8fd8'][(a + k) % 3], { seg: 9 }); } }
  for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .314; t.cone(cx + Math.cos(a) * .17, 5 + Math.sin(a) * .17, cz, .1, .34, '#ffd23f', { rz: a - Math.PI / 2, seg: 4 }); } t.sph(cx, 5.17, cz, .16, '#fff0a0');
  for (let k = 0; k < 9; k++) { const a = k * .7, r = 1.05 + (k % 3) * .22, s = .26 + (k % 3) * .07, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, c = [['#e01e2a', '#ffd23f'], ['#2a9d5f', '#ffffff'], ['#3a63c4', '#ffd23f'], ['#ffffff', '#e01e2a']][k % 4]; t.box(x, 0, z, s, s * .85, s, c[0], { ry: a }); t.box(x, 0, z, s * 1.03, s * .87, s * .22, c[1], { ry: a }); t.box(x, 0, z, s * .22, s * .87, s * 1.03, c[1], { ry: a }); t.sph(x, s * .92, z, s * .16, c[1], { seg: 7 }); }
  fader(t.build(), 0, 0, 0, 0);
  // đèn nháy: dọc hai con đường chính và quanh mái
  let n = 0; const row = (x0, x1, y, z, step = .55) => { for (let x = x0; x <= x1; x += step) bulb(n++, x, y - Math.abs(Math.sin((x - x0) * .8)) * .22, z, .06); };
  row(3.8, 13.2, 2.42, 21.4); row(6.4, 13.6, 2.62, 11.7); row(28.5, 33.4, 1.18, 17.25); row(36.6, 42.4, 1.18, 17.25); row(20, 24, 2.62, 20.3); row(30.4, 40.6, 3.2, 31.4); row(7, 13, 2.95, 43.3); row(22.3, 40.6, .95, 10.95, .75);
  D.xmas = B.map((b) => { const m = b.build(GLOW.clone(), false); scene.add(m); return m; });
  lanternPos.push([cx, 2.2, cz + 1.2, 1]);
}
function glowTex(rgb) { return canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${rgb},.75)`); g.addColorStop(.35, `rgba(${rgb},.28)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }); }
function tree(g, x, z, mai) {
  const c = mai ? ['#ffd23f', '#ffc21f', '#ffe27a', '#f4a300'] : ['#ff9ebb', '#ff7ba3', '#ffc4d4', '#ff5c8a'];
  g.cyl(x, 0, z, .1, .17, .85, '#6b4630', { seg: 8 }); const tips = []; for (let k = 0; k < 6; k++) { const a = k * 1.05 + rnd(.5), r = rnd(.45, .8), y = rnd(1.35, 2.1); g.bar(x, .75 + k * .03, z, x + Math.cos(a) * r, y, z + Math.sin(a) * r, .045, '#6b4630'); tips.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); } tips.push([x, 2.1, z]);
  for (const [tx, ty, tz] of tips) { g.ico(tx, ty, tz, rnd(.3, .42), pickR(c), { jit: .03, sy: .85 }); for (let k = 0; k < 7; k++) g.ico(tx + rnd(-.42, .42), ty + rnd(-.25, .35), tz + rnd(-.42, .42), rnd(.09, .17), pickR(c), { d: 0 }); }
  for (let k = 0; k < 6; k++) g.cyl(x + rnd(-.8, .8), .006, z + rnd(-.8, .8), .05, .05, .01, pickR(c), { seg: 5 });
}
function canopy(g, gl, x, z) { for (const a of [-1, 1]) for (const b of [-1, 1]) { g.cyl(x + a * 3.6, 0, z + b * 3.1, .08, .1, 2.6, '#c1121f'); g.sph(x + a * 3.6, 2.66, z + b * 3.1, .13, '#ffd23f'); lantern(g, gl, x + a * 3.6, 2.2, z + b * 3.1 + .3, .8); } for (const b of [-1, 1]) for (let k = 0; k < 12; k++) g.cone(x - 3.3 + k * .6, 2.2, z + b * 3.1, .16, .3, ['#e63946', '#ffd23f', '#2a9d8f'][k % 3], { rx: Math.PI, seg: 3 }); for (const b of [-1, 1]) g.bar(x - 3.6, 2.5, z + b * 3.1, x + 3.6, 2.5, z + b * 3.1, .015, '#5a3420'); }
function stall(g, gl, x, z, col, fruit) { g.box(x, 0, z, 1.7, .6, .8, '#a8743a'); g.box(x, .6, z, 1.85, .07, .95, '#c08a4e'); for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(x + a * .85, 0, z + b * .42, .035, .035, b < 0 ? 1.9 : 1.6, '#6b4226', { seg: 6 }); for (let k = 0; k < 8; k++) g.box(x - .88 + k * .25, 1.72, z, .25, .05, 1.25, k % 2 ? '#fff3d6' : col, { rx: .28 }); for (let a = 0; a < 3; a++) for (let k = 0; k < 6; k++) g.sph(x - .56 + a * .56 + rnd(-.13, .13), .76 + (k > 3 ? .13 : 0), z + rnd(-.22, .22), .1, fruit[a], { seg: 8 }); }

/* ---- vật động ---- */
const WALKERS = [], LINES = ['Mứt gừng đây bà con!', 'Năm mới vui vẻ nha!', 'Mai vàng nở đẹp quá!', 'Ai bánh chưng hông?', 'Con nhà ai xinh thế!', 'Bao giờ cưới đó con?', 'Lộc xuân đầy nhà!', 'Chợ năm nay đông ghê!'];
const PATHS = [[[2, 15.6], [42, 15.6]], [[41, 16.5], [3, 16.5]], [[2, 27.6], [42, 27.6]], [[42, 28.5], [2, 28.5]], [[2, 39.6], [42, 39.6]], [[15.7, 18], [15.7, 27]], [[41, 40.5], [3, 40.5]], [[-27, 54.6], [20, 54.6]], [[70, 55.4], [24, 55.4]], [[-1.2, 3], [-1.2, 62]], [[45.2, 60], [45.2, 3]], [[106, 33.4], [156, 33.4]], [[133.5, 53], [133.5, 35]], [[21, 81], [21, 103]], [[23.4, 103], [23.4, 82]], [[45.2, 62], [45.2, 103]], [[4, 122.6], [98, 122.6]], [[60, 126.2], [-30, 126.2]], [[122, 115.2], [130, 115.2]]];
const BAN_VE = [];
function buildBanVe() { // ba người bán vé số dạo: đội nón lá, tay cầm xấp vé
  S.XOSO.NGUOI.forEach((ng, i) => {
    const c = makeChar({ skin: i % 3, hair: [3, 2, 0][i], shirt: [0, 1, 2][i], pants: i }, { hat: 'non_la', shirt: 'ao_ba_ba' });
    const xap = new THREE.Group();
    for (let n = -2; n <= 2; n++) { const to = new THREE.Mesh(new THREE.BoxGeometry(.13, .2, .012), new THREE.MeshLambertMaterial({ color: n % 2 ? '#ffd23a' : '#ff7a59' })); to.position.set(n * .05, -.34 - Math.abs(n) * .012, .1 + n * .004); to.rotation.z = -n * .22; xap.add(to); }
    c.userData.armR.add(xap); scene.add(c); BAN_VE.push(c);
  });
}
function banVeTick(dt) {
  const t = Date.now() + (window.gioLech || 0);
  BAN_VE.forEach((c, i) => { const a = S.vsAt(i, t); c.position.set(a.x, 0, a.y); if (!seen(c, a.x, a.y)) return; animChar(c, dt, { moving: true, face: Math.atan2(a.dx, a.dy) }); c.userData.armR.rotation.set(-1.25, 0, 0); });
}
function buildActors() {
  buildBanVe();
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; if (o.userData) o.userData.ry = ry; scene.add(o); return o; };
  D.racers = S.RACERS.map((_, i) => put(makeRacer(i), 23, 0, 4.5 + i)); D.racerX = S.RACERS.map(() => 0);
  D.cocks = [0, 1].map((s) => put(makeRooster(s), 9 + (s ? .9 : -.9), 0, 34, s ? Math.PI : 0));
  D.lion = put(makeLion(), 35.5, .55, 31.5); D.dia = put(makeOngDia(), 22, .7, 19.4);
  D.npc = [put(makeChar({ skin: 1, hair: 0, shirt: 5, pants: 3 }, { shirt: 'vest', acc: 'kinh_ram' }), 31, 0, 19.55), put(makeChar({ skin: 0, hair: 4, shirt: 0, pants: 0 }, { shirt: 'ao_dai_vang', acc: 'quat' }), 38, 0, 19.55),
    put(makeChar({ skin: 0, hair: 0, shirt: 0, pants: 3 }, { shirt: 'ao_dai_do', hat: 'non_la', acc: 'quat' }), 8.5, 0, 21.3), put(makeChar({ skin: 1, hair: 3, shirt: 5, pants: 0 }, { shirt: 'ao_ba_ba', hat: 'khan_dong' }), 21.5, 0, 32.6), put(makeChar({ skin: 0, hair: 1, shirt: 2, pants: 3 }, { shirt: 'ao_dai_rong', hat: 'non_quai_thao' }), 11.6, .42, 42.5), put(makeChar({ skin: 2, hair: 0, shirt: 1, pants: 2 }, { shirt: 'ao_ba_ba', hat: 'non_la' }), 10, 0, 6.55),
    put(makeChar({ skin: 1, hair: 3, shirt: 4, pants: 3 }, { shirt: 'ao_dai_rong', hat: 'khan_dong' }), 35, 0, 60), put(makeChar({ skin: 2, hair: 0, shirt: 2, pants: 2 }, { shirt: 'ao_ba_ba' }), 56.4, 0, 59.4), put(makeChar({ skin: 1, hair: 4, shirt: 3, pants: 0 }, { shirt: 'ao_tu_than', hat: 'non_la' }), 24.4, 0, 59.4),
    put(makeChar({ skin: 1, hair: 3, shirt: 2, pants: 0 }, { shirt: 'vest', acc: 'kinh_ram', hat: 'khan_dong' }), 40, .12, 45), // 9: ông Cường
    put(makeChar({ skin: 2, hair: 4, shirt: 1, pants: 0 }, { shirt: 'ao_ba_ba', hat: 'non_la' }), 3.9, 0, 59.4), // 10: cô Năm hàng xén
    put(makeChar({ skin: 2, hair: 0, shirt: 4, pants: 2 }, { shirt: 'ao_ba_ba', hat: 'khan_dong', acc: 'quat' }), 39.6, 0, 34.75), // 11: chú Bảy tiến lên
    put(makeChar({ skin: 1, hair: 3, shirt: 3, pants: 2 }, { shirt: 'ao_ba_ba' }), 92.4, 0, 42.8)]; // 12: sư thầy
  PATHS.forEach((p, i) => { const c = makeChar({ skin: i % 3, hair: i % 5, shirt: (i * 2) % 6, pants: i % 4 }, { hat: [null, 'non_la', null, 'khan_dong', 'non_la', null, null][i % 7], shirt: ['ao_ba_ba', null, 'ao_dai_do', null, 'ao_tu_than', null, 'ao_dai_vang'][i % 7], acc: ['canh_mai', null, null, 'canh_dao', null, 'quat', null][i % 7] }); scene.add(c); WALKERS.push({ c, p, u: i * .13, to: 1, v: .9 + i * .07, wait: 0, say: '', sayT: 0, next: 4 + i * 5 }); });
  // xúc xắc bầu cua + bát
  const faceT = S.FACES.map((_, i) => new THREE.MeshLambertMaterial({ map: canvasTex(160, 160, (x) => { x.fillStyle = '#fffdf5'; x.fillRect(0, 0, 160, 160); x.strokeStyle = '#d9b26a'; x.lineWidth = 5; x.strokeRect(5, 5, 150, 150); window.drawFace(x, i, 12, 12, 17); }) }));
  D.faceT = faceT; D.dice = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.42, .42, .42), [0, 1, 2, 3, 4, 5].map((k) => faceT[k])); m.castShadow = true; m.position.set(9.3 + i * .7, .9, 8.5); scene.add(m); return m; });
  const bw = new Geo(); bw.sph(0, .1, 0, .85, '#e8f0fa', { sy: .75, seg: 22 }); bw.tor(0, .1, 0, .84, .03, '#3d6fb5', { rx: Math.PI / 2 }); bw.tor(0, .45, 0, .68, .02, '#3d6fb5', { rx: Math.PI / 2 }); bw.cyl(0, .7, 0, .2, .25, .1, '#3d6fb5'); D.bowl = bw.build(); D.bowl.position.set(10, .68, 8.5); D.bowl.scale.setScalar(.6); scene.add(D.bowl);
  // lồng cầu lô tô
  const cg = new THREE.Group(), cb = new Geo(); for (let k = 0; k < 6; k++) cb.tor(0, 0, 0, .55, .014, '#ffd23f', { ry: k * Math.PI / 6 }); cb.tor(0, 0, 0, .55, .02, '#c1121f', { rx: Math.PI / 2 }); for (let k = 0; k < 22; k++) cb.sph(rnd(-.3, .3), rnd(-.35, .05), rnd(-.3, .3), .085, pickR(['#e63946', '#3a8fd8', '#3fbf5f', '#ffd23f', '#fff']), { seg: 8 }); cg.add(cb.build()); cg.position.set(9.2, 1.35, 42.5); scene.add(cg); D.cage = cg;
  const st2 = new Geo(); for (const s of [-1, 1]) st2.bar(9.2 + s * .3, .42, 42.5, 9.2 + s * .62, 1.35, 42.5, .04, '#7a4a24'); scene.add(st2.build());
  // lá bài trên bàn
  D.cardBack = new THREE.MeshLambertMaterial({ color: '#c1121f' }); D.cardFace = {}; D.cards = Array.from({ length: 90 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(.26, .012, .36), D.cardBack); m.visible = false; scene.add(m); return m; });
  // bao lì xì rơi
  const eg = new Geo(); eg.box(0, 0, 0, .34, .5, .04, '#e01e2a'); eg.box(0, .2, 0, .14, .14, .05, '#ffd23f'); eg.box(0, .44, 0, .34, .04, .05, '#ffd23f'); const em = eg.build(); em.geometry.computeBoundingSphere(); D.drops = new THREE.InstancedMesh(em.geometry, MAT, 100); D.drops.count = 0; D.drops.castShadow = true; D.drops.frustumCulled = false; scene.add(D.drops);
  D.dropGlow = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex('255,220,90'), size: 1.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); D.dropGlow.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(300), 3)); D.dropGlow.frustumCulled = false; scene.add(D.dropGlow);
  D.nien = put(makeNien(), 0, 0, 0); D.nien.visible = false; D.nienHit = 0;
  if (SNOW) { const gb = new Geo(); gb.box(0, 0, 0, .42, .36, .42, '#2a9d5f'); gb.box(0, 0, 0, .44, .37, .1, '#e01e2a'); gb.box(0, 0, 0, .1, .37, .44, '#e01e2a'); for (const s of [-1, 1]) gb.sph(s * .08, .42, 0, .08, '#e01e2a', { sy: .6, seg: 8 }); D.gifts = new THREE.InstancedMesh(gb.build().geometry, MAT, 100); D.gifts.count = 0; D.gifts.castShadow = true; D.gifts.frustumCulled = false; scene.add(D.gifts); D.santa = put(makeSanta(), 17.35, 0, 19.3); }
  D.hand = new THREE.PointLight('#ffb060', 0, 8, 1.6); scene.add(D.hand); // đèn lồng kéo quân cầm tay
  for (let i = 0; i < (mobile ? 3 : 5); i++) { const l = new THREE.PointLight('#ff9a4a', 0, 9, 1.6); l.position.set(0, -9, 0); scene.add(l); lights.push({ l, to: null }); }
}
function cardMat(c) { return D.cardFace[c] || (D.cardFace[c] = new THREE.MeshLambertMaterial({ map: canvasTex(52, 72, (x) => { x.fillStyle = '#fffdf5'; x.fillRect(0, 0, 52, 72); const su = Math.floor(c / 13); x.fillStyle = su >= 2 ? '#d62828' : '#151515'; x.textAlign = 'center'; x.font = '900 32px "Segoe UI",sans-serif'; x.fillText(['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][c % 13], 26, 33); x.font = '30px "Segoe UI",sans-serif'; x.fillText(['♠', '♣', '♦', '♥'][su], 26, 64); }) })); }

/* ---- hạt: pháo, pháo giấy, pháo hoa, cánh hoa ---- */
const PN = 2400, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pV = new Float32Array(PN * 3), pL = new Float32Array(PN), pC = new Float32Array(PN * 3), pG = new Float32Array(PN); let pI = 0, pts;
function spark(x, y, z, vx, vy, vz, color, life = 1, grav = 6) { const i = pI = (pI + 1) % PN; pPos.set([x, y, z], i * 3); pV.set([vx, vy, vz], i * 3); COL.set(color); pC.set([COL.r, COL.g, COL.b], i * 3); pL[i] = life; pG[i] = grav; }
const FWC = ['#ffd23f', '#ff4d4d', '#ff9ebb', '#7ee8fa', '#b8ff6a', '#ffffff', '#ff8a3d'], R = Math.random;
function burst(x, y, z, n = 40, sp = 3, cols = FWC, life = .8, grav = 6) { for (let i = 0; i < n; i++) { const a = R() * 6.283, e = Math.acos(R() * 2 - 1), v = sp * (.4 + R() * .6); spark(x, y, z, Math.sin(e) * Math.cos(a) * v, Math.cos(e) * v, Math.sin(e) * Math.sin(a) * v, cols[Math.floor(R() * cols.length)], life * (.6 + R() * .6), grav); } }
const PET = SNOW ? 800 : 240; // cánh hoa rơi, dịp Noel là bông tuyết
function buildParticles() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); g.setAttribute('color', new THREE.BufferAttribute(pCol, 3)); pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .34, map: glowTex('255,255,255'), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); pts.frustumCulled = false; scene.add(pts); pPos.fill(-99);
  const pg = new THREE.BufferGeometry(), a = new Float32Array(PET * 3), c = new Float32Array(PET * 3); for (let i = 0; i < PET; i++) { a.set([R() * 34 - 17, R() * 9, R() * 26 - 13], i * 3); COL.set(SNOW ? '#ffffff' : R() < .5 ? '#ffd23f' : '#ff9ebb'); c.set([COL.r, COL.g, COL.b], i * 3); } pg.setAttribute('position', new THREE.BufferAttribute(a, 3)); pg.setAttribute('color', new THREE.BufferAttribute(c, 3)); D.petals = new THREE.Points(pg, new THREE.PointsMaterial({ size: .13, vertexColors: true })); D.petals.frustumCulled = false; scene.add(D.petals); }
/* ================= THÚ CƯNG, ĐÈN TRỜI ================= */
const pets = new Map(); // mã người -> { g, k, x, z, ry, legs }
function makePet(id) {
  const g = new THREE.Group(), b = new Geo(), legs = [], leg = (x, z, h, r, c) => { const q = new Geo(); q.cyl(0, -h, 0, r, r * .85, h, c, { seg: 7 }); const m = q.build(); m.position.set(x, h, z); g.add(m); legs.push(m); };
  const eyes = (y, z, w, r = .022) => { for (const s of [-1, 1]) b.sph(s * w, y, z, r, '#141010', { seg: 6 }); };
  if (id === 'pet_ga') { b.sph(0, .17, 0, .13, '#ffd84a', { seg: 12 }); b.sph(0, .31, .05, .09, '#ffe173', { seg: 12 }); b.cone(0, .3, .13, .025, .06, '#f08a24', { rx: Math.PI / 2, seg: 6 }); for (const s of [-1, 1]) b.sph(s * .12, .18, -.02, .06, '#f2c230', { sz: 1.3, sy: .7, seg: 8 }); eyes(.33, .125, .045, .013); leg(-.05, 0, .07, .014, '#f08a24'); leg(.05, 0, .07, .014, '#f08a24'); }
  else if (id === 'pet_vit') { const c = '#ffd21a'; b.sph(0, .17, -.02, .17, c, { sz: 1.3, sy: .85, seg: 14 }); b.sph(0, .37, .1, .125, c, { seg: 14 }); b.cone(0, .24, -.24, .06, .12, c, { rx: -1.1, seg: 7 }); b.sph(0, .345, .235, .055, '#ff8a1a', { sx: 1.25, sy: .4, seg: 8 }); for (const s of [-1, 1]) b.sph(s * .155, .2, -.04, .08, '#f2bb00', { sx: .45, sz: 1.4, seg: 8 }); eyes(.4, .2, .055, .019); b.tor(0, .27, .07, .1, .018, '#e01e2a', { rx: 1.35 }); leg(-.06, 0, .05, .02, '#ff8a1a'); leg(.06, 0, .05, .02, '#ff8a1a'); }
  else if (id === 'pet_meo') { const c = '#d9893b', d = '#a85f22'; b.sph(0, .25, -.02, .13, c, { sz: 1.75, seg: 14 }); for (const z of [-.14, -.02, .1]) b.tor(0, .25, z, .125, .014, d); b.sph(0, .39, .23, .12, c, { seg: 14 }); for (const s of [-1, 1]) b.cone(s * .07, .46, .23, .04, .08, d, { seg: 5 }); b.sph(0, .36, .33, .045, '#fff3e0', { seg: 8 }); b.bar(0, .3, -.22, 0, .52, -.34, .025, c); eyes(.41, .335, .05); for (const x of [-.07, .07]) for (const z of [-.14, .13]) leg(x, z, .17, .028, c); }
  else if (id === 'pet_cho') { const c = '#d8a24a', d = '#a87528'; b.sph(0, .31, -.03, .15, c, { sz: 1.8, seg: 14 }); b.sph(0, .47, .25, .135, c, { seg: 14 }); b.sph(0, .43, .37, .07, '#f3dcae', { sz: 1.2, seg: 10 }); b.sph(0, .46, .45, .025, '#1a1210', { seg: 6 }); for (const s of [-1, 1]) b.sph(s * .12, .47, .22, .055, d, { sy: 1.5, sx: .5, seg: 8 }); b.tor(0, .37, .18, .11, .022, '#d3202c', { rx: .5 }); b.bar(0, .38, -.27, 0, .55, -.33, .03, c); eyes(.51, .365, .055); for (const x of [-.08, .08]) for (const z of [-.18, .13]) leg(x, z, .21, .034, c); }
  else if (id === 'pet_heo') { const c = '#f2a7b5', d = '#d97f92'; b.sph(0, .27, -.02, .19, c, { sz: 1.45, seg: 14 }); b.sph(0, .33, .25, .14, c, { seg: 14 }); b.cyl(0, .3, .36, .055, .06, .06, d, { rx: Math.PI / 2, seg: 10 }); for (const s of [-1, 1]) { b.cone(s * .09, .43, .24, .045, .09, d, { seg: 5 }); b.sph(s * .02, .3, .425, .01, '#7a3a48', { seg: 5 }); } eyes(.37, .37, .065, .018); b.tor(0, .33, -.3, .035, .011, d); for (const x of [-.1, .1]) for (const z of [-.15, .14]) leg(x, z, .14, .038, d); }
  else if (id === 'pet_trau') { const c = '#5a5560', d = '#3f3b45'; b.sph(0, .46, -.05, .24, c, { sz: 1.6, seg: 14 }); b.sph(0, .56, .36, .16, c, { sz: 1.15, seg: 14 }); b.sph(0, .5, .51, .1, '#8b8490', { seg: 10 }); for (const s of [-1, 1]) { b.bar(s * .1, .68, .3, s * .26, .76, .22, .028, '#e9dfc8'); b.bar(s * .26, .76, .22, s * .24, .87, .14, .018, '#e9dfc8'); b.sph(s * .19, .59, .28, .06, d, { sx: 1.4, sy: .6, seg: 8 }); } b.bar(0, .55, -.42, 0, .25, -.5, .02, d); eyes(.61, .5, .08); b.tor(0, .47, .22, .17, .025, '#d3202c', { rx: .3 }); for (const x of [-.13, .13]) for (const z of [-.28, .16]) leg(x, z, .3, .055, d); }
  else { const c = '#e0262e', y = '#ffd23f'; b.sph(0, .34, -.05, .17, c, { sz: 1.7, seg: 14 }); for (let i = 0; i < 5; i++) b.sph(0, .5 - i * .012, .1 - i * .1, .05, y, { seg: 7 }); b.sph(0, .52, .28, .19, c, { seg: 16 }); b.box(0, .4, .42, .24, .07, .12, y); for (const s of [-1, 1]) { b.sph(s * .09, .58, .44, .055, '#ffffff', { seg: 10 }); b.sph(s * .09, .58, .49, .025, '#141010', { seg: 6 }); b.cone(s * .14, .66, .24, .05, .12, y, { seg: 6 }); } b.cone(0, .7, .3, .045, .14, y, { seg: 6 }); for (let i = 0; i < 10; i++) { const a = i * .628; b.sph(Math.sin(a) * .2, .5 + Math.cos(a) * .2, .2, .045, i % 2 ? '#ffffff' : y, { seg: 6 }); } b.bar(0, .4, -.32, 0, .66, -.44, .045, y); for (const x of [-.1, .1]) for (const z of [-.2, .14]) leg(x, z, .22, .05, y); }
  g.add(b.build()); g.userData.legs = legs; return g;
}
function dropPet(id) { const p = pets.get(id); if (p) { drop(p.g); pets.delete(id); } }
function petsTick(f, dt, time) {
  const live = new Set();
  for (const q of f.players) {
    const mine = q.id === f.myId, k = (mine ? f.me.equip : q.equip || {}).pet, e = charCache.get(mine ? 'me' : q.id); if (!k || !S.ITEMS[k] || !e) continue; live.add(q.id);
    let p = pets.get(q.id); if (p && p.k !== k) { dropPet(q.id); p = null; }
    const ox = mine ? f.me.x / T : e.x, oz = mine ? f.me.y / T : e.z, ry = e.c.userData.ry; if (ox === null) continue; const wx = ox - Math.sin(ry) * .75 + Math.cos(ry) * .45, wz = oz - Math.cos(ry) * .75 - Math.sin(ry) * .45; // chỗ đứng: sau lưng, lệch sang bên
    if (!p) { p = { g: makePet(k), k, x: wx, z: wz, ry, w: 0 }; scene.add(p.g); pets.set(q.id, p); }
    const d = Math.hypot(ox - p.x, oz - p.z); if (d > 7) { p.x = wx; p.z = wz; } const far = Math.hypot(wx - p.x, wz - p.z), go = d > 1.15 && far > .12, was = [p.x, p.z];
    if (go) { const v = Math.min(far, dt * Math.max(2.2, d * 3.6)); p.x += (wx - p.x) / far * v; p.z += (wz - p.z) / far * v; const a = Math.atan2(p.x - was[0], p.z - was[1]); p.ry += Math.atan2(Math.sin(a - p.ry), Math.cos(a - p.ry)) * ease(10, dt); } else { const a = Math.atan2(ox - p.x, oz - p.z); p.ry += Math.atan2(Math.sin(a - p.ry), Math.cos(a - p.ry)) * ease(3, dt); }
    p.w = lerp(p.w, go ? 1 : 0, ease(9, dt)); p.g.position.set(p.x, Math.abs(Math.sin(time * 11)) * .05 * p.w + (go ? 0 : Math.max(0, Math.sin(time * 1.7 + p.x)) * .012), p.z); p.g.rotation.y = p.ry;
    p.g.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(time * 13 + (i === 0 || i === 3 ? 0 : Math.PI)) * .7 * p.w; }); seen(p.g, p.x, p.z); if (!e.c.visible && !mine) p.g.visible = false;
  }
  for (const id of [...pets.keys()]) if (!live.has(id)) dropPet(id);
}
const lans = []; let lanGeo = null, shells = []; // đèn trời đang bay; pháo hoa chờ bắn
function lansTick(dt, time) {
  for (let i = lans.length - 1; i >= 0; i--) { const l = lans[i]; l.t += dt; if (l.t > 34) { scene.remove(l.m); lans.splice(i, 1); continue; } l.h = 1.2 + Math.min(l.t, 2) * .35 + Math.max(0, l.t - 2) * .5; l.m.position.set(l.x + Math.sin(l.t * .5 + l.p) * .5 + l.t * .05, l.h, l.z + Math.cos(l.t * .4 + l.p) * .4); l.m.rotation.y = l.t * .3; l.m.scale.setScalar(.72 * clamp(l.t * 1.5, .1, 1) * clamp((34 - l.t) / 4, .01, 1)); }
  for (let i = shells.length - 1; i >= 0; i--) if ((shells[i].in -= dt) <= 0) { const s = shells[i]; rockets.push({ x: s.x, z: s.z, y: 0, ty: 6 + R() * 5, c: FWC[Math.floor(R() * FWC.length)] }); shells.splice(i, 1); }
}
let rockets = [], nextRocket = 0;
const flying = []; // pháo đang bay
function throwCracker(from, to, onHit, snow) { flying.push({ from: from.clone(), to: to.clone(), t: 0, onHit, snow }); }

/* ================= VẼ MỖI KHUNG HÌNH ================= */
const DAY = new THREE.Color('#a9dcf2'), DUSK = new THREE.Color('#f2a27a'), NIGHT = new THREE.Color('#141a3e'), TMP = new THREE.Color(), V = new THREE.Vector3();
// ---- xe ---- mũi xe hướng +Z
const SEATS = { xe_dap: [[0, .22, -.08], [0, .26, -.48]], xe_may: [[0, .2, .02], [0, .24, -.42]], xe_hoi: [[-.31, .06, .1], [.31, .06, .1], [-.31, .1, -.62], [.31, .1, -.62]] };
function makeXe(id) {
  const g = new Geo(), wheel = (x, z, r, w) => { g.cyl(x, r - w / 2, z, r, r, w, '#1c1c1f', { rz: Math.PI / 2, seg: 18 }); g.cyl(x, r - w / 2 - .01, z, r * .55, r * .55, w + .02, '#d5dade', { rz: Math.PI / 2, seg: 12 }); };
  if (id === 'xe_may') {
    const c = '#c1121f'; wheel(0, .62, .24, .11); wheel(0, -.62, .24, .11); g.box(0, .28, -.1, .22, .16, .8, c); g.box(0, .44, -.22, .26, .1, .8, '#26211f'); g.box(0, .3, .42, .3, .42, .08, c, { rx: -.25 });
    g.bar(0, .3, .62, 0, .92, .42, .035, '#d5dade'); g.bar(-.28, .92, .4, .28, .92, .4, .025, '#26211f'); g.sph(0, .82, .5, .09, '#fff3c4', { seg: 10 }); g.box(0, .5, -.68, .16, .07, .06, '#ff5a4a');
  } else if (id === 'xe_dap') {
    const c = '#1f7a8c'; for (const z of [.5, -.5]) { g.tor(0, .25, z, .23, .025, '#1c1c1f', { ry: Math.PI / 2 }); g.cyl(0, .23, z, .04, .04, .08, '#d5dade', { rz: Math.PI / 2, seg: 8 }); }
    g.bar(0, .25, -.5, 0, .5, -.18, .025, c); g.bar(0, .25, -.5, 0, .25, -.02, .025, c); g.bar(0, .25, -.02, 0, .52, -.18, .025, c); g.bar(0, .25, -.02, 0, .6, .36, .025, c); g.bar(0, .5, -.18, 0, .6, .36, .025, c); g.bar(0, .25, .5, 0, .78, .34, .025, '#d5dade');
    g.bar(-.22, .78, .33, .22, .78, .33, .02, '#26211f'); g.box(0, .52, -.18, .14, .05, .24, '#26211f'); g.box(0, .48, -.5, .2, .04, .3, '#d5dade');
  } else {
    const c = '#55683f', d = '#3f4e2f'; for (const x of [-.62, .62]) for (const z of [-.82, .84]) wheel(x, z, .25, .16);
    g.box(0, .2, 0, 1.3, .16, 2.6, d); g.box(0, .34, .95, 1.22, .24, .72, c); g.box(0, .34, -1.12, 1.22, .26, .4, c); for (const s of [-1, 1]) g.box(s * .6, .34, -.15, .08, .26, 1.6, c);
    g.box(0, .36, .52, 1.16, .26, .16, '#2a211c'); g.box(0, .58, .56, 1.16, .32, .03, '#cfe8f2', { rx: -.4 }); g.tor(-.31, .66, .4, .11, .018, '#1c1c1f', { rx: -.3 });
    for (const z of [-.22, -.9]) for (const x of [-.31, .31]) { g.box(x, .34, z + .1, .46, .08, .4, '#c9a06a'); g.box(x, .36, z - .1, .46, .42, .08, '#c9a06a', { rx: -.12 }); }
    for (const s of [-1, 1]) { g.sph(s * .44, .45, 1.31, .09, '#fff3c4', { sz: .4, seg: 10 }); g.box(s * .44, .42, -1.32, .2, .08, .03, '#ff4a3a'); } g.box(0, .38, 1.31, .5, .1, .03, '#d5dade');
  }
  return g.build();
}
function dropXe(e) { if (e.v) { scene.remove(e.v); e.v.geometry.dispose(); e.v = null; } }
function sit(c, id, i, x, z, ry) { // đặt nhân vật vào ghế thứ i của xe
  const s = SEATS[id][i], u = c.userData; u.ry = ry; c.rotation.y = ry; c.position.set(x + s[0] * Math.cos(ry) + s[2] * Math.sin(ry), s[1], z - s[0] * Math.sin(ry) + s[2] * Math.cos(ry));
  u.legL.rotation.x = u.legR.rotation.x = -1.35; if (!i) { u.armL.rotation.set(-1.15, 0, .12); u.armR.rotation.set(-1.15, 0, -.12); }
}
function vehicles(f, dt, time) {
  const mine = f.players.find((p) => p.id === f.myId), all = f.players.map((p) => ({ p, e: charCache.get(p.id === f.myId ? 'me' : p.id) })).filter((o) => o.e), used = {};
  for (const { p, e } of all) {
    if (e.v && e.vk !== p.xe) dropXe(e); if (!p.xe || !SEATS[p.xe]) continue;
    const me = p === mine, x = me ? f.me.x / T : e.x, z = me ? f.me.y / T : e.z, go = me ? f.me.moving : p.moving;
    if (!e.v) { e.v = makeXe(p.xe); e.vk = p.xe; scene.add(e.v); burst(x, .4, z, 16, 2, ['#e9dfc8', '#cfc4a8'], .5); }
    const ry = e.c.userData.ry; e.v.position.set(x, go ? Math.abs(Math.sin(time * 16)) * .015 : 0, z); e.v.rotation.y = ry; sit(e.c, p.xe, 0, x, z, ry); used[p.id] = { n: 1, k: p.xe, x, z, ry };
  }
  for (const { p, e } of all) { const c = p.ride && used[p.ride]; if (c && c.n < SEATS[c.k].length) sit(e.c, c.k, c.n++, c.x, c.z, c.ry); }
  if (D.fare && D.fare.ride) { const c = used[f.myId]; D.fare.c.visible = !!c && c.n < SEATS[c.k].length; if (D.fare.c.visible) sit(D.fare.c, c.k, c.n++, c.x, c.z, c.ry); }
}
function getChar(id, look, eq) {
  const k = JSON.stringify([look, eq && [eq.hat, eq.shirt, eq.acc]]); let e = charCache.get(id);
  if (!e || e.k !== k) { const pos = e && e.c.position.clone(), ry = e ? e.c.userData.ry : 0; if (e) { drop(e.c); dropXe(e); } const c = makeChar(look, eq || {}); scene.add(c); if (pos) c.position.copy(pos); c.userData.ry = ry; e = { k, c, x: pos ? pos.x : null, z: pos ? pos.z : null }; charCache.set(id, e); }
  e.seen = true; return e;
}
// đang câu cá (1) hay đốn củi (2): cầm cần câu hoặc rìu
function work(c, act, time, bite) {
  const u = c.userData; if (u.act !== act) { if (u.tool) { c.remove(u.tool); u.tool.geometry.dispose(); u.tool = null; } u.act = act; if (act) { const g = new Geo(); if (act === 1) { g.bar(.2, .7, .3, .25, 1.9, 1.9, .02, '#b9c46a'); g.bar(.25, 1.9, 1.9, .25, .12, 2.5, .005, '#ffffff'); g.sph(.25, .12, 2.5, .08, '#e63946', { seg: 8 }); } else { g.bar(.25, .7, .2, .25, 1.3, .75, .03, '#8a5a30'); g.box(.25, 1.2, .72, .06, .26, .22, '#b8c4cc'); } u.tool = g.build(); c.add(u.tool); } }
  if (!act) return; if (act === 1) { u.armR.rotation.set(-1.3, 0, 0); u.armL.rotation.set(-1.2, .3, 0); u.tool.position.y = bite ? Math.sin(time * 30) * .08 - .1 : Math.sin(time * 2) * .02; } else { const k = Math.abs(Math.sin(time * 4)); u.armR.rotation.set(-1 - k * 1.2, 0, 0); u.tool.rotation.x = -k * .8; u.tool.position.y = k * .5; }
}
function drop(o) { scene.remove(o); o.traverse((m) => { if (m.isMesh && m.geometry !== BLOB_G) m.geometry.dispose(); }); }
// Người khác: máy chủ gửi vị trí khoảng 15 lần một giây. Vẽ trễ 0,13 giây và nối đều giữa hai lần nhận nên đi không giật.
const LAG = .13, ease = (k, dt) => 1 - Math.exp(-k * dt);
function glide(e, x, z) {
  const now = performance.now() / 1000; let b = e.b;
  if (!b || e.x === null || Math.hypot(b[b.length - 1].x - x, b[b.length - 1].z - z) > 8) { e.b = [{ t: now, x, z }]; e.x = x; e.z = z; return; }
  const l = b[b.length - 1]; if (l.x !== x || l.z !== z) { if (now - l.t > .2) b.push({ t: now - .066, x: l.x, z: l.z }); b.push({ t: now, x, z }); }
  const at = now - LAG; while (b.length > 1 && b[1].t <= at) b.shift();
  const k = b.length > 1 ? clamp((at - b[0].t) / (b[1].t - b[0].t), 0, 1) : 0, q = b[1] || b[0]; e.x = lerp(b[0].x, q.x, k); e.z = lerp(b[0].z, q.z, k);
}
function seen(c, x, z) { // ở xa quá thì khỏi vẽ, khỏi cử động; hơi xa thì khỏi đổ bóng (vẫn còn vệt tối dưới chân)
  const d = Math.hypot(x - camT.x, z - camT.z), sh = d < 13; if (c.userData.sh !== sh) { c.userData.sh = sh; c.traverse((o) => { if (o.isMesh && o.geometry !== BLOB_G) { if (o.userData.cs === undefined) o.userData.cs = o.castShadow; o.castShadow = sh && o.userData.cs; } }); }
  return (c.visible = d < (low ? 26 : 36));
}
function frame(f) { // f: { time, dt, me, players, myId, st, sky:{dark,a,c}, celebrate, joined, petals }
  if (!ready) return;
  const { dt, time, st } = f;
  // ---- ánh sáng theo giờ ----
  dark = f.sky.dark; const dusk = clamp(1 - Math.abs(f.sky.a - .3) / .22, 0, 1) * (f.sky.c[0] > 120 ? 1 : .2);
  TMP.copy(DAY).lerp(NIGHT, dark).lerp(DUSK, dusk * .6); const inside = f.joined && f.me.y / T > S.V.ROOM_Y - 2; if (inside) TMP.set('#24130e'); scene.background.copy(TMP); scene.fog.color.copy(TMP);
  sun.intensity = lerp(2.7, .55, dark); sun.color.set(dark > .6 ? '#8fa8ff' : '#fff1d6').lerp(DUSK, dusk * .5); hemi.intensity = lerp(1.75, .95, dark); hemi.color.set('#e8f4ff').lerp(NIGHT, dark * .35); hemi.groundColor.set(dark > .5 ? '#5a4a6a' : '#b8a27a');
  if (inside) { sun.intensity = 1.5; sun.color.set('#ffe2b0'); hemi.intensity = 1.5; hemi.color.set('#fff0d8'); }
  GLOW.color.setScalar(lerp(.95, 1.9, dark)); glowPts.material.opacity = lerp(.05, .85, dark) * (.94 + Math.sin(time * 7) * .06); stars.material.opacity = dark; stars.visible = dark > .05 && !inside; if (stars.visible) { stars.position.copy(camera.position); stars.scale.setScalar(camera.far / 125); }
  // ---- người chơi ----
  for (const e of charCache.values()) e.seen = false;
  const mx = f.me.x / T, mz = f.me.y / T;
  for (const p of f.players) {
    if (p.id === f.myId) continue;
    const e = getChar(p.id, p.look, p.equip); glide(e, p.x / T, p.y / T); e.c.position.set(e.x, 0, e.z); seen(e.c, e.x, e.z);
    const dx = p.x / T - e.x, dz = p.y / T - e.z; animChar(e.c, dt, { moving: p.moving || Math.hypot(dx, dz) > .06, face: Math.hypot(dx, dz) > .06 ? Math.atan2(dx, dz) : DIR[p.dir], emote: p.emote, stun: f.stunned(p.id) }); if (e.jump) { const k = (performance.now() - e.jump) / 550; if (k < 1) hop(e.c, k); else e.jump = 0; } work(e.c, p.act, time);
  }
  if (f.joined) { const e = getChar('me', f.me.look, f.me.equip); if (rideK >= 0) { const c = Nam.cabin(rideK); e.c.position.set(c.x, c.y - 1, c.z); } else e.c.position.set(mx, 0, mz); animChar(e.c, dt, { moving: f.me.moving, face: f.me.face, emote: f.me.emote, stun: f.stunned(f.myId) }); if (e.jump) { const k = (performance.now() - e.jump) / 550; if (k < 1) hop(e.c, k); else e.jump = 0; } work(e.c, f.me.act, time, f.me.bite); }
  D.fare = null; if (f.joined && f.taxi && f.taxi.x !== undefined) { // khách gọi xe: đứng vẫy ở chỗ đón, lên xe thì ngồi ghế sau
    const q = f.taxi, k = q.who.length + q.who.charCodeAt(0), e = D.fare = getChar('khach', { skin: k % 3, hair: k % 5, shirt: k % 6, pants: k % 4 }, { hat: ['non_la', null, 'khan_dong'][k % 3], shirt: ['ao_ba_ba', 'ao_dai_do', null][k % 3] });
    e.ride = q.ph === 'ride'; if (!e.ride) { e.c.position.set(q.x / T, 0, q.y / T); seen(e.c, q.x / T, q.y / T); animChar(e.c, dt, { moving: false, face: Math.atan2(mx - q.x / T, mz - q.y / T), emote: 0 }); }
  }
  for (const [id, e] of charCache) if (!e.seen) { drop(e.c); dropXe(e); charCache.delete(id); }
  vehicles(f, dt, time); petsTick(f, dt, time); lansTick(dt, time);
  banVeTick(dt);
  // ---- khách chợ ----
  for (const w of WALKERS) { const [a, b] = w.p, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w.wait > 0) w.wait -= dt; else { w.u += w.to * w.v * dt / l; if (w.u > 1 || w.u < 0) { w.u = clamp(w.u, 0, 1); w.to *= -1; w.wait = 2; } } w.c.position.set(lerp(a[0], b[0], w.u), 0, lerp(a[1], b[1], w.u)); if (seen(w.c, w.c.position.x, w.c.position.z)) animChar(w.c, dt, { moving: w.wait <= 0, face: Math.atan2((b[0] - a[0]) * w.to, (b[1] - a[1]) * w.to), emote: w.wait > 0 ? 0 : -1 }); w.next -= dt; w.sayT -= dt; if (w.next < 0) { w.next = 14 + R() * 20; w.say = LINES[Math.floor(R() * LINES.length)]; w.sayT = 4; w.wait = 2.4; } }
  D.npc.forEach((c, i) => { if (!seen(c, c.position.x, c.position.z)) return; const y = i === 4 ? .42 : i === 9 ? .12 : 0; animChar(c, dt, { emote: i === 4 && st && st.loto && st.loto.phase === 'call' ? 0 : (i === 2 || i === 9) && (time + i) % 9 < 2 ? 0 : -1, face: 0 }); c.position.y += y; }); if (D.npc[3]) D.npc[3].userData.armR.rotation.x = -1.1 + Math.sin(time * 3) * .25;
  D.lion.position.x = 35.5 + Math.sin(time * .7) * 3; D.lion.rotation.y = Math.cos(time * .7) > 0 ? .9 : -.9; D.lion.position.y = .55 + Math.abs(Math.sin(time * 5)) * .16; D.lion.userData.head.rotation.set(Math.sin(time * 5) * .25, Math.sin(time * 2.4) * .4, 0); D.dia.userData.fan.rotation.z = Math.sin(time * 4) * .35;
  if (st) games(f); Village.tick(f, camT, low);
  // ---- hạt ----
  for (let i = 0; i < PN; i++) { if (pL[i] <= 0) { pPos[i * 3 + 1] = -99; continue; } pL[i] -= dt; const j = i * 3, k = clamp(pL[i] * 2, 0, 1); pV[j + 1] -= pG[i] * dt; const dr = Math.pow(.35, dt); pV[j] *= dr; pV[j + 2] *= dr; pPos[j] += pV[j] * dt; pPos[j + 1] += pV[j + 1] * dt; pPos[j + 2] += pV[j + 2] * dt; if (pPos[j + 1] < .04 && pG[i] > 3) { pPos[j + 1] = .04; pV[j + 1] *= -.35; } pCol[j] = pC[j] * k; pCol[j + 1] = pC[j + 1] * k; pCol[j + 2] = pC[j + 2] * k; }
  pts.geometry.attributes.position.needsUpdate = pts.geometry.attributes.color.needsUpdate = true;
  for (let i = flying.length - 1; i >= 0; i--) { const c = flying[i]; c.t += dt * 2.6; const k = Math.min(1, c.t); V.lerpVectors(c.from, c.to, k); V.y += Math.sin(k * Math.PI) * 1.4; for (let q = c.snow ? 3 : 1; q--;) spark(V.x, V.y, V.z, 0, c.snow ? 0 : .5, 0, c.snow ? '#ffffff' : '#ffb040', .35, 0); if (k >= 1) { burst(c.to.x, c.to.y, c.to.z, 50, c.snow ? 3 : 4, c.snow ? ['#ffffff', '#dff1ff', '#bfe3ff'] : ['#ffd23f', '#ff5a2a', '#fff3d6', '#e01e2a'], .7); if (c.onHit) c.onHit(); flying.splice(i, 1); } }
  D.petals.visible = f.petals && !inside; if (D.petals.visible) { const a = D.petals.geometry.attributes.position; for (let i = 0; i < PET; i++) { let y = a.getY(i) - dt * ((SNOW ? 1.1 : .5) + (i % 7) * .06); a.setX(i, a.getX(i) + Math.sin(time + i) * dt * .5); if (y < 0 || Math.hypot(a.getX(i) + camT.x - camera.position.x, y - camera.position.y, a.getZ(i) + camT.z - camera.position.z) < 3) y = y < 0 ? 9 : 0; a.setY(i, y); } a.needsUpdate = true; D.petals.position.set(camT.x, 0, camT.z); }
  if (f.celebrate && time > nextRocket) { nextRocket = time + .3 + R() * .5; const fw = 12 + R() * 14, sd2 = (R() - .5) * 26; rockets.push({ x: camT.x - Math.sin(yaw) * fw + Math.cos(yaw) * sd2, z: camT.z - Math.cos(yaw) * fw - Math.sin(yaw) * sd2, y: 0, ty: 7 + R() * 7, c: FWC[Math.floor(R() * 7)] }); }
  for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.y += dt * 13; spark(r.x, r.y, r.z, 0, -1, 0, r.c, .4, 0); if (r.y > r.ty) { burst(r.x, r.y, r.z, 110, 9, [r.c, r.c, '#ffffff'], 1.5, 3); if (f.onPop) f.onPop(); rockets.splice(i, 1); } }
  const wp = water.geometry.attributes.position; if (!low) { for (let i = 0; i < wp.count; i++) wp.setZ(i, Math.sin(wp.getX(i) * 2 + time * 1.6) * .02 + Math.cos(wp.getY(i) * 3 + time) * .015); wp.needsUpdate = true; }
  // ---- máy quay ----
  const rc = st && st.race, watch = f.joined && rc && rc.phase !== 'bet' && mx > 21 && mz > 10 && mz < 15.5 && f.me && !f.me.moving && time - stillAt > 1.2; // đứng yên ở khán đài thì máy quay mới chạy theo đoàn đua, đang đi ngang thì vẫn theo người
  watchK = lerp(watchK, watch ? 1 : 0, Math.min(1, dt * 2)); if (watch) { const lead = Math.max(...D.racers.map((o) => o.position.x)); watchX = lerp(watchX, clamp(lead - 2 - mx, -9, 9), Math.min(1, dt * 3)); }
  if (f.joined && f.me.quay && !inside) { if (rideK < 0) rideK = Nam.seat(); const c = Nam.cabin(rideK); rx = c.x; rz = c.z; rideY = lerp(rideY, c.y - .8, ease(5, dt)); } else { rideK = -1; rx = mx; rz = mz; rideY = lerp(rideY, 0, ease(5, dt)); }
  if (f.joined) { orbit = 0; V.set(rx + watchX * watchK, 0, rz - 2.2 * watchK); if (camT.distanceTo(V) > 12) camT.copy(V); camT.lerp(V, ease(7, dt)); } else { orbit += dt * .05; camT.set(22 + Math.sin(orbit) * 9, 0, 20 + Math.cos(orbit * .8) * 8); }
  if (f.celebrate && !D.celeb) { D.celeb = true; pitchTo = .22; } // giao thừa: máy quay tự ngước lên xem pháo hoa
  if (pitchTo !== null) { pitch = lerp(pitch, pitchTo, Math.min(1, dt * 1.5)); if (Math.abs(pitch - pitchTo) < .01) pitchTo = null; }
  // bám sau lưng: chỉ xoay nhẹ (tối đa khoảng 26 độ/giây) khi đi chéo tới trước. Đi ngang hoặc lùi thì không xoay, nếu không giữ A/D là quay vòng tròn; vừa tự xoay tay thì chờ 1,5 giây
  // mức 'lock' (góp ý của hild): luôn ở sau lưng, rẽ ngang cũng xoay theo, đứng lại thì máy quay từ từ về sau lưng
  if (f.joined) {
    faceNow = f.me.face; const lock = follow === 'lock', go = follow && f.me.moving && !watch && time - handAt > 1.5; if (f.me.moving || time - handAt < 1.5) stillAt = time;
    turnV = lerp(turnV, go ? (lock ? (f.me.side || 0) * 1.8 : (f.me.turn || 0) * .9) : 0, ease(4, dt)); yaw += turnV * dt;
    if (lock && !watch && (f.me.ride || time - stillAt > .5) && time - handAt > 1.5) { const d = faceNow + Math.PI - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * ease(3, dt); }
  }
  const Y = f.joined ? yaw : orbit * .6, P2 = f.joined ? pitch : .6, d2 = f.joined ? (inside ? Math.min(dist, 11) : dist) * (1 + watchK * .12) : 17;
  camera.position.set(camT.x + Math.sin(Y) * Math.cos(P2) * d2, rideY + Math.sin(P2) * d2, camT.z + Math.cos(Y) * Math.cos(P2) * d2); camera.lookAt(camT.x, rideY + .7 + Math.max(0, .5 - P2) * 9, camT.z); // góc càng thấp càng nhìn lên trời
  visW = lerp(visW, f.sideW || 0, Math.min(1, dt * 10)); if (Math.abs(visW) > 1) camera.setViewOffset(W, H, visW / 2, 0, W, H); else camera.clearViewOffset(); camera.updateMatrixWorld();
  CUT.cutOn.value = f.joined ? 1 : 0; CUT.cutA.value.copy(camera.position); CUT.cutB.value.set(rx, rideY + .85, rz);
  sun.position.set(camT.x + 7, 16, camT.z + 6); sun.target.position.set(camT.x, 0, camT.z); sun.target.updateMatrixWorld();
  for (const o of faders) { if (!o.mesh.visible) continue; // mái nhà che mất người chơi thì mờ đi
    let hide = false; if (f.joined) { const cx = camera.position, b = o.box || (o.box = (o.mesh.geometry.computeBoundingBox(), o.mesh.geometry.boundingBox)); if (b.min.x < Math.max(mx, cx.x) + 3.3 && b.max.x > Math.min(mx, cx.x) - 3.3 && b.min.z < Math.max(mz, cx.z) + 3.3 && b.max.z > Math.min(mz, cx.z) - 3.3) for (const off of [0, 1.6, 3.2]) for (let k = .06; k < .8 && !hide; k += .04) { const x = lerp(mx + Math.sin(yaw) * off, cx.x, k), z = lerp(mz + Math.cos(yaw) * off, cx.z, k), y = lerp(.8, cx.y, k); hide = x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && y < b.max.y; } }
    o.k = lerp(o.k, hide ? .14 : 1, Math.min(1, dt * 9)); const tr = o.k < .985, mt = o.mesh.material; if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; } mt.opacity = tr ? o.k : 1; // chỉ khi đang mờ mới vẽ kiểu trong suốt cho nhẹ máy
    o.mesh.material.depthWrite = o.k > .6; if (o.link) o.link.material.opacity = o.k;
  }
  // đèn điểm bám theo những lồng đèn gần nhất
  if (dark > .15 && !low) { const near = lanternPos.map((p) => [Math.hypot(p[0] - camT.x, p[2] - camT.z), p]).sort((a, b) => a[0] - b[0]), use = []; for (const [, p] of near) { if (use.length >= lights.length) break; if (use.every((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) > 3)) use.push(p); } for (const L of lights) { if (!use.includes(L.to)) { L.l.intensity -= dt * 40; if (L.l.intensity <= 0) { L.l.intensity = 0; L.to = use.find((p) => !lights.some((q) => q.to === p)) || null; if (L.to) L.l.position.set(L.to[0], L.to[1] + .1, L.to[2] + .2); } } else L.l.intensity = Math.min(14 * dark, L.l.intensity + dt * 40); } } else for (const L of lights) L.l.intensity = 0;
  const hl = !low && dark > .15 ? (f.me.equip.acc === 'den_long' ? { x: mx, z: mz } : f.players.filter((p) => p.equip && p.equip.acc === 'den_long').map((p) => ({ x: p.x / T, z: p.y / T })).sort((a, b) => Math.hypot(a.x - mx, a.z - mz) - Math.hypot(b.x - mx, b.z - mz))[0]) : null; D.hand.intensity = hl ? 16 * dark : 0; if (hl) D.hand.position.set(hl.x + .3, 1.1, hl.z + .3);
  if (mat3D) return; if (!low) renderer.shadowMap.needsUpdate = !(bongN = (bongN + 1) % 2); // bóng đổ vẽ lại cách một khung, mắt không nhận ra mà nhẹ hẳn
  renderer.render(scene, camera);
}
let diceKey = '', diceT = 0, raceWon = -1, lotoWon = -1, dgWon = -1;
// Hai trâu chọi ngoài Đồng lúa: lúc rảnh đứng gầm ghè, vào trận thì húc nhau, lấn theo tiếng hò
let bulls = null, bullPos = 0;
function bullsTick(st, dt, time) {
  const at = S.V.SPOT_GO.dong, x0 = at.x, z0 = at.y - 3.2;
  if (!bulls) bulls = [['#e63946', 1], ['#2f8fe0', -1]].map(([color, face]) => {
    const g = makePet('pet_trau'), b = new Geo(); b.box(0, .66, -.08, .5, .05, .42, color); b.box(0, .34, -.08, .52, .34, .03, color); g.add(b.build());
    g.scale.setScalar(2.3); g.rotation.y = face * Math.PI / 2; scene.add(g); return g;
  });
  const r = st.trau, fight = r && r.ph === 'dau', done = r && r.ph === 'xong';
  bullPos = lerp(bullPos, r && r.ph !== 'nghi' ? r.pos / 100 * 2.4 : 0, Math.min(1, dt * 6));
  bulls.forEach((g, i) => {
    const face = i ? -1 : 1, lost = done && r.win !== i, gap = fight ? 1.25 + Math.abs(Math.sin(time * 7)) * .18 : lost ? 2.6 : done ? 1.5 : 2.1;
    g.position.set(x0 + bullPos - face * gap, done && !lost ? Math.abs(Math.sin(time * 8)) * .35 : 0, z0);
    g.rotation.x = fight ? .12 + Math.sin(time * 14 + i) * .05 : lost ? -.08 : 0;
    g.userData.legs.forEach((l, k) => { l.rotation.x = fight ? Math.sin(time * 14 + i + (k === 0 || k === 3 ? 0 : Math.PI)) * .7 : 0; });
    if (fight && Math.random() < dt * 12) spark(g.position.x - face * .8, .1, z0 + Math.random() - .5, -face * (1 + Math.random()), .8, Math.random() - .5, '#c9a46a', .45, 1);
  });
}
// Thuyền đua ngoài sông: mỗi người một làn, chỉ hiện khi có cuộc đua
let fleet = [], fleetX = [];
const BOAT_COLORS = ['#e63946', '#2f8fe0', '#2fae5f', '#f5a623', '#9b5de5', '#f15bb5'];
let finishPole = null;
function boatsTick(st, dt, time) {
  const r = st.thuyen, list = r ? r.boats : [];
  if (!finishPole) { // cờ đích, chỉ cắm khi có cuộc đua
    const b = new Geo(); for (const z of [66.2, 69.9]) b.cyl(29.7, 0, z, .05, .05, 1.3, '#8a6a48'); for (let k = 0; k < 14; k++) b.box(29.7, 1.14, 66.33 + k * .264, .04, .2, .26, k % 2 ? '#ffffff' : '#d3202c');
    finishPole = b.build(); scene.add(finishPole);
  }
  finishPole.visible = !!r;
  while (fleet.length < list.length) {
    const i = fleet.length, g = new THREE.Group(), b = new Geo(), c = BOAT_COLORS[i % BOAT_COLORS.length];
    b.box(0, .02, 0, 1.3, .2, .48, c); b.box(0, .18, 0, 1.1, .06, .36, '#4a2a14'); for (const s of [-1, 1]) b.cone(s * .65, .05, 0, .24, .45, c, { rz: -s * 1.25, seg: 4 });
    b.cyl(-.1, .2, 0, .13, .16, .3, c, { seg: 8 }); b.sph(-.1, .64, 0, .14, '#f2c49b', { seg: 10 }); b.cone(-.1, .74, 0, .24, .14, '#e8d28a', { seg: 10 }); g.add(b.build());
    const q = new Geo(); q.bar(0, 0, 0, 0, -.34, .46, .025, '#8a6a48'); q.box(0, -.4, .52, .14, .04, .24, '#8a6a48'); const oar = q.build(); oar.position.set(.05, .45, .12); g.add(oar); g.userData.oar = oar;
    scene.add(g); fleet.push(g); fleetX.push(0);
  }
  fleet.forEach((g, i) => {
    const b = list[i]; g.visible = !!b; if (!b) { fleetX[i] = 0; return; }
    const was = fleetX[i]; fleetX[i] = lerp(was, b.x / r.goal, Math.min(1, dt * 6));
    const go = r.ph === 'dua', moved = go && fleetX[i] - was > .0004;
    g.position.set(24.2 + fleetX[i] * 4.6, .05 + Math.sin(time * 3 + i * 1.7) * .025, 66.6 + i * .56);
    g.userData.oar.rotation.x = go ? Math.sin(time * 9 + i) * .5 : 0; g.userData.oar.rotation.y = go ? Math.cos(time * 9 + i) * .6 : 0;
    if (moved && Math.random() < dt * 14) spark(g.position.x - .8, .15, g.position.z, -1 - Math.random(), .5, Math.random() - .5, '#e8f6ff', .5, 2);
  });
}
function games(f) {
  const { st, dt, time } = f;
  bullsTick(st, dt, time); boatsTick(st, dt, time);
  // bầu cua: bát úp lắc, mở ra thấy mặt
  const bc = st.bc; if (bc) {
    const roll = bc.phase === 'roll', res = bc.phase === 'result' && bc.dice;
    D.bowl.position.y = lerp(D.bowl.position.y, res ? 2.6 : .68, Math.min(1, dt * 6)); D.bowl.position.x = 10 + (roll ? Math.sin(time * 42) * .12 : 0) + (res ? 1.4 * clamp((D.bowl.position.y - .68) / 1.9, 0, 1) : 0); D.bowl.rotation.z = roll ? Math.sin(time * 36) * .09 : res ? -.5 : 0; D.bowl.visible = !(res && D.bowl.position.y > 2.5);
    const k = res ? bc.round + '' : ''; if (k && k !== diceKey) { diceT = 0; bc.dice.forEach((v, i) => { D.dice[i].material = [0, 1, 2, 3, 4, 5].map((q) => D.faceT[q === 2 ? v : (v + q + 1) % 6]); }); burst(10, 1, 8.5, 24, 2.4, ['#ffd23f', '#fff3d6'], .6); } diceKey = k; diceT += dt;
    D.dice.forEach((m, i) => { m.visible = !!res; const h = Math.max(0, .5 - diceT) * 2; m.position.y = .89 + Math.abs(Math.sin(h * 6)) * h; m.rotation.set(h * 7, h * 5 + (i - 1) * .2, h * 4); });
  }
  const r = st.race; if (r) { const span = (S.TRACK.x1 - S.TRACK.x0) / T; r.racers.forEach((x, i) => {
    const o = D.racers[i], u = o.userData; D.racerX[i] = Math.abs(D.racerX[i] - x.pos) > .5 ? x.pos : lerp(D.racerX[i], x.pos, Math.min(1, dt * 10)); o.position.x = 23 + D.racerX[i] * span - .6;
    const run = r.phase === 'run' && x.st !== 'stun', sp = x.st === 'boost' ? 22 : 13, s = Math.sin(time * sp + i); u.legs.forEach((l, k) => { l.rotation.z = run ? Math.sin(time * sp + i + (k === 0 || k === 3 ? 0 : Math.PI)) * .8 : 0; }); o.position.y = run ? Math.abs(s) * .1 : 0; o.rotation.set(x.st === 'drunk' ? Math.sin(time * 6) * .25 : 0, x.st === 'back' ? Math.PI : x.st === 'drunk' ? Math.sin(time * 5) * .5 : 0, x.st === 'stun' ? Math.sin(time * 25) * .06 : 0);
    if (run && R() < dt * (x.st === 'boost' ? 40 : 7)) spark(o.position.x - .4, .1, o.position.z, -1 - R(), .6, R() - .5, x.st === 'boost' ? '#ffd23f' : '#8a6238', .4, 1); if (x.st === 'stun' && R() < dt * 8) spark(o.position.x + .3 + Math.cos(time * 8) * .3, 1.2, o.position.z + Math.sin(time * 8) * .3, 0, 0, 0, '#ffe27a', .4, 0); if (r.phase === 'result' && r.winner === i) { o.position.y = Math.abs(Math.sin(time * 7)) * .4; }
  }); if (r.phase === 'result' && raceWon !== r.round) { raceWon = r.round; const o = D.racers[r.winner]; if (o) burst(o.position.x, 1.5, o.position.z, 90, 6, FWC, 1.3, 5); } }
  // bài
  let ci = 0; const card = (x, y, z, c, ry = 0) => { const m = D.cards[ci++]; if (!m) return; m.visible = true; const mat = c === null || c === undefined ? D.cardBack : cardMat(c); if (m.userData.c !== mat) { m.userData.c = mat; m.material = c === null || c === undefined ? D.cardBack : [D.cardFace.e || (D.cardFace.e = new THREE.MeshLambertMaterial({ color: '#fff8ea' })), D.cardFace.e, mat, D.cardBack, D.cardFace.e, D.cardFace.e]; } m.position.set(x, y, z); m.rotation.y = ry; };
  for (const [k, x] of [['xidach', 31], ['cao', 38]]) { const tb = st.cards && st.cards[k]; if (!tb || tb.phase === 'bet') continue; const n = tb.dealer.cards ? tb.dealer.cards.length : tb.dealer.n; for (let i = 0; i < n; i++) card(x + (i - (n - 1) / 2) * .32, .675 + i * .002, 20.45, tb.dealer.cards && tb.dealer.cards[i]); const m = tb.seats.length, per = Math.min(.95, 3.4 / m); tb.seats.forEach((s, a) => { for (let i = 0; i < s.n; i++) card(x + (a - (m - 1) / 2) * per + (i - (s.n - 1) / 2) * Math.min(.17, per / s.n), .675 + i * .006, 21.45, s.cards && s.cards[i]); }); } for (; ci < D.cards.length; ci++) D.cards[ci].visible = false;
  // gà
  const d = st.daga; if (d) D.cocks.forEach((o, s) => { const fgt = d.phase === 'fight', h = d.hit, atk = fgt && h && h.by === s, hurt = fgt && h && h.by !== s && !h.miss, dir = s ? -1 : 1, lose = d.phase === 'result' && d.winner !== s; const gap = fgt ? .62 : 1; let tx = 9 - dir * gap + (atk ? dir * .45 : hurt ? -dir * .25 : 0); o.position.x = lerp(o.position.x, tx, Math.min(1, dt * 14)); o.position.y = atk ? Math.abs(Math.sin(time * 11)) * .5 : fgt ? Math.abs(Math.sin(time * 8 + s)) * .06 : d.phase === 'result' && !lose ? Math.abs(Math.sin(time * 6)) * .3 : 0; o.rotation.set(lose ? 1.4 : 0, s ? Math.PI : 0, atk ? .35 : Math.sin(time * 2 + s) * .04); if (hurt && R() < dt * 40) spark(o.position.x, .6, 34, (R() - .5) * 3, 1.5 + R() * 2, (R() - .5) * 3, s ? '#7fc4e8' : '#f39c12', .8, 4); });
  if (d && d.phase === 'result' && dgWon !== d.round) { dgWon = d.round; burst(9, 1.3, 34, 60, 4, FWC, 1, 5); }
  const lo = st.loto; if (lo) { D.cage.rotation.x += dt * (lo.phase === 'call' ? 5 : .5); if (lo.phase === 'result' && lotoWon !== lo.round) { lotoWon = lo.round; burst(10, 2.4, 43, 120, 6, FWC, 1.6, 4); } }
  // Noel: đèn nháy, ông già Noel
  if (D.xmas) D.xmas.forEach((m, i) => { m.material.color.setScalar(low ? 1.2 : Math.sin(time * 2.6 + i * 2.1) > -.2 ? 1.7 : .35); });
  if (D.santa) { const o = D.santa, run = st.ev && st.ev.kind === 'santa', tx = run ? st.ev.x / T : 17.35, tz = run ? st.ev.y / T : 19.3; o.visible = !!st.noel || !!run; let dx = tx - o.position.x, dz = tz - o.position.z, d = Math.hypot(dx, dz); if (d > 6) { o.position.set(tx, 0, tz); burst(tx, 1, tz, 60, 4, ['#ffffff', '#ffd23f', '#e01e2a'], .9); dx = dz = d = 0; } const k = Math.min(1, dt * 6), y = 0; o.position.x += dx * k; o.position.z += dz * k; animChar(o, dt, { moving: !!run, face: run && d > .05 ? Math.atan2(dx, dz) : run ? null : 0, emote: !run && time % 8 < 3 ? 0 : -1 }); }
  if (D.tank) D.tank.forEach((m, i) => { const v = .35 + i * .06, p = time * v + i * 1.7; m.position.x = 40 + Math.sin(p) * 1.32; m.position.y = 1.02 + i * .17 + Math.sin(time * 1.3 + i) * .04; m.rotation.y = Math.cos(p) > 0 ? 0 : Math.PI; });
  // sự kiện
  const ev = st.ev, gift = !!(ev && ev.kind === 'santa' && D.gifts), dr = ev && ev.drops ? ev.drops : [], IM = gift ? D.gifts : D.drops; if (D.gifts) D.gifts.count = 0; D.drops.count = 0; IM.count = Math.min(100, dr.length); const gp = D.dropGlow.geometry.attributes.position; for (let i = 0; i < 100; i++) { const q = dr[i]; if (!q) { gp.setXYZ(i, 0, -99, 0); continue; } const y = .25 + Math.sin(time * 3 + q[0]) * .1; O3.position.set(q[1] / T, y, q[2] / T); O3.rotation.set(0, time * 2 + q[0], 0); O3.scale.setScalar(q[3] ? 1.5 : 1); O3.updateMatrix(); IM.setMatrixAt(i, O3.matrix); gp.setXYZ(i, q[1] / T, y + .3, q[2] / T); } gp.needsUpdate = IM.instanceMatrix.needsUpdate = true; D.dropGlow.visible = dr.length > 0;
  const n = D.nien; if (ev && ev.kind === 'nien') { const x = ev.x / T, z = ev.y / T; if (!n.visible) { n.visible = true; n.position.set(x, 0, z); burst(x, 2, z, 80, 6, ['#ff5a2a', '#ffd23f'], 1); } const dx = x - n.position.x, dz = z - n.position.z; if (Math.hypot(dx, dz) > .02) { let a = Math.atan2(dx, dz) - n.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); n.rotation.y += a * Math.min(1, dt * 6); } n.position.x += dx * Math.min(1, dt * 8); n.position.z += dz * Math.min(1, dt * 8); D.nienHit = Math.max(0, D.nienHit - dt * 4); n.position.y = Math.abs(Math.sin(time * 6)) * .18; n.rotation.z = Math.sin(time * 40) * .12 * D.nienHit; n.scale.setScalar(1.15 + D.nienHit * .08); n.userData.legs.forEach((l, i) => { l.rotation.x = Math.sin(time * 6 + (i === 0 || i === 3 ? 0 : Math.PI)) * .6; }); } else if (n.visible) { burst(n.position.x, 1.5, n.position.z, 140, 7, FWC, 1.5, 4); n.visible = false; }
}
function charPos(id, h = .9) { const e = charCache.get(id); if (!e) return null; return new THREE.Vector3(e.c.position.x, h, e.c.position.z); }

// Card đồ hoạ chỉ gánh nổi chừng này điểm ảnh: màn 4K hay màn nét vẽ đủ độ phân giải thì vừa giật vừa dễ mất cảnh 3D
const netVua = (w, h, dpr) => Math.min(low ? 1 : Math.min(dpr, mobile ? 1.5 : 2), Math.sqrt((low ? 1.4e6 : mobile ? 1.6e6 : 3.2e6) / Math.max(1, w * h)));
let mat3D = false, bongN = 0;
const World3D = window.World3D = {
  jump(id) { const e = charCache.get(id); if (e) e.jump = performance.now(); },
  init(canvas, opt = {}) {
    mobile = !!opt.mobile;
    { let loi = null; // máy khó tính thì xin cảnh 3D nhẹ dần; màn nét sẵn thì khỏi khử răng cưa, đỡ gấp mấy lần bộ nhớ
      for (const o of [{ antialias: !mobile && !opt.low && (devicePixelRatio || 1) < 1.5, powerPreference: 'high-performance' }, { antialias: false, powerPreference: 'default' }, { antialias: false, powerPreference: 'low-power', precision: 'mediump' }]) { try { renderer = new THREE.WebGLRenderer({ canvas, ...o }); break; } catch (e) { loi = e; } }
      if (!renderer) throw loi; }
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); mat3D = true; window.dispatchEvent(new Event('mat3d')); });
    canvas.addEventListener('webglcontextrestored', () => { mat3D = false; window.dispatchEvent(new Event('co3d')); });
    renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.type = THREE.PCFShadowMap;
    scene = new THREE.Scene(); scene.background = new THREE.Color('#a9dcf2'); scene.fog = new THREE.Fog('#a9dcf2', 32, FAR); camera = new THREE.PerspectiveCamera(42, 1, .5, FAR + 3); // xa hơn màn sương thì khỏi vẽ
    hemi = new THREE.HemisphereLight('#e8f4ff', '#b8a27a', 1.7); sun = new THREE.DirectionalLight('#fff1d6', 2.6); sun.castShadow = true; const s = sun.shadow; s.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); Object.assign(s.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 45 }); s.bias = -.0006; s.normalBias = .03; scene.add(hemi, sun, sun.target);
    buildWorld(); buildActors(); buildParticles(); ready = true; this.setLow(!!opt.low);
    try { renderer.compileAsync(scene, camera).catch(() => { }); } catch { } // dựng sẵn mọi kiểu vật liệu lúc còn ở màn đăng nhập, đi tới khu mới khỏi khựng
  },
  setScale(k) { scale = k; if (renderer) { this.resize(W, H); } }, // độ nét của cảnh 3D, chữ và bảng không đổi
  setLow(v) { low = v; if (!renderer) return; renderer.shadowMap.enabled = !v; sun.castShadow = !v; this.setScale(scale); scene.fog.near = v ? 22 : 32; scene.fog.far = v ? FAR_LOW : FAR; camera.far = scene.fog.far + 3; camera.updateProjectionMatrix(); scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); },
  resize(w, h) { W = w; H = h; if (!renderer) return; renderer.setPixelRatio(netVua(w, h, devicePixelRatio || 1) * scale); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 58 : 42; camera.updateProjectionMatrix(); },
  frame,
  board(a, b) { if (!ready || D.boardTxt === a) return; D.boardTxt = a; const x = D.boardCv.getContext('2d'); x.clearRect(0, 0, 1024, 176); x.textAlign = 'center'; x.fillStyle = '#ffcf9e'; x.font = '800 40px "Segoe UI",sans-serif'; x.fillText(b, 512, 48); x.fillStyle = '#ffd23f'; x.font = '900 96px "Segoe UI",sans-serif'; x.fillText(a, 512, 146, 1000); D.boardTex.needsUpdate = true; },
  // điểm trên bản đồ (px game, cao h đơn vị) → toạ độ màn hình
  project(x, y, h = 0) { V.set(x / T, h, y / T).project(camera); return { x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, vis: V.z < 1 && Math.abs(V.x) < 1.15 && Math.abs(V.y) < 1.2, d: Math.hypot(x / T - camT.x, y / T - camT.z) }; },
  faceOf(id) { const e = charCache.get(id); return e ? e.c.userData.ry : null; },
  basePos(id) { const e = charCache.get(id); return e && e.x !== null ? { x: e.x * T, y: e.z * T } : null; }, // vị trí xe, không tính lệch ghế
  ground(sx, sy) { if (!ready) return null; V.set(sx / W * 2 - 1, 1 - sy / H * 2, .5).unproject(camera).sub(camera.position); if (V.y > -.02) return null; const k = -camera.position.y / V.y; return { x: camera.position.x + V.x * k, y: camera.position.z + V.z * k }; }, // chỗ chạm trên màn hình → điểm trên mặt đất (ô)
  mark(p) { if (!ready) return; if (!D.ring) { D.ring = new THREE.Mesh(new THREE.TorusGeometry(.7, .05, 6, 32), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .95, depthTest: false })); D.ring.rotation.x = -Math.PI / 2; D.ring.renderOrder = 5; scene.add(D.ring); } D.ring.visible = !!p; if (p) D.ring.position.set(p.x, .06, p.y); },
  posOf(id) { const e = charCache.get(id); return e ? { x: e.c.position.x * T, y: e.c.position.z * T } : null; },
  walkers: () => WALKERS.filter((w) => w.sayT > 0).map((w) => ({ x: w.c.position.x * T, y: w.c.position.z * T, say: w.say })),
  racerPos: (i) => ({ x: D.racers[i].position.x * T, y: D.racers[i].position.z * T }), cockPos: (i) => ({ x: D.cocks[i].position.x * T, y: 34 * T }),
  rotate(dx, dy) { pitchTo = null; handAt = performance.now() / 1000; turned -= dx * .006; yaw -= dx * .006; pitch = clamp(pitch + dy * .004, .16, 1.35); }, zoom(k) { dist = clamp(dist * k, 6.5, 22); }, get yaw() { return yaw; }, get turned() { return turned; }, // turned: chỉ tính phần người chơi tự xoay
  setFollow(v) { follow = v; this.resetView(); },
  resetView() { yaw = follow && ready ? faceNow + Math.PI : 0; pitch = follow ? .46 : .74; dist = follow ? (mobile ? 8.5 : 9.5) : mobile ? 11.5 : 13.5; },
  cracker(from, to, cb, snow) { const a = charPos(from), b = to === 'nien' ? V.clone().set(D.nien.position.x, 1.5, D.nien.position.z) : charPos(to, .3); if (a && b) throwCracker(a, b, () => { if (to === 'nien') D.nienHit = 1; if (cb) cb(); }, snow); else if (cb) cb(); },
  burstAt(x, y, h, n, sp) { burst(x / T, h, y / T, n, sp); },
  preview(canvas) { // xem trước nhân vật ở màn vào chợ
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(2); r.setSize(144, 180, false); r.toneMapping = THREE.ACESFilmicToneMapping; const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, .8, .1, 20); c.position.set(0, 1.25, 3.7); c.lookAt(0, .72, 0); s.add(new THREE.HemisphereLight('#ffffff', '#c9b08a', 2)); const l = new THREE.DirectionalLight('#fff1d6', 2.4); l.position.set(2, 4, 4); s.add(l); let ch = null, key = '';
    return { draw(look, eq, dt) { const k = JSON.stringify([look, eq]); if (k !== key) { if (ch) s.remove(ch); ch = makeChar(look, eq); s.add(ch); ch.userData.ry = key ? this.ry : -.4; key = k; } ch.userData.ry += dt * .7; this.ry = ch.userData.ry; animChar(ch, dt, {}); r.render(s, c); }, ry: 0, dispose() { r.dispose(); r.forceContextLoss(); } };
  },
  lantern(x, y, s) { // đèn trời: giấy đỏ cam, sáng trong đêm
    if (!ready) return; if (!lanGeo) { const b = new Geo(); b.cyl(0, 0, 0, .26, .36, .62, '#ff9a3c', { seg: 10 }); b.cyl(0, .6, 0, .3, .26, .06, '#ff6a2a', { seg: 10 }); b.cyl(0, -.05, 0, .2, .24, .06, '#ffe9a8', { seg: 10 }); lanGeo = b.build(GLOW, false).geometry; }
    if (lans.length >= 30) scene.remove(lans.shift().m); const m = new THREE.Mesh(lanGeo, GLOW); scene.add(m); lans.push({ m, x: x / T + .5, z: y / T - .8, t: 0, h: 1, p: R() * 6, s });
  },
  lanterns: () => lans.filter((l) => l.t < 16).map((l) => ({ x: l.m.position.x * T, y: l.m.position.z * T, h: l.h + 1.1, s: l.s, k: clamp((16 - l.t) / 3, 0, 1) })),
  fireworks(x, y) { for (let i = 0; i < 14; i++) shells.push({ in: .2 + i * .42 + R() * .2, x: x / T + (R() - .5) * 9, z: y / T + (R() - .5) * 7 }); },
  village: (m, now) => ready && Village.update(m, now),
  gl: () => renderer.getContext(), get mat() { return mat3D; },
  cpu() { try { const g = renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return !!x && /swiftshader|basic render|llvmpipe|software/i.test(g.getParameter(x.UNMASKED_RENDERER_WEBGL)); } catch { return false; } }, // trình duyệt đang vẽ bằng CPU vì không dùng được card
  stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
};
window.dispatchEvent(new Event('world3d'));
