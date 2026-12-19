// Dữ liệu dùng chung cho server và client
(function (root) {
  const T = 16;
  const tz = (x, y, w, h, label) => ({ x: x * T, y: y * T, w: w * T, h: h * T, label });
  const K = 1000;
  const S = {
    TILE: T,
    MAP_W: 44,
    MAP_H: 40, // v4: thêm một dãy phía dưới (đá gà, thầy đồ, sân khấu giao thừa)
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
      daga: tz(3, 29, 12, 10, 'ĐÁ GÀ'),
      thaydo: tz(17, 29, 9, 10, 'THẦY ĐỒ'),
      countdown: tz(28, 29, 15, 10, 'SÂN KHẤU GIAO THỪA'),
    },
    DEALERS: { xidach: 'Chú Ba Sòng', cao: 'Cô Tư Cào' },
    PEEK_COST: 30000,
    CARD_MAX_BET: 2000000,
    TRACK: { x0: 23 * T, x1: 40 * T, y0: 4 * T },
    RING: { x: 9 * T, y: 34 * T }, // tâm sới gà
    TET_AT: '2027-02-06T00:00:00+07:00', // giao thừa Đinh Mùi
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
    // slot: hat / shirt / acc / chu (chữ thư pháp treo trên đầu)
    // rare: đồ hiếm bán theo đợt mỗi ngày · tet: chỉ bán dịp Tết · chu: mua ở Thầy đồ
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
      kinh_ram: { name: 'Kính râm soi bịp', slot: 'acc', price: 220000, perk: '70% đánh hơi được ván bầu cua / sòng bài / đá gà có bịp' },
      heo_dat: { name: 'Heo đất', slot: 'acc', price: 400000, perk: '+8k mỗi 10 giây' },
      // đồ hiếm
      non_quai_thao: { name: 'Nón quai thao', slot: 'hat', price: 8000 * K, perk: '', rare: true },
      vuong_mien: { name: 'Vương miện vàng', slot: 'hat', price: 30000 * K, perk: '', rare: true },
      ao_tu_than: { name: 'Áo tứ thân', slot: 'shirt', price: 12000 * K, perk: '', rare: true },
      ao_long_bao: { name: 'Áo long bào', slot: 'shirt', price: 50000 * K, perk: '', rare: true },
      den_long: { name: 'Đèn lồng kéo quân', slot: 'acc', price: 5000 * K, perk: 'Tự phát sáng ban đêm', rare: true },
      quat_long_cong: { name: 'Quạt lông công', slot: 'acc', price: 6000 * K, perk: '', rare: true },
      thoi_vang: { name: 'Thỏi vàng Thần Tài', slot: 'acc', price: 20000 * K, perk: '', rare: true },
      // đồ giới hạn Tết
      mao_ngoc_hoang: { name: 'Mão Ngọc Hoàng', slot: 'hat', price: 5000 * K, perk: '', tet: true },
      ao_dai_rong: { name: 'Áo dài rồng vàng', slot: 'shirt', price: 8000 * K, perk: '', tet: true },
      canh_dao: { name: 'Cành đào Tết', slot: 'acc', price: 2000 * K, perk: '', tet: true },
      day_phao: { name: 'Dây pháo đỏ', slot: 'acc', price: 3000 * K, perk: '', tet: true },
      // chữ thư pháp (Thầy đồ)
      chu_phuc: { name: 'Chữ Phúc', slot: 'chu', price: 88000, perk: '', glyph: 'Phúc' },
      chu_loc: { name: 'Chữ Lộc', slot: 'chu', price: 88000, perk: '', glyph: 'Lộc' },
      chu_tho: { name: 'Chữ Thọ', slot: 'chu', price: 88000, perk: '', glyph: 'Thọ' },
      chu_an: { name: 'Chữ An', slot: 'chu', price: 68000, perk: '', glyph: 'An' },
      chu_tai: { name: 'Chữ Tài', slot: 'chu', price: 168000, perk: '', glyph: 'Tài' },
      chu_phat: { name: 'Chữ Phát', slot: 'chu', price: 168000, perk: '', glyph: 'Phát' },
    },
    SLOTS: ['hat', 'shirt', 'acc', 'chu'],
    RARE_PER_DAY: 3, // số món hiếm bày bán mỗi ngày
    RARE_STOCK: 3, // mỗi món hiếm chỉ có 3 cái cho cả server mỗi đợt
    TET_SALE: { from: '2027-01-31', to: '2027-02-10' }, // 23 tháng Chạp → mùng 5 Tết (giờ VN)
    // ---- giữ chân ----
    STREAK: [100 * K, 150 * K, 200 * K, 250 * K, 300 * K, 400 * K, 500 * K], // lì xì điểm danh ngày 1 → 7
    QUESTS_PER_DAY: 3,
    QUESTS: {
      bc_play: { txt: 'Cược bầu cua {n} ván', goal: 5, reward: 50 * K },
      bc_win: { txt: 'Thắng {n} ván bầu cua', goal: 3, reward: 100 * K },
      race_win: { txt: 'Trúng {n} lượt đua con giáp', goal: 1, reward: 100 * K },
      race_item: { txt: 'Ném pháo hoặc lì xì ở trường đua {n} lần', goal: 3, reward: 50 * K },
      cd_play: { txt: 'Chơi {n} ván bài (xì dách / cào)', goal: 3, reward: 50 * K },
      cd_win: { txt: 'Thắng {n} ván bài', goal: 2, reward: 100 * K },
      daga_play: { txt: 'Cược {n} trận đá gà', goal: 3, reward: 50 * K },
      daga_win: { txt: 'Thắng {n} trận đá gà', goal: 2, reward: 100 * K },
      accuse_hit: { txt: 'Tố trúng {n} kẻ bịp', goal: 1, reward: 200 * K },
      cheat_ok: { txt: 'Bịp trót lọt {n} lần', goal: 1, reward: 150 * K },
      big_win: { txt: 'Ăn một ván lãi từ 300k', goal: 1, reward: 150 * K },
      que: { txt: 'Xin quẻ đầu năm ở Thầy đồ', goal: 1, reward: 50 * K },
      chat: { txt: 'Chúc Tết {n} câu trong chợ', goal: 3, reward: 50 * K },
    },
    // thành tựu: mở khoá thì được dùng tên làm danh hiệu
    ACHIEVEMENTS: {
      tan_binh: { name: 'Lính mới chợ Tết', desc: 'Chơi ván đầu tiên' },
      dai_gia: { name: 'Đại gia chợ Tết', desc: 'Tài sản từ 10 triệu' },
      ty_phu: { name: 'Tỷ phú phố chợ', desc: 'Tài sản từ 50 triệu' },
      an_dam: { name: 'Ăn đậm', desc: 'Một ván lãi từ 1 triệu' },
      chay_tui: { name: 'Cháy túi', desc: 'Tiền về 0đ' },
      con_no: { name: 'Con nợ Ông Địa', desc: 'Xin Ông Địa lì xì 10 lần' },
      thanh_bip: { name: 'Thánh bịp', desc: 'Bịp trót lọt 5 lần' },
      tay_mo: { name: 'Tay mơ bịp', desc: 'Bị bắt quả tang khi bịp' },
      than_to: { name: 'Thần tố', desc: 'Tố trúng 5 lần' },
      to_nham: { name: 'Tố nhầm chuyên nghiệp', desc: 'Tố nhầm 5 lần' },
      vua_bau_cua: { name: 'Vua bầu cua', desc: 'Thắng 30 ván bầu cua' },
      than_dua: { name: 'Thần đua', desc: 'Trúng 15 lượt đua' },
      than_bai: { name: 'Thần bài', desc: 'Thắng 20 ván bài' },
      chien_than_ga: { name: 'Chiến thần gà', desc: 'Thắng 15 trận đá gà' },
      chuyen_can: { name: 'Chuyên cần', desc: 'Điểm danh 7 ngày liền' },
      tin_que: { name: 'Tín đồ tâm linh', desc: 'Xin quẻ 7 lần' },
      so_huong: { name: 'Số hưởng', desc: 'Xin được quẻ Đại cát' },
      suu_tam: { name: 'Nhà sưu tầm', desc: 'Sở hữu một món đồ hiếm' },
      dan_choi_tet: { name: 'Dân chơi Tết', desc: 'Mua một món đồ giới hạn Tết' },
      cham_chi: { name: 'Chăm chỉ', desc: 'Hoàn thành 20 nhiệm vụ ngày' },
    },
    SEASON_REWARD: [3000 * K, 2000 * K, 1000 * K], // thưởng top 3 BXH tuần
    SEASON_TITLES: ['🥇 Vua chợ', '🥈 Á quân chợ', '🥉 Hạng ba chợ'],
    // ---- thầy đồ ----
    QUE_COST: 20000,
    QUE: {
      daicat: { name: 'Đại cát', effect: 'Hôm nay Ông Địa lì xì thêm 20%, nhìn trộm bài chỉ 20% bị bắt' },
      cat: { name: 'Cát', effect: 'Hôm nay Ông Địa lì xì thêm 10%' },
      binh: { name: 'Bình', effect: 'Không có gì đặc biệt' },
      hung: { name: 'Hung', effect: 'Hôm nay tố sai mất gấp đôi phí' },
    },
    // ---- đá gà ----
    DOPE_COST: 100000, // cho gà uống thuốc
    FEEDBACK_LIMIT: 5, // góp ý mỗi người mỗi ngày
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
  // Ngày / tuần theo giờ Việt Nam (UTC+7, không đổi giờ mùa hè)
  const VN = 7 * 3600e3;
  S.vnDay = (t) => new Date(t + VN).toISOString().slice(0, 10); // '2026-12-19'
  S.vnWeek = (t) => { // ngày thứ Hai của tuần (VN)
    const d = new Date(t + VN), dow = (d.getUTCDay() + 6) % 7;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow)).toISOString().slice(0, 10);
  };
  S.addDays = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  S.weekLabel = (wk) => { const [, m, d] = wk.split('-'); return `tuần ${+d}/${+m}`; };
  S.questText = (id) => { const q = S.QUESTS[id]; return q ? q.txt.replace('{n}', q.goal) : id; };
  S.tetSaleOpen = (t) => { const d = S.vnDay(t); return d >= S.TET_SALE.from && d <= S.TET_SALE.to; };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  else root.S = S;
})(this);
