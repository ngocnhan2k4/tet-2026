'use strict';
/* SẠP BẮN CÁ ÔNG CƯỜNG: màn hình bắn cá kiểu máy siêu thị, vẽ bằng canvas 2D. Server giữ tiền và quyết định hạ được hay không
   (games/banca.js); hình cá, nàng tiên cá, súng nằm ở banca-art.js. Ở đây lo đạn, khoá mục tiêu, vũ khí đặc biệt và hiệu ứng. */
const Banca = (() => {
  const C = S.BANCA, W = C.W, H = C.H, BASE = H - 20, TAU = Math.PI * 2;
  const root = $('#banca'), cv = $('#bnCv'), g = cv.getContext('2d'), stage = cv.parentElement;
  const DAU = { no: '💥', set: '⚡', khoan: '🔩', xoay: '🌀', dan: '🎁', quay: '🎡', lien3: '🧨', nap: '🔫', nuot: '🍴', de: '🍼', doi: '💞', mau: '🎨', trong: '🥁' }, tre = new Map(); // tre: con dính vụ nổ sau thì chờ tới lượt mới chìm
  const UPRIGHT = { voi9: 1, ga9: 1, ngua9: 1, cuangoc: 1, suanu: 1, taungam: 1, dedinhmui: 1, trongdong: 1, antiem: 1, sontinh: 1, teu: 1, cuoi: 1, ocmuon: 1, thoivang: 1, kynhong: 1, tiendan: 1, laclongquan: 1, cuabom: 1, cuaphao: 1, kraken: 1, auco: 1, saobien: 1, cutcanh: 1, thachsanh: 1, thienloi: 1, tauma: 1, tam: 1, haicau: 1, giong: 1, changhang: 1, ongtao: 1, natra: 1, trai: 1, ngokhong: 1, thuytinh: 1, chantinh: 1, denlong: 1, cuavua: 1, kimquy: 1, congchua: 1, cocvang: 1, tuongtom: 1, haitac: 1, cua: 1, cuakhoan: 1, ngua: 1, sua: 1, bachtuoc: 1, tienca: 1, thantai: 1, longvuong: 1 }; // quay đầu thì lật ngang, không chổng ngược
  const fish = new Map(); let bullets = [], fx = [], coins = [], parts = [], seats = [], kick = [], angs = [], betOf = [], stacks = [];
  const diem = (n) => Math.floor(n / C.DV + 1e-6), oc = (n) => { const d = diem(n); return d < 1e4 ? d.toLocaleString('vi-VN') : S.short(d); }, ocF = (n) => diem(n).toLocaleString('vi-VN') + ' điểm', xuOC = (n) => (Math.floor(n / C.XU * 100) / 100).toLocaleString('vi-VN'); // trong sạp hiện theo điểm của ông Cường
  let on = false, mine = -1, off = null, bi = Math.max(0, C.BETS.indexOf((+store.get('chotet_diem') || 10) * C.DV)), tia = +store.get('chotet_tia') === 3 ? 3 : 1, auto = false, lockOn = false, lock = null, armed = null, down = false, ang = 0, lastShot = 0, bid = 1, raf = 0, last = 0;
  const won = []; let dan = 0, danB = 0; /* đạn miễn phí còn lại và mức đạn của nó */ let pot = 0, potShown = 0, jp = null, shake = 0, scene = 0, surge = null, banner = null, frozen = 0, back = null, k = 1, dpr = 1, moneyTxt = '', barTxt = '', info = false, mouse = { x: W / 2, y: H / 2 };
  const now = () => Date.now() + (off || 0), sx = (i) => (i + .5) * W / C.SEATS, rnd = (a, b) => a + Math.random() * (b - a);
  const kieu = (i) => { const k = i === mine && ME ? ME.prog.stats.caKieu : seats[i] && seats[i].d; return k && BancaDan.co(k) ? k : 0; };
  const COL = ['#bfefff', '#8dff9a', '#ffe27a', '#ffb04a', '#ff7a5a', '#ff6ad0'];
  const payOf = (f) => (f.mau ? f.mau[0] + '–' + Math.max(...f.mau) : f.nho ? f.nho[f.nho.length - 1][0] + '–' + f.nho[0][0] : f.den ? f.x + '–' + f.den : f.nac ? f.nac[0] + '–' + f.nac[f.nac.length - 1] : f.xs ? f.xs[0] + '–' + f.xs[f.xs.length - 1] : f.x);
  const inView = (p) => p.u >= 0 && p.u <= 1 && p.x > 8 && p.x < W - 8;

  const TALL = { voi9: 1.45, ga9: 1.45, ngua9: 1.3, cuangoc: 1.3, ronglua: 1.35, rongvang: 1.35, duoisao: 1.3, hoanghau: 1.35, longvuong: 1.9, congchua: 1.6, tienca: 1.65, haitac: 1.65, thantai: 1.65, suanu: 1.6, rongbang: 1.4, khunglong: 1.5, taungam: 1.5, dedinhmui: 1.6, quylua: 1.4, voiphao: 1.6, antiem: 1.72, sontinh: 1.72, teu: 1.7, cuoi: 1.72, tiendan: 1.7, laclongquan: 1.9, kraken: 1.32, auco: 1.66, thachsanh: 1.72, thienloi: 1.74, tauma: 1.72, tam: 1.72, giong: 1.78, changhang: 1.72, ongtao: 1.72, natra: 1.7, kylan: 1.42, phuong: 1.5, ngokhong: 1.72, thuytinh: 1.62, chantinh: 1.7 }; // trùm đội mũ cao: tên treo trên đầu, sát mặt nước quá thì đưa xuống chân
  const nameY = (F, y) => { const top = nv ? 98 : 58, up = y - F.r * (TALL[F.id] || 1) - (TALL[F.id] ? 6 : 22); return TALL[F.id] && up < top ? y + F.r * 1.12 + 20 : Math.max(top, up); };
  function drawFish(ctx, id, r, x, y, a, t, alpha = 1, h) { // h: hướng đang xoay dở, 1 nhìn phải, -1 nhìn trái; cá quay đầu thì lật mình từ từ
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); const left = Math.cos(a) < 0; if (h === undefined) h = left ? -1 : 1; else if (Math.abs(h) < .14) h = h < 0 ? -.14 : .14;
    if (UPRIGHT[id]) { ctx.scale(h, 1); ctx.rotate(clamp(Math.atan2(Math.sin(a), Math.abs(Math.cos(a))), -.2, .2)); }
    else { ctx.rotate(a); ctx.scale(1, h); }
    BancaArt.draw(ctx, id, r, t); ctx.restore();
  }

  function nhipBoi(f, p, dt, ice, t) { // bơi nhanh thì quẫy nhanh, trúng đạn thì quẫy mạnh, quay đầu thì lật mình trong chừng một phần ba giây
    const cu = f.cu, F = C.FISH[f.k]; f.cu = p; if (f.tg === undefined) { f.tg = t; f.h = Math.cos(p.ang) < 0 ? -1 : 1; return t; } if (ice) return f.tg;
    const v = cu && dt ? Math.hypot(p.x - cu.x, p.y - cu.y) / dt : 0, tb = (W + F.r * 4.4) / f.d * 1000; f.nh = (f.nh || 1) + (clamp(.5 + .6 * v / tb, .6, 2.1) + f.hurt * 1.4 - (f.nh || 1)) * Math.min(1, dt * 6); f.tg += dt * f.nh;
    const h = Math.cos(p.ang) < 0 ? -1 : 1; f.h += clamp(h - f.h, -dt * 6, dt * 6); return f.tg;
  }

  /* ---------- khung hình ---------- */
  let net = 1, doN = 0, doT = 0; // máy chậm thì vẽ bể bớt nét dần cho đều tay
  function doNhip(dt) { if (document.hidden || !document.hasFocus() || net <= .6 || settings.net !== 'auto') return; doN++; doT += dt; if (doT < 3) return; const fps = doN / doT; doN = doT = 0; if (fps < 45) { net = Math.max(.6, net * (fps < 30 ? .7 : .82)); resize(); } }
  function resize() { const b = stage.getBoundingClientRect(); k = Math.max(.1, Math.min((b.width - 20) / W, (b.height - 20) / H)); const q = settings.low ? 'nhe' : settings.net; dpr = Math.min(Math.max(devicePixelRatio || 1, { dep: 2 }[q] || 1), { nhe: 1, dep: 2.5 }[q] || 1.75, Math.sqrt({ nhe: 1.2e6, dep: 7e6 }[q] || 2.9e6) / Math.sqrt(W * k * H * k)) * (settings.net === 'auto' ? net : 1); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr); g.imageSmoothingQuality = q === 'dep' ? 'high' : q === 'nhe' ? 'low' : 'medium'; if (back && Math.abs(k * dpr / backZ - 1) > .25) { clearTimeout(veLai); veLai = setTimeout(() => { if (on) repaint(); }, 400); } const c = cv.getBoundingClientRect(), v = document.body.style; v.setProperty('--bnTinY', Math.round(c.top + 56 * k + 4) + 'px'); v.setProperty('--bnTinX', Math.round(c.left + 14 * k) + 'px'); /* thông báo nằm ngay dưới biển Ải, không che */ }
  let backZ = 1.5, veLai = 0;
  function paintBack() { backZ = clamp(k * dpr, 1, 3); back = document.createElement('canvas'); back.width = Math.round(W * backZ); back.height = Math.round(H * backZ); const x = back.getContext('2d'); x.scale(backZ, backZ); BancaArt.back(x, W, H, scene); BancaArt.vienToi(x, W, H); }
  const muzzle = (i, a, d = 62) => ({ x: sx(i) + Math.sin(a) * d, y: BASE - Math.cos(a) * d });
  const aimAt = (x, y) => (mine >= 0 ? clamp(Math.atan2(x - sx(mine), Math.max(1, BASE - y)), -1.45, 1.45) : 0);

  /* ---------- bắn ---------- */
  const vi = () => (ME ? Math.min(ME.caXu || 0, ME.money) : 0); // xu chợ đang gửi ở quầy ông Cường
  const broke = (need, t) => { if (vi() >= need) return false; if (t - lastShot > 1200) { lastShot = t; down = auto = false; addFeed('🪙 Hết xu ông Cường rồi, ghé quầy mua thêm nhé!'); Sound.play('miss'); if (info !== 'quay') panel('quay'); else bar(); } return true; };
  function doiTia() { tia = tia === 3 ? 1 : 3; store.set('chotet_tia', tia); Sound.play('click'); if (tia === 3) addFeed('☄️ Bắn chùm ba tia: mỗi lần bắn ra ba viên, tốn ba lần tiền đạn'); bar(); }
  function fire(t) {
    const chum = tia === 3 && (dan > 0 || vi() >= C.BETS[bi] * 3); if (t - lastShot < (chum ? 400 : 165) || !ws || ws.readyState !== 1 || mine < 0) return; const fr = dan > 0, lv = fr ? danB : bi, bet = C.BETS[lv];
    if (!fr && broke(chum ? bet * 3 : bet, t)) return;
    if (bullets.filter((b) => b.own).length >= (chum ? 20 : 22)) return;
    lastShot = t; for (const d of chum ? [0, -.13, .13] : [0]) { // chùm ba tia: ba viên xoè ra, mỗi viên một mức đạn, tính tiền và ăn riêng như bắn thường
      const f2 = dan > 0; if (fr && !f2) break; const id = bid++, a = clamp(ang + d, -1.5, 1.5); sendMsg({ t: 'bn_shot', b: id, a: +a.toFixed(3), bet }); launch(mine, a, lv, id, lock); if (f2) { bullets[bullets.length - 1].fr = 1; dan--; if (!dan) bar(); }
    } if (fr) bar(); Sound.play('ban', 60);
  }
  function launch(i, a, b, id, tgt) { const m = muzzle(i, a); bullets.push({ x: m.x, y: m.y, vx: Math.sin(a) * C.SPEED, vy: -Math.cos(a) * C.SPEED, own: id !== undefined, id, i, b: S.bnBac(b) || 0, t: 0, tgt: tgt == null ? null : tgt }); kick[i] = 1; angs[i] = a; betOf[i] = b; if (bullets.length > 160) bullets.shift(); }
  const day = () => Math.min(1, nang / (C.SKILLS.sieu.cost * C.BETS[bi])); // bình Siêu Pháo đầy tới đâu
  function sieuPhao(x, y) { armed = null; bar(); if (mine < 0 || day() < 1) return; ang = aimAt(x, y); sendMsg({ t: 'bn_skill', k: 'sieu', a: +ang.toFixed(3), bet: C.BETS[bi] }); }
  function arm() { if (day() < 1) return; armed = armed ? null : 'sieu'; Sound.play('click'); bar(); }
  // mưa lì xì
  let mua = null; // { at, ds, xong: Set bao đã lượm }
  function baoVe(T, t) {
    if (!mua) return; const u = T - mua.at; if (u > C.MUA.MS + 3000) { mua = null; return; }
    mua.ds.forEach((b, i) => { if (mua.xong.has(i)) return; const p = S.bnBao(b, u); if (!p) return; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1 + Math.sin(t * 6 + i) * .04, 1); g.shadowColor = 'rgba(255,200,60,.9)'; g.shadowBlur = settings.low ? 0 : 16; g.fillStyle = '#e0202f'; g.beginPath(); g.roundRect(-21, -29, 42, 58, 6); g.fill(); g.shadowBlur = 0; line('#ffd23f', 2.5); g.fillStyle = '#b3121f'; g.beginPath(); g.moveTo(-19, -27); g.lineTo(19, -27); g.quadraticCurveTo(14, -8, 0, -4); g.quadraticCurveTo(-14, -8, -19, -27); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 2, 11, 0, TAU); g.fill(); line('#a4680a', 1.6); g.fillStyle = '#a4680a'; g.font = '900 13px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Lộc', 0, 3); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-16, -22, 5, 44); g.restore(); });
    tag(mua.xong.size >= C.MUA.TRAN ? '🧧 Đủ bao rồi, lộc đầy tay!' : `🧧 Chạm bao lì xì: ${mua.xong.size}/${C.MUA.TRAN}`, W / 2, H - 96, 20, '#ffe27a');
  }
  function chamBao(x, y) { // chạm trúng bao nào thì xin lượm bao đó
    if (!mua || mua.xong.size >= C.MUA.TRAN) return false; const u = now() - mua.at; let best = -1, d = 48; mua.ds.forEach((b, i) => { if (mua.xong.has(i)) return; const p = S.bnBao(b, u); if (!p) return; const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = i; } }); if (best < 0) return false;
    const p = S.bnBao(mua.ds[best], u); mua.xong.add(best); mua.cho = mua.cho || {}; mua.cho[best] = p; spark(p.x, p.y, 14, ['#ff3b4a', '#ffd23f', '#fff3b0'], 260); Sound.play('coin', 40); sendMsg({ t: 'bn_lixi', i: best }); return true;
  }
  // tự bắn biết chọn cá: 0 tự do, 1 cá nhỏ, 2 cá to, 3 cá trong đơn hàng
  const NHAM = ['🎲 Tự do', '🐟 Cá nhỏ', '🦈 Cá to', '📋 Đơn hàng']; let nham = clamp(+store.get('chotet_nham') || 0, 0, 3);
  const ai = () => (ME ? S.bnAi(ME.prog.stats.caAi || 0) : null); // ải hành trình đang làm
  const don = () => { const v = (ME && ME.prog.caDon) || 0; return S.bnDon(ME ? ME.prog.day : '').map((q, i) => Object.assign(q, { co: S.bnDonLa(v, i) })); };
  const biCo = () => (ME && ME.prog.caBi) || 0; let lh = null; // lh: { n, t, ve } chuỗi liên hoàn đang chạy
  function chon(T) { // con vừa ý gần nòng súng nhất
    let can = nham === 3 ? don().filter((q) => q.co < q.n).map((q) => q.k) : null; if (can && !can.length) can = S.bnBingo(ME.prog.day).filter((k, i) => k >= 0 && !(biCo() >> i & 1)); if (can && ai() && ai().k >= 0) can.push(ai().k); // xong đơn thì nhắm loài còn thiếu trên thẻ bingo
    let best = null, d = 1e9; const m = muzzle(mine, 0, 0);
    for (const f of fish.values()) { const F = C.FISH[f.k]; if (F.sp === 'raid' || (nham === 1 && (F.x > 12 || F.sp)) || (nham === 2 && F.x < 20) || (can && !can.includes(f.k))) continue; const p = S.fishPos(f, T); if (!inView(p)) continue; const q = Math.hypot(p.x - m.x, p.y - m.y); if (q < d) { d = q; best = f.i; } } return best;
  }
  function biggest(T) { let best = null, v = 0; for (const f of fish.values()) { const p = S.fishPos(f, T), x = S.bnHe(f, T); if (x > v && inView(p)) { v = x; best = f.i; } } return best; }

  /* ---------- hiệu ứng ---------- */
  function spark(x, y, n, colors, speed, grav = 0, size = 3) { if (settings.low) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(speed * .3, speed); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: grav, c: colors[i % colors.length], r: rnd(size * .5, size), t: 0, life: rnd(.35, .9) }); } if (parts.length > 500) parts.splice(0, parts.length - 500); }
  function boom(x, y, r) { fx.push({ k: 'boom', x, y, r, t: 0 }); spark(x, y, 60, ['#fff6b0', '#ffc52e', '#ff6a2a', '#ffffff'], 460, 260, 5); shake = 1; Sound.play('no', 120); }
  function bolt(x0, y0, x1, y1) { const pts = [[x0, y0]], n = 7; for (let i = 1; i < n; i++) { const q = i / n, w = 22 * Math.sin(q * Math.PI); pts.push([x0 + (x1 - x0) * q + rnd(-w, w), y0 + (y1 - y0) * q + rnd(-w, w)]); } pts.push([x1, y1]); return pts; }
  function weapon(e) {
    const own = e.s === mine, T = now(), where = (id) => { const f = fish.get(id); return f ? S.fishPos(f, T) : null; };
    if (e.k === 'sieu') { fx.push({ k: 'sieu', s: e.s, a: e.a, t: 0 }); angs[e.s] = e.a; kick[e.s] = 1; shake = 1; Sound.play('no', 200); Sound.play('laser', 200); if (own) { shout('Siêu Pháo!'); armed = null; } for (const id of e.ids) { const p = where(id); if (p) spark(p.x, p.y, 22, ['#fff6b0', '#ff9a2a', '#ff4a8a', '#ffffff'], 380); } }
    else if (e.k === 'laser') { fx.push({ k: 'laser', s: e.s, a: e.a, t: 0 }); angs[e.s] = e.a; kick[e.s] = 1; shake = .5; Sound.play('laser', 120); for (const id of e.ids) { const p = where(id); if (p) spark(p.x, p.y, 14, ['#bfffff', '#4ad8ff', '#ffffff'], 260); } }
    else if (e.k === 'bom') { const m = muzzle(e.s, 0); fx.push({ k: 'lob', x0: m.x, y0: m.y, x: e.x, y: e.y, r: C.SKILLS.bom.r, t: 0 }); kick[e.s] = 1; }
    else if (e.k === 'nguloi') { const m = muzzle(e.s, e.a); fx.push({ k: 'rocket', x0: m.x, y0: m.y, x: e.x, y: e.y, t: 0 }); angs[e.s] = e.a; kick[e.s] = 1; Sound.play('laser', 200); }
    else if (e.k === 'xoay') { fx.push({ k: 'swirl', x: e.x, y: e.y, t: 0, in: e.ids.map((id) => [fish.get(id), where(id)]).filter(([f, p]) => f && p).map(([f, p]) => [C.FISH[f.k].id, C.FISH[f.k].r, p.x, p.y]) }); shake = .5; Sound.play('bao', 300); shout('Xoáy nước!'); }
    else if (e.k === 'khoan') { const o = muzzle(e.s, 0, 0), a = Math.atan2(e.x - o.x, o.y - e.y); fx.push({ k: 'drill', s: e.s, a, t: 0 }); angs[e.s] = a; kick[e.s] = 1; shake = .6; Sound.play('laser', 200); Sound.play('dien', 120); shout('Khoan xuyên bể!'); for (const id of e.ids) { const p = where(id); if (p) spark(p.x, p.y, 16, ['#fff4a0', '#ffc21a', '#ffffff'], 280); } }
    else if (e.k === 'no') boom(e.x, e.y, 170);
    else if (e.k === 'lien3') { const N = C.BOM3.NHIP; e.ids.forEach((id, i) => { if (e.lan[i]) tre.set(id, e.lan[i] * N); }); e.pts.forEach(([x, y], i) => setTimeout(() => { if (on) boom(x, y, C.BOM3.R); }, i * N)); fx.push({ k: 'nhay', pts: e.pts, t: 0 }); shout('Nổ liên hoàn!'); }
    else if (e.k === 'vua') { fx.push({ k: 'bolts', gold: true, x: e.x, y: e.y, to: e.ids.map(where).filter(Boolean), t: 0 }); Sound.play('dien', 120); Sound.play('ach', 200); shake = .5; shout('Cá vua!'); }
    else if (e.k === 'set') { fx.push({ k: 'bolts', x: e.x, y: e.y, to: e.ids.map(where).filter(Boolean), t: 0 }); Sound.play('dien', 120); shake = .35; }
  }
  function drip(q) { // trùm nhả ngọc: rơi ngay một món nhỏ
    const f = fish.get(q.f); if (!f) return; const p = S.fishPos(f, now()), x = clamp(p.x, 40, W - 40), y = clamp(p.y, 60, H - 120), own = q.s === mine; f.hurt = 1; won[q.s] = (won[q.s] || 0) + q.win;
    fx.push({ k: 'txt', txt: '+' + oc(q.win), x: x + rnd(-40, 40), y: y - 20, t: 0, z: own ? 22 : 14, c: own ? '#8affd0' : '#cfe8f5' }); spark(x, y, own ? 14 : 5, ['#ffffff', '#8affd0', '#ffd23f'], 240, 160);
    for (let i = 0; i < (own ? 6 : 2); i++) coins.push({ x: x + rnd(-20, 20), y, dx: rnd(-120, 120), dy: rnd(-120, 60), tx: sx(q.s), ty: BASE - 10, t: -i * .03 }); if (own) Sound.play('coin', 60);
  }
  function nac(q) { // cá chép vượt Vũ Môn vừa lên một nấc: ăn tiền mà cá vẫn còn
    const f = fish.get(q.f); if (!f) return; f.n = q.n; f.hurt = 1; if (!on) return; const p = S.fishPos(f, now()), F = C.FISH[f.k], x = clamp(p.x, 40, W - 40), y = clamp(p.y, 60, H - 120), own = q.s === mine; won[q.s] = (won[q.s] || 0) + q.win;
    fx.push({ k: 'txt', txt: '+' + oc(q.win) + '  ×' + q.x, x, y, t: 0, z: own ? 32 : 17, c: own ? '#ffe27a' : '#cfe8f5' }); spark(x, y, 60, ['#ffffff', '#ffe27a', '#8ae8ff'], 380, 200); fx.push({ k: 'swirl', x, y, t: 0, in: [] }); shake = Math.max(shake, .5);
    for (let i = 0; i < (own ? 26 : 8); i++) coins.push({ x: x + rnd(-F.r, F.r) * .5, y: y + rnd(-F.r, F.r) * .5, dx: rnd(-130, 130), dy: rnd(-130, 80), tx: sx(q.s), ty: BASE - 10, t: -i * .022 });
    banner = { a: `🐲 LÊN NẤC ${q.n + 1}, GIỜ LÀ ×${F.nac[q.n]}!`, b: own ? `Bạn ăn ×${q.x}, bắn tiếp đi, nó chưa đi đâu!` : `${seats[q.s] ? seats[q.s].name : 'Bạn cùng bàn'} ăn ×${q.x}. Ai trúng tiếp thì ăn hệ số mới!`, t: 0 }; if (own || q.x >= 20) themNhan(q.s, q.x, q.win, F.name, null); Sound.play(own ? 'win' : 'coin', 60); Sound.play('phao', 300);
  }
  function doi([i, n]) { // đôi sam mất bạn: con còn lại nổi giận, hệ số gấp đôi
    const f = fish.get(i); if (!f) return; f.an = n; f.hurt = 1; if (!on) return; const p = S.fishPos(f, now()), F = C.FISH[f.k]; if (!inView(p)) return;
    spark(p.x, p.y, 26, ['#ff5a7a', '#ffd0dc', '#ffe27a'], 240, 90); fx.push({ k: 'txt', txt: `Mất bạn rồi! ×${S.bnHe(f)}`, x: clamp(p.x, 90, W - 90), y: clamp(p.y - F.r - 26, 60, H - 120), t: 0, z: 19, c: '#ffb0c0' }); Sound.play('ach', 160);
  }
  function an(q) { // cá mập háu đói vừa nuốt một con: con mồi bay vào miệng, hệ số cộng lên
    const f = fish.get(q.f), m = fish.get(q.q), T = now(); fish.delete(q.q); if (lock === q.q) lock = null; if (!f) return; f.an = q.n; f.nhai = 1; if (!on || !m) return; const a = S.fishPos(f, T), b = S.fishPos(m, T), F = C.FISH[f.k], M = C.FISH[m.k];
    fx.push({ k: 'moi', id: M.id, r: M.r, x: b.x, y: b.y, f, t: 0 }, { k: 'txt', txt: `Ngoàm! ×${S.bnHe(f)}`, x: clamp(a.x, 60, W - 60), y: clamp(a.y - F.r - 26, 60, H - 120), t: 0, z: 17, c: '#ffe27a' }); Sound.play('pop', 120);
  }
  function kill(m) {
    const f = fish.get(m.die); if (!f) return; fish.delete(m.die); if (lock === m.die) lock = null; if (!on) return; const p = S.fishPos(f, now()), F = C.FISH[f.k]; if (F.sp === 'raid') { fx.push({ k: 'chim', id: F.id, r: F.r, x: p.x, y: p.y, t: 0 }); return; } const x = clamp(p.x, 40, W - 40), y = clamp(p.y, 60, H - 120), own = m.by === mine;
    if (!(!m.win && fx.some((e) => e.k === 'swirl' && e.t < .1))) fx.push({ k: 'die', id: F.id, r: F.r, x: p.x, y: p.y, ang: p.ang, t: 0, boss: !!F.boss });
    spark(x, y, F.boss ? 70 : Math.min(30, 8 + m.x), ['#fff3b0', '#ffffff', '#ffc52e'], F.boss ? 420 : 220, 180);
    if (own) cho = [x, y]; if (!m.win) return; // con bị nổ lây: tiền đã gộp vào con chính
    won[m.by] = (won[m.by] || 0) + m.win;
    const bang = m.x >= (own ? 10 : 20) || F.boss; if (!bang) fx.push({ k: 'txt', txt: '+' + oc(m.win) + (m.x >= 12 ? '  ×' + m.x : ''), x, y, t: 0, z: own ? 22 + Math.min(20, m.x * .4) : 15, c: own ? '#ffe27a' : '#cfe8f5' });
    const n = Math.min(own ? 34 : 8, 3 + Math.round(m.x * .6)); for (let i = 0; i < n; i++) coins.push({ x: x + rnd(-F.r, F.r) * .5, y: y + rnd(-F.r, F.r) * .5, dx: rnd(-130, 130), dy: rnd(-130, 80), tx: sx(m.by), ty: BASE - 10, t: -i * .022 });
    const st = stacks[m.by] || (stacks[m.by] = []); st.push({ n: clamp(2 + Math.round(Math.sqrt(m.x) * 1.4), 3, 16), amt: m.win, t: 0, gold: m.x >= 20 }); if (st.length > 4) st.shift();
    if (own) Sound.play('coin', 60); if (bang) themNhan(m.by, m.x, m.win, F.name, F.xs && F.xs.includes(m.x) ? F.xs : null);
  }

  function frame(ts) {
    if (!on) return; raf = requestAnimationFrame(frame); if (ts - last >= 0 && ts - last < 11.5) return; doNhip(Math.min(.2, Math.max(0, ts - last) / 1000)); const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; const T = now(), t = ts / 1000, ice = frozen > T;
    // cá đang ở trong bể
    const pos = [], at = new Map(); for (const f of fish.values()) { const p = S.fishPos(f, T); if (p.u > 1.02) { fish.delete(f.i); continue; } if (p.u < 0) continue; const q = [f, p, C.FISH[f.k]]; pos.push(q); at.set(f.i, q); }
    // khoá mục tiêu: súng tự xoay theo con đã chọn
    if (lock !== null) { const q = at.get(lock); if (!(lockOn || (auto && nham)) || !q || !inView(q[1])) lock = null; }
    if (lockOn && lock === null && auto) lock = biggest(T); else if (nham && auto && !lockOn && lock === null) lock = chon(T);
    if (lock !== null) ang = aimAt(at.get(lock)[1].x, at.get(lock)[1].y);
    if ((down || auto) && mine >= 0 && !armed && !window.BT_SOAN) fire(performance.now());
    // đạn bay, dội thành bể, chạm cá
    for (let n = bullets.length - 1; n >= 0; n--) {
      const b = bullets[n]; b.t += dt; if (b.t > (b.own ? 7 : 5)) { bullets.splice(n, 1); continue; }
      let gone = false; for (let q = 0; q < 3 && !gone; q++) { // chia nhỏ bước để không lọt qua cá bé
        const aim = b.tgt !== null ? at.get(b.tgt) : null; if (b.tgt !== null && !aim) b.tgt = null;
        if (aim) { const u = aim[1].x - b.x, v = aim[1].y - b.y, d = Math.hypot(u, v) || 1; b.vx = u / d * C.SPEED; b.vy = v / d * C.SPEED; }
        b.x += b.vx * dt / 3; b.y += b.vy * dt / 3; if (b.x < 5 || b.x > W - 5) { b.vx *= -1; b.x = clamp(b.x, 5, W - 5); } if (b.y < 5 || b.y > H - 5) { b.vy *= -1; b.y = clamp(b.y, 5, H - 5); }
        for (const [f, p, F] of pos) { if (b.tgt !== null && f.i !== b.tgt) continue; if (Math.hypot(p.x - b.x, p.y - b.y) >= F.r * (f.vua ? 1.4 : 1) + 7) continue; gone = true; f.hurt = 1; if (b.own) sendMsg({ t: 'bn_hit', b: b.id, f: f.i }); fx.push({ k: 'net', x: b.x, y: b.y, t: 0, r: 26 + b.b * 6, c: COL[b.b], own: b.own, d: kieu(b.i) }); if (b.own) { Sound.play('luoi', 70); spark(b.x, b.y, 5, [COL[b.b], '#ffffff'], 150); } break; }
      } if (gone) bullets.splice(n, 1);
    }
    // nền
    if (cv.width !== Math.round(W * k * dpr)) resize();
    g.setTransform(k * dpr, 0, 0, k * dpr, 0, 0); shake = Math.max(0, shake - dt * 2.2); if (shake && !settings.low) g.translate(rnd(-9, 9) * shake, rnd(-9, 9) * shake);
    heal(ts); g.fillStyle = '#0b4a72'; g.fillRect(-20, -20, W + 40, H + 40); // nền đặc: hình nền có mất thì cũng không để lại vệt
    g.drawImage(back, 0, 0, W, H);
    BancaArt.ambient(g, W, H, t, dt, !!settings.low, scene);
    if (surge) drawOld();
    // cá: con to vẽ sau cho nổi
    BancaArt.nhe = !!settings.low || net < .7;     pos.sort((a, b) => a[2].r - b[2].r); if (!settings.low && net > .75) for (const [f, p, F] of pos) if (F.sp !== 'raid') BancaArt.bongDo(g, p.x + 5, Math.min(H - 14, p.y + F.r * (F.boss ? 1.25 : 1.15)), F.r * (f.vua ? 1.4 : 1));
    for (const [f, p, F] of pos) {
      f.hurt = Math.max(0, (f.hurt || 0) - dt * 5); if (F.nac) BancaArt.nac = f.n || 0; if (F.mau) { const m = S.bnMau(f, T), con = 1 - Math.max(0, T - (f.m0 || f.b)) / 2600 % 1, c = ['#7dff6a', '#ffb02e', '#ff6ad8', '#ffb02e'][m]; BancaArt.nac = m; if (!f.vua) { g.save(); g.beginPath(); g.arc(p.x, p.y, F.r * 1.28, -Math.PI / 2, -Math.PI / 2 + TAU * con); line('rgba(10,16,40,.55)', 7); line(c, 4); g.restore(); } } if (F.sp === 'doi') BancaArt.ham = f.an ? 1 : 0; else if (F.den) BancaArt.ham = f.nhai = Math.max(0, (f.nhai || 0) - dt * 2.4); const to = F.den ? 1 + .3 * (S.bnHe(f) - F.x) / (F.den - F.x) : 1, j = f.hurt ? rnd(-3, 3) * f.hurt : 0, at2 = nhipBoi(f, p, dt, ice, t);
      if (!settings.low && (F.boss || F.r >= 44) && Math.random() < dt * (F.boss ? 9 : 2.5)) parts.push({ x: p.x - Math.cos(p.ang) * F.r * rnd(.5, 1.1), y: p.y + rnd(-.6, .7) * F.r, vx: rnd(-14, 14), vy: rnd(-46, -18), g: -26, c: F.boss ? ['#fff3b0', '#bff3ff', '#ffffff'][Math.random() * 3 | 0] : '#d8f6ff', r: rnd(1.2, F.boss ? 3.6 : 2.6), t: 0, life: rnd(.7, 1.5) });
      if (F.boss) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .07 + Math.sin(t * 4) * .03; g.fillStyle = '#ffd75e'; g.beginPath(); g.arc(p.x, p.y, F.r * (1.25 + Math.sin(t * 3) * .08), 0, TAU); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      if (f.vua) { g.save(); g.translate(p.x, p.y); g.rotate(t * 1.6); g.beginPath(); g.arc(0, 0, F.r * 1.7, 0, TAU); g.fillStyle = 'rgba(255,205,60,.2)'; g.fill(); g.setLineDash([10, 8]); line('#ffd23f', 3); g.restore(); g.save(); g.translate(p.x, p.y); g.scale(1.4, 1.4); drawFish(g, F.id, F.r, 0, 0, p.ang, at2 + f.i, 1, f.h); g.restore(); tag('👑 VUA', p.x, p.y - F.r * 1.7 - 4, 15, '#ffe27a'); }
      else drawFish(g, F.id, F.r * to, p.x + j, p.y + j, p.ang, at2 + f.i, 1, f.h);
      if (nv && f.k === nv.k && !f.vua) { const y = p.y - F.r - 9 - Math.abs(Math.sin(t * 5)) * 5; g.fillStyle = '#7dff9a'; g.beginPath(); g.moveTo(p.x - 8, y - 9); g.lineTo(p.x + 8, y - 9); g.lineTo(p.x, y + 2); g.closePath(); g.fill(); line('rgba(4,50,26,.8)', 2); } // con đang cần hạ
      if (f.hurt > .25 && !settings.low && !f.vua && F.sp !== 'raid') { g.globalCompositeOperation = 'lighter'; drawFish(g, F.id, F.r, p.x + j, p.y + j, p.ang, at2 + f.i, f.hurt * .55, f.h); g.globalCompositeOperation = 'source-over'; }
      if (ice) { g.fillStyle = 'rgba(190,235,255,.3)'; g.beginPath(); g.ellipse(p.x, p.y, F.r * 1.3, F.r * .95, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(235,250,255,.8)'; g.lineWidth = 2; g.stroke(); }
      if (F.sp === 'raid') continue;
      if (F.boss) tag(`${F.name} ×${F.nac ? S.bnHe(f) : payOf(F)}`, p.x, nameY(F, p.y), 17, '#ffe27a') /* né biển số hũ trên đỉnh bể */; else if (F.x >= 10) tag(F.sp ? `×${F.sp === 'quay' ? '?' : S.bnHe(f, T)} ${DAU[F.sp] || '❄'}` : '×' + (F.xs ? '?' : F.x), p.x, p.y - F.r * to * (F.sp === 'khoan' ? 2.1 : 1) - 12, F.x >= 50 || F.den || F.mau ? 16 : 13, F.x >= 50 || F.den || F.mau ? '#ffe27a' : '#fff');
    }
    BancaArt.nac = BancaArt.ham = 0; if (settings.net === 'dep') BancaArt.anhNang(g, W, H, t); /* lưới nắng phủ cả bể rất tốn, chỉ mức đẹp nhất mới vẽ */ dim(pos, dt, t);
    if (surge) wash(dt, t);
    giaoDau(pos, t);
    if (lock !== null && at.get(lock)) reticle(at.get(lock)[1].x, at.get(lock)[1].y, at.get(lock)[2].r, t);
    // đạn: quả cầu năng lượng kéo đuôi, mức càng cao càng to
    for (const b of bullets) { const a = Math.atan2(b.vy, b.vx), z = 5 + b.b * 1.1, c = COL[b.b]; g.globalAlpha = b.own ? 1 : .55; g.save(); g.translate(b.x, b.y); g.rotate(a); const kd = kieu(b.i); if (kd) { BancaDan.bullet(g, kd, z * .92, t + (b.id || 0) % 7); g.restore(); continue; } g.fillStyle = c + '44'; g.beginPath(); g.ellipse(-z * 2, 0, z * 3, z * .8, 0, 0, TAU); g.fill(); g.fillStyle = c + '88'; g.beginPath(); g.arc(0, 0, z * 1.5, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, 0, z, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(z * .15, 0, z * .5, 0, TAU); g.fill(); if (b.b >= 3) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.rotate(t * 14); g.beginPath(); g.arc(0, 0, z * 1.25, 0, 2); g.stroke(); g.beginPath(); g.arc(0, 0, z * 1.25, 3.1, 5.1); g.stroke(); } g.restore(); } g.globalAlpha = 1;
    baoVe(T, t);
    for (let i = fx.length - 1; i >= 0; i--) { let het = true; try { het = effect(fx[i], dt, t); } catch (err) { console.error('hieu ung ' + fx[i].k, err); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } if (het) fx.splice(i, 1); } // một hiệu ứng hỏng thì bỏ nó, không làm đứng cả bể
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); } g.globalAlpha = 1;
    for (let i = 0; i < C.SEATS; i++) seat(i, t, dt);
    jar(dt, t); baHu(dt, t); if (raid) thanhMau(t, dt); else if (nv) task(t); if (thi) { if (now() > thi.end + 3000) thi = null; else thiBang(); }
    for (let i = coins.length - 1; i >= 0; i--) { const c = coins[i]; c.t += dt; if (c.t < 0) continue; const q = Math.min(1, c.t / .8), e = q * q * q; const x = c.x + c.dx * q * (1 - q) * 3 + (c.tx - c.x) * e, y = c.y + c.dy * q * (1 - q) * 3 + (c.ty - c.y) * e, z = Math.abs(Math.cos(c.t * 13)); coin(x, y, 9, z); if (q >= 1) { coins.splice(i, 1); spark(c.tx, c.ty, 3, ['#ffe27a'], 90); } }
    if ((down || auto) && lock === null && mine >= 0) { const a = muzzle(mine, ang, 80), b = muzzle(mine, ang, 270); g.setLineDash([4, 12]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); line('rgba(255,255,255,.4)', 2.5); g.setLineDash([]); }
    if (armed) { const a = muzzle(mine, aimAt(mouse.x, mouse.y), 60), b = muzzle(mine, aimAt(mouse.x, mouse.y), 1100); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); line('rgba(255,210,90,.4)', C.SKILLS.sieu.wide); tag('Chạm hướng muốn bắn Siêu Pháo', W / 2, 76, 20, '#fff'); }
    if (ice) { const left = (frozen - T) / 1000; g.fillStyle = 'rgba(180,230,255,.13)'; g.fillRect(0, 0, W, H); g.lineWidth = 16; g.strokeStyle = 'rgba(220,245,255,.45)'; g.strokeRect(8, 8, W - 16, H - 16); tag(`❄ ĐÓNG BĂNG ${Math.ceil(left)}s`, W / 2, 104, 26, '#dff6ff'); }
    dayNgoc(dt, t); if (rong) goiRong(dt, t);
    for (let i = 0; i < C.SEATS; i++) if (i !== mine) nhayNhan(i, dt, t); if (mine >= 0) nhayNhan(mine, dt, t);
    bienAi(); if (lh) lienHoan(dt, t); if (banner) warn(dt, t);
    if (jp) burst(dt, t);
    const mt = ME ? ocF(vi()) : ''; if (mt !== moneyTxt) { moneyTxt = mt; $('#bnMoney').textContent = '🪙 ' + mt + ' ＋'; } if (info === 'quay') veQuay(t);
    const pr = ME && ME.prog && ME.prog.stats; if (pr && pr.caVe !== veTxt) { veTxt = pr.caVe; $('#bnVe').textContent = num(veTxt); }
    if (info === 'qua') gifts();
    const bt = armed + '|' + Math.round(day() * 100); if (bt !== barTxt) { barTxt = bt; skills(); }
  }
  const line = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
  function tag(s, x, y, z, c) { g.font = `900 ${z}px "Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, z * .22); g.strokeStyle = 'rgba(50,8,10,.85)'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
  function coin(x, y, r, z) { g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(x, y, r * z + 1.5, r, 0, 0, TAU); g.fill(); line('#a4680a', 1.5); g.fillStyle = '#fff3b0'; g.beginPath(); g.ellipse(x - r * z * .2, y - r * .25, r * z * .35, r * .3, 0, 0, TAU); g.fill(); }
  function reticle(x, y, r, t) { g.save(); g.translate(x, y); g.rotate(t * 2.2); const q = r * (1.12 + Math.sin(t * 8) * .06); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.beginPath(); g.arc(0, 0, q, -.45, .45); line('#ff3b3b', 5); g.beginPath(); g.moveTo(q - 9, 0); g.lineTo(q + 11, 0); line('#ffe27a', 3); } g.restore(); if (mine >= 0) { const m = muzzle(mine, ang, 70); g.setLineDash([3, 10]); g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(x, y); line('rgba(255,90,70,.7)', 3); g.setLineDash([]); } }
  // một hiệu ứng; trả true là xong
  function effect(e, dt, t) {
    e.t += dt;
    if (e.k === 'net') { const q = e.t / .34; if (q >= 1) return true; const r = e.r * (.5 + q * .6); if (e.d) { BancaDan.net(g, e.d, e.x, e.y, r * 1.12, q, t, (1 - q) * (e.own ? 1 : .55)); return false; } g.globalAlpha = (1 - q) * (e.own ? .95 : .5); g.beginPath(); for (let a = 0; a < 8; a++) { const v = a / 8 * TAU; g.moveTo(e.x, e.y); g.lineTo(e.x + Math.cos(v) * r, e.y + Math.sin(v) * r); } for (const z of [.4, .7, 1]) for (let a = 0; a <= 8; a++) { const v = a / 8 * TAU; g[a ? 'lineTo' : 'moveTo'](e.x + Math.cos(v) * r * z, e.y + Math.sin(v) * r * z); } line(e.c || '#fff6d0', 2.4); line('#ffffff', 1); g.globalAlpha = 1; }
    else if (e.k === 'phieu') { const q = e.t / 1.1; if (q >= 1) return true; g.globalAlpha = 1 - q * q; tag(`+${e.v} phiếu`, e.x, e.y - q * 46, e.v >= 20 ? 28 : 21, e.v >= 20 ? '#ffe27a' : '#ffffff'); g.globalAlpha = 1; }
    else if (e.k === 'nhay') { const N = C.BOM3.NHIP / 1000, i = Math.floor(e.t / N), q = e.t / N - i; if (i >= e.pts.length - 1) return true; const [a, b] = [e.pts[i], e.pts[i + 1]]; drawFish(g, 'cuabom', 32, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * 90, 0, t); }
    else if (e.k === 'moi') { const q = e.t / .32; if (q >= 1) return true; const p = S.fishPos(e.f, now()), F = C.FISH[e.f.k], a = e.x + (p.x + Math.cos(p.ang) * F.r * .7 - e.x) * q * q, b = e.y + (p.y - e.y) * q * q; drawFish(g, e.id, e.r * (1 - q * .75), a, b, Math.atan2(p.y - e.y, p.x - e.x), e.t * 3); }
    else if (e.k === 'chim') { const q = e.t / 2.4; if (q >= 1) return true; g.save(); g.translate(e.x + Math.sin(e.t * 22) * 7 * (1 - q), e.y + q * q * 420); g.rotate(Math.sin(e.t * 3) * .08); g.globalAlpha = 1 - q * q; BancaArt.draw(g, e.id, e.r, t); g.restore(); if (Math.random() < .5) spark(e.x + rnd(-150, 150), e.y + rnd(-60, 120), 3, ['#ffffff', '#bff5ff'], 120, -160, 5); } // Thuồng Luồng chìm xuống đáy
    else if (e.k === 'die') { const len = e.boss ? 1.8 : .85, q = e.t / len; if (q >= 1) return true; const s = 1 + Math.sin(Math.min(1, q * 3) * Math.PI) * .25 - Math.max(0, q - .55); g.save(); g.translate(e.x + (e.boss ? rnd(-6, 6) * (1 - q) : 0), e.y - q * 24); g.rotate(e.boss ? Math.sin(e.t * 18) * .12 : q * 7); g.scale(s, s); BancaArt.nac = 3; drawFish(g, e.id, e.r, 0, 0, e.ang, t, Math.min(1, (1 - q) * 2)); BancaArt.nac = 0; g.restore(); if (e.boss && Math.random() < dt * 9) boom(e.x + rnd(-e.r, e.r), e.y + rnd(-e.r, e.r) * .6, e.r); }
    else if (e.k === 'boom') { const q = e.t / .6; if (q >= 1) return true; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - q; g.fillStyle = q < .15 ? '#fffbe0' : '#ff9a2a'; g.beginPath(); g.arc(e.x, e.y, e.r * (.2 + q * .6), 0, TAU); g.fill(); g.beginPath(); g.arc(e.x, e.y, e.r * Math.min(1, q * 1.5), 0, TAU); line('#ffe27a', 12 * (1 - q) + 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    else if (e.k === 'lob') { const q = e.t / .45; if (q >= 1) { boom(e.x, e.y, e.r); return true; } const x = e.x0 + (e.x - e.x0) * q, y = e.y0 + (e.y - e.y0) * q - Math.sin(q * Math.PI) * 110; g.fillStyle = '#23272f'; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); line('#ffd23f', 2.5); spark(x, y - 16, 2, ['#ffe27a', '#ff6a2a'], 80); g.beginPath(); g.arc(e.x, e.y, 20 + Math.sin(e.t * 30) * 5, 0, TAU); line('#ff4a3a', 3); }
    else if (e.k === 'sieu') tiaSieu(e);
    else if (e.k === 'laser') { const q = e.t / .75; if (q >= 1) return true; const a = muzzle(e.s, e.a, 58), b = muzzle(e.s, e.a, 1200), w = C.SKILLS.laser.wide * (q < .12 ? q / .12 : 1 - (q - .12) / .88) * (2.2 + Math.sin(e.t * 60) * .3); g.globalCompositeOperation = 'lighter'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); line('rgba(40,160,255,.35)', w * 2); line('rgba(80,230,255,.75)', w); line('#ffffff', w * .4); g.beginPath(); const z = bolt(a.x, a.y, a.x + Math.sin(e.a) * 620, a.y - Math.cos(e.a) * 620); z.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); line('rgba(200,250,255,.8)', 2); g.fillStyle = '#bff6ff'; g.beginPath(); g.arc(a.x, a.y, w * .8, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }
    else if (e.k === 'drill') { const q = e.t / .65; if (q >= 1) return true; const a = muzzle(e.s, e.a, 58), b = muzzle(e.s, e.a, 58 + q * 1200); g.globalCompositeOperation = 'lighter'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.globalAlpha = 1 - q * q; line('rgba(255,170,30,.45)', 34); line('rgba(255,230,120,.8)', 14); line('#ffffff', 4); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.save(); g.translate(b.x, b.y); g.rotate(e.a); g.beginPath(); g.moveTo(0, -52); g.lineTo(21, 14); g.lineTo(-21, 14); g.closePath(); g.fillStyle = '#ffc21a'; g.fill(); line('#5a3200', 3); for (let y = -30 + (e.t * 260) % 15; y < 10; y += 15) { const w = 21 * (y + 52) / 66; g.beginPath(); g.moveTo(-w, y + 5); g.lineTo(w, y - 5); line('#8a5200', 4); } g.restore(); }
    else if (e.k === 'rocket') { const q = e.t / .32; if (q >= 1) { boom(e.x, e.y, 80); return true; } const x = e.x0 + (e.x - e.x0) * q * q, y = e.y0 + (e.y - e.y0) * q * q; g.save(); g.translate(x, y); g.rotate(Math.atan2(e.x - e.x0, e.y0 - e.y)); for (const s of [-1, 1]) { g.fillStyle = '#c8202c'; g.beginPath(); g.moveTo(s * 7, 8); g.lineTo(s * 17, 24); g.lineTo(s * 7, 20); g.fill(); } g.fillStyle = '#e8eef4'; g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(11, -14, 8, 20); g.lineTo(-8, 20); g.quadraticCurveTo(-11, -14, 0, -30); g.fill(); line('#3a4a5a', 2); g.fillStyle = '#ffd23f'; g.fillRect(-8, 2, 16, 5); g.restore(); spark(x, y, 4, ['#ffe27a', '#ff6a2a', '#ffffff'], 120, 0, 5); }
    else if (e.k === 'swirl') { const q = e.t / 1.1; if (q >= 1) return true; g.save(); g.translate(e.x, e.y); g.globalAlpha = Math.min(1, (1 - q) * 2.5); g.rotate(-t * 9); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.beginPath(); for (let n = 0; n <= 26; n++) { const a = n * .16, r = (200 - n * 7) * (1 - q * .5); g[n ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } line('rgba(120,220,255,.5)', 15); line('rgba(255,255,255,.9)', 4); } g.restore(); for (const [id, r, x, y] of e.in) { const dx = x - e.x, dy = y - e.y, w = q * 5.5, z = Math.max(0, 1 - q * 1.15); drawFish(g, id, r * (.35 + z * .65), e.x + (dx * Math.cos(w) - dy * Math.sin(w)) * z, e.y + (dx * Math.sin(w) + dy * Math.cos(w)) * z, w * 2, t, Math.min(1, z * 2)); } g.globalAlpha = 1; }
    else if (e.k === 'bolts') { if (e.t >= .7) return true; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - e.t / .7; for (const p of e.to) { g.beginPath(); bolt(e.x, e.y, p.x, p.y).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); line(e.gold ? 'rgba(255,190,40,.8)' : 'rgba(90,200,255,.7)', 7); line('#ffffff', 2); } g.fillStyle = e.gold ? '#ffe27a' : '#bff6ff'; g.beginPath(); g.arc(e.x, e.y, 24, 0, TAU); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    else { const q = e.t / 1.5; if (q >= 1) return true; g.globalAlpha = Math.min(1, (1 - q) * 2.5); tag(e.txt, e.x, e.y - 46 * Math.min(1, q * 2), e.z * (1 + Math.max(0, .3 - q) * 1.4), e.c); g.globalAlpha = 1; }
    return false;
  }
  const wonCu = [], mung = []; // linh vật nhảy mừng khi chủ vừa ăn từ ×10
  function seat(i, t, dt) {
    const x = sx(i), s = seats[i], me2 = i === mine; kick[i] = Math.max(0, (kick[i] || 0) - dt * 8);
    const pile = stacks[i] || []; // cột xu mới ăn được
    for (let n = pile.length - 1; n >= 0; n--) { const c = pile[n]; c.t += dt; if (c.t > 7) { pile.splice(n, 1); continue; } const px = x + 36 + n * 13, h = Math.min(c.n, Math.floor(c.t * 30)); g.globalAlpha = Math.min(1, 7 - c.t); for (let j = 0; j < h; j++) { g.fillStyle = c.gold ? '#ffd23f' : '#d9dfe6'; g.beginPath(); g.ellipse(px, H - 6 - j * 4, 6, 2.6, 0, 0, TAU); g.fill(); line(c.gold ? '#a4680a' : '#6b7480', 1); } if (n === pile.length - 1) tag('+' + oc(c.amt), px, H - 12 - h * 4, 11, c.gold ? '#ffe27a' : '#fff'); g.globalAlpha = 1; }
    if (!s) { g.fillStyle = 'rgba(20,10,8,.4)'; g.beginPath(); g.ellipse(x, H, 34, 16, 0, Math.PI, 0); g.fill(); tag(mine >= 0 ? '＋ Ngồi đây' : 'Ghế trống', x, H - 20, 11, '#cfe8f5'); return; }
    const a = me2 ? ang : (angs[i] || 0), b = me2 ? bi : betOf[i] || 0;
    if ((won[i] || 0) - (wonCu[i] || 0) >= 10 * C.BETS[b]) mung[i] = 1; wonCu[i] = won[i] || 0; mung[i] = Math.max(0, (mung[i] || 0) - dt * .5);
    const lv = C.LINH[(me2 && ME ? ME.prog.stats.caLinh : s.l || 0) - 1]; if (lv) { g.save(); g.translate(x + 45, H - 3); g.scale(.44, .44); BancaLinh.draw(g, lv.id, t + i, mung[i]); g.restore(); }
    g.save(); g.translate(x - 47, H - 2); BancaArt.hunter(g, i, me2, t, kick[i]); g.restore();
    g.save(); g.translate(x, BASE); const G = C.QUA[(me2 && ME ? ME.prog.stats.sung : s.g || 0) - 1]; if (G && G.g) BancaSung.draw(g, G.g, me2, kick[i], t, a); else BancaArt.cannon(g, S.bnBac(b), me2, kick[i], t, a); g.restore();
    if (won[i]) tag('+' + oc(won[i]), x - 47, H - 66, 12, '#8dff9a');
    tag(oc(C.BETS[b]), x, H - 4, 14, me2 ? '#ffe27a' : '#fff'); tag((s.may ? '' : C.CAP[(me2 && ME ? ME.prog.stats.caCap : s.c) || 0][2] + ' ') + (me2 ? 'BẠN' : s.name), x - 47, H - 52, me2 ? 13 : 12, me2 ? '#ffe27a' : '#dff1ff');
  }
  // cá đèn lồng tới thì bể tối lại, chỉ sáng quanh chiếc đèn
  let dusk = 0;
  function dim(pos, dt, t) {
    const q = pos.find((e) => e[2].id === 'denlong' && inView(e[1])); dusk = clamp(dusk + (q ? dt : -dt) * 1.2, 0, 1); if (q) dim.at = [q[1].x + (Math.cos(q[1].ang) < 0 ? -1 : 1) * q[2].r * 1.18, q[1].y - q[2].r * 1.1]; if (!dusk || !dim.at) return;
    const [x, y] = dim.at, r = g.createRadialGradient(x, y, 30, x, y, 430 + Math.sin(t * 5) * 14); r.addColorStop(0, 'rgba(255,225,120,.16)'); r.addColorStop(.3, 'rgba(20,8,50,.12)'); r.addColorStop(1, 'rgba(3,0,18,.72)'); g.globalAlpha = dusk; g.fillStyle = r; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1;
  }
  // sóng quét: bức tường nước chạy ngang bể, trước sóng còn cảnh cũ với đàn cá cũ, sau sóng là cảnh mới
  const front = () => W + 160 - surge.t / 1.9 * (W + 420);
  const NUI = C.FISH.findIndex((f) => f.id === 'sontinh'), NUOC = C.FISH.findIndex((f) => f.id === 'thuytinh');
  function giaoDau(pos, t) { // Sơn Tinh ném đá, Thuỷ Tinh dâng sóng, gặp nhau giữa đường thì toé ra
    const a = pos.find((q) => q[0].k === NUI), b = pos.find((q) => q[0].k === NUOC); if (!a || !b) return; const [p, q] = [a[1], b[1]], xa = Math.hypot(q.x - p.x, q.y - p.y); if (xa < 90) return; g.save();
    for (let i = 0; i < 3; i++) for (const s of [0, 1]) { const u = (t * .55 + i / 3 + s * .16) % 1, [m, n] = s ? [q, p] : [p, q], v = u * .5, x = m.x + (n.x - m.x) * v, y = m.y - 30 + (n.y - m.y) * v - Math.sin(v * Math.PI) * 70; g.globalAlpha = Math.min(1, u * 6, (1 - u) * 6); g.lineWidth = 2; g.save(); g.translate(x, y); g.rotate(t * 5 + i);
      if (s) { g.fillStyle = 'rgba(120,220,255,.85)'; g.strokeStyle = '#0a3a6a'; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-3, -4, 3.4, 0, TAU); g.fill(); } else { g.fillStyle = '#a08a68'; g.strokeStyle = '#2a2014'; g.beginPath(); for (let j = 0; j < 7; j++) { const c = j / 7 * TAU, r = j % 2 ? 10 : 14; g.lineTo(Math.cos(c) * r, Math.sin(c) * r); } g.closePath(); g.fill(); g.stroke(); } g.restore(); }
    const x = (p.x + q.x) / 2, y = (p.y + q.y) / 2 - 100, z = (t * 1.65) % 1; g.globalAlpha = (1 - z) * .8; g.strokeStyle = '#fff6c0'; g.lineWidth = 4 * (1 - z) + 1; g.beginPath(); g.arc(x, y, 8 + z * 34, 0, TAU); g.stroke(); g.restore();
  }
  function drawOld() { const x = front(); if (x <= 0) return; g.save(); g.beginPath(); g.rect(0, 0, x, H); g.clip(); g.drawImage(surge.old, 0, 0, W, H); for (const [id, r, px, py, a] of surge.fish) drawFish(g, id, r, px - Math.max(0, px + 90 - x), py, a, surge.t * 3); g.restore(); }
  function wash(dt, t) {
    surge.t += dt; const x = front(), edge = (y, o) => x + o + Math.sin(y * .021 + t * 7) * 20 + Math.sin(y * .05 - t * 5) * 8;
    for (const [o, c, w] of [[0, 'rgba(20,110,170,.55)', 240], [26, 'rgba(80,190,230,.55)', 130], [46, 'rgba(210,245,255,.75)', 46]]) { g.fillStyle = c; g.beginPath(); g.moveTo(edge(-20, o - 40), -20); for (let y = -20; y <= H + 20; y += 20) g.lineTo(edge(y, o - 40), y); for (let y = H + 20; y >= -20; y -= 20) g.lineTo(edge(y, o) + w - 40, y); g.fill(); }
    if (x > -60 && x < W + 60) spark(edge(rnd(0, H), 0), rnd(0, H), 5, ['#ffffff', '#c8f2ff'], 220, 120, 7); if (x < -300) surge = null;
  }
  function lienHoan(dt, t) { // số liên hoàn bên phải bể, thanh giờ cạn dần
    lh.t += dt; const q = lh.t * 1000 / C.LIEN.CACH; if (q >= 1) { lh = null; return; } const x = W - 104, y = thi ? 262 : 205, z = 1 + Math.max(0, .22 - lh.t) * 2.2, mau = lh.n >= 20 ? '#ff6a4a' : lh.n >= 10 ? '#ffb02e' : '#ffe27a'; g.save(); g.globalAlpha = Math.min(1, (1 - q) * 3); g.translate(x, y); g.rotate(-.06); g.scale(z, z);
    tag(`×${lh.n}`, 0, 0, 46 + Math.min(18, lh.n * .6), mau); tag('LIÊN HOÀN', 0, 24, 17, '#fff'); if (lh.ve && lh.t < 1.6) tag(`+${lh.ve} phiếu`, 0, 62, 16, '#a8f0b8'); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(-52, 32, 104, 8, 4); g.fill(); g.fillStyle = mau; g.beginPath(); g.roundRect(-52, 32, Math.max(8, 104 * (1 - q)), 8, 4); g.fill(); g.restore();
  }
  function warn(dt, t) {
    banner.t += dt; const q = banner.t / 2.8; if (q >= 1) { banner = null; return; } const z = q < .1 ? q / .1 : q > .8 ? (1 - q) / .2 : 1, y = 170;
    g.globalAlpha = z;
    if (banner.boss) { const red = (Math.sin(t * 14) + 1) / 2; g.fillStyle = `rgba(200,10,20,${.1 * red})`; g.fillRect(0, 0, W, H); g.fillStyle = '#ffd23f'; for (const yy of [y - 62, y + 52]) for (let x = -40 + (t * 90 % 40); x < W; x += 40) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 20, yy); g.lineTo(x + 10, yy + 9); g.lineTo(x - 10, yy + 9); g.fill(); } }
    const q2 = g.createLinearGradient(0, 0, W, 0); q2.addColorStop(0, 'rgba(122,10,18,0)'); q2.addColorStop(.5, 'rgba(150,14,24,.93)'); q2.addColorStop(1, 'rgba(122,10,18,0)'); g.fillStyle = q2; g.fillRect(0, y - 48, W, 96);
    tag(banner.a, W / 2, y - 4, 38 * (.7 + z * .3), '#ffe27a'); tag(banner.b, W / 2, y + 30, 17, '#fff'); g.globalAlpha = 1;
  }
  /* ---------- hệ số nhảy ngay trên súng từng người, kiểu máy bắn cá siêu thị ---------- */
  const nhan = []; // mỗi ghế một hàng chờ: { x, win, name, b: các nấc, t, i: nấc đang hiện }
  const nacNhan = (x, xs) => { // các nấc leo lên tới hệ số máy chủ đã rút, nấc cuối luôn là số thật
    const n = xs ? 4 : x >= 200 ? 7 : x >= 100 ? 6 : x >= 50 ? 5 : x >= 20 ? 4 : 3, ds = new Set([x]); for (let i = 0; i < n - 1; i++) ds.add(Math.max(2, Math.round(x * Math.pow(.14, 1 - i / (n - 1))))); if (xs) for (const q of xs) if (q < x) ds.add(q); return [...ds].filter((q) => q <= x).sort((a, b) => a - b); };
  function themNhan(i, x, win, name, xs, ve) { const q = nhan[i] || (nhan[i] = []); q.push({ x, win, name, ve, b: ve ? xs.filter((v) => v <= x) : nacNhan(x, xs), t: 0, i: -1 }); while (q.length > 3) q.splice(1, 1); }
  const MAUN = ['#ffffff', '#fff07a', '#ffd23f', '#ffae2a', '#ff7a2a', '#ff4a3a', '#ff4ad0'], NOT = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
  function nhayNhan(i, dt, t) {
    const q = nhan[i], e = q && q[0]; if (!e) return; if (!seats[i]) { nhan[i] = []; return; } const own = i === mine, N = e.b.length, cuoi = N - 1, gio = (n) => n * .24 + (n === cuoi && N > 3 ? .3 : 0) /* nấc chót khựng lại một nhịp */, het = gio(cuoi); e.t += dt;
    const o = e.t - het, giu = q.length > 1 ? .9 : own ? 2.3 : 1.5; if (o > giu + .3) { q.shift(); return; }
    let n = 0; while (n < cuoi && e.t >= gio(n + 1)) n++;
    const X = clamp(sx(i) + (own ? 0 : 6), own ? 178 : 124 /* chừa cột nút bên trái */, W - (own ? 104 : 62)), Y = BASE - (own ? 150 : 104), lon = e.ve || e.x >= 90;
    if (n !== e.i) { e.i = n; if (own) { if (n < cuoi || N === 1) Sound.note(NOT[Math.min(9, n)] * (lon ? 1 : .84), .22); spark(X, Y, n === cuoi ? 46 : 8 + n * 3, ['#ffffff', MAUN[Math.min(6, n + 1)], '#ffd23f'], n === cuoi ? 380 : 200, 200); }
      if (n === cuoi) { if (own) { Sound.play('win', 60); if (e.x >= 30) { shake = Math.max(shake, lon ? 1 : .5); Sound.play('ach', 200); Sound.play('phao', 500); shout(e.ve ? 'Phiếu quà!' : lon ? 'Đại thắng!' : 'Trúng lớn!'); } } for (let c = 0; c < (own ? Math.min(40, 10 + e.x / 4) : 7); c++) coins.push({ x: X + rnd(-50, 50), y: Y + rnd(-20, 20), dx: rnd(-170, 170), dy: rnd(-190, -40), tx: sx(i), ty: BASE - 10, t: -c * .025 }); } }
    const tu = e.t - gio(n), nay = Math.max(0, 1 - tu / .18), xong = n === cuoi, mau = MAUN[Math.min(6, Math.round((n + 1) / N * (lon ? 6 : e.x >= 30 ? 5 : 3)))], z = (own ? 1 : .6) * Math.min(1, e.t / .1) * (o > giu ? Math.max(0, 1 - (o - giu) / .3) : 1);
    g.save(); g.translate(X, Y - nay * (own ? 12 : 6)); g.scale(z, z); g.globalAlpha = own ? 1 : .94;
    if (xong && (lon || own && e.x >= 30)) { g.save(); g.globalCompositeOperation = 'lighter'; g.rotate(t * .8); const R = (lon ? 190 : 140) * Math.min(1, tu / .15); for (let k2 = 0; k2 < 12; k2++) { g.rotate(TAU / 12); g.fillStyle = k2 % 2 ? 'rgba(255,214,90,.3)' : 'rgba(255,110,60,.22)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, -.12, .12); g.fill(); } g.restore(); }
    // tấm bảng đèn, mũi nhọn chỉ xuống đúng khẩu súng
    const w = 92, h = 37; const mui = clamp((sx(i) - X) / (own ? 1 : .6), -w + 16, w - 16); g.beginPath(); g.moveTo(mui - 9, h); g.lineTo(mui - (X - sx(i)) * .08, h + 15); g.lineTo(mui + 9, h); g.closePath(); g.fillStyle = '#ffc83a'; g.fill(); const nen = g.createLinearGradient(0, -h, 0, h); nen.addColorStop(0, '#8a0f2a'); nen.addColorStop(.5, '#3a0420'); nen.addColorStop(1, '#6a0a1e'); g.beginPath(); g.roundRect(-w, -h, w * 2, h * 2, 15); g.fillStyle = nen; g.fill(); line('#4a2200', 8); line('#ffc83a', 5); line('#fff3b0', 1.4);
    for (let k2 = 0; k2 < 18; k2++) { const u = k2 / 18 * (4 * w + 4 * h), [a, c] = u < 2 * w ? [-w + u, -h] : u < 2 * w + 2 * h ? [w, -h + u - 2 * w] : u < 4 * w + 2 * h ? [w - (u - 2 * w - 2 * h), h] : [-w, h - (u - 4 * w - 2 * h)]; g.fillStyle = (k2 + (t * (xong ? 12 : 7) | 0)) % 3 ? '#a8641a' : '#ffffff'; g.beginPath(); g.arc(clamp(a, -w + 5, w - 5) * 1.0, c, 2.7, 0, TAU); g.fill(); }
    if (nay > 0) { g.globalAlpha = nay * .7; g.beginPath(); g.roundRect(-w + 4, -h + 4, w * 2 - 8, h * 2 - 8, 11); g.fillStyle = mau; g.fill(); g.globalAlpha = 1; }
    const so = (e.ve ? '' : '×') + num(e.b[n]), p = 1 + nay * .55 + (xong ? Math.sin(t * 10) * .04 : 0); g.save(); g.translate(0, 3); g.scale(p, p); g.rotate(nay * (n % 2 ? .1 : -.1)); tag(so, 0, 12, so.length > 5 ? 38 : 46, mau); g.restore();
    tag(e.name, 0, -h - 9, 14, '#fff'); // tiền nhảy theo hệ số, khớp đúng số máy chủ trả
    const tien = xong ? e.win : Math.round(e.win * e.b[n] / e.x); tag(e.ve ? 'phiếu quà' : '+' + (own ? ocF(tien) : oc(tien)), 0, h - 5, own ? 15 : 18, '#8dffb0');
    if (xong && own && e.x >= 30) tag(e.ve ? 'RỒNG THẦN BAN PHIẾU!' : lon ? 'ĐẠI THẮNG!' : 'TRÚNG LỚN!', 0, -h - 30, lon ? 30 : 23, '#ffe27a'); g.restore();
    if (own && xong && !e.anh && tu > .7) { e.anh = 1; if (e.ve || e.x >= 40) BangTin.caLon(cv); } // giữ lại khoảnh khắc để khoe
  }
  function task(t) { // bảng nhiệm vụ cả bể, treo ngay dưới hũ
    const left = Math.max(0, nv.end - now()) / 1000, F = C.FISH[nv.k], w = 330, x = W / 2 - w / 2, y = 46, z = nv.hit = Math.max(0, (nv.hit || 0) - .05), hot = left < 10 && left % 1 > .5;
    g.save(); g.translate(W / 2, y + 20); g.scale(1 + z * .12, 1 + z * .12); g.translate(-W / 2, -y - 20);
    g.fillStyle = 'rgba(6,44,60,.88)'; g.beginPath(); g.roundRect(x, y, w, 40, 14); g.fill(); line(hot ? '#ff6b5e' : '#7dff9a', 2.5);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.roundRect(x + 52, y + 27, w - 112, 7, 4); g.fill(); g.fillStyle = '#7dff9a'; g.beginPath(); g.roundRect(x + 52, y + 27, Math.max(7, (w - 112) * Math.min(1, nv.n / nv.need)), 7, 4); g.fill();
    const k = Math.min(1, 15 / F.r); g.save(); g.translate(x + 27, y + 20); g.scale(k, k); drawFish(g, F.id, F.r, 0, 0, 0, t); g.restore();
    tag(`Cả bể hạ ${F.name}: ${Math.min(nv.n, nv.need)}/${nv.need}`, x + 52 + (w - 112) / 2, y + 20, 15, '#fff'); tag(Math.ceil(left) + 's', x + w - 28, y + 27, 19, hot ? '#ff8a7a' : '#ffe27a'); g.restore();
  }
  let nang = 0; // tiền đã cất trong bình Siêu Pháo
  let ngoc = 0, vien = [], rong = null, cho = [W / 2, 200]; // ngọc đang có (bit), viên đang bay về ô, Rồng Thần đang hiện, chỗ con cá vừa hạ
  const oNgoc = (i) => [W - 25, 172 + i * 29];
  function dayNgoc(dt, t) { // bảy ô ngọc ở mép phải bể
    const co = rong ? 0 : ngoc; for (let i = 0; i < 7; i++) RongThan.ngoc(g, ...oNgoc(i), 11, i, co >> i & 1 && !vien.some((v) => v.i === i), t);
    for (let n = vien.length - 1; n >= 0; n--) { const v = vien[n]; v.t += dt; const q = Math.min(1, v.t / 1.5), e = q * q * (3 - 2 * q), [x, y] = oNgoc(v.i); RongThan.ngoc(g, v.x + (x - v.x) * e, v.y + (y - v.y) * e - Math.sin(q * Math.PI) * 90, 11 + Math.sin(q * Math.PI) * 17, v.i, true, t); if (Math.random() < .6) spark(v.x + (x - v.x) * e, v.y + (y - v.y) * e - Math.sin(q * Math.PI) * 90, 1, [RongThan.MAU[v.i]], 60); if (q >= 1) { vien.splice(n, 1); spark(x, y, 16, [RongThan.MAU[v.i], '#ffffff'], 200); Sound.play('coin', 60); if (v.v) { rong = { t: 0, v: v.v }; ngoc = 0; Sound.play('bao', 200); shout('Rồng Thần xuất hiện!'); } } }
  }
  function goiRong(dt, t) { // bảy viên ngọc xoay giữa bể, rồng bay quanh, xong thì quay phiếu
    rong.t += dt; const s = rong.t; if (s > 4.7) { themNhan(mine, rong.v, 0, 'Rồng Thần ban phiếu', C.NGOC.QUAY.map((q) => q[0]), 1); rong = null; return; }
    g.fillStyle = `rgba(14,6,40,${.55 * Math.min(1, s * 2, (4.7 - s) * 2)})`; g.fillRect(-20, -20, W + 40, H + 40); const R = 78 * Math.min(1, s * 1.4) * (1 - Math.max(0, s - 4) / .7); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + s * 2.2; RongThan.ngoc(g, W / 2 + Math.cos(a) * R, 250 + Math.sin(a) * R, 20, i, true, t); }
    RongThan.draw(g, s, t, !!settings.low); if (s < 3) tag('RỒNG THẦN XUẤT HIỆN!', W / 2, 88, 38, '#ffe27a');
  }
  function tiaSieu(e) { // cột sáng cầu vồng to bằng nửa bể, lõi trắng, có vòng xoắn chạy theo
    const q = e.t / 1.1; if (q >= 1) return true; const a = muzzle(e.s, e.a, 58), w = C.SKILLS.sieu.wide * (q < .1 ? q / .1 : q > .7 ? (1 - q) / .3 : 1) * (1 + Math.sin(e.t * 50) * .08); g.save(); g.translate(a.x, a.y); g.rotate(e.a); g.globalCompositeOperation = 'lighter';
    const s = g.createLinearGradient(-w * 1.5, 0, w * 1.5, 0); s.addColorStop(0, 'rgba(255,60,140,0)'); s.addColorStop(.2, 'rgba(255,90,60,.75)'); s.addColorStop(.38, 'rgba(255,200,60,.95)'); s.addColorStop(.5, '#ffffff'); s.addColorStop(.62, 'rgba(120,255,200,.95)'); s.addColorStop(.8, 'rgba(70,120,255,.75)'); s.addColorStop(1, 'rgba(160,60,255,0)'); g.fillStyle = s; g.fillRect(-w * 1.5, -1150, w * 3, 1150);
    for (const z of [0, Math.PI]) { g.beginPath(); for (let i = 0; i <= 46; i++) g.lineTo(Math.sin(i * .55 - e.t * 26 + z) * w * 1.05, -i * 24); line('rgba(255,255,220,.85)', 5); } for (let i = 0; i < 3; i++) { const r = ((e.t * 2.2 + i / 3) % 1); g.globalAlpha = 1 - r; g.beginPath(); g.ellipse(0, -r * 520, w * (1 + r), w * .32, 0, 0, TAU); line('#fff2b0', 6); } g.globalAlpha = 1;
    const c = g.createRadialGradient(0, 0, 2, 0, 0, w * 1.6); c.addColorStop(0, '#ffffff'); c.addColorStop(.4, 'rgba(255,220,120,.8)'); c.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = c; g.beginPath(); g.arc(0, 0, w * 1.6, 0, TAU); g.fill(); g.restore(); shake = Math.max(shake, .5 * (1 - q)); return false;
  }
  let tuKhoa = false, nv = null, chestTm = 0, raid = null; // raid: trùm chung { i, mau, dau, end, hien: máu đang vẽ }
  function thanhMau(t, dt) { // thanh máu của Thuồng Luồng, treo dưới hũ
    const left = Math.max(0, raid.end - now()) / 1000, w = 440, x = W / 2 - w / 2, y = 46, q = raid.mau / raid.dau, hot = left < 15 && left % 1 > .5; raid.hien += (q - raid.hien) * Math.min(1, dt * 3); BancaArt.mau = q;
    g.fillStyle = 'rgba(40,4,10,.88)'; g.beginPath(); g.roundRect(x, y, w, 42, 14); g.fill(); line(hot ? '#ffef6a' : '#ff5a4a', 2.5); g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.roundRect(x + 14, y + 25, w - 84, 11, 6); g.fill();
    g.fillStyle = '#ffd9a0'; g.beginPath(); g.roundRect(x + 14, y + 25, Math.max(11, (w - 84) * raid.hien), 11, 6); g.fill(); const m = g.createLinearGradient(x, 0, x + w, 0); m.addColorStop(0, '#ff2a3a'); m.addColorStop(1, '#ff9a2a'); g.fillStyle = m; g.beginPath(); g.roundRect(x + 14, y + 25, Math.max(11, (w - 84) * q), 11, 6); g.fill();
    for (const u of [1 / 3, 2 / 3]) { g.fillStyle = '#3a0508'; g.fillRect(x + 14 + (w - 84) * u - 1, y + 25, 2, 11); } tag(`${C.FISH[raid.k].bt} ${C.FISH[raid.k].name.toUpperCase()}  ${num(raid.mau)}`, x + 14 + (w - 84) / 2, y + 19, 15, '#ffe27a'); tag(Math.ceil(left) + 's', x + w - 34, y + 30, 21, hot ? '#ffef6a' : '#fff');
  }
  function sanTrum(m) {
    if (m.raid !== undefined) { const dau = raid ? raid.hien : m.raid ? m.raid.mau / m.raid.dau : 1; if (m.raid && raid) { const a = raid.mau / raid.dau, b = m.raid.mau / m.raid.dau; for (const u of [2 / 3, 1 / 3]) if (a >= u && b < u && on) { shake = 1; banner = { a: '⚔ ' + C.FISH[m.raid.k].moc[u > .5 ? 0 : 1].toUpperCase(), b: u > .5 ? 'Còn hai phần ba máu, bắn tiếp đi!' : 'Nó nổi giận rồi, dứt điểm nào!', t: 0 }; Sound.play('no', 200); } } raid = m.raid ? { ...m.raid, end: now() + m.raid.left, hien: dau } : null; if (raid) BancaArt.mau = raid.mau / raid.dau; } if (!on) return;
    if (m.raidMo && auto && !lockOn) { lockOn = tuKhoa = true; bar(); } if (m.raid === null && tuKhoa) { tuKhoa = lockOn = false; lock = null; bar(); } if (m.raid && tuKhoa && lockOn) lock = m.raid.i; // đang tự bắn thì nhắm thẳng vào trùm
    if (m.raidMo) { const T = C.FISH[m.raid.k].name; banner = { a: `⚠ ${T.toUpperCase()}! ⚠`, b: 'Cả bể cùng bắn cạn thanh máu trong 90 giây, trúng là có thể rơi thưởng ngay', boss: true, t: 0 }; Sound.play('bao', 300); shout(`${T} xuất hiện! Cả bể cùng bắn!`); }
    if (m.raidXong) { const q = m.raidXong, T = C.FISH[q.k].name; banner = { a: q.won ? `🏆 ĐÃ HẠ ${T.toUpperCase()}!` : `🌊 ${T.toUpperCase()} LẶN MẤT RỒI`, b: `${q.top.map(([n, p]) => `${n} ${p}%`).join(' · ')}${q.ve ? `. Bạn được ${num(q.ve)} phiếu` : ''}`, t: 0 }; if (q.won) { BancaArt.mau = .01; shake = 1; boom(W / 2, 268, 150); boom(W / 2 - 130, 220, 90); boom(W / 2 + 130, 220, 90); Sound.play('ach', 200); Sound.play('phao', 500); shout(`Đã hạ ${T}!`); } else Sound.play('lose', 200); }
  }
  function mission(m) {
    const T = now(), old = nv; nv = m.nv ? { ...m.nv, end: T + m.nv.left, hit: old && old.k === m.nv.k && m.nv.n > old.n ? 1 : 0 } : null; if (!on) return;
    if (nv && !old && m.open === undefined) { banner = { a: '🎯 NHIỆM VỤ CẢ BỂ', b: `Cùng hạ ${nv.need} con ${C.FISH[nv.k].name} trong ${Math.round(nv.left / 1000)} giây, ai góp sức cũng được mở rương phiếu`, t: 0 }; Sound.play('bao', 300); shout('Nhiệm vụ cả bể!'); }
    if (m.nvx === 1) { banner = { a: '🎉 XONG NHIỆM VỤ!', b: 'Ai có hạ được con nào thì chọn một rương', t: 0 }; Sound.play('ach', 200); } else if (m.nvx === 0) banner = { a: 'HẾT GIỜ RỒI!', b: 'Thiếu chút nữa thôi, chờ nhiệm vụ sau nhé', t: 0 };
  }
  function chests(m) { // ba rương: chọn một, mở xong cho xem cả ba
    const box = $('#bnRuong'); clearTimeout(chestTm); if (!on) return;
    if (m.ruong) { banner = null; box.innerHTML = `<b>🎉 Xong nhiệm vụ! Chọn một rương</b><div>${[0, 1, 2].map((i) => `<button data-r="${i}" aria-label="Rương ${i + 1}"><i>🎁</i></button>`).join('')}</div>`; box.classList.remove('hidden', 'mo'); chestTm = setTimeout(() => box.classList.add('hidden'), m.ruong.ms + 3000); return; }
    box.innerHTML = `<b>🎟️ Bạn được ${num(m.mo.vals[m.mo.i])} phiếu!</b><div>${m.mo.vals.map((v, i) => `<span class="${i === m.mo.i ? 'on' : ''}"><i>🎟️</i>${num(v)}</span>`).join('')}</div>`; box.classList.add('mo'); box.classList.remove('hidden'); Sound.play(m.mo.vals[m.mo.i] >= 500 ? 'ach' : 'coin'); chestTm = setTimeout(() => box.classList.add('hidden'), 2800);
  }
  $('#bnRuong').addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; sendMsg({ t: 'bn_ruong', i: +b.dataset.r }); $('#bnRuong').querySelectorAll('button').forEach((q) => { q.disabled = true; }); });
  function jar(dt) { // hũ Thần Tài trên đỉnh bể, số chạy dần
    if (!pot) return; potShown = potShown && Math.abs(pot - potShown) < pot * 2 ? potShown + (pot - potShown) * Math.min(1, dt * 4) : pot;
    const s = 'HŨ THẦN TÀI  ' + ocF(Math.round(potShown / 100) * 100);
    g.font = '900 18px "Segoe UI",sans-serif'; const w = g.measureText(s).width + 44; g.fillStyle = 'rgba(122,10,18,.85)'; g.beginPath(); g.roundRect(W / 2 - w / 2, 8, w, 32, 16); g.fill(); line('#ffd23f', 2.5); tag(s, W / 2, 30, 18, '#ffe27a'); coin(W / 2 - w / 2 + 6, 24, 11, 1); coin(W / 2 + w / 2 - 6, 24, 11, 1);
    const tr = trongDen - now(); if (tr > 0) { const x = W / 2 + w / 2 + 104, z = 1 + Math.abs(Math.sin(tr / 160)) * .06; g.save(); g.translate(x, 24); g.scale(z, z); g.fillStyle = 'rgba(150,84,10,.95)'; g.beginPath(); g.roundRect(-84, -14, 168, 28, 14); g.fill(); line('#ffe27a', 2.5); tag(`🥁 Phiếu ×${C.TRONG.X * (S.bnVang(now()) ? C.VANG.X : 1)} · ${Math.ceil(tr / 1000)} giây`, 0, 5, 15, '#fff2c0'); g.restore(); for (let i = 0; i < 2; i++) { const u = (tr / 1100 + i / 2) % 1; g.globalAlpha = u * .3; g.beginPath(); g.arc(W / 2, H * .52, 60 + (1 - u) * 520, 0, TAU); line('#ffd23f', 5); } g.globalAlpha = 1; }
    const gv = tr > 0 ? 0 : S.bnVang(now()); if (gv) { const x = W / 2 + w / 2 + 104, s2 = `⏰ Phiếu ×${C.VANG.X} · ${Math.floor(gv / 60000)}:${String(Math.floor(gv / 1000) % 60).padStart(2, '0')}`; g.fillStyle = 'rgba(16,92,52,.9)'; g.beginPath(); g.roundRect(x - 80, 11, 160, 26, 13); g.fill(); line('#7dff9a', 2); tag(s2, x, 29, 15, '#eaffdc'); }
  }
  let trongDen = 0, hu = null; const huHien = [0, 0, 0], HU_MAU = [['#e8a070', '#8a4a20'], ['#e8f0fa', '#6a7890'], ['#ffe27a', '#b87a10']];
  function baHu(dt, t) { // ba hũ phiếu xếp dọc góc phải, hũ nào gần tới mức nổ thì lắc
    if (!hu) return; hu.forEach((v, k) => {
      huHien[k] += (v - huHien[k]) * Math.min(1, dt * 4); const H0 = C.HU[k], q = clamp((v - H0.bat) / (H0.den - H0.bat), 0, 1), x = W - 146, y = 8 + k * 23, rung = v >= H0.tu ? Math.sin(t * 22 + k) * 1.4 : 0, [c0, c1] = HU_MAU[k];
      g.fillStyle = 'rgba(40,10,16,.78)'; g.beginPath(); g.roundRect(x, y, 134, 20, 10); g.fill(); g.save(); g.clip(); g.fillStyle = c1; g.globalAlpha *= .75; g.fillRect(x, y, 134 * q, 20); g.restore(); g.beginPath(); g.roundRect(x, y, 134, 20, 10); line(c0, v >= H0.tu ? 2.4 : 1.4);
      g.fillStyle = c0; g.strokeStyle = 'rgba(30,10,0,.8)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x + 12 + rung, y + 11.4, 7.6, 7, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.roundRect(x + 7 + rung, y + 1.6, 10, 4, 1.6); g.fill(); g.stroke();
      g.font = '800 13px "Segoe UI",sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText('Hũ ' + H0.n, x + 26, y + 11); g.textAlign = 'right'; g.fillStyle = c0; g.fillText(num(Math.round(huHien[k])), x + 126, y + 11); g.textBaseline = 'alphabetic';
    });
  }
  let thi = null; // hội thi 5 phút: bảng ba người đầu ở góc phải trên
  function thiBang() {
    const left = Math.max(0, thi.end - now()) / 1000, ds = thi.top, mineOut = thi.hang > 3, w = 206, h = 34 + (ds.length || 1) * 20 + (mineOut ? 20 : 0), x = W - w - 14, y = 80;
    g.save(); g.fillStyle = 'rgba(58,12,70,.82)'; g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill(); line(left < 15 && left % 1 > .5 ? '#ff6b5e' : '#ffd23f', 2.5);
    tag(`🏆 HỘI THI  ${Math.floor(left / 60)}:${String(Math.floor(left) % 60).padStart(2, '0')}`, x + w / 2, y + 21, 16, '#ffe27a');
    const row = (i, n, d, me, yy) => { g.font = `${me ? 900 : 700} 13px "Segoe UI",sans-serif`; g.fillStyle = me ? '#7dff9a' : '#fff'; g.textAlign = 'left'; let s = n; while (g.measureText(s).width > 116) s = s.slice(0, -1); g.fillText(`${i}. ${s}`, x + 12, yy); g.textAlign = 'right'; g.fillText(num(d), x + w - 12, yy); };
    ds.forEach((q, i) => row(i + 1, q[0], q[1], thi.hang === i + 1, y + 41 + i * 20)); if (mineOut) row(thi.hang, 'Bạn', thi.me, true, y + 41 + ds.length * 20);
    if (!ds.length) { g.font = '700 13px "Segoe UI",sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('Hạ con đầu tiên đi!', x + w / 2, y + 41); } g.restore();
  }
  function hoiThi(m) {
    if (m.thi !== undefined) thi = m.thi && m.thi.left > 0 ? { ...m.thi, end: now() + m.thi.left } : null; if (!on) return;
    if (m.thiMo) { banner = { a: '🏆 HỘI THI BẮN CÁ', b: '5 phút, hạ được nhiều cá là lên hạng. Đạn to hay nhỏ điểm như nhau', t: 0 }; Sound.play('bao', 300); shout('Hội thi bắt đầu!'); }
    if (m.thiXong) { const q = m.thiXong, v = q.top[0]; banner = { a: v ? `🏆 ${v[0]} ĐỨNG ĐẦU!` : '🏆 HẾT GIỜ HỘI THI', b: q.hang ? `Bạn hạng ${q.hang} với ${num(q.me)} điểm${q.ve ? `, thưởng ${num(q.ve)} phiếu` : `, đủ ${C.THI.MOC[0][0]} điểm mới có phiếu`}` : 'Lần sau vào thi nha', t: 0 }; Sound.play('ach', 200); }
  }
  function burst(dt, t) { // nổ hũ: mưa xu
    jp.t += dt; const q = jp.t / 4.5; if (q >= 1) { jp = null; return; }
    g.globalAlpha = Math.min(1, (1 - q) * 4); g.fillStyle = 'rgba(120,8,16,.55)'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < (settings.low ? 25 : 70); i++) coin((i * 137.5) % W, ((i * 71 + jp.t * (220 + (i % 5) * 40)) % (H + 40)) - 20, 9 + (i % 3) * 2, Math.abs(Math.cos(t * 8 + i)));
    const z = 1 + Math.max(0, .35 - jp.t) * 2 + Math.sin(t * 9) * .03; g.save(); g.translate(W / 2, H / 2 - 40); g.scale(z, z); tag('🏮 NỔ HŨ THẦN TÀI! 🏮', 0, -30, 46, '#ffe27a'); tag('+' + ocF(Math.round(jp.win * Math.min(1, jp.t / 2))), 0, 50, 58, '#fff'); tag(jp.name, 0, 100, 24, '#ffe27a'); g.restore(); g.globalAlpha = 1;
  }

  const dex = () => (ME && ME.prog && ME.prog.stats) || {};
  function shout(text) { // hô như máy ngoài siêu thị, máy nào có giọng tiếng Việt mới hô
    const s = window.speechSynthesis, v = s && s.getVoices().find((q) => /^vi/i.test(q.lang)); if (!v || !(Sound.volumes.sfx > 0)) return;
    const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.volume = Math.min(1, Sound.volumes.sfx); u.rate = 1.15; u.pitch = 1.1; s.cancel(); s.speak(u);
  }

  /* ---------- tin từ server ---------- */
  function onMsg(m) {
    const o = m.now - Date.now(); off = off === null || Math.abs(o - off) > 3000 ? o : Math.max(off, o); // độ trễ nhỏ nhất cho giờ đúng nhất
    if (m.pot !== undefined) pot = m.pot;
    if (m.hu) hu = m.hu;
    if (m.huNo && on) { const q = m.huNo, own = q.s === mine, ten = C.HU[q.k].n.toUpperCase(); if (own || q.k) banner = { a: `🏺 NỔ HŨ ${ten}!`, b: `${own ? 'Bạn' : seats[q.s] ? seats[q.s].name : ''} được ${num(q.ve)} phiếu quà`, t: 0 }; huHien[q.k] = 0; if (own) { fx.push({ k: 'phieu', x: W - 80, y: 90, t: 0, v: q.ve }); shout('Nổ hũ ' + C.HU[q.k].n + '!'); } Sound.play(own ? 'ach' : 'coin', 200); }
    if (m.seats) { const had = {}; seats.forEach((s, i) => { if (s) had[s.id] = [won[i], stacks[i]]; }); m.seats.forEach((s, i) => { const h = s && had[s.id]; if (h) [won[i], stacks[i]] = [h[0] || 0, h[1] || []]; else { stacks[i] = []; won[i] = 0; nhan[i] = []; } wonCu[i] = won[i]; }); seats = m.seats; } // đổi ghế thì điểm đi theo người
    if (m.jp && on) { const own = m.jp.s === mine; jp = { t: 0, win: m.jp.win, name: own ? 'BẠN TRÚNG!' : (seats[m.jp.s] ? seats[m.jp.s].name : '') }; won[m.jp.s] = (won[m.jp.s] || 0) + m.jp.win; shake = 1; shout('Nổ hũ Thần Tài!'); Sound.play('phao', 500); Sound.play('ach', 200); }
    if (m.scene !== undefined && m.scene !== scene) {
      const T = now(), old = back; surge = on && m.open === undefined && old ? { t: 0, old, fish: [...fish.values()].map((f) => [f, S.fishPos(f, T)]).filter(([, p]) => p.u > 0 && p.u < 1).map(([f, p]) => [C.FISH[f.k].id, C.FISH[f.k].r, p.x, p.y, p.ang]) } : null;
      scene = m.scene; lock = null; if (on) paintBack(); if (surge) { banner = { a: '🌊 SÓNG LỚN TRÀN QUA!', b: 'Bể đổi cảnh: ' + BancaArt.sceneName(scene), boss: true, t: 0 }; Sound.play('bao', 500); shout('Sóng lớn tràn qua!'); }
    }
    if (m.fish) { fish.clear(); for (const f of m.fish) fish.set(f.i, f); }
    if (m.add) for (const f of m.add) fish.set(f.i, f);
    if (m.open !== undefined) { frozen = 0; for (const f of m.fish || []) if (f.fa !== undefined) frozen = Math.max(frozen, f.fa + f.fd); show(m.open); }
    if (m.xu !== undefined && ME) ME.caXu = m.xu;
    if (m.no100 !== undefined) nang = m.no100;
    if (m.mua && on) { mua = { at: m.mua.at, ds: m.mua.ds, xong: new Set(m.mua.co || []) }; banner = { a: '🧧 MƯA LÌ XÌ!', b: `Chạm vào bao đỏ để lượm phiếu, mỗi người tối đa ${C.MUA.TRAN} bao`, t: 0 }; Sound.play('ach', 200); shout('Mưa lì xì!'); }
    if (m.bao !== undefined && mua && mua.cho && mua.cho[m.bao]) { const p = mua.cho[m.bao]; fx.push({ k: 'phieu', x: p.x, y: p.y, t: 0, v: m.ve }); }
    if (m.mua === null && on) { mua = null; addFeed(`🧧 Bạn lượm được ${num(m.ve)} phiếu từ mưa lì xì${m.nhat ? `. Nhiều nhất: ${m.nhat.n} ${num(m.nhat.v)} phiếu` : ''}`); }
    if (m.ai && ME) { const s = ME.prog.stats, cu = ai(); s.caAi = m.ai[0]; s.caAiN = m.ai[1]; if (on && m.ve) { const A = ai(), het = m.ai[0] % 5 === 0; banner = { a: het ? `${cu.bt} VƯỢT QUA ${cu.vung.toUpperCase()}!` : `⛵ XONG ẢI ${m.ai[0]}!`, b: `Thưởng ${num(m.ve)} phiếu. ${A ? (het ? `Tới ${A.vung}: ` : 'Ải tiếp: ') + A.txt : 'Bạn đã tới Long Cung, hết hành trình rồi!'}`, t: 0, boss: het }; Sound.play('ach', 200); shout(het ? 'Qua vùng biển mới!' : 'Xong một ải!'); if (nham === 3 && !lockOn) lock = null; } if (info === 'don') donHTML(); }
    if (m.don !== undefined && ME) { const cu = don(); ME.prog.caDon = m.don; if (lock !== null && nham === 3 && !lockOn) lock = null; if (on) { don().forEach((q, i) => { if (q.co !== cu[i].co && q.co < q.n) addFeed(`📋 Đơn hàng: ${C.FISH[q.k].name} ${q.co}/${q.n}`); }); if (m.ve) { banner = { a: m.het ? '📋 XONG CẢ BA ĐƠN HÀNG!' : `📋 XONG ĐƠN ${C.FISH[don()[m.xong].k].name.toUpperCase()}!`, b: `Ông Cường trả ${num(m.ve)} phiếu quà`, t: 0 }; Sound.play('ach', 200); } if (info === 'don') donHTML(); bar(); } }
    if (m.bi !== undefined && ME) { ME.prog.caBi = m.bi; if (on && m.ve) { banner = { a: m.du ? '🎴 ĐỦ THẺ BINGO!' : m.hang > 1 ? `🎴 BINGO ${m.hang} HÀNG!` : '🎴 BINGO!', b: `Thưởng ${num(m.ve)} phiếu quà`, t: 0 }; Sound.play('ach', 200); shout('Bingo!'); } else if (on) addFeed('🎴 Đánh dấu thêm một ô trên thẻ bingo cá'); if (info === 'don') donHTML(); if (on) bar(); }
    if (m.lh && on) lh = { n: m.lh, t: 0, ve: m.ve || (lh && lh.t < .9 && lh.ve) || 0 };
    if (m.cap && on) { const c = C.CAP[m.cap]; banner = { a: `${c[2]} LÊN CẤP ${c[1].toUpperCase()}!`, b: `Thưởng ${num(m.ve)} phiếu quà`, t: 0 }; Sound.play('ach', 200); shout('Lên cấp ' + c[1]); }
    if (m.ngoc !== undefined && on) { ngoc = m.ngoc; vien.push({ i: m.vien, x: cho[0], y: cho[1], t: 0, v: m.rong || 0 }); if (!m.rong) addFeed(`🔮 Nhặt được viên ngọc thứ ${[0, 1, 2, 3, 4, 5, 6].filter((i) => m.ngoc >> i & 1).length}/7, đủ bảy viên thì Rồng Thần hiện ra!`); Sound.play('ach', 200); }
    if (m.raid !== undefined || m.raidXong) sanTrum(m);
    if (m.thi !== undefined || m.thiXong) hoiThi(m);
    if (m.nv !== undefined) mission(m); if (m.ruong || m.mo) chests(m);
    if (m.close) hide(false);
    if (m.so) { so = m.so; if (info && $('#bnInfo .bnGrid')) help(); }
    if (m.qua) { top5 = m.qua; vang5 = m.vang || []; tuan5 = m.tuan || []; bang5 = m.bang || []; homqua = m.homqua; quaKey = ''; }
    if (m.no !== undefined) bullets = bullets.filter((b) => { if (!(b.own && b.id === m.no)) return true; if (b.fr) { dan++; bar(); } return false; });
    if (m.dan !== undefined) { dan = m.dan; if (dan) { danB = m.db; if (on) { banner = { a: `🎁 ${dan} VIÊN MIỄN PHÍ!`, b: `Mỗi viên ${ocF(C.BETS[danB])}, bắn thoải mái không trừ tiền`, t: 0 }; Sound.play('ach', 200); shout('Đạn miễn phí!'); } } if (on) bar(); }
    if (m.roi && on) drip(m.roi);
    if (m.de && on) { const [x, y] = m.de; spark(x, y, 46, ['#ffffff', '#ffd9a0', '#8ae8ff'], 330, 120); fx.push({ k: 'boom', x, y, r: 70, t: 0 }, { k: 'txt', txt: 'Đàn cá bống con!', x, y: y - 46, t: 0, z: 24, c: '#ffe27a' }); Sound.play('ach', 200); }
    if (m.nac) nac(m.nac); if (m.an) an(m.an); if (m.doi) doi(m.doi); if (m.kl && on) banner = { a: '👑 KỶ LỤC HÔM NAY!', b: `${m.kl.n} hạ ${C.FISH[m.kl.k].name} ×${m.kl.x}, lên đầu Bảng vàng`, t: 0 };
    if (m.shot && on) launch(m.shot[0], m.shot[1], m.shot[2]);
    if (m.fx && on) weapon(m.fx);
    if (m.trong) { trongDen = now() + m.trong; if (m.ten && on) { banner = { a: '🥁 TRỐNG ĐỒNG VANG!', b: `${m.ten} đánh trống, cả bể nhân đôi phiếu trong ${Math.round(m.trong / 1000)} giây`, t: 0 }; Sound.play('trong', 100); shout('Trống đồng vang!'); } }
    if (m.bang) { frozen = now() + m.bang; if (on) Sound.play('bang', 200); }
    if (m.tran && on) { banner = { a: '⚔ SƠN TINH ĐẤU THUỶ TINH! ⚔', b: `Chọn một bên mà bắn: bên đó thua thì ai trúng từ ${C.DAU.TOI} phát được ${C.DAU.VE} phiếu`, boss: true, t: 0 }; Sound.play('bao', 500); shout('Sơn Tinh đấu Thuỷ Tinh!'); }
    if (m.tranXong && on) { const q = m.tranXong; banner = { a: C.FISH[q.k].id === 'sontinh' ? '⛰ SƠN TINH THẮNG TRẬN!' : '🌊 THUỶ TINH THẮNG TRẬN!', b: `${q.ten} vừa hạ ${C.FISH[q.thua].name}`, t: 0 }; }
    if (m.tranHoa && on) banner = { a: '⚔ HAI BÊN HOÀ NHAU', b: 'Chưa bên nào bị hạ, hẹn trận sau', t: 0 };
    if (m.tranVe && on) { addFeed(`⚔️ Trận Sơn Tinh, Thuỷ Tinh: bạn được ${num(m.tranVe)} phiếu`); Sound.play('ach', 200); }
    if (m.boss !== undefined && on) { const F = C.FISH[m.boss]; banner = { a: `⚠ ${F.name.toUpperCase()} XUẤT HIỆN! ⚠`, b: F.boss, boss: true, t: 0 }; Sound.play('bao', 500); shout(F.name + ' xuất hiện!'); }
    if (m.nhom !== undefined && on) { const [ten, ids] = C.NHOM.DS[m.nhom], F = ids.map((id) => C.FISH.find((q) => q.id === id).name); banner = { a: `⚠ ${ten.toUpperCase()}! ⚠`, b: F.join(' · '), boss: true, t: 0 }; Sound.play('bao', 500); shout(ten + '!'); }
    if (m.nap !== undefined && on) { banner = { a: '🔫 ĐẦY BÌNH SIÊU PHÁO!', b: `Bấm nút Siêu Pháo bắn miễn phí một phát ${ocF(C.BETS[m.nap])}`, t: 0 }; Sound.play('ach', 200); shout('Siêu Pháo sẵn sàng!'); }
    if (m.die !== undefined) { const d = tre.get(m.die); tre.delete(m.die); if (d) setTimeout(() => kill(m), d); else kill(m); }
  }

  /* ---------- hình vẽ sẵn bị trình duyệt xoá thì vẽ lại ---------- */
  // canh bằng một ô đỏ cất cùng chỗ với các hình khác: ô mất màu nghĩa là hình cũng mất
  let probe = null, probeAt = 0;
  const peek = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const alive = () => { peek.clearRect(0, 0, 1, 1); peek.drawImage(probe, 0, 0, 1, 1); return peek.getImageData(0, 0, 1, 1).data[0] > 128; };
  function repaint() {
    BancaArt.reset(clamp(k * dpr * 1.45, 1.6, 4)); // tạc hình dày điểm ảnh hơn màn để xoay nghiêng vẫn sắc nét
    BancaSung.reset(); paintBack();
    probe = document.createElement('canvas'); probe.width = probe.height = 300; const x = probe.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 300, 300);
    if (!alive()) probe = null; // trình duyệt không cho đọc điểm ảnh thì thôi canh
  }
  function heal(ts) { if (!probe || ts - probeAt < 1500) return; probeAt = ts; if (!alive()) { repaint(); $('#bnInfo').innerHTML = ''; bar(); } }
  cv.addEventListener('contextrestored', () => { if (on) { repaint(); $('#bnInfo').innerHTML = ''; bar(); } });

  /* ---------- mở / đóng, điều khiển ---------- */
  function show(i) { mine = i; if (on) return; dan = 0; nang = (ME && ME.prog && ME.prog.stats.caNo) || 0; ngoc = (ME && ME.prog && ME.prog.stats.caNgoc) || 0; vien = []; rong = null; root.classList.remove('hidden'); document.body.classList.add('fishing'); back = null; resize(); repaint(); on = window.BANCA_ON = true; for (const q in keys) keys[q] = false; bullets = []; fx = []; coins = []; parts = []; stacks = []; down = auto = lockOn = false; lock = armed = banner = jp = mua = lh = null; won.length = nhan.length = 0; Sound.arcade(true); root.classList.remove('hidden'); document.body.classList.add('fishing'); info = 'quay'; $('#bnInfo').innerHTML = ''; barTxt = ''; bar(); resize(); last = performance.now(); raf = requestAnimationFrame(frame); Analytics.log('bet', { game: 'banca', amount: C.BETS[bi] }); }
  function hide(tell = true) { if (tell) sendMsg({ t: 'bn_leave' }); if (!on) return; on = window.BANCA_ON = false; Talk.refresh(); down = auto = false; mine = -1; Sound.arcade(false); cancelAnimationFrame(raf); root.classList.add('hidden'); $('#bnRuong').classList.add('hidden'); nv = null; document.body.classList.remove('fishing'); fish.clear(); }
  function skills() { const f = day(), z = $('#bnSieu'), full = f >= 1; z.style.setProperty('--no', Math.round(f * 100) + '%'); z.disabled = !full; z.classList.toggle('on', !!armed); z.setAttribute('aria-pressed', !!armed); z.querySelector('small').textContent = full ? 'miễn phí' : Math.round(f * 100) + '%';
    if (z.classList.contains('sieu') !== full) { z.classList.toggle('sieu', full); if (!full) armed = null; if (full && on) { addFeed('🌟 Bình năng lượng đầy! Bấm Siêu Pháo để bắn một phát miễn phí'); Sound.play('ach', 200); } } }
  function bar() {
    $('#bnBet').textContent = dan ? `🎁 ${dan} viên` : ocF(C.BETS[bi]); $('#bnBet').style.color = COL[S.bnBac(dan ? danB : bi)]; $('#bnBet').previousElementSibling.textContent = dan ? `Miễn phí, ${ocF(C.BETS[danB])}` : 'Mỗi viên'; $('#bnDn').disabled = bi === 0; $('#bnUp').disabled = bi === C.BETS.length - 1;
    $('#bnAuto').classList.toggle('on', auto); $('#bnAuto').setAttribute('aria-pressed', auto);
    skills(); $('#bnTia').textContent = tia === 3 ? '☄️ 3 tia' : '• 1 tia'; $('#bnTia').classList.toggle('on', tia === 3); $('#bnNham').classList.toggle('hidden', !auto || lockOn); $('#bnNham').textContent = NHAM[nham]; $('#banca').classList.toggle('dangTu', auto); if (ME) $('#bnDonN').textContent = `${don().filter((q) => q.co >= q.n).length}/3`;
    $('#bnInfo').classList.toggle('hidden', !info); document.body.classList.toggle('bnopen', !!info); if (info === 'help' && !$('#bnInfo').firstChild) help(); if (info === 'dan' && !$('#bnInfo').firstChild) mucHTML(); if (info === 'qua') gifts(); if (info === 'don' && !$('#bnInfo').firstChild) donHTML();
  }
  /* ---------- quầy quà: phiếu đổi súng, mũ, gấu bông ---------- */
  let veTxt = -1, top5 = [], vang5 = [], tuan5 = [], bang5 = [], homqua = null, quaKey = ''; const num = (n) => n.toLocaleString('vi-VN');
  function capHTML(s) { // thanh cấp tay súng
    const k = s.caCap || 0, c = C.CAP[k], n = C.CAP[k + 1], q = n ? Math.max(0, Math.min(1, (s.caVeAll - c[0]) / (n[0] - c[0]))) : 1; return `<div class="bnCap"><span>${c[2]} <b>${c[1]}</b></span><i><u style="width:${Math.round(q * 100)}%"></u></i><span>${n ? `${num(Math.max(0, n[0] - s.caVeAll))} phiếu nữa lên ${n[2]} ${n[1]}` : 'Cấp cao nhất rồi!'}</span></div>`;
  }
  const MUA = [1e4, 1e5, 1e6, 5e6], LOI = ['Vô chơi hả? Đổi xu của sạp rồi bắn nghen!', 'Một ngàn xu chợ đổi một xu của tui, bắn được năm chục điểm.', 'Bắn xong còn dư thì đem lại đây tui đổi y giá cũ.', 'Trùm dạo này đi cả nhóm đó, coi chừng hết đạn!']; let quayKey = '', quayCx = null, loi = 0;
  function quayHTML() { // ông Cường ngồi quầy: mua xu của sạp, bắn xong đổi lại đúng giá
    const con = ME.money - vi(); loi = Math.random() * LOI.length | 0; quayKey = '';
    $('#bnInfo').innerHTML = `<div class="bnQ"><canvas width="520" height="520" aria-hidden="true"></canvas><div><b class="bnQT">Quầy đổi xu ông Cường</b><p class="bnQL">“${LOI[loi]}”</p><p class="bnQG">${num(C.XU)} xu chợ = <b>1</b> xu ông Cường = <b>${C.DIEM}</b> điểm</p><div class="bnQV"><span>Xu chợ còn <b data-cho></b></span><span>Xu ông Cường <b data-oc></b></span></div>
      <div class="bnQM">${MUA.map((n) => `<button type="button" data-xu="${n}">+${num(n / C.XU)} xu<small>${S.short(n)} xu chợ</small></button>`).join('')}</div><div class="bnQM hai"><button type="button" data-xu="het">Mua hết<small data-het></small></button><button type="button" data-xu="0" class="tra">Đổi lại xu chợ<small data-tra></small></button></div><button type="button" data-ban class="bnQB">🔫 Vào bắn</button></div></div>`;
    quayCx = $('#bnInfo canvas').getContext('2d');
  }
  function veQuay(t) {
    const box = $('#bnInfo'); if (!box.firstChild) quayHTML(); const v = vi(), con = Math.max(0, ME.money - v), key = v + '|' + con;
    if (key !== quayKey) { quayKey = key; box.querySelector('[data-cho]').textContent = num(con); box.querySelector('[data-oc]').textContent = `${xuOC(v)} · ${ocF(v)}`; box.querySelector('[data-het]').textContent = num(Math.floor(con / C.XU)) + ' xu ông Cường'; box.querySelector('[data-tra]').textContent = v ? `nhận ${num(v)} xu chợ` : 'chưa có gì để đổi'; box.querySelectorAll('[data-xu]').forEach((b) => { const q = b.dataset.xu; b.disabled = q === '0' ? !v : q === 'het' ? con < C.XU : +q > con; }); box.querySelector('[data-ban]').disabled = v < C.BETS[0] && !dan; }
    const x = quayCx; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 520, 520); x.translate(260, 268); x.scale(1.02, 1.02); BancaArt.draw(x, 'ongcuong', 200, t);
  }
  $('#bnInfo').addEventListener('click', (e) => { const b = e.target.closest('[data-xu],[data-ban]'); if (!b || !ME) return; if ('ban' in b.dataset) { info = false; Sound.play('click'); return bar(); } const q = b.dataset.xu, n = q === 'het' ? Math.floor((ME.money - vi()) / C.XU) * C.XU : +q; if (q !== '0' && !(n > 0)) return; sendMsg({ t: 'bn_xu', n }); Sound.play('coin', 60); });
  function gifts() {
    const s = ME.prog.stats, key = [s.caVe, s.caCap, s.caSung, s.sung, s.caDanCo, s.caKieu, s.caLinhCo, s.caLinh, ME.owned.length, JSON.stringify(ME.equip), top5.length].join('|'); if (key === quaKey && $('#bnInfo').firstChild) return; quaKey = key; const box = $('#bnInfo'), y = box.scrollTop;
    box.innerHTML = `<b>🎟️ Bạn có ${num(s.caVe)} phiếu quà</b><p class="bnHow">Hạ cá là máy nhả phiếu, cá hệ số càng cao, đạn càng to thì phiếu càng nhiều. Quà chỉ để khoe, súng nào cũng bắn như nhau.</p>${capHTML(s)}<div class="vbtns"><button data-gt="mo">🧸 Máy gắp thú</button><button data-hc="mo_hc">🐠 Rước cá về hồ của bạn</button></div><div class="bnQuaG">${C.QUA.map((q, i) => { const own = q.g ? s.caSung & (1 << i) : ME.owned.includes(q.id), use = q.g ? s.sung === i + 1 : own && ME.equip[S.ITEMS[q.id].slot] === q.id;
      return `<div class="${own ? 'co' : ''}">${q.g ? `<canvas width="184" height="148" data-g="${q.g}"></canvas>` : `<span class="ic">${{ gau_bong: '🧸', kinh_lan: '🤿', mu_map: '🦈', pet_vit: '🐥' }[q.id]}</span>`}<b>${q.g ? q.n : S.ITEMS[q.id].name}</b>${own ? (q.g ? `<button data-sung="${use ? 0 : i + 1}">${use ? 'Cất súng' : 'Dùng'}</button>` : `<button disabled>${use ? 'Đang mang' : 'Đã có'}</button>`) : `<button data-doi="${i}" ${s.caVe < q.ve ? 'disabled' : ''}>🎟️ ${num(q.ve)}</button>`}</div>`; }).join('')}</div>
      <b>🐾 Linh vật cạnh súng</b><p class="bnHow">Ngồi kế bên cho vui, bạn ăn từ ×10 là nó nhảy mừng, cả bể đều thấy.</p><div class="bnQuaG">${C.LINH.map((q, i) => { const own = s.caLinhCo & (1 << i), use = s.caLinh === i + 1; return `<div class="${own ? 'co' : ''}"><canvas width="184" height="148" data-lv="${q.id}"></canvas><b>${q.n}</b>${own ? `<button data-linh="${use ? 0 : i + 1}">${use ? 'Cất' : 'Rước ra'}</button>` : `<button data-linh="${i + 1}" data-mua="1" ${s.caVe < q.ve ? 'disabled' : ''}>🎟️ ${num(q.ve)}</button>`}</div>`; }).join('')}</div>
      <b>✨ Kiểu đạn và lưới</b><p class="bnHow">Chỉ khác bề ngoài, cả bể đều thấy.</p><div class="bnQuaG">${C.DAN.map((q, i) => { const own = s.caDanCo & (1 << i), use = s.caKieu === i + 1; return `<div class="${own ? 'co' : ''}"><canvas width="184" height="148" data-dan="${i + 1}"></canvas><b>Đạn ${q.n}</b>${own ? `<button data-kieu="${use ? 0 : i + 1}">${use ? 'Cất' : 'Dùng'}</button>` : `<button data-kieu="${i + 1}" data-mua="1" ${s.caVe < q.ve ? 'disabled' : ''}>🎟️ ${num(q.ve)}</button>`}</div>`; }).join('')}</div>
      <b>👑 Bảng vàng hôm nay</b><p class="bnHow">Cú ăn hệ số cao nhất của mỗi người trong ngày, đạn 1k hay 50k đều như nhau. Nửa đêm ba người đầu được ${C.NGAY.join(', ')} phiếu.${homqua ? ` Hôm qua: <b>${esc(homqua.n)}</b> với ${C.FISH[homqua.k].name} ×${homqua.x}.` : ''}</p><div class="bnBang">${bang5.length ? bang5.map((p, i) => `<div><span>${['🥇', '🥈', '🥉', '4.', '5.'][i]} ${p.i === myId ? 'Bạn' : esc(p.n)}</span><canvas width="150" height="96" data-bang="${p.k}"></canvas><b>×${p.x}</b><small>${C.FISH[p.k].name}</small></div>`).join('') : '<p class="bnHow">Bảng còn trống, hạ một con từ ×10 là có tên bạn liền!</p>'}</div>
      <b>🎟️ Đua phiếu tuần này</b><p class="bnHow">Phiếu kiếm được cả tuần cộng dồn. Đêm Chủ nhật chốt sổ, ba người đầu được ${C.TUAN.map(num).join(', ')} phiếu.</p><div class="bnTop5">${tuan5.length ? tuan5.map((p, i) => `<span>${['🥇', '🥈', '🥉', '4.', '5.'][i]} ${p.i === myId ? 'Bạn' : esc(p.n)} <b>${num(p.v)}</b></span>`).join('') : '<span>Tuần này chưa ai mở hàng, bạn lên đầu bảng dễ lắm!</span>'}</div>
      <b>🏅 Tay súng hôm nay</b><div class="bnTop5">${top5.length ? top5.map((p, i) => `<span>${i + 1}. ${p.i === myId ? 'Bạn' : esc(p.n)} <b>${num(p.v)}</b></span>`).join('') : '<span>Chưa ai có phiếu nào, bắn phát mở hàng đi!</span>'}</div>${vang5.length ? `<b>🏆 Bảng vàng từ trước tới nay</b><div class="bnTop5">${vang5.map((p, i) => `<span>${['🥇', '🥈', '🥉', '4.', '5.'][i]} ${C.CAP[p.c][2]} ${p.i === myId ? 'Bạn' : esc(p.n)} <b>${num(p.v)}</b></span>`).join('')}</div>` : ''}`;
    box.querySelectorAll('[data-dan]').forEach((c) => { const x = c.getContext('2d'), k = +c.dataset.dan; x.scale(1.3, 1.3); BancaDan.net(x, k, 92, 50, 42, .35, 1, .95); x.translate(38, 88); x.rotate(-.5); BancaDan.bullet(x, k, 9, 1.05); });
    box.querySelectorAll('[data-lv]').forEach((c) => { const x = c.getContext('2d'); x.translate(92, 138); x.scale(1.3, 1.3); BancaLinh.draw(x, c.dataset.lv, 1); });
    box.querySelectorAll('[data-bang]').forEach((c) => { const f = C.FISH[+c.dataset.bang], x = c.getContext('2d'), z = Math.min(1.3, 36 / f.r); x.translate(75, 50); x.scale(z, z); BancaArt.draw(x, f.id, f.r, 1); });
    box.querySelectorAll('[data-g]').forEach((c) => { const x = c.getContext('2d'); x.translate(92, 116); x.scale(1.65, 1.65); BancaSung.draw(x, c.dataset.g, false, 0, 1, .35); }); box.scrollTop = y;
  }
  $('#bnInfo').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.doi) { sendMsg({ t: 'bn_doi', i: +b.dataset.doi }); sendMsg({ t: 'bn_qua' }); } if (b.dataset.kieu) sendMsg({ t: 'bn_kieu', i: +b.dataset.kieu, mua: b.dataset.mua ? 1 : 0 }); if (b.dataset.linh) sendMsg({ t: 'bn_linh', i: +b.dataset.linh, mua: b.dataset.mua ? 1 : 0 }); if (b.dataset.sung) sendMsg({ t: 'bn_sung', i: +b.dataset.sung }); Sound.play('click'); });
  function bienAi() { // biển nhỏ góc trên trái: ải hành trình đang làm tới đâu
    const A = ai(); if (!A || mine < 0) return; const n = Math.min(A.n, ME.prog.stats.caAiN || 0), w = 236, x = 14, y = 12; g.save(); g.fillStyle = 'rgba(4,24,48,.72)'; g.beginPath(); g.roundRect(x, y, w, 40, 10); g.fill(); line('rgba(255,226,122,.55)', 1.5); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffe27a'; g.font = "800 12.5px 'Segoe UI',sans-serif"; g.fillText(`${A.bt} Ải ${A.i + 1}/40`, x + 9, y + 11); g.textAlign = 'right'; g.fillText(`${n}/${A.n}`, x + w - 9, y + 11);
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = "600 12px 'Segoe UI',sans-serif"; g.fillText(A.txt.length > 34 ? A.txt.split(',')[0] : A.txt, x + 9, y + 26); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 9, y + 34, w - 18, 3); g.fillStyle = '#7dff9a'; g.fillRect(x + 9, y + 34, (w - 18) * n / A.n, 3); g.restore();
  }
  function aiHTML() { // bản đồ hành trình ở đầu bảng Đơn hàng
    const s = ME.prog.stats, i = s.caAi || 0, A = ai(); return `<b>⛵ Hành trình biển Đông, ${i}/40 ải</b><p class="bnHow">${A ? `${A.bt} <b>${A.vung}</b>, ải ${i % 5 + 1}: ${A.txt}. Thưởng 🎟️ ${num(A.ve)}.` : 'Bạn đã tới Long Cung, xin chào Thuyền trưởng biển Đông!'}</p>${A ? `<div class="bnThanh"><u style="width:${Math.min(100, (s.caAiN || 0) / A.n * 100)}%"></u><span>${Math.min(A.n, s.caAiN || 0)}/${A.n}</span></div>` : ''}<div class="bnVung">${C.AI.VUNG.map((v, k) => { const xong = Math.max(0, Math.min(5, i - k * 5)); return `<div class="${xong === 5 ? 'co' : k * 5 <= i ? 'dang' : ''}"><i>${v[0]}</i><b>${v[1]}</b><span>${'●'.repeat(xong)}${'○'.repeat(5 - xong)}</span></div>`; }).join('')}</div>`;
  }
  function donHTML() { // tờ đơn hàng hôm nay
    const D = don(), xong = D.filter((q) => q.co >= q.n).length; $('#bnInfo').innerHTML = aiHTML() + `<b>📋 Đơn hàng hôm nay của ông Cường</b><p class="bnHow">Hạ đủ loài trong đơn là có phiếu quà, đạn cỡ nào cũng tính. Xong cả ba đơn được thêm ${C.DON.THEM} phiếu. Nửa đêm đổi đơn mới.</p><div class="bnDonG">${D.map((q) => `<div class="${q.co >= q.n ? 'co' : ''}"><canvas width="200" height="120" data-n="${q.k}"></canvas><b>${C.FISH[q.k].name}</b><i><u style="width:${q.co / q.n * 100}%"></u></i><span>${q.co >= q.n ? '✅ Xong' : `${q.co}/${q.n}`} · 🎟️ ${q.ve}</span></div>`).join('')}</div><p class="bnHow">${xong === 3 ? 'Xong hết rồi, mai quay lại nghen!' : 'Mẹo: bật 🎯 Tự bắn rồi bấm nút bên cạnh cho tới 📋 Đơn hàng, súng sẽ tự nhắm đúng loài đang cần.'}</p><b>🎴 Thẻ bingo cá hôm nay</b><p class="bnHow">Hạ loài nào trên thẻ thì ô đó được đánh dấu, ô giữa là trùm bất kỳ. Mỗi hàng ngang, dọc, chéo được ${C.BINGO.HANG} phiếu, đủ cả thẻ thêm ${C.BINGO.DU} phiếu.</p><div class="bnBi">${S.bnBingo(ME.prog.day).map((q, i) => `<div class="${biCo() >> i & 1 ? 'co' : ''}"><canvas width="160" height="96" data-n="${q < 0 ? C.FISH.findIndex((f) => f.id === 'rong') : q}"></canvas><span>${q < 0 ? 'Trùm bất kỳ' : C.FISH[q].name}</span></div>`).join('')}</div>`;
    $('#bnInfo').querySelectorAll('canvas').forEach((c) => { const f = C.FISH[+c.dataset.n], x = c.getContext('2d'), z = Math.min(1.7, c.height * .4 / f.r); x.translate(c.width / 2, c.height / 2); x.scale(z, z); BancaArt.draw(x, f.id, f.r, 1); });
  }
  const panel = (k) => { info = info === k ? false : k; quaKey = ''; $('#bnInfo').innerHTML = ''; if (info === 'qua') sendMsg({ t: 'bn_qua' }); if (info) sendMsg({ t: 'bn_so' }); bar(); };
  let so = null; // số con đã hạ và kỷ lục từng loài, máy chủ gửi khi mở bảng hệ số
  const xep = () => [...C.FISH.keys()].sort((a, b) => C.FISH[a].x - C.FISH[b].x), huy = (n) => { const b = so ? S.huyBac(n, so.n[n]) : 0; return b ? S.HUY.BT[b - 1] : ''; };
  function the(n) { // thẻ của một loài: hình lớn đang bơi, số con đã hạ, huy chương kế tiếp
    const f = C.FISH[n], d = so ? so.n[n] : 0, b = S.huyBac(n, d), moc = S.huyMoc(n), ke = moc[b], ds = xep(), vt = ds.indexOf(n), el = $('#bnInfo');
    el.innerHTML = `<div class="bnThe ${f.boss || f.sp === 'raid' ? 'boss' : ''}"><div class="bnTheT"><button type="button" data-di="${ds[(vt + ds.length - 1) % ds.length]}" aria-label="Loài trước">◀</button><b>${f.name}</b><button type="button" data-di="${ds[(vt + 1) % ds.length]}" aria-label="Loài sau">▶</button></div><canvas width="640" height="340"></canvas><div class="bnTheS"><span>Hệ số <b>×${payOf(f)}</b></span><span>Đã hạ <b>${num(d)}</b> con</span><span>Ăn lớn nhất <b>${so && so.m[n] ? fmt(so.m[n]) : 'chưa có'}</b></span></div>${f.tip ? `<p class="bnHow">${f.tip}</p>` : ''}<div class="bnTheH">${moc.map((q, i) => `<span class="${b > i ? 'co' : ''}">${S.HUY.BT[i]}<small>${q} con<br>+${S.HUY.VE[i]} phiếu</small></span>`).join('')}</div><i class="bnTheB"><u style="width:${ke ? Math.min(100, d / ke * 100) : 100}%"></u></i><p class="bnHow">${ke ? `Còn ${num(ke - d)} con nữa tới huy chương ${S.HUY.TEN[b]}` : 'Đủ ba huy chương loài này rồi!'}</p><button type="button" data-di="ve">↩ Về bảng hệ số</button></div>`;
    el.scrollTop = 0; el.querySelectorAll('[data-di]').forEach((q) => { q.onclick = () => { Sound.play('click'); if (q.dataset.di === 've') help(); else the(+q.dataset.di); }; });
    const c = el.querySelector('canvas'), x = c.getContext('2d'), z = Math.min(2.6, 118 / f.r), t0 = performance.now(), ve = () => { if (!c.isConnected) return; const t = (performance.now() - t0) / 1000, q = x.createLinearGradient(0, 0, 0, 340); q.addColorStop(0, '#2a9ac8'); q.addColorStop(1, '#07304e'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = q; x.fillRect(0, 0, 640, 340); x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(i * 150 - 30 + Math.sin(t * .5 + i) * 20, 0); x.lineTo(i * 150 + 30, 0); x.lineTo(i * 150 - 40, 340); x.lineTo(i * 150 - 150, 340); x.fill(); } x.save(); x.translate(320 + Math.sin(t * .8) * 24, 176 + Math.sin(t * 1.3) * 9); x.scale(z, z); const cu = BancaArt.mau; BancaArt.mau = 1; if (f.nac || f.mau) BancaArt.nac = Math.floor(t / 2) % (f.nac || f.mau).length; BancaArt.draw(x, f.id, f.r, t); BancaArt.mau = cu; BancaArt.nac = 0; x.restore(); requestAnimationFrame(ve); }; ve();
  }
  let loc = 0; // sổ cá đang lọc theo nhóm nào
  const LOC = [['Tất cả', () => true], ['Cá nhỏ', (f) => !f.boss && !f.sp && f.x <= 12], ['Cá lớn', (f) => !f.boss && !f.sp && f.x > 12], ['✨ Có phép', (f) => !!f.sp && f.sp !== 'raid'], ['👹 Trùm', (f) => !!f.boss || f.sp === 'raid'], ['❔ Chưa có', (f, n) => !S.dexHas(dex(), n)]];
  function locCa() { let co = 0; $('#bnInfo').querySelectorAll('[data-loai]').forEach((q) => { const n = +q.dataset.loai, hien = LOC[loc][1](C.FISH[n], n); q.classList.toggle('hidden', !hien); co += hien; }); $('#bnInfo').querySelectorAll('[data-loc]').forEach((q) => q.classList.toggle('on', +q.dataset.loc === loc)); $('#bnInfo .bnGrid').classList.toggle('trong', !co); }
  function help() {
    $('#bnInfo').innerHTML = `<b>Hạ được con nào thì ăn tiền đạn × hệ số</b><p class="bnHow">📘 Sổ cá của bạn: <b>${S.dexCount(dex())}/${C.FISH.length}</b> loài. Đủ bộ được danh hiệu Vua Biển. Chạm một loài để xem kỷ lục và huy chương.</p><div class="bnLoc">${LOC.map(([t], i) => `<button data-loc="${i}" class="${i === loc ? 'on' : ''}">${t} <small>${C.FISH.filter((f, n) => LOC[i][1](f, n)).length}</small></button>`).join('')}</div><div class="bnGrid">${xep().map((n) => { const f = C.FISH[n]; return `<div data-loai="${n}" class="${f.boss ? 'boss' : ''} ${S.dexHas(dex(), n) ? 'da' : ''}"><canvas width="150" height="96" data-n="${n}"></canvas><span>${huy(n)} ${f.name}</span><i>×${payOf(f)}</i>${f.tip ? `<em>${f.tip}</em>` : ''}</div>`; }).join('')}</div><p class="bnHow"><b>🌊 Sóng lớn</b>: vài phút một lần cuốn sạch bể, đổi cảnh rồi thả đội hình cá xếp chữ, xoay vòng, đám rước trùm.</p><p class="bnHow"><b>🐉 Trùm chung</b>: Thuồng Luồng ba đầu, Ngư Tinh và Hồ Tinh chín đuôi thay phiên trồi lên giữa bể 90 giây, có thanh máu. Viên nào trúng cũng có thể rơi thưởng ngay (tới ×20, ×50 hoặc ×100); hạ được thì cả bàn chia phiếu theo công.</p><p class="bnHow"><b>🧧 Mưa lì xì</b>: năm tới tám phút một lần, chạm bao đỏ đang rơi để lượm phiếu, mỗi trận tối đa ${C.MUA.TRAN} bao.</p><p class="bnHow"><b>🔮 Bảy viên ngọc</b>: hạ cá thỉnh thoảng nhặt được ngọc, đạn to và cá to thì dễ có hơn. Đủ bảy viên (cột bên phải bể), Rồng Thần hiện ra quay thưởng 500 tới 10.000 phiếu.</p><p class="bnHow"><b>🎯 Nhiệm vụ cả bể</b>: cả bàn cùng hạ đủ số con được giao trong một phút. Ai hạ được dù chỉ một con cũng được chọn một trong ba rương phiếu (100 tới 2.000 phiếu).</p>
      <p class="bnHow"><b>🪙 Xu ông Cường</b>: ${num(C.XU)} xu chợ đổi 1 xu ông Cường, mỗi xu bắn được ${C.DIEM} điểm. Chạm ô tiền trên đầu để mua thêm hay đổi lại. Đứng dậy thì ông Cường tự đổi hết về xu chợ, đúng giá lúc mua.</p><p class="bnHow"><b>🌟 Siêu Pháo</b>: mỗi viên trúng cá cất ${Math.round(C.SIEU * 100)}% tiền đạn vào bình của bạn (vòng quanh nút Siêu Pháo), phần này nằm trong ${Math.round(C.RTP * 100)}% hoàn vốn. Đầy bình thì bắn một phát thật lớn, không tốn tiền. Đứng dậy bình vẫn giữ nguyên.</p>
      <p class="bnHow"><b>👑 Cá vua</b>: có vương miện và vòng vàng, hạ được thì ăn luôn cả đàn cùng loại.</p><p class="bnHow"><b>🏮 Hũ Thần Tài</b>: mỗi viên trúng cá góp ${Math.round(C.JACKPOT * 100)}% vào hũ và có cơ may nổ hũ, đạn càng to cơ may càng cao.</p><small>Cá càng to càng khó hạ. Súng nào, vũ khí nào cũng hoàn vốn trung bình ${Math.round(C.RTP * 100)}%, hên xui thật. Đạn dội thành bể tới khi trúng cá, chưa trúng mà bạn rời bàn thì được trả lại.</small>`;
    BancaArt.mau = raid ? raid.mau / raid.dau : 1; $('#bnInfo').querySelectorAll('canvas').forEach((c) => { const f = C.FISH[+c.dataset.n], x = c.getContext('2d'), z = Math.min(1.3, 36 / f.r); x.translate(75, 50); x.scale(z, z); BancaArt.draw(x, f.id, f.r, 1); }); $('#bnInfo').querySelectorAll('[data-loai]').forEach((q) => { q.onclick = () => { Sound.play('click'); the(+q.dataset.loai); }; }); $('#bnInfo').querySelectorAll('[data-loc]').forEach((q) => { q.onclick = () => { loc = +q.dataset.loc; locCa(); }; }); locCa();
  }
  function mucHTML() { $('#bnInfo').innerHTML = `<b>Chọn mức đạn, tính bằng điểm mỗi viên</b><div class="bnMucG">${C.BETS.map((b, i) => `<button type="button" data-muc="${i}" class="${i === bi ? 'on' : ''}" style="--m:${COL[S.bnBac(i)]}">${b / C.DV}</button>`).join('')}</div><p class="bnHow">${C.DIEM} điểm là 1 xu ông Cường. Đạn to thì ăn nhiều và được nhiều phiếu hơn, tỉ lệ trúng như nhau.</p>`; }
  $('#bnInfo').addEventListener('click', (e) => { const b = e.target.closest('[data-muc]'); if (!b) return; info = false; step(+b.dataset.muc - bi); });
  const step = (d) => { bi = clamp(bi + d, 0, C.BETS.length - 1); store.set('chotet_diem', C.BETS[bi] / C.DV); Sound.play('click'); bar(); };
  const point = (e) => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H }; };
  function pick(x, y) { let best = null, d = 1e9; const T = now(); for (const f of fish.values()) { const p = S.fishPos(f, T), r = C.FISH[f.k].r, q = Math.hypot(p.x - x, p.y - y); if (inView(p) && q < r + 16 && q / r < d) { d = q / r; best = f.i; } } return best; }
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#bnInfo') || e.target.closest('#bnRuong') || e.target.closest('button')) return; e.preventDefault(); if (mine < 0) return; mouse = point(e);
    const seat = Math.floor(mouse.x / (W / C.SEATS)); // chạm vào ghế trống ở đáy bể thì dời qua đó
    if (mouse.y > H - 62 && seat >= 0 && seat < C.SEATS && seat !== mine && (!seats[seat] || seats[seat].may)) return sendMsg({ t: 'bn_sit', i: seat });
    if (chamBao(mouse.x, mouse.y)) return;
    if (armed) return sieuPhao(mouse.x, mouse.y);
    if (lockOn) { const id = pick(mouse.x, mouse.y); if (id !== null) lock = id; }
    if (lock === null) ang = aimAt(mouse.x, mouse.y); else { const f = fish.get(lock); if (f) { const p = S.fishPos(f, now()); ang = aimAt(p.x, p.y); } }
    down = true; fire(performance.now()); /* bắn ngay, đợi khung hình sau thì máy yếu chạm nhanh sẽ mất phát */ try { stage.setPointerCapture(e.pointerId); } catch { }
  });
  stage.addEventListener('pointermove', (e) => { mouse = point(e); if (lock === null) ang = aimAt(mouse.x, mouse.y); }); for (const q of ['pointerup', 'pointercancel']) stage.addEventListener(q, () => { down = false; });
  for (const [id, d] of [['#bnUp', 1], ['#bnDn', -1]]) { let h = 0; const thoi = () => { clearTimeout(h); h = 0; }; $(id).addEventListener('pointerdown', () => { thoi(); step(d); const lap = () => { step(d); h = setTimeout(lap, 75); }; h = setTimeout(lap, 380); }); for (const q of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(q, thoi); $(id).addEventListener('click', (e) => { if (!e.detail) step(d); }); } $('#bnMuc').addEventListener('click', () => panel('dan')); $('#bnAuto').addEventListener('click', () => { auto = !auto; bar(); }); $('#bnTia').addEventListener('click', doiTia); $('#bnNham').addEventListener('click', () => { nham = (nham + 1) % 4; store.set('chotet_nham', nham); lock = null; Sound.play('click'); if (nham === 3 && don().every((q) => q.co >= q.n)) addFeed('📋 Đơn hôm nay xong hết rồi, súng bắn tự do nghen'); bar(); }); $('#bnDon').addEventListener('click', () => panel('don')); $('#bnSieu').addEventListener('click', arm); $('#bnMoney').addEventListener('click', () => panel('quay')); $('#bnHelp').addEventListener('click', () => panel('help')); $('#bnQua').addEventListener('click', () => panel('qua')); $('#bnX').addEventListener('click', () => hide());
  addEventListener('keydown', (e) => {
    if (!on || modalKind || window.BT_SOAN) return; e.stopImmediatePropagation(); if (document.activeElement === chatEl) { if (e.code === 'Escape') chatEl.blur(); return; } if (e.key === 'Enter') { down = false; e.preventDefault(); openChat(); return; }
    if (e.code === 'Escape') { if (info) { info = false; bar(); } else if (armed) { armed = null; bar(); } else hide(); } else if (e.code === 'Space') { down = true; if (!e.repeat) fire(performance.now()); e.preventDefault(); }
    else if ((e.code === 'ArrowUp' || e.code === 'KeyE')) step(1); else if ((e.code === 'ArrowDown' || e.code === 'KeyQ')) step(-1);
    else if (!e.repeat && e.code === 'KeyP') { e.preventDefault(); BangTin.chup(); } else if (!e.repeat && e.code === 'KeyR') doiTia(); else if (!e.repeat && e.code === 'KeyT') { auto = !auto; bar(); }
    else if (!e.repeat && e.code === 'KeyZ') sieuPhao(mouse.x, mouse.y);
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { lock = null; ang = Math.max(-1.45, ang - .06); } else if (e.code === 'ArrowRight' || e.code === 'KeyD') { lock = null; ang = Math.min(1.45, ang + .06); }
  }, true);
  addEventListener('keyup', (e) => { if (on && e.code === 'Space') { down = false; e.preventDefault(); } }, true);
  addEventListener('blur', () => { down = false; }); addEventListener('resize', () => { if (on) resize(); });
  function side(el) { // bảng bên phải khi đứng ở sạp
    const who = (st.banca && st.banca.who) || [], jar = (st.banca && st.banca.pot) || 0, kl = st.banca && st.banca.kl, key = 'bn' + who.join('|') + '|' + jar + '|' + kl + '|' + S.dexCount(dex()); if (key === sideKey) return; sideKey = key;
    el.innerHTML = `<h3>🐟 SẠP BẮN CÁ ÔNG CƯỜNG</h3><p class="note12" style="margin-top:0">"Vô đây con, súng chú mới lau dầu, nghe đâu có nàng tiên cá ghé bể đó!"</p>
      <div class="bnSeats">${Array.from({ length: C.SEATS }, (_, i) => `<span class="${who[i] ? 'on' : ''}">${who[i] ? esc(who[i]) : 'Trống'}</span>`).join('')}</div>
      ${jar ? `<p class="center" style="margin:8px 0;font:900 18px 'Segoe UI',sans-serif;color:#ffe27a">🏮 Hũ Thần Tài: ${S.fmt(jar)}</p>` : ''}${kl && C.FISH[kl[1]] ? `<p class="center" style="margin:8px 0">👑 Kỷ lục hôm nay: <b>${esc(kl[0])}</b> hạ ${C.FISH[kl[1]].name} <b style="color:#ffe27a">×${kl[2]}</b></p>` : ''}
      <button class="btn big" data-act="bnsit" ${who.length >= C.SEATS ? 'disabled' : ''}>🔫 NGỒI VÀO BẮN</button>
      <p class="note12 center">📘 Sổ cá của bạn: ${S.dexCount(dex())}/${C.FISH.length} loài</p>
      <div class="bnPay">${[...C.FISH].sort((a, b) => b.x - a.x).map((f) => `<span>${f.name} <b>×${payOf(f)}</b></span>`).join('')}</div><p class="note12">Đạn từ ${C.BETS[0] / C.DV} tới ${C.BETS[C.BETS.length - 1] / C.DV} điểm một viên. Ngồi vào là gặp ông Cường ở quầy: ${S.fmt(C.XU)} chợ đổi 1 xu ông Cường, bắn được ${C.DIEM} điểm, bắn xong đổi lại đúng giá. Hạ cá được phiếu đổi quà. Hoàn vốn trung bình ${Math.round(C.RTP * 100)}%. Chung một bể, ai hạ trước người đó ăn.</p>`;
  }
  return { onMsg, side, hide, sit: () => sendMsg({ t: 'bn_sit' }), get on() { return on; }, dbg: () => ({ mine, fish: fish.size, bullets: bullets.length, off, lock, frozen, xu: vi(), info, fx: fx.length }) };
})();
