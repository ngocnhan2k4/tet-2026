'use strict';
/* CHỢ TẾT — client: mạng, di chuyển, bảng chơi. Cảnh 3D nằm ở world3d.js (window.World3D) */
const T = S.TILE;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = S.fmt, sh = S.short; // 1.250.000 xu · 1,25tr
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { } },
};

/* =================== PIXEL ART =================== */
// sáu hình bầu cua nằm ở baucua-art.js (drawFace)

// hình con đua và gà chọi nằm ở con-art.js (drawRacer, drawCock)

/* ========== icon dataURL cho bảng ========== */
const iconCache = {};
function iconURL(kind, i) {
  const k = kind + i; if (iconCache[k]) return iconCache[k];
  const cv = document.createElement('canvas');
  if (kind === 'face') { cv.width = cv.height = 176; drawFace(cv.getContext('2d'), i, 4, 4, 21); }
  else { cv.width = cv.height = 176; (kind === 'cock' ? drawCock : drawRacer)(cv.getContext('2d'), i, 176); }
  return (iconCache[k] = cv.toDataURL());
}

/* =================== TRẠNG THÁI =================== */
const cv = $('#game'), ctx = cv.getContext('2d');
let VW = innerWidth, VH = innerHeight, DPR = 1, W3 = null; // W3: cảnh 3D, có sau khi world3d.js nạp xong
// Điện thoại/máy tính bảng: màn cảm ứng và không có chuột. Thêm ?mobile=1 vào link để ép giao diện điện thoại.
const IS_MOBILE = /[?&]mobile=1/.test(location.search) ||
  (matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches);
document.body.classList.toggle('mobile', IS_MOBILE);
if (IS_MOBILE) { const h = document.querySelector('#lookStep .hint'); if (h) h.textContent = 'Cầm ngang điện thoại · joystick góc trái để đi · vuốt màn hình để xoay góc nhìn · tới khu nào thì bảng chơi khu đó hiện ra'; }
function resize() {
  VW = innerWidth; VH = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(4e6 / (VW * VH))));
  cv.width = VW * DPR; cv.height = VH * DPR; if (W3) W3.resize(VW, VH);
  const portrait = innerHeight > innerWidth;
  document.body.classList.toggle('portrait', portrait);
  document.body.classList.toggle('landscape', !portrait);
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();

let ws = null, joined = false, myId = null, everWelcomed = false, kicked = false, lastIn = 0;
let session = store.get('chotet_session'), user = null;
try { user = JSON.parse(store.get('chotet_user') || 'null'); } catch { }
let st = null, ME = null, crowd = new Map(), crowdWho = {};
const me = { x: S.SPAWN.x, y: S.SPAWN.y, dir: 'down', face: 0, moving: false };
let look = { skin: 0, hair: 0, shirt: 0, pants: 0, style: 0 };
let myName = '';
const stuns = {}; // id -> đứng khựng vì pháo tới lúc nào
let selChip = 50000;
// cài đặt riêng từng máy: âm lượng nhạc, hiệu ứng, chế độ máy yếu
const settings = Object.assign({ music: 0.45, sfx: 0.7, low: false, autoDone: false, follow: true, talk: true }, (() => { try { return JSON.parse(store.get('chotet_settings') || '{}'); } catch { return {}; } })());
const saveSettings = () => store.set('chotet_settings', JSON.stringify(settings));
(function boot3D() {
  const fail = (e) => { console.error(e); $('#nogl').classList.remove('hidden'); };
  $('#noglBtn').addEventListener('click', () => location.reload());
  let hen = 0, lan = 0;
  addEventListener('mat3d', () => { // card đồ hoạ quá tải, trình duyệt thu cảnh 3D lại: chuyển sang chế độ nhẹ rồi chờ nó trả về
    lan++; settings.low = true; settings.autoDone = true; saveSettings(); addFeed('🔧 Card đồ hoạ quá tải, cảnh 3D đang được dựng lại...'); if (window.reportError) window.reportError(new Error("Mất cảnh 3D lần " + lan));
    clearTimeout(hen); hen = setTimeout(() => { if (W3 && W3.mat) fail('mất cảnh 3D'); }, 6000);
  });
  addEventListener('co3d', () => { clearTimeout(hen); $('#nogl').classList.add('hidden'); if (W3) W3.setLow(true); addFeed('✅ Cảnh 3D đã trở lại, game chuyển sang chế độ nhẹ cho êm. Đổi lại trong ⚙ Cài đặt.'); });
  const init = () => { try { window.World3D.init($('#world'), { mobile: IS_MOBILE, low: settings.low }); W3 = window.World3D; W3.setFollow(settings.follow); W3.resize(VW, VH); if (W3.cpu()) { settings.low = true; W3.setLow(true); setTimeout(() => addFeed('⚠️ Trình duyệt chưa dùng card đồ hoạ nên game sẽ giật. Vào Cài đặt trình duyệt → Hệ thống → bật "Dùng tăng tốc đồ hoạ khi có sẵn", rồi mở lại trình duyệt.', 'big'), 4000); } } catch (e) { fail(e); } };
  if (window.World3D) init(); else { addEventListener('world3d', init, { once: true }); addEventListener('load', () => { if (!window.World3D) fail('Không nạp được world3d.js'); }); }
})();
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
    const ruLink = new URLSearchParams(location.search).get('ru'); if (ruLink && /^[a-z0-9_]{3,20}$/.test(ruLink)) store.set('chotet_ru', ruLink); // vào bằng link mời
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === m));
    $('#aPass2Wrap').classList.toggle('hidden', m !== 'signup');
    $('#aPass').autocomplete = m === 'signup' ? 'new-password' : 'current-password';
    $('#authBtn').textContent = m === 'signup' ? 'TẠO TÀI KHOẢN ▶' : 'ĐĂNG NHẬP ▶';
    $('#authHint').textContent = m === 'signup'
      ? 'Tên đăng nhập 3–20 ký tự: chữ thường không dấu, số, dấu _. Mật khẩu tối thiểu 6 ký tự. Quên mật khẩu là không lấy lại được.'
      : 'Chưa có tài khoản? Chọn tab Đăng ký.';
    if (m === 'signup') $('#authHint').textContent += ' Đã có tài khoản thì chọn tab Đăng nhập.';
    $('#authErr').textContent = '';
  };
  if (store.get('chotet_session') === null) setMode('signup'); // máy chưa vào chợ lần nào thì mở sẵn tab Đăng ký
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
      const r = await fetch('/api/' + mode, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password, ref: mode === 'signup' ? store.get('chotet_ru') || undefined : undefined }) });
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
  const labels = { style: 'Kiểu', skin: 'Da', hair: 'Tóc', shirt: 'Áo', pants: 'Quần' };
  const wrap = $('#pickers');
  for (const k of Object.keys(labels)) {
    const row = document.createElement('div'); row.className = 'pick';
    row.innerHTML = `<span>${labels[k]}</span>` + S.LOOKS[k].map((col, i) => k === 'style' ? `<div class="sw txt" data-k="${k}" data-i="${i}">${col}</div>` : `<div class="sw" data-k="${k}" data-i="${i}" style="background:${col}"></div>`).join('');
    wrap.appendChild(row);
  }
  const mark = () => wrap.querySelectorAll('.sw').forEach((el) => el.classList.toggle('on', look[el.dataset.k] === +el.dataset.i));
  wrap.addEventListener('click', (e) => { const s = e.target.closest('.sw'); if (!s) return; look[s.dataset.k] = +s.dataset.i; mark(); });
  mark();
  let pv = null, pt = performance.now();
  (function prev(t) {
    if (joined) { if (pv) pv.dispose(); return; }
    if (!pv && W3 && !$('#lookStep').classList.contains('hidden')) pv = W3.preview($('#preview'));
    if (pv) pv.draw(look, (user && user.equip) || {}, Math.min(.1, ((t || pt) - pt) / 1000)); pt = t || pt;
    requestAnimationFrame(prev);
  })();
  const go = () => {
    if (!session) return showAuth();
    if ($('#joinBtn').disabled) return; // bấm Enter hai lần không được mở hai kết nối
    kicked = false;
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
  if (sessionStorage.getItem('chotet_vaolai')) { sessionStorage.removeItem('chotet_vaolai'); if (session && user) setTimeout(go, 300); }
  $('#name').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
})();

/* =================== MẠNG =================== */
const conTxt = $('#conn').textContent;
const kickTxt = ['#kickedH', '#kickedP', '#rejoinBtn'].map((q) => $(q).textContent);
function sendMsg(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
const banTrang = document.querySelector('meta[name=ban]'); let banDau = (banTrang && banTrang.content) || null; // bản của máy chủ lúc mở trang
let dongY = 0; // vừa bấm đồng ý lá thư, gửi kèm một lần lúc vào chợ
$('#thuBtn').addEventListener('click', () => { dongY = 1; $('#thu').classList.add('hidden'); kicked = false; connect(); });
{ // nhắc nghỉ sau mỗi 30 phút ở trong chợ
  let phut = 0; setInterval(() => { if (!joined || document.hidden) return; if (++phut % 30) return; const e = $('#nghi'); e.textContent = `⏰ Bạn đã chơi ${phut} phút. Chơi quá 180 phút một ngày sẽ ảnh hưởng xấu đến sức khỏe.`; e.classList.remove('hidden'); setTimeout(() => e.classList.add('hidden'), 12000); }, 60000);
}
function connect() {
  if (document.readyState === 'loading') { document.addEventListener('readystatechange', connect, { once: true }); return; } // chờ mọi file mã nạp xong rồi mới vào chợ
  if (ws) { ws.onopen = ws.onmessage = ws.onclose = null; try { ws.close(); } catch { } } // chỉ giữ một kết nối
  const w = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onopen = () => {
    lastIn = Date.now();
    $('#conn').classList.add('hidden'); $('#conn').textContent = conTxt;
    w.send(JSON.stringify({ t: 'join', session, name: myName, look, dy: dongY || undefined }));
  };
  lastIn = Date.now();
  ws.onmessage = (ev) => {
    lastIn = Date.now();
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.t === 'auth_fail') { // phiên hết hạn hoặc bị đăng xuất
      clearSession(); kicked = true; try { ws.close(); } catch { }
      if (joined) location.reload(); else showAuth('Phiên đăng nhập đã hết hạn, đăng nhập lại nhé.');
      return;
    }
    if (m.t === 'lenban') { $('#conn').textContent = '🔧 Chợ đang lên bản mới, vài giây là xong. Tiền bạc giữ nguyên, bạn vào lại đúng chỗ đang đứng.'; $('#conn').classList.remove('hidden'); return; }
    if (m.t === 'kicked') { kicked = true; $('#kickedH').textContent = kickTxt[0]; $('#kickedP').textContent = kickTxt[1]; $('#rejoinBtn').textContent = kickTxt[2]; $('#conn').classList.add('hidden'); $('#kicked').classList.remove('hidden'); return; }
    if (m.t === 'can_dy') { kicked = true; try { ws.close(); } catch { } $('#conn').classList.add('hidden'); $('#thu').classList.remove('hidden'); $('#thu .box').scrollTop = 0; $('#thuBtn').focus({ preventScroll: true }); return; }
    if (m.t === 'banned') { // ban quản lý mời ra ngoài
      kicked = true; $('#kickedH').textContent = m.h || '🚫 Bạn đang bị mời ra khỏi chợ'; $('#kickedP').textContent = m.text; $('#rejoinBtn').textContent = 'THỬ VÀO LẠI';
      $('#conn').classList.add('hidden'); $('#join').classList.add('hidden'); $('#kicked').classList.remove('hidden'); return;
    }
    if (m.t === 'error') { addFeed(m.text); if (!joined) { $('#joinBtn').disabled = false; $('#joinBtn').textContent = 'VÀO CHỢ ▶'; } return; }
    if (m.t === 'welcome') {
      // chợ lên bản mới trong lúc trang đang mở: mã cũ không hiểu đồ mới, tải lại rồi tự vào chợ
      if (banDau && m.ver !== banDau) { sessionStorage.setItem('chotet_vaolai', '1'); location.reload(); return; }
      banDau = m.ver; dongY = 0;
      window.gioLech = (m.now || Date.now()) - Date.now(); // giờ máy chủ, để thấy người bán dạo đúng chỗ
      myId = m.id; st = ME = null; // kết nối mới thì server gửi lại trọn bộ
      if (m.admin) { chatEl.maxLength = 200; chatEl.placeholder = 'Chat, hoặc gõ /lenh để quản lý'; }
      if (user) { user.displayName = myName; user.look = { ...look }; store.set('chotet_user', JSON.stringify(user)); }
      if (!everWelcomed) { me.x = m.x; me.y = m.y; everWelcomed = true; if (m.tutorial && W3) tut = { step: 0, x: m.x, y: m.y, yaw: W3.turned }; }
      setTimeout(() => { GapThu.laiMang(); HoCa.laiMang(); }, 1200); // cửa sổ mở dở lúc rớt mạng thì hỏi lại máy chủ
      if (!joined) { joined = true; document.body.classList.add('joined'); $('#join').classList.add('hidden'); $('#hud').classList.remove('hidden'); Analytics.setUser(myId); Analytics.log('join_market', { device: IS_MOBILE ? 'mobile' : 'desktop' }); }
      Talk.load(m.chats || []); // sau khi HUD hiện thì mới cuộn xuống câu cuối được
    } else if (m.t === 'state') {
      st = Object.assign({}, st, m.s); ME = Object.assign({}, ME, m.me); // server chỉ gửi phần thay đổi
      const s = m.s; // người trong chợ: lần đầu nhận đủ (players, who), sau đó chỉ nhận ai đổi (pl, wh) và ai vừa về (out)
      if (s.players) { crowd = new Map(s.players.map((p) => [p.id, p])); crowdWho = s.who || {}; }
      for (const p of s.pl || []) crowd.set(p.id, p);
      if (s.wh) Object.assign(crowdWho, s.wh);
      for (const id of s.out || []) { crowd.delete(id); delete crowdWho[id]; }
      if (s.players || s.pl || s.wh || s.out) st.players = [...crowd.values()].map((p) => Object.assign({}, p, crowdWho[p.id]));
      delete st.pl; delete st.wh; delete st.out; delete st.who;
      onState();
    } else if (m.t === 'tp') { me.x = m.x; me.y = m.y; // server kéo về chỗ cũ
    } else if (m.t === 'vil') { Vil.onMsg(m);
    } else if (m.t === 'ochu') { OChu.onMsg(m);
    } else if (m.t === 'gc') { GaChien.onMsg(m);
    } else if (m.t === 'kc') { KeoCo.onMsg(m);
    } else if (m.t === 'da') { ChoDo.onMsg(m);
    } else if (m.t === 'hc') { HoCa.onMsg(m);
    } else if (m.t === 'gt') { GapThu.onMsg(m);
    } else if (m.t === 'ns') { NhaySap.onMsg(m);
    } else if (m.t === 'nc') { NemCon.onMsg(m);
    } else if (m.t === 'cg') { Cong.onMsg(m);
    } else if (m.t === 'dn') { DapNieu.onMsg(m);
    } else if (m.t === 'thiep') { Thiep.onMsg(m);
    } else if (m.t === 'bb') { BanBe.onMsg(m);
    } else if (m.t === 'hoi') { Hoi.onMsg(m);
    } else if (m.t === 'bn') { Banca.onMsg(m);
    } else if (m.t === 'fx') { onFx(m);
    } else if (m.t === 'chat') { Talk.add(m.c);
    } else if (m.t === 'chats') { Talk.load(m.chats);
    } else if (m.t === 'vs') { Xoso.onMsg(m);
    } else if (m.t === 'board') { BOARD = m.d; if (modalKind === 'quest' && questTab === 'fair') { modalKey = ''; renderQuestModal(); }
    } else if (m.t === 'adm') { // kết quả lệnh quản lý
      openModal('adm'); $('#modalBody').innerHTML = `<h2>${esc(m.title)}</h2><div class="mscroll">${m.lines.map((x) => `<div class="row admrow">${esc(x)}</div>`).join('')}</div>`;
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
    Banca.hide(false);
    if (ev.code === 4003) return location.reload(); // chủ chợ vừa đổi mã mời
    if (kicked || ev.code === 4001) { kicked = true; return; } // bị đá hoặc hết phiên: không tự nối lại
    if (joined) $('#conn').classList.remove('hidden');
    else { $('#joinBtn').disabled = false; $('#joinBtn').textContent = 'VÀO CHỢ ▶'; addFeed('Không kết nối được server'); }
    setTimeout(() => { if (joined && !kicked) connect(); }, 1500);
  };
}
// Đường mạng đứng mà ổ cắm vẫn báo "mở": máy chủ gửi hơn chục tin mỗi giây, nên 8 giây im re là đã đứt, bỏ ổ cũ nối lại ngay
setInterval(() => {
  if (!joined || kicked || !ws || ws.readyState !== 1 || document.hidden || Date.now() - lastIn < 8000) return;
  Banca.hide(false); $('#conn').classList.remove('hidden'); connect();
}, 2000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) lastIn = Date.now(); }); // vừa quay lại tab thì cho vài giây nhận tin dồn

