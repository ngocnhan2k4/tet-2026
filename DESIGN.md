# Chợ Tết Bịp Bợm — Game Bible

Cập nhật: 18/12/2026 (v3.2) · Bản online: https://claude.ai/artifact/7sFAidZjCFcNacoDkQmyPL

> File này và doc online có cùng nội dung. Mỗi lần thêm tính năng: chạy `node test.js`, rồi cập nhật cả hai.

## Hướng đi

Chợ Tết Bịp Bợm là party game Tết nhiều người, mở bằng trình duyệt trên laptop hoặc điện thoại cầm ngang: chạy LAN ở cổng 3979 hoặc trên Render. Chợ mở liên tục: không có host, không có đồng hồ ván, không có vòng quay phạt. Mỗi người có tài khoản riêng (tên đăng nhập + mật khẩu); tiền tính bằng đồng Việt Nam và được lưu ở MongoDB ngay mỗi lần thay đổi, nên đổi máy hay server khởi động lại vẫn còn. Game không giới hạn cứng số người; đã thử với 1–12 người.

Vòng chơi chính: đăng ký tài khoản, nhận 1.000.000đ → dạo chợ và cược ở các khu → sắm đồ để khoe và nhận tác dụng → cháy túi thì xin Ông Địa → leo BXH tài sản, hôm sau đăng nhập (máy nào cũng được) chơi tiếp với số tiền đang có.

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

### Shop Đồ Tết

- Mua xong mặc luôn. Mỗi người có 3 ô đồ: mũ, áo, phụ kiện.
- Tác dụng chỉ có khi đang mặc món đó.
- Bán lại được nửa giá. Tài sản = tiền mặt + nửa giá các món đồ đang có.

### Ông Địa

Ông Địa chỉ phát lì xì cho ai còn dưới 200k: mỗi lần 150k, gấp đôi nếu đang mặc Áo dài đỏ. Mỗi người được xin 1 lần mỗi phút.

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
- Nút 💬 mở ô gõ chat. Nút BXH ở góc phải trên cùng bật/tắt bảng xếp hạng.
- Trên Android, bấm “Vào chợ” sẽ vào toàn màn hình và khoá màn ngang. iPhone không hỗ trợ nên ae tự xoay máy.

## Bảng số liệu kinh tế

Tiền tính bằng đồng Việt Nam: khởi đầu 1.000.000đ, chip 10k / 50k / 100k / 500k. Chỗ chật ghi gọn kiểu 500k hoặc 1,25tr; tiền của bạn, BXH và thông báo ghi đủ kiểu 1.250.000đ. Phần lớn số liệu nằm trong `public/shared.js`; thời gian các giai đoạn và tỉ lệ nằm ở đầu từng khu trong `server.js`. Khi đổi một con số, ghi lý do vào cột Ghi chú và thêm một dòng vào Nhật ký.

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

Tài khoản: tên đăng nhập 3–20 ký tự, mật khẩu tối thiểu 6 ký tự, phiên đăng nhập 30 ngày, tối đa 10 lần thử đăng nhập/đăng ký mỗi phút mỗi IP (`USERNAME_RE`, `SESSION_DAYS`, `AUTH_LIMIT` trong `server.js`).

### Thời gian mỗi giai đoạn (giây)

| Khu | Đặt cược | Chơi | Kết quả |
| --- | --- | --- | --- |
| Bầu Cua | 15 | 2,5 (lắc) | 8 |
| Đua Con Giáp | 15 | tối đa 45 | 7 |
| Xì Dách | 12 | 16 | 9 |
| Cào 3 Lá | 12 | 9 (nặn bài) | 9 |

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

Heo đất hoà vốn sau khoảng 8 phút 20 giây online (400k ÷ 8k × 10 giây). Vì chợ giờ mở liên tục và tiền được giữ qua nhiều buổi, heo đất có lợi hơn trước; nếu người có heo bỏ xa BXH quá nhanh thì cân nhắc giảm `PIG_INCOME`. Kính râm có lợi nhất khi bàn đông người.

## Checklist logic

Bản v3.2 đạt cả 68/68 ca kiểm tra (chạy 25 lần liền, kết quả ổn định). Test dùng kho giả trong bộ nhớ thay MongoDB nên chạy không cần .env. Trên Windows bấm đúp chay-test.bat. Mở cửa sổ lệnh trong thư mục game rồi chạy `node test.js` (hoặc `npm test`). Ca nào sai sẽ hiện màu đỏ kèm số mong đợi và số thực tế. Mỗi ca có mã (A1, E4…) giống hệt mã in ra khi chạy test.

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
|  | H2 | 8 người chơi loạn 300 ván ngẫu nhiên mà tiền không bao giờ âm hoặc bị lỗi số |
| I. Tài khoản | I1–I2 | Đăng ký: tên sai quy tắc, mật khẩu ngắn, tên trùng (kể cả khác hoa thường) bị từ chối; viết hoa tự chuyển chữ thường |
|  | I3 | Đăng nhập đúng thì có phiên; sai mật khẩu và tên không tồn tại báo cùng một câu |
|  | I4 | Mật khẩu không lưu dạng thô (scrypt có salt), cùng mật khẩu ra mã băm khác nhau |
|  | I5 | Phiên rác, đã đăng xuất, hết hạn đều bị từ chối; DB chỉ lưu mã băm của phiên |
|  | I6 | Quá 10 lần thử mỗi phút từ cùng IP thì bị chặn, IP khác vẫn vào được |
|  | I7 | Qua WebSocket thật: phiên đúng thì vào chợ, máy mới đá máy cũ (mã đóng 4001), phiên sai bị từ chối |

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

