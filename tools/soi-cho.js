'use strict';
// SOI CHỢ: báo cáo nhanh cho người quản lý, chạy ngay trên máy chủ. CHỈ ĐỌC, không sửa gì trong DB, không in mật khẩu hay phiên.
//   node tools/soi-cho.js            tổng quan
//   node tools/soi-cho.js gopy 10 0  10 góp ý mới nhất, bỏ qua 0 cái đầu
//   node tools/soi-cho.js chat 20    20 câu chat gần nhất
//   node tools/soi-cho.js nguoi hild  túi đồ, kho người làm, đất của một người (tra khi có người báo mất đồ)
//   node tools/soi-cho.js tien 15    15 khoản chuyển tiền gần nhất
const path = require('path');
try { process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch { }
const { MongoClient } = require('mongodb');
const short = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + ' tỉ' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'tr' : Math.round(n / 1e3) + 'k');
const when = (d) => new Date(d).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
const clean = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' '); // chữ người chơi gõ không được điều khiển cửa sổ lệnh

(async () => {
  const [cmd = 'tong', a, b] = process.argv.slice(2), n = Math.min(100, Math.max(1, parseInt(a, 10) || 10)), skip = Math.max(0, parseInt(b, 10) || 0);
  const cl = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  await cl.connect();
  const db = cl.db(process.env.MONGODB_DB || 'chotet');
  if (cmd === 'gopy') for (const f of await db.collection('feedback').find({}).sort({ at: -1 }).skip(skip).limit(n).toArray()) console.log(`[${when(f.at)}] ${f.kind} ${f.username}${f.zone ? ' @' + f.zone : ''}: ${clean(f.text)}`);
  else if (cmd === 'chat') { const d = await db.collection('meta').findOne({ _id: 'chat' }); for (const c of ((d && d.list) || []).slice(-n)) console.log(`[${when(c.at)}] ${clean(c.n)}: ${clean(c.s)}`); }
  else if (cmd === 'nguoi') {
    const p = await db.collection('players').findOne({ username: String(a || '').toLowerCase() }, { projection: { passHash: 0, salt: 0 } }); if (!p) console.log('Không có ai tên đó');
    else {
      const v = p.village || {}, ls = (o) => Object.entries(o || {}).map(([k, x]) => k + ':' + x).join(' ') || '-';
      console.log(`${p.username} · ${short(p.money || 0)} · có ${(p.owned || []).join(' ')}`); console.log('Túi: ' + ls(v.bag)); console.log('Người làm: ' + (v.tho ? `lô ${v.tho.lot} ${v.tho.c} · kho ${ls(v.tho.kho)}` : '-')); for (const x of (v.mail || []).slice(-6)) console.log('Thư: ' + clean(x));
      for (const l of await db.collection('meta').find({ _id: /^lot:/, $or: [{ owner: p._id }, { 'rent.tenant': p._id }] }).toArray()) console.log(`${l._id} cấp ${l.lv}${l.up ? ' lầu' : ''}${l.rent ? ' thuê tới ' + when(l.rent.until) : ''} cây: ${(l.plots || []).map((x) => (x ? x.c + (x.h ? '*' : '') + '@' + when(x.at) : '.')).join(' ')}`);
    }
  }
  else if (cmd === 'giai') { // bằng chứng giải Tết: in bản đã chốt và kiểm lại mã đối chiếu
    const d = await db.collection('meta').findOne({ _id: 'giai_tet_2027' });
    if (!d) console.log('Chưa chốt giải');
    else {
      const hash = require('crypto').createHash('sha256').update(JSON.stringify({ at: d.at, taken: d.taken, top: d.top.map(({ so, ...x }) => x) })).digest('hex');
      console.log(`Hạn ${d.at} · chốt lúc ${d.taken} · mã ${d.hash} · ${hash === d.hash ? 'KHỚP' : 'KHÔNG KHỚP'}`);
      for (const x of d.top) { console.log(`${x.rank}. ${x.name} (${x.username}) · tài sản ${x.nw} · tiền mặt ${x.money} · ${x.games} ván`); for (const l of x.so || []) console.log(`     [${when(l.at)}] ${l.from} > ${l.to}: ${short(l.amt)} ${l.kind || ''}`); }
    }
  }
  else if (cmd === 'tien') for (const x of await db.collection('logs').find({}).sort({ at: -1 }).limit(n).toArray()) console.log(`[${when(x.at)}] ${x.fromName} > ${x.toName}: ${short(x.amt)} (${clean(x.kind)})`);
  else {
    const now = Date.now(), ps = await db.collection('players').find({}, { projection: { username: 1, money: 1, lastSeen: 1, createdAt: 1, 'stats.games': 1 } }).toArray(), seen = (h) => ps.filter((p) => now - (p.lastSeen || 0) < h * 36e5).length;
    console.log(`Tài khoản ${ps.length} · vào 1 giờ qua ${seen(1)} · 24 giờ ${seen(24)} · 7 ngày ${seen(168)} · mới 24 giờ ${ps.filter((p) => now - +new Date(p.createdAt || 0) < 864e5).length}`);
    console.log(`Góp ý ${await db.collection('feedback').countDocuments()} · 24 giờ qua ${await db.collection('feedback').countDocuments({ at: { $gt: new Date(now - 864e5) } })}`);
    for (const p of ps.sort((x, y) => (y.lastSeen || 0) - (x.lastSeen || 0)).slice(0, 12)) console.log(`${p.username} · ${short(p.money || 0)} · ${(p.stats && p.stats.games) || 0} ván · ${p.lastSeen ? when(p.lastSeen) : '?'}`);
  }
  await cl.close();
})().catch((e) => { console.error('Lỗi:', String(e.message).replace(/\/\/[^@\s]*@/g, '//***@')); process.exit(1); });
