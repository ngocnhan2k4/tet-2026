// Lỗi giao diện gửi về máy chủ để chủ chợ biết mà sửa: tối đa 3 lỗi khác nhau mỗi lần mở trang, bỏ lỗi của tiện ích trình duyệt
(() => {
  const seen = new Set();
  const report = (m, s) => {
    m = String(m || '').slice(0, 200); s = String(s || '').replace(location.origin, '').slice(0, 120);
    if (!m || m === 'Script error.' || /zaloJS/.test(m) || /* mã Zalo tự chèn khi mở link trong Zalo */ /extension:/.test(s) || seen.has(m) || seen.size >= 3) return;
    seen.add(m); fetch('/api/loi', { method: 'POST', body: JSON.stringify({ m, s, ua: navigator.userAgent.slice(0, 120) }) }).catch(() => { });
  };
  addEventListener('error', (e) => report(e.message, `${e.filename || ''}:${e.lineno || 0}`));
  addEventListener('unhandledrejection', (e) => report(e.reason && (e.reason.message || e.reason), String(e.reason && e.reason.stack || '').split('\n')[1]));
})();

'use strict';
/* Firebase Analytics (Google Analytics 4). Server gửi cấu hình qua /api/config; chưa điền FIREBASE_* thì tắt.
   Đo: lượt vào, đăng ký/đăng nhập, vào khu nào bao lâu, cược ở trò nào, mua đồ, góp ý.
   Thời gian chơi, thiết bị, trình duyệt, quốc gia… GA4 tự đo. Bị chặn quảng cáo thì im lặng bỏ qua. */
const Analytics = (() => {
  const V = '10.14.1';
  let fa = null, mod = null, uid = null;
  const queue = [];
  (async () => {
    try {
      const c = await (await fetch('/api/config')).json();
      if (!c.firebase) return;
      const app = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
      mod = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-analytics.js`);
      if (!(await mod.isSupported())) return;
      fa = mod.getAnalytics(app.initializeApp(c.firebase));
      mod.setUserProperties(fa, { device_kind: document.body.classList.contains('mobile') ? 'mobile' : 'desktop' });
      if (uid) mod.setUserId(fa, uid);
      for (const [n, p] of queue.splice(0)) log(n, p);
    } catch (e) { console.info('Analytics tắt:', e && e.message); }
  })();
  function log(name, params = {}) {
    if (!fa) { if (queue.length < 60) queue.push([name, params]); return; }
    try { mod.logEvent(fa, name, params); } catch { }
  }
  function setUser(id) { uid = id; if (fa) try { mod.setUserId(fa, id); } catch { } }
  // thời gian ở mỗi khu → biết khu nào đông
  let zone = null, since = 0;
  function zoneChange(z) {
    if (z === zone) return;
    if (zone) log('zone_leave', { zone, seconds: Math.round((Date.now() - since) / 1000) });
    zone = z; since = Date.now();
    if (z) log('zone_enter', { zone: z });
  }
  return { log, setUser, zoneChange };
})();