/* =================== INPUT =================== */
const keys = {};
const chatEl = $('#chat');
addEventListener('keydown', (e) => {
  if (!joined) return;
  if (modalKind) { if (e.key === 'Escape') closeModal(); return; } // đang mở cửa sổ: không đi, không chat
  if (document.activeElement === chatEl) {
    if (e.key === 'Escape') chatEl.blur();
    return;
  }
  if (e.key === 'Enter') { openChat(); e.preventDefault(); return; }
  keys[e.code] = true;
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  if (/^Digit[1-6]$/.test(e.code)) sendMsg({ t: 'emote', k: +e.code[5] - 1 });
  if (e.code === 'KeyG' && !e.repeat) sendMsg({ t: 'xe' });
  if (e.code === 'KeyH' && !e.repeat) sendMsg({ t: 'xe_coi' });
  if (e.code === 'KeyF' && st) { const b = $('#near [data-act=prank]'); if (st.ev && st.ev.kind === 'nien') throwAtNien(); else if (st.ev && st.ev.kind === 'keoco') Hoi.tug(); else if (st.noel && b) b.click(); }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
/* ---- khung chat chung ---- */
const Talk = (() => {
  const box = $('#talk'), L = { chat: $('#tkChat'), news: $('#tkNews') }; let tab = 'chat', unread = 0, open = IS_MOBILE ? false : settings.talk;
  const hm = (at) => { const d = new Date(at); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const seen = () => open && tab === 'chat' && !window.BANCA_ON; // đang nhìn thấy các câu chat
  const atEnd = (l) => l.scrollHeight - l.scrollTop - l.clientHeight < 30, toEnd = (l) => { l.scrollTop = l.scrollHeight; $('#tkNew').classList.add('hidden'); };
  function paint() {
    box.classList.toggle('min', !open); document.body.classList.toggle('talkopen', open);
    for (const k in L) { L[k].classList.toggle('hidden', k !== tab); $(`[data-tk=${k}]`).classList.toggle('on', k === tab); }
    if (seen()) unread = 0; for (const el of [$('[data-tk=chat] i'), $('#chatBtn i')]) el.textContent = unread ? (unread > 99 ? '99+' : unread) : '';
    $('#tkMin').textContent = IS_MOBILE ? '✕' : open ? '▾' : '▴';
  }
  function push(l, el, max, mine) { // đang kéo lên đọc tin cũ thì không giật xuống, chỉ báo có tin mới
    const end = mine || atEnd(l); l.appendChild(el); while (l.children.length > max) l.removeChild(l.firstChild);
    if (end) toEnd(l); else if (!l.classList.contains('hidden')) $('#tkNew').classList.remove('hidden');
  }
  function line(c) {
    const el = document.createElement('div'), t = document.createElement('small'), n = document.createElement('b'); t.textContent = hm(c.at); n.textContent = c.n + ':';
    n.style.color = c.i === myId ? '#ffd75e' : `hsl(${[...String(c.i)].reduce((a, x) => (a * 31 + x.charCodeAt(0)) % 360, 7)} 85% 76%)`; if (c.a) { const g = document.createElement('em'); g.textContent = 'QUẢN LÝ'; el.className = 'adm'; el.append(t, g, n, ' ' + c.s); } else el.append(t, n, ' ' + c.s); return el;
  }
  const set = (v) => { open = v; if (!IS_MOBILE) { settings.talk = v; saveSettings(); } if (!v && document.activeElement === chatEl) chatEl.blur(); paint(); if (v) toEnd(L[tab]); };
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-tk]'); if (b) { tab = b.dataset.tk; if (!open) set(true); paint(); toEnd(L[tab]); } });
  $('#tkMin').addEventListener('click', () => set(!open)); $('#tkNew').addEventListener('click', () => toEnd(L[tab]));
  for (const k in L) L[k].addEventListener('scroll', () => { if (atEnd(L[k])) $('#tkNew').classList.add('hidden'); });
  paint();
  return {
    load(list) { L.chat.innerHTML = ''; if (!list.length) L.chat.innerHTML = '<p>Chưa ai nói gì. Chào cả chợ một câu đi!</p>'; for (const c of list) L.chat.appendChild(line(c)); toEnd(L.chat); },
    add(c) {
      const p = L.chat.querySelector('p'); if (p) p.remove(); push(L.chat, line(c), S.CHAT_KEEP, c.i === myId);
      if (!seen() && c.i !== myId) { unread++; addFeed(`💬 ${c.n}: ${c.s}`, 'say', true); } paint();
    },
    news(text, kind) { const el = document.createElement('div'), t = document.createElement('small'); t.textContent = hm(Date.now()); if (kind) el.className = kind; el.append(t, text); push(L.news, el, 80); },
    show() { tab = 'chat'; set(true); }, toggle() { if (open) set(false); else this.show(); }, refresh: paint,
  };
})();
function openChat() { Talk.show(); chatEl.focus(); }
$('#chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const s = chatEl.value.trim(); if (s) sendMsg({ t: 'chat', text: s });
  chatEl.value = ''; chatEl.blur();
});

/* ---- xoay / phóng góc nhìn: kéo trên cảnh, lăn chuột, chụm hai ngón ---- */
(function setupCam() {
  const pts = new Map(); let gap = 0, tap = null;
  cv.addEventListener('pointerdown', (e) => { if (!joined) return; tap = pts.size ? null : { x: e.clientX, y: e.clientY, at: Date.now() }; $('#emoBar').classList.add('hidden'); if (document.activeElement === chatEl) chatEl.blur(); pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; try { cv.setPointerCapture(e.pointerId); } catch { } });
  cv.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || !W3) return;
    if (pts.size === 1) W3.rotate(e.clientX - p[0], e.clientY - p[1]);
    p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) W3.zoom(gap / g); gap = g; }
  });
  const end = (e) => { pts.delete(e.pointerId); gap = 0; };
  cv.addEventListener('pointerup', (e) => { if (tap && Date.now() - tap.at < 400 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 8) Vil.tapAt(e.clientX, e.clientY); tap = null; end(e); }); cv.addEventListener('pointercancel', end);
  cv.addEventListener('dblclick', () => W3 && W3.resetView());
  cv.addEventListener('wheel', (e) => { if (joined && W3) W3.zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0012)); e.preventDefault(); }, { passive: false });
})();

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
    if (Vil.picking() && Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) > r.width * .7) { e.preventDefault(); return Vil.tapAt(e.clientX, e.clientY); } // đang sắp đồ: chạm ngoài cần là chạm sàn
    joy.active = true; joy.id = e.pointerId; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2;
    try { zone.setPointerCapture(e.pointerId); } catch { }
    zone.classList.add('active'); move(e); e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => { if (joy.active && e.pointerId === joy.id) move(e); });
  const end = (e) => { if (e.pointerId !== joy.id) return; joy.active = false; joy.x = joy.y = 0; knob.style.transform = ''; zone.classList.remove('active'); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  $('#chatBtn').addEventListener('click', () => Talk.toggle());
  $('#boardBtn').addEventListener('click', () => $('#board').classList.toggle('open'));
  $('#board').addEventListener('click', () => $('#board').classList.remove('open'));
  // chặn kéo trang / zoom ngoài các vùng cuộn được
  document.addEventListener('touchmove', (e) => { if (IS_MOBILE && !e.target.closest('#side, #board, #talk, #bnInfo, .overlay, input')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
})();

const mySelf = () => (st && st.players.find((p) => p.id === myId)) || {};
function updateMe(dt) {
  let vx = 0, vy = 0;
  const self = mySelf(); me.ride = self.ride || 0;
  if (me.ride) { // ngồi nhờ xe: đi theo xe
    const o = (W3 && W3.basePos(me.ride)) || st.players.find((p) => p.id === me.ride); if (o) { me.x = o.x; me.y = o.y; } const a = W3 && W3.faceOf(me.ride); if (a !== null && a !== undefined) me.face = a;
    me.moving = false; me.turn = me.side = 0; if (W3 && keys.KeyQ) W3.rotate(300 * dt, 0); if (W3 && keys.KeyE) W3.rotate(-300 * dt, 0); return;
  }
  if (document.activeElement !== chatEl && !modalKind) {
    if (keys.KeyA || keys.ArrowLeft) vx -= 1;
    if (keys.KeyD || keys.ArrowRight) vx += 1;
    if (keys.KeyW || keys.ArrowUp) vy -= 1;
    if (keys.KeyS || keys.ArrowDown) vy += 1;
    if (keys.KeyQ) W3 && W3.rotate(300 * dt, 0);
    if (keys.KeyE) W3 && W3.rotate(-300 * dt, 0);
  }
  let mag = 1;
  if (joy.active) {
    const jm = Math.hypot(joy.x, joy.y);
    if (jm > 0.15) { vx = joy.x; vy = joy.y; mag = Math.min(1, 0.35 + jm); }
  }
  if ((stuns[myId] || 0) > performance.now()) vx = vy = 0; // đang giật mình vì pháo
  { const l = Math.hypot(vx, vy); me.turn = l && vy < 0 ? (vx * vy) / (l * l) : 0; me.side = l && vy <= 0.3 * l ? -vx / l : 0; } // đi chéo tới trước mới xoay máy quay; đi ngang (A/D) hay lùi thì không
  if (vx || vy) { const a = W3 ? W3.yaw : 0, c = Math.cos(a), s = Math.sin(a); [vx, vy] = [vx * c + vy * s, vy * c - vx * s]; } // đi theo hướng máy quay
  me.moving = !!(vx || vy);
  if (me.moving) {
    const l = Math.hypot(vx, vy), sp = 80 * (self.xe && S.XE[self.xe] ? S.XE[self.xe].v : 1) * dt * mag;
    const nx = me.x + (vx / l) * sp, ny = me.y + (vy / l) * sp;
    const free = (x, y) => !S.solidAt(x - 4, y - 3) && !S.solidAt(x + 4, y - 3) && !S.solidAt(x - 4, y) && !S.solidAt(x + 4, y);
    if (free(nx, me.y)) me.x = nx;
    if (free(me.x, ny)) me.y = ny;
    if (Math.abs(vx) > Math.abs(vy)) me.dir = vx < 0 ? 'left' : 'right'; else me.dir = vy < 0 ? 'up' : 'down';
    me.face = Math.atan2(vx, vy);
  }
}
let lastSend = 0, lastSent = '';
function netSend(t) {
  if (me.ride) return;
  if (t - lastSend < 66) return;
  const k = `${Math.round(me.x)},${Math.round(me.y)},${me.dir},${me.moving}`;
  if (k === lastSent && t - lastSend < 1000) return;
  lastSend = t; lastSent = k;
  sendMsg({ t: 'pos', x: me.x, y: me.y, dir: me.dir, moving: me.moving });
}
function currentZone() {
  for (const z of Object.keys(S.ZONES)) { const r = S.ZONES[z]; if (me.x >= r.x && me.x < r.x + r.w && me.y >= r.y && me.y < r.y + r.h) return z; }
  return Vil.place();
}

/* =================== KHUNG HÌNH =================== */
let lastT = performance.now(), sideW = 0;
function frame(t) {
  if (t - lastT < 11.5) return requestAnimationFrame(frame); // màn 120, 144 Hz: vẽ 60 tới 85 hình là đủ mượt, máy khỏi nóng
  const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t;
  if (joined) { updateMe(dt); netSend(t); }
  if (W3 && !window.BANCA_ON) render(t / 1000, dt); // đang ngồi bắn cá thì khỏi vẽ chợ cho nhẹ máy
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function render(time, dt) {
  const d = clockNow(), diff = TET - d, celebrate = joined && diff <= 0 && diff > -3600000;
  const plist = st ? st.players : [], mine = plist.find((p) => p.id === myId);
  const cd = countdownParts();
  W3.board(cd ? `${cd.d} ngày ${cd.hh}:${cd.mm}:${cd.ss}` : 'CHÚC MỪNG NĂM MỚI', cd ? 'ĐẾM NGƯỢC GIAO THỪA ĐINH MÙI' : 'XUÂN ĐINH MÙI 2027');
  W3.frame({
    time, dt, joined, myId, st, celebrate, players: plist, sky: skyAt(d.getHours() + d.getMinutes() / 60), petals: !settings.low, sideW,
    me: { x: me.x, y: me.y, face: me.face, moving: me.moving, turn: me.turn, side: me.side, ride: me.ride, quay: me.quay, look, equip: (ME && ME.equip) || {}, emote: mine ? mine.emote : -1, act: mine ? mine.act : 0, bite: !!(ME && ME.vil && ME.vil.fish === 2) },
    taxi: ME && ME.taxi, stunned: (id) => (stuns[id] || 0) > performance.now(), onPop: () => Sound.play('pop', 120),
  });
  drawOverlay(time, dt, plist, mine); Hoi.snap();
  autoScale(dt); autoLow(dt);
}
// Máy yếu: 6 giây đầu mà dưới 24 hình/giây thì tự chuyển sang chế độ nhẹ (chỉ tự làm một lần)
let fpsN = 0, fpsT = 0;
// Độ nét tự chỉnh: dưới 50 hình/giây thì giảm dần độ phân giải của cảnh 3D (chữ vẫn nét). Giảm mà không nhanh hơn thì trả về như cũ.
const auto = { k: 1, old: 1, n: 0, t: 0, was: 0, off: false, wait: 3, cham: 0 };
function autoScale(dt) {
  if (!joined || auto.off || document.hidden || !document.hasFocus()) return;
  if (dt >= .1) { if (++auto.cham < 5) return; } else auto.cham = 0; // một khung khựng thì bỏ qua, khựng liên tục là máy chậm thật
  if (auto.wait > 0) { auto.wait -= dt; return; } // vừa đổi hay vừa vào chợ thì chờ cho ổn định
  auto.n++; auto.t += dt; if (auto.t < 2.5) return;
  const fps = auto.n / auto.t; auto.n = auto.t = 0;
  if (fps >= 50) { auto.was = 0; return; }
  if (auto.was && fps < auto.was * 1.05) { auto.off = true; auto.k = auto.old; W3.setScale(auto.k); return; }
  if (auto.k <= .62) { auto.off = true; return; }
  auto.was = fps; auto.old = auto.k; auto.k = Math.max(.62, auto.k * .85); auto.wait = 1; W3.setScale(auto.k);
}
let yeuN = 0, yeuT = 0;
function autoLow(dt) {
  if (joined && !settings.low && !settings.tay && auto.off && !document.hidden && document.hasFocus()) { // đã giảm nét mà vẫn dưới 35 hình/giây suốt 8 giây
    yeuN++; yeuT += dt; if (yeuT >= 8) { const cham = yeuN / yeuT < 35; yeuN = yeuT = 0; if (cham) { settings.low = true; settings.autoDone = true; saveSettings(); W3.setLow(true); addFeed('🐢 Máy hơi chậm nên game tự bật chế độ nhẹ. Đổi lại trong ⚙ Cài đặt.'); return; } }
  }
  if (!joined || settings.low || settings.autoDone || document.hidden || !document.hasFocus()) return;
  fpsN++; fpsT += dt; if (fpsT < 6) return;
  settings.autoDone = true;
  if (fpsN / fpsT < 24) { settings.low = true; W3.setLow(true); addFeed('🐢 Máy hơi chậm nên game tự bật chế độ nhẹ. Đổi lại trong ⚙ Cài đặt.'); }
  saveSettings();
}

/* =================== LỚP CHỮ TRÊN CẢNH 3D =================== */
const floats = []; // số bay lên: { x, y, h, txt, col, t }
const floatText = (x, y, h, txt, col) => { floats.push({ x, y, h, txt, col, t: 0 }); if (floats.length > 30) floats.shift(); };
const HAT_H = { non_la: .16, sung_de: .15, mu_than_tai: .2, vuong_mien: .2, mao_ngoc_hoang: .12, khan_dong: .03, mu_noel: .22, sung_tuan_loc: .34, kinh_lan: .08, mu_map: .3 };
const NOEL = S.noelOpen(Date.now());
const FONT = '"Segoe UI", Tahoma, sans-serif';
const SIGNS = [['🎲 BẦU CUA', 10, 5.4, 3.3], ['🏇 TRƯỜNG ĐUA CON GIÁP', 31.5, 3.2, 3.5], ['🛍️ SHOP ĐỒ TẾT', 8.5, 20.4, 4.1], ['🧧 ÔNG ĐỊA', 22, 19.2, 4.1], ['🃏 SÒNG BÀI TẾT', 35, 17.5, 3.9],
  ['🐓 SỚI ĐÁ GÀ', 9, 31, 2.4], ['🖌️ THẦY ĐỒ', 21.5, 30.5, 2.9], ['🎤 LÔ TÔ', 10, 42.4, 4.3], ['🌳 CÂY LÌ XÌ', 24.5, 45.5, 5], ['🎆 SÂN KHẤU', 35.5, 30.2, 5], ['🃏 TIẾN LÊN', 37.5, 35.6, 2.1], ['🐟 BẮN CÁ ÔNG CƯỜNG', 40, 45, 5.2], ...(NOEL ? [['🎄 CÂY THÔNG NOEL', 18.5, 17.5, 5.6]] : [])];
const NPC_TAGS = [[S.DEALERS.xidach + ' · Xì dách', 31, 19.55], [S.DEALERS.cao + ' · Cào 3 lá', 38, 19.55], ['Cô chủ shop', 8.5, 21.3], ['Ông đồ', 21.5, 32.6], ['Bà Tám hô lô tô', 11.6, 42.5, .42], ['Dì Bảy lắc bầu cua', 10, 6.55], ['Ông Cường', 40, 45, .15], ['Chú Bảy tiến lên', 39.6, 34.75]];
const LOTO_CALL = ['Gió xuân đưa đẩy, lộc tới tận tay, con số {n} đây!', 'Mai vàng trước ngõ, bánh tét trên bàn, ra con {n}!', 'Dò cho kỹ nha bà con, con {n}!', 'Pháo nổ đì đùng, cả nhà cùng vui, số {n}!', 'Ai chờ con này thì la lên, con {n}!', 'Mứt dừa mứt bí, hạt dưa đỏ môi, con số {n}!'];
function text(txt, x, y, size, col, stroke = '#1c0508', w = 900, sw = 4) { ctx.font = `${w} ${size}px ${FONT}`; ctx.lineJoin = 'round'; ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); }
function pill(txt, x, y, size, col, bg, border) { ctx.font = `900 ${size}px ${FONT}`; const w = ctx.measureText(txt).width + size * 1.2, h = size * 1.7; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, h / 2); ctx.fill(); if (border) { ctx.lineWidth = 2; ctx.strokeStyle = border; ctx.stroke(); } ctx.fillStyle = col; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y - h / 2 + 1); ctx.textBaseline = 'bottom'; return h; }
function bubble(txt, x, y, size) { // bong bóng thoại, (x, y) là đỉnh mũi nhọn
  ctx.font = `700 ${size}px ${FONT}`; const lines = [], max = 230; let cur = '';
  for (const w of txt.split(' ')) { const n = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(n).width > max) { lines.push(cur); cur = w; } else cur = n; } lines.push(cur); if (lines.length > 3) lines.length = 3;
  const w = Math.min(max + 20, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20), lh = size + 4, h = lines.length * lh + 10, by = y - 8 - h;
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = 'rgba(60,10,10,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(x - w / 2, by, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 6, by + h - 1); ctx.lineTo(x + 6, by + h - 1); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a0508'; ctx.textBaseline = 'alphabetic'; lines.forEach((l, i) => ctx.fillText(l, x, by + 5 + lh * i + size, max)); ctx.textBaseline = 'bottom'; return h + 8;
}
const meterBar = (x, y, w, h, k, col) => { ctx.fillStyle = 'rgba(20,4,6,.8)'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 2, y - 2, w + 4, h + 4, h); ctx.fill(); if (k > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w * Math.min(1, k), h, h / 2); ctx.fill(); } };

