'use strict';
// Dò tên biến không ai khai báo trong mã trình duyệt (gõ nhầm tên, chú thích nuốt mất dòng khai báo). Chạy: node --expose-internals tools/soat-bien.js
// Dùng bộ đọc cú pháp acorn có sẵn trong Node nên không phải cài thêm gì.
const fs = require('fs'), path = require('path');
const acorn = require('internal/deps/acorn/acorn/dist/acorn');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');
const files = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => 'public/' + m[1]).filter((f) => !/^public\/(https?:|three)/.test(f) && fs.existsSync(path.join(root, f)));
const CO = new Set('window document navigator location localStorage sessionStorage console Math JSON Date Object Array String Number Boolean Map Set WeakMap WeakSet Promise Symbol RegExp Error TypeError Proxy Reflect Intl parseInt parseFloat isNaN isFinite undefined NaN Infinity setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame requestIdleCallback performance fetch WebSocket Image Audio AudioContext webkitAudioContext OfflineAudioContext Path2D Blob File FileReader URL URLSearchParams Uint8Array Uint8ClampedArray Uint16Array Uint32Array Int8Array Int16Array Int32Array Float32Array Float64Array ArrayBuffer DataView TextEncoder TextDecoder crypto addEventListener removeEventListener dispatchEvent innerWidth innerHeight devicePixelRatio matchMedia getComputedStyle screen history alert confirm prompt atob btoa structuredClone queueMicrotask encodeURIComponent decodeURIComponent globalThis self module exports require process CustomEvent Event KeyboardEvent MouseEvent PointerEvent TouchEvent ResizeObserver IntersectionObserver MutationObserver HTMLElement HTMLCanvasElement Element Node NodeList OffscreenCanvas ImageData createImageBitmap DOMMatrix SpeechSynthesisUtterance speechSynthesis visualViewport Notification THREE arguments scrollTo open close caches indexedDB dataLayer firebase __dirname BigInt WebGLRenderingContext WebGL2RenderingContext escape unescape clipboardData ClipboardItem AbortSignal AbortController'.split(' '));
const asts = files.map((f) => ({ f, src: fs.readFileSync(path.join(root, f), 'utf8') })).map((o) => ({ ...o, ast: acorn.parse(o.src, { ecmaVersion: 'latest', sourceType: 'script', locations: true }) }));
const ten = (p, out) => { if (!p) return; if (p.type === 'Identifier') out.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => ten(q.type === 'RestElement' ? q.argument : q.value, out)); else if (p.type === 'ArrayPattern') p.elements.forEach((q) => ten(q, out)); else if (p.type === 'AssignmentPattern') ten(p.left, out); else if (p.type === 'RestElement') ten(p.argument, out); };
const FN = (n) => /Function/.test(n.type);
const kids = (n) => { const out = []; for (const k in n) { if (k === 'loc' || k === 'type') continue; const v = n[k]; if (Array.isArray(v)) v.forEach((q) => q && typeof q.type === 'string' && out.push(q)); else if (v && typeof v.type === 'string') out.push(v); } return out; };
function khai(n, out, top = true) { // tên khai báo trong một khối (var chui ra tới hàm, đủ dùng cho việc dò)
  if (!top && FN(n)) { if (n.type === 'FunctionDeclaration' && n.id) out.add(n.id.name); return; } if (!top && n.type === 'ClassDeclaration') { out.add(n.id.name); return; }
  if (n.type === 'VariableDeclaration') n.declarations.forEach((d) => ten(d.id, out)); if (!top && n.type === 'BlockStatement') { for (const q of kids(n)) if (q.type === 'VariableDeclaration' && q.kind === 'var') khai(q, out, false); return; } kids(n).forEach((q) => { if (!(top === false && /^For/.test(n.type) && q.type === 'VariableDeclaration' && q.kind !== 'var')) khai(q, out, false); });
}
const chung = new Set(CO); for (const { ast } of asts) khai(ast, chung); // khai báo ngoài cùng của tệp nào thì các tệp sau đều thấy
for (const { src } of asts) for (const m of src.matchAll(/\b(?:window|globalThis|self|root)\.([A-Za-z_$][\w$]*)\s*=[^=]/g)) chung.add(m[1]);
let loi = 0; const bao = (f, n) => { loi++; console.log(`${f}:${n.loc.start.line}:${n.loc.start.column + 1} không ai khai báo "${n.name}"`); };
function di(n, sc, f, cha) {
  const co = (x) => { for (let s = sc; s; s = s.up) if (s.ten.has(x)) return true; return chung.has(x); };
  if (n.type === 'Identifier') { if (!co(n.name)) bao(f, n); return; }
  if (FN(n)) { const s = { ten: new Set(['arguments']), up: sc }; if (n.id) s.ten.add(n.id.name); n.params.forEach((p) => ten(p, s.ten)); if (n.body.type === 'BlockStatement') khai(n.body, s.ten); n.params.forEach((p) => dich(p, s, f)); return n.body.type === 'BlockStatement' ? n.body.body.forEach((q) => di(q, s, f)) : di(n.body, s, f); }
  if (n.type === 'BlockStatement' || /^For/.test(n.type) || n.type === 'SwitchStatement') { const s = { ten: new Set(), up: sc }; khai(n, s.ten); if (/^For/.test(n.type)) for (const q of [n.init, n.left]) if (q && q.type === 'VariableDeclaration') khai(q, s.ten); kids(n).forEach((q) => di(q, s, f, n)); return; }
  if (n.type === 'CatchClause') { const s = { ten: new Set(), up: sc }; ten(n.param, s.ten); return di(n.body, s, f); }
  if (n.type === 'MemberExpression') { di(n.object, sc, f); if (n.computed) di(n.property, sc, f); return; }
  if (n.type === 'Property' || n.type === 'PropertyDefinition' || n.type === 'MethodDefinition') { if (n.computed) di(n.key, sc, f); if (n.value) di(n.value, sc, f); return; }
  if (n.type === 'VariableDeclarator') { dich(n.id, sc, f); if (n.init) di(n.init, sc, f); return; }
  if (n.type === 'UnaryExpression' && n.operator === 'typeof' && n.argument.type === 'Identifier') return;
  if (/^(Labeled|Break|Continue)/.test(n.type)) { if (n.body) di(n.body, sc, f); return; }
  if (n.type === 'ObjectPattern' || n.type === 'ArrayPattern' || n.type === 'AssignmentPattern') return dich(n, sc, f, true); kids(n).forEach((q) => di(q, sc, f, n));
}
function dich(p, sc, f, gan) { if (!p) return; if (p.type === 'Identifier') { if (gan) di(p, sc, f); } else if (p.type === 'AssignmentPattern') { dich(p.left, sc, f, gan); di(p.right, sc, f); } else if (p.type === 'ObjectPattern') p.properties.forEach((q) => { if (q.type === 'RestElement') return dich(q.argument, sc, f, gan); if (q.computed) di(q.key, sc, f); dich(q.value, sc, f, gan); }); else if (p.type === 'ArrayPattern') p.elements.forEach((q) => dich(q, sc, f, gan)); else if (p.type === 'RestElement') dich(p.argument, sc, f, gan); else di(p, sc, f); }
for (const { f, ast } of asts) ast.body.forEach((n) => di(n, null, f));
// tệp 3D nạp kiểu module nên không nằm trong danh sách trên (bản 8.25.0 sót một biến ở đây làm người chơi không đi được)
const ba = fs.readdirSync(path.join(root, 'public')).filter((x) => x.endsWith('3d.js')).map((x) => 'public/' + x);
for (const f of ba) { const ast = acorn.parse(fs.readFileSync(path.join(root, f), 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', locations: true }), s = { ten: new Set(), up: null }; for (const n of ast.body) if (n.type === 'ImportDeclaration') n.specifiers.forEach((q) => s.ten.add(q.local.name)); khai(ast, s.ten); for (const n of ast.body) { const d = n.type === 'ExportNamedDeclaration' ? n.declaration : n; if (d && d !== n) { khai({ type: 'Program', body: [d] }, s.ten); } }
  ast.body.forEach((n) => { if (n.type === 'ImportDeclaration') return; const d = /^Export/.test(n.type) ? n.declaration : n; if (d) di(d, s, f); }); }
// mã máy chủ: mỗi tệp một phạm vi riêng
const may = ['server.js', ...['games', 'lib'].flatMap((d) => fs.readdirSync(path.join(root, d)).filter((x) => x.endsWith('.js')).map((x) => d + '/' + x))]; chung.clear(); [...CO, 'Buffer', 'global', 'setImmediate', '__filename'].forEach((x) => chung.add(x));
for (const f of may) { const ast = acorn.parse(fs.readFileSync(path.join(root, f), 'utf8').replace(/^#!.*/, ''), { ecmaVersion: 'latest', sourceType: 'script', locations: true, allowReturnOutsideFunction: true }), s = { ten: new Set(), up: null }; khai(ast, s.ten); ast.body.forEach((n) => di(n, s, f)); }
console.log(`${files.length + may.length} tệp, ${loi} tên lạ`); process.exitCode = loi ? 1 : 0;
