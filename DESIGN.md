# Chợ Tết Bịp Bợm — Game Bible

Cập nhật: 19/12/2026 (v4.0) · Bản online: https://claude.ai/artifact/7sFAidZjCFcNacoDkQmyPL

> File này và doc online có cùng nội dung. Mỗi lần thêm tính năng: chạy `node test.js`, rồi cập nhật cả hai.

## Hướng đi

Chợ Tết Bịp Bợm là party game Tết nhiều người, mở bằng trình duyệt trên laptop hoặc điện thoại cầm ngang: chạy LAN ở cổng 3979 hoặc trên Render. Chợ mở liên tục: không có host, không có đồng hồ ván, không có vòng quay phạt. Mỗi người có tài khoản riêng (tên đăng nhập + mật khẩu); tiền tính bằng đồng Việt Nam và được lưu ở MongoDB ngay mỗi lần thay đổi, nên đổi máy hay server khởi động lại vẫn còn. Game không giới hạn cứng số người; đã thử với 1–12 người.

Vòng chơi chính: đăng ký tài khoản, nhận 1.000.000đ → dạo chợ và cược ở các khu (bầu cua, đua, sòng bài, đá gà) → sắm đồ để khoe và nhận tác dụng → cháy túi thì xin Ông Địa → leo BXH tài sản và BXH lãi tuần. Mỗi ngày quay lại điểm danh nhận lì xì, làm 3 nhiệm vụ, xin quẻ, săn đồ hiếm bán theo đợt; mở thành tựu để có danh hiệu gắn dưới tên.

Tiền trong game là **tiền ảo để vui**: không nạp, không rút, không đổi thưởng. Dòng này hiện trên màn đăng nhập và phải giữ nguyên khi quảng bá.

### Nguyên tắc giữ hướng

1. **Vui trước, công bằng sau.** Mỗi tính năng phải tạo ra chuyện để ae la hét hoặc cười, chứ không chỉ để thêm số liệu.
2. **Bịp luôn là lựa chọn, và luôn có cách bắt.** Mọi kiểu bịp đều có cách phát hiện (tố, kính râm, nhà cái bắt). Người chơi sạch không bao giờ bị thiệt chỉ vì không bịp.
3. **Ván ngắn.** Một ván ở bất kỳ khu nào không quá khoảng 1 phút, để ai cũng ghé vào chơi rồi đi chỗ khác được.
4. **Không ai bị loại.** Tiền không bao giờ âm. Ông Địa luôn cứu người cháy túi.
5. **Chợ luôn mở, tiền không mất oan.** Không ai phải chờ ai bắt đầu. Tắt server giữa ván thì tiền đang cược được hoàn lại.
6. **Server quyết định mọi thứ dính đến tiền.** Client chỉ gửi yêu cầu, server kiểm tra vị trí, giai đoạn và số dư rồi mới xử lý.
7. **Chơi được trên cả laptop và điện thoại.** Tính năng mới phải dùng được bằng chuột/phím lẫn cảm ứng.
8. **Mở rộng số người không cần viết lại.** Không đặt giới hạn cứng. Khu mới phải chạy được với 1 người và khi đông hơn 6 người.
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
- **Nhiệm vụ ngày:** mỗi người 3 nhiệm vụ khác nhau, chọn ngẫu nhiên theo người và ngày từ 13 loại (cược / thắng bầu cua, đua, bài, đá gà, ném pháo, tố trúng, bịp trót lọt, ăn ván lãi từ 300k, xin quẻ, chúc Tết 3 câu…). Thưởng 50k–200k, xong là tự cộng tiền. Câu chat chỉ tính tối đa 1 câu mỗi 4 giây.
- **Thành tựu:** 20 cái (Lính mới chợ Tết, Đại gia chợ Tết ≥ 10tr, Tỷ phú phố chợ ≥ 50tr, Ăn đậm, Cháy túi, Con nợ Ông Địa, Thánh bịp, Tay mơ bịp, Thần tố, Tố nhầm chuyên nghiệp, Vua bầu cua, Thần đua, Thần bài, Chiến thần gà, Chuyên cần, Tín đồ tâm linh, Số hưởng, Nhà sưu tầm, Dân chơi Tết, Chăm chỉ). Mở khoá thì cả chợ thấy thông báo.
- **Danh hiệu:** chọn 1 danh hiệu đã có (tên thành tựu hoặc danh hiệu tuần) để hiện «nghiêng» dưới tên nhân vật, hoặc không hiện.
- **BXH tuần:** tuần tính từ thứ Hai đến Chủ nhật. Xếp theo **lãi từ cược và tố bịp** trong tuần; lì xì, nhiệm vụ, Ông Địa, thưởng tuần không tính. Ví tiền không bị reset. 00:00 thứ Hai chốt: top 3 có lãi dương nhận 3tr / 2tr / 1tr và danh hiệu “🥇 Vua chợ tuần 14/12”, “🥈 Á quân chợ…”, “🥉 Hạng ba chợ…”. Kết quả lưu ở collection `seasons`. BXH tài sản vẫn giữ như cũ; bảng góc phải hiện thêm top 3 lãi tuần.

### Bầu Cua Bịp