## Kỹ thuật

Game gồm một server Node.js (`server.js`, cần Node 20.19 trở lên) và một client chạy trên trình duyệt (`public/`), nói chuyện qua WebSocket; đăng ký/đăng nhập đi qua HTTP. Dữ liệu nằm ở MongoDB (Atlas), cấu hình bằng `.env` (`MONGODB_URI`, `MONGODB_DB`). Hai thư viện ngoài là `ws` và `mongodb`, khoá phiên bản bằng `package-lock.json`, cài bằng `npm ci`.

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
                                       server.js ──▶ MongoDB Atlas (players, sessions; ghi ngay mỗi lần đổi)
```

Muốn biết tiền ai tăng hay giảm, chỉ cần đọc `server.js`. Client không tự tính tiền. Ngoài sơ đồ trên, server còn nối tới MongoDB qua `lib/store.js`: lúc khởi động nạp toàn bộ người chơi lên RAM, sau đó mỗi thay đổi được ghi ngay theo hàng đợi riêng từng người (`syncDirty` chạy sau mỗi message và mỗi nhịp 50 ms, chỉ ghi người có dữ liệu khác bản đã ghi).

### Các file

| File | Vai trò |
| --- | --- |
| `server.js` | HTTP + WebSocket, API đăng ký/đăng nhập, logic 4 khu chơi, shop, Ông Địa, ghi MongoDB. Chỉ kết nối DB và mở cổng khi chạy trực tiếp; khi `test.js` gọi tới thì chỉ xuất hàm ra |
| `lib/store.js` | Lớp lưu trữ: `MongoStore` (collection `players`, `sessions`) và `MemoryStore` (kho giả cho test), cùng giao diện |
| `.env.example` | Mẫu cấu hình. Copy thành `.env` rồi điền `MONGODB_URI`; `.env` nằm trong `.gitignore` |
| `public/shared.js` | Hằng số dùng chung: bản đồ, vùng các khu, mặt bầu cua, con giáp, đồ, giá (đồng), màu nhân vật, hàm ghi tiền `S.fmt` / `S.short` |
| `public/game.js` | Màn đăng nhập/đăng ký, vẽ pixel art bằng canvas, di chuyển (WASD hoặc joystick), nút nổi, HUD, các bảng chơi, ngày đêm (`drawSky`), pháo hoa giao thừa (`drawCelebration`) |
| `public/index.html`, `style.css` | Khung trang và giao diện. Phần cho điện thoại nằm dưới các quy tắc `body.mobile` |
| `test.js` | 68 ca kiểm tra, xem mục Checklist logic |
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
| Client → server | `buy`, `sell`, `equip`, `beg` | Shop và Ông Địa |
| Server → client | `welcome` | Id, tên đăng nhập và vị trí của người chơi |
| Server → client | `auth_fail`, `kicked`, `error` | Phiên sai/hết hạn; tài khoản vừa vào ở máy khác (kèm đóng kết nối mã 4001); lỗi máy chủ |
| Server → client | `state` | 15 lần/giây. Phần `s` chung cho cả chợ (người đang online, `top` 10 BXH mọi lúc, các bàn), phần `me` riêng từng người |
| Server → client | `toast` | Thông báo, loại `win`, `lose`, `secret`, `big` |

Bài của người khác và lá úp của nhà cái chỉ được gửi đi khi lật bài, nên mở công cụ lập trình của trình duyệt cũng không soi được.

### Chạy trên Render

Repo có sẵn `render.yaml` (Blueprint): web service Node, gói Free, region Singapore, build `npm ci --omit=dev`, chạy `node server.js`, health check `/healthz`, tự deploy mỗi lần push lên `main`. Cách tạo: Render Dashboard → New → Blueprint → chọn repo → Apply.

- Server tự đọc cổng từ biến `PORT` mà Render cấp, client tự dùng `wss://` khi trang chạy HTTPS.
- `MONGODB_URI` khai báo trong `render.yaml` với `sync: false`: giá trị điền trên dashboard (dịch vụ → Environment), không nằm trong repo. `MONGODB_DB` = `chotet`.
- Atlas cần cho phép IP `0.0.0.0/0` vì Render gói Free không có IP cố định.
- Thiếu `MONGODB_URI` hoặc không kết nối được thì server báo lỗi và dừng, Render sẽ hiện deploy thất bại kèm log.
- Khi Render tắt hoặc deploy lại, server nhận `SIGTERM`, ghi nốt hàng đợi vào MongoDB (tối đa 5 giây) rồi thoát.
- Gói Free vẫn ngủ sau 15 phút không ai vào (lần vào đầu chờ khoảng 1 phút), nhưng **tiền không còn mất** vì đã lưu ở MongoDB.

### Thêm một khu chơi mới

1. Khai báo vùng của khu trong `S.ZONES` (`shared.js`), cộng các hằng số giá và tỉ lệ (tính bằng đồng).
2. Vẽ khu trên bản đồ trong `game.js`: thêm ô vào lưới, khai báo ô nào không đi xuyên qua được (`SOLID`), vẽ trong `renderMap`, thêm nhãn tên khu và nguồn sáng ban đêm vào `LIGHTS`.
3. Viết logic trong `server.js` theo khuôn có sẵn: `xxxNew` → `xxxTick(t)` với các giai đoạn đặt cược / chơi / kết quả, trả tiền xong thì đặt `paid = true`.
4. Gắn khu mới vào vòng lặp 50 ms, vào `openMarket`, vào `pendingFor` (để hoàn cược khi tắt server) và vào message `state`.
5. Thêm bảng chơi `sideXxx`, nhãn nút nổi trong `zoneBtnLabel` và các `data-act` cho nút bấm trong `game.js`.
6. Thêm test vào `test.js`, cập nhật tài liệu này, file `DESIGN.md` và Nhật ký.

### Ghi chú khi mở rộng hơn 6 người

Game chưa đặt giới hạn số người, và test H1, H2 đã chạy đúng với 8–12 người. Khi đông hơn nữa, có 4 chỗ cần xem lại:

- **Bàn bài vẽ trên bản đồ:** mỗi ghế cách nhau 10 px, nên trên 6 ghế thì bài sẽ tràn ra ngoài bàn. Cần xếp ghế thành 2 hàng hoặc thêm bàn.
- **Bảng xếp hạng góc phải:** đã rút gọn thành top 10; nên thêm dòng hạng của chính mình khi không nằm trong top.
- **Lượng dữ liệu `state`:** tăng theo số người × 15 lần/giây. Với 20 người vẫn ổn trong mạng LAN, xa hơn nữa thì chỉ gửi phần thay đổi.
- **Cân bằng:** đông người thì tỉ lệ có bịp (75% / 60%) và tiền đền khi bị tố (300) có thể phải chỉnh, để kẻ bịp không bị cả chục người tố một lúc.

Dữ liệu nằm ở MongoDB nên đông người không còn vấn đề ghi file. Server vẫn giữ toàn bộ người chơi trên RAM và chỉ chạy được 1 bản (không tăng số instance trên Render), vì trạng thái các bàn không chia sẻ giữa nhiều server.

## Nhật ký, backlog và phản hồi

Bản đang chạy là v3.2 (18/12/2026): có tài khoản đăng ký/đăng nhập, tiền lưu ở MongoDB Atlas ngay mỗi lần đổi, deploy trên Render gói Free, chợ mở liên tục, ngày đêm theo giờ thật, chơi được trên laptop và điện thoại màn ngang, 68 ca test. Phần kết nối Atlas thật chưa được chạy thử (môi trường phát triển không tải được MongoDB), chưa có buổi chơi thật nào.

### Nhật ký phiên bản

| Ngày | Bản | Thay đổi |
| --- | --- | --- |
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
| Âm thanh: nhạc Tết nền, tiếng pháo, tiếng lắc bầu cua, nút tắt tiếng |  |
| Khu Bốc thăm lì xì: có bao trúng to, có bao toàn tiền âm phủ |  |
| Oẳn tù tì cược tay đôi giữa 2 người đứng gần nhau |  |
| Tương tác giữa người chơi: ném pháo vào người khác, cho vay có lãi, cướp đồ |  |
| Danh hiệu theo BXH (Đại gia chợ Tết, Con nợ Ông Địa…) |  |
| Hiện hạng của mình khi không nằm trong top 10 |  |
| Đổi mật khẩu trong game; công cụ admin đặt lại mật khẩu, khoá tài khoản | Hiện quên mật khẩu là mất tài khoản |
| Lịch sử giao dịch (thắng/thua/mua/bán) để tra lại khi có tranh cãi | Đã bàn khi chọn MongoDB, chưa làm |
| Câu chat nhanh bấm một chạm cho điện thoại |  |
| Mở rộng trên 6 người: bàn bài 2 hàng ghế | Xem ghi chú ở mục Kỹ thuật |
| Cân bằng lại số liệu sau buổi chơi đầu, đặc biệt heo đất khi tiền giữ lâu dài | Chờ phản hồi của ae |

### Phản hồi sau mỗi buổi chơi

Sau mỗi buổi, ghi lại những chỗ ae khoái, những chỗ cụt hứng và các con số cần chỉnh.

| Ngày chơi | Số người | Khoái | Cụt hứng | Cần chỉnh |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |
