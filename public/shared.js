// Dữ liệu dùng chung cho server và client
(function (root) {
  const T = 16;
  const tz = (x, y, w, h, label) => ({ x: x * T, y: y * T, w: w * T, h: h * T, label });
  const S = {
    TILE: T,
    MAP_W: 44,
    MAP_H: 28,
    SPAWN: { x: 22 * T, y: 16 * T + 8 },
    START_MONEY: 1000000, // tiền Việt: 1.000.000đ
    CHIPS: [10000, 50000, 100000, 500000],
    ITEM_COST: 40000, // pháo / lì xì trong đua
    BEG_AMOUNT: 150000,
    BEG_LIMIT: 200000,
    BEG_COOLDOWN: 60000,
    ACCUSE_COST: 50000,
    ACCUSE_REWARD: 300000,
    PIG_INCOME: 8000, // heo đất, mỗi 10 giây
    ZONES: {
      baucua: tz(5, 4, 11, 10, 'BẦU CUA BỊP'),
      race: tz(21, 2, 22, 13, 'TRƯỜNG ĐUA CON GIÁP'),
      shop: tz(3, 17, 12, 9, 'SHOP ĐỒ TẾT'),
      ongdia: tz(18, 17, 8, 7, 'ÔNG ĐỊA PHÁT LỘC'),
      xidach: tz(28, 18, 7, 9, 'XÌ DÁCH'),
      cao: tz(35, 18, 8, 9, 'CÀO 3 LÁ'),
    },
    DEALERS: { xidach: 'Chú Ba Sòng', cao: 'Cô Tư Cào' },
    PEEK_COST: 30000,
    CARD_MAX_BET: 2000000,
    TRACK: { x0: 23 * T, x1: 40 * T, y0: 4 * T },
    FACES: [
      { id: 'nai', name: 'Nai' },
      { id: 'bau', name: 'Bầu' },
      { id: 'ga', name: 'Gà' },
      { id: 'ca', name: 'Cá' },
      { id: 'cua', name: 'Cua' },
      { id: 'tom', name: 'Tôm' },
    ],
    RACERS: [
      { id: 'ty', name: 'Tý', c: '#9da0ad', d: '#5f6270' },
      { id: 'suu', name: 'Sửu', c: '#55525e', d: '#2c2a33' },
      { id: 'dan', name: 'Dần', c: '#ee8b22', d: '#1b1b1b' },
      { id: 'mao', name: 'Mão', c: '#f1d7a4', d: '#b88b4a' },
      { id: 'thin', name: 'Thìn', c: '#3fbf5f', d: '#e23b3b' },
      { id: 'mui', name: 'Mùi', c: '#f4f4f4', d: '#8a8a8a' },
    ],
    ITEMS: {
      non_la: { name: 'Nón lá', slot: 'hat', price: 60000, perk: '' },
      sung_de: { name: 'Sừng dê Đinh Mùi', slot: 'hat', price: 120000, perk: '' },
      khan_dong: { name: 'Khăn đóng', slot: 'hat', price: 250000, perk: 'Thắng đua +15%' },
      mu_than_tai: { name: 'Mũ Thần Tài', slot: 'hat', price: 500000, perk: 'Thắng bầu cua +15%' },
      ao_ba_ba: { name: 'Áo bà ba', slot: 'shirt', price: 60000, perk: '' },
      ao_dai_do: { name: 'Áo dài đỏ', slot: 'shirt', price: 200000, perk: 'Ông Địa lì xì x2' },
      ao_dai_vang: { name: 'Áo dài vàng', slot: 'shirt', price: 300000, perk: 'Thua bầu cua được hoàn 20%' },
      vest: { name: 'Vest kim tuyến', slot: 'shirt', price: 450000, perk: 'Pháo & lì xì ở trường đua giảm 50%' },
      quat: { name: 'Quạt giấy', slot: 'acc', price: 40000, perk: '' },
      canh_mai: { name: 'Cành mai', slot: 'acc', price: 100000, perk: '' },
      kinh_ram: { name: 'Kính râm soi bịp', slot: 'acc', price: 220000, perk: '70% đánh hơi được ván bầu cua / sòng bài có bịp' },
      heo_dat: { name: 'Heo đất', slot: 'acc', price: 400000, perk: '+8k mỗi 10 giây' },
    },
    LOOKS: {
      skin: ['#f6d2ab', '#e2ad7f', '#b97a4f'],
      hair: ['#1d1a1a', '#5a3a22', '#d0a23a', '#c9c9d1', '#b8323a'],
      shirt: ['#e63946', '#2a9d8f', '#457b9d', '#f4a261', '#8e44ad', '#2b2d42'],
      pants: ['#2b2d42', '#3d5a80', '#6b4f3a', '#111111'],
    },
  };
  S.fmt = (n) => Math.round(n).toLocaleString('vi-VN') + 'đ';
  S.short = (n) => {
    n = Math.round(n);
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + 'tr';
    if (Math.abs(n) >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'k';
    return n + 'đ';
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  else root.S = S;
})(this);
