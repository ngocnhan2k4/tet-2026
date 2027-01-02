# Chợ Tết — Game Bible

Cập nhật: 26/12/2026 (v7.28) · Bản online: https://claude.ai/artifact/7sFAidZjCFcNacoDkQmyPL

> File này và doc online phải có cùng nội dung. Mỗi lần thêm tính năng: chạy `node test.js`, rồi cập nhật cả hai. Từ v5.0 tới v6.3 mới chỉ cập nhật ở file này, doc online vẫn là v4.0.

## Hướng đi

Chợ Tết là party game Tết 3D nhiều người, mở bằng trình duyệt trên laptop hoặc điện thoại cầm ngang: chạy LAN ở cổng 3979 hoặc trên AWS Lightsail. Chợ mở liên tục: không có host, không có đồng hồ ván, không có vòng quay phạt. Mỗi người có tài khoản riêng (tên đăng nhập + mật khẩu); tiền tính bằng đồng Việt Nam và được lưu ở MongoDB ngay mỗi lần thay đổi, nên đổi máy hay server khởi động lại vẫn còn. Game không giới hạn cứng số người; đã thử với 1–12 người.

Vòng chơi chính: đăng ký tài khoản, nhận 1.000.000đ → dạo chợ và cược ở các khu (bầu cua, đá gà, lô tô, cây lì xì), chơi các trò không cược ở quảng trường (vẽ hình đoán chữ, ma sói, trốn tìm, đua xe, bếp Tết, vượt chướng ngại vật), cùng chạy sự kiện cả chợ → sắm đồ để khoe và nhận tác dụng → cháy túi thì xin Ông Địa → leo BXH tài sản và BXH lãi tuần. Mỗi ngày quay lại điểm danh nhận lì xì, làm 3 nhiệm vụ, xin quẻ, săn đồ hiếm bán theo đợt; mở thành tựu để có danh hiệu gắn dưới tên.

Tiền trong game là **tiền ảo để vui**: không nạp, không rút. Cuối Tết chủ chợ tặng quà cho 3 người giàu nhất (Giải Phú Ông Chợ Tết). Màn đăng nhập ghi đúng như vậy (chủ chợ duyệt câu này ngày 29/12/2026); quảng bá cũng phải nói đúng như vậy.

### Nguyên tắc giữ hướng

1. **Vui trước, công bằng sau.** Mỗi tính năng phải tạo ra chuyện để ae la hét hoặc cười, chứ không chỉ để thêm số liệu.
2. **Hên xui thật, không ai bịp được (từ v5).** Kết quả chỉ do số ngẫu nhiên của server. Không người chơi nào, kể cả nhà cái máy, can thiệp được. Nhà cái chỉ có lợi thế nhỏ, và đồ mặc không bao giờ biến ván cược thành có lời.
3. **Ván ngắn.** Một ván ở bất kỳ khu nào không quá khoảng 1 phút, để ai cũng ghé vào chơi rồi đi chỗ khác được.
4. **Không ai bị loại.** Tiền không bao giờ âm. Ông Địa luôn cứu người cháy túi.
5. **Chợ luôn mở, tiền không mất oan.** Không ai phải chờ ai bắt đầu. Tắt server giữa ván thì tiền đang cược được hoàn lại.
6. **Server quyết định mọi thứ dính đến tiền.** Client chỉ gửi yêu cầu, server kiểm tra vị trí, giai đoạn và số dư rồi mới xử lý.
7. **Chơi được trên cả laptop và điện thoại.** Tính năng mới phải dùng được bằng chuột/phím lẫn cảm ứng.
8. **Mở rộng số người không cần viết lại.** Không đặt giới hạn cứng. Khu mới phải chạy được với 1 người (thiếu người thì khách chợ máy chơi cùng) và khi đông hơn 6 người.
9. **Thêm tính năng theo quy trình:** phỏng vấn → tóm tắt kế hoạch → chủ game nói “chốt” → làm → chạy `node test.js` → cập nhật tài liệu này và file DESIGN.md.

## Luật chơi từng khu

Mọi khu chơi chạy theo vòng lặp riêng trên server, liên tục từ lúc bật server. Muốn cược ở khu nào thì nhân vật phải đứng trong vùng của khu đó. Mọi số tiền tính bằng đồng Việt Nam.

### Tài khoản, chợ mở liên tục và lưu tiền

- **Bắt buộc có tài khoản.** Màn đầu có hai tab Đăng nhập / Đăng ký. Xong mới tới màn chọn tên hiển thị, ngoại hình rồi vào chợ.
- **Tên đăng nhập** 3–20 ký tự: chữ thường không dấu, số, dấu `_`, không trùng (không phân biệt hoa thường). **Mật khẩu** tối thiểu 6 ký tự. **Tên hiển thị** trong chợ tách riêng, gõ tiếng Việt có dấu được, đổi được mỗi lần vào chợ.
- Đăng nhập xong trình duyệt nhớ 30 ngày, có nút Đăng xuất. Quên mật khẩu thì không lấy lại được, phải tạo tài khoản mới.
- **Mỗi tài khoản một nhân vật:** vào ở máy mới thì máy cũ hiện “Tài khoản đã vào ở nơi khác” kèm nút “Vào lại ở đây”.
- Bật server là chợ mở, các bàn chạy liên tục. Người mới được 1.000.000đ; người cũ giữ nguyên tiền, đồ, đồ đang mặc, ngoại hình.
- **Lưu tiền:** mỗi thay đổi về tiền, đồ, tên hay ngoại hình được ghi vào MongoDB ngay. Số tiền ghi vào luôn cộng cả tiền đang cược ở ván chưa trả, nên server sập hay khởi động lại giữa ván thì coi như hoàn cược.
- Reset cả chợ: xoá collection `players` và `sessions` trên Atlas.
- BXH tài sản tính cả người đang offline, hiện top 10, chấm xanh là người đang trong chợ.

### Lì xì, nhiệm vụ, thành tựu, BXH tuần

Mọi mốc ngày tính theo giờ Việt Nam (00:00). Nút 📜 mở cửa sổ có 4 tab: Hôm nay, Thành tựu, Danh hiệu, BXH tuần. Nút nhấp nháy khi hôm nay chưa điểm danh.

- **Lì xì điểm danh:** chuỗi 7 ngày 100k, 150k, 200k, 250k, 300k, 400k, 500k rồi lặp lại từ ngày 1. Bỏ một ngày thì về ngày 1. Mỗi ngày nhận một lần.
- **Nhiệm vụ ngày:** mỗi người 3 nhiệm vụ khác nhau, chọn ngẫu nhiên theo người và ngày từ 15 loại (cược / thắng các khu, lô tô, bốc lì xì, oẳn tù tì, nhặt bao rơi, ném pháo ở trường đua, ăn ván lãi từ 300k, xin quẻ, chúc Tết 3 câu). Thưởng 50k–150k, xong là tự cộng tiền. Câu chat chỉ tính tối đa 1 câu mỗi 4 giây.
- **Nhiệm vụ tuần:** cả chợ chung 3 việc, chọn theo tuần từ 9 loại (câu cá, làm bếp, kiếm củi, nhặt bao rơi, đuổi Niên thú, thả đèn, ô ăn quan, đố vui, kéo co), mỗi việc thưởng 200–300k, đổi vào thứ Hai. Nằm trong tab Hôm nay.
- **Thành tựu:** 22 cái mở được. 4 thành tựu thời còn trò bịp (Thánh bịp, Tay mơ bịp, Thần tố, Tố nhầm chuyên nghiệp) không mở mới được; ai đã có thì giữ làm kỷ niệm, người khác không thấy. Mở khoá thì cả chợ thấy thông báo.
- **Danh hiệu:** chọn 1 danh hiệu đã có (tên thành tựu hoặc danh hiệu tuần) để hiện dưới tên nhân vật, hoặc không hiện.
- **BXH tuần:** tuần tính từ thứ Hai đến Chủ nhật. Xếp theo **lãi từ các khu cược** trong tuần; lì xì, nhiệm vụ, sự kiện, Ông Địa, thưởng tuần không tính (để hai tài khoản không tự dồn tiền cho nhau leo hạng). 00:00 thứ Hai chốt: top 3 có lãi dương nhận 3tr / 2tr / 1tr và danh hiệu “🥇 Vua chợ tuần 14/12”, “🥈 Á quân chợ…”, “🥉 Hạng ba chợ…”. Kết quả lưu ở collection `seasons`.
- Bảng góc phải hiện top tài sản, hạng của chính mình khi nằm ngoài top, và top 3 lãi tuần.

### Bầu Cua

- Vòng: đặt cược 15 giây → lắc 2,5 giây → kết quả 6 giây.
- Có 6 mặt: Rồng, Tàu thuỷ, Xe tăng, Cá, Bầu, Máy bay, 3 viên xúc xắc đều. Mỗi viên ra trùng mặt mình cược thì ăn x1 tiền cược. Không viên nào trùng thì mất tiền cược.

### Đá Gà

- Vòng: đặt cược 15 giây → đá tối đa 12 hiệp (mỗi hiệp 1,2 giây) → kết quả 8 giây.
- Mỗi trận 2 gà máy, gà **Đỏ** và gà **Xanh**, tên và chỉ số (sức, tốc, máu) ngẫu nhiên. Server chỉ ghép những cặp cân sức, nên tỉ lệ luôn nằm trong khoảng 1,2–3,6.
- **Tỉ lệ cược** tính từ xác suất thắng (mô phỏng 600 trận), trả lại khoảng 93%. Thắng nhận tiền cược × tỉ lệ.
- Mỗi hiệp gà nhanh hơn đá trước. Tốc cao hơn thì dễ trúng hơn (50–95%), có lúc trúng cựa gấp đôi sát thương. Hết máu là thua; hết 12 hiệp thì gà còn nhiều % máu hơn thắng.

### Lô Tô

- Vòng: bán vé 18 giây → kêu số (1,3 giây một số, thường khoảng 23 số) → kết quả 8 giây. Chưa ai mua vé thì chờ tiếp.
- Vé 50k, mỗi người tối đa 3 vé. Mỗi vé 3 hàng × 5 số khác nhau trong 1–45. Ai đủ một hàng trước thì **KINH** và ăn cả hũ; nhiều người kinh cùng lúc thì chia đều.
- Hũ = 95% tiền vé. Ván dưới 8 vé thì khách chợ (Bà Tám, Chú Sáu…) mua thêm cho đủ 8, nên chơi một mình vẫn được, và vé nào cũng có cơ hội như nhau.

### Cây Lì Xì

- 50k một lần, bốc 1 trong 9 bao. Tiền trong cả 9 bao được rút trước khi mở, bốc xong lật hết cho xem.
- Mỗi bao: tiền âm phủ (0đ) 36,7% · 25k 30% · 50k 17% · 100k 11% · 250k 4,5% · 1tr 0,8%. Trả lại khoảng 93%.

### Sửa nhà

- Tab **🎨 Sửa nhà** ở sân: tường ngoài, mái, cửa, hiên (câu đối, dây cờ, giàn hoa giấy, đèn lồng, dây đèn màu), cổng, rào. Trong nhà có tab **🎨 Tường, sàn**: 8 kiểu tường, 7 kiểu sàn. Giá ở `STYLE` trong `village-data.js`; mục 0 luôn miễn phí. Cổng và rào có đất là làm được, còn lại phải có nhà.
- **Xem thử** 10 giây miễn phí, chỉ mình người bấm thấy, không gửi lên server.
- **Đặt tên nhà** tối đa 18 chữ, hiện trên mái kèm tên chủ. Sang tay hay trả đất thì tên bị xoá, kiểu nhà đi theo căn nhà.
- Đứng đâu trong sân cũng bấm **Vào nhà** được.
- **Màu mái** (nhà ngói trở lên): dịp Noel tuyết chỉ phủ phần chóp để vẫn thấy màu.
- **Sắp đồ:** bấm món trong túi để bày ra, vướng thì tự tìm chỗ trống sát bên. Chọn một món (trên bảng hoặc chạm vào nó, có vòng vàng) rồi chạm sàn để dời, bấm mũi tên để nhích nửa ô, xoay hoặc cất đúng món đó (`v_move`, `v_turn`, `v_pick` kèm `k`, `id`). Trên điện thoại, đang chọn món thì chạm ngoài cần điều khiển là chạm sàn.
- Mua món từ 1tr trở lên, xây nhà, bán đồ đang có: nút hỏi lại, phải bấm hai lần trong 4 giây (`data-sure`).

### Chơi với người đứng gần

Đứng gần người khác thì hiện thanh nhỏ có tên người đó:

- **🧨 Trêu:** ném pháo cho người ta giật mình. Miễn phí, chỉ để vui, 2,5 giây một lần; người vừa bị ném được miễn 5 giây.
- **🦘 Nhảy:** nút 🦘 hoặc phím Space khi không có việc gì khác để bấm. Chỉ là hình ảnh, người đứng gần cùng thấy, không vượt được tường rào.
- **Biểu cảm và câu nhanh:** nút 😊 hoặc phím 1–6 (vẫy tay, chúc Tết, múa, cười, khóc, tim) và 8 câu chúc một chạm.

### Sự kiện cả chợ

Có người trong chợ thì cứ 8–12 phút có một sự kiện (lần đầu sau 2–3 phút), xoay đủ 6 loại rồi mới lặp:

- **🧧 Ông Địa rải lộc (45 giây):** 36–90 bao rơi khắp chợ (30 + 6 mỗi người), đi ngang là nhặt. Bao 10k / 20k / 50k / 200k. Mũi tên vàng chỉ bao gần nhất.
- **👹 Niên thú phá chợ (80 giây):** lại gần rồi ném pháo (nút hoặc phím F). Máu tăng theo số người. Đuổi được thì mỗi người góp công nhận trung bình 200k: nửa chia đều, nửa theo công. Không đuổi được thì ai góp công nhận 30k.
- **👮 Công an kiểm tra (12 giây):** ai còn đứng ở khu cược thì bị phạt 50k, ai chạy kịp ra ngoài được 50k. Ván đang cược vẫn tính bình thường.
- **🏷️ Phiên chợ giảm giá (2 phút):** đồ thường trong Shop và chữ Thầy đồ giảm 20%. Đồ hiếm và đồ Tết giữ giá.
- **💪 Kéo co (40 giây):** người đang trong chợ chia đều hai phe Đỏ, Xanh, ai vào sau thì về phe ít người. Bấm KÉO hoặc phím F, tối đa khoảng 9 nhịp mỗi giây, sức mỗi phe chia theo số người kéo nên phe đông không lợi hơn. Phe không có ai kéo thì dân làng kéo giúp (5 nhịp mỗi giây). Đủ 15 nhịp mới có thưởng: thắng 100k, thua hoặc hoà 30k.
- **❓ Đố vui Tết (khoảng 1 phút):** Bà Tám ra 3 câu trong ngân hàng 40 câu (`games/dovui.js`, chỉ nằm ở server), mỗi câu 13 giây, chọn một lần. Đúng được 30k, người đúng nhanh nhất thêm 20k. Đáp án chỉ gửi xuống khi mở kết quả.

### Vui hội (từ v7.24)

Nút 🎪 trên thanh menu, dành cho lúc muốn chơi mà không cược:

- **🏮 Đèn trời 20k:** viết một điều ước tối đa 40 chữ, đèn bay lên khoảng 30 giây cho cả chợ cùng thấy. Chờ 12 giây giữa hai lần, đang bị khoá chat hoặc ở trong nhà thì không thả được.
- **🎆 Pháo hoa 50k:** 14 quả bắn ngay chỗ đứng, chờ 15 giây.
- **📸 Chụp ảnh:** chụp góc đang nhìn, đóng khung chợ Tết, tải về hoặc chia sẻ. Miễn phí, ảnh không gửi lên server.
- **♟️ Ô ăn quan:** đánh với máy (Bé Na dễ, Bà Tám vừa, Ông Đồ khó) hoặc rủ người đứng gần. Quan 10 điểm, dân 1 điểm; hết dân thì lấy 5 dân đã ăn rải lại; hết hai quan thì dân bên nào về bên đó. Mỗi lượt 45 giây, bỏ hai lượt liền là thua; tối đa 100 nước. **Không cược tiền.** Thắng máy từ mức vừa thì ván đầu trong ngày được 50k.
- **🎣 Sổ cá:** cá câu được có cân nặng, con to hiếm dần. Sổ giữ con to nhất của mình và kỷ lục cả chợ cho 5 loài. Cân nặng không đổi giá bán.
- **Hồ sơ người chơi:** bấm tên trên bảng xếp hạng hoặc người đứng gần để xem danh hiệu, tài sản, nhà đất (có nút ghé chơi), kỷ lục cá, thành tựu. Không bao giờ hiện tên đăng nhập.
- **Sổ lưu bút:** mỗi nhà một sổ 8 dòng, ghé trước nhà là viết được, mỗi người một dòng 60 chữ. Chủ nhà, người viết và quản lý xoá được. Bán nhà thì sổ trống.
- **🐾 Thú cưng:** mua ở Shop, chạy theo chủ, cả chợ cùng thấy. Chỉ để vui, không thêm tiền.

### Thầy Đồ

- **Xin quẻ:** 20k, mỗi ngày 1 quẻ, hiệu lực tới hết ngày. Xác suất: Đại cát 15%, Cát 35%, Bình 35%, Hung 15%, kèm một câu bói vui. Quẻ không đụng tới các trò cược.
  - Đại cát: Ông Địa lì xì và bao lì xì rơi đều thêm 20%. Cả chợ thấy thông báo.
  - Cát: Ông Địa lì xì thêm 10%. Bình: không có gì. Hung: Ông Địa lì xì bớt 10%.
- **Xin chữ thư pháp:** Phúc, Lộc, Thọ (88k), An (68k), Tài, Phát (168k). Ô đồ thứ tư “chữ”, hiện trên giấy đỏ trên đầu nhân vật. Chỉ mua ở Thầy đồ, bán lại nửa giá.

### Sân khấu giao thừa

Khu trang trí ở góc phải dưới: sân khấu có múa lân, cây nêu, bảng đếm ngược lớn tới 00:00 ngày 06/02/2027 (giờ VN). Đứng trong khu thì bảng chơi hiện đồng hồ ngày / giờ / phút / giây. Qua giao thừa thì hiện “Chúc mừng năm mới”.

### Shop Đồ Tết

- Mua xong mặc luôn. Mỗi người có 4 ô đồ: mũ, áo, phụ kiện, chữ (chữ mua ở Thầy đồ).
- Tác dụng chỉ có khi đang mặc món đó.
- Mua lầm trả trong 3 phút nhận đủ tiền, trừ đồ hiếm và đồ đã phát tác dụng.
- Bán lại được nửa giá. Tài sản = tiền mặt + nửa giá các món đồ đang có.
- **Đồ hiếm bán theo đợt:** mỗi ngày (giờ VN) Shop bày 3 món trong 7 món hiếm, ai cũng thấy giống nhau. Mỗi món chỉ có 3 cái cho cả server mỗi đợt, giá 5tr–50tr. Mua được thì cả chợ thấy thông báo. Số đã bán lưu ở collection `meta` nên khởi động lại server vẫn giữ.
- **Đồ giới hạn dịp Tết:** Mão Ngọc Hoàng 5tr, Áo dài rồng vàng 8tr, Cành đào Tết 2tr, Dây pháo đỏ 3tr. Chỉ bán từ 23 tháng Chạp đến hết mùng 5 (31/01–10/02/2027, giờ VN), qua Tết không bán lại.
- Đồ hiếm và đồ Tết chủ yếu để khoe và là chỗ tiêu tiền, giúp tiền trong chợ không phình mãi.

### Ông Địa

Ông Địa chỉ phát lì xì cho ai còn dưới 200k: mỗi lần 150k, gấp đôi nếu đang mặc Áo dài đỏ, thêm 20% / 10% nếu hôm nay xin được quẻ Đại cát / Cát, bớt 10% nếu quẻ Hung. Mỗi người được xin 1 lần mỗi phút.

### Làng quanh chợ (từ v6)

Khu chợ cũ nằm giữa, làng bao ba phía, ra vào qua 7 cổng. Cả thế giới 222 × 78 ô. **Ngoại ô** (v7.14) hai bên làng, có đường vòng cho xe chạy: phía tây là đồng lúa (bù nhìn, trâu, đống rơm), phía đông là hồ sen có cầu ra đình giữa hồ và chùa làng. Hồ sen và chùa chỉ để dạo chơi. **Ruộng làng** (v7.17): 10 thửa ở Đồng lúa cho thuê 100k một ngày (`v_field`), 6 luống, trồng rau, nếp, gừng, dưa và tối đa 2 luống đào, mai (v7.20), mỗi người một thửa, gia hạn trước tối đa một ngày. Hết hạn thì cây chín về túi, cây non trả tiền giống. Trong code là lô số 30–39 có `field: true`, không bán, không xây nhà. Nút 🗺️ **Làng** mở bản đồ và đi nhanh (chờ 5 giây giữa hai lần, bị khoá khi công an đang kiểm tra), nút 🎒 **Túi đồ** xem hàng. Việc chính ở mỗi chỗ có một nút to giữa màn hình, trên máy tính bấm phím Space cũng được.

