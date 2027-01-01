'use strict';
// Đặt lại tiền mặt của một tài khoản, chỉ dùng khi chủ game dặn. TẮT GAME TRƯỚC (game giữ tiền trong bộ nhớ, đang chạy sẽ ghi đè):
//   sudo systemctl stop chotet; node --env-file=.env tools/chinh-tien.js <tên đăng nhập> <số xu>; sudo systemctl start chotet
const { MongoClient } = require('mongodb');
(async () => {
  const ten = process.argv[2], xu = Number(process.argv[3]);
  if (!/^[a-z0-9_ ]{2,30}$/i.test(ten || '') || !Number.isInteger(xu) || xu < 0 || xu > 1e9) throw new Error('Cách dùng: chinh-tien.js <tên đăng nhập> <số xu>');
  if (await fetch('http://127.0.0.1:' + (process.env.PORT || 3979) + '/healthz').then(() => true, () => false)) throw new Error('Game đang chạy, tắt trước đã');
  const c = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 }); await c.connect();
  try {
    const q = c.db(process.env.MONGODB_DB || 'chotet').collection('players'), ds = await q.find({ username: ten, money: { $type: 'number' } }, { projection: { money: 1 } }).toArray();
    if (ds.length !== 1) throw new Error(`Tìm thấy ${ds.length} tài khoản tên ${ten}, không sửa gì`);
    const r = await q.updateOne({ _id: ds[0]._id, money: ds[0].money }, { $set: { money: xu } });
    console.log(`${ten}: ${ds[0].money} -> ${xu} xu, da sua ${r.modifiedCount} tai khoan`);
  } finally { await c.close(); }
})().catch((e) => { console.error('LOI:', e.message); process.exit(1); });