function drawOverlay(time, dt, plist, mine) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, VW, VH); if (!joined) return;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  const P = (x, y, h) => W3.project(x, y, h), base = IS_MOBILE ? 12 : 15;
  for (const [txt, x, y, h] of SIGNS) { const p = P(x * T, y * T, h); if (!p.vis || p.d > 26 || p.d < 4) continue; ctx.globalAlpha = clamp(Math.min((26 - p.d) / 6, (p.d - 4) / 1.5), 0, 1); /* đang đứng ngay đó thì thôi hiện bảng tên */ pill(txt, p.x, p.y, base + 1, '#ffe08a', 'rgba(122,15,20,.92)', '#f5c542'); }
  ctx.globalAlpha = 1;
  for (const [txt, x, y, h = 0] of NPC_TAGS) { const p = P(x * T, y * T, 1.62 + h); if (p.vis && p.d < 9) text(txt, p.x, p.y, base - 2, '#ffe9c0', '#1c0508', 800, 3); }
  Vil.overlay(P, base);
  const gioCho = Date.now() + (window.gioLech || 0);
  S.XOSO.NGUOI.forEach((ng, i) => { const a = S.vsAt(i, gioCho), p = P(a.x * T, a.y * T, 1.72); if (!p.vis || p.d > 14) return; text('🎟️ ' + ng.ten, p.x, p.y, base - 2, '#ffe9c0', '#1c0508', 800, 3); if (p.d < 9 && (gioCho / 1000 + i * 4) % 13 < 3) bubble(['Vé số đây! Chiều xổ liền nè!', 'Mua giùm con tờ vé số đi!', 'Số đẹp còn vài tờ, ai lấy hông?'][i], p.x, p.y - base * 1.4, base - 2); });
  for (const w of W3.walkers()) { const p = P(w.x, w.y, 1.6); if (p.vis && p.d < 12) bubble(w.say, p.x, p.y, base - 2); }
  const lo = st && st.loto;
  if (lo && lo.phase === 'call' && lo.called.length) { const n = lo.called[lo.called.length - 1], p = P(11.6 * T, 42.5 * T, 2.2); if (p.vis && p.d < 16) bubble(LOTO_CALL[(n * 7 + lo.called.length) % LOTO_CALL.length].replace('{n}', n), p.x, p.y, base); }
  const race = st && st.race;
  if (race) race.racers.forEach((r, i) => { if (!r.ev) return; const o = W3.racerPos(i), p = P(o.x, o.y, 1.35); if (p.vis && p.d < 22) text(r.ev, p.x, p.y, base - 2, '#fff', '#000', 700, 3); });
  const dg = st && st.daga;
  if (dg && dg.phase !== 'bet') {
    dg.cocks.forEach((c, i) => { const o = W3.cockPos(i), p = P(o.x, o.y, 1.35); if (p.vis && p.d < 16) meterBar(p.x, p.y, 52, 6, c.hp / c.maxHp, i ? '#4fb0ff' : '#ff5a5a'); });
    if (dg.phase === 'fight' && dg.hit && !dg.hit.miss) { const o = W3.cockPos(dg.hit.by ? 0 : 1), p = P(o.x, o.y, 1.6); if (p.vis && p.d < 16) text((dg.hit.crit ? 'CỰA! ' : '') + '-' + dg.hit.dmg, p.x, p.y, base + 3, dg.hit.crit ? '#ffd23f' : '#fff', '#000'); }
  }
  // tên, danh hiệu, chữ thư pháp, lời nói
  const list = plist.filter((p) => p.id !== myId).map((p) => ({ p, o: W3.posOf(p.id) || p })); list.push({ p: { ...(mine || {}), name: myName, equip: (ME && ME.equip) || {}, me: true }, o: (mine && (mine.xe || mine.ride) && W3.posOf('me')) || me });
  for (const { p, o } of list) {
    const eq = p.equip || {}, q = P(o.x, o.y, 1.48 + (HAT_H[eq.hat] || 0)); if (!q.vis || q.d > 24) continue;
    let y = q.y; const ns = base;
    text(p.name, q.x, y, ns, p.me ? '#ffd75e' : '#fff', '#1c0508', 800); y -= ns + 3;
    if (p.title) { ctx.font = `italic 800 ${ns - 3}px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = '#1c0508'; ctx.strokeText('«' + p.title + '»', q.x, y); ctx.fillStyle = '#ffcf5e'; ctx.fillText('«' + p.title + '»', q.x, y); y -= ns; }
    if (eq.chu && S.ITEMS[eq.chu]) { const cs = ns * 1.6, cy = y - cs * .75; ctx.save(); ctx.translate(q.x, cy); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#c1121f'; ctx.fillRect(-cs / 2, -cs / 2, cs, cs); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.strokeRect(-cs / 2, -cs / 2, cs, cs); ctx.restore(); ctx.textBaseline = 'middle'; text(S.ITEMS[eq.chu].glyph, q.x, cy + 1, Math.round(cs * .5), '#ffd23f', '#8a0a14', 900, 2); ctx.textBaseline = 'bottom'; y -= cs * 1.5; }
    if (p.emote >= 0) { ctx.font = `${ns * 2}px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(S.EMOTES[p.emote], q.x, y + Math.sin(time * 7) * 3); y -= ns * 2.2; }
    if (p.chat) bubble(p.chat, q.x, y, ns);
  }
  const ev = st && st.ev;
  if (ev && ev.kind === 'nien') { const p = P(ev.x, ev.y, 4); if (p.vis) { text('👹 NIÊN THÚ', p.x, p.y - 4, base + 3, '#ff8a5a'); meterBar(p.x, p.y, 130, 9, ev.hp / ev.max, '#ff4a3a'); } }
  for (const l of W3.lanterns()) { const p = P(l.x, l.y, l.h); if (p.vis && l.k > 0) { ctx.globalAlpha = l.k; text('🏮 ' + l.s, p.x, p.y, base, '#ffe9b0', '#5a1a08'); ctx.globalAlpha = 1; } }
  if (ev && ev.kind === 'santa') { const p = P(ev.x, ev.y, 2.5); if (p.vis) text('🎅 ÔNG GIÀ NOEL', p.x, p.y, base + 2, '#ffd9d9', '#7a0f14'); }
  // mũi tên chỉ đường tới bao lì xì gần nhất hoặc Niên thú
  let tgt = null; if (ev && ev.kind === 'nien') tgt = ev; else if (ev && ev.drops) { if (ev.kind === 'santa') tgt = ev; let b = 1e9; for (const [, x, y] of ev.drops) { const q = Math.hypot(x - me.x, y - me.y); if (q < b) { b = q; tgt = { x, y }; } } }
  const tx = ME && ME.taxi; if (tx && tx.x !== undefined) { const p = P(tx.x, tx.y, tx.ph === 'go' ? 1.9 : 1.2); if (p.vis) pill(tx.ph === 'go' ? '🙋 ' + tx.who : '📍 Trả khách ở đây', p.x, p.y, base + 1, '#5a080c', '#ffd23f', '#7a0f14'); if (!tgt) tgt = tx; }
  if (tgt) { const dx = tgt.x - me.x, dy = tgt.y - me.y, l = Math.hypot(dx, dy); if (l > 70) { const a = P(me.x + dx / l * 14, me.y + dy / l * 14, .1), b = P(me.x + dx / l * 26, me.y + dy / l * 26, .1); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x)); ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -12); ctx.lineTo(-4, 0); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#5a080c'; ctx.lineWidth = 3; ctx.stroke(); ctx.fill(); ctx.restore(); text(Math.round(l / T) + ' bước', b.x, b.y - 14, 12, '#ffe9a8', '#1c0508', 800, 3); } }
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; if (f.t > 1.6) { floats.splice(i, 1); continue; } const p = P(f.x, f.y, f.h + f.t * .8); if (!p.vis) continue; ctx.globalAlpha = Math.min(1, (1.6 - f.t) * 2); text(f.txt, p.x, p.y, base + 5, f.col); ctx.globalAlpha = 1; }
  drawCelebration(time);
}
function countdownParts() { // null nếu đã qua giao thừa
  const diff = TET - clockNow(); if (diff <= 0) return null;
  const s2 = Math.floor(diff / 1000), p2 = (n) => String(n).padStart(2, '0');
  return { d: Math.floor(s2 / 86400), hh: p2(Math.floor(s2 / 3600) % 24), mm: p2(Math.floor(s2 / 60) % 60), ss: p2(s2 % 60), diff };
}

/* =================== HUD =================== */
function addFeed(text, kind, chat) { // chat: câu chat hiện tạm vì khung chat đang đóng
  if (!chat) Talk.news(text, kind);
  const el = document.createElement('div');
  el.textContent = text; if (kind) el.className = kind;
  const f = $('#feed'); f.appendChild(el);
  while (f.children.length > (IS_MOBILE ? 3 : 4)) f.removeChild(f.firstChild);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 700); }, kind === 'big' || kind === 'secret' ? 14000 : 10000);
}
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

let sideKey = '', lastMoney = null;
// Đang đè một nút thì khoan vẽ lại bảng: vẽ lại lúc đó là nút cũ biến mất, trình duyệt bỏ luôn cú bấm.
const Press = { at: 0, late: false };
Press.on = () => Press.at > 0 && Date.now() - Press.at < 1500;
Press.down = (e) => { if (e.target.closest && e.target.closest('button, a, [data-act], [data-msg], [data-ui]')) Press.at = Date.now(); };
Press.up = () => { if (Press.at) setTimeout(() => { Press.at = 0; if (Press.late) onState(); }, 60); }; // chờ trình duyệt bắn xong cú click rồi mới vẽ
document.addEventListener('pointerdown', Press.down, true); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, Press.up, true);
function onState() {
  if (!st || !ME) return;
  if (Press.on()) { Press.late = true; return; } Press.late = false;
  const mine = st.players.find((p) => p.id === myId);
  if (lastMoney !== null && Math.abs(ME.money - lastMoney) >= 5000) { const d = ME.money - lastMoney; floatText(me.x, me.y, 1.9, (d > 0 ? '+' : '-') + sh(Math.abs(d)), d > 0 ? '#8dff9a' : '#ff9a9a'); if (d >= S.BIG_WIN && W3) W3.burstAt(me.x, me.y, 2.4, 160, 7); }
  lastMoney = ME.money;
  if (ME.boc && ME.boc.at !== bocAt) { if (bocAt !== null) bocTill = performance.now() + 2600; bocAt = ME.boc.at; } else if (!ME.boc) bocAt = 0;
  // ô của tôi
  const eqNames = ['hat', 'shirt', 'acc'].map((s) => ME.equip[s]).filter((id) => S.ITEMS[id]).map((id) => S.ITEMS[id].name);
  $('#me').innerHTML = `<div>🧑 <b>${esc(myName)}</b> <a href="#" data-act="logout" style="font-size:11px">Đăng xuất</a></div>
    <div class="money">🧧 ${fmt(ME.money)}</div>
    <div style="font-size:12px;opacity:.85">Tài sản: ${fmt(mine ? mine.nw : ME.money)} (xu ảo)${eqNames.length ? ' · Đang mặc: ' + esc(eqNames.join(', ')) : ''}</div>`;
  // bảng xếp hạng mọi lúc (cả người đang offline)
  const top = st.top || [];
  const wk = (st.week && st.week.top) || [];
  const bkey = JSON.stringify([top, wk, st.players.map((p) => p.id + p.name), myId, ME.rank]);
  if (bkey !== boardKey) {
    boardKey = bkey;
    $('#board').innerHTML = `<b style="color:#ffd75e">🏆 BXH tài sản</b> <span style="font-size:11px;opacity:.8">· ${st.players.length} đang trong chợ</span><div class="nwnote">Tài sản = tiền + nửa giá đồ, xe, nhà đất, hàng hoá</div><div class="onl">${st.players.map((p) => `<span data-hoi="prof" data-id="${p.id}" title="Xem hồ sơ"><i class="dot"></i> ${esc(p.name)}</span>`).join('')}</div>` + top.map((p, i) =>
      `<div class="row ${p.id === myId ? 'you' : ''} ${p.on ? '' : 'off'}" data-hoi="prof" data-id="${p.id}" title="Xem hồ sơ"><span>${i === 0 ? '👑' : i + 1 + '.'} ${esc(p.name)}${p.on ? ' <i class="dot"></i>' : ''}</span><span>${fmt(p.nw)}</span></div>`).join('') +
      (ME.rank && !top.some((p) => p.id === myId) ? `<div class="row you"><span>${ME.rank}. ${esc(myName)} (bạn)</span><span>${fmt(mine ? mine.nw : ME.money)}</span></div>` : '') +
      `<div class="wkhead">🔥 Lãi ${esc(S.weekLabel(st.week.key))}</div>` + (wk.length ? wk.slice(0, 3).map((p, i) =>
        `<div class="row ${p.id === myId ? 'you' : ''}"><span>${['🥇', '🥈', '🥉'][i]} ${esc(p.name)}</span><span class="${p.profit >= 0 ? 'pos' : 'neg'}">${p.profit >= 0 ? '+' : ''}${sh(p.profit)}</span></div>`).join('') : '<div class="row off"><span>Chưa ai có lãi tuần này</span></div>');
  }
  $('#questBtn').classList.toggle('alert', !!(ME.prog && !ME.prog.claimed));
  renderTopbar(); renderNoel();
  Vil.onState(); Xoso.onState(); renderSide(); renderSocial(); Hoi.onState(); Ngua.onState(); Caro.onState(); CoTuong.onState(); OChu.onState(); BanBe.onState(); Thiep.onState(); renderTut();
  sideW = $('#side').classList.contains('hidden') ? 0 : $('#side').offsetWidth;
  if (modalKind === 'quest') renderQuestModal();
  if (sure) paintSure();
  stateSounds();
}
let boardKey = '';