- **Đất:** 22 lô thường giá 500k và 8 lô mặt tiền đấu giá từ 3tr. Mỗi người giữ tối đa một lô thường và một lô mặt tiền. Đấu giá đếm 10 phút từ lượt đầu, mỗi lượt hơn ít nhất 10%, trả giá phút cuối thì kéo dài thêm 1 phút, bị vượt thì hoàn tiền ngay.
- **Nhà:** nhà lá 1tr, nhà ngói 5tr, biệt phủ 30tr (nâng lần lượt). Vào được trong nhà, bày tối đa 10 / 20 / 36 món, ngoài sân thêm 12 món. Đổi được màu mái từ nhà ngói.
- **Lầu (`V.LAU`, góp ý của hild):** nhà ngói hay biệt phủ xây thêm được một lầu giá 10tr: bên ngoài cao thêm một tầng có ban công, bên trong có cầu thang lên một phòng riêng bày thêm 30 món. Không thêm gà, chuồng hay quán. Tài sản tính nửa giá, bán nhà thì lầu đi theo. Đồ đang bày ở góc cầu thang tự về túi chủ nhà.
- **Dời nhà (quocbao góp ý):** 2tr mỗi lần, dời sang lô còn trống của chính mình (lô thường sang mặt tiền hoặc ngược lại). Nhà, lầu, kiểu dáng, đồ bày, gà, tim, sổ lưu bút, bếp, chuồng, quán đi theo; đất, cây đang trồng và người làm ở lại lô cũ. Đang cho thuê vườn thì chờ hết hạn.
- **Vườn:** lô thường 6 luống, mặt tiền 8 luống. Cây lớn cả khi chủ vắng, không héo. Tưới một lần thì mau lớn hơn 20%.
- **Người làm** (`games/tho.js`): mỗi người thuê được một người cho một vườn nhà. Chủ thoát ra hoặc đứng yên quá 5 phút thì người làm tự hái và gieo lại rau, nếp, gừng, dừa hay dưa. Người làm bỏ tiền giống và lấy công bằng nửa phần lời, trừ thẳng vào nông sản nên không tốn tiền mặt, không lỗ; phần của chủ nằm trong kho, ra vườn lấy. Tối đa 8 giờ mỗi ngày, chủ vắng quá 3 ngày thì nghỉ. Không làm ruộng thuê, chuồng hay vườn đang cho thuê.
- **Gà:** 200k/con, tối đa 3 / 5 / 8 con theo cấp nhà, 15 phút một trứng, để dành tối đa 8 trứng mỗi con.
- **Câu cá:** mồi 1k, cá cắn sau 7–18 giây, phải giật trong 1,8 giây. **Rừng tre:** 12 giây một lần, được 1 gỗ, 45% có thêm 2 lá dong.
- **Chạy taxi** (v7.27, quocbao góp ý; `games/taxi.js`, số liệu `V.TAXI`): lái xe máy hoặc xe hơi rồi bấm 🚕 Đón khách. Máy chủ chọn khách, điểm đón, điểm trả và cước (6k + 115đ mỗi ô, xe máy 65%), tới nơi tính theo vị trí xe thật. Tới sớm được boa 20%. Khách chờ 2 phút không thấy xe thì đi bộ; dừng xe hay đi nhanh bằng bản đồ thì mất khách. Cước tính chung mức `V.EXTRA_CAP` mỗi ngày với quán và đơn hàng.
- **Hồ sen, Chùa làng** (v7.27, quocbao góp ý): đứng ở đình giữa hồ hái sen 12 giây một lần, 5 bông nấu một hũ trà sen ở lò mứt. Sen không có ở cô Năm. Thắp hương ở chùa 10k, mỗi ngày một lần, nhận một phần lộc.
- **Danh lam** (v7.28; `V.DANH`, `V.TRIP`, hình ở `public/danhlam3d.js`): khu phía đông có Chùa Một Cột, Hồ Gươm và Tháp Rùa, vịnh Hạ Long, Chùa Cầu, Ngọ Môn, chợ Bến Thành. Tới bục vàng đóng dấu: lần đầu 30k mỗi nơi, đủ 6 dấu thưởng 200k và thành tựu Phượt thủ, những ngày sau 5k mỗi nơi. Xem ở Vui hội, tab Sổ dấu, và trong hồ sơ.
- **Xưởng nghề:** bếp củi, lò mứt, xưởng mộc, mỗi nơi một mẻ tối đa 20 món. Từ v7.26 (ntpt_ góp ý) có thêm mứt dừa (2 trái dừa, bán 93k) và thịt kho hột vịt (1 thịt heo, 2 trứng vịt, bán 195k), lời mỗi phút ngang mứt gừng, bánh chưng; dừa trồng 45 phút như cây thường. Thịt kho chưa bán ở quán nhà. Đồ nội thất mua sẵn đắt gấp đôi giá trị.
- **Chợ quê:** thương lái mua mọi thứ giá cố định. Có 12 chỗ mở sạp, mỗi sạp 6 loại, giá từ 50% tới 200% giá thương lái, phí 5%. Sạp bán cả khi chủ vắng; khách chợ máy ghé mỗi 2–5 phút, mua món không quá 130%.
- **Cô Năm hàng xén** (tab 🛒 ở Chợ quê): lúc nào cũng bán rau, nếp, gừng, dừa, trứng, trứng vịt, thịt heo, cá chép, lá dong, gỗ, giấy màu (gấp 2,5 tới 4 lần giá thương lái), bánh chưng, mứt gừng (gấp 1,5 lần). Mỗi ngày một món bày nhà giá hời, bằng 3/4 giá xưởng, mỗi người một cái. Giá đặt để mua về bán lại, nấu hay đóng đồ bán cho thương lái, khách ghé sạp, ghe chợ nổi đều lỗ; chỉ khách ngồi quán nhà mình trả đủ để còn lời ít, coi như công nấu và trông quán, mỗi nguyên liệu tối đa 60 cái một ngày (`HX`, `HX_DEAL` trong `village-data.js`, test CN2).
- **Kiểu nhà** (tab 🎨 Kiểu ở lô của mình): sơn tường 6 màu, 4 loại cổng, 4 loại hàng rào, giá 150k–1tr mỗi lần đổi, về kiểu gốc miễn phí (`STYLE` trong `village-data.js`). Màu tường hiện cả trong nhà. Hàng rào chỉ để đẹp, không chắn đường. Kiểu đi theo nhà khi sang tên.
- **Sang nhượng:** rao bán nhà đất từ 50% tới 300% giá trị, cho thuê vườn 24 giờ (10k–500k), hoặc trả đất cho làng lấy nửa giá. Sang tên thì đồ bày và cây về túi chủ cũ.
- **Hàng xóm chỉ giúp, không phá:** tưới hộ +10k (10 lần/ngày), tặng quà cả hai +20k (5 người/ngày), khách đầu tiên trong ngày vào nhà là xông đất, cả hai +50k (3 nhà/ngày). Không hái trộm, không đập phá được.
- **Một ví chung,** nhưng nhà đất và hàng hoá không đem cược được. Tài sản trên BXH tính nửa giá nhà đất, chuồng, gà, hàng hoá và cây đang trồng. Thu nhập làng không tính vào BXH lãi tuần.

| Cây | Giống | Thời gian | Thu | Giá bán |
| --- | --- | --- | --- | --- |
| Rau cải | 5k | 10 phút | 3 | 6k |
| Nếp | 8k | 20 phút | 3 | 12k |
| Gừng | 10k | 30 phút | 3 | 18k |
| Dưa hấu | 30k | 1 giờ | 3 | 40k |
| Chậu đào, chậu mai | 150k | 8 giờ | 1 | 600k |

Thu nhập ước tính nếu làm liên tục: câu cá 1,45tr/giờ, đốn củi bán thô 0,8tr/giờ, đóng đồ gỗ 1,4tr/giờ, vườn 6 luống 0,4–0,7tr/giờ, một bếp lời thêm 0,2–0,4tr/giờ, gà 0,1–0,26tr/giờ. Người mới khoảng 1,5tr/giờ; có đủ hai lô và chăm hết mọi việc thì khoảng 3tr/giờ.

### Âm thanh, cài đặt, góp ý

- **Âm thanh** tạo bằng WebAudio ngay trong trình duyệt (`public/audio.js`), không dùng file nên không dính bản quyền: nhạc nền ngũ cung 104 BPM (đàn, trống, mõ, chũm chọe), tiếng xúc xắc, chia bài, dây pháo, xu, thắng/thua, thành tựu, gà đá, gà gáy, pháo hoa giao thừa. Nhạc bắt đầu khi bấm “Vào chợ” (trình duyệt chặn tự phát), tạm dừng khi chuyển tab.
- **Cài đặt** (nút ⚙): âm lượng nhạc, âm lượng hiệu ứng, mức hình ảnh (tự chỉnh, đẹp nhất, vừa, nhẹ; để tự chỉnh thì máy chạy chậm game tự hạ). Lưu trong trình duyệt của từng máy.
- **Đổi mật khẩu** nằm trong ⚙: nhập mật khẩu cũ rồi mật khẩu mới hai lần. Đổi xong các máy khác phải đăng nhập lại.
- **Hướng dẫn** mấy bước ngắn cho người vào chợ lần đầu, bỏ qua được.
- **Thông báo của từng khu** chỉ người đứng ở khu đó thấy; tin lớn (trúng đậm, sự kiện, thành tựu) thì cả chợ thấy.
- **Góp ý** (nút 📮): chọn Báo lỗi / Ý tưởng / Khác, tối đa 500 ký tự, mỗi người 5 lần mỗi ngày. Lưu ở collection `feedback` (kèm khu đang đứng) và gửi qua Telegram nếu có cấu hình. (Nút dùng 📮 vì 💬 đã là nút chat trên điện thoại.)

### Ngày đêm

- Chạy theo giờ thật trên máy của từng người, chỉ để đẹp, luật không đổi. Thanh trên cùng hiện giờ và buổi trong ngày.
- Sáng sáng rõ (7h30–16h), chiều ngả vàng, hoàng hôn cam đỏ (17h–19h30), tối thì cả chợ tối lại: đèn lồng trên cột, dây đèn và bàn thờ Ông Địa phát sáng.
- Giao thừa thật (0h ngày 6/2/2027, mùng 1 Tết Đinh Mùi): 60 giây cuối hiện đếm ngược, sau đó 1 giờ pháo hoa và chữ “Chúc mừng năm mới”. Đúng giao thừa máy quay tự ngước lên trời.
- Thử giờ khác bằng cách thêm `?time=21:30` vào cuối link. Thử giao thừa bằng `?time=giaothua`.

### Chơi trên điện thoại

- Chỉ chơi ở màn ngang. Cầm dọc thì hiện màn “Xoay ngang điện thoại để chơi”. Riêng màn hình vào game dùng được cả dọc lẫn ngang.
- Giao diện điện thoại tự bật khi máy có cảm ứng mà không có chuột. Thêm `?mobile=1` vào cuối link để ép bật.
- Đi lại bằng joystick ảo ở góc dưới bên trái. Kéo càng xa thì đi càng nhanh.
- Bước vào khu chơi thì **không tự mở bảng**, chỉ hiện nút nổi ở góc phải dưới, ví dụ “🎲 Bầu cua · cược 12s”. Nút nhấp nháy khi có việc cần làm (đang chờ mình rút/dằn).
- Bấm nút thì bảng mở bên phải (khoảng 41% chiều ngang, cuộn được), có nút ✕ để đóng. Rời khu thì bảng tự đóng. Laptop vẫn tự mở bảng như cũ.
- Kéo ngón tay trên màn hình để xoay máy quay.
- Nút 💬 mở ô gõ chat, nút 😊 mở biểu cảm và câu nhanh. Nút BXH ở góc phải trên cùng bật/tắt bảng xếp hạng. Ngay dưới là 3 nút 📜 ⚙ 📮 (ẩn khi đang mở bảng chơi).
- Trên Android, bấm “Vào chợ” sẽ vào toàn màn hình và khoá màn ngang. iPhone không hỗ trợ nên ae tự xoay máy.

### Sạp bắn cá ông Cường

Nhà sàn trên ao sen (khu `banca`), 6 ghế bắn chung một bể. Số liệu ở shared.js `BANCA`, luật ở `games/banca.js`, màn hình ở `public/banca.js`.

- **Đạn:** 1k, 2k, 5k, 10k, 20k, 50k một viên, trừ tiền lúc bắn, tối đa 8 viên/giây. Đạn dội thành bể tới khi trúng cá.
- **Ăn tiền:** hạ được con nào thì ăn đạn × hệ số. Xác suất hạ mỗi viên = 94% / hệ số, nên con nào cũng hoàn vốn trung bình 94%.
- **Hệ số:** lòng tong 2, rô đồng 3, tôm càng 5, chép đỏ 8, trê 12, cua 15, cá lì xì 5/10/20/45 (ngẫu nhiên, trung bình 20), rùa vàng 25, cá sấu 50, cá chép hoá rồng 100 (trùm, khoảng mỗi phút một con).
- **Chống gian:** máy người chơi chỉ báo viên đạn nào trúng con nào, hạ được hay không do server quay. Báo gian không lợi hơn vì con nào cũng hoàn vốn như nhau.
- **Trả lại đạn** chưa trúng khi rời bàn, rớt mạng, quá 8 giây, hoặc cá vừa bị người khác hạ.
- Lãi lỗ tính vào BXH tuần. Có nhiệm vụ ngày (hạ 10 con, 70k) và thành tựu “Sát thủ ao làng” (200 con).

### Khung chat chung

Góc trái dưới, hai tab: **Chat** (mọi người trong chợ nói) và **Tin chợ** (thông báo đã trôi qua). Kéo lên đọc tin cũ thì không bị giật xuống, có nút “Có tin mới”. Thu gọn được, có số tin chưa đọc. Điện thoại mở bằng nút 💬. Server giữ 60 câu gần nhất trong bộ nhớ, người mới vào thấy ngay; server khởi động lại thì trống.

### Góc nhìn theo nhân vật

Máy quay ở sau lưng. Chỉ khi đi chéo tới trước mới tự xoay nhẹ (tối đa khoảng 26 độ/giây); đi ngang (A/D) hay lùi thì đứng yên. Tắt hẳn được trong Cài đặt. Vật chắn giữa máy quay và nhân vật tự khoét thưa ra (`cutter` trong world3d.js).

### Noel ghé chợ (23–25/12/2026)

Tự mở 00:00 ngày 23/12, tự tắt hết ngày 25/12 (giờ VN), sửa ở shared.js `NOEL`. Cảnh tuyết và nhạc chọn lúc mở trang, nên ai đang mở sẵn thì tải lại trang mới đổi.

- **Cảnh:** tuyết rơi, mái nhà và cây phủ tuyết, cây thông cạnh chỗ vào chợ, đèn màu nháy, nhạc Jingle Bells. Chế độ máy yếu tắt tuyết rơi và nhấp nháy.
- **Quà dưới cây thông:** tài khoản nào cũng mở được 1 hộp mỗi ngày: 15% ra đồ Noel chưa có, còn lại 100k (45%), 200k (30%), 300k (15%), 500k (10%).
- **Đồ Noel:** Mũ Noel 200k, Sừng tuần lộc 300k, Áo len đỏ 500k, Gậy kẹo 150k. Không có tác dụng, không giảm giá, hết dịp ngừng bán, ai có thì giữ.
- **Ông già Noel rải quà:** sự kiện 65 giây, ông già Noel chạy quanh chợ và rơi hộp quà 10k–200k, đi ngang là nhặt.
- **Ném tuyết:** thay cho ném pháo trêu trong dịp này (phím F).
- **Đại hội Noel 20:30–21:30 tối 24/12:** sự kiện cách nhau 3–4 phút (ông già Noel, Niên thú, rải lộc), không có công an. **21:00 đại chiến ném tuyết** 3 phút: người trúng miễn nhiễm 1,5 giây, ném trúng nhiều nhất được 1tr và danh hiệu “⛄ Vua ném tuyết 2026”.

## Bảng số liệu kinh tế

Tiền tính bằng đồng Việt Nam: khởi đầu 1.000.000đ, chip 10k / 50k / 100k / 500k. Chỗ chật ghi gọn kiểu 500k hoặc 1,25tr; tiền của bạn, BXH và thông báo ghi đủ kiểu 1.250.000đ. Phần lớn số liệu nằm trong `public/shared.js`; thời gian các giai đoạn và tỉ lệ nằm ở đầu file của từng khu trong `games/`. Khi đổi một con số, ghi lý do vào cột Ghi chú và thêm một dòng vào Nhật ký.

### Số liệu chung

| Thông số | Giá trị | Nơi sửa | Ghi chú |
| --- | --- | --- | --- |
| Tiền khởi đầu | 1.000.000đ | shared.js `START_MONEY` | Chỉ cho người mới; người cũ giữ tiền đã lưu |
| Mức cược | 10k / 50k / 100k / 500k | shared.js `CHIPS` |  |
| Cược tối đa mỗi ván | 2tr | shared.js `MAX_BET` | Mọi khu như nhau |
| Tác dụng đồ ở khu cược | +5% | shared.js `PERK` | Thấp hơn lợi thế nhà cái ở mọi trò |
| Pháo / lì xì ở trường đua | 10k, 3 món/người/lượt | shared.js `ITEM_COST`, `ITEM_PER_RACE`, `ITEM_PER_RACER`, `ITEM_STOP` | Vọt và khựng bù nhau |
| Ông Địa | 150k mỗi lần, chỉ khi dưới 200k, 1 lần/phút; từ lần thứ 6 trong ngày: 50k mỗi 3 phút | shared.js `BEG_*` | x2 nếu mặc Áo dài đỏ (5 lần đầu) |
| Heo đất | +3k mỗi 10 giây khi đang chơi; đứng yên quá 5 phút thì ngừng; tối đa 1tr mỗi ngày | shared.js `PIG_INCOME`, `PIG_IDLE`, `PIG_DAY` |  |
| Tỉ lệ cược trường đua | 0,92 ÷ xác suất thắng, tối đa x25 | games/race.js `EDGE`, `MAX_ODDS`, `SIMS` | 900 cuộc chạy thử mỗi lượt |
| Lưu dữ liệu | Ghi ngay mỗi lần đổi vào MongoDB | server.js `syncDirty` | Tiền ghi vào DB cộng cả tiền đang cược ở ván chưa trả |
| Lì xì điểm danh | 100k, 150k, 200k, 250k, 300k, 400k, 500k | shared.js `STREAK` | Bỏ 1 ngày về ngày 1 |
| Nhiệm vụ ngày | 3 cái, thưởng 50k–150k | shared.js `QUESTS`, `QUESTS_PER_DAY` |  |
| Thưởng BXH tuần | 3tr / 2tr / 1tr | shared.js `SEASON_REWARD` | Chỉ top 3 có lãi dương |
| Xin quẻ | 20k, 1 lần/ngày | shared.js `QUE_COST`; xác suất ở games/thaydo.js `ODDS` | Đại cát 15 · Cát 35 · Bình 35 · Hung 15 (%) |
| Tỉ lệ đá gà | 0,93 ÷ xác suất thắng, khoảng 1,2–3,6 | games/daga.js `EDGE`, `oddsFor` | Chỉ ghép cặp cân sức |
| Lô tô | 50k/vé, tối đa 3 vé, hũ 95% tiền vé, ít nhất 8 vé | shared.js `LOTO` |  |
| Cây lì xì | 50k/lần | shared.js `BOC_COST`, `BOC` | Trả lại khoảng 93% |
| Sự kiện cả chợ | 8–12 phút một lần | games/events.js `soon`, `LEN`, `KINDS` | Phạt / thưởng công an 50k |
| Giảm giá | 20% trong 2 phút | shared.js `SALE_OFF` | Cao hơn 50% thì mua đi bán lại có lời, không được làm |
| Đồ hiếm | 3 món/ngày, 3 cái/món, 5tr–50tr | shared.js `RARE_PER_DAY`, `RARE_STOCK`, `ITEMS` (rare) |  |
| Đợt đồ Tết | 31/01–10/02/2027 | shared.js `TET_SALE` | Giờ VN |
| Góp ý | 5 lần/người/ngày, 500 ký tự | shared.js `FEEDBACK_LIMIT` |  |

Tài khoản: tên đăng nhập 3–20 ký tự, mật khẩu tối thiểu 6 ký tự, phiên đăng nhập 30 ngày, tối đa 10 lần thử đăng nhập/đăng ký mỗi phút mỗi IP (`USERNAME_RE`, `SESSION_DAYS`, `AUTH_LIMIT` trong `server.js`).

### Thời gian mỗi giai đoạn (giây)

| Khu | Đặt cược | Chơi | Kết quả |
| --- | --- | --- | --- |
| Bầu Cua | 15 | 2,5 (lắc) | 6 |
| Đá Gà | 15 | tối đa 12 hiệp × 1,2 | 8 |
| Lô Tô | 18 | 1,3 mỗi số, khoảng 30 | 8 |

### Cân bằng (đo khi làm v5.0)

Mức lời / lỗ trung bình của người chơi trên mỗi đồng cược, đo bằng mô phỏng (bầu cua và cây lì xì tính chính xác). Mục tiêu: mọi trò từ khoảng −10% tới 0%, không trò nào dương.

| Trò | Trung bình | Ghi chú |
| --- | --- | --- |
| Bầu cua | −7,9%; đeo cả mũ lẫn áo vẫn từ −5% tới 0% | Test R1 tính đủ 216 trường hợp |
| Đua | −6,8% tới −9,9% tuỳ con | Ném pháo, lì xì không đổi kết quả (từ v7.61) |
| Đá gà | khoảng −7%; mặc vest −4,2% |  |
| Lô tô | −5% theo thiết kế, mô phỏng ra −3,8% |  |
| Cây lì xì | khoảng −7% | Test R2 |

### Đồ trong shop

