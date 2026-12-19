'use strict';
// THẦY ĐỒ: xin quẻ đầu năm (1 lần/ngày, có hiệu ứng nhẹ trong ngày) và xin chữ thư pháp (mua ở shop.buy, slot 'chu').
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, toast, toastAll, inZone, pay, fmt, playing } = core;

const ODDS = [['daicat', 0.15], ['cat', 0.35], ['binh', 0.35], ['hung', 0.15]];
const VERSES = {
  daicat: [
    'Xuân sang lộc tới đầy nhà, bạc vàng như nước chảy qua cửa mình.',
    'Rồng mây gặp hội, làm gì cũng thông, chơi gì cũng trúng.',
    'Thần Tài gõ cửa ba lần, hôm nay đừng ngại xuống tiền.',
  ],
  cat: [
    'Gió xuân thuận buồm, có lộc nhỏ chờ ở góc chợ.',
    'Ra đường gặp quý nhân, nhớ cười tươi để rước lộc.',
    'Cây mai đơm nụ, việc nhỏ thành, việc lớn còn chờ.',
  ],
  binh: [
    'Nước lặng sóng êm, không được thì cũng chẳng mất.',
    'Bình bình an an, ăn bánh chưng là chính.',
    'Trời chưa tỏ ý, cứ chơi vui là được.',
  ],
  hung: [
    'Mây đen che lối, hôm nay tố ai cũng nên nghĩ hai lần.',
    'Miệng hô có bịp, coi chừng mình mới là người mất.',
    'Ra chợ cẩn thận, đừng nghe ai rủ rê cược tất tay.',
  ],
};
function drawQue() {
  let r = Math.random();
  for (const [k, w] of ODDS) { if (r < w) return k; r -= w; }
  return 'binh';
}
function xinQue(p) {
  if (!playing() || !inZone(p, 'thaydo')) return toast(p, 'Tới chỗ Thầy đồ mới xin quẻ được!');
  const d = P.ensureDay(p);
  if (d.que) return toast(p, `📜 Hôm nay bạn xin quẻ rồi (${S.QUE[d.que.kind].name}). Mai quay lại nhé!`);
  if (!pay(p, S.QUE_COST)) return toast(p, `Không đủ ${fmt(S.QUE_COST)} để xin quẻ`);
  const kind = drawQue(), verse = core.pick(VERSES[kind]);
  d.que = { kind, verse };
  if (kind === 'daicat') { p.stats.daicat++; toastAll(`🧧 ${p.name} vừa xin được quẻ ĐẠI CÁT! Năm nay phát to rồi!`, 'big'); }
  toast(p, `📜 Quẻ ${S.QUE[kind].name}: "${verse}" · ${S.QUE[kind].effect}`, kind === 'hung' ? 'lose' : kind === 'binh' ? '' : 'win');
  P.track(p, 'que');
}

module.exports = {
  zone: 'thaydo',
  drawQue, xinQue, VERSES,
  open() { }, tick() { },
  handlers: { que: xinQue },
  pending() { return 0; },
  pub() { return null; },
  me() { return {}; },
};