function renderSide() {
  const side = $('#side');
  const z = currentZone();
  const zb = $('#zoneBtn');
  if (z !== mobZone) { mobOpen = false; mobZone = z; }
  if (!z || ['ben', 'rung', 'hosen', 'chua', 'doiche', 'duquay', 'baibien', 'bien'].includes(z)) { side.classList.add('hidden'); sideKey = ''; zb.classList.add('hidden'); document.body.classList.remove('sideopen'); return; }
  if (IS_MOBILE && !mobOpen) { // điện thoại: chỉ hiện nút, bấm mới mở bảng
    side.classList.add('hidden'); sideKey = ''; document.body.classList.remove('sideopen');
    zb.classList.remove('hidden'); zb.textContent = zoneBtnLabel(z); zb.classList.toggle('alert', zoneAlert(z));
    return;
  }
  zb.classList.add('hidden');
  side.classList.remove('hidden');
  document.body.classList.toggle('sideopen', IS_MOBILE);
  if (z === 'baucua') sideBauCua(side);
  else if (z === 'race') sideRace(side);
  else if (z === 'shop') sideShop(side);
  else if (z === 'ongdia') sideOngDia(side);
  else if (z === 'xidach' || z === 'cao') sideCards(side, z);
  else if (z === 'tienlen') TienLen.side(side);
  else if (z === 'daga') sideDaga(side);
  else if (z === 'thaydo') sideThayDo(side);
  else if (z === 'countdown') sideCountdown(side);
  else if (z === 'loto') sideLoto(side);
  else if (z === 'boc') sideBoc(side);
  else if (z === 'banca') Banca.side(side);
  else Vil.side(side, z);
}
const chipsHTML = () => `<div class="chips">Mức: ${S.CHIPS.map((v) => `<button class="btn sm chip ${v === selChip ? 'on' : ''}" data-act="chip" data-v="${v}">${sh(v)}</button>`).join('')}</div>`;
let mobOpen = false, mobZone = null;
function zoneBtnLabel(z) {
  const sec = (ms) => Math.ceil(ms / 1000) + 's';
  if (z === 'baucua' && st.bc) return `🎲 Bầu cua · ${{ bet: 'cược', roll: 'lắc', result: 'kết quả' }[st.bc.phase]} ${sec(st.bc.left)}`;
  if (z === 'race' && st.race) return `🏇 Đua · ${st.race.phase === 'run' ? 'đang đua!' : st.race.phase === 'bet' ? 'cược ' + sec(st.race.left) : 'kết quả'}`;
  if ((z === 'xidach' || z === 'cao') && st.cards[z]) { const tb = st.cards[z]; return `🃏 ${z === 'xidach' ? 'Xì dách' : 'Cào 3 lá'} · ${{ bet: 'cược', play: 'chơi', result: 'lật bài' }[tb.phase]} ${sec(tb.left)}`; }
  if (z === 'daga' && st.daga) return `🐓 Đá gà · ${st.daga.phase === 'fight' ? 'hiệp ' + st.daga.hiep : st.daga.phase === 'bet' ? 'cược ' + sec(st.daga.left) : 'kết quả'}`;
  if (z === 'tienlen') return TienLen.label();
  if (z === 'thaydo') return '🖌️ Xin quẻ · xin chữ';
  if (z === 'countdown') { const cd = countdownParts(); return cd ? `🎆 Còn ${cd.d} ngày tới Tết` : '🎆 Chúc mừng năm mới'; }
  if (z === 'loto' && st.loto) return `🎤 Lô tô · ${{ bet: 'bán vé ' + sec(st.loto.left), call: 'kêu số', result: 'KINH!' }[st.loto.phase]}`;
  if (z === 'boc') return '🌳 Bốc lì xì';
  if (z === 'banca') return '🐟 Bắn cá ông Cường';
  if (z === 'shop') return '🛍️ Mở shop';
  if (z === 'ongdia') return '🧧 Xin lì xì';
  return Vil.label(z) || S.ZONES[z].label;
}
function zoneAlert(z) { // có việc cần làm
  if (z === 'tienlen') return TienLen.myTurn();
  if (z === 'thaydo') return !!(ME.prog && !ME.prog.que);
  if (z === 'xidach') { const my = ME.cards && ME.cards[z], tb = st.cards[z]; return !!(my && my.hand && tb && tb.phase === 'play' && !my.done); }
  return false;
}
$('#zoneBtn').addEventListener('click', () => { mobOpen = true; renderSide(); });
$('#sideClose').addEventListener('click', () => { mobOpen = false; renderSide(); });

function sideBauCua(side) {
  const bc = st.bc; if (!bc) return;
  const key = `bc|${bc.phase}|${bc.round}`;
  if (key !== sideKey) {
    sideKey = key;
    let h = `<h3>🎲 BẦU CUA — Ván ${bc.round}</h3><div class="phaseline"><span id="bcPh"></span><b id="bcLeft"></b></div>`;
    if (bc.phase !== 'bet') h += `<div class="dicebox" id="bcDice"></div>`;
    h += `<div class="faces">` + S.FACES.map((f, i) => `<div class="face" data-act="bcbet" data-i="${i}" id="bcF${i}"><span class="mine" id="bcM${i}"></span><img src="${iconURL('face', i)}"><div class="nm">${f.name}</div><div class="tot" id="bcT${i}"></div><div class="who" id="bcW${i}"></div></div>`).join('') + `</div>`;
    if (bc.phase === 'bet') h += chipsHTML() + `<button class="btn sm" data-act="bcundo">↩ Huỷ cược ván này</button>`;
    if (bc.hist && bc.hist.length) h += `<div class="hist"><small>Các ván trước</small>${bc.hist.slice(-6).reverse().map((d) => `<span>${d.map((x) => `<img src="${iconURL('face', x)}" alt="${S.FACES[x].name}">`).join('')}</span>`).join('')}</div>`;
    if (bc.phase === 'bet') h += `<p class="note12">Bấm vào ô để đặt. Mỗi viên ra trúng mặt bạn cược thì ăn x1 tiền cược. Tối đa ${sh(S.MAX_BET)} mỗi ván. Ván sau không phụ thuộc ván trước.</p>`;
    side.innerHTML = h;
  }
  const ph = { bet: '💰 Đặt cược đi!', roll: '🥣 Đang lắc...', result: '🎯 Kết quả' }[bc.phase];
  $('#bcPh').textContent = ph; $('#bcLeft').textContent = Math.ceil(bc.left / 1000) + 's';
  const dbox = $('#bcDice');
  if (dbox) {
    const k = bc.dice ? bc.dice.join() : 'roll';
    if (dbox.dataset.k !== k) { dbox.dataset.k = k; dbox.innerHTML = bc.dice ? bc.dice.map((d) => `<img src="${iconURL('face', d)}">`).join('') : '<span style="font-size:28px">🥣 lắc lắc lắc...</span>'; }
  }
  for (let i = 0; i < 6; i++) {
    const my = ME.bcBets ? ME.bcBets[i] : 0, t = bc.totals[i];
    $('#bcM' + i).textContent = my ? sh(my) : ''; $('#bcM' + i).style.display = my ? '' : 'none';
    $('#bcT' + i).textContent = t.sum ? `Tổng: ${sh(t.sum)}` : 'Chưa ai cược';
    $('#bcW' + i).textContent = t.who.join(', ');
    $('#bcF' + i).classList.toggle('hit', !!(bc.dice && bc.dice.includes(i)));
  }
}

function sideRace(side) {
  const r = st.race; if (!r) return;
  const key = `race|${r.phase}|${r.round}`;
  if (key !== sideKey) {
    sideKey = key;
    let h = `<h3>🏇 ĐUA CON GIÁP — Lượt ${r.round}</h3><div class="phaseline"><span id="rPh"></span><b id="rLeft"></b></div>`;
    if (r.phase === 'bet') h += chipsHTML();
    if (r.phase === 'run') h += `<p class="note12" style="margin-top:0">🧨 🧧 ${sh(S.ITEM_COST)} mỗi món, còn <b id="rUsed"></b>. Con bị ném vọt lên rồi khựng lại, hoặc khựng rồi chạy bù: chỉ cho vui mắt, không đổi được con nào thắng.</p>`;
    h += S.RACERS.map((rc, i) => `<div class="racer" id="rc${i}"><img src="${iconURL('racer', i)}" alt=""><div><div><span class="nm">${rc.name}</span> <span class="odds">x${r.racers[i].odds}</span> <span class="sub2" id="rcB${i}"></span></div><div class="sub2" id="rcE${i}"></div><div class="bar"><i id="rcP${i}"></i></div></div><div class="acts">` +
      (r.phase === 'bet' ? `<button class="btn sm" data-act="rbet" data-i="${i}">Cược</button>` : r.phase === 'run' ? `<button class="btn sm red" data-act="phao" data-i="${i}" title="Ném pháo">🧨</button><button class="btn sm" data-act="lixi" data-i="${i}" title="Lì xì">🧧</button>` : '') +
      `</div></div>`).join('');
    if (r.phase === 'bet') h += `<button class="btn sm" data-act="rundo">↩ Huỷ cược lượt này</button><p style="font-size:12px;opacity:.8;margin:6px 0 0">Tỉ lệ thấp = con đó đang sung, dễ về nhất hơn. Sự kiện dọc đường có thể lật kèo bất cứ lúc nào! Tối đa ${sh(S.MAX_BET)} mỗi lượt.</p>`;
    side.innerHTML = h;
  }
  $('#rPh').textContent = { bet: '💰 Đặt cược!', run: '🏁 ĐANG ĐUA!', result: `🏆 ${S.RACERS[r.winner] ? S.RACERS[r.winner].name : ''} thắng!` }[r.phase];
  const ru = $('#rUsed'); if (ru) ru.textContent = `${Math.max(0, S.ITEM_PER_RACE - (ME.raceUsed || 0))}/${S.ITEM_PER_RACE}`;
  if (r.phase === 'run') { // hết lượt ném hoặc sắp tới đích thì nút mờ đi, khỏi bấm hụt
    const end = r.racers.some((x) => x.pos > S.ITEM_STOP), out = (ME.raceUsed || 0) >= S.ITEM_PER_RACE; for (const b of side.querySelectorAll('[data-act=phao],[data-act=lixi]')) b.disabled = end || out;
    if (end) $('#rPh').textContent = '🏁 SẮP TỚI ĐÍCH, thôi ném!';
  }
  $('#rLeft').textContent = r.phase === 'run' ? '' : Math.ceil(r.left / 1000) + 's';
  for (let i = 0; i < 6; i++) {
    const my = ME.raceBets ? ME.raceBets[i] : 0, t = r.totals[i];
    $('#rcB' + i).textContent = (my ? `· bạn cược ${sh(my)}` : '') + (t.sum ? ` · tổng ${sh(t.sum)}` : '');
    $('#rcE' + i).textContent = r.racers[i].ev || (t.who.length ? t.who.join(', ') : '');
    $('#rcP' + i).style.width = Math.min(100, r.racers[i].pos * 100) + '%';
    $('#rc' + i).classList.toggle('win', r.phase === 'result' && r.winner === i);
  }
}