| Món | Ô | Giá | Bán lại | Tác dụng khi mặc |
| --- | --- | --- | --- | --- |
| Mũ Thần Tài | Mũ | 500k | 250k | Lãi bầu cua +5% |
| Vest kim tuyến | Áo | 450k | 225k | Lãi đá gà +5% |
| Heo đất | Phụ kiện | 400k | 200k | +3k mỗi 10 giây khi đang chơi |
| Áo dài vàng | Áo | 300k | 150k | Thua bầu cua được hoàn 5% |
| Khăn đóng | Mũ | 250k | 125k | Lãi trường đua +5% |
| Kính râm | Phụ kiện | 220k | 110k | Nhặt lì xì rơi được thêm 20% |
| Áo dài đỏ | Áo | 200k | 100k | Ông Địa lì xì x2 |
| Sừng dê Đinh Mùi | Mũ | 120k | 60k | Chỉ để khoe |
| Cành mai | Phụ kiện | 100k | 50k | Chỉ để khoe |
| Nón lá | Mũ | 60k | 30k | Chỉ để khoe |
| Áo bà ba | Áo | 60k | 30k | Chỉ để khoe |
| Quạt giấy | Phụ kiện | 40k | 20k | Chỉ để khoe |
| 💎 Áo long bào | Áo | 50tr | 25tr | Đồ hiếm |
| 💎 Vương miện vàng | Mũ | 30tr | 15tr | Đồ hiếm |
| 💎 Thỏi vàng Thần Tài | Phụ kiện | 20tr | 10tr | Đồ hiếm |
| 💎 Áo tứ thân | Áo | 12tr | 6tr | Đồ hiếm |
| 💎 Nón quai thao | Mũ | 8tr | 4tr | Đồ hiếm |
| 💎 Quạt lông công | Phụ kiện | 6tr | 3tr | Đồ hiếm |
| 💎 Đèn lồng kéo quân | Phụ kiện | 5tr | 2,5tr | Đồ hiếm, tự phát sáng ban đêm |
| 🧧 Áo dài rồng vàng | Áo | 8tr | 4tr | Chỉ bán dịp Tết |
| 🧧 Mão Ngọc Hoàng | Mũ | 5tr | 2,5tr | Chỉ bán dịp Tết |
| 🧧 Dây pháo đỏ | Phụ kiện | 3tr | 1,5tr | Chỉ bán dịp Tết |
| 🧧 Cành đào Tết | Phụ kiện | 2tr | 1tr | Chỉ bán dịp Tết |
| 🐾 Gà con | Thú cưng | 500k | 250k | Chỉ để vui |
| 🐾 Mèo mướp, Chó vàng | Thú cưng | 1tr | 500k | Chỉ để vui |
| 🐾 Heo mọi | Thú cưng | 2tr | 1tr | Chỉ để vui |
| 🐾 Nghé con | Thú cưng | 5tr | 2,5tr | Chỉ để vui |
| 🐾 Lân con | Thú cưng | 20tr | 10tr | Chỉ để vui |
| Chữ Tài, Chữ Phát | Chữ | 168k | 84k | Mua ở Thầy đồ |
| Chữ Phúc, Lộc, Thọ | Chữ | 88k | 44k | Mua ở Thầy đồ |
| Chữ An | Chữ | 68k | 34k | Mua ở Thầy đồ |

Heo đất hoà vốn sau khoảng 22 phút online (400k ÷ 3k × 10 giây); v5 giảm từ 8k xuống 3k vì tiền giữ lâu dài làm người có heo bỏ xa quá nhanh.

## Checklist logic

Bản v5.0 đạt cả 96/96 ca kiểm tra. Test dùng kho giả trong bộ nhớ thay MongoDB nên chạy không cần .env. Trên Windows bấm đúp chay-test.bat. Mở cửa sổ lệnh trong thư mục game rồi chạy `node test.js` (hoặc `npm test`). Ca nào sai sẽ hiện màu đỏ kèm số mong đợi và số thực tế. Mỗi ca có mã (A1, E4…) giống hệt mã in ra khi chạy test.

Quy tắc: thêm hoặc sửa luật thì phải thêm hoặc sửa ca tương ứng trong `test.js` và trong bảng này. Test không xanh thì chưa giao bản mới.

| Nhóm | Mã | Những gì phải luôn đúng |
| --- | --- | --- |
| C. Bầu cua | C1–C3 | Trả đúng theo số viên trúng. Tác dụng Mũ Thần Tài và Áo dài vàng đúng |
|  | C4–C5 | Đứng ngoài khu hoặc thiếu tiền thì không cược được |
|  | C6 | Trần cược 2tr mỗi ván cho bầu cua, đua, đá gà |
|  | C7 | Mọi lệnh bịp / tố / nhìn trộm đã gỡ, state không có dấu vết |
| D. Đua | D1–D2 | Trả tiền cược x tỉ lệ. Khăn đóng cộng 5% tiền lãi |
|  | D3 | Pháo / lì xì 10k, có hồi chiêu, mỗi người 3 món mỗi lượt; vọt và khựng bù nhau; gần đích thì thôi ném |
|  | D4 | Cuộc đua luôn có người thắng, kể cả khi kẹt quá 45 giây |
| E. Sòng bài | E1 | Cược tối đa 2tr mỗi ván |
|  | E6–E7 | Dưới 16 điểm không được dằn, lúc lật bài hệ thống tự rút cho đủ |
|  | E13 | Chưa ai cược thì bàn chờ, không chia bài |
| F. Shop và Ông Địa | F1–F3 | Mua thì trừ tiền và mặc luôn. Tài sản tính nửa giá đồ. Bán nhận nửa giá. Không mua trùng, không mua khi thiếu tiền |
|  | F4 | Ông Địa chỉ phát khi dưới 200k, mỗi phút 1 lần, mặc Áo dài đỏ được x2 |
| G. Chợ mở liên tục và lưu MongoDB | G1 | Chợ mở ngay, cược được liền, không cần ai bắt đầu |
|  | G2 | Lưu rồi nạp lại (khởi động lại server) giữ nguyên tiền, đồ, đồ đang mặc, ngoại hình, tên hiển thị; không nạp mã băm mật khẩu lên RAM |
|  | G3 | Ghi ngay mỗi lần đổi; không đổi gì thì không ghi |
|  | G4 | Tiền ghi vào DB cộng cả tiền đang cược; ván đã trả tiền thì không cộng nữa |
|  | G5, G5b | Đổi liên tục khi đang ghi dở thì ghi gộp, bản mới nhất thắng. Ghi lỗi thì tự thử lại, không mất thay đổi |
|  | G6 | Tiền Việt: khởi đầu 1.000.000đ, chip 10k–500k, giá đồ chẵn nghìn, ghi gọn đúng (1,25tr, 500k, 12,5k) |
|  | G7 | BXH tính cả người đã thoát, xếp theo tài sản |
| H. Mở rộng số người | H1 | 12 người cùng cược bầu cua vẫn được trả tiền đúng |
|  | H2 | 8 người chơi loạn 300 ván ngẫu nhiên (cả đá gà) mà tiền không bao giờ âm hoặc bị lỗi số |
| I. Tài khoản | I1–I2 | Đăng ký: tên sai quy tắc, mật khẩu ngắn, tên trùng (kể cả khác hoa thường) bị từ chối; viết hoa tự chuyển chữ thường |
|  | I3 | Đăng nhập đúng thì có phiên; sai mật khẩu và tên không tồn tại báo cùng một câu |
|  | I4 | Mật khẩu không lưu dạng thô (scrypt có salt), cùng mật khẩu ra mã băm khác nhau |
|  | I5 | Phiên rác, đã đăng xuất, hết hạn đều bị từ chối; DB chỉ lưu mã băm của phiên |
|  | I6 | Quá 10 lần thử mỗi phút từ cùng IP thì bị chặn, IP khác vẫn vào được |
|  | I7 | Qua WebSocket thật: phiên đúng thì vào chợ, máy mới đá máy cũ (mã đóng 4001), phiên sai bị từ chối |
| J. Giữ chân | J1 | Ngày, tuần tính theo giờ VN: 23:59 vẫn là hôm nay, 00:00 thứ Hai sang tuần mới |
|  | J2 | Lì xì 100k → 500k ngày 7 rồi lặp; bỏ 1 ngày về ngày 1; mỗi ngày nhận 1 lần; đủ 7 ngày mở Chuyên cần |
|  | J3 | 3 nhiệm vụ khác nhau, cùng người cùng ngày ra giống nhau; xong tự thưởng đúng 1 lần; ngày mới làm lại |
|  | J4 | Thành tựu mở khoá đúng điều kiện, cả chợ thấy, không mở trùng; chỉ chọn được danh hiệu đã có |
|  | J5–J6 | BXH tuần chỉ tính lãi cược; chốt tuần thưởng 3tr/2tr/1tr + danh hiệu, chốt 1 lần, lưu DB; sang tuần khi chưa kịp chốt vẫn giữ lãi tuần cũ |
| K. Đá gà | K1 | Gà mạnh tỉ lệ thấp hơn, tỉ lệ luôn trong 1,2–3,6 |
|  | K2 | Thắng nhận cược × tỉ lệ; ngoài sới không cược được; tiền treo được tính khi lưu |
|  | K3 | Trận luôn kết thúc trong 12 hiệp và có bên thắng (30 trận) |
|  | K4 | Vest: lãi đá gà +5% |
| L. Thầy đồ | L1 | Quẻ 20k, 1 lần/ngày, phải đứng ở Thầy đồ; Đại cát và Hung khoảng 15% |
|  | L2 | Đại cát: Ông Địa +20%, Hung −10% |
|  | L3 | Chữ chỉ mua ở Thầy đồ, đồ shop chỉ mua ở shop; chữ được lưu |
| M. Đồ hiếm và đồ Tết | M1 | Mỗi ngày 3 món hiếm khác nhau, ai cũng thấy giống nhau, giá 5–50tr |
|  | M2 | Mỗi món 3 cái cho cả server; món không bày bán thì không mua được; khởi động lại vẫn giữ số đã bán |
|  | M3 | Đồ Tết chỉ bán 31/01 → hết 10/02/2027 giờ VN |
| N. Góp ý, Telegram, Firebase | N1 | Góp ý quá ngắn bị từ chối, tối đa 5 lần/ngày, lưu DB kèm khu, gửi Telegram |
|  | N2 | Chưa điền token thì không gửi; cùng loại lỗi chỉ báo 1 lần mỗi 5 phút; thoát ký tự HTML |
|  | N3 | Cấu hình Firebase chỉ gửi xuống khi đủ biến môi trường |
| O. Lưu tiến độ | O1 | Lưu rồi nạp lại giữ điểm danh, nhiệm vụ, quẻ, thống kê, thành tựu, danh hiệu, lãi tuần, chữ |
|  | O2 | Dữ liệu hỏng trong DB không làm sập server |
|  | O3 | Điểm danh, cược đá gà qua tin nhắn; state có đủ phần mới |
| Q. Trò và sự kiện v5 | Q1–Q2 | Lô tô: 50k/vé, tối đa 3 vé, đủ hàng trước thì ăn hũ, hũ 95% của ít nhất 8 vé; vé 15 số khác nhau trong 1–45 |
|  | Q3 | Bốc lì xì: trả 50k, nhận đúng tiền trong bao đã chọn, chờ 1,5 giây giữa hai lần |
|  | Q6–Q9 | Rải lộc rơi chỗ đi tới được và phải đi ngang mới nhặt; Niên thú; công an; giảm giá không mua đi bán lại có lời |
|  | Q10–Q11 | Ném pháo trêu phải gần và có miễn nhiễm; không dịch chuyển tức thời được; đổi mật khẩu |
| R. Cân bằng | R1–R3 | Bầu cua đeo đủ đồ vẫn không có lời; bốc lì xì trả lại 90–95%; cược hết 6 con không thể lời chắc |
| V. Làng | V1–V3 | Mua đất, đấu giá (hoàn tiền, kéo dài giờ), xây nhà đúng giá và đúng chủ |
|  | V4–V6 | Trồng, tưới, thu hoạch, gà; lớn khi vắng nhà; không hái trộm được |
|  | V7–V9 | Vào nhà, xông đất, bày đồ; câu cá; làm nghề |
|  | V10–V13 | Sạp có sàn và trần giá, thuê vườn, bán nhà, tặng quà |
|  | V14–V17 | Lưu và nạp lại, dữ liệu hỏng, mọi nơi trong làng đi tới được, không tính BXH tuần, bấm loạn 4000 lệnh |
| An toàn | AN1–AN3 | Mã món lạ không mua được, tiền không thành NaN; đường dẫn lạ, gói quá lớn, lệnh lỗi, spam không sập server; một mạng tạo tối đa 20 tài khoản mỗi giờ |
| Quản lý, tỉ lệ | QL1–QL6 | Lệnh quản lý, chống giả danh, đuổi khỏi chợ; bảng tỉ lệ cộng đúng; chat và bảng lưu lại được; heo đất ngủ khi treo máy; deploy không làm mất phần chơi ở server cũ |
| Góp ý người chơi | GY1–GY2 | Lối ra mọi cổng thông suốt; ném pháo không được thì luôn báo lý do và không mất tiền |
| Cô Năm hàng xén | CN1–CN2 | Trừ đúng tiền, hàng hời mỗi ngày một cái và lưu lại được; không có vòng mua đi bán lại ăn lời |
| Tài sản | TS1 | Cây đang trồng tính nửa tiền giống, chín thì nửa giá nông sản |
| Nút bấm | NB1 | Đang đè nút thì bảng khoan vẽ lại, nhả tay vẽ bù, đè quá lâu vẫn vẽ tiếp |
| Dồn tiền | CG10 | Một người nhận từ mọi tài khoản mới tối đa 300k mỗi ngày; người chơi cũ không bị giới hạn |
| Nhà đất | LAU1 | Lầu: từ nhà ngói, đúng 10tr, một lầu; bày tối đa 30 món, chừa cầu thang, không đi bộ xuyên tầng, lưu và sang tay đúng |
| Độ mượt | DC1 | Người khác đi được nối đều giữa các lần nhận vị trí, đứng lại đúng chỗ, dịch chuyển xa thì nhảy ngay |
| Người làm | NL1–NL2 | Chủ vắng mới làm, chủ được đúng nửa phần lời, không trừ tiền mặt; tối đa 8 giờ mỗi ngày, vắng 3 ngày thì nghỉ; máy chủ ngủ vẫn tính đủ; bán đất, cho thuê, lưu rồi nạp lại đều đúng |
| Taxi, hồ sen, chùa, hồ sơ tài sản | TX1–TX2, HS1, TS9 | Đón rồi chở tới nơi mới có tiền, tính trong mức chung mỗi ngày, xe hơi 1 đến 2,5 triệu một giờ; hái sen phải đứng yên; thắp hương mỗi ngày một lần; tài sản cộng đúng tổng, người khác không xem được phần chi tiết |
| Rủ bạn | MB1 | Đủ ngày mới có quà, một lần, không tính nick cùng mạng, lưu qua khởi động lại |
| Lộc phủ | LP1 | Chủ biệt phủ điểm danh được thêm 300k, một lần mỗi ngày cho mỗi người và mỗi căn |
| Danh lam, IP khách | DL1, IP1 | Phải tới bục mới đóng dấu, mỗi nơi mỗi ngày một lần, thưởng đủ bộ một lần; chỉ tin IP do nginx trên cùng máy ghi |
| Ruộng làng | RU1–RU2 | Ra tận nơi mới thuê, đúng giá, mỗi người tối đa 2 thửa (thửa thứ hai 200k); đào mai gộp lại tối đa 2 luống mỗi thửa, không mua hay xây được; gia hạn, hết hạn giữ cây non tới khi chín, lưu rồi nạp lại đều đúng |
| Ngoại ô | NM1 | Đồng lúa, đình giữa hồ, chùa đi bộ tới được; không lọt ra ngoài bờ; lô đất cũ giữ nguyên chỗ; lái xe được ở cả ba nơi |
| Kiểu nhà, nhảy | NH1–NH7 | Chỉ chủ đất đổi được, trừ đúng tiền, lưu lại được; nhảy không dịch chuyển, bấm liên tục tính một cú; sửa cửa, hiên, tường và sàn bên trong; tên nhà; vào nhà từ sân; điểm đi nhanh nằm đúng khu; dời, xoay, cất đúng món đã chọn |
| Món mới | MD1 | Trồng dừa, làm mứt dừa và thịt kho, lời không hơn món cũ |
| Dời nhà | DN1 | Chỉ sang lô trống của mình, đúng phí, đồ đạc đúng chỗ, bếp và quán theo nhà, cây ở lại, tài sản chỉ giảm đúng phí |
| Vui hội | VH1–VH11 | Luật ô ăn quan luôn đủ 70 điểm, đúng lượt, không dính tiền; đèn và pháo trừ đúng tiền; sổ cá, nhiệm vụ tuần, hồ sơ không lộ tên đăng nhập, sổ lưu bút, kéo co, đố vui không lộ đáp án, thú cưng |
| Z. Chat | Z1 | Ai cũng nhận, chặn câu trống và gửi dồn, giữ 60 câu |
| Y. Bắn cá | Y1–Y5 | Trừ và trả tiền đạn, chặn lệnh sai, 6 ghế, hoàn vốn 94%, nhiệm vụ, đường tới sạp |
| X. Noel | X1–X5 | Tự mở và tự tắt theo ngày, quà mỗi ngày 1 hộp, ông già Noel rơi quà, đại chiến ném tuyết, giờ hẹn tối 24 |

### Kiểm tra tay trước mỗi buổi chơi

Các việc này test tự động không kiểm tra được:

- [ ] Mở 2 trình duyệt, đăng ký 2 tài khoản, đi lại thấy nhau, chat hiện bong bóng
- [ ] Đăng nhập cùng tài khoản ở máy thứ hai thì máy đầu hiện “Tài khoản đã vào ở nơi khác”
- [ ] Bảng chơi hiện đúng khi bước vào từng khu (laptop tự mở, điện thoại hiện nút nổi) và không che mất bàn
- [ ] Máy khác trong cùng wifi vào được địa chỉ IP:3979
- [ ] Cược xong tắt server ngay, bật lại, đăng nhập vẫn còn tiền (được hoàn cược nếu ván chưa trả); trên Atlas thấy collection players cập nhật
- [ ] Điện thoại thật (cả Android và iPhone): màn đăng nhập dùng được khi cầm dọc, vào chợ thì yêu cầu xoay ngang, joystick đi được, nút nổi mở/đóng bảng được
- [ ] Laptop vẫn đi bằng WASD, không hiện joystick
- [ ] Ngày đêm: mở link kèm `?time=21:30` thấy chợ tối và đèn lồng sáng; `?time=giaothua` thấy đếm ngược, máy quay ngước lên rồi pháo hoa
- [ ] Ra làng: mua đất, trồng cây, vào nhà, câu một con cá; hai người đấu giá cùng một lô
- [ ] Đo độ mượt trên máy yếu nhất và điện thoại cũ nhất trong nhóm; giật thì thử “Chế độ máy yếu” trong ⚙
- [ ] Có nhạc sau khi bấm “Vào chợ”, chỉnh âm lượng trong ⚙ được; iPhone không ở chế độ im lặng
- [ ] Gửi một góp ý, thấy tin Telegram tới (nếu đã cấu hình) và có bản ghi trong collection `feedback`
- [ ] Firebase Console → Analytics → Realtime thấy người đang chơi (nếu đã cấu hình)

## Kỹ thuật

Game gồm một server Node.js (`server.js` + `lib/` + `games/`, cần Node 20.19 trở lên) và một client chạy trên trình duyệt (`public/`), nói chuyện qua WebSocket; đăng ký/đăng nhập đi qua HTTP. Dữ liệu nằm ở MongoDB (Atlas), cấu hình bằng `.env` (`MONGODB_URI`, `MONGODB_DB`; không bắt buộc: `TELEGRAM_*`, `FIREBASE_*`). Hai thư viện ngoài là `ws` và `mongodb`, khoá phiên bản bằng `package-lock.json`, cài bằng `npm ci`.

Server giữ mọi thứ dính tới tiền, trình duyệt chỉ vẽ và gửi lệnh:

```
┌ Trình duyệt (mỗi người 1 tab) ┐   lệnh (JSON)   ┌ server.js (máy host, :3979) ┐
│ index.html + style.css        │ ──────────────▶ │ Xử lý lệnh                  │
│ world3d.js: vẽ chợ 3D         │    WebSocket    │ Vòng lặp 50 ms              │
│ game.js: di chuyển, bảng chơi │ ◀────────────── │ Phát state 15 lần/giây      │
└───────────────────────────────┘ state + toast   └─────────────────────────────┘
               ▲                                       ▲                 ▲
               └──────── public/shared.js ─────────────┘     test.js ────┘ (require)
                    (số liệu, khu, đồ, hằng số chung)
                                       server.js ──▶ MongoDB Atlas (players, sessions, feedback, seasons, meta)
                                       server.js ──▶ Telegram (cảnh báo) · trình duyệt ──▶ Firebase Analytics
```

Muốn biết tiền ai tăng hay giảm, đọc `games/` (từng khu) và `lib/progress.js` (lì xì, nhiệm vụ, BXH tuần). Client không tự tính tiền. Ngoài sơ đồ trên, server còn nối tới MongoDB qua `lib/store.js`: lúc khởi động nạp toàn bộ người chơi lên RAM, sau đó mỗi thay đổi được ghi ngay theo hàng đợi riêng từng người (`syncDirty` chạy sau mỗi message và mỗi nhịp 50 ms, chỉ ghi người có dữ liệu khác bản đã ghi).

