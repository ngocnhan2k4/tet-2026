'use strict';
// Lớp lưu trữ: MongoStore (chạy thật) và MemoryStore (cho test.js).
// Cả hai có cùng giao diện, server.js không cần biết bên dưới là gì.
//
// players:  { _id, username, passHash, salt, displayName, look, money, owned, equip, createdAt, lastSeen,
//             daily, stats, ach, title, wtitles, season }   ← v4: tiến độ ngày, thống kê, thành tựu, BXH tuần
// sessions: { _id: sha256(token), userId, expiresAt }   ← tự xoá khi hết hạn (TTL index)
// feedback: { userId, username, name, kind, text, zone, at }
// seasons:  { _id: 'YYYY-MM-DD' (thứ Hai), top: [{ rank, id, name, profit }], closedAt }
// logs:     { at, kind, from, fromName, to, toName, amt }   ← v6.9: tiền chuyển giữa người chơi, tự xoá sau 30 ngày
//           village: { bag, jobs, stall, mail, vday }   ← v6: túi đồ, mẻ đang làm, sạp, tin nhắn chờ
// bangtin:  { _id, u, n, l, s, kh, at, w, h, b, tim, bl }   ← v8.31: bài trên bảng tin, tự xoá sau 30 ngày; ảnh nằm ở thư mục anh-bang-tin
// meta:     { _id: 'market', day, sold }   ← số đồ hiếm đã bán trong đợt hôm nay
//           { _id: 'chat', list } { _id: 'board', since, g }   ← v6.4: lịch sử chat, bảng tỉ lệ
//           { _id: 'lot:0'…'lot:29', owner, lv, plots, decor… }   ← v6: từng lô đất trong làng

const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
const PLAYER_FIELDS = ['displayName', 'look', 'money', 'owned', 'equip', 'lastSeen', 'daily', 'stats', 'ach', 'title', 'wtitles', 'season', 'tutorial', 'village', 'mute', 'ban', 'moi', 'moiN', 'vso', 'net', 'bb', 'ochu', 'thiep', 'gc', 'hc', 'thu', 'cs', 'tt', 'duyet', 'dy', 'bt'];

class DuplicateUserError extends Error {
  constructor() { super('Tên đăng nhập đã có người dùng'); this.code = 'dup'; }
}

class MongoStore {
  constructor(uri, dbName) { this.uri = uri; this.dbName = dbName || 'chotet'; this.client = null; }
  async init() {
    const { MongoClient } = require('mongodb');
    this.client = new MongoClient(this.uri, { serverSelectionTimeoutMS: 10000, appName: 'cho-tet' });
    await this.client.connect();
    const db = this.client.db(this.dbName);
    this.players = db.collection('players');
    this.sessions = db.collection('sessions');
    this.feedback = db.collection('feedback');
    this.seasons = db.collection('seasons');
    this.meta = db.collection('meta');
    this.logs = db.collection('logs');
    this.bangtin = db.collection('bangtin');
    await this.bangtin.createIndex({ at: 1 }, { expireAfterSeconds: 31 * 86400 }); // máy chủ tự dọn cả ảnh lúc đủ 30 ngày, đây là lớp phòng hờ
    await this.logs.createIndex({ at: 1 }, { expireAfterSeconds: 30 * 86400 }); // sổ chuyển tiền giữ 30 ngày
    await this.players.createIndex({ username: 1 }, { unique: true });
    await this.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await this.sessions.createIndex({ userId: 1 });
    await this.feedback.createIndex({ at: -1 });
  }
  async loadPlayers() { return this.players.find({}, { projection: { passHash: 0, salt: 0 } }).toArray(); }
  async findUserByName(username) { return this.players.findOne({ username }); }
  async findUserById(id) { return this.players.findOne({ _id: id }); }
  async createUser(doc) {
    try { await this.players.insertOne(doc); } catch (e) { if (e && e.code === 11000) throw new DuplicateUserError(); throw e; }
  }
  async savePlayer(id, fields) {
    const set = {}; for (const k of PLAYER_FIELDS) if (k in fields) set[k] = fields[k];
    await this.players.updateOne({ _id: id }, { $set: set });
  }
  async createSession(s) { await this.sessions.insertOne({ _id: s.hash, userId: s.userId, expiresAt: s.expiresAt }); }
  async findSession(hash) {
    const s = await this.sessions.findOne({ _id: hash });
    return s && s.expiresAt > new Date() ? s : null; // TTL của Mongo xoá chậm tới ~60s, nên tự kiểm tra hạn
  }
  async deleteSession(hash) { await this.sessions.deleteOne({ _id: hash }); }
  async deleteOtherSessions(userId, keep) { await this.sessions.deleteMany({ userId, _id: { $ne: keep } }); }
  async setPassword(id, { salt, passHash }) { await this.players.updateOne({ _id: id }, { $set: { salt, passHash } }); }
  async addFeedback(doc) { await this.feedback.insertOne(doc); }
  async listFeedback(n, skip = 0) { return this.feedback.find({}).sort({ at: -1 }).skip(skip).limit(n).toArray(); }
  async addLog(doc) { await this.logs.insertOne(doc); }
  async listLogs(id, n) { return this.logs.find(id ? { $or: [{ from: id }, { to: id }] } : {}).sort({ at: -1 }).limit(n).toArray(); }
  async deleteSessions(userId) { await this.sessions.deleteMany({ userId }); }
  async deleteUser(id) { // xoá hẳn một người: tài khoản, phiên, góp ý; sổ chuyển tiền bỏ tên
    await this.players.deleteOne({ _id: id }); await this.sessions.deleteMany({ userId: id }); await this.feedback.deleteMany({ userId: id });
    await this.logs.updateMany({ from: id }, { $set: { fromName: 'đã xoá' } }); await this.logs.updateMany({ to: id }, { $set: { toName: 'đã xoá' } });
  }
  async saveSeason(doc) { await this.seasons.replaceOne({ _id: doc._id }, doc, { upsert: true }); }
  async seasonIds() { return (await this.seasons.find({}, { projection: { _id: 1 } }).toArray()).map((d) => d._id); }
  async lastSeason() { return this.seasons.find({}).sort({ _id: -1 }).limit(1).next(); }
  async getMeta(id) { return this.meta.findOne({ _id: id }); }
  async setMeta(id, doc) { await this.meta.replaceOne({ _id: id }, { _id: id, ...doc }, { upsert: true }); }
  async docBai() { return this.bangtin.find({}).toArray(); }
  async luuBai(d) { await this.bangtin.replaceOne({ _id: d._id }, { ...d, at: new Date(d.at) }, { upsert: true }); }
  async xoaBai(id) { await this.bangtin.deleteOne({ _id: id }); }
  async close() { if (this.client) await this.client.close(); }
}

class MemoryStore {
  constructor() { this.users = new Map(); this.sess = new Map(); this.fb = []; this.seasonDocs = new Map(); this.metaDocs = new Map(); this.writes = 0; this.delay = 0; this.failNext = 0; }
  async init() {}
  async loadPlayers() { return [...this.users.values()].map((u) => { const c = clone(u); delete c.passHash; delete c.salt; return c; }); }
  async findUserByName(username) { for (const u of this.users.values()) if (u.username === username) return clone(u); return null; }
  async findUserById(id) { return clone(this.users.get(id) || null); }
  async createUser(doc) {
    for (const u of this.users.values()) if (u.username === doc.username) throw new DuplicateUserError();
    this.users.set(doc._id, clone(doc));
  }
  async savePlayer(id, fields) {
    if (this.delay) await new Promise((r) => setTimeout(r, this.delay));
    if (this.failNext > 0) { this.failNext--; throw new Error('lỗi ghi giả lập'); }
    const u = this.users.get(id); if (!u) return;
    for (const k of PLAYER_FIELDS) if (k in fields) u[k] = clone(fields[k]);
    this.writes++;
  }
  async createSession(s) { this.sess.set(s.hash, { _id: s.hash, userId: s.userId, expiresAt: new Date(s.expiresAt) }); }
  async findSession(hash) { const s = this.sess.get(hash); return s && s.expiresAt > new Date() ? { ...s } : null; }
  async deleteSession(hash) { this.sess.delete(hash); }
  async deleteOtherSessions(userId, keep) { for (const [h, s] of this.sess) if (s.userId === userId && h !== keep) this.sess.delete(h); }
  async setPassword(id, { salt, passHash }) { Object.assign(this.users.get(id), { salt, passHash }); }
  async addFeedback(doc) { this.fb.push(clone(doc)); }
  async listFeedback(n, skip = 0) { return clone(this.fb.slice().reverse().slice(skip, skip + n)); }
  async addLog(doc) { (this.logDocs = this.logDocs || []).push(clone(doc)); }
  async listLogs(id, n) { return clone((this.logDocs || []).filter((x) => !id || x.from === id || x.to === id).reverse().slice(0, n)); }
  async deleteUser(id) { this.users.delete(id); await this.deleteSessions(id); this.fb = this.fb.filter((f) => f.userId !== id); for (const x of this.logDocs || []) { if (x.from === id) x.fromName = 'đã xoá'; if (x.to === id) x.toName = 'đã xoá'; } }
  async deleteSessions(userId) { for (const [h, s] of this.sess) if (s.userId === userId) this.sess.delete(h); }
  async saveSeason(doc) { this.seasonDocs.set(doc._id, clone(doc)); }
  async seasonIds() { return [...this.seasonDocs.keys()]; }
  async lastSeason() { const k = [...this.seasonDocs.keys()].sort().pop(); return k ? clone(this.seasonDocs.get(k)) : null; }
  async getMeta(id) { return clone(this.metaDocs.get(id) || null); }
  async setMeta(id, doc) { this.metaDocs.set(id, { _id: id, ...clone(doc) }); }
  async docBai() { return clone([...(this.baiDocs || new Map()).values()]); }
  async luuBai(d) { (this.baiDocs = this.baiDocs || new Map()).set(d._id, clone(d)); }
  async xoaBai(id) { if (this.baiDocs) this.baiDocs.delete(id); }
  async close() {}
}

module.exports = { MongoStore, MemoryStore, DuplicateUserError };