const onSale = (it) => !!(st.shop && st.shop.sale > 0 && !it.rare && !it.tet && !it.noel);
const priceNow = (it) => (onSale(it) ? Math.round(it.price * (1 - S.SALE_OFF) / 1000) * 1000 : it.price);
function itemRow(id, it, { canBuy = true, note = '' } = {}) {
  const own = ME.owned.includes(id), on = ME.equip[it.slot] === id;
  return `<div class="item ${it.rare ? 'rare' : it.tet || it.noel ? 'tet' : ''}"><div><div><b>${it.name}</b> <span class="price">${it.qua ? '' : `${onSale(it) ? `<s>${sh(it.price)}</s> ` : ''}${sh(priceNow(it))}`}</span>${on ? ' · <span style="color:#9fe6a0">đang dùng</span>' : ''}</div>${it.perk ? `<div class="perk">✨ ${it.perk}</div>` : ''}${note ? `<div class="perk note">${note}</div>` : ''}</div><div class="acts">` +
    (!own ? (canBuy ? `<button class="btn sm" data-act="buy" data-id="${id}" ${priceNow(it) >= 1e6 ? `data-sure="Chắc chưa? -${sh(priceNow(it))}"` : ''}>Mua</button>` : '')
      : (on ? `<button class="btn sm" data-act="unequip" data-slot="${it.slot}">Tháo</button>` : `<button class="btn sm green" data-act="equip" data-id="${id}">Dùng</button>`) + (it.qua ? '' : `<button class="btn sm red" data-act="sell" data-id="${id}" data-sure="${ME.refund && ME.refund[id] ? `Trả lại? +${sh(ME.refund[id])}` : `Bán thật? +${sh(Math.floor(it.price / 2))}`}">${ME.refund && ME.refund[id] ? 'Trả lại' : 'Bán'}</button>`)) +
    `</div></div>`;
}
function sideShop(side) {
  const sp = st.shop || { rare: [], tetOpen: false };
  const key = `shop|${ME.owned.join()}|${S.SLOTS.map((k) => ME.equip[k]).join()}|${JSON.stringify([ME.refund, sp.rare, sp.tetOpen, sp.sale > 0, !!st.noel])}`;
  if (key === sideKey) return;
  sideKey = key;
  const groups = { hat: '🎩 Mũ', shirt: '👘 Áo', acc: '✨ Phụ kiện', pet: '🐾 Thú cưng (chạy theo bạn)', xe: '🚗 Xe cộ (phím G để lái)' };
  let h = `<h3>🛍️ SHOP ĐỒ TẾT</h3>${sp.sale > 0 ? `<div class="saleTag">🏷️ ĐANG GIẢM ${S.SALE_OFF * 100}% đồ thường!</div>` : ''}<p style="font-size:12px;margin:0 0 8px">Mua xong mặc luôn. Món có ✨ chỉ có tác dụng khi đang mặc. Tài sản = tiền + nửa giá đồ đang có (bán lại được nửa giá).</p>`;
  // đồ Noel
  const quaIds = ME.owned.filter((id) => S.ITEMS[id].qua); if (quaIds.length) h += `<div class="shopgrp"><b>🎁 Quà bắn cá</b>${quaIds.map((id) => itemRow(id, S.ITEMS[id], { canBuy: false })).join('')}</div>`;
  const noelIds = Object.keys(S.ITEMS).filter((id) => S.ITEMS[id].noel && (st.noel || ME.owned.includes(id)));
  if (noelIds.length) h += `<div class="shopgrp"><b>🎄 Đồ Noel</b> <span class="sub3">${st.noel ? 'chỉ bán tới hết 25/12' : 'đã ngừng bán'}</span>${noelIds.map((id) => itemRow(id, S.ITEMS[id], { canBuy: !!st.noel })).join('')}</div>`;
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
    for (const [id, it] of Object.entries(S.ITEMS)) if (it.slot === slot && !it.rare && !it.tet && !it.noel && !it.qua) h += itemRow(id, it);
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
  // nói trước thắng thì lãi bao nhiêu, kẻo đặt nhiều vào cửa trên rồi ngỡ ngàng
  const vest = ME.equip.shirt === 'vest', lai = (c, amt) => sh(Math.round(amt * (c.odds - 1) * (vest ? 1 + S.PERK : 1)));
  let h = `<h3>🐓 SỚI ĐÁ GÀ — Trận ${d.round}</h3><div class="phaseline"><span>${{ bet: '💰 Đặt cược!', fight: `⚔️ Hiệp ${d.hiep}/12`, result: `🏆 ${SIDE[d.winner] || ''} thắng!` }[d.phase]}</span><b id="dgLeft"></b></div>`;
  h += `<div class="cocks">` + d.cocks.map((c, i) => `<div class="cock ${i ? 'blue' : 'red'} ${d.phase === 'result' && d.winner === i ? 'win' : ''}">
    <div class="ctop"><img src="${iconURL('cock', i)}" alt=""><div><b>${esc(c.name)}</b><div class="sub3">Gà ${SIDE[i]} · <span class="odds">x${c.odds}</span> · ${c.odds < d.cocks[1 - i].odds ? 'cửa trên' : c.odds > d.cocks[1 - i].odds ? 'cửa dưới' : 'cân kèo'}</div></div></div>
    <div class="stat">Máu ${bar(c.hp, c.maxHp, i ? '#4f9fd8' : '#e63946')} <small>${c.hp}/${c.maxHp}</small></div>
    <div class="stat">Sức ${bar(c.pow, 10, '#ffd75e')} <small>${c.pow}</small></div><div class="stat">Tốc ${bar(c.spd, 10, '#9fe6a0')} <small>${c.spd}</small></div>
    <div class="sub3">${d.totals[i].sum ? 'Tổng cược ' + sh(d.totals[i].sum) : 'Chưa ai cược'}${myB[i] ? ` · <b>bạn ${sh(myB[i])}</b>` : ''}</div>
    <div class="sub3 dglai">${myB[i] ? `Thắng thì lãi <b>${lai(c, myB[i])}</b>` : `Cược ${sh(selChip)}, thắng lãi <b>${lai(c, selChip)}</b>`}${vest ? ' (có vest +5%)' : ''}</div>
    ${d.phase === 'bet' ? `<button class="btn sm ${i ? '' : 'red'}" data-act="dgbet" data-i="${i}">Cược ${SIDE[i]} ${sh(selChip)}</button>` : ''}</div>`).join('') + `</div>`;
  if (d.phase === 'bet') {
    h += chipsHTML() + (ME.dgBets ? `<button class="btn sm" data-act="dgundo">↩ Huỷ cược trận này</button>` : '');
  }
  if (d.log && d.log.length) h += `<div class="dglog">${d.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`;
  if (d.phase === 'bet') h += `<p style="font-size:12px;opacity:.8;margin:6px 0 0">Tỉ lệ tính theo khả năng thắng thật: gà mạnh hơn thì tỉ lệ thấp hơn. Trúng cựa đánh gấp đôi. Hết 12 hiệp thì gà còn nhiều máu hơn thắng. Tối đa ${sh(S.MAX_BET)} mỗi trận.</p>`;
  const key = 'dg' + h;
  if (key !== sideKey) { sideKey = key; side.innerHTML = h; }
  const l = $('#dgLeft'); if (l) l.textContent = d.phase === 'fight' ? '' : Math.ceil(d.left / 1000) + 's';
}
/* ---- THẦY ĐỒ ---- */
function sideThayDo(side) {
  const pr = ME.prog || {};
  const key = `td|${JSON.stringify(pr.que)}|${ME.owned.join()}|${ME.equip.chu}|${!!(st.shop && st.shop.sale > 0)}`;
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
  else h += cardHTML(null).repeat(tb.dealer.n);
  h += `</div></div>`;
  // bài của tôi
  if (seated) {
    const max = xd ? 2 : 3, short = tb.phase === 'play' && my.hold < my.bet * (max - 1);
    h += `<div class="cdrow mine"><div class="cdlbl">🫵 Bài của bạn · cược ${sh(my.bet)}${my.label ? ` · <b>${my.label}</b>` : ''}</div><div class="hand">`;
    if (tb.phase === 'bet') h += '<span style="opacity:.7">Chờ chia bài...</span>';
    else h += my.hand.map((c) => cardHTML(c)).join('');
    h += `</div>`;
    if (tb.phase === 'play') h += `<div class="cdlbl note">🔒 Giữ cọc ${sh(my.hold)}, hết ván trả lại${short ? `. Bạn không đủ cọc nên bài đẹp chỉ ăn thêm tới ${sh(my.hold)}` : ''}</div>`;
    if (tb.phase === 'play' && xd) {
      h += `<div class="cdacts">` + (my.done ? '<span>✋ Đã dằn, chờ lật bài...</span>' :
        `<button class="btn green" data-act="cdhit" data-k="${kind}">🃏 Rút</button><button class="btn" data-act="cdstand" data-k="${kind}" ${my.total < 16 ? 'disabled title="Dưới 16 điểm phải rút"' : ''}>✋ Dằn</button>`) + `</div>`;
    }
    h += `</div>`;
  }
  if (tb.phase === 'bet') {
    h += chipsHTML() + `<button class="btn green" data-act="cdbet" data-k="${kind}">💰 Đặt ${sh(selChip)}</button> ${seated ? `<button class="btn sm" data-act="cdundo" data-k="${kind}">↩ Huỷ cược</button>` : ''}`;
  } else if (!seated && tb.phase === 'play') h += `<p style="opacity:.8">Ván này bạn không cược, chờ ván sau nhé.</p>`;
  // người cùng bàn
  if (tb.seats.length) {
    h += `<div class="cdlbl" style="margin-top:8px">👥 Cùng bàn</div>` + tb.seats.map((s) => `<div class="seat"><span><b>${esc(s.name)}</b> · ${sh(s.bet)}${s.label ? ` · ${s.label}` : ''}</span><span class="hand smallh">${s.cards ? s.cards.map((c) => cardHTML(c, 'mini')).join('') : Array(s.n).fill(cardHTML(null, 'mini')).join('')}</span>${s.out !== null && s.out !== undefined ? `<b class="${s.out > 0 ? 'pos' : s.out < 0 ? 'neg' : ''}">${s.out > 0 ? '+' : ''}${sh(s.out)}</b>` : ''}</div>`).join('');
  }
  if (tb.phase === 'bet') h += `<p style="font-size:12px;opacity:.8;margin:6px 0 0">${xd
    ? 'Luật Việt: dưới 16 phải rút, quá 21 là quắc. Xì bàn, xì dách, ngũ linh ăn x2. Nhà cái rút tới 17 mới dằn; bằng điểm từ 18 trở xuống thì nhà cái ăn, từ 19 thì hoà.'
    : 'Cộng điểm 3 lá lấy hàng đơn vị, 9 nút là cao nhất. Ba tiên (3 lá J/Q/K) ăn x3, nhà cái có ba tiên thì bạn thua x3. Bằng nút thì hoà, cùng bù thì nhà cái ăn.'}</p>`;
  const key = 'cd' + kind + h;
  if (key !== sideKey) { sideKey = key; side.innerHTML = h; }
  const l = $('#cdLeft'); if (l) l.textContent = Math.ceil(tb.left / 1000) + 's';
}

/* ---- LÔ TÔ ---- */
function sideLoto(side) {
  const m = st.loto; if (!m) return; const tk = ME.loto || [], C = S.LOTO, on = new Set(m.called), last = m.called[m.called.length - 1];
  const wait = new Set(m.phase === 'call' ? tk.flat().map((r) => r.filter((n) => !on.has(n))).filter((r) => r.length === 1).flat() : []); // số mình đang chờ để kinh
  let h = `<h3>🎤 LÔ TÔ — Ván ${m.round}</h3><div class="phaseline"><span>${{ bet: '🎟️ Mua vé đi bà con!', call: '📣 Đang kêu số', result: '🎉 KINH!' }[m.phase]}</span><b id="ltLeft"></b></div>`;
  h += `<div class="lotoTop">${m.phase === 'bet' ? '' : `<div class="ball">${last || '?'}</div>`}<div>💰 Hũ <b>${sh(m.pot)}</b><br><small>${m.phase === 'bet' ? `${m.n} vé đã bán` : m.phase === 'call' ? (wait.size ? `😱 Bạn đang chờ số <b>${[...wait].join(', ')}</b>!` : m.near ? `😱 ${m.near} vé đang chờ 1 số!` : `Đã kêu ${m.called.length}/${C.balls} số`) : `Trúng: ${esc(m.winners.join(', '))}`}</small></div></div>`;
  if (m.phase === 'bet') h += `<button class="btn green" data-act="ltbuy" ${tk.length >= C.max ? 'disabled' : ''}>🎟️ Mua vé ${sh(C.price)} (${tk.length}/${C.max})</button> ${tk.length ? '<button class="btn sm" data-act="ltundo">↩ Trả vé</button>' : ''}<div style="height:8px"></div>`;
  else if (!tk.length) h += '<p style="opacity:.8">Ván này bạn không có vé, chờ ván sau nhé.</p>';
  h += tk.map((rows) => `<div class="ticket">${rows.map((r) => `<div class="trow ${m.phase !== 'bet' && r.every((n) => on.has(n)) ? 'full' : ''}">${r.map((n) => `<span class="${on.has(n) ? 'on' : ''} ${n === last ? 'last' : ''} ${wait.has(n) ? 'wait' : ''}">${n}</span>`).join('')}</div>`).join('')}</div>`).join('');
  if (m.phase !== 'bet') h += `<div class="called">${m.called.slice(-15).map((n) => `<i>${n}</i>`).join('')}</div>`;
  if (m.who.length) h += `<p class="note12">👥 ${m.who.map((w) => `${esc(w.name)} (${w.n})`).join(' · ')}</p>`;
  h += `<p class="note12">Mỗi vé 3 hàng, mỗi hàng 5 số. Số kêu tới đâu tự dò tới đó, ai đủ một hàng trước thì ăn hũ (${C.back * 100}% tiền vé). Luôn có ít nhất ${C.minTickets} vé: thiếu thì khách chợ mua thêm.</p>`;
  const key = 'lt' + h; if (key !== sideKey) { sideKey = key; side.innerHTML = h; }
  $('#ltLeft').textContent = m.phase === 'call' ? '' : Math.ceil(m.left / 1000) + 's';
}
/* ---- CÂY LÌ XÌ ---- */
let bocAt = null, bocTill = 0;
function sideBoc(side) {
  const b = ME.boc, t = performance.now(), show = b && t < bocTill;
  const key = `boc|${show ? b.at : ''}`; if (key === sideKey) return; sideKey = key;
  const best = S.BOC.map(([v, w]) => `<span>${v ? sh(v) : '👻 0 xu'} <b>${String(+(w * 100).toFixed(1)).replace('.', ',')}%</b></span>`).join('');
  side.innerHTML = `<h3>🌳 CÂY LÌ XÌ</h3><p class="note12" style="margin-top:0">Mỗi lần bốc ${sh(S.BOC_COST)}. Chọn một bao, mở ra xem hên xui, tám bao kia cũng lật cho coi luôn.</p>
    <div class="envs">${Array.from({ length: 9 }, (_, i) => show ? `<div class="env open ${i === b.i ? 'mine' : ''} ${b.vals[i] >= 250000 ? 'big' : ''}">${b.vals[i] ? sh(b.vals[i]) : '👻'}</div>` : `<button class="env" data-act="boc" data-i="${i}" aria-label="Bao số ${i + 1}">福</button>`).join('')}</div>
    <p class="center" style="min-height:22px;margin:6px 0"><b>${show ? (b.vals[b.i] >= 1e6 ? '🎊 ĐỘC ĐẮC!!!' : b.vals[b.i] > S.BOC_COST ? '🎉 Hên quá!' : b.vals[b.i] === S.BOC_COST ? '😌 Hoà vốn' : b.vals[b.i] ? '😅 Gỡ được chút' : '👻 Tiền âm phủ!') : 'Bốc bao nào đây?'}</b></p><div class="odd9">${best}</div>`;
}

/* =================== NGƯỜI ĐỨNG GẦN · OẲN TÙ TÌ · SỰ KIỆN =================== */
const setHTML = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } el.classList.toggle('hidden', !h); };
function renderSocial() {
  // người gần nhất
  let q = null, bd = S.PRANK_RANGE; for (const p of st.players) if (p.id !== myId) { const d = Math.hypot(p.x - me.x, p.y - me.y); if (d < bd) { bd = d; q = p; } }
  const rp = ME.rps, ev = st.ev, mp = mySelf(), cb = $('#carBtn'), xeQ = q && !mp.ride && !mp.xe && S.XE[q.xe] && bd <= S.XE_REACH && st.players.filter((p) => p.ride === q.id).length < S.XE[q.xe].seats - 1;
  $('#hornBtn').classList.toggle('hidden', !(mp.xe || mp.ride));
  cb.classList.toggle('hidden', !ME.equip.xe && !mp.ride); cb.classList.toggle('on', !!(mp.xe || mp.ride)); cb.title = mp.ride ? 'Xuống xe (G)' : mp.xe ? 'Cất xe (G)' : 'Lái xe (G)'; cb.textContent = ME.equip.xe === 'xe_dap' && !mp.ride ? '🚲' : ME.equip.xe === 'xe_may' && !mp.ride ? '🛵' : '🚗';
  const nb = Xoso.near(), veBtn = nb < 0 || (IS_MOBILE && mobOpen) ? '' : `<button class="btn sm green" data-vsnear="${nb}">🎟️ Mua vé của ${S.XOSO.NGUOI[nb].ten}</button>`;
  setHTML($('#near'), veBtn + (q && !rp && !(IS_MOBILE && mobOpen) ? `<button class="nm" data-hoi="prof" data-id="${q.id}" title="Xem hồ sơ">${esc(q.name)}</button>${!ME.oaq ? `<button class="btn sm" data-hoi="inv" data-id="${q.id}" title="Rủ đánh ô ăn quan" aria-label="Rủ đánh ô ăn quan">♟️</button>` : ''}${xeQ ? `<button class="btn sm green" data-act="xeride" data-id="${q.id}">🛵 Lên xe</button>` : ''}<button class="btn sm" data-act="rpsamt" title="Đổi mức cược">${sh(selChip)} ⇅</button><button class="btn sm green" data-act="rpsinv" data-id="${q.id}" ${bd > S.RPS_RANGE ? 'disabled title="Lại gần hơn"' : ''}>✊ Oẳn tù tì</button><button class="btn sm red" data-act="prank" data-id="${q.id}">${st.noel ? '⛄ Ném tuyết' + (IS_MOBILE ? '' : ' (F)') : '🧨 Trêu'}</button><button class="btn sm" data-ui='{"gift":"${q.id}"}' title="Tặng quà">🎁</button>` : ''));
  // chạy taxi: chỉ hiện khi đang lái xe máy, xe hơi
  const tx = ME.taxi, can = S.V.TAXI.k[mp.xe];
  setHTML($('#taxi'), !can || (IS_MOBILE && mobOpen) ? '' : !tx ? '<button class="btn sm green" data-act="taxi">🚕 Đón khách</button>' : `<span>${tx.ph === 'wait' ? '🚕 Đang chờ khách gọi...' : tx.ph === 'go' ? `🙋 Đón <b>${esc(tx.who)}</b> ở ${esc(tx.n)}` : `🚕 Chở <b>${esc(tx.who)}</b> tới ${esc(tx.n)}`}${tx.fare ? ` · <b class="price">${sh(tx.fare)}</b>` : ''}</span><button class="btn sm red" data-act="taxi">Nghỉ</button>`);
  // oẳn tù tì
  let h = '';
  if (rp) {
    const s = Math.ceil(rp.left / 1000), nm = esc(rp.foe);
    if (rp.phase === 'invite') h = rp.mineInvite ? `<h3>✊ Chờ ${nm} trả lời... ${s}s</h3><button class="btn" data-act="rpsno">Thôi, rút lại</button>` : `<h3>✊ ${nm} thách bạn oẳn tù tì!</h3><p>${rp.amt ? `Cược <b>${fmt(rp.amt)}</b>, ai thắng lấy hết` : 'Chơi cho vui, <b>không ăn tiền</b>'}. Còn ${s}s</p><button class="btn green" data-act="rpsok">Chơi luôn!</button> <button class="btn red" data-act="rpsno">Không chơi</button>`;
    else if (rp.phase === 'pick') h = `<h3>${rp.tie ? `🤝 Hoà rồi, ra lại! (lần ${rp.tie + 1})` : `Oẳn... tù... tì! · ${rp.amt ? sh(rp.amt) : 'cho vui'}`}</h3><p>${rp.my === null ? `Chọn mau, còn ${s}s` : `Đã chọn, chờ ${nm}... ${s}s`}</p><div class="hands">${S.RPS.map((e, i) => `<button class="hand3 ${rp.my === i ? 'on' : ''}" data-act="rpspick" data-i="${i}" ${rp.my !== null ? 'disabled' : ''}>${e}<small>${S.RPS_NAME[i]}</small></button>`).join('')}</div>`;
    else h = `<h3>${rp.win > 0 ? `🏆 THẮNG!${rp.amt ? ' +' + sh(rp.amt) : ''}` : rp.win < 0 ? rp.amt ? `😵 Thua mất ${sh(rp.amt)}` : '😵 Thua rồi!' : '🤝 Hoà!'}</h3><div class="hands"><div class="hand3 on">${S.RPS[rp.my]}<small>Bạn</small></div><b class="vs">VS</b><div class="hand3">${S.RPS[rp.foePick]}<small>${nm}</small></div></div>`;
  }
  setHTML($('#rps'), h);
  const rk = rp ? rp.phase + rp.tie : ''; if (rk !== rpsPh) { if (rp && rp.phase === 'show') Sound.play(rp.win > 0 ? 'win' : rp.win < 0 ? 'lose' : 'miss'); rpsPh = rk; }
  // sự kiện cả chợ
  const kind = ev ? ev.kind : '';
  if (kind !== evKind) { if (kind && evKind !== null) { Sound.play('ach'); splash = { txt: S.EVENT_NAMES[kind], t: performance.now() }; Analytics.log('market_event', { kind }); } evKind = kind; }
  const inBet = ['baucua', 'race', 'xidach', 'cao', 'daga', 'loto'].includes(currentZone());
  setHTML($('#event'), !ev ? '' : `<div class="evt"><b>${S.EVENT_NAMES[kind]}</b><span>${mmss(ev.left)}</span></div>` + ({
    santa: `<small>Đuổi theo ông già Noel, đi ngang hộp quà là nhặt. Còn ${ev.drops ? ev.drops.length : 0} hộp.</small>`,
    snow: `<small>Lại gần người khác rồi bấm ⛄ Ném tuyết${IS_MOBILE ? '' : ' (phím F)'}. Bạn trúng: <b>${ME.snow || 0}</b></small>` + (ev.top && ev.top.length ? `<div><small>${ev.top.slice(0, 3).map((x, i) => ['🥇', '🥈', '🥉'][i] + ' ' + esc(x.name) + ' ' + x.n).join(' · ')}</small></div>` : ''),
    lixi: `<small>Chạy theo mũi tên vàng, đi ngang bao là nhặt. Còn ${ev.drops ? ev.drops.length : 0} bao.</small>`,
    nien: `<div class="hpb"><i style="width:${ev.hp / ev.max * 100}%"></i></div>` + (Math.hypot(ev.x - me.x, ev.y - me.y) <= S.NIEN_RANGE ? '<button class="btn red" data-act="evhit">🧨 NÉM PHÁO' + (IS_MOBILE ? '' : ' (F)') + '</button>' : '<small>Chạy lại gần rồi ném pháo đuổi nó!</small>'),
    congan: `<small class="${inBet ? 'warn' : ''}">${inBet ? '🏃 Bạn đang ở khu cược, CHẠY RA NGAY!' : '✅ Bạn đang an toàn. Đừng vào khu cược!'}</small>`,
    keoco: kind === 'keoco' ? Hoi.eventHTML(ev) : '', dovui: kind === 'dovui' ? Hoi.eventHTML(ev) : '',
    sale: `<small>Đồ thường trong Shop và chữ của Thầy đồ giảm ${S.SALE_OFF * 100}%.</small>` })[kind]);
}
let rpsPh = '', evKind = null, splash = null;
const throwAtNien = () => sendMsg({ t: 'ev_hit' });
let jumpAt = 0;
function jump() { // nhảy tại chỗ hoặc khi đang chạy: chỉ là hình ảnh, tường rào vẫn chắn
  const t = performance.now(); if (!joined || !W3 || t - jumpAt < 650 || mySelf().xe || me.ride) return; jumpAt = t; W3.jump('me'); sendMsg({ t: 'jump' }); Sound.play('pop', 90);
}
$('#hornBtn').addEventListener('click', (e) => { sendMsg({ t: 'xe_coi' }); e.currentTarget.blur(); });
$('#carBtn').addEventListener('click', (e) => { sendMsg({ t: 'xe' }); e.currentTarget.blur(); });
$('#jumpBtn').addEventListener('click', (e) => { jump(); e.currentTarget.blur(); });
function onFx(m) { // pháo ném trêu người, pháo ném Niên thú
  const id = (v) => (v === myId ? 'me' : v); if (!W3) return;
  if (m.k === 'jump') return W3.jump(id(m.from));
  if (m.k === 'coi') { if (Math.hypot(m.x - me.x, m.y - me.y) < 16 * S.TILE) Sound.play(m.xe === 'xe_dap' ? 'chuong' : 'coi', 250); return; }
  if (m.k === 'den') return W3.lantern(m.x, m.y, m.s); if (m.k === 'phaohoa') return W3.fireworks(m.x, m.y);
  if (m.k === 'phao') W3.cracker(id(m.from), id(m.to), () => { stuns[m.to] = performance.now() + 700; const o = m.to === myId ? me : W3.posOf(m.to); if (o && Math.hypot(o.x - me.x, o.y - me.y) < 260) Sound.play('phao', 300); });
  else if (m.k === 'tuyet') W3.cracker(id(m.from), id(m.to), () => { stuns[m.to] = performance.now() + 500; const o = m.to === myId ? me : W3.posOf(m.to); if (!o) return; if (m.from === myId) floatText(o.x, o.y, 1.9, 'TRÚNG!', '#dff1ff'); if (Math.hypot(o.x - me.x, o.y - me.y) < 260) Sound.play('snow', 120); }, true);
  else if (m.k === 'nien') W3.cracker(id(m.from), 'nien', () => { Sound.play('pop', 90); const e = st && st.ev; if (e && e.kind === 'nien') floatText(e.x + (Math.random() - .5) * 20, e.y, 3, (m.crit ? 'BÙM! ' : '') + '-' + m.dmg, m.crit ? '#ffd23f' : '#fff'); });
}

/* =================== BIỂU CẢM + CHAT NHANH =================== */
$('#emoBtn').addEventListener('click', () => $('#emoBar').classList.toggle('hidden'));
$('#emoBar').innerHTML = `<div class="emos">${S.EMOTES.map((e, i) => `<button data-act="emote" data-i="${i}" title="Phím ${i + 1}">${e}</button>`).join('')}</div><div class="quicks">${S.QUICK_CHAT.map((q, i) => `<button data-act="quick" data-i="${i}">${esc(q)}</button>`).join('')}</div>`;

/* =================== HƯỚNG DẪN NGƯỜI MỚI =================== */
let tut = null; // { step, x, y, yaw }
const TUT = [
  { h: '👋 Chào mừng tới chợ Tết!', p: () => (IS_MOBILE ? 'Kéo joystick góc trái để đi thử vài bước.' : 'Dùng phím WASD hoặc mũi tên để đi thử vài bước.'), ok: () => Math.hypot(me.x - tut.x, me.y - tut.y) > 30 },
  { h: '🎥 Xoay góc nhìn', p: () => (IS_MOBILE ? 'Vuốt trên màn hình để xoay, chụm hai ngón để phóng to thu nhỏ.' : 'Kéo chuột (hoặc phím Q / E) để xoay, lăn chuột để phóng to thu nhỏ.'), ok: () => Math.abs(W3.turned - tut.yaw) > .25 },
  { h: '🎲 Vào một khu chơi', p: () => 'Đi lại gần một bảng tên đỏ bất kỳ. ' + (IS_MOBILE ? 'Rồi bấm nút vàng ở góc phải dưới để mở bảng chơi.' : 'Bảng chơi của khu đó sẽ hiện ra bên phải.'), ok: () => !!currentZone() },
  { h: '🧧 Mẹo nhỏ', p: () => 'Bấm 📜 Nhiệm vụ để điểm danh nhận lì xì mỗi ngày. Hết tiền thì tìm Ông Địa. Gặp người khác thì thách oẳn tù tì. Trò nào cũng hên xui thật, không ai bịp được!' },
  { h: '🏡 Ra làng lập nghiệp', p: () => 'Quanh chợ là cả ngôi làng: mua đất, xây nhà, trồng cây, câu cá, mở sạp. Bấm 🗺️ Làng để xem bản đồ và đi nhanh. Quên gì thì bấm ❓ Cách chơi.' },
];
let ttSau = false; // bấm Để sau thì lượt này thôi nhắc Sổ tân thủ
function theTanThu() { // hết hướng dẫn thì thẻ này chỉ việc kế tiếp trong Sổ tân thủ, chỉ hiện cho người mới chơi vài ván
  const pr = ME && ME.prog; if (!pr || !pr.tt || ttSau || pr.stats.games > 30 || !$('#side').classList.contains('hidden')) return ''; const V = S.TANTHU.VIEC, i = V.findIndex((q, k) => pr.tt[k] < q[1]), n = V.filter((q, k) => pr.tt[k] >= q[1]).length; if (i < 0) return ''; const q = V[i];
  return `<b>🌱 Việc tiếp theo cho người mới</b><p>${esc(q[2])}. Thưởng ${q[3] ? sh(q[3]) : q[4] + ' phiếu quà'}.</p><div class="tutf"><small>${n}/10</small><span><a href="#" data-act="ttsau">Để sau</a> ${q[5] ? `<button class="btn sm green" data-act="toitro" data-to="${q[5]}">${q[5][0] === 'g' ? 'Tới đó' : 'Mở'}</button>` : ''}</span></div>`;
}
function renderTut() {
  if (tut && TUT[tut.step].ok && TUT[tut.step].ok()) { tut.step++; tut.yaw = W3.turned; Sound.play('coin'); }
  setHTML($('#tut'), !tut ? theTanThu() : `<b>${TUT[tut.step].h}</b><p>${TUT[tut.step].p()}</p><div class="tutf"><small>${tut.step + 1}/${TUT.length}</small><span>${tut.step < TUT.length - 1 ? '<a href="#" data-act="tutend">Bỏ qua</a> <button class="btn sm" data-act="tutnext">Tiếp</button>' : '<button class="btn sm green" data-act="tutend">Vào chơi thôi!</button>'}</span></div>`);
}

// nút có data-sure: việc đắt tiền hay không lấy lại được thì phải bấm hai lần trong 4 giây
let sure = null;
const sureKey = (b) => b.dataset.sure + (b.dataset.id || b.dataset.msg || '');
function paintSure() { // bảng vẽ lại thì chữ nhắc bấm lần nữa vẫn còn, hết 4 giây thì trả chữ cũ
  const on = sure && Date.now() - sure.at < 4000;
  for (const b of document.querySelectorAll('[data-sure]')) { const s = !!on && sureKey(b) === sure.k; if (s === b.classList.contains('sure')) continue; if (s) { b._old = b.innerHTML; b.innerHTML = b.dataset.sure; } else if (b._old !== undefined) b.innerHTML = b._old; b.classList.toggle('sure', s); }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sure]'); if (!b || !joined) return; const k = sureKey(b);
  if (sure && sure.k === k && Date.now() - sure.at < 4000) { sure = null; return; }
  e.stopPropagation(); e.preventDefault(); sure = { k, at: Date.now() }; Sound.play('click'); paintSure(); setTimeout(paintSure, 4050);
}, true);
// click chung
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || !joined) return;
  const i = +b.dataset.i, a = b.dataset.act;
  switch (a) {
    case 'chip': selChip = +b.dataset.v; if (sideKey.startsWith('cd')) { sideKey = ''; renderSide(); } document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', +c.dataset.v === selChip)); break;
    case 'bcbet': if (st && st.bc && st.bc.phase === 'bet') sendMsg({ t: 'bc_bet', face: i, amount: selChip }); break;
    case 'bcundo': sendMsg({ t: 'bc_undo' }); break;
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
    case 'dgbet': if (st && st.daga && st.daga.phase === 'bet') { sendMsg({ t: 'dg_bet', side: i, amount: selChip }); Analytics.log('bet', { game: 'daga', amount: selChip }); } break;
    case 'dgundo': sendMsg({ t: 'dg_undo' }); break;
    case 'ltbuy': sendMsg({ t: 'lt_buy' }); Analytics.log('bet', { game: 'loto', amount: S.LOTO.price }); break;
    case 'ltundo': sendMsg({ t: 'lt_undo' }); break;
    case 'boc': sendMsg({ t: 'boc', i }); Analytics.log('bet', { game: 'boc', amount: S.BOC_COST }); break;
    case 'bnsit': Banca.sit(); break;
    case 'rpsamt': selChip = S.CHIPS[(S.CHIPS.indexOf(selChip) + 1) % S.CHIPS.length]; sideKey = ''; onState(); break;
    case 'rpsinv': sendMsg({ t: 'rps_invite', to: b.dataset.id, amount: selChip }); Analytics.log('rps_invite', { amount: selChip }); break;
    case 'rpsok': sendMsg({ t: 'rps_answer', ok: true }); break;
    case 'rpsno': sendMsg({ t: 'rps_answer', ok: false }); break;
    case 'rpspick': sendMsg({ t: 'rps_pick', v: i }); break;
    case 'taxi': sendMsg({ t: 'taxi' }); break;
    case 'xeride': sendMsg({ t: 'xe_ride', id: b.dataset.id }); break;
    case 'prank': sendMsg({ t: 'prank', to: b.dataset.id }); break;
    case 'evhit': throwAtNien(); break;
    case 'noelgift': sendMsg({ t: 'noel_gift' }); Analytics.log('noel_gift'); break;
    case 'emote': sendMsg({ t: 'emote', k: i }); $('#emoBar').classList.add('hidden'); break;
    case 'quick': sendMsg({ t: 'chat', text: S.QUICK_CHAT[i] }); $('#emoBar').classList.add('hidden'); break;
    case 'ttsau': e.preventDefault(); ttSau = true; renderTut(); break;
    case 'tutnext': tut.step++; tut.yaw = W3.turned; renderTut(); break;
    case 'tutagain': closeModal(); if (W3) tut = { step: 0, x: me.x, y: me.y, yaw: W3.turned }; renderTut(); break;
    case 'tutend': e.preventDefault(); tut = null; renderTut(); sendMsg({ t: 'tutorial' }); break;
    case 'que': sendMsg({ t: 'que' }); Analytics.log('xin_que'); break;
    // cửa sổ nhiệm vụ / cài đặt / góp ý
    case 'mclose': closeModal(); break;
    case 'toitro': { const [k, v] = b.dataset.to.split(':'); if (k === 'h') Hoi.show(v); else if (k === 'm') openModal(v); else { closeModal(); sendMsg({ t: 'v_go', to: v }); } break; }
    case 'qtab': questTab = b.dataset.tab; modalKey = ''; if (questTab === 'fair') sendMsg({ t: 'board' }); renderQuestModal(); break;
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
  if (['bcbet', 'rbet', 'cdbet', 'dgbet', 'buy', 'chip', 'cdhit', 'cdstand', 'phao', 'lixi', 'claimlixi', 'que', 'ltbuy', 'rpspick', 'rpsinv', 'boc', 'bnsit'].includes(a)) Sound.play('click');
  if (a === 'bcbet' || a === 'rbet' || a === 'cdbet') Analytics.log('bet', { game: { bcbet: 'baucua', rbet: 'race', cdbet: b.dataset.k }[a], amount: selChip });
  if (a === 'buy') Analytics.log('shop_buy', { item: b.dataset.id });
  b.blur();
});

/* =================== CỬA SỔ: NHIỆM VỤ · CÀI ĐẶT · GÓP Ý =================== */
let modalKind = null, modalKey = '', questTab = 'today', fbKind = 'idea', BOARD = null;
function openModal(kind) {
  modalKind = kind; modalKey = '';
  $('#modal').classList.remove('hidden');
  if (kind === 'xoso') Xoso.open(); else if (kind === 'ngua') Ngua.open(); else if (kind === 'caro') Caro.open(); else if (kind === 'cotuong') CoTuong.open(); else if (kind === 'ochu') OChu.open(); else if (kind === 'thiep') Thiep.open(); else if (kind === 'gachien') GaChien.open(); else if (kind === 'dapnieu') DapNieu.open(); else if (kind === 'cong') Cong.open(); else if (kind === 'chodo') ChoDo.open(); else if (kind === 'hoca') HoCa.open(); else if (kind === 'gapthu') GapThu.open(); else if (kind === 'nemcon') NemCon.open(); else if (kind === 'nhaysap') NhaySap.open(); else if (kind === 'keoco') KeoCo.open(); else if (kind === 'banbe') BanBe.open(); else if (kind === 'quest') renderQuestModal(); else if (kind === 'help') helpModal(); else if (kind === 'settings') renderSettings(); else if (kind === 'feedback') renderFeedback(); else if (!Hoi.modal(kind)) Vil.modal(kind);
  Analytics.log('open_panel', { panel: kind });
}
function closeModal() { modalKind = null; $('#modal').classList.add('hidden'); $('#modalBody').innerHTML = ''; }
$('#questBtn').addEventListener('click', () => openModal('quest'));
$('#helpBtn').addEventListener('click', () => openModal('help'));
/* Bảng cách chơi: mở lại được bất cứ lúc nào, không như hướng dẫn từng bước chỉ hiện lần đầu */
function helpModal() {
  const li = (t, d) => `<div class="quest"><div><b>${t}</b><small style="display:block">${d}</small></div></div>`;
  const keys = IS_MOBILE ? 'Kéo joystick để đi, vuốt màn hình để xoay, chụm hai ngón để phóng to.' : 'WASD để đi, Space để nhảy, kéo chuột hoặc Q / E để xoay, lăn chuột để phóng to, Enter để chat.';
  $('#modalBody').innerHTML = '<h2>❓ CÁCH CHƠI</h2><div class="mscroll">' + li('🕹️ Đi lại', keys) +
    li('🧧 Làm đầu tiên', 'Bấm 📜 Nhiệm vụ để điểm danh nhận lì xì và xem 3 việc hôm nay. Xu trong game là xu ảo, không nạp, không rút.') +
    li('💰 Kiếm tiền chắc ăn', 'Câu cá, kiếm củi, hái sen, rồi mua đất trồng cây, nuôi con, chế biến, bán ở sạp. Xem hết ở 📜 → 💰 Kiếm tiền.') +
    li('🎲 Khu chơi', 'Lại gần bảng tên đỏ để mở bầu cua, đua con giáp, bài, đá gà, lô tô, bắn cá. Hên xui thật, chơi lâu thường lỗ, xem 📜 → 📊 Tỉ lệ.') +
    li('🗺️ Làng', 'Bấm 🗺️ Làng để xem bản đồ và đi nhanh tới nhà, ruộng, bến sông, rừng, đền, núi.') +
    li('🐃 Chọi trâu', 'Ra Đồng lúa mở hội, chọn Trâu Đỏ hoặc Xanh rồi bấm HÒ. Không cược tiền, phe thắng có thưởng.') +
    li('🚣 Đua thuyền', 'Ra Bến sông bấm Mở đua thuyền, rủ người khác lên, rồi bấm CHÈO thật nhanh. Không cược tiền, thắng có thưởng.') +
    li('🛍️ Shop đồ Tết', 'Quần áo, nón, phụ kiện, xe, thú cưng (gà, mèo, chó, heo, nghé, lân).') +
    li('👫 Chơi cùng nhau', 'Lại gần người khác để rủ oẳn tù tì, ô ăn quan. Bấm tên ai đó để xem hồ sơ và kết bạn; 👥 Bạn bè cho biết bạn đang ở đâu, tới thẳng chỗ bạn, hoặc gửi link mời người ngoài. 📮 Góp ý để nhắn chủ chợ.') +
    li('🆘 Hết sạch tiền', 'Ra miếu Ông Địa xin lì xì, rồi đi câu hoặc kiếm củi.') +
    '</div><p class="center"><button class="btn sm" data-act="tutagain">👣 Xem lại hướng dẫn từng bước</button></p>';
}
$('#setBtn').addEventListener('click', () => openModal('settings'));
$('#fbBtn').addEventListener('click', () => openModal('feedback'));
$('#shareBtn').addEventListener('click', () => openModal('banbe'));
async function invite() { // điện thoại mở bảng chia sẻ (Zalo, Messenger...), máy tính thì chép link
  let ru = ''; try { ru = JSON.parse(store.get('chotet_user')).username || ''; } catch { }
  const data = { title: 'Chợ Tết', text: 'Vào chợ Tết chơi với tui nè!', url: location.origin + '/' + (ru ? '?ru=' + encodeURIComponent(ru) : '') };
  try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); addFeed(`📤 Đã chép link mời. Bạn mới vào chơi đủ ${S.MOI.days} ngày thì bạn được ${fmt(S.MOI.inviter)}, họ được ${fmt(S.MOI.friend)}`, 'win'); } } catch (e) { if (e.name !== 'AbortError') addFeed('📤 Gửi bạn bè link này nhé: ' + data.url); }
  Analytics.log('share', {});
}
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

// Mọi cách làm ra tiền, số lấy thẳng từ luật game nên đổi giá là bảng này đổi theo
function moneyGuide() {
  const V = S.V, li = (t, d) => `<div class="quest"><div><b>${t}</b><small style="display:block">${d}</small></div></div>`;
  const lo = (id) => V.item(id).v, pens = Object.values(V.PENS).map((d) => `${d.n.toLowerCase()} ${sh(d.price)}`).join(', ');
  return '<p class="center">Xu ảo để vui. Làm việc thì chắc ăn, cờ bạc thì hên xui và về lâu dài thường lỗ.</p><h4>Chưa có vốn</h4>' +
    li('🧧 Điểm danh và nhiệm vụ', 'Mỗi ngày ở tab Hôm nay.') + li('🧩 Ô chữ, 🐓 gà chiến', `Trong 🎪 Vui hội. Ô chữ mỗi ngày một từ, giải được có thưởng tới ${sh(S.OCHU.PRIZE[0])}. Gà chiến thắng mỗi trận ${sh(S.GACHIEN.THUONG)}, ngày ${S.GACHIEN.DAU} trận.`) + li('🎣 Câu cá, 🪓 kiếm củi, 🪷 hái sen', 'Ra Bến sông, Rừng tre, đình giữa Hồ sen rồi bán cho thương lái ở Chợ quê.') + li('🌉 Qua bờ Nam', `Câu cá biển, 🌿 hái chè, 🐚 nhặt vỏ sò (hên thì có ngọc trai ${sh(V.item('ngoc_trai').v)}). Mỗi ngày đào một kho báu được ${sh(V.KHO.pay[0])} tới ${sh(V.KHO.pay[1])}: nút đào báo nóng dần khi tới gần.`) + li('🛶 Bán cho ghe ở chợ nổi', `Mỗi ngày ghe cần ${V.GHE.n} món, trả cao hơn thương lái ${Math.round((V.GHE.k - 1) * 100)}%, mỗi món tối đa ${V.GHE.cap} cái.`) +
    li('📮 Đóng dấu danh thắng', `${fmt(V.TRIP.first)} mỗi nơi lần đầu. Đủ khu Danh lam thưởng thêm ${fmt(V.TRIP.all)}, đủ bờ Nam thưởng thêm ${fmt(V.TRIP.all2)}, đủ vùng cao thưởng thêm ${fmt(V.TRIP.all3)}, đủ miền di sản thưởng thêm ${fmt(V.TRIP.all4)}, đủ biển đảo thưởng thêm ${fmt(V.TRIP.all5)}.`) + li('🏯 Lộc phủ', `Có biệt phủ thì mỗi ngày điểm danh được thêm ${fmt(V.LOC_PHU)}.`) + li('🤝 Rủ bạn', `Bấm 👥 Bạn bè để lấy link mời. Bạn mới điểm danh đủ ${S.MOI.days} ngày thì bạn được ${fmt(S.MOI.inviter)}, họ được ${fmt(S.MOI.friend)} (tối đa ${S.MOI.max} người).`) +
    '<h4>Có vốn thì làm ăn</h4>' + li('🚕 Chạy xe chở khách', 'Có xe máy hay xe hơi thì lái xe rồi bấm Đón khách. Chở nhanh có thêm tiền boa, xe hơi được cước cao hơn.') + li('🌱 Trồng trọt', `Mua đất ${sh(V.LAND)}. Rau cải bán ${sh(lo('rau'))}, chậu mai ${sh(lo('mai'))}.`) + li('🐖 Chuồng trại', `Xây nhà rồi dựng ${pens}.<br>` + Object.entries(V.PENS).map(([id, d]) => { const r = V.penRate(id); return `${d.i} lãi chừng ${sh(Math.round(r.hour / 1000) * 1000)} một giờ, hoàn vốn ${r.payback.toFixed(1).replace('.', ',')} giờ`; }).join('<br>') + '<br>Tính theo giá gốc và thu đúng giờ.') +
    li('🍳 Bếp và thủ công', `Nấu ở Xưởng nghề hoặc sắm bếp ở nhà, làm khéo được thêm ${V.SKILL_BONUS * 100}%.`) + li('🍜 Quán trước nhà', `Mở ${sh(V.QUAN.price)}, bán giá cao hơn thương lái ${Math.round((V.QUAN.markup - 1) * 100)}%.`) +
    li('📋 Đơn đặt hàng', `Ở Chợ quê, trả cao hơn thương lái ${Math.round((V.ORDER.markup - 1) * 100)}%, mỗi giờ ${V.ORDER.perHour} đơn.`) + li('🍲 Nồi bánh chưng làng', `Ở Nhà làng: góp nếp, lá dong, thịt rồi canh lửa cùng cả chợ. Lửa đều thì được chia tới gấp ${V.NOI.HE[1]} lần đồ đã góp, mỗi ngày ${V.NOI.NGAY} nồi.`) + li('🎋 Mâm cỗ làng', `Mỗi ngày cả chợ góp một món ở Chợ quê, tab Đơn. Đủ mâm thì người góp được thêm ${sh(V.FEAST.bonus)}.`) + li('⛱️ Sạp và 📦 đấu giá', 'Tự đặt giá bán cho bà con; đứng trông sạp thì có khách mặc cả.') + li('🏅 Nhà đẹp', `Top 3 mỗi tuần được ${V.SCORE.prize.map(sh).join(', ')}.`) +
    `<h4>Để không ai làm giàu quá nhanh</h4><p class="sub3">Một món bán cho thương lái quá ${V.SELL_FULL} cái trong ngày thì rẻ dần, thấp nhất còn ${V.SELL_FLOOR * 100}%. Quán, đơn hàng, chạy xe và thưởng khéo tay quá ${sh(V.EXTRA_CAP)} một ngày chỉ còn ${V.EXTRA_OVER * 100}%. Cô Năm bán mỗi thứ tối đa ${V.HX_DAY} cái một ngày.</p>`;
}
// mọi trò có thưởng mỗi ngày ở một chỗ: còn mấy lượt, thưởng bao nhiêu, bấm là tới
function troHTML() {
  const pr = ME.prog, don = S.bnDon(pr.day).filter((q, i) => S.bnDonLa(pr.caDon, i) < q.n).length, m = (k) => ((pr.mot || []).includes(k) ? 0 : 1), C = S;
  const L = [ // [tên, còn, tối đa, thưởng, nơi]
    ['🧩 Ô chữ Tết', ME.oc ? 0 : 1, 1, `tới ${sh(C.OCHU.PRIZE[0])}`, 'h:chu'], ['📋 Đơn hàng bắn cá', don, 3, `${C.BANCA.DON.NHOM.reduce((a, q) => a + q.VE, C.BANCA.DON.THEM)} phiếu`, 'g:banca'],
    ['🧸 Máy gắp thú bông', ME.gt, C.GAP.FREE, 'một lượt miễn phí, thú bông mang về kệ', 'm:gapthu'], ['🐠 Cho cá cảnh ăn', ME.hc == null ? 1 : ME.hc, 1, ME.hc == null ? 'rước cá ở sạp bắn cá về nuôi' : `${C.HOCA.AN} phiếu mỗi con`, 'm:hoca'], ['🛶 Chèo đò Tràng An', ME.da, C.DOTA.LUOT, `tới ${sh(C.DOTA.THUONG)} một chuyến`, 'g:trangan'], ['🎋 Nhảy sạp', ME.ns, C.SAP.LUOT, `tới ${sh(C.SAP.THUONG)} một lượt`, 'g:banlac'], ['🎯 Ném còn', ME.nc, C.CON.LUOT, `${sh(C.CON.THUONG)} một quả, trúng liền được thêm`, 'g:banlac'], ['🔔 Cồng chiêng', ME.cg, C.CONG.LUOT, `${sh(C.CONG.THUONG)} một nhịp`, 'g:nharong'],
    ['🪢 Kéo co', ME.kc, C.DAY.LUOT, st.kc && !st.kc.dang ? `<b class="pos">${st.kc.n} người đang chờ!</b>` : `thắng ${sh(C.DAY.THANG)}`, 'g:baibien'], ['🏺 Đập niêu', ME.dn, C.NIEU.LUOT, 'kẹo lạc, lì xì, hên thì to', 'h:nieu'],
    ['♟️ Cờ tướng, thắng máy', m('cot'), 1, sh(C.COT.reward), 'h:cot'], ['❌⭕ Caro, thắng máy', m('caro'), 1, sh(C.CARO.reward), 'h:caro'], ['🌰 Ô ăn quan, thắng máy', m('oaq'), 1, sh(C.OAQ.reward), 'h:oaq'], ['🐴 Cá ngựa', m('ngua'), 1, sh(C.NGUA.reward), 'h:ngua'],
  ].map((q) => (q[1] === undefined ? [q[0], q[2], ...q.slice(2)] : q)); const con = L.filter((q) => q[1] > 0), het = L.filter((q) => q[1] <= 0);
  return `<p class="center">Trò miễn phí, có thưởng mỗi ngày. ${con.length ? `Hôm nay còn <b>${con.length}</b> trò chưa chơi hết lượt.` : '<b>Bạn chơi hết sạch rồi, giỏi quá! Nửa đêm có lượt mới.</b>'}</p>` + [...con, ...het].map(([n, c, max, t, to]) => `<div class="quest ${c > 0 ? '' : 'done'}"><div><b>${c > 0 ? '' : '✅ '}${n}</b><small style="display:block">${t}</small></div><div class="qr"><small>${c > 0 ? `còn ${c}/${max}` : 'hết lượt'}</small><button class="btn sm ${c > 0 ? 'green' : ''}" data-act="toitro" data-to="${to}">${to[0] === 'g' ? 'Tới đó' : 'Chơi'}</button></div></div>`).join('');
}
function renderQuestModal() {
  const pr = ME && ME.prog; if (!pr) return;
  const key = questTab + (questTab === 'tro' ? JSON.stringify([ME.oc, ME.hc, ME.gt, ME.nc, ME.da, ME.ns, ME.cg, ME.kc, ME.dn, st.kc]) : '') + JSON.stringify(pr) + JSON.stringify(st.week);
  if (key === modalKey) return;
  const old = modalKey.startsWith(questTab + '{') && $('#modalBody .mscroll'), y = old ? old.scrollTop : 0; modalKey = key; // cùng tab thì giữ chỗ đang cuộn
  const achs = Object.entries(S.ACHIEVEMENTS).filter(([id, a]) => !a.old || pr.ach.includes(id)); // thành tựu thời trò bịp: chỉ ai có mới thấy
  const tabs = [['today', '📜 Hôm nay'], ['tro', '🎡 Trò có thưởng'], ['ach', `🏅 Thành tựu ${pr.ach.length}/${achs.length}`], ['title', '🎖️ Danh hiệu'], ['week', '🔥 BXH tuần'], ['money', '💰 Kiếm tiền'], ['fair', '📊 Tỉ lệ']];
  let h = `<h2>📜 NHIỆM VỤ & THÀNH TỰU</h2><div class="tabs mtabs">${tabs.map(([k, l]) => `<button class="tab ${questTab === k ? 'on' : ''}" data-act="qtab" data-tab="${k}">${l}</button>`).join('')}</div><div class="mscroll">`;
  if (questTab === 'today') {
    const cur = pr.claimed ? pr.streak : pr.streak + 1; // ngày sẽ nhận / đã nhận
    h += `<div class="lixiRow">${S.STREAK.map((v, i) => `<div class="lx ${i + 1 < cur || (pr.claimed && i + 1 === cur) ? 'got' : ''} ${i + 1 === cur ? 'cur' : ''}"><span>Ngày ${i + 1}</span><b>${sh(v)}</b></div>`).join('')}</div>`;
    h += pr.claimed ? `<p class="center">✅ Hôm nay đã điểm danh. Mai vào tiếp để nhận <b>${sh(S.STREAK[pr.streak % 7])}</b> (bỏ 1 ngày là về ngày 1).</p>`
      : `<button class="btn big" data-act="claimlixi">🧧 ĐIỂM DANH NHẬN ${sh(S.STREAK[cur - 1])}</button>`;
    if (pr.tt) { const T = S.TANTHU, x = T.VIEC.map((q, i) => [q, pr.tt[i], i]), con = x.filter(([q, n]) => n < q[1]); // sổ tân thủ, làm đủ mười việc là đóng
      h += `<h4>🌱 Sổ tân thủ ${10 - con.length}/10 <small>· đủ mười việc thưởng thêm ${sh(T.QUA)}</small></h4>` + con.slice(0, 4).map(([q, n]) => `<div class="quest"><div><b>${esc(q[2])}</b>${q[1] > 1 ? `<small style="display:block">${n}/${q[1]}</small>` : ''}</div><div class="qr"><small>+${q[3] ? sh(q[3]) : q[4] + ' phiếu'}</small>${q[5] ? `<button class="btn sm green" data-act="toitro" data-to="${q[5]}">${q[5][0] === 'g' ? 'Tới đó' : 'Mở'}</button>` : ''}</div></div>`).join('') + (con.length > 4 ? `<p class="sub3 center">Còn ${con.length - 4} việc nữa, xong việc nào hiện tiếp việc sau.</p>` : ''); }
    const fe = ME.vil && ME.vil.feast; if (fe) h += `<p class="center">🎋 Mâm cỗ làng hôm nay: <b>${S.V.item(fe.item).n}</b> ${fe.done ? 'đã đủ' : `${fe.got}/${fe.goal}, góp ở Chợ quê, tab Đơn`}.</p>`;
    h += `<h4>Nhiệm vụ hôm nay <small>· làm mới lúc 00:00</small></h4>` + pr.quests.map((q) => {
      const def = S.QUESTS[q.id];
      return `<div class="quest ${q.done ? 'done' : ''}"><div><b>${q.done ? '✅' : '▫️'} ${esc(S.questText(q.id))}</b><span class="qbar"><i style="width:${Math.round(q.n / def.goal * 100)}%"></i></span></div><div class="qr"><small>${q.n}/${def.goal}</small><b>+${sh(def.reward)}</b></div></div>`;
    }).join('') + `<p class="sub3 center">Xong là tự cộng tiền, không cần bấm nhận.</p>`;
    if (pr.wk) h = h.replace('<h4>Nhiệm vụ hôm nay', `<h4>🗓️ Nhiệm vụ tuần <small>· cả chợ chung 3 việc, đổi vào thứ Hai</small></h4>` + pr.wk.map((q) => { const d = S.WEEKLY[q.id]; return `<div class="quest ${q.done ? 'done' : ''}"><div><b>${q.done ? '✅' : '▫️'} ${esc(d.txt.replace('{n}', d.goal))}</b><span class="qbar"><i style="width:${Math.round(q.n / d.goal * 100)}%"></i></span></div><div class="qr"><small>${q.n}/${d.goal}</small><b>+${sh(d.reward)}</b></div></div>`; }).join('') + '<h4>Nhiệm vụ hôm nay');
  } else if (questTab === 'tro') { h += troHTML();
  } else if (questTab === 'ach') {
    h += `<div class="achGrid">` + achs.map(([id, a]) => `<div class="ach ${pr.ach.includes(id) ? 'on' : ''}"><b>${pr.ach.includes(id) ? '🏅' : '🔒'} ${a.name}</b><small>${a.desc}</small></div>`).join('') + `</div>`;
  } else if (questTab === 'title') {
    h += `<p>Danh hiệu hiện dưới tên bạn cho cả chợ thấy. Mở khoá thành tựu hoặc vào top 3 BXH tuần để có thêm.</p>`;
    h += `<div class="titleList"><button class="btn ${!pr.title ? 'on' : ''}" data-act="settitle" data-title="">Không hiện</button>` +
      (pr.titles.length ? pr.titles.map((t) => `<button class="btn ${pr.title === t ? 'on' : ''}" data-act="settitle" data-title="${esc(t)}">${esc(t)}</button>`).join('') : '<p class="sub3">Chưa có danh hiệu nào. Chơi thêm đi!</p>') + `</div>`;
  } else if (questTab === 'week') {
    const wk = st.week || { top: [] };
    h += `<p>Xếp theo <b>lãi từ các trò cược</b> trong ${esc(S.weekLabel(wk.key))} (thứ Hai → Chủ nhật). Lì xì, nhiệm vụ, Ông Địa, sự kiện và oẳn tù tì không tính. Ví tiền không bị reset.</p>
      <p>Chốt lúc 00:00 thứ Hai: 🥇 ${sh(S.SEASON_REWARD[0])} · 🥈 ${sh(S.SEASON_REWARD[1])} · 🥉 ${sh(S.SEASON_REWARD[2])} + danh hiệu tuần.</p>
      <p>Lãi của bạn tuần này: <b class="${pr.profit >= 0 ? 'pos' : 'neg'}">${pr.profit >= 0 ? '+' : ''}${fmt(pr.profit)}</b></p>`;
    h += `<div class="wkList">` + (wk.top.length ? wk.top.map((p, i) => `<div class="row ${p.id === myId ? 'you' : ''}"><span>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1 + '.'} ${esc(p.name)}${p.on ? ' <i class="dot"></i>' : ''}</span><span class="${p.profit >= 0 ? 'pos' : 'neg'}">${p.profit >= 0 ? '+' : ''}${fmt(p.profit)}</span></div>`).join('') : '<p class="sub3">Chưa ai có lãi tuần này.</p>') + `</div>`;
    if (wk.last && wk.last.top && wk.last.top.length) h += `<h4>Tuần trước (${esc(S.weekLabel(wk.last._id))})</h4>` + wk.last.top.slice(0, 3).map((p) => `<div class="row"><span>${['🥇', '🥈', '🥉'][p.rank - 1]} ${esc(p.name)}</span><span class="pos">+${fmt(p.profit)}</span></div>`).join('');
  }
  else if (questTab === 'money') h += moneyGuide();
  else if (questTab === 'fair') {
    h += `<p>Mọi trò đều <b>quay ngẫu nhiên trên máy chủ</b>, nhà cái không xem trước và không chỉnh được. Chơi càng lâu, tiền trả lại càng gần tỉ lệ bên dưới; chơi vài ván thì hên xui.</p>`;
    h += '<div class="fair">' + Object.entries(S.FAIR).map(([k, [name, r]]) => {
      const g = BOARD && BOARD.g[k], real = g && g.n >= 30 && g.bet ? g.ret / g.bet : null, pc = (v) => (Math.round(v * 1000) / 10 + '%').replace('.', ',');
      return `<div class="fr"><div><b>${name}</b><span>Theo luật <b>${pc(r)}</b></span><span>${real === null ? `Thật: chờ đủ 30 lượt (${g ? g.n : 0})` : `Thật <b class="${real >= 1 ? 'pos' : ''}">${pc(real)}</b> · ${g.n.toLocaleString('vi-VN')} lượt`}</span></div>${g && g.h.length ? `<small>Gần đây: ${g.h.slice(0, 8).map(esc).join(' · ')}</small>` : ''}</div>`;
    }).join('') + '</div>';
    if (BOARD && BOARD.since) h += `<p class="sub3 center">Số liệu thật của cả chợ, tính từ ${new Date(BOARD.since).toLocaleDateString('vi-VN')}. Oẳn tù tì là cược tay đôi, nhà cái không ăn đồng nào.</p>`;
  }
  h += `</div>`;
  $('#modalBody').innerHTML = h;
  const sc = $('#modalBody .mscroll'); if (sc) sc.scrollTop = y;
}
function renderSettings() {
  $('#modalBody').innerHTML = `<h2>⚙ CÀI ĐẶT</h2><p class="sub3 center">Lưu riêng trên máy này.</p>
    <label for="volMusic">🎵 Nhạc nền <span id="vmV"></span></label><input type="range" id="volMusic" min="0" max="100" value="${Math.round(settings.music * 100)}">
    <label for="volSfx">🔔 Hiệu ứng âm thanh <span id="vsV"></span></label><input type="range" id="volSfx" min="0" max="100" value="${Math.round(settings.sfx * 100)}">
    <label for="camFollow">🎥 Góc nhìn</label><select id="camFollow">${[['off', 'Đứng yên, tự xoay'], ['soft', 'Theo nhẹ khi đi chéo'], ['lock', 'Luôn ở sau lưng']].map(([k, n]) => `<option value="${k}" ${k === (settings.follow === 'lock' ? 'lock' : settings.follow ? 'soft' : 'off') ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <label class="chk"><input type="checkbox" id="lowFx" ${settings.low ? 'checked' : ''}> 🐢 Chế độ máy yếu <small>(tắt bóng đổ, hoa rơi và đèn ban đêm cho mượt hơn)</small></label>
    <details class="pwbox"><summary>🔑 Đổi mật khẩu</summary><form id="pwForm"><input type="text" autocomplete="username" value="${esc(user ? user.username : '')}" hidden>
      <label for="pwOld">Mật khẩu hiện tại</label><input id="pwOld" type="password" maxlength="100" autocomplete="current-password">
      <label for="pwNew">Mật khẩu mới</label><input id="pwNew" type="password" maxlength="100" autocomplete="new-password" placeholder="Tối thiểu 6 ký tự">
      <label for="pwNew2">Nhập lại mật khẩu mới</label><input id="pwNew2" type="password" maxlength="100" autocomplete="new-password">
      <p id="pwMsg" class="err" role="alert"></p><button class="btn" type="submit">Đổi mật khẩu</button></form></details>
    <button class="btn big" data-act="mclose">XONG</button>`;
  $('#pwForm').addEventListener('submit', async (e) => {
    e.preventDefault(); const msg = $('#pwMsg'), say = (t, ok) => { msg.textContent = t; msg.classList.toggle('okmsg', !!ok); }, nw = $('#pwNew').value;
    if (nw.length < 6) return say('Mật khẩu mới tối thiểu 6 ký tự'); if (nw !== $('#pwNew2').value) return say('Hai lần nhập mật khẩu mới không khớp');
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      const d = await (await fetch('/api/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session, old: $('#pwOld').value, new: nw }) })).json();
      say(d.ok ? 'Đã đổi mật khẩu. Các máy khác phải đăng nhập lại.' : d.error || 'Có lỗi, thử lại', d.ok); if (d.ok) e.target.reset();
    } catch { say('Không kết nối được máy chủ'); } finally { btn.disabled = false; }
  });
  const upd = () => { $('#vmV').textContent = Math.round(settings.music * 100) + '%'; $('#vsV').textContent = Math.round(settings.sfx * 100) + '%'; };
  upd();
  $('#volMusic').addEventListener('input', (e) => { settings.music = e.target.value / 100; Sound.setVolume('music', settings.music); saveSettings(); upd(); });
  $('#volSfx').addEventListener('input', (e) => { settings.sfx = e.target.value / 100; Sound.setVolume('sfx', settings.sfx); saveSettings(); upd(); });
  $('#volSfx').addEventListener('change', () => Sound.play('coin'));
  $('#camFollow').addEventListener('change', (e) => { settings.follow = { off: false, soft: true, lock: 'lock' }[e.target.value]; saveSettings(); if (W3) W3.setFollow(settings.follow); });
  $('#lowFx').addEventListener('change', (e) => { settings.low = e.target.checked; settings.autoDone = settings.tay = true; saveSettings(); if (W3) W3.setLow(settings.low); });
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
  TienLen.sound();
  for (const k of ['xidach', 'cao']) { const tb = st.cards[k]; if (tb && ph(k, tb.phase) && tb.phase === 'play' && ME.cards[k] && ME.cards[k].hand) Sound.play('deal'); }
  const lo = st.loto;
  if (lo && near('loto')) { if (ph('ltn', lo.called.length) && lo.phase === 'call') Sound.play('notify'); if (ph('lt', lo.phase) && lo.phase === 'result') Sound.play((ME.loto || []).length && lo.winners.includes(myName) ? 'win' : 'ach'); }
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
const clockNow = () => new Date(Date.now() + CLOCK_OFFSET + (window.gioLech || 0));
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
function noelLine() { // giờ hẹn tối 24, tính theo đồng hồ server
  const n = st && st.noel; if (!n) return '';
  if (n.party) return '🎄 ĐẠI HỘI NOEL đang diễn ra!';
  if (n.left <= 0) return '🎄 Giáng sinh an lành';
  const s = Math.floor(n.left / 1000), p = (v) => String(v).padStart(2, '0');
  return `🎄 Đại hội Noel 20:30 tối 24 · còn ${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}
function renderNoel() {
  const l = noelLine(), el = $('#noelCd'); if (el.textContent !== l) el.textContent = l; el.classList.toggle('hidden', !l);
  const d = Math.hypot(me.x - S.NOEL.tree.x, me.y - S.NOEL.tree.y);
  $('#noelBtn').classList.toggle('hidden', !(st.noel && ME.noelGift && d <= S.NOEL.range && !(IS_MOBILE && mobOpen)));
}
let topMinute = '';
function renderTopbar() {
  const d = clockNow(), hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (hm === topMinute) return; topMinute = hm;
  $('#topbar').innerHTML = `<div class="timer">${hm}</div><div style="font-size:12px">${dayName(d)}</div>`;
}
setInterval(() => { if (joined) renderTopbar(); }, 1000);


/* ---- giao thừa: đếm ngược 60 giây cuối, sau đó pháo hoa 1 giờ (pháo hoa vẽ trong world3d.js) ---- */
function drawCelebration(time) {
  const diff = TET - clockNow(); ctx.textBaseline = 'middle';
  if (diff > 0 && diff <= 60000) {
    const n = Math.ceil(diff / 1000), big = n <= 10;
    text(big ? n : `Giao thừa sau ${n}s`, VW / 2, VH * (big ? 0.42 : 0.25), Math.min(VW, VH) * (big ? 0.3 : 0.09), '#ffd23f', '#3a0508', 900, 10);
  } else if (diff <= 0 && diff > -3600000) {
    const fs = Math.max(18, Math.min(VW / 22, 44)), pulse = 1 + Math.sin(time * 4) * 0.04;
    ctx.save(); ctx.translate(VW / 2, VH * 0.24); ctx.scale(pulse, pulse);
    text('🎆 CHÚC MỪNG NĂM MỚI 🎆', 0, 0, fs, '#ffd23f', '#3a0508', 900, 7); text('Xuân Đinh Mùi 2027 · An khang thịnh vượng', 0, fs * 0.95, fs * 0.55, '#fff3d6', '#3a0508', 800, 5);
    ctx.restore();
  }
  if (splash) { // tên sự kiện hiện to giữa màn hình 2,6 giây
    const k = (performance.now() - splash.t) / 2600; if (k >= 1) splash = null;
    else { ctx.globalAlpha = Math.min(1, (1 - k) * 4); ctx.save(); ctx.translate(VW / 2, VH * .32); const z = 1 + Math.max(0, .15 - k) * 5; ctx.scale(z, z); text(splash.txt, 0, 0, Math.min(VW / 14, 56), '#ffd23f', '#5a080c', 900, 10); ctx.restore(); ctx.globalAlpha = 1; }
  }
  ctx.textBaseline = 'bottom';
}
