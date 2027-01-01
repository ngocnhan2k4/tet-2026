'use strict';
// Lõi dùng chung cho mọi khu: danh sách người chơi, tiện ích, gửi tin, giờ.
const S = require('../public/shared.js');

// Bảng tra theo mã do người chơi gửi lên: bỏ prototype để mã lạ như "constructor", "__proto__" không lọt qua thành món đồ không giá
for (const t of [S.ITEMS, S.ACHIEVEMENTS, S.QUESTS, S.QUE, S.WEEKLY]) Object.setPrototypeOf(t, null);

const core = {
  S,
  players: new Map(), // id -> player
  state: { phase: 'playing' }, // chợ mở liên tục
  clock: { now: () => Date.now() }, // test có thể đổi giờ
};
const now = () => Date.now(); // giờ thật cho vòng lặp ván chơi
const time = () => core.clock.now(); // giờ "lịch": ngày, tuần, đợt bán đồ
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isNum = (v) => typeof v === 'number' && isFinite(v);
const cleanText = (s, n = 60) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : '');
const fmt = S.fmt, short = S.short;

const online = () => [...core.players.values()].filter((p) => p.ws);
const JAM = 4 * 1024 * 1024; // máy khách không nhận kịp tới mức này thì coi như đã treo
function send(p, msg) { if (p && p.ws && p.ws.readyState === 1) if (p.ws.bufferedAmount > JAM) p.ws.terminate(); else p.ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); }
function toast(p, text, kind) { send(p, { t: 'toast', text, kind }); }
function toastAll(text, kind) { for (const p of online()) toast(p, text, kind); }
const zoneOf = (p) => Object.keys(S.ZONES).find((z) => inZone(p, z)) || '';
function toastZone(z, text, kind) { for (const p of online()) if (inZone(p, z)) toast(p, text, kind); } // chỉ người đang đứng ở khu đó
function inZone(p, z) { const r = S.ZONES[z]; return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h; }
function wearing(p, item) { const it = S.ITEMS[item]; return !!it && p.equip[it.slot] === item; }
// Gọi đúng lúc món đồ phát tác dụng: đã hưởng lợi thì không còn là "mua lầm", hết được trả nguyên giá
function perk(p, item) { if (!wearing(p, item)) return false; if (p.fresh) delete p.fresh[item]; return true; }
function netWorth(p) { return p.money + p.owned.reduce((s, id) => s + Math.floor((S.ITEMS[id] ? S.ITEMS[id].price : 0) / 2), 0) + (core.extraWorth ? core.extraWorth(p) : 0); }
function pay(p, amt) { if (!isNum(amt) || amt < 0 || !(p.money >= amt)) return false; // số lạ (NaN, âm) thì từ chối, không để tiền thành NaN
  p.money -= amt; return true; }
const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) <= d;
const playing = () => core.state.phase === 'playing';

// Seeded RNG (cho đồ hiếm theo ngày: mọi người thấy cùng 3 món)
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

Object.assign(core, {
  khoe() { }, // games/bangtin.js thay bằng hàm thật: báo một chuyện đáng khoe
  now, time, rnd, pick, clamp, isNum, cleanText, fmt, short,
  online, send, toast, toastAll, toastZone, zoneOf, inZone, wearing, perk, netWorth, pay, near, playing, seeded,
});
module.exports = core;
