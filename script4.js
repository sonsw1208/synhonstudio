"use strict";
// Synhon 4 · Kịch bản: mỗi nút là một chỉ dẫn đầy đủ gửi cho AI
const SCN = {
  "Thể loại": ["Cưới=Đây là ảnh cưới, ưu tiên vẻ trang trọng của cô dâu và chú rể|Gia đình=Đây là ảnh gia đình, trẻ em giữ nguyên dáng và tỉ lệ thật|Thời trang=Đây là ảnh thời trang, cho phép thần thái tự tin|Phóng sự=Đây là ảnh phóng sự, giữ thật khoảnh khắc, không chỉnh dáng và cơ thể|Phóng sự nghệ thuật=Ảnh phóng sự nghệ thuật, giữ khoảnh khắc thật, được nhấn ánh sáng|Chân dung=Đây là ảnh chân dung, tập trung vào gương mặt"],
  "Nâng cấp": ["Nhẹ=Giảm nhiễu nhẹ, tăng độ trong vừa phải|Vừa=Giảm nhiễu, tăng độ trong và chi tiết tự nhiên|Toàn diện=Hoàn thiện toàn ảnh: ánh sáng, độ trong, chi tiết da, vải và nền"],
  "Cân bằng trắng": ["Giữ màu gốc=Không đổi cân bằng trắng|Trung tính=Đưa trắng và xám về trung tính, khử ám màu|Ấm nhẹ=Ngả ấm nhẹ, trắng vẫn sạch|Mát nhẹ=Ngả mát nhẹ, da không bị tái"],
  "Phong cách": ["Hàn Quốc=Tông sáng, trong, mềm, tương phản thấp, da trong trẻo|Trung Hoa cao cấp=Sang trọng, màu sâu, vải và trang sức sắc nét|Fine-art Âu Mỹ=Ánh sáng tự nhiên như tranh, màu trầm dịu|Điện ảnh=Ánh sáng có hướng, bóng sâu, màu tách lớp như phim|Film cổ điển=Màu film, hoài cổ, chuyển sáng êm|Tối giản hiện đại=Gọn, sạch, tông trung tính|Lãng mạn tối=Tông tối ấm và sâu, gương mặt vẫn rõ|Studio Hàn–Trung=Studio sáng đều, da mịn sáng, nền sạch|Màu tự nhiên=Màu trung thực như mắt nhìn, không ngả tông|Film tự nhiên=Màu film nhẹ, xanh lá dịu, da ấm"],
  "Hiệu ứng Film": ["Hạt mịn=Thêm hạt phim rất mịn cỡ ISO 200|Hạt rõ=Thêm hạt phim thấy rõ cỡ ISO 800|Tán sáng=Vùng sáng tán nhẹ như dùng kính mềm|Quầng sáng ấm=Quầng ấm mỏng quanh điểm sáng mạnh|Tối góc=Tối góc quang học nhẹ|Lọt sáng nhẹ=Một vệt lọt sáng hổ phách mờ sát mép ảnh, không chạm mặt người"],
  "Ánh sáng": ["Giữ sáng gốc=Giữ nguyên hướng và cường độ ánh sáng|Butterfly=Đèn chính chính diện từ trên xuống, sáng đều và sang|Loop=Đèn chéo nhẹ, mặt có khối tự nhiên|Rembrandt=Đèn chéo cao, khối mạnh, có tam giác sáng trên má|Cửa sổ mềm=Ánh sáng mềm một bên như cửa sổ lớn|Trái chính=Đèn chính mềm bên trái khung hình, nghiêng 45 độ, bên phải dịu hơn khoảng một khẩu|Phải chính=Đèn chính mềm bên phải khung hình, nghiêng 45 độ, bên trái dịu hơn khoảng một khẩu|Mềm đều=Ánh sáng khuếch tán đều, gần như không bóng gắt|Trước chính mềm=Đèn mềm chính diện kèm hắt sáng dưới, mặt sáng đều|Nâng sáng gốc=Giữ kiểu sáng của ảnh gốc, chỉ nâng sáng gương mặt|Ngược sáng viền=Đèn sau tạo viền sáng trên tóc và vai, mặt vẫn rõ|Tươi sáng=Nâng sáng tổng thể, bóng nhẹ|Nhấn và dìm=Làm sáng chủ thể, dìm nhẹ vùng phụ|Flash CCD=Đèn flash trực diện kiểu máy ảnh CCD, bóng gọn sau lưng|Nắng chiều vàng=Nắng ấm xiên thấp, viền vàng trên tóc"],
  "Phông nền": ["Giữ phông gốc=Không đổi phông|Phông trơn=Phông trơn sạch, chuyển sáng êm|Phông vô cực=Phông liền sàn, không thấy đường nối|Phông liền sạch=Phông liền một màu, bỏ nếp nhăn và vết bẩn|Phông liền có đèn phông=Phông liền với vầng sáng mềm sau lưng, tối dần ra mép|Đèn hắt thấp trái=Vệt sáng hắt thấp lên phông từ bên trái|Đèn hắt thấp phải=Vệt sáng hắt thấp lên phông từ bên phải|Vườn hoa=Bối cảnh vườn hoa tự nhiên|Bãi biển=Bối cảnh bãi biển trong xanh|Đường phố=Bối cảnh đường phố xóa phông"],
  "Màu phông": ["Giữ màu=Giữ màu phông|Trắng=Phông trắng|Xám nhạt=Phông xám nhạt|Xám vừa=Phông xám vừa|Kem=Phông kem|Xanh pastel=Phông xanh pastel|Tối=Phông tối"],
  "Dọn cảnh": ["Nhẹ=Bỏ rác, dây, vết bẩn và vết xước|Vừa=Bỏ rác, dây và đồ thừa gây rối mắt|Mạnh=Bỏ đồ thừa và xếp lại decor gọn đẹp|Rác phóng sự=Chỉ bỏ rác nhỏ, giữ người và khung cảnh thật"],
  "Cứu sáng": ["Cứu vùng tối=Kéo lại chi tiết vùng tối, không bệt màu|Cứu vùng sáng=Kéo lại chi tiết váy trắng và vùng cháy sáng|Cả hai=Cân lại vùng cháy và vùng tối, giữ độ sâu"],
  "Sửa cảnh": ["Nhẹ=Sửa đường chân trời nghiêng và rèm nhăn|Kỹ=Sửa đường thẳng bị nghiêng, rèm nhăn, hoa héo, đồ đạc hỏng hoặc lệch"],
  Da: ["Làm mịn tự nhiên=Da mịn đều, vẫn thấy lỗ chân lông|Đều màu da=Đều màu mặt, cổ, vai và tay|Xóa mụn và vết=Bỏ mụn và vết tạm thời, giữ nốt ruồi"],
  Tóc: ["Gọn tóc con=Gọn tóc con quanh trán và gáy|Bồng nhẹ=Tăng độ phồng nhẹ|Sóng nhẹ=Sóng mềm tự nhiên|Tóc búi thấp=Búi thấp gọn|Tóc thẳng=Thẳng mượt"],
  "Skin tone": ["Giữ tông gốc=Giữ tông da gốc|Trắng sứ=Da sáng trắng sứ, vẫn có sắc hồng|Trắng giữ mặt=Da sáng hơn nhưng giữ tuyệt đối dáng mặt, răng, nốt ruồi|Sáng hồng=Sáng hơn một chút, bỏ ám vàng xám, hồng hào nhẹ|Hồng hào ấm=Hồng ấm khỏe mạnh|Be đào=Be đào ấm trung tính, má hồng rất nhẹ|Nâu khoẻ=Nâu khỏe, bóng nhẹ"],
  "Retouch mặt": ["Tự nhiên=Làm sạch nhẹ, giữ mọi đặc điểm thật|Vừa=Giảm quầng thâm, nếp nhăn nhẹ, sáng mắt|Kỹ=Retouch tạp chí, vẫn giữ kết cấu da"],
  "Bóp mặt": ["Tôn nhẹ=Tôn khối bằng ánh sáng, không đổi xương mặt|Nhẹ=Thon hàm rất nhẹ, vẫn nhận ra đúng người"],
  "Trang điểm": ["Tự nhiên=Trang điểm nhẹ, môi hồng tự nhiên|Hàn–Trung=Má hồng rõ, môi đào, mi cong|Nude lì=Nền lì, môi nude, mắt nâu nhạt|Cam đào=Má và môi cam đào|Đỏ trầm=Môi đỏ trầm, mắt sắc|Makeup theo mẫu=Theo kiểu trang điểm trong ảnh tham chiếu"],
  "Body đẹp": ["Nhẹ=Chỉnh dáng người rất nhẹ, đúng tỉ lệ|Chuẩn=Gọn eo và bắp tay vừa phải, không méo nền"],
  "Kéo chân": ["Nhẹ=Kéo dài chân nhẹ, giữ tỉ lệ đầu và thân|Vừa=Kéo dài chân vừa phải, không méo sàn"],
  "Trang phục": ["Giữ nguyên=Giữ nguyên trang phục|Phẳng phiu=Là phẳng nếp nhăn xấu trên váy và vest|Chỉn chu=Mọi trang phục phẳng, gọn, cài đúng như vừa được stylist sửa"],
  "Phom váy": ["Theo kiểu váy=Làm rõ phom sẵn có|Chuông rộng=Tùng xòe chuông rộng|Chuông=Tùng xòe chuông|Công chúa=Tùng phồng kiểu công chúa|Chữ A=Dáng chữ A|Đuôi cá=Dáng đuôi cá|Suông=Dáng suông rủ|Hai lớp=Thêm tà ngoài phủ trên váy trong"],
  "Đuôi váy": ["Xoè quạt=Đuôi váy xòe hình quạt trên sàn|Vắt một bên=Đuôi váy vắt sang một bên|Gọn quanh chân=Đuôi váy gọn quanh chân|Dài mềm=Đuôi váy dài mềm"],
  Voan: ["Mềm=Voan mềm rủ tự nhiên|Bồng bay=Voan bay nhẹ trong gió|Dài trải=Voan dài trải trên sàn|Ngắn=Voan ngắn gọn"],
  "Chỉnh dáng": ["Đứng thẳng=Lưng thẳng, vai cân|Dáng ngồi=Dáng ngồi thanh lịch|Nắm tay=Hai người nắm tay tự nhiên|Tựa đầu=Tựa đầu nhẹ vào nhau|Theo ảnh mẫu=Theo dáng trong ảnh tham chiếu"],
  "Cỡ người": ["Như gốc=Giữ cỡ người|Toàn thân=Khung toàn thân|Bán thân=Khung bán thân|Cận cảnh=Khung cận mặt"],
};
const RULES = Object.fromEntries(Object.entries(SCN).map(([k, [s]]) => [k, s.split("|").map((x) => { const i = x.indexOf("="); return [x.slice(0, i), x.slice(i + 1)]; })]));
const POSE_GROUPS = ["Body đẹp", "Kéo chân", "Chỉnh dáng", "Bóp mặt"];
const READY = {
  "Cưới Hàn trong trẻo": { "Thể loại": "Cưới", "Phong cách": "Hàn Quốc", "Ánh sáng": "Cửa sổ mềm", Da: "Đều màu da", "Skin tone": "Sáng hồng", "Trang phục": "Phẳng phiu" },
  "Studio phông xám sang": { "Thể loại": "Cưới", "Phong cách": "Tối giản hiện đại", "Phông nền": "Phông liền có đèn phông", "Màu phông": "Xám vừa", "Ánh sáng": "Loop", "Trang phục": "Chỉn chu" },
  "Phông trơn sáng": { "Thể loại": "Cưới", "Phong cách": "Studio Hàn–Trung", "Phông nền": "Phông liền sạch", "Màu phông": "Kem", "Ánh sáng": "Trước chính mềm", "Trang phục": "Phẳng phiu" },
  "Biển trong xanh": { "Thể loại": "Cưới", "Phong cách": "Màu tự nhiên", "Cân bằng trắng": "Mát nhẹ", "Cứu sáng": "Cả hai", "Dọn cảnh": "Vừa" },
  "Phóng sự cưới": { "Thể loại": "Phóng sự", "Cân bằng trắng": "Trung tính", "Dọn cảnh": "Rác phóng sự", "Cứu sáng": "Cả hai" },
};
const picked = () => Object.entries(choices).filter(([k, v]) => v && RULES[k]?.some(([n]) => n === v) && !(/^Phóng sự/.test(choices["Thể loại"] || "") && POSE_GROUPS.includes(k)));
window.scenarioText = () => picked().map(([k, v]) => k + ": " + v).join(", ") || "Chưa chọn";
const scenarioRules = () => picked().map(([k, v]) => "- " + k + ": " + RULES[k].find(([n]) => n === v)[1] + ".").join("\n");
let openGroup = "Thể loại";
window.scriptsBox = function () {
  popup("Kịch bản chỉnh ảnh", '<h3>Thiết lập sẵn</h3><div id="readyRow" class="chips"></div><h3>Thiết lập của tôi</h3><div id="mineRow" class="chips"></div><div id="scnList"></div><div class="row"><button id="scnReset">Đặt lại</button><button id="scnSave">Lưu thành thiết lập</button><button class="gold" id="scnUse">Dùng kịch bản</button></div>');
  const saved = JSON.parse(localStorage.lumiStyles || "{}"), same = (v) => JSON.stringify(Object.entries(v).sort()) === JSON.stringify(picked().sort());
  for (const [n, v] of Object.entries(READY)) $("readyRow").append(btn(n, () => { choices = { ...v }; scriptsBox(); }, same(v)));
  if (!Object.keys(saved).length) $("mineRow").textContent = "Chưa có. Chọn các nút bên dưới rồi bấm Lưu thành thiết lập.";
  for (const [n, v] of Object.entries(saved)) {
    $("mineRow").append(btn(n, () => { choices = { ...v }; scriptsBox(); }, same(v)));
    const x = btn("×", () => { if (confirm("Xóa thiết lập " + n + "?")) { delete saved[n]; localStorage.lumiStyles = JSON.stringify(saved); saveSettings(); scriptsBox(); } });
    x.title = "Xóa " + n; $("mineRow").append(x);
  }
  for (const [k, list] of Object.entries(RULES)) {
    const d = document.createElement("details"), s = document.createElement("summary"), c = document.createElement("div");
    s.textContent = k + " · " + (choices[k] || "mặc định"); d.name = "scn"; d.open = k === openGroup; c.className = "chips";
    d.ontoggle = () => { if (d.open) openGroup = k; };
    for (const [n, t] of list) { const b = btn(n, () => { choices[k] = choices[k] === n ? "" : n; s.textContent = k + " · " + (choices[k] || "mặc định"); for (const x of c.children) x.classList.toggle("active", x.textContent === choices[k]); }, choices[k] === n); b.title = t; c.append(b); }
    d.append(s, c); $("scnList").append(d);
  }
  $("scnReset").onclick = () => { choices = {}; scriptsBox(); };
  $("scnUse").onclick = () => modal.close();
  $("scnSave").onclick = () => { const n = prompt("Tên thiết lập"); if (n) { saved[n] = Object.fromEntries(picked()); localStorage.lumiStyles = JSON.stringify(saved); saveSettings(); scriptsBox(); } };
  modal.onclose = () => { if ($("scenario")) $("scenario").textContent = "Kịch bản · " + scenarioText(); modal.onclose = null; };
};
