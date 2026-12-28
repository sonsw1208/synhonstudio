"use strict";
// Synhon 4 · Chỉ dẫn riêng cho từng ảnh mẫu
const LOOK_TEXT = Object.fromEntries(`001|Chuyển ảnh thành tranh hoạt hình vẽ tay sáng trong, nét mảnh, lá xanh rực, nắng xuyên tán cây. Người vẫn nhận ra được qua kiểu tóc, trang phục và dáng.
001b|Trời xanh trong, mây trắng xốp, cỏ xanh mướt, nắng trưa sáng. Áo trắng sạch, da sáng, tương phản nhẹ.
002|Chân dung mộc: tông nâu ấm, độ no màu thấp, da giữ lỗ chân lông, sáng mềm một bên, nền xám nâu.
003|Nền chìm vào đen, một nguồn sáng cứng bên cạnh tạc khối gương mặt, da ấm, chi tiết tối vẫn sâu.
004|Ngược nắng vàng cam rực phía sau, người thành mảng tối có viền sáng, không khí bụi nắng.
005|Màu cam nổi bật trên nền đen xám, các màu khác giảm no, tương phản cao, đường nét kiến trúc sắc.
006|Đen trắng tương phản rất cao, bóng đổ thành mảng đồ họa, trắng sáng rõ, đen đặc.
007|Vàng thu rực trên nền rừng tối, sương mỏng bắt nắng, bóng phản chiếu trên nước sâu màu.
008|Không khí mộng mơ: mây bông kem hồng, sáng tán mềm, tông vàng kem nhạt, tương phản thấp.
009|Tông xanh xám lạnh, ít no màu, nền nhòe theo gió, da nhạt tự nhiên, cảm giác lặng.
010|Nắng hè lốm đốm bóng lá, trời xanh ngọc, trắng sạch, gỗ ấm, màu trẻ và trong.
011|Màu phim đường phố: xanh ngả lục nhẹ ở vùng tối, vàng mù tạt nổi, trần sáng ấm, tương phản vừa.
012|Đơn sắc xám, sương dày làm mờ hậu cảnh, người là mảng tối nhỏ, chuyển xám êm.
013|Ánh sáng cửa sổ như tranh tĩnh vật cổ: nâu vàng ô liu, vùng tối ấm, bóng mềm.
014|Phim mát: xanh lục đậm ở nền, gỗ nâu ấm, vùng sáng hơi kem, xóa phông mềm.
015|Trời xanh lục lam đậm, cát nâu vàng, tối góc nhẹ, tương phản kiểu phim đường dài.
016|Trắng xanh nhạt, biển mờ, độ no màu thấp, thoáng và tĩnh.
017|Chuyển ảnh thành tranh màu nước trên giấy có vân: mảng loang vàng cam và lam núi, mép giấy chừa trắng. Không thêm chữ hay bảng màu.
018|Xanh lá tươi dịu, trời nhạt, nắng chiều nhẹ, màu phim dã ngoại, da ấm.
019|Đỏ đất và cam nâu đậm, trời xám nhạt, kết cấu bề mặt rõ, tương phản vừa cao.
020|Trời xanh lam đậm có mây, cát vàng, một điểm màu vàng nổi, bố cục thoáng.
021|Hổ phách ban đêm: đèn cam rọi xiên, bóng tối nâu đen, đường phố ướt màu ấm.
022|Đêm mưa xanh lam lạnh, người là bóng đen, hơi nước mờ, ánh đèn trắng xanh.
023|Xanh lá công viên tươi, đường xám trung tính, người rõ nét, sáng đều sau mưa.
024|Phố cảng trưa hè: trời và biển xanh ngọc, đỏ gạch nổi, bóng ngắn, màu trong.
025|Phố cổ đá vàng nâu, nắng xiên lọt khe, vùng tối đậm ấm, chất liệu đá rõ.
026|Đêm sương xanh ngọc, một ngọn đèn vàng nhỏ, mặt nước phản chiếu, tĩnh lặng.
027|Sa mạc: trời xanh lam đậm, đá cam đỏ, cát vàng kem, màu phim du ký.
028|Tường trắng, bóng xanh nhạt, trời lam dịu, tương phản thấp kiểu Địa Trung Hải.
029|Quán nhỏ lúc chiều: nắng vàng cam sau cửa kính, trong phòng nâu tối, người viền sáng.
030|Tuyết xanh phấn, trời lam nhạt, trắng sạch hơi lạnh, độ no màu thấp.
031|Hành lang sương nắng: tia sáng xiên từng lớp, xanh lục xám ở bóng, sáng vàng nhạt.
032|Người nét rõ giữa phố nhòe chuyển động, xanh lục phim ở nền, da và áo trắng ấm.
033|Ảnh cưới tạp chí: phông xám xanh loang nhẹ, váy satin kem rõ nếp, sáng mềm chéo, màu trầm sang. Không thêm khung trắng hay chữ.
034|Ngược nắng trên biển: mặt nước xanh lam lấp lánh điểm sáng, voan trong bắt nắng, da sáng mịn, trắng sạch.
035|Cận cảnh bên biển nắng: nước xanh lam nhòe thành đốm sáng, da trong hồng nhẹ, voan mỏng sáng viền.
036|Cưới ngoài trời kiểu phim cũ: cỏ xanh ô liu, trời kem đục, hạt mịn, vui và tự nhiên, vài cánh hoa bay nhòe.
w002|Studio trắng xám rất nhạt, sáng đều trong trẻo, váy trắng rõ ren, vest đen còn chi tiết, da hồng sáng tự nhiên.
d001|Chuyển ảnh thành tranh minh họa vui nét chì màu, tô màu ấm, má hồng, vài nét vẽ trang trí. Giữ kiểu tóc và trang phục. Không thêm chữ.
d002|Trong nhà tối, sáng cửa sổ lạnh từ một bên, da ấm nhẹ, xanh lá sẫm ngoài cửa, tĩnh.
d003|Hoàng hôn vàng cam đậm sau lưng, viền nắng trên tóc và voan, mặt vẫn rõ, biển nâu vàng.
d004|Chiều hồng phấn: trời hồng tím nhạt, biển xám hồng, da mềm ấm, trắng ngả hồng rất nhẹ.
d005|Giờ xanh: trời và biển xanh lục lam trầm, trang phục trắng mát, da vẫn ấm tự nhiên.
d006|Nắng vàng mật nhạt phủ đều, trời kem vàng, bóng mềm, da ấm khỏe.
d007|Thay bằng váy bồng công chúa cúp ngực satin trơn, thân ôm có đường ghép dọc, tùng rất rộng xếp ly sâu, gấu chạm sàn.
d008|Bình minh vàng cam trên rừng, sương nằm ngang từng lớp, vùng tối xanh nâu, chiều sâu rõ.
d009|Thời trang ngoài trời: tường be, nắng gắt vừa, bóng cây rõ, tông nâu kem sang.
d010|Phố từ trên cao: vàng và đỏ nổi, bóng tối đậm, nắng xiên, tương phản cao.
d011|Flash trực diện trên nền đen, da sáng rõ kết cấu, màu lam băng của trang phục nổi, bóng gọn.
d012|Bến nước xanh lục trầm, nhà màu phấn, phản chiếu mềm, màu phim dịu.
d013|Phố đêm sang: nâu gỗ ấm, đen sâu, đèn vàng nhỏ, người rõ khỏi nền.
d014|Đêm xanh rêu, dải đèn trắng lạnh, bóng người nhỏ, kiểu cảnh phim lặng.
d015|Chiều hè vàng xanh ô liu, tường kem, bóng cây dài, màu phim nhạt.
d016|Đơn sắc đen trắng đường phố, tương phản rõ, chi tiết gỗ và kính sắc, trắng không cháy.
d017|Chạng vạng: chân trời cam trên nền trời lam đậm, người thành bóng đen, một điểm màu nổi.
d018|Chuyển ảnh thành tranh in hai ba màu trên nền đỏ phẳng, nét mực đen, da kem. Giữ đúng nét nhận dạng, không thêm chữ.
d019|Hè rực rỡ kiểu cũ: xanh ngọc và đỏ cam nổi, trắng sáng, nắng gắt, màu sạch.
d020|Nâu vàng đơn sắc lúc sớm mai, hơi sương, bóng dài, cảm giác hoài niệm.
d021|Biển xanh ngọc tới lam đậm, trời trong có mây, màu tươi sạch, chân trời thẳng.
d022|Chợ đêm: đèn cam đỏ, nền nhòe chuyển động, nhân vật chính nét rõ, không khí ấm.
d023|Nắng cuối ngày trên phố: viền nắng vàng, da ấm, denim xanh dịu, nền nhòe mềm.
e001|Thêm gió và cánh hoa trắng bay nhiều cỡ, vài cánh gần ống kính bị nhòe, vải và voan bay cùng một hướng, cỏ trầm xanh.
e002|Thêm lớp hoa và nến mờ ở tiền cảnh làm khung, nền tối ấm, người sáng ở giữa, xa gần rõ.
e003|Vải và voan lan mềm như mây quanh người, nhòe nhẹ ở mép, màu tươi, mặt vẫn nét.
e004|Thêm tuyết rơi nhiều lớp xa gần, bông gần nhòe, đất phủ tuyết mỏng, trời xám lam. Không che mặt.
e005|Làm nền và mặt nước trầm lại, mờ dần quanh chủ thể, nhân vật giữ màu nổi và nét.
e006|Lia máy: nền thành vệt đèn ngang cam trắng, chủ thể nét rõ, cảm giác tốc độ.
e007|Tăng chiều sâu chân dung: mặt và trang phục sắc nét, nền phố tối nhòe mềm, đốm đèn ấm.
e008|Chân dung dịu: sáng mềm lên mặt, nền phố tối nhòe, chuyển sáng êm, da tự nhiên.
h01|Tóc nâu ấm tết lệch lỏng qua một vai, tóc mai mềm quanh mặt, cài hoa nhỏ dọc bím.
h02|Tóc búi cao phồng nhẹ có lọn xoăn, tóc mai mảnh hai bên.
h03|Tóc dài nâu ấm sóng lớn, mái bay rẽ, phồng chân tóc, xõa một bên vai.
h04|Tóc tết lỏng dài qua vai, mái thưa, tóc mai xoăn nhẹ, đính bướm và hoa trắng nhỏ.
h05|Tóc dài xõa nâu tự nhiên, sóng rất nhẹ, rẽ ngôi giữa, bóng mượt.
h06|Tóc búi gọn thấp sau đầu, đuôi tóc xòe sắc, mái lệch dài mảnh.
h07|Tóc búi thấp cô dâu xoắn lỏng, phồng đỉnh, tóc mai mềm, voan gắn dưới búi.
h08|Tóc búi thấp gọn, mái thưa rẽ ngôi, đội vương miện mảnh đính đá, voan mềm phía sau.
h09|Tóc búi cao cá tính, vài lọn đuôi chĩa tự do, tóc mai thẳng mảnh.
h10|Tóc đen dài thẳng mượt, rẽ ngôi giữa, vắt một bên vai, bóng khỏe.
h11|Tóc đen rẽ ngôi lệch chải sát, búi thấp, mái cong mềm, cài một bông hoa trắng lớn sau tai.
pv001|Váy cúp ngực trái tim, thân trên cài nơ hoặc nhấn eo, tùng chữ A mở tà phủ, đuôi dài vừa viền ren trải quanh.
pv002|Váy cúp ngực trái tim thân đính ren, tùng công chúa satin xòe rộng nhiều nếp, đuôi ngắn viền ren.
pv003|Váy trễ vai tay ngắn, thân ren ôm, tùng xòe rủ mềm từ eo, đuôi dài viền ren.
pv004|Váy cúp ngực đuôi cá: ôm sát tới gối rồi xòe, satin trơn, đuôi ngắn viền ren.
vl001|Voan dài chấm đất một lớp, viền ren hoa dày ở gấu, gắn giữa đỉnh đầu, trải tròn trên sàn.
vl002|Voan ngắn nhiều lớp tới khuỷu tay, viền ruy băng satin mảnh, phồng nhẹ hai bên.
vl003|Voan lửng tới hông, hai lớp trơn trong, viền mảnh, rủ mềm quanh vai.
vl004|Voan dài trơn bay cong theo gió về một phía, rất trong, nếp mảnh liên tục.
vl005|Voan dài đính hoa vải nhỏ thưa ở thân, dày dần về gấu, trải tròn trên sàn.
vl006|Voan dài phủ vai đính hoa nổi lớn dày hai bên và gấu, có vòng hoa trên đầu.
vl007|Voan dài một lớp trơn rủ thẳng theo lưng, không họa tiết, gấu trải nhẹ.`.split("\n").map((l) => { const i = l.indexOf("|"); return [l.slice(0, i), l.slice(i + 1)]; }));
const DRAWN = new Set(["001", "017", "d001", "d018"]);