- Vòng: đặt cược 15 giây → lắc 2,5 giây → kết quả 8 giây.
- Có 6 mặt: Nai, Bầu, Gà, Cá, Cua, Tôm. Mỗi viên ra trùng mặt mình cược thì ăn x1 tiền cược. Không viên nào trùng thì mất tiền cược.
- **Nhà cái gian:** đầu mỗi ván, nếu có từ 2 người trong khu thì 75% ván đó một người ngẫu nhiên được làm nhà cái gian. Người này chọn một mặt (hoặc không bịp). Nếu chọn, chắc chắn có 1 viên ra mặt đó.
- **Tố bịp:** trong lúc hiện kết quả, ai cũng tố được, tốn 50k. Ván có bịp thì nhà cái đền mỗi người tố 300k (tối đa bằng số tiền nhà cái đang có), người tố được hoàn lại 50k. Ván sạch thì người tố mất 50k.

### Đua Con Giáp

- Vòng: đặt cược 15 giây → đua (tối đa 45 giây) → kết quả 7 giây.
- 6 con giáp: Tý, Sửu, Dần, Mão, Thìn, Mùi. Mỗi lượt mỗi con có phong độ ngẫu nhiên. Con có phong độ cao nhất nhận tỉ lệ x2, thấp nhất x8 (dãy tỉ lệ 2, 3, 4, 5, 6, 8).
- Thắng thì nhận lại tiền cược x tỉ lệ.
- Trong lúc đua: 🧨 pháo làm con bị ném đứng hình 1,5 giây, 🧧 lì xì giúp tăng tốc 2 giây. Mỗi lần tốn 40k, cách nhau ít nhất 1,2 giây.
- Sự kiện ngẫu nhiên (khoảng mỗi 7 giây một lần cho mỗi con): bị hỏi bao giờ cưới (chạy lùi), mẹ gọi về ăn cơm (đứng im), được lì xì (tăng tốc), say rượu nếp (tốc độ lung tung), thấy crush (tăng tốc), giẫm vỏ hạt dưa (đứng im), bị so sánh con nhà người ta (chạy lùi).

### Xì Dách (Chú Ba Sòng)

- Vòng: đặt cược 12 giây → chơi 16 giây → lật bài 9 giây. Nếu chưa ai cược thì ván chờ tiếp.
- Luật Việt. Mỗi người 2 lá, nhà cái **úp cả 2 lá** đến lúc lật bài. A tính 11, 10 hoặc 1 khi có 2 lá, tính 10 hoặc 1 khi có từ 3 lá.
- Dưới 16 điểm (non) thì bắt buộc rút. Hết giờ mà chưa đủ 16, hệ thống tự rút. Tối đa 5 lá. Quá 21 là quắc.
- Thứ hạng bài: xì bàn (A-A) > xì dách (A + 10/J/Q/K) > ngũ linh (5 lá không quá 21) > bài thường từ 16 đến 21 điểm > quắc.
- Người thắng bằng xì bàn, xì dách hoặc ngũ linh ăn x2. Nhà cái thắng bằng mấy bộ này thì người chơi thua x2. Hai bên cùng quắc thì hoà. Hai bên cùng ngũ linh thì bên ít điểm hơn thắng.
- Nhà cái máy: chưa đủ 16 thì rút, đúng 16 thì 50% rút, đúng 17 thì 20% rút, từ 18 trở lên thì dằn.

### Cào 3 Lá (Cô Tư Cào)

- Vòng: đặt cược 12 giây → nặn bài 9 giây → lật bài 9 giây.
- Lấy hàng đơn vị của tổng 3 lá: A = 1, 10/J/Q/K = 0. 9 nút là cao nhất.
- Ba tiên (3 lá đều là J/Q/K) thắng mọi bài thường và ăn x3. Bằng điểm thì hoà.

### Bịp ở sòng bài

Bịp là tuỳ mỗi người, áp dụng cho cả 2 bàn.

- **Lá trong tay áo:** lúc chia bài, nếu có từ 2 người trong khu thì 60% ván đó một người đã cược được tặng bí mật 1 lá. Muốn bịp thì tráo lá đó với một lá trong tay. Cuối ván ai cũng tố được, luật tố giống bàn Bầu Cua.
- **Nhìn trộm:** chỉ người đã cược mới nhìn trộm được. Tốn 30k để xem 1 lá úp của nhà cái; riêng Xì dách còn xem trước được lá sắp rút. Có 30% bị nhà cái bắt: bị bắt thì không xem được, bị phạt gấp đôi tiền cược (tối đa bằng số tiền đang có), và cả chợ đều nhận thông báo.

### Đá Gà

- Vòng: đặt cược 20 giây → đá tối đa 12 hiệp (mỗi hiệp 1,2 giây) → kết quả 8 giây.
- Mỗi trận 2 gà máy, gà **Đỏ** và gà **Xanh**, tên ngẫu nhiên (Gà Nòi Bình Định, Gà Tre Củ Chi…), chỉ số ngẫu nhiên: sức 5–10, tốc 5–10, máu 60–100.
- **Tỉ lệ cược** tính từ xác suất thắng (mô phỏng 400 trận), nhà cái giữ khoảng 10%, luôn nằm trong 1,2–6. Gà mạnh tỉ lệ thấp. Thắng nhận tiền cược × tỉ lệ.
- Mỗi hiệp gà nhanh hơn đá trước. Tốc cao hơn thì dễ trúng hơn (50–95%), sát thương = sức × 1,2–2,2, 12% trúng cựa (gấp đôi). Hết máu là thua; hết 12 hiệp thì gà còn nhiều % máu hơn thắng.
- **Cho gà uống thuốc** (bịp): trong lúc đặt cược, trả 100k để gà một bên mạnh hơn 25% (tối đa +50% nếu nhiều người cùng cho), mỗi người 1 liều mỗi trận. Kính râm có 70% đánh hơi được.
- **Tố:** lúc kết quả, ai không bịp cũng tố được (50k). Có gà uống thuốc thì mỗi kẻ bịp **mất số tiền thắng trận đó** và đền mỗi người tố tối đa 300k; người tố được hoàn phí. Không có thì người tố mất 50k (quẻ Hung mất 100k).