### Các file

| File | Vai trò |
| --- | --- |
| `server.js` | HTTP + WebSocket, API đăng ký/đăng nhập, `/api/config`, góp ý, ghép các khu trong `GAMES`, vòng lặp, ghi MongoDB, cảnh báo khi bật/tắt/crash. Chỉ kết nối DB và mở cổng khi chạy trực tiếp; khi `test.js` gọi tới thì chỉ xuất hàm ra |
| `games/*.js` | Mỗi khu một file: `baucua`, `tetduong` (Tết dương lịch), `shop` (shop, Ông Địa, đồ hiếm, đồ Tết), `thaydo`, `daga`, `loto`, `boc` (cây lì xì), `events` (sự kiện cả chợ); `common.js` có kiểm tra tiền cược dùng chung |
| `games/village.js` | Làng: đất, nhà, vườn, gà, câu cá, nghề, sạp, hàng xóm. Mỗi lô đất lưu một bản ghi `lot:<số>` trong `meta`; túi đồ, mẻ đang làm, sạp nằm ở trường `village` của người chơi |
| `games/hoi.js`, `public/hoi.js` | Vui hội: đèn trời, pháo hoa, ảnh, sổ cá, hồ sơ; phần giao diện có thêm bàn ô ăn quan, kéo co, đố vui |
| `games/oaq.js`, `public/oaq-rules.js` | Ô ăn quan: ván đấu ở server, luật và máy tính nước dùng chung |
| `games/dovui.js` | 40 câu đố Tết, chỉ server đọc |
| `lib/core.js` | Danh sách người chơi, tiện ích, gửi tin, giờ (`core.clock` để test đổi ngày) |
| `lib/progress.js` | Lì xì, nhiệm vụ, thành tựu, danh hiệu, BXH tuần |
| `lib/telegram.js` | Gửi cảnh báo Telegram có hàng đợi và chống bão tin |
| `lib/store.js` | Lớp lưu trữ: `MongoStore` (collection `players`, `sessions`, `feedback`, `seasons`, `meta`) và `MemoryStore` (kho giả cho test), cùng giao diện |
| `.env.example` | Mẫu cấu hình. Copy thành `.env` rồi điền; `.env` nằm trong `.gitignore` |
| `public/audio.js`, `public/analytics.js` | Nhạc + hiệu ứng WebAudio; Firebase Analytics (tải từ gstatic khi có cấu hình) |
| `public/shared.js` | Hằng số dùng chung: bản đồ, vùng các khu, mặt bầu cua, đồ, giá (đồng), màu nhân vật, hàm ghi tiền `S.fmt` / `S.short` |
| `public/world3d.js` | Toàn bộ phần 3D: chợ, nhân vật và đồ mặc, gà, Niên thú, ngày đêm, pháo hoa, máy quay. Mọi thứ dựng bằng hình khối trong code, không dùng file model hay ảnh |
| `public/village-data.js` | Bản đồ và mọi số liệu của làng (dùng chung server và client). Khu chợ giữ toạ độ cũ nên làng có x âm; phòng trong nhà nằm ở y = 400 |
| `public/village3d.js` | Dựng làng 3D. Mỗi lô một cụm riêng, chỉ dựng khi tới gần và ẩn khi ở xa |
| `public/village-ui.js` | Bảng điều khiển làng, bản đồ, túi đồ, nút hành động |
| `public/vendor/three.min.js` | Thư viện three.js đã cắt gọn (548 KB, gửi đi khoảng 140 KB sau nén). Tạo lại bằng `npm run build:three` từ `tools/three-entry.js` |
| `public/game.js` | Màn đăng nhập/đăng ký, mạng, di chuyển (WASD theo hướng máy quay, hoặc joystick), lớp chữ 2D phủ lên trên (tên, chat, bảng hiệu), HUD, các bảng chơi, hướng dẫn |
| `public/index.html`, `style.css` | Khung trang và giao diện. Phần cho điện thoại nằm dưới các quy tắc `body.mobile` |
| `lib/guard.js` | Chống gian: giới hạn tài khoản mới, câu đố chống bot, sổ chuyển tiền |
| `games/xe.js` | Xe cộ: lái, chở bạn, chạy được cả trong khu vui chơi |
| `test.js` | 214 ca kiểm tra, xem mục Checklist logic |
| `start.bat`, `chay-test.bat` | Chạy server (kiểm tra `.env`, tự `npm ci` lần đầu), chạy test trên Windows |
| `render.yaml`, `.gitattributes` | Deploy lên Render; cố định kiểu xuống dòng (code LF, `.bat` CRLF) |

### Message giữa client và server

| Chiều | Message | Ý nghĩa |
| --- | --- | --- |
| HTTP POST | `/api/signup`, `/api/login` | Gửi `{username, password}`, nhận `{ok, session, user}` hoặc `{ok:false, error}` |
| HTTP POST | `/api/logout` | Gửi `{session}`, xoá phiên |
| Client → server | `join` | Vào chợ với `session`, tên hiển thị và ngoại hình |
| Client → server | `pos`, `chat` | Vị trí và hướng nhìn (15 lần/giây), câu chat |
| Client → server | `bc_bet`, `bc_undo` | Bầu cua |
| Client → server | `race_bet`, `race_undo`, `race_item` | Trường đua |
| Client → server | `cd_bet`, `cd_undo`, `cd_hit`, `cd_stand` | Sòng bài, kèm `kind`: `xidach` hoặc `cao` |
| Client → server | `buy`, `sell`, `equip`, `beg` | Shop, Ông Địa, mua chữ (`buy` ở Thầy đồ) |
| Client → server | `dg_bet`, `dg_undo` | Đá gà, kèm `side`: 0 Đỏ, 1 Xanh |
| Client → server | `que`, `lixi`, `title`, `feedback` | Xin quẻ, điểm danh, chọn danh hiệu, gửi góp ý `{kind, text}` |
| Server → client | `chat` | Một câu chat mới (`c`: `i` mã người, `n` tên, `s` câu, `at` giờ); `welcome` kèm `chats` là các câu gần nhất |
| Client → server | `bn_sit`, `bn_leave`, `bn_shot`, `bn_hit` | Bắn cá: ngồi, rời, bắn (`b` mã đạn, `a` góc, `bet`), báo trúng (`b`, `f` mã cá) |
| Server → client | `bn` | Bắn cá: ghế, cá mới, phát bắn của người khác, cá bị hạ |
| Client → server | `lt_buy`, `lt_undo`, `boc` | Lô tô; bốc bao thứ `i` (0–8) |
| Client → server | `ev_hit`, `emote`, `prank`, `tutorial` | Ném pháo vào Niên thú; biểu cảm; trêu người đứng gần; đã xem hướng dẫn |
| Client → server | `hoi_den`, `hoi_phao`, `kyluc`, `prof` | Thả đèn `{text}`, bắn pháo hoa, xin kỷ lục cá, xem hồ sơ `{id}` |
| Client → server | `oq_bot`, `oq_inv`, `oq_ans`, `oq_go`, `oq_quit` | Ô ăn quan: đánh máy `{lv}`, rủ `{to}`, trả lời `{ok}`, đi `{i, dir}`, bỏ ván |
| Client → server | `ev_ans` | Trả lời đố vui `{v}`; kéo co dùng chung `ev_hit` |
| Server → client | `hoi` | Kết quả `kyluc`, `prof` |
| HTTP POST | `/api/password` | Đổi mật khẩu |
| Server → client | `fx`, `tp` | Hiệu ứng (pháo, Niên thú trúng đòn…); kéo người chơi về vị trí đúng khi đi nhanh quá mức cho phép |
| HTTP GET | `/api/config` | Cấu hình Firebase cho trình duyệt (hoặc `null`) |
| Server → client | `fb_result` | Kết quả gửi góp ý |
| Server → client | `welcome` | Id, tên đăng nhập và vị trí của người chơi |
| Server → client | `auth_fail`, `kicked`, `error` | Phiên sai/hết hạn; tài khoản vừa vào ở máy khác (kèm đóng kết nối mã 4001); lỗi máy chủ |
| Server → client | `state` | 15 lần/giây. Phần `s` chung (người đang online kèm danh hiệu, `top` 10 tài sản, `week` BXH tuần, các bàn, `daga`, `shop` đồ hiếm hôm nay), phần `me` riêng từng người (kèm `prog`: lì xì, nhiệm vụ, quẻ, thành tựu, danh hiệu, lãi tuần) |
| Client → server | `v_…` | Lệnh của làng, ví dụ `v_land`, `v_plant`, `v_stock`, `v_go` (xem cuối `games/village.js`) |
| Server → client | `vil` | Đất và sạp: gửi trọn bộ khi vào chợ, sau đó chỉ gửi lô hoặc sạp vừa đổi |
| Server → client | `toast` | Thông báo, loại `win`, `lose`, `secret`, `big`, `ach` |

Bài của người khác và lá úp của nhà cái chỉ được gửi đi khi lật bài, nên mở công cụ lập trình của trình duyệt cũng không soi được.

### Chạy trên AWS Lightsail (đang dùng)

Máy Ubuntu tên `chotet`, code ở `~/tet-2026` (nhánh `main`), chạy bằng systemd service `chotet`, chỉ nghe ở `127.0.0.1:3979`. Địa chỉ chính: **https://chotet.site**. nginx đứng trước nhận cổng 80, 443, giữ chứng chỉ Let's Encrypt (certbot tự gia hạn) và ghi IP thật vào `X-Real-IP`. Cài lại từ đầu: `sudo bash tools/https.sh chotet.site`, nhớ mở cổng 443 ở mục Networking của Lightsail. Khi có code mới: chạy test, push lên `main`, mở terminal của máy rồi chạy `git pull --ff-only && npm ci --omit=dev && sudo systemctl restart chotet`, cuối cùng xem `/healthz`. Khởi động lại làm người chơi rớt vài giây. Xem nhanh tình hình chợ: `node tools/soi-cho.js` (chỉ đọc).

### Chạy trên Render (đã ngưng, giữ lại để tham khảo)

Repo có sẵn `render.yaml` (Blueprint): web service Node, gói Free, region Singapore, build `npm ci --omit=dev`, chạy `node server.js`, health check `/healthz`, tự deploy mỗi lần push lên `main`. Cách tạo: Render Dashboard → New → Blueprint → chọn repo → Apply.

- Server tự đọc cổng từ biến `PORT` mà Render cấp, client tự dùng `wss://` khi trang chạy HTTPS.
- `MONGODB_URI` khai báo trong `render.yaml` với `sync: false`: giá trị điền trên dashboard (dịch vụ → Environment), không nằm trong repo. `MONGODB_DB` = `chotet`.
- Atlas cần cho phép IP `0.0.0.0/0` vì Render gói Free không có IP cố định.
- Thiếu `MONGODB_URI` hoặc không kết nối được thì server báo lỗi và dừng, Render sẽ hiện deploy thất bại kèm log.
- Khi Render tắt hoặc deploy lại, server nhận `SIGTERM`, ghi nốt hàng đợi vào MongoDB (tối đa 5 giây) rồi thoát.
- Gói Free vẫn ngủ sau 15 phút không ai vào (lần vào đầu chờ khoảng 1 phút), nhưng **tiền không còn mất** vì đã lưu ở MongoDB.
- Telegram và Firebase là tuỳ chọn: khai báo trong `render.yaml` với `sync: false`, điền trên dashboard nếu muốn. Telegram báo: server mở (kèm commit), tắt (Render dừng/deploy lại), crash, lỗi kết nối hoặc ghi MongoDB (tối đa 1 tin mỗi 5 phút), người đăng ký mới, góp ý mới.

### Thêm một khu chơi mới

1. Khai báo vùng của khu trong `S.ZONES` (`shared.js`), cộng các hằng số giá và tỉ lệ (tính bằng đồng).
2. Tạo `games/<khu>.js` xuất `{ open, tick(t, dt), handlers, pending(token), pub(t), me(p) }` theo khuôn `games/daga.js`: các giai đoạn đặt cược / chơi / kết quả, trả tiền xong đặt `paid = true`, gọi `P.round(p, '<khu>', lãi)` để tính nhiệm vụ, thành tựu, BXH tuần. Giữ lợi thế nhà cái khoảng 1–10% và đo bằng mô phỏng trước khi giao.
3. Thêm module vào mảng `GAMES` trong `server.js` và thêm phần `pub` vào `broadcast`. Vòng lặp, `openMarket`, `pendingFor` (hoàn cược khi tắt server) và định tuyến message tự chạy theo mảng này.
4. Khai báo chỗ không đi qua được trong `shared.js` (server và trình duyệt dùng chung `S.solidAt`), dựng khu bằng hình khối trong `world3d.js`, thêm bảng hiệu vào `SIGNS` trong `game.js`. 1 ô bản đồ = 1 đơn vị 3D.
5. Thêm bảng chơi `sideXxx`, nhãn nút nổi trong `zoneBtnLabel`, `data-act` cho nút bấm, âm thanh trong `stateSounds`.
6. Nếu có nhiệm vụ mới thì thêm vào `S.QUESTS`. Thêm test vào `test.js`, cập nhật tài liệu này, file `DESIGN.md` và Nhật ký.

### Ghi chú khi mở rộng hơn 6 người

Game chưa đặt giới hạn số người, và test H1, H2 đã chạy đúng với 8–12 người. Khi đông hơn nữa, có vài chỗ cần xem lại:

- **Phần 3D:** mỗi nhân vật tốn thêm hình khối để vẽ. Đông hơn khoảng 20 người thì nên đo lại độ mượt trên điện thoại.
- **Lượng dữ liệu `state`:** tăng theo số người × 15 lần/giây. Với 20 người vẫn ổn trong mạng LAN, xa hơn nữa thì chỉ gửi phần thay đổi.
- **Sự kiện:** số bao lì xì và máu Niên thú đã tăng theo số người; chưa thử với hơn 12 người.

Dữ liệu nằm ở MongoDB nên đông người không còn vấn đề ghi file. Server vẫn giữ toàn bộ người chơi trên RAM và chỉ chạy được 1 bản (không tăng số instance trên Render), vì trạng thái các bàn không chia sẻ giữa nhiều server.

## Nhật ký, backlog và phản hồi

Bản mới nhất là v7.28.0 (26/12/2026): khu Danh lam, địa chỉ https://chotet.site. Bản v7.27: chạy taxi, hồ sen, chùa làng, thuê hai thửa ruộng, chi tiết tài sản. Bản v7.26.0: mứt dừa, thịt kho hột vịt. Bản v7.25.0: dời nhà sang lô khác. Bản v7.24.0: Vui hội, ô ăn quan, thú cưng, kéo co, đố vui, nhiệm vụ tuần. Bản v7.23.0: xây thêm lầu. Bản v7.22.0: tài khoản mới oẳn tù tì cho vui, không ăn tiền. Bản v7.21.1: tài sản tính cả cây đang trồng. Bản v7.21.0: bếp, chuồng, quán đặt được ở các căn khác nhau. Bản v7.20.2: nút bấm một lần là ăn. Bản v7.20.1: chặn gom tiền từ nhiều tài khoản mới. Bản v7.20.0: ruộng thuê trồng được 2 luống đào, mai. Bản v7.19.0 chạy mượt hơn. Bản v7.18.0 (25/12/2026): thuê người làm vườn. Bản v7.17.0 (25/12/2026): thuê ruộng ở Đồng lúa. Bản v7.16.0 (25/12/2026): món tự làm bán được giá hơn. Bản v7.15.0 (25/12/2026): xe vào được khu vui chơi. Bản v7.14.0 (25/12/2026): mở rộng bản đồ. Bản v7.13.0 (25/12/2026): nghề đặt ở đúng một nhà. Bản v7.12.0 (25/12/2026): sắp đồ bằng cách chạm sàn. Bản v7.11.0 (25/12/2026): bảng Kiếm tiền ghi lãi mỗi giờ của chuồng. Bản v7.10.0 (25/12/2026): thành tựu cho việc ở nhà và chợ. Bản v7.9.0 (25/12/2026): nhắc việc nhà. Bản v7.8.0 (25/12/2026): mâm cỗ làng cả chợ cùng góp, giới hạn giao đơn giữ qua lần khởi động lại. Bản v7.7.0 (25/12/2026): rút món và trả giá tuỳ ý ở đấu giá, thu và chăm hết chuồng, vá dồn tiền qua nhiều phiên. Bản v7.6.0 (25/12/2026): bảng cách kiếm tiền, chặn bot ở chuồng và đơn hàng. Bản v7.5.0 (25/12/2026): đấu giá đồ, chuồng và quán hiện trên cảnh 3D. Bản v7.4.0 (25/12/2026): khách mặc cả ở sạp, vá kẽ hở mua đi bán lại. Bản v7.3.0 (25/12/2026): vẽ lại hình đua con giáp và đá gà. Bản v7.2.1 (25/12/2026): khung chat không đè bảng ở cửa sổ hẹp. Bản v7.2.0 (25/12/2026): nghề ở nhà, quán, đơn hàng, nhà đẹp, logo và nút rủ bạn. Bản v7.1.0 (24/12/2026): xe đạp, đặt đồ dễ hơn. Bản v7.0.2 (24/12/2026): sửa hai lỗi giao diện. Bản v7.0.1 (24/12/2026): vá lỗ hổng trả đồ mua lầm. Bản v6.8 (24/12/2026): sửa nhà trong ngoài, đặt tên nhà. Bản v6.7.1 (24/12/2026): bảng tỉ lệ không mất lượt khi deploy. Bản v6.7 (24/12/2026): tiến lên miền Nam. Bản v6.6 (24/12/2026): kiểu nhà và nút nhảy. Bản v6.5 (24/12/2026): cô Năm hàng xén ở chợ quê. Bản v6.4.1 (24/12/2026): sửa hai lỗi người chơi góp ý. Bản v6.4 (24/12/2026): công cụ quản lý, bảng tỉ lệ, lưu chat, heo đất ngủ khi treo máy. Bản v6.3.2 (24/12/2026): bắn cá chạm là bắn ngay. Bản v6.3.1 (24/12/2026): vá an toàn. Bản v6.3 (24/12/2026): khung chat chung, máy quay hết xoay vòng. Bản v6.2 (23/12/2026): thêm sạp bắn cá ông Cường, góc nhìn theo nhân vật, giao diện mới. Bản v6.1 (23/12/2026): thêm sự kiện Noel. Bản v5.0 (22/12/2026): chợ chuyển sang 3D, bỏ hết trò bịp, cân bằng lại mọi trò cược, thêm lô tô, cây lì xì, oẳn tù tì, 4 sự kiện cả chợ. Độ mượt trên máy và điện thoại thật chưa đo; chưa có buổi chơi thật nào với bản này.

### Nhật ký phiên bản

| Ngày | Bản | Thay đổi |
| --- | --- | --- |
| 02/01/2027 | v8.41.0 | Bảy món bày trong nhà: bếp nấu, tủ lạnh, chạn bát, lò sưởi, ghế bành, đèn cây, bàn làm việc; hai bộ sưu tập Căn bếp ấm, Góc lò sưởi (12 bộ, 49 món). Ghế bành và bàn làm việc ngồi được. |
| 02/01/2027 | v8.40.0 | Mẫu bày trí (`v_mau`, `V.MAU` = 3 mẫu mỗi người): lưu cách bày của sân, tầng dưới hay lầu, bấm là bày lại bằng đồ trong túi; lưu theo toạ độ trong phòng nên dời nhà vẫn dùng được. |
| 02/01/2027 | v8.39.0 | Tiệc tại nhà (`games/tiec.js`, `V.TIEC`): chủ nhà mở 10 phút, cả chợ nhận lời mời và vào thẳng nhà, 30 phút mới mở lại được. Không dính tiền, chỉ nhớ trong bộ nhớ. Phòng có dây cờ, bóng bay, cầu gương, giấy vụn. |
| 02/01/2027 | v8.38.0 | Chó mèo đi dạo quanh chỗ đặt (`V.thuDi`, bán kính `V.THU_XA` = 1,8 ô), tính theo giờ máy chủ nên máy nào cũng thấy cùng một chỗ mà không tốn gói tin; chân, đuôi cử động, mèo nghỉ thì nằm cuộn. Đang chọn món để sắp thì chúng về đúng chỗ. |
| 01/01/2027 | v8.37.0 | Sạp bắn cá tính bằng điểm: 1.000 xu chợ = 1 xu ông Cường = 50 điểm (`BANCA.XU`, `DIEM`, `DV` = 20 xu chợ một điểm). 43 mức đạn từ 1 tới 500 điểm, giữ nút để chạy nhanh, chạm số để chọn thẳng. Phiếu theo cỡ đạn tính bằng `S.bnVe`, cỡ súng bằng `S.bnBac`; bình Siêu Pháo giữ một số lẻ. |
| 01/01/2027 | v8.36.0 | Nhà: bộ vải `V.STYLE.vai` (bảy kiểu) đổi màu sofa, thảm, chăn, rèm, đệm ghế bàn ăn và xích đu cùng lúc; hình lấy màu qua `vai()` trong village3d.js. Vòng vẽ của chợ hẹn khung sau trước khi vẽ, một khung lỗi không làm đứng hình. |
| 01/01/2027 | v8.35.0 | Sạp bắn cá: 8 trùm mới và 15 nhóm trùm đi chung, 21 nhân vật vẽ lại có khớp tay chân và sắc nét hơn, hệ số nhảy ngay trên súng từng người (bỏ vòng quay). Quầy đổi xu ông Cường: `seats[i].xu` là phần xu chợ đã đem đổi, tiền vẫn nằm trong `p.money` nên không mất khi rớt mạng; hiện trong sạp nhân `BANCA.OC` = 50. Bỏ laser, bom, ngư lôi, khoá mục tiêu; Siêu Pháo có nút riêng. Sổ cá thêm ngăn `caDex3`. |
| 01/01/2027 | v8.34.0 | - **Thêm**: tám món treo tường (liễn đỏ, tranh cá chép, dây pháo, lịch, rèm, đồng hồ, tranh non nước, gương), mỗi tầng treo 8 món, đếm riêng với đồ dưới sàn (`V.TREO`); hai bộ sưu tập mới. Lầu bày được 30 món (trước là 15), ntpt_ góp ý. |
| 01/01/2027 | v8.33.0 | - **Thêm**: năm kiểu ánh sáng trong nhà (đèn chùm vàng, dãy đèn lồng, đêm trăng, dải đèn tím hồng, trời sao), xem thử rồi mua như tường và sàn (`V.STYLE.light`). |
| 01/01/2027 | v8.32.0 | - **Thêm**: 16 món bày nhà mới (sofa, piano, bàn ăn, tủ áo, đồng hồ quả lắc, máy hát, gấu bông, mèo, mâm ngũ quả, chậu cây; ngoài sân có bàn ghế đá, đèn vườn, cây đào, cây mai, chum, võng); ngồi, nằm, đàn, vuốt ve được (`V.DUNG`, `v_dung`, trường `ng` trong tin trạng thái); tám bộ sưu tập, đủ bộ cộng `V.SCORE.bo` điểm nhà đẹp (`V.BONHA`). |
| 01/01/2027 | v8.31.8 | - **Sửa**: iPhone mở game trong Zalo mà loa chưa bật được thì chạm lần sau tự bật lại; cửa sổ hẹp thì nút CHÈO, GIẬT CẦN không lệch sang cột nút. |
| 01/01/2027 | v8.31.7 | - **Sửa**: cửa sổ hẹp thì thẻ việc cho người mới nằm bên phải, không đè khung chat. |
| 01/01/2027 | v8.31.6 | - **Sửa**: cửa sổ hẹp thì nút việc to (Ra ngoài, Chặt tre...) không đè bảng bên phải, bày đồ trong nhà bấm được hết. |
| 01/01/2027 | v8.31.5 | - **Sửa**: bấm một lô trên bản đồ làng thì dòng thông tin và nút Tới đây luôn hiện, không phải cuộn xuống; cửa sổ hẹp thì nút Khoe không đè bảng bên phải và ô chat. |
| 01/01/2027 | v8.31.4 | - **Hộp hỏi của game**: đăng xuất và lời báo máy chưa vẽ được 3D dùng hộp riêng của chợ, bỏ hộp mặc định của trình duyệt. |
| 01/01/2027 | v8.31.3 | - **Bảng tin**: ảnh giữ 7 ngày thay vì 30 ngày. |
| 01/01/2027 | v8.31.2 | - **Sửa**: cửa sổ hẹp thì thông báo không còn bị bảng trò chơi che nửa câu; màn hình thấp thấy trọn ba vé lô tô. |
| 01/01/2027 | v8.31.1 | - **Sửa**: đang viết lời ghi cho ảnh trong sạp bắn cá thì phím chữ không còn điều khiển súng, súng tự bắn tạm dừng; phím P chụp được cả ở bắn cá và phòng chơi. Công cụ tặng xu gửi kèm lời chúc. |
| 01/01/2027 | v8.31.0 | - **Bảng tin**: nút 📰 và 📸 (phím P). Chụp cảnh đang chơi (chợ, bắn cá, phòng chơi), máy đóng khung có tên và chuyện vừa làm được, đăng cho cả chợ xem; thả ❤️😂😮, bình luận, trang riêng, thông báo. Ăn cá lớn, nổ hũ, hạ trùm, thắng phòng chơi, sắm đồ, xây nhà, bày đồ thì hiện nút Khoe, nội dung khoe do máy chủ ghi. Ảnh giữ 30 ngày, không giới hạn số bài. Ảnh nằm ở thư mục `anh-bang-tin` trên máy chủ (không lên git), gửi qua `POST /api/anh`. Trang quản lý có mục xoá bài, cấm chat và đăng ảnh, tắt cả bảng tin. |
| 30/12/2026 | v8.30.4 | Vượt chướng ngại vật và Đua xe: bạn máy về đích không còn cắt giờ của người chơi, bạn máy chạy vừa sức |
| 30/12/2026 | v8.30.3 | Bảng xếp hạng góc phải thu gọn được còn một dòng, máy nhớ lựa chọn (góp ý của ntpt_) |
| 30/12/2026 | v8.30.2 | Bếp Tết: câu nhắc nằm góc dưới, không che phiếu món khách gọi |
| 30/12/2026 | v8.30.1 | Đua xe dễ thở hơn cho người mới (góp ý của ntpt_): sức bạn máy chênh nhau nhiều hơn, bỏ xa người chơi thì chậm lại. Trốn tìm đứng sát tường thì nhìn từ trên xuống |
| 30/12/2026 | v8.30.0 | Bản đồ nhỏ ở góc màn hình (góp ý của quocbao), bật tắt trong Cài đặt. Mũi tên giá ở Chợ quê tính cả phần giảm vì bán nhiều, có ghi còn bao nhiêu phần trăm (góp ý của ledinhhuy). Đứng lọt trong vật cản thì bước ra được |
| 30/12/2026 | v8.29.0 | Bếp Tết hỗn loạn (`games/phong-beptet.js`, `public/bep-tet.js`) và Vượt chướng ngại vật (`games/phong-vuot.js`, `public/vuot.js`), đủ sáu trò mới. Máy quay ở Trốn tìm không chui vào tường, Ma sói gọn lại trên điện thoại |
| 30/12/2026 | v8.28.0 | Hai trò 3D mới: Đua xe quanh làng (`games/phong-duaxe.js`, `public/dua-xe.js`) và Trốn tìm hoá đồ vật (`games/phong-trontim.js`, `public/tron-tim.js`). Bản đồ dùng chung `public/tro-luat.js`, sân khấu 3D chung `public/tro3d.js` vẽ bằng bộ vẽ của chợ (lúc chơi thì chợ nghỉ vẽ) |
| 30/12/2026 | v8.27.0 | Hai trò mới ở quảng trường: Vẽ hình đoán chữ (`games/phong-vehinh.js`, `public/ve-hinh.js`) và Ma sói làng Tết (`games/phong-masoi.js`, `public/ma-soi.js`). Khung phòng chơi chung `games/phong.js`, `public/phong.js`: lập phòng, bạn máy, rủ cả chợ, chat, thưởng 3 ván đầu mỗi ngày, Khăn đóng thêm 5%. Vui hội có thẻ Trò mới |
| 30/12/2026 | v8.26.0 | Bắn cá: thêm tám trùm (`public/banca-vua.js`: Sứa Nữ Hoàng, Rồng Băng, Khủng Long Biển, Tàu Ngầm Hải Tặc, Cá Mập Máy, Dê Vàng Đinh Mùi, Cá Quỷ Núi Lửa, Cá Voi Pháo Hoa), trùm ra dày hơn (25 tới 39 giây). Cá có kiểu bơi riêng `f.di`: vọt rồi lướt, lộn vòng, quay đầu, trùm lượn giữa bể; quẫy nhanh chậm theo tốc độ, quay đầu thì lật mình. `/healthz` báo số người đang chơi |
| 30/12/2026 | v8.25.1 | Vá gấp: bản 8.25.0 sót một biến máy quay đường đua nên bước đi là cảnh 3D dừng; công cụ dò tên biến nay soát cả tệp 3D. Hạ mức hình tự chỉnh cho nhẹ lại, lưới nắng bắn cá chỉ vẽ ở mức Đẹp nhất |
| 30/12/2026 | v8.25.0 | Bỏ hẳn oẳn tù tì, xổ số (vé chưa dò được hoàn đủ xu một lần), đua con giáp, tiến lên, xì dách, cào. Bầu cua đổi sáu hình: rồng, tàu thuỷ, xe tăng, cá, bầu, máy bay. Tết dương lịch tới 4/1 (`games/tetduong.js`, `public/tet-duong.js`): quà mỗi ngày, mừng tuổi 0 giờ, cây điều ước, mưa sao, quảng trường 2027. Hình nét hơn: chọn mức hình trong ⚙, bể bắn cá vẽ đúng cỡ màn, thêm lưới nắng và bóng đổ |
| 30/12/2026 | v8.24.0 | Bớt giật và mất cảnh 3D: giới hạn số điểm ảnh vẽ (`netVua`), màn nét bỏ khử răng cưa, chạy tối đa khoảng 85 hình/giây, bóng đổ vẽ cách khung, dựng sẵn shader lúc đăng nhập, bể cá tự giảm nét khi chậm. Card đồ hoạ mất cảnh thì tự dựng lại ở chế độ nhẹ, không được thì có hướng dẫn và nút thử lại; báo khi trình duyệt vẽ bằng CPU. Ca test NHE1 |
| 30/12/2026 | v8.23.0 | Đơn vị trong game đổi từ đồng sang xu (`S.fmt`, `S.short`), số giữ nguyên; `tools/tang-xu.js` tặng xu một lần cho mọi tài khoản (chạy lúc tắt game, mỗi tên đợt chỉ một lần); trang quản lý tự đặt được đường dẫn. Ca test XU1 |
| 30/12/2026 | v8.22.0 | Chợ chỉ mở cho bạn bè: phải có mã mời mới thấy trang (`lib/cua.js`, tệp `.ma-vao`), quản lý duyệt từng nick, trang quản lý ở đường dẫn ẩn (`lib/quanly.js`, `lib/quan-ly.html`, tệp `.duong-quan-ly`): duyệt, khoá, đuổi, xoá tài khoản, bật tắt trò, đóng chợ, đổi mã. Lá thư tặng kèm cảnh báo chỉ để giải trí, đồng ý mỗi ngày (`p.dy`), nhắc nghỉ mỗi 30 phút. Bỏ Giải Phú Ông tiền thật và mã MoMo, đổi tên Xổ số Ngọc Nhân, thống kê Google mặc định tắt (`THONG_KE=1` mới bật). Ca test CV1, CV2, QL1 đến QL4 |
| 30/12/2026 | v8.21.0 | Mở bản đồ ra biển (y tới 178): **biển đảo** Phú Quốc, Côn Đảo, Lý Sơn, Cô Tô nối nhau bằng cầu gỗ từ ba cầu tàu, bộ dấu thứ năm thưởng 200k, thành tựu Ra khơi, đi nhanh `dao`; cáp treo, rùa con, thuyền buồm, hải đăng quay (`public/dao3d.js`, `V.DAO`). Ca test DL1, WEB2 (mã 3D chỉ gọi thứ có trong three.js bản gọn). Sửa bắn cá: sóng lớn không cuốn trận Sơn Tinh, Thuỷ Tinh, hoà thì báo; người đầu Bảng vàng tự phá kỷ lục vẫn được báo; tắc kè không nhảy màu khi đóng băng lần hai (`m0`); thác Bản Giốc chảy lặp đúng. Ca test BN37 |
| 30/12/2026 | v8.20.0 | Bắn cá: cảnh bể thứ mười một Chợ nổi Cái Răng (`BancaArt.scene(10)`): đáy ghe, cây bẹo, lục bình, dừa nước |
| 30/12/2026 | v8.19.0 | Bắn cá: trống đồng Đông Sơn (`trongdong`, sp `trong`, `C.TRONG`) ×24, hạ được thì cả bể nhân đôi phiếu 15 giây, cộng dồn với Giờ vàng; tiền không đổi; 95 loài. Ca test BN36 |
| 30/12/2026 | v8.18.0 | Bắn cá: cá tắc kè đổi màu (`tacke`, sp `mau`, `S.bnMau`), 2,6 giây một màu ×10, ×24, ×60, cơ hội hạ đổi theo nên hoàn vốn không đổi; 94 loài. Cửa sổ máy tính thấp dưới 520px: nút không còn đè khung chat. Ca test BN35 |
| 30/12/2026 | v8.17.0 | Bắn cá: Sơn Tinh đấu Thuỷ Tinh (`C.DAU`, `tranMo`, `tranDanh`, `tranXet`): 1/5 lượt trùm hai bên vào bể từ hai phía, hoàn vốn không đổi, ai trúng bên thua đủ 8 phát được 60 phiếu, người hạ thêm 40. Ca test BN34 |
| 30/12/2026 | v8.16.0 | Bắn cá: hai trùm mới Mai An Tiêm cưỡi dưa hấu (×60 tới ×180) và Sơn Tinh dời núi (×70 tới ×200), 93 loài (`public/banca-son.js`). Ca test BN33 khoá thứ tự loài vì sổ cá lưu theo số thứ tự |
| 30/12/2026 | v8.15.1 | Năm tệp mã 3D cũng mang dấu nội dung (importmap trong trang chủ), mở lại game gần như không phải tải gì |
| 30/12/2026 | v8.15.0 | Bắn cá: sáu linh vật ngồi cạnh súng (rùa, cóc tía, gà trống, mèo thần tài, lân, rồng), đổi bằng phiếu, nhảy mừng khi chủ ăn từ ×10, danh hiệu Sáu linh vật (`public/banca-vat.js`, stats `caLinh`, `caLinhCo`). Ca test BN31, BN32. Tệp mã và style mang dấu nội dung `?v=`, máy khách giữ mãi, chỉ tải lại tệp đã đổi (server.js `dauMa`). Ca test WEB1 |
| 30/12/2026 | v8.14.0 | Bắn cá: cảnh thứ mười Động Phong Nha (thạch nhũ, măng đá, pha lê, thuyền rồng ở cửa động); ba đội hình Sóng lớn mới: mũi tên, lồng đèn, cá mập háu đói rượt đàn cá |
| 30/12/2026 | v8.13.0 | Bắn cá: Bảng vàng hôm nay, mỗi người một cú ăn hệ số cao nhất trong ngày, phá kỷ lục từ ×50 thì cả bể thấy, nửa đêm trao 600, 400, 200 phiếu cho ba người đầu (lưu trong bản ghi `jackpot`, ô `bang`). Ca test BN30 |
| 30/12/2026 | v8.12.0 | Bắn cá: đôi sam ×14 đi có đôi, hạ một con thì con còn lại gấp đôi hệ số (và khó gấp đôi, hoàn vốn không đổi); 91 loài. Sửa: giải đua phiếu tuần có thể mất thưởng lúc sang tuần, sập máy ngay sau đó thì trao nhầm hạng 4 tới 6; cá bống con bơi lúc bể đóng băng; cá chép lên nấc bị tính là hạ trùm trong hành trình; thông báo che biển Ải. Ca test BN28, BN29 |
| 30/12/2026 | v8.11.1 | Khởi động lại máy chủ êm hơn: trước khi tắt thì báo "Chợ đang lên bản mới", vào lại đúng chỗ đang đứng và đúng ghế bắn cá trong vòng 5 phút (lib/chocu.js, bản ghi meta `chocu`). Ca test CC1 |
| 30/12/2026 | v8.11.0 | Bắn cá: trùm chung thứ ba Hồ Tinh chín đuôi, thay phiên với Thuồng Luồng và Ngư Tinh; trúng có thể rơi ×2, ×9, ×100, mất máu thì đuôi cụp dần rồi nổi giận; hoàn vốn như mọi con. 90 loài |
| 30/12/2026 | v8.10.1 | Sổ cá có nút lọc: tất cả, cá nhỏ, cá lớn, có phép, trùm, chưa có; bảng loài đưa lên đầu, luật chơi xuống dưới |
| 30/12/2026 | v8.10.0 | Bắn cá: cá bống mẹ ×22 (khăn mỏ quạ, giỏ cơm như truyện Tấm Cám), hạ được thì chín cá bống con bung ra từ chỗ đó và toả khắp bể, hoàn vốn không đổi; 89 loài. Ca test BN27 |
| 30/12/2026 | v8.9.1 | Người mới: hết hướng dẫn từng bước thì có thẻ nhỏ chỉ việc kế tiếp trong Sổ tân thủ kèm nút Tới đó, bấm Để sau là thôi nhắc; ẩn khi đang mở bảng trò chơi |
| 30/12/2026 | v8.9.0 | Bắn cá: Đua phiếu tuần, phiếu kiếm cả tuần cộng dồn, sang thứ Hai trao 5.000, 3.000, 2.000 phiếu cho ba người đầu (sổ chốt tuần lưu cùng hũ Thần Tài); nút khoe ảnh không còn đè lên các bảng. Ca test BN26 |
| 30/12/2026 | v8.8.0 | Bắn cá thêm sáu loài (banca-roi.js): Chú Tễu múa rối nước ×95, Chú Cuội cưỡi cây đa ×130, kỳ nhông biển, ốc mượn hồn, cá ngừ vây vàng, cá thỏi vàng; cả thảy 87 loài |
| 30/12/2026 | v8.7.0 | Bắn cá: Hành trình biển Đông 40 ải qua 8 vùng biển (hạ đúng loài, đủ số, cá lớn, trùm, cá có phép, liên hoàn), xong ải có phiếu, hết vùng báo cả chợ, thành tựu Thuyền trưởng biển Đông. Vá: cá chép lên nấc làm màn hình bắn cá khựng một giây, đạn kiểu của người khác vẽ thiếu, khoá mục tiêu nhìn đúng hệ số hiện tại, ít tiền thì ba tia tự về một tia, ăn nấc từ ×40 có nút khoe ảnh. Ca test BN25 |
| 30/12/2026 | v8.6.0 | Bắn cá thêm Cá mập háu đói: chừng một giây nuốt một con cá nhỏ gần miệng, nuốt con nào hệ số cộng thêm con đó (×30 tới ×150), thân to dần; con bị nuốt thì đạn đang bay được trả. 81 loài. Ca test BN24 |
| 30/12/2026 | v8.5.0 | Sổ tân thủ: mười việc làm quen chợ (chat, xin quẻ, bắn cá, gắp thú, nuôi cá, câu cá, kiếm củi, xưởng, danh thắng, bầu cua), xong việc nào thưởng ngay việc đó, đủ mười việc thêm 300k và danh hiệu Dân chợ chính hiệu; mỗi tài khoản một lần. Ca test TT1 |
| 30/12/2026 | v8.4.0 | Hồ sơ người chơi có tủ khoe: cấp tay súng, sổ cá, huy chương, con ăn lớn nhất, thú bông; thanh tab Vui hội chia hàng cho dễ đọc |
| 30/12/2026 | v8.3.0 | Bắn cá: Lạc Long Quân, Tiên cá gảy đàn, cá nóc hòm, cá chuồn, rắn biển khoang, tôm hùm xanh (banca-long.js); 80 loài |
| 30/12/2026 | v8.2.0 | Bắn cá: chế độ chùm ba tia (nút bnTia, phím R), giãn nhịp 400 ms để khớp giới hạn tốc độ bắn của máy chủ |
| 30/12/2026 | v8.1.0 | Bắn cá: Cá Chép Vượt Vũ Môn, trùm trúng không chết mà lên nấc ×25, ×50, ×90, ×180 (`nac` trong FISH, `f.n` là nấc hiện tại, S.bnHe tính hệ số); 74 loài |
| 30/12/2026 | v8.0.1 | Máy gắp thú đánh số từng lượt nên rớt mạng vẫn xem lại đúng kết quả; số phiếu trong hồ cá và máy gắp cập nhật ngay; nhắc việc cho cá ăn hiện đúng với người chưa nuôi; cua pháo tính phiếu một lần; tim từ nick chưa bắn cá không ra phiếu |
| 30/12/2026 | v8.0.0 | Bắn cá: thẻ từng loài (hình lớn đang bơi, số con đã hạ, kỷ lục ăn), huy chương Đồng, Bạc, Vàng kèm phiếu; trường mới `cs`; máy gắp thú và thẻ loài gọn trên điện thoại ngang |
| 30/12/2026 | v7.99.1 | Máy gắp thú 3D cạnh sạp bắn cá (S.GAP.X/Y, buildGap trong world3d.js), lại gần có nút Gắp thú bông |
| 30/12/2026 | v7.99.0 | Bắn cá: trùm chung thứ hai Ngư Tinh thay phiên với Thuồng Luồng, da nứt và nổi giận theo thanh máu, rơi ×3, ×10, ×50 |
| 30/12/2026 | v7.98.0 | Bắn cá: tám kiểu đạn và lưới đổi bằng phiếu (public/banca-dan.js, S.BANCA.DAN, bn_kieu), trúng ×40 trở lên thì lưu ảnh có khung để khoe (nút 📸, Hoi.luuAnh/khoe) |
| 30/12/2026 | v7.97.0 | Máy gắp thú bông (games/gapthu.js, public/gap-thu.js, p.thu): càng đung đưa theo con lắc, kẹp càng giữa càng chắc theo tỉ lệ công bố, mỗi ngày một lượt miễn phí, thêm lượt bằng phiếu bắn cá, 18 loại thú sưu tầm, con trùng đổi lại phiếu |
| 30/12/2026 | v7.96.0 | Bắn cá thêm tám loài (public/banca-cua.js): cua bom liên hoàn nổ ba chỗ (sp lien3), cua pháo nạp đầy bình Siêu Pháo (sp nap), cá răng đao, ốc anh vũ, lươn điện, cá sư tử, trùm Bạch Tuộc Khổng Lồ và Mẹ Âu Cơ; trang tự tải lại khi hụt một tệp mã, chờ nạp đủ mã mới vào chợ; tools/soat-bien.js dò tên biến chưa khai báo |
| 30/12/2026 | v7.95.0 | Hồ cá cảnh (games/hoca.js, public/ho-ca.js, p.hc): rước loài đã hạ ở sạp bắn cá bằng phiếu, mở chỗ, chọn cảnh, cho ăn mỗi ngày, khách thả tim, bảng hồ đẹp; vá lỗi tự bắn có chế độ nhắm làm bể đứng hình (từ v7.92), test BN18 chạy thật hàm chọn cá |
| 30/12/2026 | v7.94.0 | Bắn cá có ba hũ phiếu chung của bể (S.BANCA.HU, Đồng 100 tới 300, Bạc 600 tới 1.500, Vàng 4.000 tới 10.000): viên trúng nào cũng góp, mức nổ rút sẵn và giấu kín, lưu cùng Hũ Thần Tài |
| 30/12/2026 | v7.93.0 | Bắn cá thêm bảy loài (public/banca-lac.js: trùm Thạch Sanh, Thiên Lôi; cá nhà táng, chim cánh cụt đội nón, tôm tít võ sĩ, cá thần tiên, sao biển) thành 64 loài và bốn cảnh bể (public/banca-canh.js: Vịnh Hạ Long, Thuỷ Cung, Đêm hoa đăng, Tháp cổ chìm) thành chín cảnh |
| 30/12/2026 | v7.92.0 | Bắn cá có thẻ bingo mỗi ngày (S.bnBingo, daily.caBi: 9 ô, 60 phiếu một hàng, 500 phiếu đủ thẻ) và liên hoàn (hạ nối tiếp dưới 3,5 giây, mốc 5/10/20/40 con có phiếu); kết quả đua, bầu cua ghi rõ phần đồ mặc cộng thêm |
| 30/12/2026 | v7.91.0 | Trò chèo đò Tràng An (games/dotrangan.js, public/cho-do.js): đò trôi giữa núi đá vôi, lách đá vớt sen, chui qua hang tối; máy chủ soạn khúc sông luôn chừa lối đi, mỗi ngày 3 chuyến có thưởng tới 70k, có nhiệm vụ ngày và thành tựu Người lái đò |
| 30/12/2026 | v7.90.0 | Bể bắn cá thêm năm hình: trùm Tàu Ma (50 tới 180 lần) và Cô Tấm cưỡi cá bống (60 tới 150 lần), cá mập đầu búa ×38, cá voi sát thủ ×55, hải cẩu tung bóng ×24. Tranh ở banca-tauma.js. Sổ cá chia hai ô số (caDex, caDex2), chứa tới 104 loài |
| 30/12/2026 | v7.89.0 | Mở miền di sản ở tây nam: Đền Hùng, Tràng An có đò và thuỷ đình, tháp Mỹ Sơn, Gành Đá Đĩa; bộ dấu thứ tư 200k và thành tựu Về nguồn. Một khu 3D dựng lỗi thì chỉ thiếu khu đó. Vá chín lỗi từ đợt soát: rủ kéo co réo liên tục, chuỗi ném còn cộng dồn qua ngày, đứng dậy ngồi lại ép nhiệm vụ bể tới sớm, rương/hội thi/trùm chưa lên cấp ngay, ngồi giữa mưa lì xì không thấy mưa, vé số sót khi máy tắt ngang, đối thủ mở ván mới làm mất bảng kết quả, máy cờ tướng nghĩ quá lâu, sổ cá nới tới 104 loài. Quầy bắn cá có bảng vàng từ trước tới nay |
| 30/12/2026 | v7.88.0 | Quầy quà bắn cá thêm ba súng cho người chơi lâu: Trống Đồng (80.000 phiếu), Phượng Hoàng (120.000), Ngựa Sắt (200.000), vẫn chỉ khác hình. Nhảy sạp và kéo co nhận chạm khắp màn hình, vì ngón cái hay đặt ngoài khung vẽ |
| 30/12/2026 | v7.87.0 | Bắn cá thêm ba loài, đủ 52 (public/banca-giong.js): trùm Thánh Gióng cưỡi ngựa sắt phun lửa cầm bụi tre đằng ngà (80/120/150/230), trùm Chị Hằng ngồi trăng ôm thỏ ngọc (70/100/130/180), cá vàng ba đuôi ×9. Sổ cá lưu bằng mặt nạ bit trong số thực nên 52 là hết chỗ, muốn thêm loài nữa phải đổi cách lưu |
| 30/12/2026 | v7.86.0 | Tab "Trò có thưởng" trong Nhiệm vụ (troHTML): gom 11 trò miễn phí có thưởng mỗi ngày, còn mấy lượt, thưởng bao nhiêu, bấm là mở trò hoặc tới đúng chỗ, trò hết lượt xuống cuối, có người chờ kéo co thì hiện ngay. Thêm điểm đi nhanh Sạp bắn cá. pubFor gửi thêm mot: các trò mỗi ngày một lần đã lãnh thưởng |
| 30/12/2026 | v7.85.0 | Kéo co ở bãi biển (games/keoco.js, public/keo-co.js, S.DAY, lệnh kc_*): người chơi tự rủ, cả chợ được báo, chờ 20 giây hoặc kéo luôn, tối đa 5 người một đội, thiếu thì bạn máy 🤖 vào thế. Giật theo nhịp 800 ms, càng đúng nhịp càng mạnh, mỗi nhịp tính một lần nên gõ loạn không ăn. Máy chủ gom lực và dời nút đỏ từng nhịp, hết 36 nhịp ai lấn hơn thì thắng. Thắng 60k, thua 15k, ngày 4 trận có thưởng. Khác sự kiện kéo co ngẫu nhiên cũ (S.KEO, bấm nhanh). Sân 3D có dây thừng và hai lá cờ. Nhiệm vụ ngày, thành tựu "Lực điền bãi biển" |
| 30/12/2026 | v7.84.0 | Bắn cá có mưa lì xì (S.BANCA.MUA, S.bnBao, muaMo/luom/muaTick, lệnh bn_lixi): năm tới tám phút một lần 30 bao đỏ rơi trong 10 giây, chạm bao nào lượm 5 tới 50 phiếu bao đó, mỗi người lượm riêng, tối đa 12 bao một trận. Máy chủ quyết giá trị bao và kiểm bao còn đang rơi. Hết trận báo ai lượm nhiều nhất |
| 30/12/2026 | v7.83.0 | Bắn cá có đơn hàng mỗi ngày (S.BANCA.DON, S.bnDon theo ngày, daily.caDon gói ba số đếm): ba đơn cho ba nhóm cá thường, khá, hiếm, đủ số thì trả phiếu ngay, xong cả ba thêm 200 phiếu, cả chợ chung đơn. Tự bắn có nút chọn nhắm: tự do, cá nhỏ, cá to, cá trong đơn. Thanh trên của bể không xuống dòng ở màn hình thấp, mở bảng thì nút vũ khí ẩn đi |
| 30/12/2026 | v7.82.0 | Bắn cá có bạn máy và cấp tay súng. Bạn máy (S.BANCA.MAY, mayTick): bể có một người thì hai bạn máy ngồi cùng, hai người thì một, từ ba người thì thôi; tên có 🤖, chỉ hạ cá nhỏ, không đụng tiền, hũ, trùm chung, nhiệm vụ hay hội thi, bấm ghế thì nhường. Cấp tay súng (S.BANCA.CAP, stats.caCap) tính theo tổng phiếu từng kiếm, bảy cấp, mỗi cấp thưởng phiếu một lần, hình cấp hiện cạnh tên ở ghế, thanh cấp ở quầy quà. Thành tựu "Đô đốc biển Tết" |
| 30/12/2026 | v7.81.0 | Nhảy sạp ở bản nhà sàn (games/nhaysap.js, public/nhay-sap.js, S.SAP): trò nhịp điệu, máy chủ soạn bài 48 phách, hai chân trái phải, nốt vàng gõ bên nào cũng được, nửa sau dày hơn. Máy khách gửi độ lệch từng nốt, gửi sớm hơn độ dài bài hay sai số nốt thì không tính. Thưởng theo điểm tối đa 60k, ngày 3 lượt có thưởng, dưới 40 điểm không mất lượt. Bốn cặp sào tre 3D ngoài sân gõ theo nhịp. Sound.note phát một nốt nhạc. Có nhiệm vụ ngày, thành tựu "Chân sáo nhảy sạp" |
| 30/12/2026 | v7.80.0 | Cờ tướng (public/cotuong-rules.js luật và máy đánh, games/cotuong.js giữ ván, public/co-tuong.js vẽ bàn gỗ): bày bàn chờ người hoặc đánh máy 3 mức (tìm nhiều lớp, cắt nhánh, giới hạn 26.000 thế cờ một nước, mỗi nhịp chỉ một bàn máy nghĩ), đủ luật cản chân mã, cản mắt tượng, lộ mặt tướng, hết nước đi là thua, lặp ba lần thì hoà (chiếu mãi thì thua), 100 nước không ăn quân thì hoà. Không cược; thắng máy mức vừa trở lên thưởng 80k mỗi ngày một lần. Hai trò đăng ký trùng tên lệnh thì máy chủ báo lỗi ngay lúc khởi động |
| 30/12/2026 | v7.79.0 | Bắn cá thêm ba con (public/banca-tao.js), tất cả 49 loài: trùm Ông Táo cưỡi cá chép (60 / 90 / 110 / 160, trung bình 105), trùm Na Tra đạp phong hoả luân (70 / 110 / 140 / 220, trung bình 135), trai ngậm ngọc (×18, há ra khép lại). Trên điện thoại dòng tin không còn che nút Laser |
| 30/12/2026 | v7.78.0 | Siêu Pháo ở bắn cá (S.BANCA.SIEU, SKILLS.sieu, stats.caNo): mỗi viên trúng cất 3% tiền đạn vào bình riêng của người bắn; đủ 10 viên thì nút Laser thành Siêu Pháo, bắn một cột sáng lớn trị giá đúng số đã cất, trả theo 100%. Phần này lấy từ phần hoàn vốn (hạ cá 89% + hũ 2% + bình 3% = 94% như cũ). Thuồng Luồng máu 280 (admin bắn một mình trên chợ hạ trong 40 giây). Màn dọc: hàng vũ khí nằm dưới bể, không đè lên súng |
| 30/12/2026 | v7.77.0 | Ném còn ở bản nhà sàn (games/nemcon.js, public/nem-con.js, S.CON, S.conBay): kéo quả còn ra sau rồi thả cho bay qua vòng trên cây nêu, mỗi quả một chỗ vòng và một ngọn gió. Đường bay tính bằng một hàm chung cho cả hai bên, máy khách chỉ gửi lực ném nên không khai gian kết quả được. Miễn phí, ngày 6 quả, trúng 20k, trúng liền thêm 10k mỗi quả (tối đa 270k một ngày). Có nhiệm vụ ngày, thành tựu "Tay ném còn" |
| 30/12/2026 | v7.76.0 | Bảy viên ngọc và Rồng Thần ở bắn cá (public/banca-rongthan.js, S.BANCA.NGOC, nhatNgoc trong games/banca.js): mỗi phiếu kiếm được có 0,15% cơ may kèm một viên ngọc còn thiếu (tối đa 60% một lần), trung bình khoảng 4.700 phiếu đủ một bộ; đủ bảy viên thì rồng vàng bay quanh bể rồi quay thưởng 500 tới 10.000 phiếu (trung bình 1.250) và gom lại từ đầu. Giữ ở stats.caNgoc (bit), số lần gọi ở caRong. Thành tựu "Gọi Rồng Thần" |
| 30/12/2026 | v7.75.0 | Săn trùm chung ở bắn cá: Thuồng Luồng ba đầu (public/banca-luong.js, S.BANCA.RAID, raid* trong games/banca.js). Đứng giữa bể 90 giây, máu 220 cộng 160 mỗi người thêm; mỗi viên trúng trừ 1 máu và quay thưởng rơi ngay ×2, ×5, ×20 với tổng đúng bằng RTP trừ phần hũ nên hoàn vốn như con khác; vũ khí trừ theo số viên. Hai mốc máu thì gục từng đầu. Hạ được: mỗi người 200 phiếu cộng phần chia theo công; hết giờ có 60 phiếu an ủi. Lần đầu sau 4 phút có người ngồi, rồi 11 tới 15 phút một lần. Thành tựu "Diệt Thuồng Luồng" |
| 30/12/2026 | v7.74.0 | Vùng cao phía tây (public/tay3d.js, V.X0 từ -62 xuống -124): ruộng bậc thang Mù Cang Chải, cột cờ Lũng Cú giữa đồng tam giác mạch (ô 'h'), nhà rông Tây Nguyên, bản nhà sàn có cọn nước và bếp lửa, rừng thông bên bờ Nam; bộ dấu thứ ba V.BO[3] thưởng 200k, thành tựu "Người miền cao". Cồng chiêng (games/cong.js, public/cong.js, S.CONG): đứng gần dàn cồng thì đánh được, người trong 20 ô cùng nghe; "Nhớ nhịp cồng" ngày 3 lượt, 8 nhịp dài dần, mỗi nhịp 10k, máy chủ giữ nhịp và kiểm từng tiếng |
| 30/12/2026 | v7.73.0 | Bắn cá thêm ba con (public/banca-linh.js), tất cả 45 loài: trùm Hoả Kỳ Lân (vòng quay 80 tới 280), trùm Phượng Hoàng lửa (60 tới 190), và cá vòng quay (sp quay): hạ được là hiện vòng quay thưởng 10, 20, 30, 60, 80, trung bình đúng 40 nên hoàn vốn như con khác |
| 30/12/2026 | v7.72.0 | Đập niêu đất (games/dapnieu.js, public/dap-nieu.js, S.NIEU): thẻ mới ở Vui hội. Nhìn sân 3,5 giây, bịt mắt, rẽ trái phải theo tiếng bà con hô (22% là hô ghẹo) rồi vung gậy, tối đa 16 giây. Miễn phí, ngày 5 lượt, đồ trong niêu từ 20k tới 200k hoặc nước, bột phấn. Máy chủ đặt niêu, chọn quà lúc đập, mỗi lượt một cú và kiểm quãng đường có đi kịp không. Thành tựu "Bịt mắt vẫn trúng", nhiệm vụ ngày |
| 30/12/2026 | v7.71.0 | Bắn cá: Hội thi mỗi giờ lúc rưỡi, 5 phút (S.BANCA.THI). Điểm là hệ số cá hạ được, một lần tối đa 120, nên mức đạn không ảnh hưởng. Mốc 200, 600, 1200 điểm được 300, 600, 1000 phiếu; có từ hai người đủ mốc thì ba người đầu thêm 1000, 600, 300 phiếu. Bảng ba người đầu trong bể, điểm giữ theo người. Thành tựu "Vô địch bể cá". Nồi bánh chưng: đang nấu không còn chặn việc đọc lại dữ liệu đất |
| 30/12/2026 | v7.70.0 | Nồi bánh chưng làng (games/noibanh.js, V.NOI, meta `noibanh`): ở sân Nhà làng, góp nếp, lá dong, thịt trong 3 phút (tối đa 120 điểm, 1 điểm = 1k giá trị), rồi canh lửa 8 phút bằng củi. Tỉ lệ thời gian lửa nằm trong vạch xanh quyết định hệ số chia 1,2 tới 2; chia bánh theo công góp, người vắng vẫn nhận. Mỗi người 4 nồi một ngày. Trạng thái nồi lưu DB nên khởi động lại không mất đồ góp. Nồi 3D có lửa, hơi nước. Thành tựu "Canh nồi giỏi", thêm nhiệm vụ ngày |
| 30/12/2026 | v7.69.0 | Bắn cá: Giờ vàng 12 tới 13 giờ và 20 tới 21 giờ hạ cá được gấp đôi phiếu quà (tiền giữ nguyên), lúc bắt đầu báo cả chợ một câu, trong bể có đồng hồ. Thêm ba đội hình: rồng cá uốn lượn, bông mai năm cánh, xoắn ốc (tất cả mười đội hình) |
| 30/12/2026 | v7.68.1 | Nhiệm vụ ngày có gửi thiệp và gà chiến, nhiệm vụ tuần có ô chữ và gà chiến; bảng Kiếm tiền ghi thêm hai trò này |
| 30/12/2026 | v7.68.0 | Gà chiến (games/gachien.js, public/ga-chien.js, trường `gc`): nuôi một con (300k), ngày 6 lượt tập vào sức đá, nhanh, bền (10k một lượt), ngày 8 trận với đối thủ gần điểm, đấu được với gà của người vắng, bảy con gà làng lúc nào cũng có. Điểm kiểu Elo K=32, bên bị thách chỉ được mất 4 điểm. Thắng được 30k, không cược. Thành tựu "Sư kê" |
| 30/12/2026 | v7.67.0 | Thiệp Tết (games/thiep.js, public/thiep.js, trường `thiep`): sáu mẫu vẽ bằng canvas, viết lời chúc 120 chữ, gửi cho ai có tài khoản kể cả đang vắng, tối đa 8 tấm một ngày và mỗi người một tấm, hộp giữ 24 tấm, mở phong bì, tải ảnh. Gửi từ hồ sơ hoặc bảng Bạn bè. Không kèm tiền. Thành tựu "Khéo chúc" |
| 30/12/2026 | v7.66.0 | Bắn cá thêm bốn con: trùm Kình Ngư nhả ngọc (×140, mỗi phát trúng có 15% rơi ngay ×2, phần đó trừ vào cơ hội hạ nên hoàn vốn không đổi), cá tiếp đạn (ăn ×10 và 20 viên miễn phí cùng mức đạn, còn dư mà đứng dậy thì quy ra tiền), mực ống ×7, cá mặt trăng ×16. Tên trùm không đè lên mặt nữa. Bể có 42 loài |
| 30/12/2026 | v7.65.0 | Ô chữ Tết trong Vui hội (games/ochu.js, public/ochu.js): mỗi ngày một từ chung cho cả chợ, sáu lần đoán, ô xanh đúng chỗ, ô vàng sai chỗ, thưởng 150k xuống 50k theo số lần đoán, giữ chuỗi ngày giải liền, khoe kết quả bằng ô màu không lộ đáp án. Đáp án chỉ ở máy chủ. Lưu `ochu` trong hồ sơ, thành tựu "Hay chữ" |
| 30/12/2026 | v7.64.0 | Bắn cá thêm ba trùm từ chuyện xưa, vẽ mới hoàn toàn ở public/banca-trum.js: Tề Thiên Đại Thánh cưỡi cân đẩu vân (×36 / 72 / 108 / 284, trung bình 125), Thuỷ Tinh dâng nước (×70 / 100 / 130 / 220, trung bình 130), Chằn Tinh (×50 / 70 / 100 / 160, trung bình 95). Bể có 38 loài, 12 trùm thay phiên. Nhân vật dân gian, không dùng hình của ai |
| 30/12/2026 | v7.63.0 | Bạn bè (games/banbe.js, public/ban-be.js, trường `bb` = { f: bạn, x: lời xin }): xin kết bạn từ hồ sơ, người vắng cũng nhận được, hai bên đồng ý mới thành bạn (tối đa 60); 👥 Bạn bè thay nút Rủ bạn, cho biết ai đang ở đâu, tới thẳng chỗ bạn (cùng luật với đi nhanh, bạn trong nhà thì tới cổng), rủ bạn tới chỗ mình (20 giây một lần), gửi link mời. Không có tiền bạc. Thành tựu Đông vui. Test BB1 |
| 30/12/2026 | v7.62.0 | Bắn cá có nhiệm vụ cả bể (`S.BANCA.NV`): vài phút một lần giao hạ đủ số con của một loài trong 60 giây, càng đông người số càng cao, loài đó được thả nhiều hơn; ai góp ít nhất một con thì chọn một trong ba rương phiếu 100 / 200 / 500 / 2.000 (rút sẵn trước khi chọn, mở cả ba cho xem), chỉ thưởng phiếu, không thưởng tiền; không bắt đầu khi sắp có sóng lớn. Thành tựu Đồng đội bể cá. Test BN6 |
| 30/12/2026 | v7.61.0 | Vá các trò cược sau đợt rà lỗi: pháo và lì xì ở trường đua chỉ đổi hình, không đụng quãng đường thật (trước đó nhóm 7 người ném có thể lời khoảng 3,8% mỗi lượt); tiến lên có hạn phần ăn từ tài khoản mới (`guard.fromYoung`); tiến lên, bốc lì xì, oẳn tù tì có cược tính vào số ván nên hết là tài khoản mới; chọi trâu không tính người rớt mạng hay đứng im; cờ hai người bỏ cuộc sớm không ăn nhiệm vụ; bốc trúng lớn và nổ hũ tính nhiệm vụ lãi lớn; bể cá đầy mà ngồi không 2,5 phút thì nhường ghế. Máy đánh caro nhanh hơn chục lần (chậm nhất khoảng 30 ms một nước). Test BG1–BG3 |
| 30/12/2026 | v7.60.0 | Cờ caro 15 × 15 (public/caro-rules.js luật và máy đánh, games/caro.js giữ ván, public/caro.js vẽ kiểu giấy ô ly): mở bàn chờ người vào hoặc đánh máy 3 mức, 40 giây một nước, hết giờ đánh thay, bỏ hai lượt là thua; không cược, thắng máy mức vừa trở lên thưởng 50k ván đầu mỗi ngày; điện thoại chạm hai lần mới đánh. Thành tựu Cao cờ. Test CR1, CR2 |
| 30/12/2026 | v7.59.0 | Bắn cá có quầy quà như máy siêu thị: hạ cá được phiếu = hệ số × `VE` theo mức đạn, đổi 5 kiểu súng (Hoa Đào, Cá Mập, Đầu Lân, Thần Công, Rồng Vàng, vẽ ở public/banca-sung.js) và gấu bông, kính lặn, mũ cá mập, vịt vàng (`qua: true`, không mua bán bằng tiền); phiếu không đổi ra tiền, súng chỉ khác hình; bảng Tay súng hôm nay. Vũ khí thứ ba: ngư lôi (15 viên đạn, dồn một con, phím C). Loài mới: Ốc xoáy nước hút đám cá nhỏ (hệ số từ 8 trở xuống, trong 280 px). Test BN5 |
| 30/12/2026 | v7.58.0 | Rà máy chủ, vá 11 lỗi: người trong chợ chỉ gửi ai thay đổi (`pl`, `wh`, `out`, đo 60 người từ 168 xuống 72 KB/s mỗi người); cắt kết nối chết (ping 30 giây) và kết nối nghẽn quá 4 MB; thưởng BXH tuần không trả hai lần khi kho lỗi; mua rẻ nhiều phiên đấu giá cùng lúc vẫn tính vào hạn nhận tiền trong ngày; đổi mật khẩu thì máy khác bị ngắt; tên hiển thị không mượn được tên đăng nhập người khác; bảng giải Tết chụp đúng một lần lúc hết giờ; dấu mạng của người rủ được lưu (dạng băm); số ngẫu nhiên hệ điều hành lấy theo mẻ nên mở ván đua, đá gà không khựng; tắt máy chủ thì ngừng nhận lệnh trước khi ghi. Test LS3–LS6 |
| 30/12/2026 | v7.57.0 | Cờ cá ngựa (🎪 Vui hội): bàn 4 người, mỗi người 2 ngựa, thiếu người thì máy ngồi thế, không cược; luật ở public/ngua-rules.js, ván ở games/ngua.js, bàn vẽ ở public/co-ngua.js, thắng ván đầu trong ngày 50k, thành tựu Mã đáo thành công. Sửa lỗi nặng: vé số không được ghi xuống kho nên mất khi khởi động lại (thiếu `vso` trong PLAYER_FIELDS, có test LS1). Sửa: bấm Enter hai lần ở màn vào chợ tự đá mình ra; đăng nhập lại xong không tự nối mạng nữa; trang mở từ trước deploy chạy mã cũ (nhúng phiên bản vào index.html); bắn cá treo khi mạng đứng; bảng hệ số không cuộn được trên điện thoại; nút khu vực che nút hành động; kẹt trong nhà đã bị trả; đi nhanh không mất khách taxi; xin Ông Địa khi đang treo tiền đấu giá đất; đếm ngược sai khi đồng hồ máy lệch |
| 30/12/2026 | v7.56.0 | Bắn cá thêm sóng quét: 150–210 giây một lần cuốn sạch bể, đổi ngẫu nhiên một trong 5 cảnh (Làng Biển, xác tàu đắm, san hô phát sáng, biển băng, núi lửa) rồi thả một trong 7 đội hình (hàng, vòng, hai vòng xoay ngược, chữ TẾT/2027, trái tim, đối đầu, đám rước trùm). `S.fishPos` có thêm or/ow/op để bơi quay quanh tâm. Sáu loài mới nối cuối FISH: cá heo, kim long, trùm cá đèn lồng (bể tối lại), Cua Hoàng Đế, Thần Kim Quy, Công chúa Thuỷ Cung; hình ở public/banca-bien.js. Tỉ lệ hạ vẫn là RTP / hệ số nên hoàn vốn không đổi |
| 29/12/2026 | v7.55.0 | Mở bờ Nam (y 78 tới 140): ba cây cầu, 10 danh thắng (bộ dấu thứ hai, thưởng 500k), phố đi bộ có vòng quay, đồi chè, chợ nổi (ghe thu mua giá +20%), Đà Lạt, bãi biển, câu cá biển, 9 lô nhà biển (mỗi người một lô riêng loại, nối sau 40 lô cũ), kho báu mỗi ngày kiểu nóng lạnh. Luật ở games/bonam.js, hình ở public/nam3d.js. Tầm vẽ giới hạn theo màn sương (máy yếu nhìn gần hơn) nên nhẹ hơn bản cũ |
| 29/12/2026 | v7.54.1 | Đá gà ghi rõ cửa trên/dưới, thắng thì lãi bao nhiêu và phần vest cộng thêm (góp ý ledinhhuy) |
| 29/12/2026 | v7.54.0 | Ba người bán vé số dạo (Bé Na, Cô Út, Anh Tèo): lại gần mua từ xấp vé của họ, tối đa 5 tờ mỗi người bán một ngày |
| 29/12/2026 | v7.53.1 | Bảng xếp hạng ghi rõ tài sản gồm những gì (theo góp ý) |
| 29/12/2026 | v7.53.0 | Xổ số kiến thiết kiểu miền Nam: vé 6 số 10k, 20 tờ/kỳ, xổ 16:15, đủ 9 giải + phụ, khuyến khích (trả lại 50%), bảng dò 7 kỳ |
| 29/12/2026 | v7.52.1 | Chợ lên bản mới thì trang đang mở tự tải lại và vào chợ (trước đó chạy mã cũ, gặp cá mới là lỗi) |
| 29/12/2026 | v7.52.0 | Sửa lỗi bắn cá vỡ hình (trình duyệt xoá hình vẽ sẵn thì vẽ lại, nền đặc không để vệt); chọn ghế bằng cách chạm ghế trống; BXH hiện tên mọi người đang trong chợ |
| 29/12/2026 | v7.51.2 | Màn đăng nhập bỏ câu "không đổi thưởng", ghi rõ cuối Tết chủ chợ tặng quà cho 3 người giàu nhất |
| 29/12/2026 | v7.51.1 | Người mới mở sẵn tab Đăng ký; điện thoại cầm ngang thấy được nút Tạo tài khoản, khỏi cuộn |
| 29/12/2026 | v7.51.0 | Bắn cá: Cua mũi khoan, hạ được thì mũi khoan xuyên bể theo hướng từ súng; tính như cả đám nên vẫn hoàn vốn như mọi con |
| 29/12/2026 | v7.50.1 | Bắn cá: vẽ lại nàng tiên cá, Long Vương cho rõ trên điện thoại, liền đầu rồng ở súng cấp 5, mặt Thần Tài và hải tặc to hơn |
| 29/12/2026 | v7.50.0 | Vá đường lách tiền trước giải Tết: lộc tặng quà có hạn phía nhận; đăng ký dồn dập không lọt quá hạn; tiến lên thắng ròng tối đa 1tr/ngày; quỹ Niên thú theo số người lúc nó tới; chặn mã gửi dạng mảng; trần nhận tiền tính lại lúc chốt đấu giá; xin lộc tính cả tiền đang đặt; tỉ lệ đá gà đo kỹ hơn |
| 29/12/2026 | v7.49.1 | Vá lỗ hổng: số ngẫu nhiên chuyển sang bộ sinh của hệ điều hành (trước đó có thể tính ngược ra ván sau); ngồi lại không nạp lại vũ khí; tiền trong hũ được lưu |
| 29/12/2026 | v7.49.0 | Bắn cá: Cá vua (ăn cả đàn cùng loại, vẫn hoàn vốn như mọi con), đàn cá quây vòng tròn |
| 29/12/2026 | v7.48.1 | Trùm hiếm (từ ×90) ra thì báo cả chợ vô bắn chung, mười phút một lần |
| 29/12/2026 | v7.48.0 | Bắn cá: Sổ cá (ghi loài đã hạ, đủ bộ được danh hiệu Vua Biển, không thưởng tiền), tiếng hô tiếng Việt khi trùm ra, trúng lớn, nổ hũ |
| 29/12/2026 | v7.47.0 | Bắn cá thêm Cóc vàng (×30), Tướng tôm hùm (×45), trùm Hải tặc (×30–160); vẽ lại nàng tiên cá, Long Vương, súng cấp 5–6; bảng sạp và link mời khoe số tiền hũ, bắn cá |
| 29/12/2026 | v7.46.0 | Bắn cá: Hũ Thần Tài (góp 2% trong phần hoàn vốn 94%, cơ may nổ tỉ lệ với tiền đạn nên không thiệt ai), vòng quay cho con ăn ngẫu nhiên, điểm từng ghế, nhạc sạp nhanh |
| 29/12/2026 | v7.45.0 | Sạp bắn cá làm lại kiểu máy siêu thị: 25 loài vẽ mới (banca-art.js), 4 trùm thay phiên (cá chép hoá rồng, nàng tiên cá, Thần Tài, Long Vương), cá nóc bom / sứa điện / rùa đồng hồ, đàn cá tràn, khoá mục tiêu, laser, bom, súng đổi theo mức đạn. Vũ khí nào cũng hoàn vốn 94% |
| 28/12/2026 | v7.44.0 | Tới lúc chốt giải Tết, mỗi người nhận tối đa 500k một ngày từ người khác (tặng, mua bán lệch giá, đấu giá, oẳn tù tì, tiến lên với người thật). Mua bán đúng giá không tính. Ca test KH2. |
| 28/12/2026 | v7.43.0 | Bật nút ☕ Mời cà phê với mã QR MoMo của chủ chợ; ủng hộ không đổi lấy lợi thế trong game. |
| 28/12/2026 | v7.42.0 | Vá kẽ hở trước giải Tết: đồ còn trả lại được tính như tiền khi xin Ông Địa, tối đa 15 lần xin một ngày; tiến độ mời bạn được lưu qua khởi động lại; sổ chuyển tiền ghi từ 20k; bảng giải cộng cả tiền đang đặt. Kèm nút Mời cà phê (ẩn tới khi có ảnh QR). Ca test KH1. |
| 28/12/2026 | v7.41.0 | Lỗi giao diện trên máy người chơi được gửi về nhật ký máy chủ (`[!loi]`), không kèm IP hay tài khoản, có chặn spam. Ca test LOI1. |
| 28/12/2026 | v7.40.0 | Giải Phú Ông Chợ Tết (chủ chợ trao thật 300k, 200k, 100k): 23:59 ngày 10/02/2027 (mùng 5) máy chủ tự chốt top tài sản, không tính quản lý, lưu kèm sổ chuyển tiền và mã đối chiếu, không ghi đè; lệnh /giai và `node tools/soi-cho.js giai`. Ca test GI1. |
| 28/12/2026 | v7.39.0 | Đua thuyền có thuyền 3D trên sông cạnh cầu tàu, có mái chèo, bọt nước và cờ đích. |
| 28/12/2026 | v7.38.0 | Hai trâu 3D ở Đồng lúa: đứng gầm ghè lúc rảnh, vào trận thì húc nhau và lấn theo tiếng hò, trâu thắng nhảy mừng. |
| 28/12/2026 | v7.37.1 | Điện thoại: nút hành động (hò, chèo, câu...) chuyển sang góc phải, hết đè lên nút xe và thú cưỡi. |
| 28/12/2026 | v7.37.0 | Chọi trâu ở Đồng lúa (góp ý của quindayne): không cược, chọn phe rồi hò, tiếng hò tính trung bình đầu người; phe thắng 30k, phe thua hò đủ 20 cái 10k, mỗi ngày tối đa 3 lần. Ca test CT1. |
| 28/12/2026 | v7.36.0 | Góp ý: ntpt_ chọn được số lượng khi bán và nấu (− + +10); nguoibian thêm mặt nhà "Lối hoa hai bên đường vào" (600k). |
| 27/12/2026 | v7.35.0 | Đua thuyền ở Bến sông (góp ý của quindayne): không cược, tối đa 6 thuyền, thiếu người thì có thuyền máy; nhất 100k, chèo đủ 20 cái được 20k, mỗi ngày tối đa 3 lần. Ca test DT1. |
| 27/12/2026 | v7.34.0 | Theo notfounduser: kiểu tường, cổng, rào, cửa... đã trả tiền thì giữ theo căn nhà, đổi qua lại không tốn tiền. Ca test NH9. |
| 27/12/2026 | v7.33.1 | Theo ntpt_ (cuộn túi đồ bị lỗi): túi đồ, bản đồ, nhiệm vụ vẽ lại theo đồng hồ thì giữ nguyên chỗ đang cuộn, không nhảy về đầu. |
| 27/12/2026 | v7.33.0 | Kiểu tóc nhân vật (góp ý của notfounduser): gọn, dài, búi, đuôi ngựa; ba kiểu sau có hàng mi. Đổi ở màn hình chọn nhân vật. Ca test NH1. |
| 27/12/2026 | v7.32.0 | Nút ❓ Cách chơi (góp ý của notfounduser): bảng hướng dẫn cho người mới, mở lại được hướng dẫn từng bước. |
| 27/12/2026 | v7.31.0 | Còi xe (góp ý của ntpt_): nút 📣 hoặc phím H khi đang lái hay ngồi xe, người ở gần nghe thấy; xe đạp kêu chuông. Ca test XE4. |
| 26/12/2026 | v7.30.2 | Chia sẻ ảnh chợ Tết kèm link mời, người nhận bấm vào được và tính công rủ bạn. |
| 26/12/2026 | v7.30.1 | Mâm cỗ làng co theo số người vào trong 24 giờ (gấp đôi, từ 16 tới 40): chợ 8 người mà đòi 40 món thì không ngày nào đủ. Thưởng giữ nguyên. Ca test NG16. |
| 26/12/2026 | v7.30.0 | Lộc phủ: chủ biệt phủ điểm danh được thêm 300k (chủ chợ chốt, hild góp ý biệt phủ 30tr không có lợi ích). Mỗi người và mỗi căn một lần mỗi ngày. |
| 26/12/2026 | v7.29.5 | Điện thoại cầm ngang: menu xếp hai cột, nút Rủ bạn không còn bị nút khu vực đè. |
| 26/12/2026 | v7.29.4 | Biệt phủ ra dáng phủ lớn (hild chê "30 củ mà chả có gì xịn"): nghê đá, thảm đỏ, biển vàng, cờ hội, chậu đào mai, lưỡng long chầu nguyệt trên nóc, đèn đầu đao. Chỉ đổi hình, giá giữ nguyên. |
| 26/12/2026 | v7.29.3 | Đường mạng đứng (đo được trên chotet.site: kết nối vẫn "mở" mà hơn 20 giây không có tin về, máy chủ còn ứ hàng chờ gửi) thì sau 8 giây im lặng trình duyệt tự bỏ kết nối cũ và nối lại. |
| 26/12/2026 | v7.29.2 | Túi đồ có nút 🧺 Đi bán tới Chợ quê, người mới biết đem cá, rau đi đâu. |
| 26/12/2026 | v7.29.1 | Tin chat của quản lý không còn bị cắt ở 80 ký tự (ô nhập vốn cho gõ 200). |
| 26/12/2026 | v7.29.0 | **Rủ bạn có quà** (`S.MOI`): link mời `?ru=tên`, bạn mới điểm danh đủ 3 ngày thì người rủ được 300k, bạn mới 200k, mỗi người tối đa 10 lần; cùng địa chỉ mạng thì không tính. Tab Kiếm tiền thêm đóng dấu và rủ bạn. Ca test MB1. |
| 26/12/2026 | v7.28.2 | Sửa sau khi chơi thật: chỗ tới khu Danh lam không còn bị cây che, câu đối trước thầy đồ không che nhân vật, cửa sổ hẹp không còn nút đè lên khung chat và bảng chơi. |
| 26/12/2026 | v7.28.1 | Người mới: nút VÀO CHỢ luôn thấy được trên điện thoại cầm ngang, không còn bị dội thông báo của các bản cũ. Ca test NW1. |
| 26/12/2026 | v7.28.0 | Mở rộng bản đồ sang đông: **khu Danh lam** 6 danh thắng, sổ dấu, thành tựu Phượt thủ, nhiệm vụ ngày. Tên miền **chotet.site** có HTTPS qua nginx (`tools/https.sh`), server đọc IP thật từ nginx, thêm biến `HOST`. Ca test DL1, IP1. |
| 26/12/2026 | v7.27.1 | Đo từ ngoài vào Lightsail thấy khoảng 1/6 lượt tải thư viện 3D đứng giữa chừng (tải tại chỗ trên máy chủ thì luôn đủ, do đường mạng). Trang tự tải lại khi 15 giây không nhận thêm file nào, tối đa 3 lần. |
| 26/12/2026 | v7.27.0 | Theo góp ý của quocbao: **chạy taxi**, **hái sen, trà sen, thắp hương ở chùa**, thuê được **2 thửa ruộng** (thửa thứ hai 200k), hồ sơ của mình ghi rõ tài sản gồm tiền mặt, xe, đồ, nhà đất. Từ lời hild trong chat (mất cây đào): ruộng hết hạn thì **giữ cây non tới khi chín** rồi mới trả về túi. Tin bản mới báo cho mỗi người một lần (`S.NEWS`). Ảnh và link chia sẻ theo đúng tên miền đang mở. Ca test TX1, TX2, HS1, TS9; sửa RU1, RU2. |
| 25/12/2026 | v7.26.0 | Theo góp ý của ntpt_: **mứt dừa** và **thịt kho hột vịt**, thêm cây dừa trong vườn; cô Năm bán thêm dừa, trứng vịt, thịt heo. Ca test MD1. |
| 25/12/2026 | v7.25.0 | Theo góp ý của quocbao, chủ chợ chốt giá: **dời nhà 2tr** sang lô trống khác của mình, mọi thứ trong nhà đi theo. Ca test DN1. |
| 25/12/2026 | v7.24.0 | Chủ chợ cho làm hết các ý mới: **Vui hội** (đèn trời, pháo hoa, chụp ảnh, ô ăn quan, sổ cá), **thú cưng**, hồ sơ người chơi, sổ lưu bút, nhiệm vụ tuần, hai sự kiện **kéo co** và **đố vui Tết**, 6 thành tựu mới. Không trò nào thêm chỗ cược tiền. Ca test VH1–VH11. |
| 25/12/2026 | v7.23.0 | Theo góp ý của hild, chủ chợ chốt giá: **xây thêm lầu 10tr** cho nhà ngói và biệt phủ, có phòng riêng trên lầu bày 15 món, lên xuống bằng cầu thang. Không tăng thu nhập. Ca test LAU1. |
| 25/12/2026 | v7.22.0 | Chủ chợ chốt: **cấm tài khoản mới oẳn tù tì ăn tiền**. Trong trận có tài khoản mới (dưới 1 ngày hoặc chưa đủ 20 lượt chơi) thì cược 0đ, ai thách cũng vậy; vẫn tính nhiệm vụ. Lý do: có người lập 8 tài khoản phụ rồi thua cố ý để gom 1,5tr. Ca test CG11. |
| 25/12/2026 | v7.21.1 | Theo quocbao (gieo trồng không được tính là tài sản): cây đang trồng tính nửa tiền giống, chín rồi tính nửa giá nông sản, nên gieo xong tài sản không còn tụt hẳn. Chỉ đổi số trên BXH, không đổi tiền. Ca test TS1. |
| 25/12/2026 | v7.21.0 | Theo góp ý của hild, chủ chợ chốt: **bếp, từng chuồng và quán đặt được ở các căn khác nhau** (`p.cho`), sắm ở căn nào thì đặt ở căn đó, dời từng món hoặc dời hết, miễn phí. Vẫn mỗi người một bếp mỗi loại, một quán, mỗi loại chuồng một cái nên thu nhập không đổi. Đồ sắm trước bản này giữ nguyên chỗ cũ. Ca test NG18 sửa theo. |
| 25/12/2026 | v7.20.2 | Theo hild (nút bấm 2, 3 lần mới ăn): bảng có đồng hồ đếm nên cứ mỗi giây vẽ lại, trúng lúc đang đè nút thì mất cú bấm. Giờ đang đè nút thì khoan vẽ (`Press`); chữ nhắc "bấm lần nữa" ở nút cần xác nhận không còn biến mất khi bảng vẽ lại (`paintSure`). Ca test NB1. |
| 25/12/2026 | v7.20.1 | **Vá dồn tiền:** trước đây mỗi tài khoản mới chỉ cho đi 200k một ngày, nhưng một người nhận từ bao nhiêu tài khoản mới cũng được. Giờ mỗi người nhận từ mọi tài khoản mới tối đa 300k một ngày (`GUARD.NEW_IN`), tính chung oẳn tù tì, tặng đồ, sạp, quán, đất, thuê vườn, đấu giá. Ca test CG10. |
| 25/12/2026 | v7.20.0 | Theo góp ý của hild, chủ chợ chốt: **ruộng thuê trồng được đào, mai**, gộp lại tối đa 2 luống mỗi thửa (`V.FIELD.tree`), giá thuê giữ 100k. Người làm vẫn không trồng đào, mai. Ca test RU1 sửa theo. |
| 25/12/2026 | v7.19.0 | Theo chủ chợ: **di chuyển mượt hơn.** Cảnh chợ (87 nghìn tam giác) cắt thành ô, chỉ vẽ ô đang thấy; người ở xa thì không vẽ, hơi xa thì không đổ bóng; người khác đi được nối đều (`glide`); dựng sẵn nhà ở xa lúc rảnh; dưới 50 hình/giây thì tự giảm độ nét cảnh 3D, giảm mà không nhanh hơn thì trả về (`autoScale`). Ở làng, đồng lúa, hồ sen số tam giác mỗi khung giảm khoảng 60–70%, ở chợ khoảng 35%. Ca test DC1. |
| 25/12/2026 | v7.18.0 | Theo góp ý của quocbao (ít thời gian chơi thì khó có tiền), chủ chợ chốt: **thuê người làm**, tự hái và gieo lại vườn khi chủ vắng, công là nửa phần lời, tối đa 8 giờ mỗi ngày. Ca test NL1, NL2. |
| 25/12/2026 | v7.17.0 | Theo góp ý của ntpt_ (đất chật), chủ chợ chốt: **thuê ruộng ở Đồng lúa**, 10 thửa, 100k một ngày, mỗi người một thửa 6 luống, không trồng đào mai. Ca test RU1, RU2. Cũng theo ntpt_ (không tìm thấy chuồng vịt): chuồng sau nhà có bảng tên nổi, vẽ lại cho đẹp hơn. |
| 25/12/2026 | v7.16.0 | Theo góp ý của hild, chủ chợ chốt: **món nấu và đồ thủ công tăng giá khoảng 25%** (bánh chưng 50k lên 63k, mứt gừng 58k lên 73k, hộp quà 76k lên 95k…). Cô Năm bán nếp, cá chép, gỗ, giấy màu gấp 3 lần giá gốc, lá dong 4k, gừng 47k, để mua về làm rồi bán ở sạp vẫn lỗ (test CN2). Đồ gỗ và giá thương lái mua nguyên liệu giữ nguyên. |
| 25/12/2026 | v7.15.0 | Theo góp ý của hild: **lái xe vào khu vui chơi không bị mất xe nữa**, vẫn chơi được như đi bộ. Ngồi xe vẫn không nhặt được lộc rơi nên không lợi hơn về tiền. Sửa ca test XE1. |
| 25/12/2026 | v7.14.0 | Theo góp ý của quocbao: **mở rộng bản đồ** từ 104 lên 168 ô chiều ngang, thêm đồng lúa, hồ sen, chùa làng và đường vòng cho xe. Giữ nút đi nhanh, thêm ba điểm đến mới. Lô đất cũ không đổi vị trí. Ca test NM1. |
| 25/12/2026 | v7.13.0 | Theo góp ý của hild: ai có nhiều nhà thì **bếp, chuồng, quán đặt ở đúng một căn** (căn sắm đầu tiên, chưa chọn thì căn to nhất), nhà khác không dính nữa. Đứng ở nhà khác bấm 🚚 Dời về nhà này (`v_nha`), miễn phí, mẻ đang làm và hàng trong quán giữ nguyên. Vẫn mỗi người một bộ nên thu nhập không đổi. Ca test NG18; FZ1 trả nhà lại định kỳ để chạm được nhiều lệnh hơn. |
| 25/12/2026 | v7.12.0 | Theo góp ý của hild: **sắp đồ** bằng cách chọn món rồi chạm sàn, có mũi tên, xoay và cất đúng món. Theo góp ý của ntpt_: tuyết không che mất **màu mái**. Lô tô báo số mình đang chờ. Ca test NH7 |
| 25/12/2026 | v7.11.0 | Tab 💰 Kiếm tiền ghi lãi ước tính mỗi giờ và giờ hoàn vốn của từng chuồng (tính từ giá trong luật). `HUONG DAN.txt` thêm mâm cỗ, đấu giá đồ, tab Kiếm tiền. Ca test NG17 giữ chuồng hoàn vốn 1–6 giờ. |
| 25/12/2026 | v7.10.0 | Thêm 6 thành tựu (cũng là danh hiệu, không kèm tiền): Chủ trại, Chủ quán, Đôi tay vàng, Mối ruột, Tấm lòng làng, Tay đấu giá. Ca test NG16. |
| 25/12/2026 | v7.9.0 | **Nhắc việc nhà** 🔔: có tin khi mẻ nấu/làm xong, chuồng tới giờ thu, quán hết hàng; mỗi việc báo một lần. Tab Hôm nay (nút 📜) cho biết món mâm cỗ và đã góp được bao nhiêu. Ca test NG15, FZ1 (bắn dữ liệu rác vào mọi lệnh: không lệnh nào ném lỗi, tiền và túi đồ không hỏng). |
| 25/12/2026 | v7.8.0 | **Mâm cỗ làng** (Chợ quê, tab Đơn): mỗi ngày một món, cả chợ góp đủ 40; mỗi món trả hơn thương lái 20% (tính vào trần thu nhập ngày), mỗi người tối đa 15; đủ mâm thì ai góp từ 5 món được lì xì 200k (tài khoản mới không nhận lì xì). Một người chơi nhiều ngày vẫn góp được, không bắt buộc đủ. **Vá:** giới hạn 3 đơn một giờ bị đặt lại khi máy chủ khởi động. Ca test NG13, NG14. |
| 25/12/2026 | v7.7.0 | **Đấu giá:** rút món về khi chưa ai trả, thêm nút trả **Giá khác**. **Vá:** tài khoản mới dẫn đầu nhiều phiên cùng lúc nay cộng dồn vào hạn mức chuyển tiền; máy chủ tắt (lúc cập nhật) chờ ghi xong phiên đấu giá và tuần nhà đẹp. **Chuồng:** nút Thu và chăm hết. Ca test DG3, NG12. |
| 25/12/2026 | v7.6.0 | Nút 📜 có thêm tab **💰 Kiếm tiền**: mọi cách làm ra tiền và các mức giới hạn, số lấy từ luật game. Thu chuồng và giao đơn tính vào câu đố chống bot như câu cá, đốn củi. Ca test NG11. |
| 25/12/2026 | v7.5.0 | **Đấu giá đồ** ở Nhà làng (`games/daugia.js`): phiên 10 phút, bị vượt thì hoàn tiền, phí 10%, trả tối đa 3 lần giá trị, tài khoản mới bị giới hạn như khi mua bán. Chuồng trại và quán hiện trên cảnh 3D ở căn nhà chính. Ca test DG1, DG2, NG10. |
| 25/12/2026 | v7.4.0 | **Khách mặc cả:** đứng ở Chợ quê trông sạp thì có khách trả giá, chọn bán hoặc giữ giá (tối đa 1,3 lần giá thương lái). Vá: cô Năm bán tối đa 60 cái mỗi thứ một ngày (trước đó mua nguyên liệu, nấu rồi bán quán/đơn lời mãi); bán nhà thì quán đóng; tài khoản mới không nhận giải nhà đẹp. Quán bán lúc vắng được báo lại khi vào chợ. Ca test NG8, NG9, MC1. |
| 25/12/2026 | v7.3.0 | Sáu con đua và hai chú gà chọi trên bảng chơi vẽ lại bằng nét mượt (`public/con-art.js`), thay hình pixel cũ. Ca test CL2. |
| 25/12/2026 | v7.2.1 | Cửa sổ máy tính hẹp (dưới 780px): khung chat và tin báo thu lại, không đè lên bảng bên phải. |
| 25/12/2026 | v7.2.0 | **Nghề ở nhà:** bếp, lò mứt, bàn thủ công (kèm ba trò khéo tay), chuồng vịt, heo, ao cá, tổ ong. **Quán trước nhà** (chủ đứng quán hoặc thuê phụ quán). **Chợ quê:** giá thương lái đổi theo ngày, bán dồn một món thì rẻ dần (sau 30 cái, đáy 40%), đơn đặt hàng ai giao trước được trước. Quán, đơn hàng, thưởng khéo tay quá 5tr một ngày chỉ còn 20%. **Nhà đẹp:** điểm, thả tim, thưởng tuần. Logo, ảnh xem trước khi gửi link, nút Rủ bạn. Code mới ở `games/nghe.js`. Ca test NG1–NG7. |
| 24/12/2026 | v7.1.0 | **Xe đạp** 1tr (2 chỗ, nhanh gấp 1,2), bên cạnh xe máy và xe hơi. Đặt đồ vào chỗ vướng thì tự nhích sang chỗ trống gần nhất (góp ý ledinhhuy). Nhà lá có mục Mái kèm lời giải thích (góp ý ntpt_). Thêm ca test XE4, GY3, CL1 (cú pháp file trình duyệt) |
| 24/12/2026 | v7.0.2 | Sửa giao diện: trên màn laptop hẹp, thanh người đứng gần không còn đè ô chat; chip 10k khi được chọn không còn trắng trơn |
| 24/12/2026 | v7.0.1 | **Vá trả đồ mua lầm:** đồ đã phát tác dụng (heo đất đã đẻ tiền, đã ăn thêm 5%, đã nhận Ông Địa x2…) thì chỉ bán lại nửa giá; mua đi trả lại cùng một món chỉ báo cả chợ một lần. Thêm ca test CG9 |
| 24/12/2026 | v7.0 | **Xe cộ** (góp ý quocbao, hild): mua ở Shop xe máy 5tr (2 chỗ, nhanh gấp 1,4) hoặc xe hơi mui trần xanh rêu 15tr (4 chỗ, nhanh gấp 1,7). Phím G hoặc nút 🚗 để lái; bạn đứng gần bấm “Lên xe”. Vào khu vui chơi thì xe tự gửi; ngồi xe không nhặt được lộc rơi, nên xe không giúp kiếm tiền (`games/xe.js`). **Camera “Luôn ở sau lưng”** trong Cài đặt (góp ý hild). **Mua lầm trả lại trong 3 phút nhận đủ tiền**, trừ đồ hiếm (góp ý quocbao). Thêm ca test XE1–XE3 |
| 24/12/2026 | v6.9 | **Công bằng, chống gian.** Sòng bài: giữ cọc lúc chia bài nên cược tất tay hết lời hơn (trước đó xì dách +5,1%, cào +1,1% mỗi ván; giờ đều âm nhẹ như bình thường). Ông Địa phát đủ 5 lần đầu mỗi ngày, sau đó 50k mỗi 3 phút. Heo đất tối đa 1tr/ngày. Tài khoản mới (dưới 1 ngày hoặc chưa đủ 20 lượt chơi) chỉ chuyển cho người khác 200k/ngày. Câu đố của Bà Tám khi câu cá, đốn củi quá lâu hoặc giật cần đều như máy (`lib/guard.js`). Chặn đi xuyên tường. Chat dồn dập tự khoá 1 phút. **Quản lý:** /gopy, /xem, /so, /phat, /datlai; sổ chuyển tiền ở collection `logs`, giữ 30 ngày. **Nhẹ mạng:** state chỉ gửi phần thay đổi, 235 → 21 MB/giờ/người (6 người); file tĩnh nén sẵn, có ETag. Thêm ca test CG1–CG8 |
| 24/12/2026 | v6.3 | **Khung chat chung** có lịch sử, tab Tin chợ, số tin chưa đọc; bong bóng chat hiện 8 giây. Giữ A/D không còn làm máy quay xoay vòng. Thêm ca test Z1 |
| 24/12/2026 | v6.3.1 | **Vá an toàn**: chặn các gói tin và đường dẫn lạ làm sập server; mã món lạ không còn làm hỏng tiền; giới hạn 60 gói/giây mỗi kết nối, 40 kết nối và 20 tài khoản mới mỗi giờ mỗi IP; lấy IP thật từ Cloudflare; một kết nối chỉ vào một tài khoản; bớt thông báo vào/ra, rao bán, thách đấu dồn dập. Thêm ca test AN1–AN3 |
| 24/12/2026 | v6.3.2 | Sạp bắn cá: chạm hoặc bấm nhanh là bắn ngay, máy yếu không còn mất phát bắn |
| 24/12/2026 | v6.4 | **Quản lý chợ** (`lib/admin.js`): tài khoản trong biến `ADMIN_USERS` (mặc định `admin`) gõ /tb, /khoa, /mokhoa, /duoi, /xoachat, /ds trong khung chat; có huy hiệu, người khác không đặt được tên nghe giống quản lý. **Bảng Tỉ lệ** (`lib/board.js`) trong Nhiệm vụ: tỉ lệ theo luật, tỉ lệ thật của cả chợ, kết quả gần đây. **Chat** lưu ở meta `chat`, khởi động lại vẫn còn. **Heo đất** ngủ khi treo máy 5 phút. Người chơi vào server mới lần đầu thì đọc lại từ DB, deploy không đè mất tiền. Thêm ca test QL1–QL5 |
| 24/12/2026 | v6.4.1 | Từ góp ý người chơi: dời cây và cột đèn khỏi lối ra cổng dưới (cạnh sạp lô tô); ở đường đua, nút ném mờ đi khi hết lượt hoặc sắp tới đích, bấm không được thì luôn báo lý do. Thêm ca test GY1–GY2 |
| 24/12/2026 | v6.5 | **Cô Năm hàng xén** ở chợ quê, theo góp ý của ntpt_: bán nguyên liệu, quà biếu và một món bày nhà giá hời đổi mỗi ngày. Thêm ca test CN1–CN2 |
| 24/12/2026 | v6.6 | Theo góp ý của quocbao: **kiểu nhà** (màu tường, cổng, hàng rào) và **nút nhảy** 🦘. Thêm ca test NH1–NH2 |
| 24/12/2026 | v6.7 | Theo góp ý của ntpt_: **tiến lên miền Nam** ở ba chiếu trước sân khấu, thiếu người thì NPC đánh cùng (`games/tienlen.js`, `public/tienlen.js`, `public/tienlen-ui.js`). Thêm ca test TL1–TL6 |
| 24/12/2026 | v6.7.1 | Bảng Tỉ lệ: lúc deploy, server mới cộng dồn phần server cũ vừa ghi thay vì đè lên (`board.rebase`). Thêm ca test QL6 |
| 24/12/2026 | v6.8 | Theo góp ý của quocbao: **sửa nhà** (cửa, hiên, tường và sàn trong nhà, xem thử, đặt tên). Tiến lên: nút Ván nữa, công an không phạt chiếu đang đánh. Sửa lỗi: đi nhanh tới Rừng tre bị thả ngoài khu nên không hiện nút đốn củi; nút Vào nhà báo "lại gần cửa"; cột đèn chắn cổng nhà. Mua món đắt phải bấm hai lần. Tỉ lệ đá gà tính từ một lần đo nên luôn trong 1,2–3,6. Thêm ca test NH3–NH6, TL7 |
| 23/12/2026 | v6.2 | **Sạp bắn cá ông Cường** (`games/banca.js`, `public/banca.js`), góc nhìn theo nhân vật, vật che nhân vật tự khoét thưa, làm lại giao diện sơn mài đỏ vàng, sáu hình bầu cua vẽ lại như bàn giấy (`public/baucua-art.js`). Thêm 5 ca test nhóm Y |
| 23/12/2026 | v6.1 | **Noel ghé chợ** (23–25/12): cảnh tuyết, cây thông mở quà mỗi ngày, 4 món đồ Noel, ông già Noel rải quà, ném tuyết, đại hội tối 24. File mới `games/noel.js`. Thêm 5 ca test nhóm X |
| 22/12/2026 | v6.0 | **Làng quanh chợ:** bản đồ rộng gấp 3,5 lần, 30 lô đất, nhà 3 cấp vào được bên trong, vườn, gà, câu cá, rừng tre, xưởng nghề, chợ quê, đấu giá, thuê vườn, xông đất, tặng quà. Thêm 3 nhiệm vụ, 8 thành tựu, bản đồ đi nhanh và túi đồ |
| 22/12/2026 | v5.0 | **Đổi tên game** từ “Chợ Tết Bịp Bợm” thành “Chợ Tết”. **3D:** cả chợ dựng lại bằng three.js, máy quay xoay / phóng to được, mái nhà tự mờ khi che nhân vật, camera chạy theo đoàn đua, giao thừa tự ngước lên xem pháo hoa. **Bỏ bịp:** gỡ nhà cái gian, lá trong tay áo, nhìn trộm, thuốc cho gà, tố bịp. **Cân bằng:** tỉ lệ đua và đá gà tính từ xác suất, trần cược 2tr mọi khu, đồ mặc còn +5%, heo đất 8k → 3k, pháo ở trường đua không còn thiên vị, luật bằng điểm xì dách và cào. **Mới:** Lô tô, Cây lì xì, oẳn tù tì cược tay đôi, ném pháo trêu, biểu cảm, câu chat nhanh, khách chợ máy, 4 sự kiện (rải lộc, Niên thú, công an, giảm giá), hướng dẫn người mới, đổi mật khẩu, hạng của mình, thông báo theo khu, server chặn dịch chuyển tức thời. Bản đồ cao 53 ô. Test 96 ca (thêm nhóm Q, R) |
| 19/12/2026 | v4.0 | Bản đồ cao 40 ô, thêm dãy dưới: Đá gà (gà máy, tỉ lệ theo chỉ số, cho gà uống thuốc + tố), Thầy đồ (xin quẻ 1 lần/ngày có hiệu ứng, xin chữ thư pháp ô đồ thứ tư), Sân khấu giao thừa (múa lân, cây nêu, bảng đếm ngược). Giữ chân: lì xì điểm danh 7 ngày, 3 nhiệm vụ/ngày, 20 thành tựu + danh hiệu dưới tên, BXH lãi tuần chốt 00:00 thứ Hai thưởng top 3. Kinh tế: 3 món hiếm/ngày giới hạn 3 cái, đồ giới hạn Tết 31/01–10/02. Nhạc ngũ cung + hiệu ứng WebAudio, bảng cài đặt (âm lượng, máy yếu), góp ý lưu DB. Vận hành: Telegram, Firebase Analytics, bắt crash. Tách server thành `games/*.js` + `lib/core.js`, `lib/progress.js`, `lib/telegram.js`. Collection mới `feedback`, `seasons`, `meta`. Test lên 91 ca (thêm nhóm J–O) |
| 18/12/2026 | v3.2 | Tài khoản: đăng ký/đăng nhập bằng tên + mật khẩu (scrypt), phiên 30 ngày, tối đa 10 lần thử/phút/IP, máy mới đá máy cũ, tên hiển thị tách riêng. Lưu trữ chuyển sang MongoDB (`players`, `sessions`), bắt buộc có `MONGODB_URI`, ghi ngay mỗi lần đổi theo hàng đợi từng người, tiền ghi vào cộng cả tiền đang cược. Bỏ `data.json` và `reset.bat`. Thêm `lib/store.js`, `.env.example`, thư viện `mongodb` 7. Test lên 68 ca (thêm nhóm I, viết lại nhóm G, sửa H1 chập chờn) |
| 18/12/2026 | v3.1 | Deploy lên Render: thêm `render.yaml` (Free, Singapore, health check `/healthz`, tự deploy khi push `main`), server có đường dẫn `/healthz`. Thêm `.gitattributes`. Repo chuyển sang GitHub `ngocnhan2k4/tet-2026`, bỏ `node_modules` khỏi repo, khoá phiên bản bằng `package-lock.json`, `start.bat` tự chạy `npm ci` lần đầu |
| 18/12/2026 | v3.0 | Chợ mở liên tục: bỏ host, sảnh chờ, đồng hồ ván và vòng quay phạt. Lưu tiền vào `data.json`. BXH mọi lúc top 10. Tiền Việt (nhân 1.000, ghi gọn 500k / 1,25tr). Ngày đêm theo giờ thật với đèn lồng, đôm đóm, pháo hoa giao thừa. Điện thoại: nút nổi bấm mới mở bảng |
| 18/12/2026 | v2.2 | Chơi được trên điện thoại màn ngang (Android và iPhone): joystick ảo, nút chat, nút BXH, màn “Xoay ngang” khi cầm dọc |
| 18/12/2026 | v2.1 | Thêm tài liệu Game Bible, file DESIGN.md và bộ test `test.js` (57 ca) |
| 18/12/2026 | v2.0 | Thêm Sòng Bài Tết: Xì Dách luật Việt (nhà cái úp 2 lá) và Cào 3 Lá, có lá trong tay áo, nhìn trộm và tố bịp |
| 18/12/2026 | v1.0 | Bản đầu: chợ Tết pixel art, chat, Bầu Cua Bịp, Đua Con Giáp, Shop Đồ Tết, Ông Địa, vòng quay phạt, chạy LAN ở cổng 3979 |

### Backlog

Làm theo quy trình phỏng vấn → “chốt” → làm, và làm từ từ từng món một.

| Ý tưởng | Ghi chú |
| --- | --- |
| Cho vay có lãi giữa người chơi | Tặng đồ đã có ở v6 |
| Mở cho người lạ: lọc chat, khoá tài khoản, đo tải nhiều người | Chủ game tạm hoãn khi làm v6 |
| Công cụ admin đặt lại mật khẩu, khoá tài khoản | Hiện quên mật khẩu là mất tài khoản |
| Lịch sử giao dịch (thắng/thua/mua/bán) để tra lại khi có tranh cãi | Đã bàn khi chọn MongoDB, chưa làm |
| Cân bằng lại số liệu sau buổi chơi đầu, đặc biệt tiền thưởng sự kiện và heo đất | Chờ phản hồi của ae |
| Server kiểm tra va chạm khi di chuyển | Đã chặn đi quá nhanh, chưa chặn đi xuyên tường |
| Giới hạn spam chat / cược / mua bán dồn dập |  |
| Ảnh xem trước khi chia sẻ link (Open Graph) và mời bạn có thưởng | Đã đề xuất khi bàn quảng bá v4, chưa chốt |
| Nuôi gà riêng để thách đấu người khác | Phương án lớn hơn của Đá gà, chưa chốt |
| Pet đi theo nhân vật, vệt hiệu ứng khi đi; bàn VIP có phí vào | Chỗ tiêu tiền khác, chưa chốt |

### Phản hồi sau mỗi buổi chơi

Sau mỗi buổi, ghi lại những chỗ ae khoái, những chỗ cụt hứng và các con số cần chỉnh.

| Ngày chơi | Số người | Khoái | Cụt hứng | Cần chỉnh |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |
