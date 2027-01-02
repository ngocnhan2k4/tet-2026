/* LÀNG QUANH CHỢ: bản đồ, lô đất, giá cả, nông sản, đồ nghề. Dùng chung cho server và trình duyệt (nạp sau shared.js).
   Khu chợ cũ giữ nguyên toạ độ (0..43 × 0..52), làng bao quanh ba phía nên có toạ độ x âm. */
(function (root) {
  const S = typeof module !== 'undefined' && module.exports ? require('./shared.js') : root.S;
  const T = S.TILE, K = 1000, MIN = 60000;
  const V = S.V = {
    X0: -124, Y0: 0, X1: 160, Y1: 178, // bờ của cả thế giới (ô)
    NAM_Y: 78, BIEN_Y: 131, // bờ Nam bắt đầu từ hàng này, biển bắt đầu từ hàng này
    LOT: 9, // mỗi lô 9 × 9 ô
    LAND: 500 * K, LAND_BIEN: 1500 * K, FRONT_MIN: 3000 * K, BID_STEP: 0.1, BID_MS: 10 * MIN, BID_EXTRA: MIN,
    HOUSES: [null,
      { name: 'Nhà lá', price: 1000 * K, w: 7, h: 6, decor: 10, hens: 3 },
      { name: 'Nhà ngói', price: 5000 * K, w: 9, h: 7, decor: 20, hens: 5 },
      { name: 'Biệt phủ', price: 30000 * K, w: 12, h: 8, decor: 36, hens: 8 }],
    LAU: { name: 'Lầu', price: 10000 * K, min: 2, decor: 30 }, // xây thêm một tầng trên nhà ngói hay biệt phủ
    // kiểu nhà: mục 0 là mặc định, đổi về lúc nào cũng miễn phí
    STYLE: {
      wall: [{ n: 'Màu gốc', p: 0 }, { n: 'Vàng Hội An', p: 200 * K, c: '#f2b632' }, { n: 'Xanh ngọc', p: 200 * K, c: '#7fd1c0' }, { n: 'Hồng đào', p: 200 * K, c: '#f7a9b8' }, { n: 'Xanh trời', p: 200 * K, c: '#8fbfe8' }, { n: 'Tím sim', p: 200 * K, c: '#b79ad9' }, { n: 'Đỏ son', p: 200 * K, c: '#c8473c' }],
      gate: [{ n: 'Cọc đơn giản', p: 0 }, { n: 'Cổng tre', p: 150 * K }, { n: 'Cổng ngói', p: 400 * K }, { n: 'Cổng hoa giấy', p: 600 * K }, { n: 'Cổng đá đèn lồng', p: 1000 * K }],
      fence: [{ n: 'Viền đá', p: 0 }, { n: 'Rào tre', p: 150 * K }, { n: 'Rào gỗ trắng', p: 300 * K }, { n: 'Bụi hoa', p: 500 * K }, { n: 'Tường gạch', p: 800 * K }],
      door: [{ n: 'Màu gốc', p: 0 }, { n: 'Đỏ son', p: 100 * K, c: '#b3202a' }, { n: 'Xanh lam', p: 100 * K, c: '#2f6fae' }, { n: 'Xanh lá', p: 100 * K, c: '#3a8a4c' }, { n: 'Vàng mai', p: 100 * K, c: '#e0a81e' }, { n: 'Gỗ mun', p: 100 * K, c: '#3b2418' }],
      front: [{ n: 'Để trống', p: 0 }, { n: 'Câu đối đỏ', p: 150 * K }, { n: 'Dây cờ Tết', p: 200 * K }, { n: 'Giàn hoa giấy', p: 400 * K }, { n: 'Hàng đèn lồng', p: 500 * K }, { n: 'Dây đèn màu', p: 500 * K }, { n: 'Lối hoa hai bên đường vào', p: 600 * K }],
      paper: [{ n: 'Theo màu ngoài', p: 0 }, { n: 'Trắng kem', p: 150 * K, c: '#fff6e4' }, { n: 'Hồng phấn', p: 150 * K, c: '#f8c9d2' }, { n: 'Xanh bạc hà', p: 150 * K, c: '#bfe5d3' }, { n: 'Xanh đêm', p: 150 * K, c: '#3d4f7a' }, { n: 'Sọc vàng', p: 300 * K, c: '#fbe7b0', k: 'soc', c2: '#eec860' }, { n: 'Hoa đào', p: 300 * K, c: '#fff0f0', k: 'hoa', c2: '#ff7ba3' }, { n: 'Hoa mai', p: 300 * K, c: '#e8f3e4', k: 'hoa', c2: '#f5b91f' }],
      floor: [{ n: 'Sàn gốc', p: 0 }, { n: 'Gỗ sáng', p: 200 * K, c: ['#dcb583', '#d3aa76'] }, { n: 'Gỗ óc chó', p: 200 * K, c: ['#5e3a24', '#533320'] }, { n: 'Đá trắng', p: 300 * K, c: ['#f4f1ec', '#dedad3'] }, { n: 'Gạch bông', p: 400 * K, c: ['#e9efe9', '#d3e2dc'], d: '#2f7f86' }, { n: 'Chiếu hoa', p: 300 * K, c: ['#e8cf8d', '#dfc37b'], d: '#c1272d' }, { n: 'Thảm nhung đỏ', p: 400 * K, c: ['#9c1c2a', '#93192a'] }],
      // bộ vải: sofa, thảm, chăn, rèm, đệm ghế bàn ăn và xích đu cùng đổi màu. c: [màu chính, màu đậm, màu viền]
      vai: [{ n: 'Màu gốc', p: 0 }, { n: 'Đỏ son chỉ vàng', p: 200 * K, c: ['#c4242e', '#8a121c', '#f0bf45'] }, { n: 'Xanh cổ vịt', p: 200 * K, c: ['#1f7f86', '#12555c', '#f0d9a0'] }, { n: 'Hồng đào', p: 200 * K, c: ['#f092a8', '#cf6482', '#fff1e6'] }, { n: 'Xanh lá chuối', p: 200 * K, c: ['#6fa84a', '#4a7a30', '#fbeeb4'] }, { n: 'Kem cà phê', p: 200 * K, c: ['#ddc4a0', '#8a6244', '#fffaf0'] }, { n: 'Gấm tím hoàng cung', p: 400 * K, c: ['#6a3a9a', '#43206c', '#ffd76a'] }, { n: 'Nhung xanh đêm', p: 400 * K, c: ['#2b3f78', '#18264e', '#c9d6ff'] }],
      light: [{ n: 'Sáng ban ngày', p: 0 }, { n: 'Đèn chùm vàng ấm', p: 150 * K, c: '#ffc46b', nen: '#2a160a', a: ['#ffc98a', 1.9, '#ffe2b8', 1.6] }, { n: 'Dãy đèn lồng đỏ', p: 200 * K, c: '#ff5a3a', nen: '#2a0c0a', a: ['#ffae88', 1.7, '#ffc8b0', 1.6] }, { n: 'Đêm trăng', p: 200 * K, c: '#8fb0ff', nen: '#0c1230', a: ['#c2d2ff', 1.5, '#a9bcf5', 1.5] }, { n: 'Dải đèn tím hồng', p: 300 * K, c: '#ff6ad5', c2: '#7a6bff', nen: '#1a0b2e', a: ['#ffa8e8', 1.5, '#c0b4ff', 1.7] }, { n: 'Trời sao trong nhà', p: 500 * K, c: '#101a44', c2: '#ffe9a8', nen: '#070b22', a: ['#c8d3ff', 1.25, '#98a8ec', 1.35] }], // nen: nền quanh phòng, a: [màu nắng, độ sáng, màu trời, độ sáng]
    },
    STYLE_KEY: { vai: 'bv', wall: 'wl', gate: 'gt', fence: 'fn', door: 'dr', front: 'fr', paper: 'pp', floor: 'fl', light: 'lt' }, // tên ngắn khi gửi cho trình duyệt
    NAME_MAX: 18, // tên nhà
    YARD_DECOR: 12, TREO: 8, // TREO: số món treo tường mỗi tầng, đếm riêng với đồ dưới sàn
    ROOFS: ['#b5452c', '#2f6f8f', '#3f7d4a', '#7a3f8f', '#d9a02a', '#3a3f4a'],
    MOVE_HOUSE: 2000 * K, // dời nhà sang lô khác của mình
    PLOTS: 6, FRONT_PLOTS: 8,
    WATER_CUT: 0.2, // tưới một lần thì mau lớn hơn 20%
    HEN: 200 * K, EGG_MS: 15 * MIN, EGG_CAP: 8, // mỗi con để dành tối đa 8 trứng
    HELP: 10 * K, HELP_DAY: 10, // tưới hộ hàng xóm
    GIFT: 20 * K, GIFT_DAY: 5, // tặng quà: cả hai cùng được
    XONG: 50 * K, XONG_DAY: 3, // xông đất: người đầu tiên ghé nhà trong ngày
    RENT: [10 * K, 500 * K], RENT_MS: 24 * 60 * MIN,
    PRICE_BAND: [0.5, 3], // bán lại nhà đất
    STALL_BAND: [0.5, 2], STALL_FEE: 0.05, STALL_SLOTS: 6, STALL_MAX: 99, NPC_BAND: 1.3,
    BAIT: 1 * K, BITE: [7000, 18000], BITE_WIN: 1800, CHOP_MS: 12000,
    CRAFT_MAX: 20, TRAVEL_MS: 5000,
    LOC_PHU: 300 * K, // chủ biệt phủ điểm danh được thêm, mỗi người và mỗi căn một lần mỗi ngày
    FIELD: { price: 100 * K, more: 200 * K, max: 2, ms: 24 * 60 * MIN, crops: ['rau', 'nep', 'gung', 'trai_dua', 'dua'], tree: 2 }, // ruộng làng cho thuê ở Đồng lúa: mỗi người tối đa `max` thửa, thửa thứ hai giá `more`; đào mai gộp lại tối đa `tree` luống mỗi thửa
    // chạy taxi: k = cước theo loại xe; reach, min tính bằng ô; pace = số ô mỗi giây đi bộ cần có để được boa
    TAXI: { k: { xe_may: 0.65, xe_hoi: 1 }, base: 6 * K, tile: 115, tip: 0.2, wait: [8, 18], reach: 75, min: 35, near: 2.6, patience: 120000, pace: 2.6, who: ['Bà Tám', 'Chú Sáu', 'Dì Ba', 'Cậu Út', 'Cô Hai', 'Thím Tư', 'Ông Bảy', 'Bé Na', 'Anh shipper', 'Cô giáo Lan'] },
    SEN: { ms: 12000, two: 0.3 }, // hái sen: 30% được hai bông
    HUONG: 10 * K, // thắp hương ở chùa làng, mỗi ngày một lần, nhận một phần lộc
    LOC: [['nep', 4], ['gung', 3], ['trai_dua', 2], ['dua', 2], ['sen', 8], ['banh', 1], ['mut', 1]],
    TRIP: { first: 30 * K, all: 200 * K, all2: 500 * K, all3: 200 * K, all4: 200 * K, all5: 200 * K, again: 5 * K, near: 2.6 }, // đóng dấu danh thắng: lần đầu mỗi nơi, đủ bộ, những ngày sau
    FURN_MARKUP: 2, // mua đồ nội thất ở xưởng đắt gấp đôi giá trị, tự đóng thì rẻ hơn nhiều
  };
  // ---- vật phẩm trong túi: v = giá thương lái thu mua ----
  V.GOODS = {
    rau: { n: 'Rau cải', i: '🥬', v: 6 * K }, nep: { n: 'Nếp', i: '🌾', v: 12 * K }, gung: { n: 'Gừng', i: '🫚', v: 18 * K },
    trai_dua: { n: 'Trái dừa', i: '🥥', v: 28 * K }, dua: { n: 'Dưa hấu', i: '🍉', v: 40 * K }, dao: { n: 'Chậu đào', i: '🌸', v: 600 * K }, mai: { n: 'Chậu mai', i: '🌼', v: 600 * K },
    trung: { n: 'Trứng gà', i: '🥚', v: 8 * K },
    ca_ro: { n: 'Cá rô', i: '🐟', v: 3 * K }, ca_chep: { n: 'Cá chép', i: '🐠', v: 6 * K }, tom: { n: 'Tôm càng', i: '🦐', v: 10 * K }, ca_loc: { n: 'Cá lóc', i: '🐡', v: 18 * K }, ca_vang: { n: 'Cá chép vàng', i: '✨', v: 100 * K },
    go: { n: 'Gỗ', i: '🪵', v: 2 * K }, la: { n: 'Lá dong', i: '🍃', v: 1 * K },
    sen: { n: 'Bông sen', i: '🪷', v: 3 * K }, tra_sen: { n: 'Trà sen', i: '🍵', v: 32 * K },
    giay: { n: 'Giấy màu', i: '📜', v: 2 * K },
    che: { n: 'Búp chè', i: '🌿', v: 4 * K }, tra_xanh: { n: 'Trà xanh', i: '🫖', v: 32 * K }, vo_so: { n: 'Vỏ sò', i: '🐚', v: 4 * K }, ngoc_trai: { n: 'Ngọc trai', i: '🦪', v: 150 * K }, vong_so: { n: 'Vòng vỏ sò', i: '📿', v: 36 * K },
    ca_nuc: { n: 'Cá nục', i: '🐟', v: 4 * K }, muc: { n: 'Mực ống', i: '🦑', v: 9 * K }, ca_thu: { n: 'Cá thu', i: '🐠', v: 16 * K }, tom_hum: { n: 'Tôm hùm', i: '🦞', v: 45 * K }, ca_ngu: { n: 'Cá ngừ đại dương', i: '🐋', v: 120 * K },
    trung_vit: { n: 'Trứng vịt', i: '🪺', v: 30 * K }, thit: { n: 'Thịt heo', i: '🥩', v: 100 * K }, ca_tra: { n: 'Cá tra', i: '🎏', v: 35 * K }, mat: { n: 'Mật ong', i: '🍯', v: 150 * K },
    long_den: { n: 'Lồng đèn', i: '🏮', v: 38 * K }, cau_doi: { n: 'Câu đối', i: '🧧', v: 21 * K }, non_la: { n: 'Nón lá', i: '👒', v: 28 * K }, hop_qua: { n: 'Hộp quà Tết', i: '🎁', v: 95 * K },
    banh: { n: 'Bánh chưng', i: '🟩', v: 63 * K }, mut: { n: 'Mứt gừng', i: '🍬', v: 73 * K }, mut_dua: { n: 'Mứt dừa', i: '🍥', v: 93 * K }, thit_kho: { n: 'Thịt kho hột vịt', i: '🥘', v: 195 * K }, nem: { n: 'Nem rán', i: '🌯', v: 56 * K }, ca_kho: { n: 'Cá kho', i: '🍲', v: 38 * K },
  };
  // đồ bày nhà: out = để ngoài sân, còn lại để trong nhà
  V.FURN = {
    ghe: { n: 'Ghế gỗ', i: '🪑', v: 32 * K, go: 8 }, ban: { n: 'Bàn trà', i: '🍵', v: 60 * K, go: 15 }, giuong: { n: 'Giường', i: '🛏️', v: 120 * K, go: 30 },
    tu: { n: 'Tủ thờ', i: '🗄️', v: 160 * K, go: 40 }, sap: { n: 'Sập gụ', i: '🟫', v: 240 * K, go: 60 }, ke: { n: 'Kệ sách', i: '📚', v: 96 * K, go: 24 },
    tham: { n: 'Thảm đỏ', i: '🟥', v: 100 * K }, tranh: { n: 'Tranh Đông Hồ', i: '🖼️', v: 150 * K }, binh: { n: 'Bình gốm', i: '🏺', v: 120 * K }, den: { n: 'Đèn lồng đứng', i: '🏮', v: 90 * K },
    tivi: { n: 'Tivi', i: '📺', v: 800 * K }, ca_canh: { n: 'Bể cá', i: '🐠', v: 600 * K },
    bonsai: { n: 'Bonsai', i: '🪴', v: 250 * K, out: 1 }, xich_du: { n: 'Xích đu', i: '🎠', v: 144 * K, go: 36, out: 1 }, cong_hoa: { n: 'Cổng hoa', i: '🌺', v: 176 * K, go: 44, out: 1 },
    ho_ca: { n: 'Hồ cá nhỏ', i: '⛲', v: 700 * K, out: 1 }, tuong: { n: 'Sư tử đá', i: '🦁', v: 900 * K, out: 1 }, cho: { n: 'Chó vàng', i: '🐕', v: 500 * K, out: 1 },
    sofa: { n: 'Ghế sofa', i: '🛋️', v: 300 * K }, ban_an: { n: 'Bàn ăn tròn', i: '🍽️', v: 200 * K, go: 50 }, tu_ao: { n: 'Tủ áo', i: '🚪', v: 176 * K, go: 44 }, dong_ho: { n: 'Đồng hồ quả lắc', i: '🕰️', v: 220 * K },
    dan: { n: 'Đàn piano', i: '🎹', v: 1200 * K }, may_hat: { n: 'Máy hát đĩa', i: '📻', v: 350 * K }, gau: { n: 'Gấu bông', i: '🧸', v: 80 * K }, meo: { n: 'Mèo mướp', i: '🐈', v: 500 * K },
    mam_qua: { n: 'Mâm ngũ quả', i: '🍊', v: 110 * K }, chau_cay: { n: 'Chậu cây xanh', i: '🌿', v: 70 * K },
    ban_da: { n: 'Bàn ghế đá', i: '🪨', v: 400 * K, out: 1 }, cot_den: { n: 'Đèn vườn', i: '💡', v: 180 * K, out: 1 }, cay_dao: { n: 'Cây đào lớn', i: '🌸', v: 650 * K, out: 1 }, cay_mai: { n: 'Cây mai lớn', i: '🌼', v: 650 * K, out: 1 },
    chum: { n: 'Chum nước', i: '🪣', v: 90 * K, out: 1 }, vong: { n: 'Võng tre', i: '🏕️', v: 112 * K, go: 28, out: 1 },
    bep_lo: { n: 'Bếp nấu', i: '🍳', v: 450 * K }, tu_lanh: { n: 'Tủ lạnh', i: '🧊', v: 700 * K }, chan_bat: { n: 'Chạn bát', i: '🥣', v: 128 * K, go: 32 },
    lo_suoi: { n: 'Lò sưởi', i: '🔥', v: 850 * K }, ghe_banh: { n: 'Ghế bành', i: '💺', v: 220 * K }, den_cay: { n: 'Đèn cây', i: '🔦', v: 140 * K }, ban_hoc: { n: 'Bàn làm việc', i: '💻', v: 160 * K, go: 40 },
    // treo = treo lên vách trong, không chiếm chỗ dưới sàn
    lien_doi: { n: 'Cặp liễn đỏ', i: '🧧', v: 90 * K, treo: 1 }, tranh_ca: { n: 'Tranh cá chép', i: '🎏', v: 180 * K, treo: 1 }, day_phao: { n: 'Dây pháo đỏ', i: '🧨', v: 70 * K, treo: 1 }, lich: { n: 'Lịch Tết', i: '📅', v: 50 * K, treo: 1 },
    rem: { n: 'Rèm cửa sổ', i: '🪟', v: 120 * K, treo: 1 }, dong_ho_tuong: { n: 'Đồng hồ treo', i: '🕙', v: 130 * K, treo: 1 }, tranh_phong: { n: 'Tranh non nước', i: '🏞️', v: 160 * K, treo: 1 }, guong: { n: 'Gương soi', i: '🪞', v: 140 * K, treo: 1 },
  }; // số món phải không chia hết cho 5 (xem hxDeal)
  // ba lớp không vướng nhau: thảm, đồ trên sàn, đồ treo tường
  V.lop = (id) => (id === 'tham' ? 0 : V.FURN[id].treo ? 2 : 1);
  V.vuong = (a, id, x, y) => V.lop(a.id) === V.lop(id) && Math.hypot(a.x - x, a.y - y) < (V.FURN[id].treo ? .95 : .45);
  V.cuaSo = (r) => [-1, 1].map((s) => r.x + r.w / 2 + s * r.w * .3); // giữa hai cửa sổ ở vách trong
  // dùng đồ bày: h = mặt ngồi cao bao nhiêu, g = các chỗ [x, z, hướng] tính từ giữa món đồ, nam = nằm, am = phát tiếng
  const QUANH = (r) => [[0, -r, 0], [0, r, 2], [-r, 0, 1], [r, 0, 3]];
  V.DUNG = {
    ghe: { n: '🪑 Ngồi ghế', h: .37, g: [[0, .04, 0]] }, sofa: { n: '🛋️ Ngồi sofa', h: .4, g: [[-.42, .08, 0], [.42, .08, 0]] }, sap: { n: '🟫 Ngồi sập', h: .4, g: [[-.6, .25, 0], [.6, .25, 0]] },
    ghe_banh: { n: '💺 Ngồi ghế bành', h: .4, g: [[0, .08, 0]] }, ban_hoc: { n: '💻 Ngồi vào bàn', h: .4, g: [[0, .68, 2]] },
    ban_an: { n: '🍽️ Ngồi vào bàn', h: .36, g: QUANH(.85) }, ban_da: { n: '🪨 Ngồi ghế đá', h: .36, g: QUANH(.85) }, xich_du: { n: '🎠 Ngồi xích đu', h: .51, g: [[-.25, 0, 0], [.25, 0, 0]] },
    giuong: { n: '🛏️ Nằm nghỉ', h: .5, nam: 1, g: [[-.3, .5, 0], [.3, .5, 0]] }, vong: { n: '🏕️ Nằm võng', h: .5, nam: 1, g: [[0, .5, 0]] },
    dan: { n: '🎹 Ngồi vào đàn', h: .4, am: 'dan', g: [[0, .72, 2]] }, may_hat: { n: '📻 Mở đĩa nhạc', am: 'hat' }, cho: { n: '🐕 Vuốt ve chó', am: 'cho' }, meo: { n: '🐈 Vuốt ve mèo', am: 'meo' },
  };
  V.MAU = 3; // mỗi người giữ được bao nhiêu mẫu bày trí
  V.TIEC = { MS: 10 * 60000, NGHI: 30 * 60000 }; // tiệc tại nhà: kéo dài bao lâu, bao lâu mới mở lại được
  // Chó mèo đi dạo quanh chỗ đặt: đi ra một chỗ trống gần đó, nghỉ, rồi về. Tính theo đồng hồ máy chủ nên ai cũng thấy con vật ở cùng một chỗ
  V.THU_XA = 1.8; V.laThu = (id) => id === 'cho' || id === 'meo';
  const bam = (...a) => { let h = 2166136261; for (const v of a) { h ^= Math.round(v * 16) | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const cach = (p, a, b) => { const X = b.x - a.x, Y = b.y - a.y, k = Math.max(0, Math.min(1, ((p.x - a.x) * X + (p.y - a.y) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a.x + X * k - p.x, a.y + Y * k - p.y); }; // từ điểm p tới đoạn a-b
  V.thuDi = (d, l, i, t) => {
    const VONG = 20000, u = t / VONG + bam(d.x, d.y, d.id === 'cho' ? 1 : 2), n = Math.floor(u), s = (u - n) * VONG / 1000, nha = d.y >= V.ROOM_Y, r = nha ? V.room(i, l.lv, V.isUp(d.y * T)) : V.LOTS[i];
    const [x0, y0, x1, y1] = nha ? [r.x + .5, r.y + .7, r.x + r.w - .5, r.y + r.h - .4] : [r.x + 1.4, r.y + 4.6, r.x + 8.4, r.y + 8.5];
    const vat = l.d.filter((q) => q !== d && V.lop(q.id) === 1 && Math.abs(q.y - d.y) < 4 && Math.abs(q.x - d.x) < 4).map((q) => [q, V.laThu(q.id) ? .3 : .6]); // vật phải tránh
    if (nha && l.up) vat.push([{ x: r.x + r.w - 1.3, y: r.y + .5 }, 1.2]); if (!nha && l.h) vat.push([{ x: r.x + 7.6, y: r.y + 6.4 }, .9]); if (!nha && l.sq) vat.push([{ x: r.x + 7.5, y: r.y + 5.35 }, .9]);
    let p = null; for (let c = 0; c < 10 && !p; c++) { const a = bam(d.x, d.y, n % 9973, c) * Math.PI * 2, k = .8 + bam(d.y, d.x, c, n % 9973) * (V.THU_XA - .8), q = { x: d.x + Math.sin(a) * k, y: d.y + Math.cos(a) * k }; if (q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1 && vat.every(([v, m]) => cach(v, d, q) > Math.min(m, Math.hypot(v.x - d.x, v.y - d.y) - .05))) p = q; }
    if (!p) return { x: d.x, y: d.y }; const w = Math.hypot(p.x - d.x, p.y - d.y) / .7, k = s < 5 ? 0 : s < 5 + w ? (s - 5) / w : s < 14 ? 1 : s < 14 + w ? 1 - (s - 14) / w : 0;
    return { x: d.x + (p.x - d.x) * k, y: d.y + (p.y - d.y) * k };
  };
  V.choNgoi = (d, n) => { const s = V.DUNG[d.id].g[n], a = d.r * Math.PI / 2, c = Math.cos(a), q = Math.sin(a); return { x: d.x + s[0] * c + s[1] * q, y: d.y - s[0] * q + s[1] * c, r: (d.r + s[2]) % 4 }; };
  // bộ sưu tập: bày đủ món của một bộ trong cùng một nhà (kể cả lầu và sân) thì nhà được thêm điểm đẹp
  V.BONHA = [
    { n: 'Phòng khách sum họp', i: '🛋️', d: ['sofa', 'ban', 'tivi', 'tham'] }, { n: 'Phòng ngủ êm đềm', i: '🛏️', d: ['giuong', 'tu_ao', 'gau', 'dong_ho'] },
    { n: 'Gian thờ ngày Tết', i: '🙏', d: ['tu', 'mam_qua', 'binh', 'den'] }, { n: 'Bữa cơm nhà', i: '🍽️', d: ['ban_an', 'chau_cay', 'ca_canh', 'meo'] },
    { n: 'Góc nghệ sĩ', i: '🎹', d: ['dan', 'may_hat', 'ke', 'tranh'] }, { n: 'Sân đón Tết', i: '🌸', d: ['cay_dao', 'cay_mai', 'cong_hoa', 'tuong'] },
    { n: 'Vườn thư giãn', i: '🌿', d: ['ban_da', 'bonsai', 'ho_ca', 'cot_den'] }, { n: 'Sân quê', i: '🐕', d: ['cho', 'chum', 'vong', 'xich_du'] },
    { n: 'Vách nhà ngày Tết', i: '🧧', d: ['lien_doi', 'tranh_ca', 'day_phao', 'lich'] }, { n: 'Căn phòng tươm tất', i: '🪞', d: ['rem', 'dong_ho_tuong', 'tranh_phong', 'guong'] },
    { n: 'Căn bếp ấm', i: '🍳', d: ['bep_lo', 'tu_lanh', 'chan_bat', 'ghe'] }, { n: 'Góc lò sưởi', i: '🔥', d: ['lo_suoi', 'ghe_banh', 'den_cay', 'ban_hoc'] },
  ];
  V.duBo = (decor) => { const co = new Set(decor.map((d) => d.id)); return V.BONHA.filter((b) => b.d.every((id) => co.has(id))); };
  V.item = (id) => V.GOODS[id] || V.FURN[id] || null;
  // ---- cây trồng: seed = giá giống, ms = lớn trong bao lâu, y = thu được mấy cái ----
  V.CROPS = {
    rau: { seed: 5 * K, ms: 10 * MIN, y: 3 }, nep: { seed: 8 * K, ms: 20 * MIN, y: 3 }, gung: { seed: 10 * K, ms: 30 * MIN, y: 3 },
    trai_dua: { seed: 20 * K, ms: 45 * MIN, y: 3 }, dua: { seed: 30 * K, ms: 60 * MIN, y: 3 }, dao: { seed: 150 * K, ms: 480 * MIN, y: 1 }, mai: { seed: 150 * K, ms: 480 * MIN, y: 1 },
  };
  V.HAND = { ms: 8 * 60 * MIN, gone: 3 * 24 * 60 * MIN }; // người làm: tối đa 8 giờ mỗi ngày, chủ đi quá 3 ngày thì nghỉ
  V.handShare = (c) => { const x = V.CROPS[c], all = x.y * V.item(c).v; return (all - x.seed) / 2 / all; }; // phần nông sản chủ được: nửa tiền lời
  V.readyAt = (pl) => pl.at + V.CROPS[pl.c].ms * (pl.w ? 1 - V.WATER_CUT : 1);
  V.FISH_G = { ca_ro: [80, 500], ca_chep: [300, 5000], tom: [30, 350], ca_loc: [400, 6000], ca_vang: [500, 8000], ca_nuc: [80, 500], muc: [150, 2000], ca_thu: [800, 9000], tom_hum: [300, 4000], ca_ngu: [8000, 70000] }; // cân nặng, gam
  V.kg = (g) => (g >= 1000 ? (g / 1000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + ' kg' : g + ' g');
  V.BOOK = { max: 8, len: 60, cd: 20000 }; // sổ lưu bút trước nhà
  V.FISH = [['ca_ro', 0.5], ['ca_chep', 0.3], ['tom', 0.15], ['ca_loc', 0.04], ['ca_vang', 0.01]];
  V.FISH_BIEN = [['ca_nuc', 0.5], ['muc', 0.3], ['ca_thu', 0.14], ['tom_hum', 0.05], ['ca_ngu', 0.01]]; V.BAIT_BIEN = 3 * K;
  // nhặt nhạnh ngoài trời: [mã đồ, thời gian, tỉ lệ được hai cái], thêm món hiếm
  V.HAI = { doiche: { id: 'che', ms: 12000, two: 0.25, i: '🌿', n: 'Hái chè', ing: 'Đang hái' }, baibien: { id: 'vo_so', ms: 11000, two: 0.25, rare: ['ngoc_trai', 0.008], i: '🐚', n: 'Nhặt vỏ sò', ing: 'Đang nhặt' } };
  // kho báu mỗi ngày: heat = các mốc khoảng cách từ gần tới xa
  V.KHO = { near: 2.4, cd: 2500, pay: [150 * K, 400 * K], pearl: 0.25, heat: [2.4, 7, 14, 28, 55], word: ['Lạnh ngắt', 'Lạnh', 'Hơi ấm', 'Ấm rồi', 'Nóng lắm', 'Ngay dưới chân!'] };
  V.GHE = { n: 4, cap: 10, k: 1.2, pool: ['rau', 'trai_dua', 'dua', 'trung', 'trung_vit', 'ca_loc', 'ca_tra', 'tom', 'banh', 'mut', 'nem', 'ca_kho', 'tra_sen', 'tra_xanh', 'vong_so', 'non_la', 'muc', 'ca_thu'] };
  V.QUAY = { price: 10 * K, ms: 26000, x: 10.5, y: 92, r: 5.4, cy: 6.6 }; // vòng quay ở phố đi bộ
  V.ghePrice = (id) => Math.round(V.item(id).v * V.GHE.k);
  V.gheHang = (day) => { const pool = [...V.GHE.pool], out = []; let h = 7; for (const c of 'ghe' + day) h = (h * 31 + c.charCodeAt(0)) % 1000003; while (out.length < V.GHE.n) { h = (h * 16807 + 11) % 2147483647; out.push(pool.splice(h % pool.length, 1)[0]); } return out; };
  // ---- nghề: ba bếp / xưởng, mỗi nơi làm một mẻ một lúc ----
  V.STATIONS = { bep: '🔥 Bếp củi', lo: '🍯 Lò mứt', moc: '🪚 Xưởng mộc', nghe: '🏮 Bàn thủ công' };
  V.CRAFT = {
    banh: { st: 'bep', need: { nep: 2, la: 2 }, ms: 4 * MIN }, nem: { st: 'bep', need: { trung: 2, rau: 2 }, ms: 3 * MIN }, ca_kho: { st: 'bep', need: { ca_chep: 3 }, ms: 3 * MIN }, thit_kho: { st: 'bep', need: { thit: 1, trung_vit: 2 }, ms: 4 * MIN },
    mut: { st: 'lo', need: { gung: 2 }, ms: 4 * MIN }, mut_dua: { st: 'lo', need: { trai_dua: 2 }, ms: 4 * MIN }, tra_sen: { st: 'lo', need: { sen: 5 }, ms: 3 * MIN }, tra_xanh: { st: 'lo', need: { che: 4 }, ms: 3 * MIN },
    long_den: { st: 'nghe', need: { go: 4, giay: 4 }, ms: 3 * MIN }, cau_doi: { st: 'nghe', need: { giay: 2, la: 4 }, ms: 2 * MIN }, non_la: { st: 'nghe', need: { la: 6, go: 2 }, ms: 3 * MIN }, vong_so: { st: 'nghe', need: { vo_so: 5 }, ms: 2 * MIN }, hop_qua: { st: 'nghe', need: { mut: 1, la: 2, giay: 1 }, ms: 2 * MIN },
  };
  for (const [id, f] of Object.entries(V.FURN)) if (f.go) V.CRAFT[id] = { st: 'moc', need: { go: f.go }, ms: Math.round(f.go / 8) * MIN };

  // ---- cô Năm hàng xén ở chợ quê ----
  // Nguyên liệu đắt gấp 2,5 tới 4 lần giá thương lái (v7.16 tăng cùng lúc với giá món tự làm): mua về làm bánh, đóng đồ rồi bán lại cho máy luôn lỗ (test CN2 canh chỗ này).
  V.HX = { rau: 2.5, nep: 3, gung: 2.6, trai_dua: 2.6, trung: 2.5, trung_vit: 2.5, thit: 2.5, ca_chep: 3, la: 4, go: 3, giay: 3, banh: 1.5, mut: 1.5 };
  // ---- giá thương lái: lên xuống theo ngày; một món bán càng nhiều trong ngày càng rẻ ----
  V.SWING = 0.2; // giá ngày dao động ±20%
  V.SELL_FULL = 30; V.SELL_STEP = 0.02; V.SELL_FLOOR = 0.4;
  V.dayK = (id, day) => { let h = 0; for (const c of id + day) h = (h * 31 + c.charCodeAt(0)) % 100003; return 1 + Math.round((h % 9 - 4) / 4 * V.SWING * 100) / 100; };
  V.soldK = (k) => (k < V.SELL_FULL ? 1 : Math.max(V.SELL_FLOOR, 1 - (k - V.SELL_FULL + 1) * V.SELL_STEP)); // k: đã bán bao nhiêu cái trước đó
  V.sellPrice = (id, day, sold = 0) => Math.round(V.item(id).v * V.dayK(id, day) * V.soldK(sold));
  V.sellTotal = (id, day, sold, n) => { let s = 0; for (let k = 0; k < n; k++) s += V.sellPrice(id, day, sold + k); return s; };
  // ---- nghề ở nhà ----
  V.HOME_ST = { bep: 1500 * K, lo: 1500 * K, nghe: 2000 * K };
  V.HOME_SPEED = [1, 1, 0.8, 0.65]; // nhà càng to làm càng nhanh
  V.SKILL_BONUS = 0.2; V.FIRE_WIN = 18; // mini-game đạt thì thưởng 20% giá trị mẻ
  V.PENS = {
    vit: { n: 'Chuồng vịt', i: '🦆', price: 1000 * K, feed: { rau: 3 }, ms: 20 * MIN, out: { trung_vit: 6 } },
    heo: { n: 'Chuồng heo', i: '🐖', price: 2000 * K, feed: { rau: 6, nep: 3 }, ms: 40 * MIN, out: { thit: 5 } },
    ca: { n: 'Ao cá', i: '🐟', price: 1500 * K, feed: { rau: 4 }, ms: 30 * MIN, out: { ca_tra: 8 } },
    ong: { n: 'Tổ ong', i: '🐝', price: 3000 * K, feed: {}, ms: 60 * MIN, out: { mat: 4 } },
  };
  V.QUAN = { price: 3000 * K, cap: 40, markup: 1.3, tip: 0.1, wage: 100 * K, wageMs: 60 * MIN, here: [40, 70], away: [60, 90], sells: ['banh', 'mut', 'mut_dua', 'tra_sen', 'nem', 'ca_kho', 'long_den', 'cau_doi', 'non_la', 'hop_qua'] };
  V.HAGGLE = { every: [90, 180], wait: 30, over: 1.8, cut: [0.8, 0.95], max: 1.3, qty: 3, keep: 0.4 }; // khách mặc cả ở sạp
  V.AUCTION = { ms: 10 * MIN, extra: MIN, step: 0.1, fee: 0.1, max: 12, qty: 99, start: [0.5, 2], top: 3 }; // đấu giá đồ: trả tối đa 3 lần giá trị
  V.ORDER = { count: 6, ms: 15 * MIN, perHour: 3, markup: 1.4, pool: ['banh', 'nem', 'ca_kho', 'long_den', 'cau_doi', 'non_la', 'trung', 'trung_vit', 'thit', 'ca_tra', 'mat', 'dua'] };
  V.EXTRA_CAP = 5000 * K; V.EXTRA_OVER = 0.2; // quán + đơn hàng + thưởng khéo tay: quá 5 triệu một ngày chỉ còn 20%
  V.NOI = { // nồi bánh chưng làng: góp nguyên liệu, canh lửa, chia bánh
    GOP: ['nep', 'la', 'thit'], CHO: 180000, NAU: 480000, NGHI: 300000, TOI_DA: 120, CUI_MAX: 25, NGAY: 4, LUA0: 60, TAT: .35, CUI: 9, NHO: 12, XANH: [45, 85], HE: [1.2, 2],
    KE: ['Chuyện xưa kể Lang Liêu, người con nghèo của vua Hùng, dâng bánh chưng bánh giầy mà được truyền ngôi.', 'Bánh chưng gói vuông tượng cho Đất, bánh giầy tròn trắng tượng cho Trời.', 'Lá dong rửa sạch, lau khô, mặt xanh quay vào trong thì bánh mới xanh.', 'Nồi bánh nhà phải luộc cả chục tiếng, nên đêm canh nồi là đêm cả nhà ngồi bên nhau.', 'Nước cạn thì châm thêm nước nóng, châm nước lạnh bánh dễ bị sượng.', 'Vớt bánh xong rửa qua nước lạnh rồi ép cho ráo, bánh mới chắc và để được lâu.', 'Miền Nam gói bánh tét tròn dài, cũng nếp, đậu, thịt, cắt khoanh bằng sợi lạt.', 'Con nít hay được gói riêng một cái bánh nhỏ xíu, chín trước, ăn trước.', 'Lạt buộc bánh chẻ từ ống giang, ngâm nước cho mềm rồi mới buộc.', 'Củi gộc giữ lửa lâu, ngày xưa nhà nào cũng để dành gốc tre khô cho đêm luộc bánh.'],
  };
  V.FEAST = { pool: ['banh', 'nem', 'ca_kho', 'mut', 'trung', 'thit', 'ca_tra'], goal: 40, min: 16, perHead: 2, mine: 15, /* chỉ tiêu co theo số người vào trong 24 giờ, từ min tới goal */ markup: 1.2, need: 5, bonus: 200 * K }; // mâm cỗ làng: cả chợ góp một món mỗi ngày
  // việc nhà đang chờ: mẻ đã xong, chuồng tới giờ thu, quán hết hàng (o = phần làng của người chơi)
  V.chores = (o, now) => {
    const out = [];
    for (const [st, j] of Object.entries(o.jobs || {})) if (j && j.at <= now) out.push({ key: `j:${st}:${j.at}`, text: `${V.item(j.id).n} đã làm xong` });
    for (const [id, x] of Object.entries(o.pens || {})) if (V.PENS[id] && x.at && x.at <= now) out.push({ key: `p:${id}:${x.at}`, text: `${V.PENS[id].n} tới giờ thu` });
    if (o.quan && !Object.values(o.quan.goods || {}).some((n) => n > 0)) out.push({ key: 'q', text: 'Quán hết hàng' });
    return out;
  };
  // lãi ước tính của một chuồng nếu thu đúng giờ, theo giá gốc (chưa kể giá lên xuống, bán nhiều thì rẻ)
  V.penRate = (id) => {
    const d = V.PENS[id], sum = (o) => Object.entries(o).reduce((a, [k, n]) => a + V.item(k).v * n, 0), hour = (sum(d.out) - sum(d.feed)) * 3600e3 / d.ms;
    return { hour: Math.round(hour), payback: d.price / hour };
  };
  V.SCORE = { level: 30, kind: 10, item: 1, style: 8, bo: 15, heart: 2, heartMax: 30, perDay: 5, min: 60, prize: [2000 * K, 1000 * K, 500 * K] };
  V.HX_MAX = 20; V.HX_DAY = 60; /* mỗi người mỗi ngày mua của cô tối đa 60 cái mỗi thứ, để không ai mua đi bán lại kiếm lời mãi */ V.HX_DEAL = 1.5; // mỗi lần mua tối đa 20 cái; hàng hời: mỗi ngày một món bày nhà, xưởng bán gấp 2 thì cô bán gấp 1,5, mỗi người một cái
  V.hxPrice = (id) => Math.ceil(V.item(id).v * V.HX[id] / 1000) * 1000;
  V.hxDeal = (t) => { const ids = Object.keys(V.FURN); return ids[Math.floor(Date.parse(S.vnDay(t)) / 86400000) * 5 % ids.length]; }; // 5 không chia hết số món nên lần lượt đủ mọi món
  // ---- lô đất: 2 bên chợ, mỗi bên 3 cột × 5 hàng; cột sát chợ (4 hàng trên) là mặt tiền ----
  V.LOTS = [];
  for (let r = 0; r < 5; r++) for (const [c, x] of [-29, -20, -11, 46, 55, 64].entries()) V.LOTS.push({ x, y: 1 + r * 11, front: (c === 2 || c === 3) && r < 4 });
  V.LOTS.sort((a, b) => b.front - a.front); // lô 0–7 là mặt tiền
  V.LOTS.forEach((l, i) => { l.id = i; l.name = l.front ? `Mặt tiền ${i + 1}` : `Lô ${i - 7}`; });
  V.plots = (i) => (V.LOTS[i].field ? V.PLOTS : V.LOTS[i].front ? V.FRONT_PLOTS : V.PLOTS);
  V.plotPos = (i, k) => (V.LOTS[i].field ? { x: V.LOTS[i].x + 1.5 + (k % 3), y: V.LOTS[i].y + 5.5 + Math.floor(k / 3) } : { x: V.LOTS[i].x + 6.5 + (k % 2), y: V.LOTS[i].y + 1.5 + Math.floor(k / 2) });
  V.door = (i) => ({ x: V.LOTS[i].x + 3.5, y: V.LOTS[i].y + 4.6 });
  V.gate = (i) => ({ x: V.LOTS[i].x + 3.5, y: V.LOTS[i].y + 8.5 });
  V.lotAt = (px, py) => { const x = px / T, y = py / T; return V.LOTS.findIndex((l) => x >= l.x && x < l.x + V.LOT && y >= l.y && y < l.y + V.LOT); };
  V.landValue = (i, lv, up = 0) => { let v = (V.LOTS[i].front ? V.FRONT_MIN : V.LOTS[i].bien ? V.LAND_BIEN : V.LAND) + (up ? V.LAU.price : 0); for (let k = 1; k <= lv; k++) v += V.HOUSES[k].price; return v; };
  // ---- trong nhà: mỗi lô có một căn phòng riêng ở rất xa ngoài bản đồ ----
  V.ROOM_Y = 400; V.roomX = (i) => i * 40;
  V.UP_DY = 40; // phòng trên lầu nằm thẳng hàng với phòng dưới, cách 40 ô
  V.isUp = (py) => py / T >= V.ROOM_Y + V.UP_DY / 2;
  V.room = (i, lv, up) => ({ x: V.roomX(i), y: V.ROOM_Y + (up ? V.UP_DY : 0), w: V.HOUSES[lv].w, h: V.HOUSES[lv].h });
  V.stairs = (i, lv, up) => { const r = V.room(i, lv, up); return { x: r.x + r.w - 1.5, y: r.y + 1.5 }; }; // chỗ đứng trước cầu thang, góc phải trong cùng
  V.byStairs = (i, lv, up, x, y) => { const r = V.room(i, lv, up); return x > r.x + r.w - 2.8 && y < r.y + 2; }; // chừa trống, không bày đồ
  V.roomAt = (px, py) => (py / T >= V.ROOM_Y - 2 ? Math.floor((px / T + 2) / 40) : -1);
  V.roomDoor = (i, lv) => { const r = V.room(i, lv); return { x: r.x + r.w / 2, y: r.y + r.h - 0.6 }; };
  // ---- sạp ở chợ quê ----
  // ---- khu Danh lam (v7.28): (x, y) là chỗ đứng đóng dấu ----
  V.DANH = [
    { id: 'motcot', n: 'Chùa Một Cột', o: 'Hà Nội', i: '🪷', x: 114.5, y: 23, s: 'Dựng năm 1049 đời vua Lý Thái Tông, dáng như một đoá sen vươn lên giữa hồ.' },
    { id: 'hoguom', n: 'Hồ Gươm, Tháp Rùa', o: 'Hà Nội', i: '🐢', x: 129.5, y: 17, s: 'Chuyện xưa kể vua Lê Lợi trả lại gươm báu cho rùa thần ở hồ này.' },
    { id: 'halong', n: 'Vịnh Hạ Long', o: 'Quảng Ninh', i: '⛰️', x: 151, y: 23, s: 'Gần hai nghìn hòn đảo đá, được UNESCO ghi danh di sản lần đầu năm 1994.' },
    { id: 'chuacau', n: 'Chùa Cầu', o: 'Hội An', i: '🏮', x: 114, y: 49, s: 'Cây cầu có mái từ khoảng thế kỷ 17, in trên tờ 20.000 đồng.' },
    { id: 'ngomon', n: 'Ngọ Môn', o: 'Huế', i: '🏯', x: 133, y: 50, s: 'Cổng chính phía nam Hoàng thành Huế, xây năm 1833 đời vua Minh Mạng.' },
    { id: 'benthanh', n: 'Chợ Bến Thành', o: 'Sài Gòn', i: '🕰️', x: 150.5, y: 49.5, s: 'Khánh thành năm 1914, tháp đồng hồ ở cửa Nam ai tới Sài Gòn cũng ghé.' },
    // bờ Nam (v7.55), bộ dấu thứ hai
    { id: 'phanxipang', b: 2, n: 'Phan Xi Păng', o: 'Lào Cai', i: '🏔️', x: -46, y: 101.5, s: 'Cao 3.143 mét, được gọi là nóc nhà Đông Dương.' },
    { id: 'bangioc', b: 2, n: 'Thác Bản Giốc', o: 'Cao Bằng', i: '💦', x: -26.5, y: 100.5, s: 'Thác nước nhiều tầng trên sông Quây Sơn, ngay biên giới Việt Trung.' },
    { id: 'landmark', b: 2, n: 'Landmark 81', o: 'Sài Gòn', i: '🏙️', x: 36.5, y: 95.5, s: 'Toà nhà 81 tầng cao hơn 460 mét bên sông Sài Gòn, hoàn thành năm 2018.' },
    { id: 'cairang', b: 2, n: 'Chợ nổi Cái Răng', o: 'Cần Thơ', i: '🛶', x: 60, y: 102, s: 'Ghe bán gì thì treo món đó lên cây bẹo cho khách nhìn từ xa.' },
    { id: 'cauvang', b: 2, n: 'Cầu Vàng', o: 'Đà Nẵng', i: '🙌', x: 119, y: 101.5, s: 'Cây cầu trên Bà Nà mở cửa năm 2018, có đôi bàn tay khổng lồ nâng đỡ.' },
    { id: 'thapcham', b: 2, n: 'Tháp Bà Ponagar', o: 'Nha Trang', i: '🛕', x: 146, y: 98, s: 'Cụm đền tháp gạch của người Chăm, dựng từ khoảng thế kỷ 8 tới 13.' },
    { id: 'phongnha', b: 2, n: 'Động Phong Nha', o: 'Quảng Bình', i: '🦇', x: -46, y: 118, s: 'Phong Nha - Kẻ Bàng là di sản thiên nhiên thế giới từ năm 2003.' },
    { id: 'muine', b: 2, n: 'Đồi cát Mũi Né', o: 'Bình Thuận', i: '🏜️', x: -18, y: 114, s: 'Gió thổi làm đồi cát đổi hình liên tục nên còn gọi là đồi cát bay.' },
    { id: 'dalat', b: 2, n: 'Ga Đà Lạt', o: 'Lâm Đồng', i: '🚂', x: 124, y: 117.5, s: 'Nhà ga ba mái nhọn gợi dáng núi Lang Biang, khánh thành năm 1938.' },
    { id: 'camau', b: 2, n: 'Mũi Cà Mau', o: 'Cà Mau', i: '⛵', x: 150, y: 127.5, s: 'Điểm cực nam trên đất liền, có biểu tượng hình con thuyền căng buồm.' },
  ];
  V.DANH.push( // vùng cao phía tây (v7.74), bộ dấu thứ ba
    { id: 'mucangchai', b: 3, n: 'Ruộng bậc thang Mù Cang Chải', o: 'Tây Bắc', i: '🌾', x: -106.5, y: 28.6, s: 'Ruộng xếp tầng trên sườn núi của người Mông, được xếp hạng danh thắng quốc gia năm 2007.' },
    { id: 'lungcu', b: 3, n: 'Cột cờ Lũng Cú', o: 'Cao nguyên đá Đồng Văn', i: '🚩', x: -76, y: 28.6, s: 'Lá cờ trên đỉnh rộng 54 mét vuông, tượng trưng cho 54 dân tộc anh em.' },
    { id: 'nharong', b: 3, n: 'Nhà rông', o: 'Tây Nguyên', i: '🛖', x: -106.5, y: 49.5, s: 'Nhà chung của buôn làng. Không gian văn hoá cồng chiêng Tây Nguyên được UNESCO ghi danh năm 2005.' },
    { id: 'banlac', b: 3, n: 'Bản nhà sàn Mai Châu', o: 'Tây Bắc', i: '🏘️', x: -75, y: 48.5, s: 'Bản của người Thái trắng, khách tới được mời cơm lam, xem múa xoè.' },
    // miền di sản phía tây nam (v7.89), bộ dấu thứ tư
    { id: 'denhung', b: 4, n: 'Đền Hùng', o: 'Phú Thọ', i: '⛩️', x: -106.5, y: 102.6, s: 'Nơi thờ các vua Hùng trên núi Nghĩa Lĩnh. Giỗ Tổ là mùng 10 tháng 3 âm lịch.' },
    { id: 'trangan', b: 4, n: 'Tràng An', o: 'Ninh Bình', i: '🛶', x: -73, y: 101.4, s: 'Núi đá vôi, hang nước và đền chùa, là di sản hỗn hợp đầu tiên của Việt Nam, UNESCO ghi danh năm 2014.' },
    { id: 'myson', b: 4, n: 'Thánh địa Mỹ Sơn', o: 'Quảng Nam', i: '🧱', x: -106.5, y: 117.4, s: 'Quần thể đền tháp gạch của vương quốc Chăm Pa, di sản thế giới từ năm 1999.' },
    { id: 'dadia', b: 4, n: 'Gành Đá Đĩa', o: 'Phú Yên', i: '🪨', x: -81, y: 126.2, s: 'Hàng vạn cột đá bazan nhiều cạnh xếp khít bên biển, hình thành khi dung nham gặp nước lạnh.' },
  );
  V.DANH.push( // biển đảo (v8.21), bộ dấu thứ năm
    { id: 'phuquoc', b: 5, n: 'Phú Quốc', o: 'Vịnh Thái Lan', i: '🏝️', x: 20.5, y: 154.5, s: 'Đảo lớn nhất Việt Nam, nổi tiếng nước mắm nhà thùng, hồ tiêu và ngôi đền Dinh Cậu trên mỏm đá.' },
    { id: 'condao', b: 5, n: 'Côn Đảo', o: 'Biển phía Nam', i: '🐢', x: 73, y: 158.5, s: 'Mùa hè rùa biển bơi về bãi cát đẻ trứng, kiểm lâm gom trứng về hồ ấp rồi thả rùa con ra biển.' },
    { id: 'lyson', b: 5, n: 'Lý Sơn', o: 'Quảng Ngãi', i: '🧄', x: 103, y: 169, s: 'Đảo sinh ra từ núi lửa, nổi tiếng ruộng tỏi trên cát trắng và Cổng Tò Vò bằng đá nham thạch.' },
    { id: 'coto', b: 5, n: 'Cô Tô', o: 'Quảng Ninh', i: '🗼', x: 131.5, y: 158, s: 'Leo lên ngọn hải đăng trên đồi là thấy trọn quần đảo Cô Tô giữa vịnh Bắc Bộ.' },
  );
  V.BO = { 1: ['khu Danh lam', 'all'], 2: ['bờ Nam', 'all2'], 3: ['vùng cao', 'all3'], 4: ['miền di sản', 'all4'], 5: ['biển đảo', 'all5'] }; // tên từng bộ dấu và phần thưởng khi đủ bộ
  V.danhAt = (px, py) => V.DANH.find((d) => Math.hypot(px / T - d.x, py / T - d.y) < V.TRIP.near) || null;
  V.SPOTS = []; for (const y of [57.5, 61.5]) for (let i = 0; i < 6; i++) V.SPOTS.push({ x: 4.5 + i * 4, y });

  const tz = (x, y, w, h, label) => ({ x: x * T, y: y * T, w: w * T, h: h * T, label });
  Object.assign(S.ZONES, {
    choque: tz(2, 56, 25, 7, 'CHỢ QUÊ'), nhalang: tz(29, 56, 12, 7, 'NHÀ LÀNG'), xuong: tz(47, 56, 15, 7, 'XƯỞNG NGHỀ'),
    rung: tz(-29, 56, 26, 7, 'RỪNG TRE'), ben: tz(-29, 64.5, 102, 5.9, 'BẾN SÔNG'),
    hosen: tz(86, 13, 8, 19, 'HỒ SEN'), chua: tz(84, 42, 12, 6, 'CHÙA LÀNG'),
    doiche: tz(-18, 82, 14, 20, 'ĐỒI CHÈ'), duquay: tz(6, 95, 9, 5, 'VÒNG QUAY'), chonoi: tz(64, 98, 10, 5, 'CHỢ NỔI'),
    baibien: tz(-60, 124, 218, 5, 'BÃI BIỂN'), bien: tz(-60, 129, 218, 9, 'CÂU CÁ BIỂN'),
  });

  // ---- lưới ô của làng ----
  const W = V.X1 - V.X0, H = V.Y1 - V.Y0, G = V.GRID = [];
  for (let y = 0; y < H; y++) { G.push([]); for (let x = 0; x < W; x++) G[y].push(x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : '.'); }
  const fill = (x, y, w, h, ch) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (G[j - V.Y0] && G[j - V.Y0][i - V.X0] !== undefined) G[j - V.Y0][i - V.X0] = ch; };
  for (let r = 0; r < 5; r++) { fill(-29, 10 + r * 11, 29, 2, ','); fill(44, 10 + r * 11, 29, 2, ','); }
  fill(-2, 1, 2, 63, ','); fill(44, 1, 2, 63, ',');
  fill(-29, 54, 102, 2, ','); fill(-29, 63, 102, 1, ','); fill(27, 56, 2, 7, ','); fill(15, 53, 3, 1, ',');
  for (const l of V.LOTS) fill(l.x, l.y, 9, 9, 'o');
  fill(2, 56, 25, 7, ',');            // sân chợ quê
  fill(30, 59, 10, 4, ','); fill(31, 56, 8, 3, 'S'); fill(30, 61, 2, 1, 'S'); // nhà làng, nồi bánh chưng ở góc sân
  fill(48, 59, 13, 4, ','); fill(49, 56, 11, 3, 'S'); // xưởng nghề
  for (const p of V.SPOTS) fill(p.x - 1.5, p.y - 0.5, 3, 1, 'x');
  fill(V.X0 + 1, 66, W - 2, 8, 'w');  // sông
  V.DOCKS = [-16, 8, 21, 34, 53]; for (const x of V.DOCKS) fill(x, 64, 2, 6, 'b');
  // rừng tre + cây hai bên bờ
  V.TREES = [];
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 44; k++) { const x = -28 + Math.floor(rnd() * 24), y = 56 + Math.floor(rnd() * 7); if (G[y][x - V.X0] === '.' && (x + y) % 2) { fill(x, y, 1, 1, 'g'); V.TREES.push({ x, y, k: 'tre' }); } }
  for (let x = -28; x < 72; x += 4) for (const y of [65, 75]) { const xx = x + Math.floor(rnd() * 3); if (y === 65 && (rnd() < 0.55 || V.DOCKS.some((d) => Math.abs(d - xx) < 3))) continue; fill(xx, y, 1, 1, 't'); V.TREES.push({ x: xx, y, k: rnd() < 0.5 ? 'dua' : 'cay' }); }
  for (const [x, y] of [[42, 58], [42, 61], [64, 57], [67, 60], [70, 57], [71, 61], [65, 61], [0, 57], [0, 61]]) { fill(x, y, 1, 1, 't'); V.TREES.push({ x, y, k: 'cay' }); }

  // ---- vùng ngoại ô (v7.14): tây là đồng lúa, đông là hồ sen và chùa làng, có đường vòng cho xe chạy ----
  for (const x of [-60, -34, 76, 102]) fill(x, 1, 2, 63, ',');
  for (const [x, w] of [[-60, 28], [76, 28]]) { for (const y of [1, 32, 54]) fill(x, y, w, 2, ','); fill(x, 63, w, 1, ','); }
  for (const y of [10, 21, 32, 43, 54]) { fill(-32, y, 3, 2, ','); fill(73, y, 3, 2, ','); } fill(-32, 63, 3, 1, ','); fill(73, 63, 3, 1, ',');
  for (const [y, h] of [[4, 8], [13, 8], [22, 9], [35, 8], [44, 9]]) for (const x of [-57, -46]) { // ruộng, bờ ruộng ở giữa; mỗi thửa chừa một góc cho người thuê trồng (nối tiếp sau 30 lô đất, đừng đổi thứ tự vì dữ liệu lưu theo số)
    fill(x, y, 10, h, 'u'); fill(x, y + 5, 5, 3, '.'); V.LOTS.push({ x, y, front: false, field: true, id: V.LOTS.length, name: `Ruộng ${V.LOTS.length - 29}` });
  }
  for (let y = 5; y < 31; y++) for (let x = 78; x < 102; x++) { const a = Math.hypot((x - 89.5) / 10.5, (y - 17) / 11.5); if (a < 1 && Math.hypot(x - 89.5, y - 16.5) > 3.6) fill(x, y, 1, 1, 'w'); }
  fill(89, 19, 2, 11, 'b'); fill(89, 30, 2, 2, ','); // cầu gỗ ra đình giữa hồ
  fill(85, 37, 10, 5, 'S'); fill(84, 42, 12, 6, ','); fill(89, 48, 2, 6, ','); // chùa làng
  V.PROPS = []; const prop = (x, y, k) => { fill(x, y, 1, 1, 't'); V.PROPS.push({ x, y, k }); };
  for (const [x, y] of [[-52, 8], [-42, 16], [-51, 26], [-41, 38], [-52, 48]]) prop(x, y, 'bunhin');
  for (const [x, y] of [[-55, 58], [-49, 60], [-41, 57]]) prop(x, y, 'trau'); for (const [x, y] of [[-45, 60], [-38, 60], [-52, 57]]) prop(x, y, 'rom');
  for (const x of [86, 93]) prop(x, 44, 'luhuong');
  const wood = (x, y, k) => { if (G[y][x - V.X0] === '.') { fill(x, y, 1, 1, 't'); V.TREES.push({ x, y, k }); } };
  for (let y = 36; y < 53; y += 4) for (const x of [79, 82, 97, 100]) wood(x, y + (x % 2), rnd() < 0.3 ? 'dua' : 'cay');
  for (let k = 0; k < 14; k++) { wood(79 + Math.floor(rnd() * 22), 57 + Math.floor(rnd() * 5), 'cay'); wood(-61, 3 + k * 4, 'dua'); wood(104, 3 + k * 4, 'dua'); }
  for (let x = -58; x < 103; x += 4) if (x < -30 || x > 73) wood(x, 75, rnd() < 0.5 ? 'dua' : 'cay');
  for (const [x, y] of [[79, 5], [80, 28], [99, 5], [100, 28]]) wood(x, y, 'cay');

  // ---- khu Danh lam phía đông: ba nơi phía bắc, ba nơi phía nam, đường bàn cờ ----
  for (const y of [1, 32, 54]) fill(104, y, 55, 2, ','); for (const x of [123, 141]) fill(x, 1, 2, 55, ','); fill(157, 1, 2, 55, ',');
  fill(109, 11, 11, 10, 'w'); fill(113, 21, 3, 11, ','); // Một Cột
  const lake = (cx, cy, rx, ry) => { for (let y = 3; y < 32; y++) for (let x = 125; x < 157; x++) if (Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) < 1) fill(x, y, 1, 1, 'w'); };
  lake(133, 15, 7.6, 10.6); fill(128, 15, 3, 3, '.'); fill(129, 18, 1, 8, 'b'); fill(128, 25, 3, 7, ','); // Hồ Gươm: cầu đỏ ra đảo nhỏ
  lake(150, 15.5, 6.8, 12); fill(150, 21, 2, 7, 'b'); fill(150, 28, 2, 4, ','); // Hạ Long
  fill(112, 36, 5, 18, 'w'); fill(104, 48, 19, 2, ','); fill(111, 48, 7, 2, 'b'); for (const x of [106, 118]) fill(x, 40, 4, 3, 'S'); // Chùa Cầu, phố cổ
  fill(126, 43, 15, 4, 'S'); fill(132, 34, 3, 20, ','); fill(128, 47, 11, 4, ','); for (const x of [126, 138]) fill(x, 47, 2, 3, 'S'); // Ngọ Môn có lối đi giữa
  fill(143, 42, 14, 5, 'S'); fill(145, 47, 11, 7, ','); // Bến Thành
  for (const [x, y] of [[107, 5], [111, 6], [117, 5], [121, 8], [107, 26], [120, 27], [110, 28], [126, 29], [139, 28], [143, 29], [156, 28], [126, 5], [139, 5], [143, 5], [107, 37], [120, 37], [126, 38], [139, 38], [128, 36], [137, 36], [144, 37], [155, 37], [150, 36], [106, 52], [120, 52], [127, 52], [139, 52]]) wood(x, y, 'cay');
  for (let k = 0; k < 26; k++) wood(106 + Math.floor(rnd() * 52), 57 + Math.floor(rnd() * 7), rnd() < 0.4 ? 'dua' : 'cay');
  for (let x = 107; x < 158; x += 4) wood(x, 75, rnd() < 0.5 ? 'dua' : 'cay');

  // ---- bờ Nam (v7.55): qua sông bằng ba cây cầu; bắc là núi, phố, chợ nổi, cầu Vàng; nam là hang động, đồi cát, xóm biển, Đà Lạt; dưới cùng là bãi biển ----
  V.CAU = [{ x: -2, w: 2, k: 'khi', n: 'Cầu Khỉ' }, { x: 43, w: 4, k: 'rong', n: 'Cầu Rồng' }, { x: 102, w: 2, k: 'trangtien', n: 'Cầu Trường Tiền' }];
  for (const c of V.CAU) { fill(c.x, 64, c.w, 14, 'b'); V.TREES = V.TREES.filter((t) => t.y < 64 || t.x < c.x - 1 || t.x > c.x + c.w); fill(c.x - 1, 64, 1, 2, '.'); fill(c.x + c.w, 64, 1, 2, '.'); fill(c.x - 1, 74, 1, 3, '.'); fill(c.x + c.w, 74, 1, 3, '.'); }
  for (const y of [78, 104, 122]) fill(-60, y, 219, 2, ',');
  for (const x of [-60, -2, 44, 102, 157]) fill(x, 78, 2, 46, ',');
  const oval = (cx, cy, rx, ry, ch) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) < 1) fill(x, y, 1, 1, ch); };
  oval(-46, 90, 10.5, 8.5, 'S'); fill(-47, 98, 2, 6, ','); // Phan Xi Păng
  fill(-33, 82, 13, 5, 'S'); oval(-26.5, 91.5, 7, 6, 'w'); fill(-27, 98, 2, 6, ','); // Bản Giốc
  fill(-18, 82, 14, 20, 'n'); // đồi chè
  fill(18, 80, 8, 24, 'q'); fill(3, 88, 14, 1, 'q'); fill(6, 95, 9, 5, 'q'); fill(8, 91, 5, 2, 'S'); fill(15, 96, 3, 2, 'q'); fill(26, 94, 14, 3, 'q'); fill(34, 85, 6, 6, 'S'); fill(28, 80, 4, 12, 'S'); fill(12, 80, 4, 7, 'S'); // phố đi bộ, vòng quay, Landmark
  oval(74, 90, 22, 8.4, 'w'); fill(68, 91, 2, 13, 'b'); fill(64, 98, 10, 5, 'b'); fill(80, 97, 2, 7, 'b'); fill(59, 101, 2, 3, ','); // chợ nổi
  fill(108, 88, 22, 2, 'b'); fill(108, 90, 2, 14, ','); fill(128, 90, 2, 14, ','); fill(110, 99, 18, 2, ','); fill(112, 92, 14, 4, 'S'); // cầu Vàng
  for (const [x, y, w, h] of [[139, 88, 4, 4], [145, 85, 5, 5], [152, 88, 3, 4]]) fill(x, y, w, h, 'S'); fill(138, 92, 18, 5, 'q'); fill(145, 97, 2, 7, ','); // tháp Chăm
  oval(-46, 111, 9.5, 4.8, 'S'); fill(-47, 116, 2, 6, ','); fill(-34, 107, 30, 14, 's'); oval(-27, 111, 5.2, 2.6, 'S'); oval(-10.5, 111, 4.6, 2.6, 'S'); // Phong Nha, Mũi Né
  for (const x of [3, 13, 23, 33, 48, 58, 68, 78, 88]) { fill(x, 108, 9, 9, 'o'); V.LOTS.push({ x, y: 108, front: false, bien: true, id: V.LOTS.length, name: `Nhà biển ${V.LOTS.length - 39}` }); } // nối sau 40 lô cũ, đừng đổi thứ tự
  fill(1, 117, 42, 1, ','); fill(47, 117, 54, 1, ',');
  fill(117, 109, 14, 5, 'S'); fill(116, 114, 16, 3, 'q'); fill(105, 111, 10, 2, 'S'); fill(123, 117, 2, 5, ','); oval(146, 113, 7.5, 5, 'w'); // Đà Lạt
  fill(-61, 124, 220, 7, 's'); fill(-61, V.BIEN_Y, 220, V.Y1 - V.BIEN_Y - 1, 'w'); V.PIERS = [20, 72, 128]; for (const x of V.PIERS) fill(x, 129, 2, 8, 'b'); fill(149, 124, 3, 2, 'S'); // biển, cầu tàu, mốc Cà Mau
  for (const [x, y] of [[-57, 82], [-57, 100], [-35, 101], [-37, 81], [4, 82], [14, 82], [30, 81], [41, 82], [30, 101], [41, 101], [2, 101], [49, 82], [50, 100], [98, 82], [97, 99], [92, 101], [86, 101], [106, 82], [133, 82], [133, 100], [137, 83], [155, 83], [155, 100], [-57, 108], [-36, 120], [-35, 108]]) wood(x, y, 'cay');
  for (let k = 0; k < 46; k++) wood(105 + Math.floor(rnd() * 51), 106 + Math.floor(rnd() * 15), 'thong');
  for (let k = 0; k < 16; k++) { wood(-56 + Math.floor(rnd() * 20), 81 + Math.floor(rnd() * 21), 'thong'); wood(90 + Math.floor(rnd() * 11), 81 + Math.floor(rnd() * 21), 'dua'); }
  for (let x = -58; x < 157; x += 6) { const y = 124 + Math.floor(rnd() * 2); if (V.DANH.every((d) => Math.hypot(d.x - x, d.y - y) > 3)) { fill(x, y, 1, 1, 't'); V.TREES.push({ x, y, k: 'dua' }); } }
  // ---- vùng cao phía tây (v7.74): ruộng bậc thang, Lũng Cú, nhà rông, bản nhà sàn; qua sông là rừng thông ----
  for (const y of [1, 32, 54]) fill(-122, y, 62, 2, ','); for (const x of [-122, -92]) fill(x, 1, 2, 63, ','); fill(-122, 63, 62, 1, ',');
  oval(-106.5, 15, 12.4, 10.4, 'S'); fill(-108, 26, 3, 6, ',');
  fill(-89, 21, 27, 10, 'h'); oval(-76, 13, 8, 6.4, 'S'); fill(-77, 19, 2, 13, ','); fill(-79, 27, 6, 3, ',');
  fill(-111, 36, 9, 7, 'S'); fill(-115, 43, 17, 9, ','); fill(-107, 52, 2, 2, ','); fill(-114, 45, 5, 1, 'S'); fill(-102, 46, 2, 2, 'S'); fill(-105, 48, 2, 1, 'S');
  for (const [x, y] of [[-87, 37], [-78, 36], [-69, 38]]) fill(x, y, 6, 5, 'S'); fill(-89, 43, 27, 3, ','); fill(-77, 45, 4, 9, ','); fill(-80, 46, 1, 1, 'S'); oval(-66.5, 50, 3.8, 2.7, 'w');
  fill(-122, 78, 62, 2, ','); fill(-122, 104, 62, 2, ','); fill(-122, 122, 62, 2, ','); fill(V.X0 + 1, 124, 63, 7, 's'); fill(V.X0 + 1, V.BIEN_Y, 63, V.Y1 - V.BIEN_Y - 1, 'w');
  // ---- miền di sản (v7.89): Đền Hùng, Tràng An, Mỹ Sơn, Gành Đá Đĩa ----
  // ---- biển đảo (v8.21): bốn đảo ngoài khơi, đi cầu gỗ từ ba cầu tàu ra; hình ở dao3d.js ----
  for (const [x, y, w, h] of [[20, 137, 2, 9], [72, 137, 2, 12], [128, 137, 2, 12], [34, 154, 28, 2], [84, 157, 38, 2], [102, 159, 2, 3]]) fill(x, y, w, h, 'b');
  V.DAO = [{ x: 21, y: 152, rx: 15, ry: 8 }, { x: 73, y: 155, rx: 13, ry: 8 }, { x: 103, y: 166.5, rx: 12, ry: 8 }, { x: 132, y: 155, rx: 12, ry: 8 }]; for (const d of V.DAO) oval(d.x, d.y, d.rx, d.ry, 's');
  fill(10, 146, 6, 5, 'S'); fill(25, 146, 8, 4, 'S'); fill(28, 156, 2, 2, 'S'); // Dinh Cậu, nhà thùng nước mắm, trụ cáp treo
  fill(63, 150, 7, 5, 'S'); fill(76, 151, 6, 4, 'S'); fill(94, 162, 7, 6, 'S'); fill(105, 163, 2, 2, 'S'); fill(110, 163, 2, 2, 'S'); // núi Côn Đảo, bãi ấp trứng rùa, ruộng tỏi, Cổng Tò Vò
  fill(122, 150, 6, 6, 'S'); fill(134, 150, 6, 3, 'S'); // hải đăng, nhà dân
  for (const [x, y] of [[8, 153], [12, 156], [17, 158], [25, 158], [32, 152], [24, 145], [62, 157], [66, 160], [78, 161], [83, 154], [93, 170], [98, 172], [108, 172], [112, 168], [122, 158], [126, 161], [137, 160], [142, 155]]) { fill(x, y, 1, 1, 't'); V.TREES.push({ x, y, k: 'dua' }); }
  fill(-92, 80, 2, 42, ','); oval(-106.5, 89.5, 11, 10.4, 'S'); fill(-114, 101, 15, 3, ','); fill(-110, 101, 2, 1, 'S'); fill(-105, 101, 2, 1, 'S'); fill(-108, 106, 3, 1, ',');
  oval(-76, 90.5, 12, 8.4, 'w'); fill(-84, 100, 17, 4, ','); fill(-77, 97, 2, 3, ',');
  fill(-113, 108, 13, 7, 'S'); fill(-114, 115, 15, 7, ','); fill(-114, 106, 1, 9, ','); fill(-90, 117, 18, 7, 'S'); fill(-93, 125, 6, 6, 'S'); fill(-75, 125, 6, 6, 'S');
  for (const [x, y] of [[-119, 5], [-95, 5], [-119, 27], [-96, 28], [-112, 29], [-100, 30], [-88, 4], [-64, 4], [-87, 9], [-65, 10], [-118, 36], [-96, 36], [-118, 49], [-96, 50], [-89, 35], [-70, 35], [-63, 44], [-88, 49], [-83, 50], [-72, 51]]) wood(x, y, 'dao');
  for (let k = 0; k < 70; k++) { const x = -120 + Math.floor(rnd() * 58), y = 56 + Math.floor(rnd() * 6), t = rnd() < 0.35 ? 'dao' : 'thong'; if (!((x > -118 && x < -95) || (x > -82 && x < -66))) wood(x, y, t); } // chừa trống trước sân nhà rông và bản cho khỏi che mắt
  for (let k = 0; k < 150; k++) { const x = -121 + Math.floor(rnd() * 59), y = 81 + Math.floor(rnd() * 40); if (y < 100 || (y > 108 && x > -98 && x < -91) || (y > 112 && x > -91 && x < -74) || (y > 100 && x > -74 && x < -62 && y !== 103 && y !== 102 && y > 107)) wood(x, y, 'thong'); }
  // ô nào đi bộ tới được (kho báu chỉ chôn ở đó); tính một lần khi cần
  let reachSet = null; V.reach = (x, y) => { if (!reachSet) { reachSet = new Set(); const st = [[20, V.NAM_Y]]; while (st.length) { const [a, b] = st.pop(), k = a * 1000 + b; if (b < V.NAM_Y || reachSet.has(k) || S.solidAt(a * T + 8, b * T + 8)) continue; reachSet.add(k); st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } } return reachSet.has(x * 1000 + y); };

  // ---- mở cổng từ chợ ra làng ----
  const M = S.GRID;
  for (const y of [15, 16, 27, 28, 39, 40]) { M[y][0] = ','; M[y][S.MAP_W - 1] = ','; }
  for (let y = 41; y < S.MAP_H; y++) M[y][16] = ','; M[S.MAP_H - 1][15] = M[S.MAP_H - 1][17] = ',';
  V.GATES = [[0, 15], [0, 27], [0, 39], [43, 15], [43, 27], [43, 39]];
  S.tile = (x, y) => (x >= 0 && y >= 0 && x < S.MAP_W && y < S.MAP_H ? M[y][x] : (G[y - V.Y0] || [])[x - V.X0] || '#');

  const oldSolid = S.solidAt, SOLID = new Set(['#', 'S', 'w', 't', 'g', 'x']);
  V.ups = V.LOTS.map(() => 0); // lô nào nhà đã có lầu
  V.levels = V.LOTS.map(() => 0); // cấp nhà hiện tại của từng lô, để biết chỗ nào đi qua được
  S.solidAt = (px, py) => {
    const x = Math.floor(px / T), y = Math.floor(py / T);
    if (y >= V.ROOM_Y - 2) { const i = V.roomAt(px, py), lv = V.levels[i]; if (!lv) return false; const r = V.room(i, lv, V.isUp(py)), a = px / T, b = py / T; return (V.ups[i] && a > r.x + r.w - 2.55 && b < r.y + 1.1) || a < r.x + 0.2 || a > r.x + r.w - 0.2 || b < r.y + 0.35 || b > r.y + r.h - 0.15; }
    if (x >= 0 && y >= 0 && x < S.MAP_W && y < S.MAP_H) return oldSolid(px, py);
    const ch = S.tile(x, y); if (SOLID.has(ch)) return true;
    if (ch === 'o') { const i = V.lotAt(px, py), l = V.LOTS[i]; if (V.levels[i] && x >= l.x + 1 && x < l.x + 6 && y >= l.y + 1 && y < l.y + 4) return true; }
    return false;
  };
  V.SPOT_GO = { dao: { x: 21, y: 147.5, n: '🏝️ Biển đảo' }, cho: { x: S.SPAWN.x / T, y: S.SPAWN.y / T, n: '🏮 Chợ Tết' }, banca: { x: 40, y: 48.6, n: '🐟 Sạp bắn cá' }, choque: { x: 14.5, y: 59.4, n: '🧺 Chợ quê' }, nhalang: { x: 32.8, y: 61.6, n: '🏛️ Nhà làng' }, xuong: { x: 54, y: 60.5, n: '🔨 Xưởng nghề' }, rung: { x: -8, y: 60.5, n: '🎋 Rừng tre' }, ben: { x: 21.9, y: 65, n: '🎣 Bến sông' }, dong: { x: -33, y: 33, n: '🌾 Đồng lúa' }, hosen: { x: 90, y: 31.4, n: '🪷 Hồ sen' }, chua: { x: 90, y: 45.5, n: '🛕 Chùa làng' }, pho: { x: 22, y: 100, n: '🎡 Phố đi bộ' }, doiche: { x: -11, y: 101.5, n: '🌿 Đồi chè' }, chonoi: { x: 68.8, y: 100.5, n: '🛶 Chợ nổi' }, cauvang: { x: 119, y: 103, n: '🙌 Cầu Vàng' }, dalat: { x: 124, y: 119, n: '🌲 Đà Lạt' }, baibien: { x: 21, y: 126.5, n: '🏖️ Bãi biển' }, danhlam: { x: 114, y: 33, n: '🏯 Danh lam' }, bacthang: { x: -104.5, y: 30.5, n: '🌾 Ruộng bậc thang' }, lungcu: { x: -73.5, y: 28.6, n: '🚩 Lũng Cú' }, nharong: { x: -104, y: 51, n: '🛖 Nhà rông' }, banlac: { x: -72.6, y: 47, n: '🏘️ Bản nhà sàn' }, denhung: { x: -104, y: 103, n: '⛩️ Đền Hùng' }, trangan: { x: -76, y: 102, n: '🛶 Tràng An' }, myson: { x: -104, y: 118.4, n: '🧱 Mỹ Sơn' }, dadia: { x: -78.6, y: 127, n: '🪨 Gành Đá Đĩa' } };

  Object.assign(S.QUESTS, {
    keo_co: { txt: 'Thắng {n} trận kéo co ở bãi biển', goal: 1, reward: 60 * K },
    gap: { txt: 'Chơi máy gắp thú bông một lượt', goal: 1, reward: 40 * K },
    cho_ca: { txt: 'Cho cá trong hồ cá cảnh ăn', goal: 1, reward: 40 * K },
    lai_do: { txt: 'Chèo đò Tràng An được 60 điểm trở lên', goal: 1, reward: 60 * K },
    nhay_sap: { txt: 'Nhảy sạp được 70 điểm trở lên ở bản nhà sàn', goal: 1, reward: 60 * K },
    nem_con: { txt: 'Ném {n} quả còn qua vòng ở bản nhà sàn', goal: 2, reward: 60 * K },
    cong: { txt: 'Nhớ đúng {n} nhịp cồng ở nhà rông', goal: 4, reward: 60 * K },
    nieu: { txt: 'Đập trúng {n} cái niêu ở Vui hội', goal: 2, reward: 60 * K },
    thiep: { txt: 'Gửi {n} tấm thiệp Tết', goal: 2, reward: 60 * K }, noi: { txt: 'Góp vào {n} nồi bánh chưng ở Nhà làng', goal: 1, reward: 80 * K }, gc_win: { txt: 'Gà chiến thắng {n} trận', goal: 3, reward: 100 * K },
    fish: { txt: 'Câu {n} con cá ở bến sông', goal: 5, reward: 70 * K },
    craft: { txt: 'Làm {n} món ở xưởng nghề', goal: 3, reward: 100 * K },
    sen: { txt: 'Hái sen {n} lần ở đình giữa hồ', goal: 5, reward: 70 * K },
    nam: { txt: 'Hái chè, nhặt vỏ sò {n} lần ở bờ Nam', goal: 5, reward: 70 * K },
    ghe: { txt: 'Bán hàng cho ghe ở chợ nổi {n} lần', goal: 2, reward: 70 * K },
    tour: { txt: 'Đóng dấu {n} danh thắng', goal: 3, reward: 70 * K },
    chop: { txt: 'Kiếm củi, hái lá {n} lần trong rừng', goal: 5, reward: 70 * K },
  });
  Object.assign(S.ACHIEVEMENTS, {
    an_cu: { name: 'An cư lạc nghiệp', desc: 'Xây được căn nhà đầu tiên' }, phu_ong: { name: 'Phú ông', desc: 'Có một căn biệt phủ' },
    nong_dan: { name: 'Lão nông', desc: 'Thu hoạch 200 nông sản' }, can_thu: { name: 'Cần thủ', desc: 'Câu 100 con cá' },
    ca_than: { name: 'Cá chép hoá rồng', desc: 'Câu được cá chép vàng' }, nghe_nhan: { name: 'Nghệ nhân', desc: 'Làm 50 món ở xưởng' },
    chu_trai: { name: 'Chủ trại', desc: 'Thu chuồng 30 lần' }, chu_quan: { name: 'Chủ quán', desc: 'Mở quán trước nhà' }, dau_bep: { name: 'Đôi tay vàng', desc: 'Làm khéo 10 mẻ' },
    giao_hang: { name: 'Mối ruột', desc: 'Giao 20 đơn đặt hàng' }, gop_co: { name: 'Tấm lòng làng', desc: 'Góp 50 món vào mâm cỗ' }, gia_nhanh: { name: 'Tay đấu giá', desc: 'Thắng 5 phiên đấu giá đồ' },
    ra_khoi: { name: 'Ra khơi', desc: 'Đóng dấu đủ bốn đảo ngoài biển' }, phuot: { name: 'Phượt thủ', desc: 'Đóng dấu đủ khu Danh lam' }, xuyen_viet: { name: 'Xuyên Việt', desc: 'Đóng dấu mọi danh thắng hai bờ sông' }, leo_nui: { name: 'Người miền cao', desc: 'Đóng dấu đủ bốn nơi ở vùng cao' }, ve_nguon: { name: 'Về nguồn', desc: 'Đóng dấu đủ bốn nơi ở miền di sản' }, tho_san: { name: 'Thợ săn kho báu', desc: 'Đào được 5 kho báu ở bờ Nam' }, ngu_phu: { name: 'Ngư phủ', desc: 'Câu đủ 5 loài cá biển' }, tai_xe: { name: 'Bác tài', desc: 'Chở 30 lượt khách' }, tam_an: { name: 'Tâm an', desc: 'Thắp hương ở chùa làng 7 ngày' },
    tieu_thuong: { name: 'Tiểu thương', desc: 'Bán 50 món ở sạp' }, hang_xom: { name: 'Hàng xóm tốt', desc: 'Tưới cây hộ 30 lần' },
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(this);