### Thầy Đồ

- **Xin quẻ:** 20k, mỗi ngày 1 quẻ, hiệu lực tới hết ngày. Xác suất: Đại cát 15%, Cát 35%, Bình 35%, Hung 15%, kèm một câu bói vui.
  - Đại cát: Ông Địa lì xì thêm 20%, nhìn trộm bài chỉ 20% bị bắt (thay vì 30%). Cả chợ thấy thông báo.
  - Cát: Ông Địa lì xì thêm 10%. Bình: không có gì. Hung: tố sai mất gấp đôi phí (ở mọi khu).
- **Xin chữ thư pháp:** Phúc, Lộc, Thọ (88k), An (68k), Tài, Phát (168k). Ô đồ thứ tư “chữ”, hiện trên giấy đỏ xoay chéo trên đầu nhân vật. Chỉ mua ở Thầy đồ, bán lại nửa giá.

### Sân khấu giao thừa

Khu trang trí ở góc phải dưới: sân khấu có múa lân, cây nêu, bảng đếm ngược lớn tới 00:00 ngày 06/02/2027 (giờ VN). Đứng trong khu thì bảng chơi hiện đồng hồ ngày / giờ / phút / giây. Qua giao thừa thì hiện “Chúc mừng năm mới”.

### Shop Đồ Tết

- Mua xong mặc luôn. Mỗi người có 4 ô đồ: mũ, áo, phụ kiện, chữ (chữ mua ở Thầy đồ).
- Tác dụng chỉ có khi đang mặc món đó.
- Bán lại được nửa giá. Tài sản = tiền mặt + nửa giá các món đồ đang có.
- **Đồ hiếm bán theo đợt:** mỗi ngày (giờ VN) Shop bày 3 món trong 7 món hiếm, ai cũng thấy giống nhau. Mỗi món chỉ có 3 cái cho cả server mỗi đợt, giá 5tr–50tr. Mua được thì cả chợ thấy thông báo. Số đã bán lưu ở collection `meta` nên khởi động lại server vẫn giữ.
- **Đồ giới hạn dịp Tết:** Mão Ngọc Hoàng 5tr, Áo dài rồng vàng 8tr, Cành đào Tết 2tr, Dây pháo đỏ 3tr. Chỉ bán từ 23 tháng Chạp đến hết mùng 5 (31/01–10/02/2027, giờ VN), qua Tết không bán lại.
- Đồ hiếm và đồ Tết chủ yếu để khoe và là chỗ tiêu tiền, giúp tiền trong chợ không phình mãi.

### Ông Địa

Ông Địa chỉ phát lì xì cho ai còn dưới 200k: mỗi lần 150k, gấp đôi nếu đang mặc Áo dài đỏ, thêm 20% / 10% nếu hôm nay xin được quẻ Đại cát / Cát. Mỗi người được xin 1 lần mỗi phút.

### Âm thanh, cài đặt, góp ý

- **Âm thanh** tạo bằng WebAudio ngay trong trình duyệt (`public/audio.js`), không dùng file nên không dính bản quyền: nhạc nền ngũ cung 104 BPM (đàn, trống, mõ, chũm chọe), tiếng xúc xắc, chia bài, dây pháo, xu, thắng/thua, thành tựu, gà đá, gà gáy, pháo hoa giao thừa. Nhạc bắt đầu khi bấm “Vào chợ” (trình duyệt chặn tự phát), tạm dừng khi chuyển tab.
- **Cài đặt** (nút ⚙): âm lượng nhạc, âm lượng hiệu ứng, chế độ máy yếu (tắt hoa rơi và ánh sáng ban đêm). Lưu trong trình duyệt của từng máy.
- **Góp ý** (nút 📮): chọn Báo lỗi / Ý tưởng / Khác, tối đa 500 ký tự, mỗi người 5 lần mỗi ngày. Lưu ở collection `feedback` (kèm khu đang đứng) và gửi qua Telegram nếu có cấu hình. (Nút dùng 📮 vì 💬 đã là nút chat trên điện thoại.)

### Ngày đêm

- Chạy theo giờ thật trên máy của từng người, chỉ để đẹp, luật không đổi. Thanh trên cùng hiện giờ và buổi trong ngày.
- Sáng sáng rõ (7h30–16h), chiều ngả vàng, hoàng hôn cam đỏ (17h–19h30), tối thì cả chợ tối lại: đèn lồng, bàn chơi, bàn thờ Ông Địa và cột đèn trường đua phát sáng, mỗi nhân vật có quầng sáng nhỏ, có đôm đóm bay.
- Giao thừa thật (0h ngày 6/2/2027, mùng 1 Tết Đinh Mùi): 60 giây cuối hiện đếm ngược, sau đó 1 giờ pháo hoa và chữ “Chúc mừng năm mới”.
- Thử giờ khác bằng cách thêm `?time=21:30` vào cuối link. Thử giao thừa bằng `?time=giaothua`.

### Chơi trên điện thoại

