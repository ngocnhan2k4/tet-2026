// Dữ liệu dùng chung cho server và client
(function (root) {
  const T = 16;
  const tz = (x, y, w, h, label) => ({ x: x * T, y: y * T, w: w * T, h: h * T, label });
  const K = 1000;
  const S = {
    TILE: T,
    MAP_W: 44,
    MAP_H: 53, // v5: thêm dãy cuối (lô tô, cây bốc lì xì, ao sen)
    SPAWN: { x: 16 * T, y: 22 * T }, // lối giữa Shop và Ông Địa: vào chợ là thấy cả hai
    START_MONEY: 1000000, // xu, không phải tiền Việt
    CHIPS: [10000, 50000, 100000, 500000],
    MAX_BET: 2000000, // trần cược mỗi ván, mọi khu như nhau
    BIG_WIN: 1000000, // lãi từ mức này thì cả chợ thấy
    PERK: 0.05, // tác dụng đồ mặc ở các khu cược: cộng 5%, không bao giờ biến ván cược thành có lời
    BEG_AMOUNT: 150000,
    BEG_LIMIT: 200000,
    BEG_COOLDOWN: 60000,
    PIG_INCOME: 3000, // heo đất, mỗi 10 giây
    BEG_MAX: 15, BEG_FULL: 5, BEG_LESS: 50000, BEG_LESS_CD: 3 * 60000, // mỗi ngày 5 lần đầu phát đủ, sau đó phát 50k mỗi 3 phút: vẫn cứu người cháy túi nhưng không thành nghề
    PIG_DAY: 1000000, // heo đất ra tối đa 1tr mỗi ngày
    PIG_IDLE: 5 * 60000, // đứng yên không làm gì quá 5 phút thì heo ngủ, không ra tiền
    ZONES: {
      baucua: tz(5, 4, 11, 10, 'BẦU CUA'),
      trontim: tz(21, 2, 7, 13, 'TRỐN TÌM'),
      vuot: tz(28, 2, 8, 13, 'VƯỢT CHƯỚNG NGẠI VẬT'),
      duaxe: tz(36, 2, 7, 13, 'ĐUA XE'),
      shop: tz(3, 17, 12, 9, 'SHOP ĐỒ TẾT'),
      ongdia: tz(18, 17, 8, 7, 'ÔNG ĐỊA PHÁT LỘC'),
      vehinh: tz(28, 18, 7, 9, 'VẼ HÌNH ĐOÁN CHỮ'),
      masoi: tz(35, 18, 8, 9, 'MA SÓI LÀNG TẾT'),
      daga: tz(3, 29, 12, 10, 'ĐÁ GÀ'),
      thaydo: tz(17, 29, 9, 10, 'THẦY ĐỒ'),
      beptet: tz(33, 34, 9, 5, 'BẾP TẾT'), // nằm trong khu sân khấu nên phải đứng trước countdown
      countdown: tz(28, 29, 15, 10, 'SÂN KHẤU GIAO THỪA'),
      loto: tz(3, 41, 14, 10, 'LÔ TÔ'),
      boc: tz(19, 41, 11, 10, 'CÂY LÌ XÌ'),
      banca: tz(38, 46, 4, 4, 'SẠP BẮN CÁ ÔNG CƯỜNG'),
    },
    RING: { x: 9 * T, y: 34 * T }, // tâm sới gà
    TET_AT: '2027-02-06T00:00:00+07:00', // giao thừa Đinh Mùi
    FACES: [
      { id: 'rong', name: 'Rồng' },
      { id: 'tau', name: 'Tàu thuỷ' },
      { id: 'tang', name: 'Xe tăng' },
      { id: 'ca', name: 'Cá' },
      { id: 'bau', name: 'Bầu' },
      { id: 'maybay', name: 'Máy bay' },
    ],
    // slot: hat / shirt / acc / chu (chữ thư pháp treo trên đầu)
    // rare: đồ hiếm bán theo đợt mỗi ngày · tet: chỉ bán dịp Tết · chu: mua ở Thầy đồ
    ITEMS: {
      non_la: { name: 'Nón lá', slot: 'hat', price: 60000, perk: '' },
      sung_de: { name: 'Sừng dê Đinh Mùi', slot: 'hat', price: 120000, perk: '' },
      khan_dong: { name: 'Khăn đóng', slot: 'hat', price: 250000, perk: 'Thưởng các trò ở quảng trường +5%' },
      mu_than_tai: { name: 'Mũ Thần Tài', slot: 'hat', price: 500000, perk: 'Lãi bầu cua +5%' },
      ao_ba_ba: { name: 'Áo bà ba', slot: 'shirt', price: 60000, perk: '' },
      ao_dai_do: { name: 'Áo dài đỏ', slot: 'shirt', price: 200000, perk: 'Ông Địa lì xì x2' },
      ao_dai_vang: { name: 'Áo dài vàng', slot: 'shirt', price: 300000, perk: 'Thua bầu cua được hoàn 5%' },
      vest: { name: 'Vest kim tuyến', slot: 'shirt', price: 450000, perk: 'Lãi đá gà +5%' },
      quat: { name: 'Quạt giấy', slot: 'acc', price: 40000, perk: '' },
      canh_mai: { name: 'Cành mai', slot: 'acc', price: 100000, perk: '' },
      kinh_ram: { name: 'Kính râm', slot: 'acc', price: 220000, perk: 'Nhặt lì xì rơi được thêm 20%' },
      heo_dat: { name: 'Heo đất', slot: 'acc', price: 400000, perk: '+3k mỗi 10 giây khi đang chơi (tối đa 1tr mỗi ngày, treo máy 5 phút là heo ngủ)' },
      // xe: chỉ để đi nhanh và chở bạn, không thêm tiền
      xe_dap: { name: 'Xe đạp', slot: 'xe', price: 1000 * K, perk: 'Đi nhanh hơn chút, chở thêm 1 người' },
      xe_may: { name: 'Xe máy', slot: 'xe', price: 5000 * K, perk: 'Đi nhanh hơn, chở thêm 1 người' },
      xe_hoi: { name: 'Xe hơi mui trần xanh rêu', slot: 'xe', price: 15000 * K, perk: 'Đi nhanh nhất, 4 chỗ ngồi' },
      // thú cưng: chạy theo chủ, chỉ để vui, không thêm tiền
      pet_ga: { name: 'Gà con', slot: 'pet', price: 500 * K, perk: '' },
      pet_meo: { name: 'Mèo mướp', slot: 'pet', price: 1000 * K, perk: '' },
      pet_cho: { name: 'Chó vàng', slot: 'pet', price: 1000 * K, perk: '' },
      pet_heo: { name: 'Heo mọi', slot: 'pet', price: 2000 * K, perk: '' },
      pet_trau: { name: 'Nghé con', slot: 'pet', price: 5000 * K, perk: '' },
      pet_lan: { name: 'Lân con', slot: 'pet', price: 20000 * K, perk: '' },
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
      // đồ Noel: chỉ bán trong dịp Noel, chỉ để khoe
      mu_2027: { name: 'Mũ tiệc 2027', slot: 'hat', price: 0, perk: '', qua: true },
      kinh_2027: { name: 'Kính năm mới', slot: 'acc', price: 0, perk: '', qua: true },
      mu_noel: { name: 'Mũ Noel', slot: 'hat', price: 200 * K, perk: '', noel: true },
      sung_tuan_loc: { name: 'Sừng tuần lộc', slot: 'hat', price: 300 * K, perk: '', noel: true },
      ao_len_do: { name: 'Áo len đỏ', slot: 'shirt', price: 500 * K, perk: '', noel: true },
      gay_keo: { name: 'Gậy kẹo', slot: 'acc', price: 150 * K, perk: '', noel: true },
      // quà đổi bằng phiếu ở sạp bắn cá, không bán bằng tiền
      gau_bong: { name: 'Gấu bông', slot: 'acc', price: 0, perk: '', qua: true },
      kinh_lan: { name: 'Kính lặn ống thở', slot: 'hat', price: 0, perk: '', qua: true },
      mu_map: { name: 'Mũ cá mập', slot: 'hat', price: 0, perk: '', qua: true },
      pet_vit: { name: 'Vịt vàng siêu thị', slot: 'pet', price: 0, perk: '', qua: true },
      // chữ thư pháp (Thầy đồ)
      chu_phuc: { name: 'Chữ Phúc', slot: 'chu', price: 88000, perk: '', glyph: 'Phúc' },
      chu_loc: { name: 'Chữ Lộc', slot: 'chu', price: 88000, perk: '', glyph: 'Lộc' },
      chu_tho: { name: 'Chữ Thọ', slot: 'chu', price: 88000, perk: '', glyph: 'Thọ' },
      chu_an: { name: 'Chữ An', slot: 'chu', price: 68000, perk: '', glyph: 'An' },
      chu_tai: { name: 'Chữ Tài', slot: 'chu', price: 168000, perk: '', glyph: 'Tài' },
      chu_phat: { name: 'Chữ Phát', slot: 'chu', price: 168000, perk: '', glyph: 'Phát' },
    },
    SLOTS: ['hat', 'shirt', 'acc', 'chu', 'xe', 'pet'],
    HOI: { DEN: 20 * K, DEN_CD: 12000, WISH: 40, PHAO: 50 * K, PHAO_CD: 15000 }, // đèn trời, pháo hoa
    NGUA: { reward: 50 * K, HORSES: 2, WAIT: 25, THINK: 14, BOTS: ['Bé Na', 'Bà Tám', 'Chú Bảy', 'Thằng Tí', 'Cô Ba', 'Ông Đồ'] }, // cờ cá ngựa: WAIT giây chờ đủ người, THINK giây nghĩ mỗi bước
    // gà chiến: giá gà con, lượt tập một ngày, chỉ số lúc đầu và cao nhất, trận một ngày, gặp lại một đối thủ mấy lần, số đòn tối đa, hệ số điểm, điểm bên thủ được mất
    GACHIEN: {
      MAU: ['Gà tía', 'Gà xanh', 'Gà ô', 'Gà xám', 'Gà nhạn', 'Gà ó'], TEN: 16, GIA: 300 * K, TAP: 6, TAP_GIA: 10 * K, TU: 10, MAX: 60, DAU: 8, GAP: 2, DON: 40, K: 32, THU: 4, THUONG: 30 * K,
      LANG: [['Cún Bông', 'bé Na', 880, 8, 4], ['Ri Vàng', 'chú Sáu', 960, 11, 5], ['Mía Đường', 'cô Ba', 1040, 14, 0], ['Xám Khói', 'bác Tư', 1120, 19, 3], ['Tía Sấm', 'ông Cường', 1210, 25, 0], ['Ô Kim', 'lão Nhạn', 1310, 33, 2], ['Thần Kê', 'Ông Địa', 1430, 43, 1]],
    },
    THIEP: { MAU: ['Hoa mai', 'Hoa đào', 'Bánh chưng', 'Múa lân', 'Pháo hoa', 'Câu đối'], LEN: 120, KEEP: 24, DAY: 8, LOI: ['Năm mới an khang thịnh vượng, vạn sự như ý!', 'Chúc bạn sức khoẻ dồi dào, tiền vô như nước, tiền ra nhỏ giọt.', 'Tết này vui hơn vì có bạn đi chợ cùng. Năm sau lại gặp nhé!', 'Hay ăn chóng lớn, học đâu nhớ đó, thi đâu đậu đó!'] },
    OCHU: { TRIES: 6, MAX: 9, PRIZE: [150 * K, 120 * K, 100 * K, 80 * K, 60 * K, 50 * K] },
    COT: { reward: 80 * K, TURN: 60000, WAIT: 180000, END: 60000, IM: 100, BOTS: [{ name: 'Cu Tèo' }, { name: 'Chú Ba Xe Ôm' }, { name: 'Cụ Kỳ Vương' }] }, // cờ tướng; IM: số nước liền không ăn quân nào thì hoà
    CARO: { reward: 50 * K, TURN: 40000, WAIT: 180000, END: 60000, BOTS: [{ name: 'Bé Na' }, { name: 'Cô Ba' }, { name: 'Ông Đồ' }] },
    OAQ: { reward: 50 * K, BOTS: [{ name: 'Bé Na', depth: 1 }, { name: 'Bà Tám', depth: 2 }, { name: 'Ông Đồ', depth: 4 }] },
    KEO: { LEN: 40000, NPC: 5, FORCE: 2.4, GAP: 105, MIN: 15, WIN: 100 * K, LOSE: 30 * K }, // kéo co: NPC là số nhịp mỗi giây của dân làng khi một bên không có ai
    DOVUI: { N: 3, ASK: 13000, SHOW: 4500, INTRO: 4000, WIN: 30 * K, FIRST: 20 * K },
    XE: { xe_dap: { v: 1.2, seats: 2 }, xe_may: { v: 1.4, seats: 2 }, xe_hoi: { v: 1.7, seats: 4 } }, XE_REACH: 60, // v: nhanh gấp mấy lần đi bộ
    REFUND: 3 * 60000, // mua lầm (đồ thường) trả lại trong 3 phút thì nhận đủ tiền
    RARE_PER_DAY: 3, // số món hiếm bày bán mỗi ngày
    RARE_STOCK: 3, // mỗi món hiếm chỉ có 3 cái cho cả server mỗi đợt
    TET_SALE: { from: '2027-01-31', to: '2027-02-10' }, // 23 tháng Chạp → mùng 5 Tết (giờ VN)
    // ---- Noel ghé chợ (giờ VN) ----
    NOEL: { from: '2026-12-23', to: '2026-12-25', tree: { x: 18.5 * T, y: 17.5 * T }, range: 56 },
    NOEL_PARTY: { from: Date.parse('2026-12-24T20:30:00+07:00'), to: Date.parse('2026-12-24T21:30:00+07:00') }, // giờ hẹn: sự kiện dồn dập
    NOEL_WAR: Date.parse('2026-12-24T21:00:00+07:00'), // đại chiến ném tuyết
    NOEL_KING: { reward: 1000 * K, title: '⛄ Vua ném tuyết 2026' },
    // ---- giữ chân ----
    STREAK: [100 * K, 150 * K, 200 * K, 250 * K, 300 * K, 400 * K, 500 * K], // lì xì điểm danh ngày 1 → 7
    // tin bản mới: mỗi người vào chợ thấy đúng một lần; đổi v khi có tin mới
    NEWS: { v: '8.37', list: ['🪙 Quầy ông Cường đổi giá: 1.000 xu chợ được 1 xu ông Cường, mỗi xu bắn 50 điểm, bắn xong đổi lại đúng giá', '🎯 43 mức đạn từ 1 tới 500 điểm. Giữ nút cộng trừ để chạy nhanh, hoặc chạm vào số để chọn thẳng', '🧵 Nhà có bảy bộ vải: sofa, thảm, chăn, rèm và đệm ghế đổi màu cùng nhau, xem thử miễn phí ở mục 🎨 Sửa phòng', '👑 Bắn cá có thêm 8 trùm mới, trùm giờ có thể kéo nhau ra cả nhóm', '🎨 Nhân vật dưới bể vẽ lại oai hơn, hệ số nhảy ngay trên súng của từng người'] },
    QUESTS_PER_DAY: 3,
    QUESTS: {
      bc_play: { txt: 'Cược bầu cua {n} ván', goal: 5, reward: 50 * K },
      bc_win: { txt: 'Thắng {n} ván bầu cua', goal: 3, reward: 100 * K },
      fish: { txt: 'Câu {n} con cá', goal: 5, reward: 70 * K },
      chop: { txt: 'Vào rừng kiếm củi {n} lần', goal: 4, reward: 70 * K },
      craft: { txt: 'Làm {n} món ở bếp hay xưởng', goal: 3, reward: 80 * K },
      nem_con: { txt: 'Ném {n} quả còn qua vòng ở bản nhà sàn', goal: 3, reward: 80 * K },
      ochu_win: { txt: 'Giải ô chữ Tết hôm nay', goal: 1, reward: 100 * K },
      loto_play: { txt: 'Chơi {n} ván lô tô', goal: 2, reward: 70 * K },
      ban_ca: { txt: 'Bắn hạ {n} con cá ở sạp ông Cường', goal: 10, reward: 70 * K },
      boc: { txt: 'Bốc {n} bao ở Cây lì xì', goal: 3, reward: 70 * K },
      pick: { txt: 'Nhặt {n} bao khi Ông Địa rải lộc', goal: 5, reward: 100 * K },
      big_win: { txt: 'Ăn một ván lãi từ 300k', goal: 1, reward: 150 * K },
      que: { txt: 'Xin quẻ đầu năm ở Thầy đồ', goal: 1, reward: 50 * K },
      chat: { txt: 'Chúc Tết {n} câu trong chợ', goal: 3, reward: 50 * K },
    },
    // nhiệm vụ tuần: cả chợ chung 3 việc, đổi vào 00:00 thứ Hai
    WEEKLY_N: 3,
    WEEKLY: {
      fish: { txt: 'Câu {n} con cá', goal: 40, reward: 300 * K },
      craft: { txt: 'Làm {n} món ở bếp hay xưởng', goal: 20, reward: 300 * K },
      chop: { txt: 'Vào rừng kiếm củi {n} lần', goal: 25, reward: 300 * K },
      pick: { txt: 'Nhặt {n} bao lì xì, hộp quà rơi', goal: 25, reward: 300 * K },
      nien: { txt: 'Góp sức đuổi Niên thú {n} lần', goal: 3, reward: 300 * K },
      den: { txt: 'Thả {n} chiếc đèn trời', goal: 5, reward: 200 * K },
      oaq_win: { txt: 'Thắng {n} ván ô ăn quan (máy mức vừa trở lên, hoặc đánh hết ván với bạn)', goal: 3, reward: 300 * K },
      quiz: { txt: 'Trả lời đúng {n} câu Đố vui Tết', goal: 8, reward: 300 * K },
      keo: { txt: 'Góp sức kéo co {n} trận', goal: 3, reward: 300 * K },
      ochu_win: { txt: 'Giải {n} ô chữ Tết', goal: 3, reward: 300 * K },
      gc_win: { txt: 'Gà chiến thắng {n} trận', goal: 15, reward: 300 * K },
    },
    // thành tựu: mở khoá thì được dùng tên làm danh hiệu
    ACHIEVEMENTS: {
      tan_binh: { name: 'Lính mới chợ Tết', desc: 'Chơi ván đầu tiên' },
      dai_gia: { name: 'Đại gia chợ Tết', desc: 'Tài sản từ 10 triệu' },
      ty_phu: { name: 'Tỷ phú phố chợ', desc: 'Tài sản từ 50 triệu' },
      dong_doi: { name: 'Đồng đội bể cá', desc: 'Góp sức xong 10 nhiệm vụ cả bể ở sạp bắn cá' },
      an_dam: { name: 'Ăn đậm', desc: 'Một ván lãi từ 1 triệu' },
      chay_tui: { name: 'Cháy túi', desc: 'Hết sạch xu' },
      con_no: { name: 'Con nợ Ông Địa', desc: 'Xin Ông Địa lì xì 10 lần' },
      ke_bua: { name: 'Vua kéo búa bao', desc: 'Kỷ niệm thời chợ còn oẳn tù tì', old: true },
      trum_loto: { name: 'Trùm lô tô', desc: 'Kinh lô tô 5 lần' },
      tay_nhanh: { name: 'Nhanh tay lẹ mắt', desc: 'Nhặt 50 bao lì xì rơi' },
      diet_nien: { name: 'Dũng sĩ đuổi Niên', desc: 'Góp sức đuổi Niên thú 5 lần' },
      trung_doc_dac: { name: 'Trúng độc đắc', desc: 'Bốc trúng bao 1 triệu' },
      du_bo_ca: { name: 'Vua Biển', desc: 'Bắn hạ đủ mọi loài trong sổ cá' },
      sat_ca: { name: 'Sát thủ ao làng', desc: 'Bắn hạ 200 con cá ở sạp ông Cường' },
      nghich_phao: { name: 'Trùm nghịch pháo', desc: 'Ném pháo trêu người khác 30 lần' },
      // thành tựu thời còn trò bịp (trước v5): không mở mới được, ai đã có thì giữ làm kỷ niệm
      thanh_bip: { name: 'Thánh bịp', desc: 'Kỷ niệm thời chợ còn bịp', old: true },
      tay_mo: { name: 'Tay mơ bịp', desc: 'Kỷ niệm thời chợ còn bịp', old: true },
      than_to: { name: 'Thần tố', desc: 'Kỷ niệm thời chợ còn bịp', old: true },
      to_nham: { name: 'Tố nhầm chuyên nghiệp', desc: 'Kỷ niệm thời chợ còn bịp', old: true },
      vua_bau_cua: { name: 'Vua bầu cua', desc: 'Thắng 30 ván bầu cua' },
      than_dua: { name: 'Thần đua', desc: 'Kỷ niệm thời chợ còn đua con giáp', old: true },
      than_bai: { name: 'Thần bài', desc: 'Kỷ niệm thời chợ còn sòng bài', old: true },
      chien_than_ga: { name: 'Chiến thần gà', desc: 'Thắng 15 trận đá gà' },
      chuyen_can: { name: 'Chuyên cần', desc: 'Điểm danh 7 ngày liền' },
      tin_que: { name: 'Tín đồ tâm linh', desc: 'Xin quẻ 7 lần' },
      so_huong: { name: 'Số hưởng', desc: 'Xin được quẻ Đại cát' },
      suu_tam: { name: 'Nhà sưu tầm', desc: 'Sở hữu một món đồ hiếm' },
      dan_choi_tet: { name: 'Dân chơi Tết', desc: 'Mua một món đồ giới hạn Tết' },
      ban_nho: { name: 'Có bạn đồng hành', desc: 'Nuôi một con thú cưng' },
      su_ngu: { name: 'Sành cá', desc: 'Câu đủ 5 loài ở bến sông' },
      dong_vui: { name: 'Đông vui', desc: 'Có 3 người bạn trong chợ' },
      su_ke: { name: 'Sư kê', desc: 'Gà chiến của bạn thắng 20 trận' },
      vo_dich_ca: { name: 'Vô địch bể cá', desc: 'Đứng đầu 3 hội thi bắn cá có từ hai người' },
      keo_khoe: { name: 'Lực điền bãi biển', desc: 'Thắng 10 trận kéo co' },
      tan_thu: { name: 'Dân chợ chính hiệu', desc: 'Làm xong mười việc trong Sổ tân thủ' },
      hai_trinh: { name: 'Thuyền trưởng biển Đông', desc: 'Đi hết 40 ải Hành trình biển Đông ở sạp bắn cá' },
      hoa_rong: { name: 'Cá chép hoá rồng', desc: 'Đưa Cá Chép Vượt Vũ Môn lên tới nấc rồng' },
      huy_ca: { name: 'Bảo tàng cá', desc: 'Đạt 30 huy chương loài ở sạp bắn cá' },
      linh_du: { name: 'Sáu linh vật', desc: 'Có đủ 6 linh vật ngồi cạnh súng ở sạp bắn cá' },
      dan_du: { name: 'Bộ sưu tập đạn', desc: 'Có đủ 8 kiểu đạn ở sạp bắn cá' },
      thu_bong: { name: 'Tay gắp thú', desc: 'Có 6 loại thú bông trên kệ' },
      thu_du: { name: 'Vua máy gắp', desc: 'Đủ bộ 18 loại thú bông' },
      ho_dep: { name: 'Hồ cá muôn màu', desc: 'Nuôi 8 loài khác nhau trong hồ cá cảnh cùng lúc' },
      ho_thuong: { name: 'Hồ cá được thương', desc: 'Hồ cá cảnh được 20 tim' },
      lai_do: { name: 'Người lái đò', desc: 'Chèo đò Tràng An được 95 điểm trở lên' },
      mua_sap: { name: 'Chân sáo nhảy sạp', desc: 'Nhảy sạp được 95 điểm trở lên' },
      tay_con: { name: 'Tay ném còn', desc: 'Ném 25 quả còn qua vòng' },
      nghe_cong: { name: 'Nghe nhân cồng', desc: 'Nhớ đúng 60 nhịp cồng của già làng' },
      do_doc: { name: 'Đô đốc biển Tết', desc: 'Lên cấp Đô đốc ở bắn cá' },
      rong_than: { name: 'Gọi Rồng Thần', desc: 'Gom đủ bảy viên ngọc ở bắn cá' },
      diet_luong: { name: 'Diệt Thuồng Luồng', desc: 'Góp sức hạ trùm chung ở sạp bắn cá 5 lần' },
      mat_than: { name: 'Bịt mắt vẫn trúng', desc: 'Đập trúng 20 cái niêu' },
      canh_noi: { name: 'Canh nồi giỏi', desc: 'Góp vào 10 nồi bánh chưng làng' },
      kheo_chuc: { name: 'Khéo chúc', desc: 'Gửi 10 tấm thiệp Tết' },
      hay_chu: { name: 'Hay chữ', desc: 'Giải được 7 ô chữ Tết' },
      ky_vuong: { name: 'Kỳ vương chợ Tết', desc: 'Thắng 5 ván cờ tướng (máy mức vừa trở lên hoặc bạn bè)' },
      cao_co: { name: 'Cao cờ', desc: 'Thắng 5 ván cờ caro (máy mức vừa trở lên hoặc bạn bè)' },
      ky_ma: { name: 'Mã đáo thành công', desc: 'Thắng 5 ván cờ cá ngựa' },
      ky_thu: { name: 'Kỳ thủ ô ăn quan', desc: 'Thắng 5 ván ô ăn quan (máy mức vừa trở lên hoặc người)' },
      keo_co: { name: 'Khoẻ như trâu', desc: 'Thắng 3 trận kéo co' },
      trang_nguyen: { name: 'Trạng nguyên chợ Tết', desc: 'Trả lời đúng 20 câu Đố vui Tết' },
      thap_den: { name: 'Người thắp ước mơ', desc: 'Thả 10 chiếc đèn trời' },
      cham_chi: { name: 'Chăm chỉ', desc: 'Hoàn thành 20 nhiệm vụ ngày' },
    },
    SEASON_REWARD: [3000 * K, 2000 * K, 1000 * K], // thưởng top 3 BXH tuần
    SEASON_TITLES: ['🥇 Vua chợ', '🥈 Á quân chợ', '🥉 Hạng ba chợ'],
    // ---- thầy đồ ----
    QUE_COST: 20000,
    QUE: {
      daicat: { name: 'Đại cát', effect: 'Hôm nay Ông Địa lì xì và lì xì rơi đều thêm 20%' },
      cat: { name: 'Cát', effect: 'Hôm nay Ông Địa lì xì thêm 10%' },
      binh: { name: 'Bình', effect: 'Không có gì đặc biệt' },
      hung: { name: 'Hung', effect: 'Hôm nay Ông Địa lì xì bớt 10%. Mai xin lại nhé!' },
    },
    // ---- v5: lô tô, bốc lì xì, oẳn tù tì, sự kiện chợ ----
    LOTO: { price: 50000, max: 3, balls: 45, rows: 3, cols: 5, minTickets: 8, back: 0.95 },
    // Trung bình trả lại bao nhiêu phần tiền cược (tính từ luật chơi hoặc mô phỏng), hiện ở bảng Tỉ lệ
    FAIR: { bc: ['Bầu cua', 0.92], daga: ['Đá gà', 0.93], loto: ['Lô tô', 0.95], boc: ['Cây lì xì', 0.925], banca: ['Bắn cá', 0.94] },
    BOC_COST: 50000,
    BOC: [[0, 0.367], [25 * K, 0.3], [50 * K, 0.17], [100 * K, 0.11], [250 * K, 0.045], [1000 * K, 0.008]], // [tiền trong bao, xác suất]
    // ---- sạp bắn cá ông Cường ---- x: hệ số ăn (xs: rút ngẫu nhiên, trung bình bằng x) · r: bán kính trúng · d: số giây bơi qua bể · w: độ hay gặp · y: tầng nước
    BANCA: {
      W: 960, H: 540, SEATS: 6, RTP: 0.94, SPEED: 820, XU: 1000, DIEM: 50, DV: 20, // 1.000 xu chợ đổi 1 xu ông Cường, 1 xu ông Cường bắn được 50 điểm, vậy 1 điểm là DV = 20 xu chợ. Máy chủ tính hết theo xu chợ, trong sạp mới hiện điểm
      BETS: [1, 2, 3, 5, 7, 10, 12, 15, ...Array.from({ length: 31 }, (_, i) => 20 + i), 100, 200, 300, 500].map((d) => d * 20), // mức đạn theo điểm, chủ game chọn
      // vũ khí đặc biệt (từ v8.35 người chơi chỉ còn Siêu Pháo; laser, bom, ngư lôi đã bỏ nút và máy chủ không nhận): giá = số lần tiền đạn đang chọn, chia đều cho mọi con trong tầm; bom nổ trong bán kính r, laser quét dọc nòng súng
      // SIEU (cạnh SKILLS): mỗi viên trúng cất 3% tiền đạn vào bình năng lượng của người bắn, đủ 10 viên thì được một phát Siêu Pháo miễn phí trị giá đúng số đã cất
      JACKPOT: 0.02, JP_SEED: 100 * K, // hũ Thần Tài: phần hoàn vốn dành cho hũ (nằm trong RTP), và tiền mồi mỗi lần hũ nổ
      // nhiệm vụ cả bể: loài cần hạ (số con khi một người, mỗi người thêm), thời gian, nghỉ giữa hai lần; rương [phiếu, xác suất]
      NV: { K: [[0, 10, 4], [10, 9, 4], [1, 9, 3], [11, 6, 2], [2, 6, 2], [12, 5, 2], [3, 5, 2]], MS: 60000, REST: [70000, 110000], PICK: 15000, CHEST: [[100, .5], [200, .3], [500, .15], [2000, .05]] },
      SKILLS: { laser: { cost: 10, n: 'Tia laser', wide: 14 }, bom: { cost: 20, n: 'Bom sấm', r: 150 }, nguloi: { cost: 15, n: 'Ngư lôi' }, sieu: { cost: 10, n: 'Siêu Pháo', wide: 52 } }, SIEU: 0.03, SKILL_CD: 4000, NUOT: 150, SKILL_MAX: 12, FREEZE: 6000, SCENES: 11, // số cảnh bể, mỗi đợt sóng đổi một cảnh
      FISH: [
        { id: 'long', name: 'Cá lòng tong', x: 2, r: 15, d: 13, w: 22, school: true },
        { id: 'ro', name: 'Cá rô đồng', x: 3, r: 20, d: 15, w: 16, school: true },
        { id: 'tom', name: 'Tôm càng xanh', x: 5, r: 23, d: 16, w: 13 },
        { id: 'chep', name: 'Cá chép đỏ', x: 8, r: 30, d: 17, w: 12 },
        { id: 'tre', name: 'Cá trê', x: 12, r: 32, d: 18, w: 9, y: [230, 400] },
        { id: 'cua', name: 'Cua đồng', x: 15, r: 28, d: 22, w: 7, y: [395, 420], wave: 8 },
        { id: 'lixi', name: 'Cá lì xì', x: 20, xs: [5, 10, 20, 45], r: 32, d: 16, w: 6 },
        { id: 'rua', name: 'Rùa vàng', x: 25, r: 40, d: 25, w: 5 },
        { id: 'sau', name: 'Cá sấu', x: 50, r: 58, d: 26, w: 2.2, y: [150, 380], wave: 12 },
        { id: 'rong', name: 'Cá chép hoá rồng', x: 100, r: 66, d: 30, w: 0, y: [120, 330], wave: 40, boss: 'Hạ được ăn gấp 100 lần tiền đạn' },
        { id: 'he', name: 'Cá hề', x: 2, r: 16, d: 14, w: 14, school: true },
        { id: 'ngua', name: 'Cá ngựa', x: 4, r: 20, d: 19, w: 9, wave: 34 },
        { id: 'buom', name: 'Cá bướm', x: 6, r: 22, d: 16, w: 9 },
        { id: 'kiem', name: 'Cá kiếm', x: 18, r: 40, d: 12, w: 4.5 },
        { id: 'duoi', name: 'Cá đuối', x: 22, r: 42, d: 22, w: 4, wave: 30 },
        { id: 'map', name: 'Cá mập', x: 40, r: 55, d: 22, w: 2.6, y: [130, 360] },
        { id: 'bachtuoc', name: 'Bạch tuộc khổng lồ', x: 60, r: 62, d: 28, w: 1.4, y: [160, 350] },
        { id: 'voi', name: 'Cá voi xanh', x: 80, r: 70, d: 34, w: 0.9, y: [150, 320], wave: 10 },
        { id: 'noc', name: 'Cá nóc bom', x: 10, r: 30, d: 19, w: 1.8, sp: 'no', tip: 'Nổ luôn cá xung quanh' },
        { id: 'sua', name: 'Sứa điện', x: 10, r: 30, d: 23, w: 1.8, wave: 40, sp: 'set', tip: 'Giật lan sang 6 con gần nhất' },
        { id: 'dongho', name: 'Rùa đồng hồ', x: 20, r: 38, d: 24, w: 1.4, sp: 'bang', tip: 'Đóng băng cả bể 6 giây' },
        { id: 'tienca', name: 'Nàng tiên cá', x: 90, xs: [40, 60, 90, 170], r: 62, d: 30, w: 0, y: [130, 320], wave: 46, boss: 'Nàng ban phước: ăn từ 40 tới 170 lần' },
        { id: 'thantai', name: 'Thần Tài lặn biển', x: 75, xs: [40, 60, 80, 120], r: 60, d: 28, w: 0, y: [150, 340], wave: 30, boss: 'Lộc tới! Ăn từ 40 tới 120 lần' },
        { id: 'longvuong', name: 'Long Vương', x: 150, r: 72, d: 34, w: 0, y: [130, 300], wave: 26, boss: 'Vua biển: ăn gấp 150 lần tiền đạn' },
        { id: 'cocvang', name: 'Cóc vàng ngậm tiền', x: 30, r: 36, d: 20, w: 2.4, y: [260, 390], wave: 30 },
        { id: 'tuongtom', name: 'Tướng tôm hùm', x: 45, r: 50, d: 24, w: 1.8, y: [150, 360] },
        { id: 'haitac', name: 'Hải tặc kho báu', x: 85, xs: [30, 60, 90, 160], r: 62, d: 30, w: 0, y: [140, 330], wave: 28, boss: 'Kho báu trôi tới: ăn từ 30 tới 160 lần' },
        { id: 'cuakhoan', name: 'Cua mũi khoan', x: 12, r: 30, d: 20, w: 1.5, sp: 'khoan', tip: 'Mũi khoan từ súng bạn xuyên qua bể' },
        { id: 'caheo', name: 'Cá heo', x: 28, r: 44, d: 14, w: 2.4, y: [130, 340], wave: 60 },
        { id: 'kimlong', name: 'Cá rồng kim long', x: 35, r: 46, d: 22, w: 2, y: [130, 380] },
        { id: 'denlong', name: 'Cá đèn lồng vực thẳm', x: 70, xs: [40, 60, 80, 100], r: 64, d: 30, w: 0, y: [180, 340], wave: 22, boss: 'Bể tối om, chỉ còn chiếc đèn: ăn từ 40 tới 100 lần' },
        { id: 'cuavua', name: 'Cua Hoàng Đế', x: 110, xs: [60, 90, 120, 170], r: 66, d: 32, w: 0, y: [250, 360], wave: 12, boss: 'Giương càng ra oai: ăn từ 60 tới 170 lần' },
        { id: 'kimquy', name: 'Thần Kim Quy', x: 120, r: 70, d: 34, w: 0, y: [160, 320], wave: 20, boss: 'Rùa thần ngậm gươm báu: ăn gấp 120 lần' },
        { id: 'congchua', name: 'Công chúa Thuỷ Cung', x: 100, xs: [50, 80, 100, 170], r: 68, d: 32, w: 0, y: [180, 320], wave: 26, boss: 'Nàng ngự vỏ trai ngọc: ăn từ 50 tới 170 lần' },
        { id: 'ocxoay', name: 'Ốc xoáy nước', x: 14, r: 34, d: 22, w: 1.7, y: [140, 380], sp: 'xoay', tip: 'Hút trọn đám cá nhỏ gần nó' },
        { id: 'ngokhong', name: 'Tề Thiên Đại Thánh', x: 125, xs: [36, 72, 108, 284], r: 68, d: 26, w: 0, y: [170, 310], wave: 44, boss: 'Bảy mươi hai phép: ăn từ 36 tới 284 lần' },
        { id: 'thuytinh', name: 'Thuỷ Tinh', x: 130, xs: [70, 100, 130, 220], r: 70, d: 34, w: 0, y: [170, 310], wave: 30, boss: 'Dâng nước đòi Mỵ Nương: ăn từ 70 tới 220 lần' },
        { id: 'chantinh', name: 'Chằn Tinh', x: 95, xs: [50, 70, 100, 160], r: 70, d: 32, w: 0, y: [180, 320], wave: 16, boss: 'Thạch Sanh đâu, mau tới! Ăn từ 50 tới 160 lần' },
        { id: 'kinhngu', name: 'Kình Ngư nhả ngọc', x: 140, r: 72, d: 34, w: 0, y: [170, 320], wave: 22, drip: [2, 0.15], boss: 'Trúng phát nào cũng có thể rơi ngọc ×2, hạ được ăn gấp 140 lần' },
        { id: 'tiepdan', name: 'Cá tiếp đạn', x: 30, r: 38, d: 21, w: 1.5, y: [130, 380], sp: 'dan', free: 20, tip: 'Ăn ×10 và 20 viên đạn miễn phí' },
        { id: 'mucong', name: 'Mực ống', x: 7, r: 26, d: 14, w: 8, wave: 30 },
        { id: 'mattrang', name: 'Cá mặt trăng', x: 16, r: 38, d: 27, w: 4, y: [140, 360] },
        { id: 'kylan', name: 'Hoả Kỳ Lân', x: 160, xs: [80, 120, 160, 280], r: 72, d: 32, w: 0, y: [180, 320], wave: 28, boss: 'Linh thú đạp lửa: ăn từ 80 tới 280 lần!' },
        { id: 'phuong', name: 'Phượng Hoàng lửa', x: 115, xs: [60, 90, 120, 190], r: 70, d: 28, w: 0, y: [190, 320], wave: 44, boss: 'Chim lửa bay qua thuỷ cung: ăn từ 60 tới 190 lần!' },
        { id: 'vongquay', name: 'Cá vòng quay', x: 40, xs: [10, 20, 30, 60, 80], r: 42, d: 23, w: 1.5, y: [150, 370], sp: 'quay', tip: 'Hạ được là hệ số nhảy trên súng: ×10, ×20, ×30, ×60 hay ×80' },
        { id: 'thuongluong', name: 'Thuồng Luồng ba đầu', x: 200, r: 122, d: 95, w: 0, sp: 'raid', moc: ['Một đầu đã gục!', 'Chỉ còn một đầu!'], bt: '🐉', nho: [[20, 0.011], [5, 0.06], [2, 0.185]], tip: 'Trùm chung cả bể: có thanh máu, trúng là có thể rơi ×2, ×5, ×20' },
        { id: 'ongtao', name: 'Ông Táo cưỡi cá chép', x: 105, xs: [60, 90, 110, 160], r: 72, d: 31, w: 0, y: [215, 320], wave: 20, boss: 'Về trời báo cáo: ăn từ 60 tới 160 lần!' },
        { id: 'natra', name: 'Na Tra', x: 135, xs: [70, 110, 140, 220], r: 68, d: 26, w: 0, y: [225, 320], wave: 32, boss: 'Đạp phong hoả luân: ăn từ 70 tới 220 lần!' },
        { id: 'trai', name: 'Trai ngậm ngọc', x: 18, r: 32, d: 27, w: 3.6, y: [340, 410], wave: 18 },
        { id: 'giong', name: 'Thánh Gióng', x: 145, xs: [80, 120, 150, 230], r: 74, d: 24, w: 0, y: [225, 330], wave: 22, boss: 'Ngựa sắt phun lửa: ăn từ 80 tới 230 lần!' },
        { id: 'changhang', name: 'Chị Hằng', x: 120, xs: [70, 100, 130, 180], r: 72, d: 30, w: 0, y: [215, 320], wave: 26, boss: 'Ngồi trăng ôm thỏ ngọc: ăn từ 70 tới 180 lần!' },
        { id: 'cavang', name: 'Cá vàng ba đuôi', x: 9, r: 25, d: 22, w: 7, wave: 26 },
        { id: 'bua', name: 'Cá mập đầu búa', x: 38, r: 52, d: 19, w: 1.8, y: [130, 370], wave: 20 },
        { id: 'sathu', name: 'Cá voi sát thủ', x: 55, r: 62, d: 23, w: 1.4, y: [150, 340], wave: 34 },
        { id: 'haicau', name: 'Hải cẩu tung bóng', x: 24, r: 42, d: 21, w: 2.8, y: [190, 380], wave: 26 },
        { id: 'tauma', name: 'Tàu ma', x: 110, xs: [50, 90, 120, 180], r: 76, d: 36, w: 0, y: [225, 320], wave: 16, boss: 'Con tàu mất tích hiện về: ăn từ 50 tới 180 lần!' },
        { id: 'tam', name: 'Cô Tấm cưỡi cá bống', x: 100, xs: [60, 80, 110, 150], r: 70, d: 30, w: 0, y: [215, 320], wave: 28, boss: 'Ai nhặt được hài? Ăn từ 60 tới 150 lần!' },
        { id: 'saobien', name: 'Sao biển nhảy múa', x: 5, r: 24, d: 20, w: 9, y: [150, 420], wave: 24 },
        { id: 'thantien', name: 'Cá thần tiên', x: 7, r: 25, d: 17, w: 9, y: [120, 400], wave: 18 },
        { id: 'tomtit', name: 'Tôm tít võ sĩ', x: 13, r: 32, d: 17, w: 5, y: [160, 420], wave: 16 },
        { id: 'cutcanh', name: 'Chim cánh cụt đội nón', x: 26, r: 40, d: 20, w: 2.6, y: [180, 380], wave: 30 },
        { id: 'nhatang', name: 'Cá nhà táng', x: 65, r: 66, d: 27, w: 1.2, y: [170, 340], wave: 22 },
        { id: 'thachsanh', name: 'Thạch Sanh gảy đàn thần', x: 90, xs: [50, 70, 90, 150], r: 70, d: 31, w: 0, y: [220, 320], wave: 24, boss: 'Niêu cơm ăn hoài không hết: ăn từ 50 tới 150 lần!' },
        { id: 'thienloi', name: 'Thiên Lôi', x: 140, xs: [80, 110, 150, 220], r: 73, d: 32, w: 0, y: [220, 320], wave: 28, boss: 'Ông Sấm vung rìu: ăn từ 80 tới 220 lần!' },
        { id: 'cuabom', name: 'Cua bom liên hoàn', x: 16, r: 32, d: 21, w: 1.4, y: [150, 380], sp: 'lien3', tip: 'Chạy khắp bể nổ liền ba lần' },
        { id: 'cuaphao', name: 'Cua pháo laser', x: 20, r: 33, d: 21, w: 1.4, y: [150, 380], sp: 'nap', nap: 10, tip: 'Ăn ×10 và nạp đầy bình Siêu Pháo' },
        { id: 'capira', name: 'Cá răng đao', x: 8, r: 25, d: 14, w: 6, wave: 20 },
        { id: 'ocanhvu', name: 'Ốc anh vũ', x: 11, r: 30, d: 23, w: 5, y: [140, 400], wave: 26 },
        { id: 'luondien', name: 'Lươn điện', x: 19, r: 40, d: 17, w: 3.2, y: [140, 400], wave: 30 },
        { id: 'casutu', name: 'Cá sư tử', x: 21, r: 36, d: 22, w: 3, y: [140, 380], wave: 18 },
        { id: 'kraken', name: 'Bạch Tuộc Khổng Lồ', x: 150, xs: [90, 120, 150, 240], r: 72, d: 32, w: 0, y: [220, 310], wave: 26, boss: 'Vua biển sâu ôm rương vàng: ăn từ 90 tới 240 lần!' },
        { id: 'auco', name: 'Mẹ Âu Cơ', x: 95, xs: [60, 80, 100, 140], r: 72, d: 31, w: 0, y: [225, 315], wave: 24, boss: 'Bọc trăm trứng nở ra lộc: ăn từ 60 tới 140 lần!' },
        { id: 'ngutinh', name: 'Ngư Tinh', x: 200, r: 118, d: 95, w: 0, sp: 'raid', nho: [[50, 0.004], [10, 0.024], [3, 0.15]], moc: ['Vảy cứng đã nứt!', 'Ngư Tinh nổi giận!'], bt: '🐡', tip: 'Trùm chung trong truyện Lạc Long Quân: có thanh máu, trúng là có thể rơi ×3, ×10, ×50' },
        { id: 'vumon', name: 'Cá Chép Vượt Vũ Môn', x: 25, nac: [25, 50, 90, 180], r: 74, d: 40, w: 0, y: [240, 330], wave: 34, boss: 'Trúng một lần là hoá thêm một nấc: ×25, ×50, ×90 rồi hoá rồng ×180!', tip: 'Trúng thì ăn liền mà cá chưa chết: nó lên nấc và hệ số tăng theo' },
        { id: 'nochom', name: 'Cá nóc hòm', x: 6, r: 25, d: 20, w: 8, y: [120, 380] },
        { id: 'cachuon', name: 'Cá chuồn', x: 9, r: 30, d: 11, w: 6, y: [90, 260], wave: 34 },
        { id: 'ranbien', name: 'Rắn biển khoang', x: 14, r: 38, d: 19, w: 5, y: [150, 400], wave: 18 },
        { id: 'tomhum', name: 'Tôm hùm xanh', x: 17, r: 38, d: 22, w: 4, y: [330, 415], wave: 8 },
        { id: 'tiendan', name: 'Tiên cá gảy đàn', x: 105, xs: [60, 90, 110, 160], r: 72, d: 30, w: 0, y: [225, 315], wave: 28, boss: 'Tiếng đàn gọi lộc về: ăn từ 60 tới 160 lần!' },
        { id: 'laclongquan', name: 'Lạc Long Quân', x: 140, xs: [80, 120, 150, 210], r: 74, d: 31, w: 0, y: [235, 320], wave: 22, boss: 'Vua rồng biển Đông hiện thân: ăn từ 80 tới 210 lần!' },
        { id: 'haudoi', name: 'Cá mập háu đói', x: 30, den: 150, r: 58, d: 30, w: 1.5, y: [150, 350], wave: 16, sp: 'nuot', tip: 'Nuốt cá nhỏ gần miệng, nuốt con nào cộng hệ số con đó, no nhất tới ×150' },
        { id: 'kynhong', name: 'Kỳ nhông biển', x: 10, r: 34, d: 23, w: 5, y: [150, 390] }, { id: 'ocmuon', name: 'Ốc mượn hồn', x: 12, r: 34, d: 25, w: 4.6, y: [345, 415], wave: 6 },
        { id: 'cangu', name: 'Cá ngừ vây vàng', x: 16, r: 36, d: 13, w: 4.4, y: [100, 340] }, { id: 'thoivang', name: 'Cá thỏi vàng', x: 33, r: 42, d: 21, w: 2, y: [130, 370] },
        { id: 'teu', name: 'Chú Tễu múa rối nước', x: 95, xs: [50, 80, 100, 150], r: 72, d: 30, w: 0, y: [235, 315], wave: 24, boss: 'Trống hội vang mặt nước: ăn từ 50 tới 150 lần!' },
        { id: 'cuoi', name: 'Chú Cuội cưỡi cây đa', x: 130, xs: [80, 110, 130, 200], r: 74, d: 31, w: 0, y: [240, 320], wave: 26, boss: 'Cây đa bay về cung trăng: ăn từ 80 tới 200 lần!' },
        { id: 'bongme', name: 'Cá bống mẹ', x: 22, r: 42, d: 23, w: 1.8, y: [150, 360], sp: 'de', con: 9, tip: 'Hạ được là cả đàn cá bống con bung ra khắp bể' }, { id: 'bongcon', name: 'Cá bống con', x: 3, r: 22, d: 16, w: 4, school: 1 },
        { id: 'sam', name: 'Đôi sam', x: 14, den: 28, r: 36, d: 27, w: 2, y: [170, 390], sp: 'doi', tip: 'Lúc nào cũng đi có đôi. Hạ một con thì con còn lại thành ×28' },
        { id: 'hotinh', name: 'Hồ Tinh chín đuôi', x: 200, r: 118, d: 95, w: 0, sp: 'raid', nho: [[100, 0.0015], [9, 0.04], [2, 0.19]], moc: ['Ba đuôi đã cụp!', 'Hồ Tinh hiện nguyên hình!'], bt: '🦊', tip: 'Trùm chung trong truyện Lạc Long Quân: có thanh máu, trúng là có thể rơi ×2, ×9, ×100' },
        { id: 'antiem', name: 'Mai An Tiêm cưỡi dưa hấu', x: 110, xs: [60, 90, 110, 180], r: 72, d: 30, w: 0, y: [240, 320], wave: 24, boss: 'Dưa đỏ trôi về từ đảo hoang: ăn từ 60 tới 180 lần!' },
        { id: 'sontinh', name: 'Sơn Tinh dời núi', x: 125, xs: [70, 100, 130, 200], r: 74, d: 31, w: 0, y: [240, 320], wave: 22, boss: 'Nước dâng bao nhiêu núi cao bấy nhiêu: ăn từ 70 tới 200 lần!' },
        { id: 'tacke', name: 'Cá tắc kè đổi màu', x: 10, mau: [10, 24, 60, 24], r: 42, d: 27, w: 1, y: [150, 380], wave: 20, sp: 'mau', tip: 'Cứ 2,6 giây đổi màu một lần: xanh ×10, cam ×24, cầu vồng ×60. Canh đúng màu mà bắn' },
        { id: 'trongdong', name: 'Trống đồng Đông Sơn', x: 24, r: 44, d: 25, w: .8, y: [160, 380], wave: 16, sp: 'trong', tip: 'Hạ được thì trống vang: cả bể nhân đôi phiếu trong 15 giây' },
        { id: 'suanu', name: 'Sứa Nữ Hoàng', x: 115, xs: [60, 90, 120, 190], r: 70, d: 31, w: 0, y: [190, 310], wave: 26, boss: 'Tà váy phát sáng: ăn từ 60 tới 190 lần!' },
        { id: 'rongbang', name: 'Rồng Băng', x: 150, xs: [80, 120, 160, 240], r: 70, d: 31, w: 0, y: [150, 320], wave: 38, boss: 'Hơi thở đóng băng: ăn từ 80 tới 240 lần!' },
        { id: 'khunglong', name: 'Khủng Long Biển', x: 105, xs: [50, 80, 110, 180], r: 70, d: 32, w: 0, y: [200, 330], wave: 24, boss: 'Tỉnh giấc sau trăm triệu năm: ăn từ 50 tới 180 lần!' },
        { id: 'taungam', name: 'Tàu Ngầm Hải Tặc', x: 100, xs: [50, 80, 100, 170], r: 70, d: 33, w: 0, y: [190, 330], wave: 14, boss: 'Bật đèn pha đi cướp biển: ăn từ 50 tới 170 lần!' },
        { id: 'mapmay', name: 'Cá Mập Máy', x: 135, xs: [70, 110, 140, 220], r: 70, d: 27, w: 0, y: [150, 330], wave: 20, boss: 'Động cơ phản lực: ăn từ 70 tới 220 lần!' },
        { id: 'dedinhmui', name: 'Dê Vàng Đinh Mùi', x: 125, xs: [70, 100, 130, 200], r: 70, d: 31, w: 0, y: [200, 310], wave: 24, boss: 'Linh vật năm mới rải vàng: ăn từ 70 tới 200 lần!' },
        { id: 'quylua', name: 'Cá Quỷ Núi Lửa', x: 120, xs: [60, 100, 130, 190], r: 70, d: 30, w: 0, y: [190, 330], wave: 20, boss: 'Dung nham chảy trong vảy: ăn từ 60 tới 190 lần!' },
        { id: 'voiphao', name: 'Cá Voi Pháo Hoa', x: 145, xs: [80, 120, 150, 230], r: 72, d: 34, w: 0, y: [220, 330], wave: 18, boss: 'Phun pháo hoa mừng năm 2027: ăn từ 80 tới 230 lần!' },
        { id: 'voi9', name: 'Voi Chín Ngà', x: 120, xs: [70, 100, 120, 190], r: 74, d: 33, w: 0, y: [235, 320], wave: 16, boss: 'Sính lễ vua Hùng: ăn từ 70 tới 190 lần!' },
        { id: 'ga9', name: 'Gà Chín Cựa', x: 100, xs: [60, 80, 100, 160], r: 70, d: 30, w: 0, y: [230, 320], wave: 22, boss: 'Gáy một tiếng vang cả bể: ăn từ 60 tới 160 lần!' },
        { id: 'ngua9', name: 'Ngựa Chín Hồng Mao', x: 110, xs: [60, 90, 110, 180], r: 72, d: 28, w: 0, y: [230, 320], wave: 20, boss: 'Bờm đỏ như lửa: ăn từ 60 tới 180 lần!' },
        { id: 'ronglua', name: 'Rồng Lửa', x: 150, xs: [80, 120, 160, 240], r: 72, d: 31, w: 0, y: [170, 320], wave: 34, boss: 'Phun lửa sôi cả bể: ăn từ 80 tới 240 lần!' },
        { id: 'rongvang', name: 'Rồng Vàng Thăng Long', x: 170, xs: [90, 140, 170, 280], r: 76, d: 33, w: 0, y: [180, 320], wave: 36, boss: 'Rồng vàng đuổi ngọc: ăn từ 90 tới 280 lần!' },
        { id: 'duoisao', name: 'Cá Đuối Tinh Vân', x: 130, xs: [70, 110, 130, 210], r: 74, d: 32, w: 0, y: [180, 320], wave: 30, boss: 'Chở cả bầu trời sao trên cánh: ăn từ 70 tới 210 lần!' },
        { id: 'cuangoc', name: 'Cua Ngọc Lưu Ly', x: 115, xs: [60, 90, 120, 190], r: 70, d: 32, w: 0, y: [230, 340], wave: 14, boss: 'Mai mọc đầy pha lê: ăn từ 60 tới 190 lần!' },
        { id: 'hoanghau', name: 'Hoàng Hậu Cá Vàng', x: 140, xs: [80, 120, 140, 220], r: 72, d: 32, w: 0, y: [190, 320], wave: 28, boss: 'Đuôi lụa bảy lớp: ăn từ 80 tới 220 lần!' },
      ],
      // TRÙM ĐI CHUNG: P lượt trùm là cả nhóm cùng ra, giữ nguyên hàng khi bơi; mỗi con vẫn tính riêng nên hoàn vốn không đổi
      NHOM: { P: .5, DS: [
        ['Sính lễ vua Hùng', ['voi9', 'ga9', 'ngua9']], ['Tứ linh hội tụ', ['rongvang', 'kylan', 'kimquy', 'phuong']], ['Song long băng hoả', ['rongbang', 'ronglua']],
        ['Con Rồng cháu Tiên', ['laclongquan', 'auco']], ['Cung trăng xuống biển', ['cuoi', 'changhang']], ['Thạch Sanh đuổi Chằn Tinh', ['chantinh', 'thachsanh']],
        ['Long cung vi hành', ['longvuong', 'congchua']], ['Đại náo thuỷ cung', ['ngokhong', 'natra']], ['Hạm đội cướp biển', ['haitac', 'tauma', 'taungam']],
        ['Song ca tiên cá', ['tienca', 'tiendan']], ['Đêm hội phát sáng', ['suanu', 'duoisao', 'denlong']], ['Kho báu long cung', ['hoanghau', 'cuangoc']],
        ['Táo quân gặp Thần Tài', ['ongtao', 'thantai']], ['Thuỷ quái trỗi dậy', ['kraken', 'khunglong', 'quylua']], ['Ngày hội làng', ['teu', 'tam', 'antiem']]] },
      // SĂN TRÙM CHUNG: Thuồng Luồng đứng giữa bể, mỗi viên trúng trừ 1 máu và quay `nho` [hệ số, xác suất] (tổng đúng bằng RTP trừ phần hũ). Hạ được trong MS thì chia phiếu theo công
      RAID: { MS: 90000, MAU: 280, THEM: 160, DAU: 240000, NGHI: [660000, 900000], VE: 200, CHIA: 500, AN_UI: 60 },
      // cấp tay súng theo tổng phiếu từng kiếm: [phiếu, tên, hình, phiếu thưởng khi lên cấp]
      CAP: [[0, 'Tập sự', '🔰', 0], [300, 'Dân chài', '🎣', 100], [1500, 'Thợ lặn', '🤿', 300], [5000, 'Thuyền viên', '⚓', 600], [15000, 'Thuyền trưởng', '🧭', 1200], [40000, 'Đô đốc', '🎖️', 2500], [100000, 'Huyền thoại biển cả', '🔱', 5000]],
      MAY: { TEN: ['Cu Tèo', 'Bé Na', 'Chú Tư', 'Cô Ba', 'Anh Hai'], SO: [0, 2, 1] }, // bạn máy ngồi bắn cho vui khi bể vắng: SO[số người thật] là số bạn máy
      // đơn hàng mỗi ngày của ông Cường: mỗi nhóm bốc một loài, đủ số thì có phiếu, xong cả ba thì thêm THEM phiếu
      // HÀNH TRÌNH BIỂN ĐÔNG: tám vùng biển, mỗi vùng năm ải. [loại, số cần, loài]: ca = hạ đúng loài, tong = con nào cũng tính, to = từ ×20, trum = trùm, sp = cá đặc biệt, lien = liên hoàn tới mấy, ve = kiếm phiếu từ cá
      AI: { VUNG: [
        ['🏝️', 'Bến Ông Cường', [['tong', 10], ['ca', 6, 'he'], ['ca', 6, 'ro'], ['lien', 5], ['ca', 3, 'cua']]],
        ['🪸', 'Rạn San Hô', [['ca', 5, 'ngua'], ['ca', 5, 'buom'], ['sp', 1], ['ca', 6, 'thantien'], ['ca', 3, 'haicau']]],
        ['🎐', 'Bãi Sứa Đêm', [['ca', 2, 'sua'], ['ca', 3, 'mattrang'], ['to', 3], ['ca', 2, 'luondien'], ['trum', 1]]],
        ['⚓', 'Xác Tàu Cổ', [['ca', 3, 'trai'], ['ca', 3, 'tomhum'], ['lien', 10], ['ca', 3, 'kiem'], ['ca', 2, 'cocvang']]],
        ['🐢', 'Vịnh Rùa', [['ca', 4, 'rua'], ['tong', 80], ['ca', 1, 'dongho'], ['ca', 2, 'kimlong'], ['trum', 2]]],
        ['🦈', 'Vực Cá Mập', [['ca', 1, 'bua'], ['to', 12], ['ca', 1, 'haudoi'], ['ca', 2, 'map'], ['ca', 2, 'sathu']]],
        ['🌀', 'Vùng Xoáy Nước', [['ca', 2, 'ocxoay'], ['sp', 8], ['ca', 1, 'vongquay'], ['lien', 20], ['trum', 3]]],
        ['🏯', 'Long Cung', [['ca', 2, 'bachtuoc'], ['ca', 2, 'nhatang'], ['to', 25], ['ca', 1, 'voi'], ['trum', 5]]]], VE: [50, 10], VUNGVE: 400 },
      LINH: [['rua', 'Rùa con', 1000], ['coc', 'Cóc tía ngậm tiền', 2500], ['ga', 'Gà trống gáy sớm', 5000], ['meo', 'Mèo thần tài', 10000], ['lan', 'Lân con', 20000], ['rong', 'Rồng con ôm mây', 45000]].map(([id, n, ve]) => ({ id, n, ve })), // linh vật ngồi cạnh súng, đổi bằng phiếu, chỉ để vui
      NGAY: [600, 400, 200], // bảng cú ăn to nhất trong ngày: phiếu thưởng ba người đầu, trao lúc nửa đêm
      TUAN: [5000, 3000, 2000], // đua phiếu tuần: phiếu thưởng ba tay súng kiếm nhiều phiếu nhất, trao lúc sang thứ Hai
      LIEN: { CACH: 3500, MOC: [[5, 2], [10, 5], [20, 12], [40, 30]] }, // liên hoàn: hạ con sau cách con trước dưới CACH ms; [số con, phiếu thưởng], tới mốc cuối thì đếm lại
      HU: [{ n: 'Đồng', bat: 50, tu: 100, den: 300, gop: .04 }, { n: 'Bạc', bat: 300, tu: 600, den: 1500, gop: .03 }, { n: 'Vàng', bat: 2000, tu: 4000, den: 10000, gop: .03 }], // ba hũ phiếu của cả bể: số phiếu lúc mới, nổ trong khoảng tu tới den, mỗi viên trúng góp bao nhiêu phiếu
      BOM3: { R: 125, NHIP: 480 }, // cua bom liên hoàn: bán kính mỗi lần nổ, cách nhau bao lâu
      BINGO: { HANG: 60, DU: 500, DE: ['ro', 'he', 'tom', 'buom', 'chep', 'mucong', 'ngua', 'cavang', 'long', 'tre', 'saobien', 'thantien', 'tomtit'], VUA: ['cutcanh', 'cua', 'lixi', 'rua', 'mattrang', 'duoi', 'kiem', 'trai', 'haicau', 'cocvang', 'caheo', 'kimlong'], LA: ['noc', 'sua', 'dongho', 'cuakhoan', 'ocxoay', 'tiepdan', 'vongquay'] }, // thẻ bingo mỗi ngày: phiếu một hàng, phiếu đủ thẻ, ba nhóm loài
      DON: { THEM: 200, NHOM: [{ K: ['ro', 'he', 'tom', 'buom', 'chep', 'mucong', 'ngua', 'cavang', 'saobien', 'thantien'], N: 12, VE: 50 }, { K: ['tre', 'cua', 'mattrang', 'kiem', 'trai', 'lixi', 'duoi', 'rua', 'haicau', 'tomtit', 'cutcanh'], N: 4, VE: 120 }, { K: ['cocvang', 'kimlong', 'map', 'tuongtom', 'sau', 'bachtuoc', 'bua', 'sathu', 'nhatang'], N: 1, VE: 250 }] },
      // mưa lì xì: N bao rơi trong bể, mỗi người lượm tối đa TRAN bao; GIA là [phiếu, xác suất]
      TRONG: { MS: 15000, X: 2 }, // trống đồng vang: cả bể nhân phiếu
      DAU: { P: .2, TOI: 8, VE: 60, MAY: 40 }, // Sơn Tinh đấu Thuỷ Tinh: P lượt trùm là một trận; trúng một bên đủ TOI phát mà bên đó thua thì được VE phiếu, người hạ thêm MAY
      MUA: { N: 30, MS: 10000, TRAN: 12, DAU: 150000, NGHI: [300000, 480000], GIA: [[5, 0.5], [10, 0.3], [20, 0.15], [50, 0.05]] },
      NGOC: { P: 0.0015, QUAY: [[500, 0.42], [1000, 0.35], [2000, 0.17], [5000, 0.05], [10000, 0.01]] }, // bảy viên ngọc: mỗi phiếu kiếm được có P cơ may kèm một viên còn thiếu; đủ bảy viên thì Rồng Thần quay [phiếu, xác suất]
      // PHIẾU QUÀ như máy ngoài siêu thị: hạ cá được phiếu = hệ số × hệ số mức đạn, đem đổi quà ở quầy. Phiếu không đổi ra tiền, quà chỉ để khoe.
      THI: { PHUT: 30, MS: 300000, TRAN: 120, MOC: [[200, 300], [600, 600], [1200, 1000]], HANG: [1000, 600, 300] }, /* hội thi: mỗi giờ lúc rưỡi, 5 phút; điểm là hệ số cá hạ được (một lần tối đa TRAN) nên đạn to nhỏ ngang nhau; MOC [điểm, phiếu], HANG cộng thêm cho ba người đầu khi có từ hai người */
      VANG: { H: [12, 20], X: 2 }, // Giờ vàng: trong các giờ này (giờ Việt Nam) hạ cá được gấp đôi phiếu
      DAN: [['mai', 'Hoa Mai', 800], ['lixi', 'Lì Xì', 1800], ['den', 'Đèn Lồng', 3000], ['sao', 'Sao Băng', 5000], ['xu', 'Tiền Vàng', 9000], ['sen', 'Hoa Sen', 15000], ['phao', 'Pháo Hoa', 28000], ['rong', 'Rồng Lửa', 60000]].map(([id, n, ve]) => ({ id, n, ve })), // kiểu đạn và lưới, đổi bằng phiếu, chỉ khác bề ngoài
      QUA: [
        { g: 'dao', n: 'Súng Hoa Đào', ve: 1500 }, { id: 'gau_bong', ve: 3000 }, { id: 'kinh_lan', ve: 4000 }, { g: 'map', n: 'Súng Cá Mập', ve: 6000 }, { id: 'mu_map', ve: 9000 },
        { g: 'lan', n: 'Súng Đầu Lân', ve: 14000 }, { g: 'phao', n: 'Súng Thần Công', ve: 22000 }, { id: 'pet_vit', ve: 30000 }, { g: 'rong', n: 'Súng Rồng Vàng', ve: 50000 },
        { g: 'trong', n: 'Súng Trống Đồng', ve: 80000 }, { g: 'phuong', n: 'Súng Phượng Hoàng', ve: 120000 }, { g: 'nguasat', n: 'Súng Ngựa Sắt', ve: 200000 },
      ],
    },
    RPS_RANGE: 72,
    PRANK_RANGE: 100, // ném pháo trêu người khác
    EMOTES: ['👋', '🙏', '💃', '😂', '😭', '❤️'],
    QUICK_CHAT: ['Chúc mừng năm mới!', 'Năm mới phát tài!', 'Lì xì đi nào 🧧', 'Vẽ hình không?', 'Tất tay luôn!', 'Hên quá trời ơi!', 'Xui dễ sợ 😭', 'Bao giờ cưới?'],
    SALE_OFF: 0.2,
    EVENT_NAMES: { lixi: '🧧 Ông Địa rải lộc', nien: '👹 Niên thú tới', congan: '👮 Công an kiểm tra', sale: '🏷️ Phiên chợ giảm giá', santa: '🎅 Ông già Noel rải quà', snow: '⛄ Đại chiến ném tuyết', keoco: '💪 Kéo co', dovui: '❓ Đố vui Tết', sao: '🌠 Mưa sao năm mới' },
    MOI: { days: 3, inviter: 300000, friend: 200000, max: 10 }, // rủ bạn: bạn mới điểm danh đủ số ngày này thì cả hai được quà; mỗi người nhận tối đa `max` lần
    NIEN_RANGE: 120,
    // chống gian (lib/guard.js): tài khoản dưới 1 ngày hoặc chơi chưa đủ 20 lượt thì chỉ chuyển cho người khác tối đa 200k mỗi ngày
    GUARD: { NEW_MS: 24 * 3600e3, NEW_ACT: 20, NEW_OUT: 200 * K, NEW_IN: 300 * K, LOG_MIN: 20 * K, CAP_IN: 500 * K, WORK: [60, 90], REACT_N: 12, REACT_SPREAD: 60, REST_MS: 10 * 60000 },
    CHAT_KEEP: 60, // số câu giữ lại trong khung chat chung
    FEEDBACK_LIMIT: 5, // góp ý mỗi người mỗi ngày
    LOOKS: {
      skin: ['#f6d2ab', '#e2ad7f', '#b97a4f'],
      hair: ['#1d1a1a', '#5a3a22', '#d0a23a', '#c9c9d1', '#b8323a'],
      shirt: ['#e63946', '#2a9d8f', '#457b9d', '#f4a261', '#8e44ad', '#2b2d42'],
      pants: ['#2b2d42', '#3d5a80', '#6b4f3a', '#111111'],
      style: ['Gọn', 'Dài', 'Búi', 'Đuôi ngựa'], // kiểu tóc; ba kiểu sau có hàng mi
    },
  };
  S.fmt = (n) => Math.round(n).toLocaleString('vi-VN') + '\u00a0xu'; // đơn vị là xu ảo, dấu cách không ngắt dòng
  // đạn to được nhiều phiếu hơn: 1 điểm ×0,5 · 50 điểm ×1 · 500 điểm ×2. bnBac: cỡ súng và màu đạn, 0 tới 5
  S.bnVe = (bet) => { const d = bet / S.BANCA.DV; return d <= 50 ? .5 + d / 100 : 1 + (d - 50) / 450; };
  S.bnBac = (i) => { const d = S.BANCA.BETS[i] / S.BANCA.DV; return d < 10 ? 0 : d < 20 ? 1 : d < 35 ? 2 : d <= 50 ? 3 : d < 300 ? 4 : 5; };
  S.short = (n) => {
    n = Math.round(n);
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + 'tr';
    if (Math.abs(n) >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'k';
    return n + '\u00a0xu';
  };
  // Ngày / tuần theo giờ Việt Nam (UTC+7, không đổi giờ mùa hè)
  const VN = 7 * 3600e3;
  S.vnDay = (t) => new Date(t + VN).toISOString().slice(0, 10); // '2026-12-19'
  // vé mua lúc t thuộc kỳ nào, kỳ mới nhất đã tới giờ xổ, và giờ xổ của một kỳ
  S.CON = { X: -80.5, Y: 48.6, R: 2.6, LUOT: 6, THUONG: 20 * K, THEM: 10 * K, PX: 98, PY: 262, LUC: 720, KEO: 5, GIO: 130, VONG: 27, XEM: 26 }; // ném còn ở bản nhà sàn: LUC lực mạnh nhất, GIO gió mạnh nhất, VONG bán kính vòng, XEM số bước được thấy trước
  // đường bay quả còn: 60 bước mỗi giây, gió đẩy ngang; trúng khi cắt qua mặt phẳng của vòng ở trong lòng vòng
  S.conBay = (vx, vy, o) => { let x = S.CON.PX, y = S.CON.PY, ok = false, tv = 0; const pts = [[x, y]]; for (let i = 0; i < 260; i++) { const px = x, py = y; vx += o.gio / 60; vy += 560 / 60; x += vx / 60; y += vy / 60; pts.push([x, y]); if (!ok && (px - o.x) * (x - o.x) <= 0 && px !== x) { const q = py + (y - py) * (o.x - px) / (x - px); if (Math.abs(q - o.y) < S.CON.VONG - 5) { ok = true; tv = (i + 1) / 60; } } if (y > 334 || x > 760 || x < -120) break; } return { pts, ok, tv }; };
  S.DAY = { X: 26.5, Y: 126.2, R: 3, LUOT: 4, THANG: 60 * K, THUA: 15 * K, CHO: 20000, DAU: 3500, NHIP: 800, DEP: 90, DUOC: 190, SO: 36, K: 0.36, DOI: 5, IT: 3, MAY: ['Cu Tèo', 'Bé Na', 'Chú Tư', 'Cô Ba', 'Anh Hai', 'Dì Út', 'Thằng Bờm', 'Cụ Kỳ', 'Chị Sen', 'Anh Ba Khía'] }; // kéo co: NHIP ms một nhịp, SO nhịp là hết giờ, K độ dời mỗi nhịp
  S.SAP = { X: -73.6, Y: 45.8, R: 2, LUOT: 3, THUONG: 60 * K, PHACH: 48, NUA: 270, DAU: 2600, DEP: 65, DUOC: 135 }; // nhảy sạp: PHACH số phách, NUA ms một nửa phách, DAU ms chờ đầu bài, DEP / DUOC ms lệch cho phép
  S.HOCA = { O: 4, MAX: 12, MO: [500, 1000, 2000, 3000, 5000, 8000, 12000, 16000], AN: 8, TIM: 10, CHO: 10, NHAN: 10 }; // hồ cá cảnh: số chỗ lúc đầu, tối đa, phiếu mở từng chỗ, phiếu mỗi con khi cho ăn, phiếu mỗi tim, một ngày thả được mấy hồ, nhận phiếu tối đa mấy tim
  // huy chương từng loài: hạ đủ số con thì được đồng, bạc, vàng. Con càng khó số càng ít
  S.HUY = { MOC: [[12, [30, 150, 600]], [50, [10, 50, 200]], [1e9, [3, 12, 40]]], VE: [40, 120, 400], TEN: ['Đồng', 'Bạc', 'Vàng'], BT: ['🥉', '🥈', '🥇'] };
  S.huyMoc = (k) => S.HUY.MOC.find(([x]) => S.BANCA.FISH[k].x <= x)[1];
  S.huyBac = (k, n) => S.huyMoc(k).filter((q) => n >= q).length; // 0 chưa có, 1 đồng, 2 bạc, 3 vàng
  S.bnMau = (f, t) => Math.floor(Math.max(0, t - (f.m0 || f.b)) / 2600) % 4; // tắc kè đang ở màu thứ mấy
  S.bnHe = (f, t) => { const F = S.BANCA.FISH[f.k]; return F.mau ? F.mau[S.bnMau(f, t)] : F.nac ? F.nac[f.n || 0] : F.den ? Math.min(F.den, F.x + (f.an || 0)) : F.x; }; // hệ số lúc này của một con đang bơi
  // Sổ tân thủ: mười việc làm quen chợ, làm lúc nào cũng được, xong việc nào nhận quà việc đó. [sự kiện, số lần, lời, tiền, phiếu, chỗ đi]
  S.TANTHU = { QUA: 300000, VIEC: [
    ['chat', 1, 'Chào cả chợ một câu trong khung chat', 30000, 0, ''], ['que', 1, 'Xin quẻ đầu năm ở Thầy đồ', 30000, 0, 'g:cho'], ['ban_ca', 3, 'Hạ 3 con cá ở sạp bắn cá', 0, 200, 'g:banca'], ['gap', 1, 'Gắp thú bông một lượt, ngày nào cũng có một lượt miễn phí', 0, 100, 'm:gapthu'], ['cho_ca', 1, 'Rước một con cá về hồ của bạn rồi cho ăn', 60000, 0, 'm:hoca'],
    ['fish', 1, 'Câu con cá đầu tiên ở bến sông', 50000, 0, 'g:ben'], ['chop', 1, 'Kiếm củi trong rừng tre', 50000, 0, 'g:rung'], ['craft', 1, 'Làm một món ở xưởng nghề', 80000, 0, 'g:xuong'], ['tour', 1, 'Đóng dấu một danh thắng', 50000, 0, 'g:danhlam'], ['bc_play', 1, 'Chơi thử một ván bầu cua', 30000, 0, 'g:cho']] };
  S.hcGia = (k) => S.BANCA.FISH[k].x * 10; // phiếu rước một con về hồ
  S.GAP = { // máy gắp thú bông: phiếu mỗi lượt, lượt miễn phí một ngày, số con trong thùng (còn ít hơn IT thì xếp thùng mới), chỗ xếp, bán kính kẹp dính, độ chắc theo cỡ, phiếu đổi lại con trùng
    X: 42.5, Y: 45.6, GIA: 60, FREE: 1, N: 9, IT: 5, X0: .235, X1: .95, R: .045, NGHI: 2500, CHAC: [.6, .4, .22], BAN: [15, 30, 80],
    THU: [['he', 'Cá hề', 0], ['buom', 'Cá bướm', 0], ['tom', 'Tôm', 0], ['cua', 'Cua đồng', 0], ['saobien', 'Sao biển', 0], ['capira', 'Cá răng đao', 0], ['ngua', 'Cá ngựa', 0],
      ['rua', 'Rùa biển', 1], ['cutcanh', 'Chim cánh cụt', 1], ['bachtuoc', 'Bạch tuộc', 1], ['mattrang', 'Cá mặt trăng', 1], ['haicau', 'Hải cẩu', 1], ['caheo', 'Cá heo', 1],
      ['tienca', 'Nàng tiên cá', 2], ['ngokhong', 'Tôn Ngộ Không', 2], ['natra', 'Na Tra', 2], ['kraken', 'Bạch Tuộc Khổng Lồ', 2], ['auco', 'Mẹ Âu Cơ', 2]].map(([id, n, c]) => ({ id, n, c })),
  };
  S.DOTA = { X: -76, Y: 99, R: 2, LUOT: 3, THUONG: 70 * K, COT: 64, LUONG: 5, NHIP: 480, DAU: 2600, TRU: 7 }; // chèo đò Tràng An: COT hàng ngang, NHIP ms mỗi hàng, TRU điểm mất mỗi lần va đá
  S.CONG = { X: -112, Y: 47, R: 3.4, NGHE: 20, LUOT: 3, DAU: 3, TOP: 8, THUONG: 10 * K, NHANH: 90, CHO: 60000 }; // cồng chiêng ở sân nhà rông: R tầm đánh, NGHE tầm nghe (ô), DAU số tiếng của nhịp đầu, TOP số nhịp một bài
  S.NIEU = { W: 620, H: 400, X0: 310, Y0: 360, SO: 5, DI: 62, R: 30, NHIN: 3500, GIAY: 16, LUOT: 5, DO: [['kẹo lạc', 20 * K, .34], ['bao lì xì', 50 * K, .28], ['nước', 0, .1], ['bột phấn', 0, .08], ['bao lì xì dày', 100 * K, .15], ['nén bạc', 200 * K, .05]] }; // đập niêu đất: DI điểm mỗi giây, R tầm gậy, DO [đồ trong niêu, tiền, phần]
  S.bnThi = (t) => { const T = S.BANCA.THI, u = t % 3600e3 - T.PHUT * 60e3; return u >= 0 && u < T.MS ? T.MS - u : 0; }; // đang hội thi bắn cá thì trả về còn bao nhiêu ms
  S.bnCap = (v) => S.BANCA.CAP.reduce((a, [n], i) => (v >= n ? i : a), 0); // cấp tay súng từ tổng phiếu
  S.bnAi = (i) => { const A = S.BANCA.AI, v = A.VUNG[Math.floor(i / 5)]; if (!v) return null; const [l, n, id] = v[2][i % 5], k = id ? S.BANCA.FISH.findIndex((f) => f.id === id) : -1; return { i, l, n, k, bt: v[0], vung: v[1], ve: A.VE[0] + A.VE[1] * i + (i % 5 === 4 ? A.VUNGVE : 0), // ải thứ i của hành trình
    txt: l === 'ca' ? `Hạ ${n} ${S.BANCA.FISH[k].name}` : l === 'tong' ? `Hạ ${n} con cá, con nào cũng tính` : l === 'to' ? `Hạ ${n} con cá lớn, từ ×20 trở lên` : l === 'trum' ? (n > 1 ? `Hạ ${n} con trùm` : 'Hạ một con trùm') : l === 'sp' ? (n > 1 ? `Hạ ${n} con cá có phép` : 'Hạ một con cá có phép, như cá nóc bom, sứa điện') : `Liên hoàn ${n} con` }; };
  S.bnDon = (day) => { let h = 2166136261; for (const c of 'don|' + day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return S.BANCA.DON.NHOM.map((q) => { h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0; return { k: S.BANCA.FISH.findIndex((f) => f.id === q.K[(h >>> 8) % q.K.length]), n: q.N, ve: q.VE }; }); }; // ba đơn của ngày, cả chợ chung
  S.bnDonLa = (v, i) => Math.floor((v || 0) / 100 ** i) % 100; // daily.caDon gói ba số đếm, mỗi số hai chữ số
  S.bnBingo = (day) => { // chín ô của ngày, cả chợ chung: 4 ô dễ, 3 ô vừa, 1 ô cá đặc biệt, ô giữa là trùm bất kỳ (-1)
    let h = 2166136261; for (const c of 'bingo|' + day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const rut = (n) => { h = Math.imul(h ^ (h >>> 13), 1540483477) >>> 0; return (h >>> 8) % n; }, B = S.BANCA.BINGO, o = [];
    for (const [k, n] of [['DE', 4], ['VUA', 3], ['LA', 1]]) { const q = [...B[k]]; for (let i = 0; i < n; i++) { const [id] = q.splice(rut(q.length), 1); o.push(S.BANCA.FISH.findIndex((f) => f.id === id)); } }
    for (let i = 7; i > 0; i--) { const j = rut(i + 1); [o[i], o[j]] = [o[j], o[i]]; } o.splice(4, 0, -1); return o;
  };
  S.BI_HANG = [7, 56, 448, 73, 146, 292, 273, 84]; // tám hàng ngang, dọc, chéo của thẻ 3 × 3
  S.biHang = (v) => S.BI_HANG.filter((h) => ((v || 0) & h) === h).length;
  S.bnBao = ([x, b, d], u) => { const q = (u - b) / d; return q < 0 || q > 1 ? null : { x: x + Math.sin(q * 9 + x) * 26, y: -40 + q * (S.BANCA.H + 80), a: Math.sin(q * 11 + x) * .35 }; }; // bao lì xì đang ở đâu sau u ms
  S.bnVang = (t) => { const d = new Date(t + VN); return S.BANCA.VANG.H.includes(d.getUTCHours()) ? 3600e3 - t % 3600e3 : 0; }; // đang Giờ vàng bắn cá thì trả về còn bao nhiêu ms
  S.vnWeek = (t) => { // ngày thứ Hai của tuần (VN)
    const d = new Date(t + VN), dow = (d.getUTCDay() + 6) % 7;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow)).toISOString().slice(0, 10);
  };
  S.addDays = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  S.weekLabel = (wk) => { const [, m, d] = wk.split('-'); return `tuần ${+d}/${+m}`; };
  S.questText = (id) => { const q = S.QUESTS[id]; return q ? q.txt.replace('{n}', q.goal) : id; };
  S.tetSaleOpen = (t) => { const d = S.vnDay(t); return d >= S.TET_SALE.from && d <= S.TET_SALE.to; };
  // Tết dương lịch 2027: đồng hồ đếm ngược ở quảng trường, quà mỗi ngày, cây điều ước. QUA: quà ngày thường, GIAO: ai có mặt lúc 0 giờ
  S.TDL = { from: '2026-12-30', to: '2027-01-04', at: Date.parse('2026-12-31T17:00:00Z'), CHO: 200000, QUA: 500000, GIAO: 2027000, UOC: 60, TITLE: '🎆 Đón năm 2027' };
  S.tdlOpen = (t) => { const d = S.vnDay(t); return d >= S.TDL.from && d <= S.TDL.to; };
  // các trò mới ở quảng trường và nhà chơi: khoá = khu trên bản đồ
  S.TRO = {
    vehinh: { i: '🎨', n: 'Vẽ hình đoán chữ', d: 'Một người vẽ, cả phòng gõ đáp án. Đoán càng nhanh càng nhiều điểm.' },
    masoi: { i: '🐺', n: 'Ma sói làng Tết', d: 'Đêm xuống sói đi săn, sáng ra cả làng bàn nhau tìm sói. Thiếu người thì dân làng máy vào chơi cùng.' },
    trontim: { i: '🙈', n: 'Trốn tìm hoá đồ vật', d: 'Biến thành chậu mai, cái lu, quả dưa rồi trốn giữa sân. Người tìm có ít lượt đập nên phải nhìn cho kỹ.' },
    duaxe: { i: '🏎️', n: 'Đua xe quanh làng', d: 'Ba vòng quanh làng, có bứt tốc, vỏ chuối và đường tắt.' },
    beptet: { i: '🍲', n: 'Bếp Tết hỗn loạn', d: 'Hai tới bốn người chung một bếp: thái, nấu, bày món cho kịp khách. Để lửa quá tay là cháy bếp.' },
    vuot: { i: '🏃', n: 'Vượt chướng ngại vật', d: 'Nhảy cầu khỉ, né cối xay, tránh pháo lăn. Ai về đích trước thì thắng.' },
  };
  S.BANGTIN = { GIU: 7 * 86400000, NANG: 320 * 1024, RONG: 1280, KHO: 3 * 1024 ** 3, CACH: 6000, KHOE: 20 * 60000, CHU: 140, BL: 120, BLMAX: 200, TRANG: 8, BAO: 30, TIM: ['❤️', '😂', '😮'] }; // bảng tin: giữ ảnh 7 ngày, cỡ ảnh, kho ảnh trên đĩa, giãn cách hai lần đăng, chuyện khoe còn hạn bao lâu, độ dài lời ghi và bình luận
  S.PHONG = { MAX: 40, LUOT: 3, THUONG: [60 * K, 40 * K, 20 * K], NGHI: 60000, // số phòng nhiều nhất; mỗi trò mỗi ngày thưởng 3 ván đầu: nhất, nhì, có chơi
    MAU: ['#1d1d24', '#ffffff', '#e02b3a', '#ff8a1e', '#ffd02e', '#4fc04a', '#1f7a35', '#8ed8ff', '#2a6fe0', '#8d4fd8', '#ff86b8', '#7a4a26', '#9aa3ad', '#ffd7b0', '#1fb5a8', '#c79a5e'],
    MAY: ['Bác Ba Phi', 'Cô Tấm', 'Chú Cuội', 'Chị Hằng', 'Thằng Bờm', 'Cụ Rùa', 'Bà Tám', 'Anh Khoai', 'Tí Sún', 'Mẹ Đốp', 'Cô Út', 'Cậu Tèo', 'Ông Năm', 'Dì Sáu'] };
  S.noelOpen = (t) => { const d = S.vnDay(t); return d >= S.NOEL.from && d <= S.NOEL.to; };
  S.noelParty = (t) => t >= S.NOEL_PARTY.from && t < S.NOEL_PARTY.to;
  // vị trí một con cá trong bể lúc t (server và mọi máy tính ra như nhau)
  // sổ cá: mỗi loài một bit (dùng phép chia cho khỏi tràn số 32 bit khi thêm loài)
  S.dexO = (k) => ['caDex', 'caDex2', 'caDex3'][Math.floor(k / 52)];
  S.dexHas = (st, k) => Math.floor((st[S.dexO(k)] || 0) / 2 ** (k % 52)) % 2 === 1; // sổ cá: mỗi ô số giữ 52 loài, số thực giữ đúng tới 53 bit
  S.dexCount = (st) => S.BANCA.FISH.reduce((n, f, k) => n + (S.dexHas(st, k) ? 1 : 0), 0);
  S.fishPos = (f, t) => {
    if (S.BANCA.FISH[f.k].sp === 'raid') { const q = Math.min(1, (t - f.b) / 1600); return { x: S.BANCA.W / 2 + Math.sin(t / 2300) * 46, y: 268 + Math.sin(t / 1700) * 9 + (1 - q) * (1 - q) * 460, ang: 0, u: (t - f.b) / f.d }; } // trùm chung trồi lên giữa bể rồi lượn tại chỗ
    const B = S.BANCA, K = B.FISH[f.k], R = f.or || 0, /* or, ow, op: bơi quay quanh tâm: bán kính, số radian cả chuyến, góc đầu */ m = K.r * 2.2 + R + (f.om || 0) /* ox, om: chỗ đứng trong nhóm trùm và phần lề thêm */, tt = f.fa !== undefined && t > f.fa ? Math.max(f.fa, t - f.fd) : t, u = (tt - f.b) / f.d, /* fa, fd: đóng băng từ lúc nào, bao lâu */ at = (v0) => {
      let v = v0, ox = 0, oy = 0; // f.di: kiểu bơi [kiểu, số, số], máy chủ chọn lúc thả cá
      if (f.di && v0 > 0 && v0 < 1) {
        const [q, p, n] = f.di, T2 = Math.PI * 2;
        if (q === 1) v = v0 - p * Math.sin(T2 * n * v0) / (T2 * n); // vọt lên rồi lướt chậm lại, n nhịp
        else if (q === 2) { let z = Math.min(1, Math.max(0, (v0 - p) / .2 + .5)); z = z * z * z * (z * (z * 6 - 15) + 10); ox = f.dir * Math.abs(n) * Math.sin(T2 * z); oy = n * (1 - Math.cos(T2 * z)); } // lộn một vòng quanh chỗ v = p, bán kính n (âm là lộn lên)
        else if (q === 3) { v = v0 - .17 * Math.sin(T2 * 2 * v0); oy = p * (1 - Math.cos(T2 * 2 * v0)) / 2; } // bơi tới, quay đầu lại một quãng rồi đi tiếp
        else if (q === 4) { const e = Math.sin(Math.PI * v0); v = v0 + .11 * Math.sin(T2 * v0); ox = p * Math.sin(T2 * n * v0) * e; oy = 30 * Math.sin(T2 * (n + 1) * v0) * e; } // trùm: vào nhanh, lượn qua lại giữa bể, ra nhanh
      }
      const x = (f.dir > 0 ? -m + (B.W + 2 * m) * v : B.W + m - (B.W + 2 * m) * v) + ox + (f.ox || 0) + (R && Math.cos(f.op + v * f.ow) * R), y = f.y0 + (f.y1 - f.y0) * v + Math.sin(f.ph + v * f.w) * f.a + oy + (R && Math.sin(f.op + v * f.ow) * R);
      return { x, y: f.di ? Math.min(B.H - 112, Math.max(56, y)) : y };
    };
    const a = at(u), b = at(u + 0.004); return { x: a.x, y: a.y, ang: Math.atan2(b.y - a.y, b.x - a.x), u };
  };
  // ---- bản đồ ô vuông: dùng chung cho va chạm (client), chỗ rơi lì xì (server) và dựng cảnh 3D ----
  const MW = S.MAP_W, MH = S.MAP_H, grid = [];
  for (let y = 0; y < MH; y++) { grid.push([]); for (let x = 0; x < MW; x++) grid[y].push(x === 0 || y === 0 || x === MW - 1 || y === MH - 1 ? '#' : '.'); }
  const fill = (x, y, w, h, ch) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (grid[j] && grid[j][i] !== undefined) grid[j][i] = ch; };
  fill(1, 15, 42, 2, ',');           // đường chính
  fill(9, 13, 3, 2, ',');            // lối vào bầu cua
  fill(6, 5, 9, 8, ',');             // sân bầu cua
  fill(8, 7, 4, 3, 'T');             // bàn
  fill(22, 11, 20, 4, ',');          // khán đài
  fill(22, 3, 20, 8, ',');           // quảng trường
  fill(27, 3, 11, 1, 'Z');           // con số 2027
  fill(7, 17, 3, 4, ',');            // lối vào shop
  fill(3, 21, 11, 4, ',');           // sân shop
  fill(4, 18, 9, 3, 'S');            // shop
  fill(21, 17, 2, 1, ',');
  fill(19, 18, 6, 5, ',');           // sân ông địa
  fill(21, 19, 2, 1, 'A');           // bàn thờ
  fill(28, 18, 15, 9, 'c');          // thảm sòng bài
  fill(27, 17, 16, 1, 'K'); fill(27, 17, 1, 10, 'K');
  fill(34, 17, 2, 1, 'c');           // cửa sòng bài
  fill(29, 20, 4, 2, 'X');           // bàn xì dách
  fill(36, 20, 4, 2, 'C');           // bàn cào
  // v4: dãy phía dưới
  fill(1, 27, 42, 2, ',');           // đường dưới
  fill(15, 17, 2, 10, ',');          // lối xuống giữa shop và ông địa
  fill(26, 17, 1, 10, ',');          // lối xuống cạnh sòng bài
  fill(5, 31, 8, 6, 'f'); fill(6, 32, 6, 4, 'r'); // sới gà: rào + sân đất
  fill(18, 30, 7, 1, 'H');           // giá treo chữ
  fill(19, 31, 5, 2, 'p');           // chiếu ông đồ
  fill(20, 33, 3, 1, 'B');           // bàn viết
  fill(30, 30, 11, 3, 'P');          // sân khấu
  fill(29, 33, 1, 1, 'N');           // cây nêu
  fill(31, 33, 9, 1, ',');           // lối trước sân khấu
  fill(30, 29, 11, 1, 'H');          // sau sân khấu (chắn, để không đi xuyên bảng đếm ngược)
  [[6, 5], [14, 5], [6, 12], [14, 12], [5, 14], [16, 14], [18, 17], [25, 17], [30, 14], [28, 26], [42, 26],
    [15, 30], [27, 30], [15, 37], [27, 37], [42, 37], [3, 37]].forEach(([x, y]) => { grid[y][x] = 'l'; });
  [[2, 2, 'm'], [17, 3, 'd'], [17, 11, 'm'], [2, 12, 'd'], [3, 7, 'm'], [17, 25, 'd'],
    [42, 12, 'd'], [20, 25, 'm'], [2, 25, 'm'], [19, 2, 'm'], [12, 2, 'd'], [24, 25, 'd'],
    [1, 30, 'm'], [1, 35, 'd'], [42, 31, 'd'], [28, 38, 'm']].forEach(([x, y, ch]) => { grid[y][x] = ch; });
  // v5: dãy cuối
  fill(15, 29, 2, 10, ','); fill(26, 29, 1, 10, ','); // lối xuống
  grid[30][15] = grid[37][15] = 'l';
  fill(1, 39, 42, 2, ',');           // đường cuối
  fill(5, 43, 10, 7, ',');           // sân lô tô
  fill(7, 42, 6, 1, 'Q');            // bục hô lô tô
  fill(6, 45, 3, 1, 'L'); fill(11, 45, 3, 1, 'L'); fill(6, 48, 3, 1, 'L'); fill(11, 48, 3, 1, 'L'); // bàn dò số
  fill(20, 42, 9, 8, ',');           // sân cây lì xì
  fill(24, 45, 1, 1, 'Y');           // gốc cây lì xì
  fill(32, 43, 10, 7, 'w'); fill(36, 43, 2, 7, 'b'); // ao sen + cầu gỗ
  fill(38, 44, 4, 2, 'G'); fill(38, 46, 4, 4, 'b'); // sạp bắn cá ông Cường + sàn gỗ trên ao
  fill(42, 43, 1, 2, 'G');           // máy gắp thú cạnh sạp bắn cá
  [[4, 42], [14, 42], [19, 42], [29, 42], [4, 50], [14, 50], [19, 50], [29, 50], [31, 42], [42, 42]].forEach(([x, y]) => { grid[y][x] = 'l'; });
  [[2, 43, 'm'], [2, 48, 'd'], [18, 44, 'm'], [10, 51, 'd'], [30, 46, 'm'], [31, 51, 'd'], [42, 50, 'm'], [2, 37, 'd'], [24, 51, 'd']].forEach(([x, y, ch]) => { grid[y][x] = ch; });
  const SOLID = new Set(['#', 'T', 'F', '=', 'S', 'A', 'w', 'm', 'd', 'l', 'K', 'X', 'C', 'f', 'B', 'H', 'P', 'N', 'Q', 'L', 'Y', 'G', 'Z']);
  S.GRID = grid;
  S.solidAt = (px, py) => { const x = Math.floor(px / T), y = Math.floor(py / T); return x < 0 || y < 0 || x >= MW || y >= MH || SOLID.has(grid[y][x]); };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  else root.S = S;
})(this);
