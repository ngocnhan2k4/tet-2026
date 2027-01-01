'use strict';
/* Âm thanh Chợ Tết: nhạc nền chiptune ngũ cung + hiệu ứng, tạo hoàn toàn bằng WebAudio (không file, không bản quyền).
   Dùng: Sound.start() sau một cú bấm của người chơi; Sound.play('coin'); Sound.setVolume('music', 0.5). */
const Sound = (() => {
  let ac = null, master, musicG, sfxG, noiseBuf = null, timer = null, nextT = 0, step = 0;
  const vol = { music: 0.45, sfx: 0.7 };
  const last = {}; // chống phát dồn dập cùng một âm

  // Ngũ cung kiểu Bắc (Đô Rê Fa Son La), giọng Son: tên nốt → số MIDI
  const N = { G3: 55, A3: 57, C4: 60, D4: 62, F4: 65, G4: 67, A4: 69, C5: 72, D5: 74, F5: 77, G5: 79, A5: 81, C6: 84, E4: 64, E5: 76 };
  const NOEL = S.noelOpen(Date.now()); // dịp Noel: Jingle Bells (1857, hết bản quyền) đánh bằng đàn tranh
  // Giai điệu: mỗi phần tử = [nốt | null, số móc đơn]. 4 câu × 2 nhịp 4/4 = 64 móc đơn mỗi vòng.
  const JB = [['E5', 2], ['E5', 2], ['E5', 4], ['E5', 2], ['E5', 2], ['E5', 4], ['E5', 2], ['G5', 2], ['C5', 3], ['D5', 1], ['E5', 8],
    ['F5', 2], ['F5', 2], ['F5', 3], ['F5', 1], ['F5', 2], ['E5', 2], ['E5', 2], ['E5', 1], ['E5', 1]];
  const MEL = NOEL ? [...JB, ['E5', 2], ['D5', 2], ['D5', 2], ['E5', 2], ['D5', 4], ['G5', 4], ...JB, ['G5', 2], ['G5', 2], ['F5', 2], ['D5', 2], ['C5', 8]] : [
    ['G4', 2], ['A4', 1], ['C5', 1], ['D5', 2], ['C5', 1], ['A4', 1], ['G4', 2], ['F4', 2], ['G4', 4],
    ['C5', 2], ['D5', 1], ['F5', 1], ['G5', 2], ['F5', 1], ['D5', 1], ['C5', 2], ['D5', 2], ['A4', 4],
    ['G5', 1], ['F5', 1], ['D5', 2], ['F5', 1], ['D5', 1], ['C5', 2], ['A4', 1], ['C5', 1], ['D5', 2], ['G4', 4],
    ['A4', 2], ['C5', 2], ['D5', 1], ['C5', 1], ['A4', 2], ['G4', 1], ['F4', 1], ['D4', 2], ['G4', 4],
  ];
  const BASS = NOEL ? ['C4', 'G3', 'C4', 'G3', 'C4', 'G3', 'C4', 'G3', 'F4', 'C4', 'C4', 'G3', 'D4', 'G3', 'G3', 'G3', 'C4', 'G3', 'C4', 'G3', 'C4', 'G3', 'C4', 'G3', 'F4', 'C4', 'C4', 'G3', 'G3', 'G3', 'C4', 'C4'] : ['G3', 'G3', 'C4', 'C4', 'F4', 'F4', 'G3', 'G3', 'C4', 'C4', 'D4', 'D4', 'A3', 'A3', 'G3', 'G3']; // mỗi phần tử = 4 móc đơn
  const melSteps = []; // trải giai điệu ra theo từng móc đơn
  for (const [n, len] of MEL) { melSteps.push({ n, len }); for (let i = 1; i < len; i++) melSteps.push(null); }
  const LOOP = melSteps.length, EIGHTH = 60 / (NOEL ? 168 : 104) / 2; // 104 BPM, Noel nhanh hơn

  const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const moLoa = () => { const mo = ac.resume(); if (mo) mo.catch(() => { }); };
  function ensure() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    musicG = ac.createGain(); musicG.gain.value = vol.music * 0.5; musicG.connect(master);
    sfxG = ac.createGain(); sfxG.gain.value = vol.sfx; sfxG.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    document.addEventListener('visibilitychange', () => { if (!ac) return; if (!document.hidden) return moLoa(); const lam = ac.suspend(); if (lam) lam.catch(() => { }); });
    for (const k of ['click', 'touchend', 'keydown']) document.addEventListener(k, () => { if (ac.state !== 'running' && !document.hidden) moLoa(); }, { capture: true, passive: true }); // iPhone trong Zalo, hoặc vừa nghe điện thoại xong: loa chưa mở thì chạm lần sau mở lại
    return true;
  }
  // ---- khối dựng ----
  function tone(dest, type, f, t, dur, peak, { slide, vib, attack = 0.005, filter } = {}) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filter) { const f2 = ac.createBiquadFilter(); f2.type = filter[0]; f2.frequency.value = filter[1]; if (filter[2]) f2.Q.value = filter[2]; o.connect(f2); node = f2; }
    node.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dest, t, dur, peak, type = 'bandpass', f = 1800, q = 1) {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  // ---- nhạc nền ----
  let arcade = false; // đang ngồi bắn cá: nhạc nhanh, thêm trống dồn
  function schedule() {
    const beat = arcade ? Math.min(EIGHTH, 60 / 138 / 2) : EIGHTH;
    while (nextT < ac.currentTime + 0.35) {
      const i = step % LOOP, t = nextT;
      const m = melSteps[i];
      if (m && m.n) { // "đàn tranh": gảy tắt nhanh + một chút rung
        tone(musicG, 'triangle', freq(N[m.n]), t, EIGHTH * m.len * 0.95, 0.22, { vib: m.len >= 2 ? [5.5, 4] : null });
        tone(musicG, 'square', freq(N[m.n]) * 2, t, 0.09, 0.03, { filter: ['lowpass', 2400] });
      }
      if (i % 4 === 0) { const b = BASS[Math.floor(i / 4) % BASS.length]; tone(musicG, 'triangle', freq(N[b]) / 2, t, EIGHTH * 3.6, 0.2); }
      if (i % 4 === 0) tone(musicG, 'sine', 140, t, 0.16, 0.35, { slide: 45 }); // trống
      if (i % 4 === 2) tone(musicG, 'square', 1250, t, 0.035, 0.05, { filter: ['bandpass', 1300, 6] }); // mõ
      if (NOEL && i % 2 === 0) noise(musicG, t, 0.07, 0.07, 'highpass', 8000); // lục lạc
      if (i % 16 === 14) noise(musicG, t, 0.25, 0.05, 'highpass', 6000); // chũm chọe
      if (arcade) { if (i % 2 === 1) noise(musicG, t, 0.05, 0.09, 'highpass', 7000); if (i % 4 === 2) { tone(musicG, 'sine', 130, t, 0.14, 0.3, { slide: 48 }); noise(musicG, t, 0.09, 0.1, 'bandpass', 1900, 0.8); } }
      nextT += beat; step++;
    }
  }
  function startMusic() {
    if (!ensure() || timer || vol.music <= 0) return;
    nextT = ac.currentTime + 0.1; step = 0; schedule(); timer = setInterval(schedule, 90);
  }
  function stopMusic() { if (timer) { clearInterval(timer); timer = null; } }

  // ---- hiệu ứng ----
  const FX = {
    click(t) { tone(sfxG, 'square', 1800, t, 0.03, 0.06, { filter: ['lowpass', 3000] }); },
    sap(t) { noise(sfxG, t, 0.05, 0.16, 'bandpass', 2100, 3); tone(sfxG, 'square', 760, t, 0.05, 0.05, { slide: 420, filter: ['lowpass', 2400] }); }, // hai sào tre gõ vào nhau
    coin(t) { tone(sfxG, 'square', 988, t, 0.08, 0.12); tone(sfxG, 'square', 1319, t + 0.07, 0.22, 0.12); },
    win(t) { [523, 659, 784, 1047].forEach((f, i) => tone(sfxG, 'square', f, t + i * 0.08, 0.16, 0.1, { filter: ['lowpass', 3500] })); },
    lose(t) { tone(sfxG, 'sawtooth', 440, t, 0.45, 0.08, { slide: 140, filter: ['lowpass', 1400] }); },
    notify(t) { tone(sfxG, 'triangle', 880, t, 0.25, 0.15); tone(sfxG, 'triangle', 1320, t + 0.09, 0.3, 0.1); },
    secret(t) { tone(sfxG, 'sine', 660, t, 0.2, 0.1, { slide: 990 }); },
    ach(t) { [784, 880, 1047, 1319, 1568].forEach((f, i) => tone(sfxG, 'triangle', f, t + i * 0.07, 0.35, 0.13)); },
    ban(t) { tone(sfxG, 'square', 620, t, 0.09, 0.07, { slide: 180, filter: ['lowpass', 1800] }); noise(sfxG, t, 0.05, 0.12, 'bandpass', 1400, 1.5); },
    luoi(t) { noise(sfxG, t, 0.12, 0.14, 'lowpass', 900, 1); tone(sfxG, 'sine', 330, t, 0.09, 0.06, { slide: 520 }); },
    dice(t) { for (let i = 0; i < 10; i++) noise(sfxG, t + i * 0.06 + Math.random() * 0.02, 0.04, 0.35, 'bandpass', 2500 + Math.random() * 1500, 4); },
    card(t) { noise(sfxG, t, 0.07, 0.3, 'highpass', 3500); },
    deal(t) { for (let i = 0; i < 3; i++) noise(sfxG, t + i * 0.11, 0.07, 0.28, 'highpass', 3500); },
    phao(t) { // dây pháo nổ đì đùng
      for (let i = 0; i < 18; i++) { const tt = t + i * 0.055 + Math.random() * 0.04; noise(sfxG, tt, 0.06, 0.5, 'bandpass', 900 + Math.random() * 1400, 0.8); tone(sfxG, 'sine', 180, tt, 0.05, 0.25, { slide: 60 }); }
    },
    coi(t) { // còi xe: bíp bíp
      for (const d of [0, 0.2]) { tone(sfxG, 'square', 415, t + d, 0.14, 0.14, { filter: ['lowpass', 2200] }); tone(sfxG, 'square', 523, t + d, 0.14, 0.11, { filter: ['lowpass', 2200] }); }
    },
    chuong(t) { for (const d of [0, 0.16]) { tone(sfxG, 'triangle', 2100, t + d, 0.22, 0.2); tone(sfxG, 'sine', 2800, t + d, 0.18, 0.1); } }, // chuông xe đạp
    ...Object.fromEntries([98, 131, 165, 196, 262].map((f, i) => ['cong' + i, (t) => { tone(sfxG, 'sine', f, t, 2.1 - i * .2, .42, { vib: [5, f * .006] }); tone(sfxG, 'sine', f * 2.02, t, 1.4, .16); tone(sfxG, 'triangle', f * 2.98, t, .8, .09); tone(sfxG, 'sine', f * 5.4, t, .25, .05); noise(sfxG, t, .05, .16, 'lowpass', 900); }])), // cồng chiêng
    pop(t) { noise(sfxG, t, 0.25, 0.35, 'lowpass', 1200); tone(sfxG, 'sine', 120, t, 0.2, 0.3, { slide: 40 }); },
    snow(t) { noise(sfxG, t, 0.12, 0.45, 'lowpass', 1500); noise(sfxG, t + 0.03, 0.2, 0.15, 'highpass', 5000); },
    hit(t) { tone(sfxG, 'sine', 160, t, 0.12, 0.4, { slide: 50 }); noise(sfxG, t, 0.08, 0.3, 'lowpass', 900); },
    miss(t) { noise(sfxG, t, 0.15, 0.18, 'bandpass', 2200, 0.7); },
    no(t) { noise(sfxG, t, 0.5, 0.55, 'lowpass', 700, 1); tone(sfxG, 'sine', 130, t, 0.45, 0.45, { slide: 35 }); noise(sfxG, t + 0.05, 0.3, 0.2, 'highpass', 2500); }, // bom nổ
    laser(t) { tone(sfxG, 'sawtooth', 1400, t, 0.6, 0.13, { slide: 220, filter: ['lowpass', 3200] }); tone(sfxG, 'square', 2200, t, 0.5, 0.05, { slide: 500 }); },
    trong(t) { [0, .28, .56, .7, .84].forEach((d, i) => { tone(sfxG, 'sine', i > 1 && i < 4 ? 118 : 88, t + d, 0.5, 0.34); tone(sfxG, 'triangle', 236, t + d, 0.12, 0.08); noise(sfxG, t + d, 0.06, 0.12, 'lowpass', 900); }); }, // trống đồng
    bang(t) { [1568, 2093, 2637, 3136].forEach((f, i) => tone(sfxG, 'sine', f, t + i * 0.09, 0.4, 0.09)); noise(sfxG, t, 0.6, 0.1, 'highpass', 6000); }, // đóng băng
    dien(t) { for (let i = 0; i < 8; i++) { noise(sfxG, t + i * 0.05, 0.035, 0.3, 'bandpass', 3000 + Math.random() * 3000, 3); tone(sfxG, 'sawtooth', 90 + i * 30, t + i * 0.05, 0.04, 0.12); } },
    bao(t) { for (let i = 0; i < 3; i++) { tone(sfxG, 'square', 660, t + i * 0.36, 0.17, 0.1, { filter: ['lowpass', 2400] }); tone(sfxG, 'square', 440, t + i * 0.36 + 0.18, 0.17, 0.1, { filter: ['lowpass', 2400] }); } }, // còi báo trùm
    crow(t) { // gà gáy: Ò ó o o
      const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain();
      o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2;
      lfo.frequency.value = 28; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
      const pts = [[0, 520], [0.12, 880], [0.35, 760], [0.5, 1040], [0.95, 980], [1.25, 620]];
      o.frequency.setValueAtTime(pts[0][1], t); for (const [dt, fr] of pts.slice(1)) o.frequency.linearRampToValueAtTime(fr, t + dt);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.04); g.gain.setValueAtTime(0.16, t + 1.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      o.connect(f); f.connect(g); g.connect(sfxG); o.start(t); lfo.start(t); o.stop(t + 1.35); lfo.stop(t + 1.35);
    },
  };
  function play(name, minGapMs = 60) {
    if (!ac || vol.sfx <= 0 || !FX[name] || ac.state !== 'running') return;
    const n = performance.now(); if (last[name] && n - last[name] < minGapMs) return; last[name] = n;
    try { FX[name](ac.currentTime + 0.01); } catch { }
  }
  function setVolume(kind, v) {
    vol[kind] = Math.max(0, Math.min(1, v));
    if (!ac) return;
    if (kind === 'music') { musicG.gain.setTargetAtTime(vol.music * 0.5, ac.currentTime, 0.05); if (vol.music <= 0) stopMusic(); else startMusic(); }
    else sfxG.gain.setTargetAtTime(vol.sfx, ac.currentTime, 0.05);
  }
  function start() { if (!ensure()) return; moLoa(); startMusic(); }
  function note(f, d = .3) { if (!ac || !(vol.sfx > 0)) return; const t = ac.currentTime + .004; tone(sfxG, 'triangle', f, t, d, .2, { vib: [5.5, 3] }); tone(sfxG, 'sine', f * 2, t, d * .6, .06); } // một nốt nhạc
  // tiếng đồ trong nhà: đàn piano, máy hát đĩa (ba khúc ngắn năm cung tự soạn), chó, mèo
  const KHUC = [[0, 2, 4, 7, 4, 2, 4, 0, 2, 4, 7, 9, 7], [7, 9, 12, 9, 7, 4, 7, 4, 2, 0, 2, 4, 0], [4, 4, 7, 9, 7, 4, 2, 4, 7, 2, 0, 2, 0]];
  function nha(k, s) {
    if (!ac || vol.sfx <= 0 || ac.state !== 'running') return; const t = ac.currentTime + .02;
    if (k === 'cho') for (const d of [0, .24]) { tone(sfxG, 'sawtooth', 420, t + d, .12, .13, { slide: 210, filter: ['lowpass', 1500] }); noise(sfxG, t + d, .07, .1, 'bandpass', 900, 1); }
    else if (k === 'meo') { tone(sfxG, 'triangle', 620, t, .22, .13, { slide: 880, vib: [6, 8] }); tone(sfxG, 'triangle', 880, t + .2, .34, .12, { slide: 520, vib: [6, 8] }); }
    else (KHUC[s] || KHUC[0]).forEach((n, i) => { const f = (k === 'dan' ? 262 : 349) * Math.pow(2, n / 12), q = t + i * .19; if (k === 'dan') { tone(sfxG, 'triangle', f, q, .5, .17); tone(sfxG, 'sine', f * 2, q, .3, .05); if (i % 4 === 0) tone(sfxG, 'sine', f / 2, q, .7, .1); } else tone(sfxG, 'square', f, q, .26, .07, { vib: [5.5, 4], filter: ['bandpass', 1500] }); });
  }
  return { start, play, note, nha, setVolume, arcade(v) { arcade = !!v; }, get volumes() { return { ...vol }; } };
})();