- Chỉ chơi ở màn ngang. Cầm dọc thì hiện màn “Xoay ngang điện thoại để chơi”. Riêng màn hình vào game dùng được cả dọc lẫn ngang.
- Giao diện điện thoại tự bật khi máy có cảm ứng mà không có chuột. Thêm `?mobile=1` vào cuối link để ép bật.
- Đi lại bằng joystick ảo ở góc dưới bên trái. Kéo càng xa thì đi càng nhanh.
- Bước vào khu chơi thì **không tự mở bảng**, chỉ hiện nút nổi ở góc phải dưới, ví dụ “🎲 Bầu cua · cược 12s”. Nút nhấp nháy khi có việc cần làm (được làm nhà cái gian, có lá trong tay áo, đang chờ mình rút/dằn).
- Bấm nút thì bảng mở bên phải (khoảng 41% chiều ngang, cuộn được), có nút ✕ để đóng. Rời khu thì bảng tự đóng. Laptop vẫn tự mở bảng như cũ.
- Nút 💬 mở ô gõ chat. Nút BXH ở góc phải trên cùng bật/tắt bảng xếp hạng. Ngay dưới là 3 nút 📜 ⚙ 📮 (ẩn khi đang mở bảng chơi).
- Trên Android, bấm “Vào chợ” sẽ vào toàn màn hình và khoá màn ngang. iPhone không hỗ trợ nên ae tự xoay máy.

## Bảng số liệu kinh tế

Tiền tính bằng đồng Việt Nam: khởi đầu 1.000.000đ, chip 10k / 50k / 100k / 500k. Chỗ chật ghi gọn kiểu 500k hoặc 1,25tr; tiền của bạn, BXH và thông báo ghi đủ kiểu 1.250.000đ. Phần lớn số liệu nằm trong `public/shared.js`; thời gian các giai đoạn và tỉ lệ nằm ở đầu file của từng khu trong `games/`. Khi đổi một con số, ghi lý do vào cột Ghi chú và thêm một dòng vào Nhật ký.

### Số liệu chung

| Thông số | Giá trị | Nơi sửa | Ghi chú |
| --- | --- | --- | --- |
| Tiền khởi đầu | 1.000.000đ | shared.js `START_MONEY` | Chỉ cho người mới; người cũ giữ tiền đã lưu |
| Mức cược | 10k / 50k / 100k / 500k | shared.js `CHIPS` |  |
| Cược tối đa mỗi ván sòng bài | 2tr | shared.js `CARD_MAX_BET` | Bầu cua và đua chưa có giới hạn |
| Phí tố bịp | 50k | shared.js `ACCUSE_COST` | Tố trúng được hoàn lại |
| Tiền đền cho mỗi người tố trúng | 300k | shared.js `ACCUSE_REWARD` | Tối đa bằng số tiền kẻ bịp đang có |
| Pháo / lì xì ở trường đua | 40k (20k nếu mặc vest) | shared.js `ITEM_COST` | Cách nhau ít nhất 1,2 giây |
| Nhìn trộm bài | 30k, bị bắt 30%, phạt 2 × tiền cược | shared.js `PEEK_COST` |  |
| Ông Địa | 150k mỗi lần, chỉ khi dưới 200k, 1 lần/phút | shared.js `BEG_*` | x2 nếu mặc Áo dài đỏ |
| Heo đất | +8k mỗi 10 giây khi đang online | shared.js `PIG_INCOME` |  |
| Tỉ lệ có nhà cái gian (bầu cua) | 75% mỗi ván, cần ít nhất 2 người trong khu | server.js `bcNew` |  |
| Tỉ lệ có lá trong tay áo | 60% mỗi ván, cần ít nhất 2 người trong khu | server.js `cdDeal` |  |
| Tỉ lệ cược trường đua | 2, 3, 4, 5, 6, 8 | server.js `ODDS` | Phong độ cao nhất nhận x2 |
| Tỉ lệ ăn ở sòng bài | Thắng thường x1; xì bàn, xì dách, ngũ linh x2; ba tiên x3 | server.js `xdCompare`, `caoCompare` |  |
| Lưu dữ liệu | Ghi ngay mỗi lần đổi vào MongoDB | server.js `syncDirty` | Tiền ghi vào DB cộng cả tiền đang cược ở ván chưa trả |
| Lì xì điểm danh | 100k, 150k, 200k, 250k, 300k, 400k, 500k | shared.js `STREAK` | Bỏ 1 ngày về ngày 1 |
| Nhiệm vụ ngày | 3 cái, thưởng 50k–200k | shared.js `QUESTS`, `QUESTS_PER_DAY` |  |
| Thưởng BXH tuần | 3tr / 2tr / 1tr | shared.js `SEASON_REWARD` | Chỉ top 3 có lãi dương |
| Xin quẻ | 20k, 1 lần/ngày | shared.js `QUE_COST`; xác suất ở games/thaydo.js `ODDS` | Đại cát 15 · Cát 35 · Bình 35 · Hung 15 (%) |
| Thuốc cho gà | 100k, +25% sức (tối đa +50%) | shared.js `DOPE_COST`, games/daga.js `dgDope` |  |
| Tỉ lệ đá gà | 0,9 ÷ xác suất thắng, trong 1,2–6 | games/daga.js `oddsFor` | Nhà cái giữ ~10% |
| Đồ hiếm | 3 món/ngày, 3 cái/món, 5tr–50tr | shared.js `RARE_PER_DAY`, `RARE_STOCK`, `ITEMS` (rare) |  |
| Đợt đồ Tết | 31/01–10/02/2027 | shared.js `TET_SALE` | Giờ VN |
| Góp ý | 5 lần/người/ngày, 500 ký tự | shared.js `FEEDBACK_LIMIT` |  |

Tài khoản: tên đăng nhập 3–20 ký tự, mật khẩu tối thiểu 6 ký tự, phiên đăng nhập 30 ngày, tối đa 10 lần thử đăng nhập/đăng ký mỗi phút mỗi IP (`USERNAME_RE`, `SESSION_DAYS`, `AUTH_LIMIT` trong `server.js`).

