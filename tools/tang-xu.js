'use strict';
// Tặng xu cho mọi tài khoản đang có. TẮT GAME TRƯỚC (game giữ tiền trong bộ nhớ, đang chạy sẽ ghi đè):
//   sudo systemctl stop chotet; node --env-file=.env tools/tang-xu.js 10000000 ten-dot; sudo systemctl start chotet
// Mỗi tên đợt chỉ tặng được một lần, lỡ chạy lại cũng không tặng trùng.
const { MongoClient } = require('mongodb');
const LOI = { 'nam-moi-2027': '🎆 Chúc mừng năm mới 2027! Ngọc Nhân tặng bạn 2.027.000 xu để chơi cho vui' }; // tên đợt → lời chúc, hiện lúc người chơi vào chợ
(async () => {
  const xu = Number(process.argv[2]), dot = process.argv[3];
  if (!Number.isInteger(xu) || xu <= 0 || xu > 1e8 || !/^[a-z0-9-]{4,40}$/.test(dot || '')) throw new Error('Cách dùng: tang-xu.js <số xu> <tên đợt>');
  if (await fetch('http://127.0.0.1:' + (process.env.PORT || 3979) + '/healthz').then(() => true, () => false)) throw new Error('Game đang chạy, tắt trước đã');
  const c = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 }); await c.connect();
  const db = c.db(process.env.MONGODB_DB || 'chotet');
  await db.collection('meta').insertOne({ _id: 'tang-' + dot, xu, at: new Date() }); // trùng tên đợt thì báo lỗi ở đây
  const r = await db.collection('players').updateMany({ username: { $type: 'string' }, money: { $type: 'number' } }, { $inc: { money: xu } });
  if (LOI[dot]) await db.collection('players').updateMany({ username: { $type: 'string' }, 'village.mail': { $type: 'array' } }, { $push: { 'village.mail': LOI[dot] } }).catch((e) => console.error('Xu đã tặng đủ, chỉ chưa gửi được lời chúc:', e.message));
  console.log(`Da tang ${xu} xu cho ${r.modifiedCount} nguoi`); await c.close();
})().catch((e) => { console.error('LOI:', e.code === 11000 ? 'đợt này tặng rồi' : e.message); process.exit(1); });