### Thời gian mỗi giai đoạn (giây)

| Khu | Đặt cược | Chơi | Kết quả |
| --- | --- | --- | --- |
| Bầu Cua | 15 | 2,5 (lắc) | 8 |
| Đua Con Giáp | 15 | tối đa 45 | 7 |
| Xì Dách | 12 | 16 | 9 |
| Cào 3 Lá | 12 | 9 (nặn bài) | 9 |
| Đá Gà | 20 | tối đa 12 hiệp × 1,2 | 8 |

### Đồ trong shop

| Món | Ô | Giá | Bán lại | Tác dụng khi mặc |
| --- | --- | --- | --- | --- |
| Mũ Thần Tài | Mũ | 500k | 250k | Thắng bầu cua +15% |
| Vest kim tuyến | Áo | 450k | 225k | Pháo và lì xì ở trường đua giảm 50% |
| Heo đất | Phụ kiện | 400k | 200k | +8k mỗi 10 giây |
| Áo dài vàng | Áo | 300k | 150k | Thua bầu cua được hoàn 20% |
| Khăn đóng | Mũ | 250k | 125k | Thắng đua +15% |
| Kính râm soi bịp | Phụ kiện | 220k | 110k | 70% đánh hơi được ván có bịp (bầu cua và sòng bài) |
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
| Chữ Tài, Chữ Phát | Chữ | 168k | 84k | Mua ở Thầy đồ |
| Chữ Phúc, Lộc, Thọ | Chữ | 88k | 44k | Mua ở Thầy đồ |
| Chữ An | Chữ | 68k | 34k | Mua ở Thầy đồ |

Heo đất hoà vốn sau khoảng 8 phút 20 giây online (400k ÷ 8k × 10 giây). Vì chợ giờ mở liên tục và tiền được giữ qua nhiều buổi, heo đất có lợi hơn trước; nếu người có heo bỏ xa BXH quá nhanh thì cân nhắc giảm `PIG_INCOME`. Kính râm có lợi nhất khi bàn đông người.

## Checklist logic

Bản v4.0 đạt cả 91/91 ca kiểm tra (chạy 12 lần liền, kết quả ổn định). Test dùng kho giả trong bộ nhớ thay MongoDB nên chạy không cần .env. Trên Windows bấm đúp chay-test.bat. Mở cửa sổ lệnh trong thư mục game rồi chạy `node test.js` (hoặc `npm test`). Ca nào sai sẽ hiện màu đỏ kèm số mong đợi và số thực tế. Mỗi ca có mã (A1, E4…) giống hệt mã in ra khi chạy test.

Quy tắc: thêm hoặc sửa luật thì phải thêm hoặc sửa ca tương ứng trong `test.js` và trong bảng này. Test không xanh thì chưa giao bản mới.

| Nhóm | Mã | Những gì phải luôn đúng |
| --- | --- | --- |
| A. Luật xì dách | A1–A7 | Xì bàn, xì dách (A + 10/J/Q/K), ngũ linh, quắc, non được nhận đúng. A tính 11 khi có 2 lá, tính 10 khi từ 3 lá |
|  | A8–A14 | Xì bàn thắng xì dách. Bộ đặc biệt ăn và thua x2. Cùng quắc thì hoà. Cùng ngũ linh thì ít điểm hơn thắng. Bằng điểm thì hoà |
| B. Luật cào | B1–B6 | Ba tiên, cách tính nút (10 tính 0), bù. Ba tiên ăn x3. Nhà cái ba tiên thì người chơi thua x1. Bằng nút thì hoà |
| C. Bầu cua | C1–C3 | Trả đúng theo số viên trúng. Tác dụng Mũ Thần Tài và Áo dài vàng đúng |
|  | C4–C5 | Đứng ngoài khu hoặc thiếu tiền thì không cược được |
|  | C6 | Nhà cái gian chọn mặt thì chắc chắn có 1 viên ra mặt đó (thử 30 ván) |
|  | C7–C10 | Tố trúng được 300k và hoàn 50k. Kẻ bịp cháy túi không bị âm. Tố nhầm mất 50k. Nhà cái gian không tự tố mình được |
| D. Đua | D1–D2 | Trả tiền cược x tỉ lệ. Khăn đóng cộng 15% tiền lãi |
|  | D3 | Pháo 40k, lì xì 20k khi mặc vest, có hồi chiêu, tác dụng đúng con được chọn |
|  | D4 | Cuộc đua luôn có người thắng, kể cả khi kẹt quá 45 giây |
| E. Sòng bài | E1 | Cược tối đa 2tr mỗi ván |
|  | E2–E5, E8 | Thắng thường x1, ngũ linh x2, thua nhà cái xì dách x2 mà không bị âm tiền, cùng quắc thì hoà, ba tiên x3 |
|  | E6–E7 | Dưới 16 điểm không được dằn, lúc lật bài hệ thống tự rút cho đủ |
|  | E9–E11 | Nhìn trộm bị bắt thì phạt 2 × cược và không thấy bài. Trót lọt thì thấy đúng lá. Chưa cược thì không nhìn trộm được |
|  | E12, E14 | Tráo lá trong tay áo thì ván bị đánh dấu bịp, bị tố thì phải đền. Không có lá thì không tráo được |
|  | E13 | Chưa ai cược thì bàn chờ, không chia bài |
| F. Shop và Ông Địa | F1–F3 | Mua thì trừ tiền và mặc luôn. Tài sản tính nửa giá đồ. Bán nhận nửa giá. Không mua trùng, không mua khi thiếu tiền |
|  | F4 | Ông Địa chỉ phát khi dưới 200k, mỗi phút 1 lần, mặc Áo dài đỏ được x2 |
| G. Chợ mở liên tục và lưu MongoDB | G1 | Chợ mở ngay với đủ 4 bàn, cược được liền, không cần ai bắt đầu |
|  | G2 | Lưu rồi nạp lại (khởi động lại server) giữ nguyên tiền, đồ, đồ đang mặc, ngoại hình, tên hiển thị; không nạp mã băm mật khẩu lên RAM |
|  | G3 | Ghi ngay mỗi lần đổi; không đổi gì thì không ghi |
|  | G4 | Tiền ghi vào DB cộng cả tiền đang cược; ván đã trả tiền thì không cộng nữa |
|  | G5, G5b | Đổi liên tục khi đang ghi dở thì ghi gộp, bản mới nhất thắng. Ghi lỗi thì tự thử lại, không mất thay đổi |
|  | G6 | Tiền Việt: khởi đầu 1.000.000đ, chip 10k–500k, giá đồ chẵn nghìn, ghi gọn đúng (1,25tr, 500k, 12,5k) |
|  | G7 | BXH tính cả người đã thoát, xếp theo tài sản |
| H. Mở rộng số người | H1 | 12 người cùng cược bầu cua và ngồi chung 1 bàn xì dách vẫn được trả tiền đúng |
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
| K. Đá gà | K1 | Gà mạnh tỉ lệ thấp hơn, tỉ lệ luôn trong 1,2–6 |
|  | K2 | Thắng nhận cược × tỉ lệ; ngoài sới không cược được; tiền treo được tính khi lưu |
|  | K3 | Trận luôn kết thúc trong 12 hiệp và có bên thắng (30 trận) |
|  | K4 | Thuốc trừ 100k, +25% sức, 1 liều/trận; kẻ bịp không tự tố; tố trúng thì kẻ bịp mất tiền thắng + đền 300k |
|  | K5 | Tố nhầm mất 50k, quẻ Hung mất 100k |
| L. Thầy đồ | L1 | Quẻ 20k, 1 lần/ngày, phải đứng ở Thầy đồ; Đại cát và Hung khoảng 15% |
|  | L2 | Đại cát: Ông Địa +20%, nhìn trộm chỉ 20% bị bắt |
|  | L3 | Chữ chỉ mua ở Thầy đồ, đồ shop chỉ mua ở shop; chữ được lưu |
| M. Đồ hiếm và đồ Tết | M1 | Mỗi ngày 3 món hiếm khác nhau, ai cũng thấy giống nhau, giá 5–50tr |
|  | M2 | Mỗi món 3 cái cho cả server; món không bày bán thì không mua được; khởi động lại vẫn giữ số đã bán |
|  | M3 | Đồ Tết chỉ bán 31/01 → hết 10/02/2027 giờ VN |
| N. Góp ý, Telegram, Firebase | N1 | Góp ý quá ngắn bị từ chối, tối đa 5 lần/ngày, lưu DB kèm khu, gửi Telegram |
|  | N2 | Chưa điền token thì không gửi; cùng loại lỗi chỉ báo 1 lần mỗi 5 phút; thoát ký tự HTML |
|  | N3 | Cấu hình Firebase chỉ gửi xuống khi đủ biến môi trường |
| O. Lưu tiến độ | O1 | Lưu rồi nạp lại giữ điểm danh, nhiệm vụ, quẻ, thống kê, thành tựu, danh hiệu, lãi tuần, chữ |
|  | O2 | Dữ liệu hỏng trong DB không làm sập server |
|  | O3 | Điểm danh, cược đá gà qua tin nhắn; state có đủ phần mới và không lộ gà uống thuốc |

### Kiểm tra tay trước mỗi buổi chơi

Các việc này test tự động không kiểm tra được:

- [ ] Mở 2 trình duyệt, đăng ký 2 tài khoản, đi lại thấy nhau, chat hiện bong bóng
- [ ] Đăng nhập cùng tài khoản ở máy thứ hai thì máy đầu hiện “Tài khoản đã vào ở nơi khác”
- [ ] Bảng chơi hiện đúng khi bước vào từng khu (laptop tự mở, điện thoại hiện nút nổi) và không che mất bàn
- [ ] Máy khác trong cùng wifi vào được địa chỉ IP:3979
- [ ] Cược xong tắt server ngay, bật lại, đăng nhập vẫn còn tiền (được hoàn cược nếu ván chưa trả); trên Atlas thấy collection players cập nhật
- [ ] Điện thoại thật (cả Android và iPhone): màn đăng nhập dùng được khi cầm dọc, vào chợ thì yêu cầu xoay ngang, joystick đi được, nút nổi mở/đóng bảng được
- [ ] Laptop vẫn đi bằng WASD, không hiện joystick
- [ ] Ngày đêm: mở link kèm `?time=21:30` thấy chợ tối và đèn lồng sáng; `?time=giaothua` thấy đếm ngược rồi pháo hoa
- [ ] Có nhạc sau khi bấm “Vào chợ”, chỉnh âm lượng trong ⚙ được; iPhone không ở chế độ im lặng
- [ ] Gửi một góp ý, thấy tin Telegram tới (nếu đã cấu hình) và có bản ghi trong collection `feedback`
- [ ] Firebase Console → Analytics → Realtime thấy người đang chơi (nếu đã cấu hình)

## Kỹ thuật

Game gồm một server Node.js (`server.js` + `lib/` + `games/`, cần Node 20.19 trở lên) và một client chạy trên trình duyệt (`public/`), nói chuyện qua WebSocket; đăng ký/đăng nhập đi qua HTTP. Dữ liệu nằm ở MongoDB (Atlas), cấu hình bằng `.env` (`MONGODB_URI`, `MONGODB_DB`; không bắt buộc: `TELEGRAM_*`, `FIREBASE_*`). Hai thư viện ngoài là `ws` và `mongodb`, khoá phiên bản bằng `package-lock.json`, cài bằng `npm ci`.

Server giữ mọi thứ dính tới tiền, trình duyệt chỉ vẽ và gửi lệnh:

```
┌ Trình duyệt (mỗi người 1 tab) ┐   lệnh (JSON)   ┌ server.js (máy host, :3979) ┐
│ index.html + style.css        │ ──────────────▶ │ Xử lý lệnh                  │
│ game.js: vẽ map, bảng chơi    │    WebSocket    │ Vòng lặp 50 ms              │
│ gửi vị trí 15 lần/giây, cược  │ ◀────────────── │ Phát state 15 lần/giây      │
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
| `games/*.js` | Mỗi khu một file: `baucua`, `race`, `cards` (xì dách + cào), `shop` (shop, Ông Địa, đồ hiếm, đồ Tết), `thaydo`, `daga`; `common.js` có phán quyết tố bịp dùng chung |
| `lib/core.js` | Danh sách người chơi, tiện ích, gửi tin, giờ (`core.clock` để test đổi ngày) |
| `lib/progress.js` | Lì xì, nhiệm vụ, thành tựu, danh hiệu, BXH tuần |
| `lib/telegram.js` | Gửi cảnh báo Telegram có hàng đợi và chống bão tin |
| `lib/store.js` | Lớp lưu trữ: `MongoStore` (collection `players`, `sessions`, `feedback`, `seasons`, `meta`) và `MemoryStore` (kho giả cho test), cùng giao diện |
| `.env.example` | Mẫu cấu hình. Copy thành `.env` rồi điền; `.env` nằm trong `.gitignore` |
| `public/audio.js`, `public/analytics.js` | Nhạc + hiệu ứng WebAudio; Firebase Analytics (tải từ gstatic khi có cấu hình) |
| `public/shared.js` | Hằng số dùng chung: bản đồ, vùng các khu, mặt bầu cua, con giáp, đồ, giá (đồng), màu nhân vật, hàm ghi tiền `S.fmt` / `S.short` |
| `public/game.js` | Màn đăng nhập/đăng ký, vẽ pixel art bằng canvas, di chuyển (WASD hoặc joystick), nút nổi, HUD, các bảng chơi, ngày đêm (`drawSky`), pháo hoa giao thừa (`drawCelebration`) |
| `public/index.html`, `style.css` | Khung trang và giao diện. Phần cho điện thoại nằm dưới các quy tắc `body.mobile` |
| `test.js` | 91 ca kiểm tra, xem mục Checklist logic |
| `start.bat`, `chay-test.bat` | Chạy server (kiểm tra `.env`, tự `npm ci` lần đầu), chạy test trên Windows |
| `render.yaml`, `.gitattributes` | Deploy lên Render; cố định kiểu xuống dòng (code LF, `.bat` CRLF) |

### Message giữa client và server

| Chiều | Message | Ý nghĩa |
| --- | --- | --- |
| HTTP POST | `/api/signup`, `/api/login` | Gửi `{username, password}`, nhận `{ok, session, user}` hoặc `{ok:false, error}` |
| HTTP POST | `/api/logout` | Gửi `{session}`, xoá phiên |
| Client → server | `join` | Vào chợ với `session`, tên hiển thị và ngoại hình |
| Client → server | `pos`, `chat` | Vị trí và hướng nhìn (15 lần/giây), câu chat |
| Client → server | `bc_bet`, `bc_undo`, `bc_cheat`, `bc_accuse` | Bầu cua |
| Client → server | `race_bet`, `race_undo`, `race_item` | Trường đua |
| Client → server | `cd_bet`, `cd_undo`, `cd_hit`, `cd_stand`, `cd_swap`, `cd_peek`, `cd_accuse` | Sòng bài, kèm `kind`: `xidach` hoặc `cao` |
| Client → server | `buy`, `sell`, `equip`, `beg` | Shop, Ông Địa, mua chữ (`buy` ở Thầy đồ) |
| Client → server | `dg_bet`, `dg_undo`, `dg_dope`, `dg_accuse` | Đá gà, kèm `side`: 0 Đỏ, 1 Xanh |
| Client → server | `que`, `lixi`, `title`, `feedback` | Xin quẻ, điểm danh, chọn danh hiệu, gửi góp ý `{kind, text}` |
| HTTP GET | `/api/config` | Cấu hình Firebase cho trình duyệt (hoặc `null`) |
| Server → client | `fb_result` | Kết quả gửi góp ý |
| Server → client | `welcome` | Id, tên đăng nhập và vị trí của người chơi |
| Server → client | `auth_fail`, `kicked`, `error` | Phiên sai/hết hạn; tài khoản vừa vào ở máy khác (kèm đóng kết nối mã 4001); lỗi máy chủ |
| Server → client | `state` | 15 lần/giây. Phần `s` chung (người đang online kèm danh hiệu, `top` 10 tài sản, `week` BXH tuần, các bàn, `daga`, `shop` đồ hiếm hôm nay), phần `me` riêng từng người (kèm `prog`: lì xì, nhiệm vụ, quẻ, thành tựu, danh hiệu, lãi tuần) |
| Server → client | `toast` | Thông báo, loại `win`, `lose`, `secret`, `big`, `ach` |

Bài của người khác và lá úp của nhà cái chỉ được gửi đi khi lật bài, và gà nào bị cho uống thuốc không bao giờ được gửi đi, nên mở công cụ lập trình của trình duyệt cũng không soi được.

### Chạy trên Render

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
2. Tạo `games/<khu>.js` xuất `{ open, tick(t, dt), handlers, pending(token), pub(t), me(p) }` theo khuôn `games/daga.js`: các giai đoạn đặt cược / chơi / kết quả, trả tiền xong đặt `paid = true`, gọi `P.round(p, '<khu>', lãi)` để tính nhiệm vụ, thành tựu, BXH tuần. Trò bịp thì dùng `resolveAccuse` / `missAccuse` / `sniff` trong `games/common.js`.
3. Thêm module vào mảng `GAMES` trong `server.js` và thêm phần `pub` vào `broadcast`. Vòng lặp, `openMarket`, `pendingFor` (hoàn cược khi tắt server) và định tuyến message tự chạy theo mảng này.
4. Vẽ khu trên bản đồ trong `game.js`: thêm ô vào lưới, khai báo `SOLID`, vẽ trong `renderMap`, thêm nhãn và nguồn sáng `LIGHTS`.
5. Thêm bảng chơi `sideXxx`, nhãn nút nổi trong `zoneBtnLabel`, `data-act` cho nút bấm, âm thanh trong `stateSounds`.
6. Nếu có nhiệm vụ mới thì thêm vào `S.QUESTS`. Thêm test vào `test.js`, cập nhật tài liệu này, file `DESIGN.md` và Nhật ký.

### Ghi chú khi mở rộng hơn 6 người

Game chưa đặt giới hạn số người, và test H1, H2 đã chạy đúng với 8–12 người. Khi đông hơn nữa, có 4 chỗ cần xem lại:

- **Bàn bài vẽ trên bản đồ:** mỗi ghế cách nhau 10 px, nên trên 6 ghế thì bài sẽ tràn ra ngoài bàn. Cần xếp ghế thành 2 hàng hoặc thêm bàn.
- **Bảng xếp hạng góc phải:** đã rút gọn thành top 10; nên thêm dòng hạng của chính mình khi không nằm trong top.
- **Lượng dữ liệu `state`:** tăng theo số người × 15 lần/giây. Với 20 người vẫn ổn trong mạng LAN, xa hơn nữa thì chỉ gửi phần thay đổi.
- **Cân bằng:** đông người thì tỉ lệ có bịp (75% / 60%) và tiền đền khi bị tố (300) có thể phải chỉnh, để kẻ bịp không bị cả chục người tố một lúc.

Dữ liệu nằm ở MongoDB nên đông người không còn vấn đề ghi file. Server vẫn giữ toàn bộ người chơi trên RAM và chỉ chạy được 1 bản (không tăng số instance trên Render), vì trạng thái các bàn không chia sẻ giữa nhiều server.

## Nhật ký, backlog và phản hồi

Bản mới nhất là v4.0 (19/12/2026): thêm Đá gà, Thầy đồ, Sân khấu giao thừa, lì xì điểm danh, nhiệm vụ ngày, 20 thành tựu và danh hiệu, BXH tuần, đồ hiếm theo đợt, đồ giới hạn Tết, nhạc và hiệu ứng WebAudio, bảng cài đặt, góp ý, cảnh báo Telegram, Firebase Analytics, 91 ca test. Kết nối Atlas thật, Telegram thật và Firebase thật chưa được chạy thử từ môi trường phát triển; chưa có buổi chơi thật nào.

### Nhật ký phiên bản

| Ngày | Bản | Thay đổi |
| --- | --- | --- |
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
| Khu Bốc thăm lì xì: có bao trúng to, có bao toàn tiền âm phủ |  |
| Oẳn tù tì cược tay đôi giữa 2 người đứng gần nhau |  |
| Tương tác giữa người chơi: ném pháo vào người khác, cho vay có lãi, cướp đồ |  |
| Hiện hạng của mình khi không nằm trong top 10 |  |
| Đổi mật khẩu trong game; công cụ admin đặt lại mật khẩu, khoá tài khoản | Hiện quên mật khẩu là mất tài khoản |
| Lịch sử giao dịch (thắng/thua/mua/bán) để tra lại khi có tranh cãi | Đã bàn khi chọn MongoDB, chưa làm |
| Câu chat nhanh bấm một chạm cho điện thoại |  |
| Mở rộng trên 6 người: bàn bài 2 hàng ghế | Xem ghi chú ở mục Kỹ thuật |
| Cân bằng lại số liệu sau buổi chơi đầu, đặc biệt heo đất khi tiền giữ lâu dài | Chờ phản hồi của ae |
| Chống gian lận vị trí: server kiểm tra tốc độ đi và va chạm | Client hiện tự báo vị trí |
| Giới hạn spam chat / cược / mua bán dồn dập |  |
| Ảnh xem trước khi chia sẻ link (Open Graph) và mời bạn có thưởng | Đã đề xuất khi bàn quảng bá v4, chưa chốt |
| Nuôi gà riêng để thách đấu người khác | Phương án lớn hơn của Đá gà, chưa chốt |
| Pet đi theo nhân vật, vệt hiệu ứng khi đi; bàn VIP có phí vào | Chỗ tiêu tiền khác, chưa chốt |

### Phản hồi sau mỗi buổi chơi

Sau mỗi buổi, ghi lại những chỗ ae khoái, những chỗ cụt hứng và các con số cần chỉnh.

| Ngày chơi | Số người | Khoái | Cụt hứng | Cần chỉnh |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |
