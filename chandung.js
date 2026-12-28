"use strict";
// Synhon · Ảnh mẫu Chân dung studio: 10 bộ chụp, thẻ minh họa vẽ sẵn, gửi AI bằng mô tả hoặc kèm ảnh thật của tiệm
const CDS = "Chân dung studio", ADS = "Áo dài", SETCATS = [CDS, ADS];
// id, tên, bối cảnh và ánh sáng gửi AI, trang phục (chỉ gửi khi bật đổi trang phục), gợi ý chụp, cách vẽ thẻ
const SETS10 = [
  ["cd11", "Nền xanh than thanh lịch", "Chân dung nữ thanh lịch trong studio. Phông vải vẽ tay màu xanh than, loang mây rất nhẹ, sáng hơn một chút quanh vai và tối dần ra bốn góc. Đèn chính là hộp sáng lớn, mềm, đặt chếch trước mặt và hơi cao, bóng dưới cằm nhẹ, sáng đều trên mặt và cánh tay. Tóc có ánh sáng viền mảnh để tách khỏi phông. Da sáng, mịn mà còn kết cấu, màu trung tính hơi lạnh, mắt nét. Khung dọc, lấy từ đầu đến ngang hông.", "Váy đen trơn không tay, cổ tròn, dáng ôm gọn, hoa tai ngọc trai nhỏ, dây chuyền mảnh.", "Đứng hơi nghiêng vai, một tay ôm ngang eo, tay kia chống khuỷu và chạm nhẹ cằm. Nhìn thẳng ống kính, cười mỉm.", { bg: ["#101d2e", "#34506a"], skin: "#f3d3be", hair: "#1d1412", wear: "#121215", side: 0.2, fx: "" }],
  ["cd04", "Á Đông thanh lãnh", "Chân dung nữ Á Đông thanh lãnh trong studio. Phông vải vẽ tay màu xám ngả be, loang vân rất nhẹ như tường cũ, sáng đều và tối dần nhẹ xuống dưới. Ánh sáng lớn, mềm, chếch trước mặt, bóng nhẹ một bên má và dưới cằm, không gắt. Màu giảm bão hòa, da sáng mịn mà còn kết cấu, má hồng đào nhạt, môi hồng đất, mắt nét. Hoa mộc lan trắng phớt hồng là điểm nhấn duy nhất. Khung dọc, lấy từ đầu đến ngang eo.", "Áo choàng vải lanh mỏng màu trắng ngà, cổ chéo, tay rộng. Tóc đen búi thấp sau gáy, vài sợi buông bên má, cài hoa mộc lan, không trang sức.", "Đứng xoay vai 3/4, mặt quay lại nhìn thẳng ống kính. Một tay nâng nhẹ bông mộc lan trước ngực, cười rất khẽ.", { bg: ["#aebbbd", "#e3e8e4"], skin: "#f1d9c8", hair: "#17191b", wear: "#f3efe4", side: 0.25, fx: "mai", bun: 1 }],
  ["cd06", "Hàn trong trẻo", "Chân dung kiểu Hàn trong trẻo trong studio. Phông trắng ngả xám rất nhạt, trơn, sáng đều. Ánh sáng lớn, mềm từ phía trước hơi chếch, bóng rất nhẹ dưới má và cổ. Tương phản thấp, màu sạch hơi lạnh. Da sáng trong, ẩm nhẹ, còn thấy kết cấu tự nhiên, má ửng hồng, môi hồng bóng. Gió thổi nhẹ làm vài lọn tóc bay ngang khung. Mắt rất nét. Khung dọc cận từ đỉnh đầu đến vai.", "Áo hai dây trắng trơn. Tóc đen dài thả, mái thưa ngang mày, một chiếc nhẫn vàng mảnh.", "Ngồi chống hai khuỷu tay, hai bàn tay đỡ má, đầu nghiêng nhẹ. Nhìn thẳng ống kính, cười mỉm.", { bg: ["#cfe3f1", "#fbfdff"], skin: "#fbdccb", hair: "#3a2620", wear: "#f4c9d3", side: 0, fx: "" }],
  ["cd01", "Đen trắng một đèn", "Chân dung đen trắng tối giản. Phông xám đậm gần đen, trơn. Đèn chính mềm chếch trước mặt, mặt và bàn tay là vùng sáng nhất, áo đen chìm dần vào nền nhưng còn chi tiết. Đen sâu, trắng không cháy, tóc có độ bóng nhẹ, da còn kết cấu. Khung dọc nửa người, người tựa trên mặt bàn.", "Áo cổ lọ đen dài tay, trơn, không trang sức.", "Ngồi tựa bàn, một tay đặt ngang, tay kia gập khuỷu đưa gần má. Nghiêng đầu nhẹ, nhìn thẳng, cười mỉm.", { bg: ["#0a0a0a", "#4a4a4a"], skin: "#e2e2e2", hair: "#3a3a3a", wear: "#444444", side: 1, fx: "" }],
  ["cd02", "Sơn dầu Pháp", "Chân dung kiểu tranh sơn dầu Pháp nhưng vẫn là ảnh chụp thật. Phông vải vẽ tay xám xanh loang mềm. Hoa hồng phấn lớn xếp quanh người và ở tiền cảnh, trên nền vải tối màu. Ánh sáng cửa sổ dịu từ một bên, da sáng hồng, màu hơi phai, vùng tối mềm. Khung dọc nửa người.", "Váy ren trắng ngà, tay phồng, hở vai nhẹ, hoa hồng phấn cài tóc.", "Ngồi tựa nghiêng giữa hoa, một tay chống gần má, vai xoay nhẹ, mắt nhìn ống kính.", { bg: ["#3a3420", "#7d6b43"], skin: "#e8c4a0", hair: "#4a2c1a", wear: "#efe3cb", side: 0.6, fx: "hoa", tone: ["#c9756f", "#e9b9a6", "#8c3f45"] }],
  ["cd03", "Hồng Kông thập niên 90", "Chân dung không khí phim Hồng Kông thập niên 90. Phòng tường xanh lá đậm, đồ gỗ nâu, đèn bàn chụp ngà và hoa phía sau nhòe mềm. Đèn vàng hổ phách chiếu ấm lên mặt và vai, vùng tối ngả xanh, màu đậm, quầng sáng mềm, hạt phim nhẹ. Khung dọc nửa người.", "Váy đỏ rượu hai dây ôm dáng, tóc xoăn dài phồng, môi đỏ.", "Ngồi nghiêng người, một tay chống nhẹ bên má, tay kia đặt trên đùi, nhìn thẳng ống kính.", { bg: ["#0c2b27", "#1f5a4d"], skin: "#eab183", hair: "#1c0f0b", wear: "#8d1524", side: 0.5, fx: "hong", big: 1 }],
  ["cd05", "Nền đỏ tạp chí", "Chân dung tạp chí một tông đỏ. Phông đỏ trầm trơn, cùng màu với váy. Đèn chính mềm chếch trước mặt, bóng nhẹ một bên má, da sáng trung tính không ám đỏ, tóc đen bóng tách khỏi nền. Tương phản vừa, ảnh nét. Khung dọc từ đầu đến ngực.", "Váy đỏ cổ vuông không tay, vòng tay vàng bản vừa, dây chuyền mảnh.", "Hai tay đan nhẹ đặt dưới cằm, nghiêng đầu, tóc dài thả một bên, nhìn thẳng ống kính.", { bg: ["#c4101b", "#e2222b"], skin: "#f0c6a8", hair: "#140c0b", wear: "#fbfbfa", side: 0.35, fx: "bong" }],
  ["cd07", "Flash thẳng Y2K", "Ảnh flash trực diện phong cách Y2K. Góc phòng dựng cảnh đầu những năm 2000: tường dán kín hình, bóng bay đen và hồng, máy nghe nhạc cũ. Flash cứng từ phía máy, người sáng bật khỏi nền tối, bóng đổ gọn, màu hồng và đen đậm, hạt phim thấy được. Khung dọc, người ngồi trọn khung.", "Mũ len da báo, kính gọng nhỏ, áo hai dây hồng đen, găng tay dài kẻ sọc đen trắng, tất lưới.", "Ngồi thu người, khuỷu tay chống gối, một tay đưa lên gần miệng, nhìn thẳng ống kính, vẻ lạnh.", { bg: ["#b9b6ae", "#f7f5ef"], skin: "#ffe3d1", hair: "#5b3a26", wear: "#5fa8e8", side: 0, fx: "flash" }],
  ["cd08", "Vệt nắng cửa chớp", "Chân dung trầm, ít màu, cạnh cửa sổ có cửa chớp lá ngang. Ánh sáng lạnh lọt qua cửa chớp từ một bên, tạo vệt sáng mảnh trên tường và trên người. Tông xanh lục xám, giảm bão hòa, phần lớn khung chìm trong bóng nhưng còn chi tiết, mặt sáng dịu. Khung dọc nửa người.", "Áo len trắng ngà cổ cao, dáng rộng, tóc thả tự nhiên.", "Đứng tựa cạnh cửa sổ, hai tay tự ôm lấy mình, nghiêng đầu, mắt nhìn xuống.", { bg: ["#7a4f2c", "#c08a55"], skin: "#eab583", hair: "#2b1810", wear: "#f1e4cf", side: 0.4, fx: "chop" }],
  ["cd09", "Nữ doanh nhân nền xám", "Chân dung nữ nghề nghiệp gọn và tin cậy. Phông xám trung tính, sáng nhẹ phía sau người và tối dần ra góc. Đèn chính mềm chếch trước mặt, hắt sáng bên kia để khối mặt rõ mà không gắt, viền sáng mảnh ở tóc. Màu trung tính, da thật, mắt nét. Khung dọc nửa người.", "Váy đen trơn sát nách, cổ tròn, dây chuyền mảnh, tóc dài thả gọn sau vai.", "Đứng thẳng, vai xoay nhẹ, tay thả tự nhiên, mặt nhìn thẳng, cười mỉm.", { bg: ["#4d5358", "#a7adb1"], skin: "#e9c1a2", hair: "#1a1514", wear: "#1f2b40", side: 0.3, fx: "vest" }],
  ["cd10", "Hoa cùng một màu", "Chân dung cận với hoa cùng một tông hồng. Phông xám ngả tím nhạt, trơn. Hoa đồng tiền hồng cam đặt sát mặt, bông gần ống kính nhòe mềm. Ánh sáng lớn, mềm từ phía trước, da sáng trong, má hồng cùng màu hoa, mắt có đốm sáng. Mặt nét, không có chữ trên ảnh. Khung dọc cận mặt.", "Váy cúp ngực hồng phấn, hoa nhỏ cài tóc búi thấp, trang điểm má và mắt cùng màu hoa.", "Một tay cầm bông hoa che hờ một mắt, tay kia giữ bông thứ hai dưới cằm, cười tươi nhìn ống kính.", { bg: ["#f08f7c", "#ffc7b2"], skin: "#ffd9c2", hair: "#4b231b", wear: "#f6a48f", side: 0.1, fx: "hoa", tone: ["#ff7f6e", "#ffe0d2", "#e85a5a"] }],
];
// Mục Áo dài, cùng cách ghi như trên. Thêm concept mới thì thêm một dòng ở đây
const SETSAD = [
  ["ad01", "Áo dài hồng bên hồ", "Chân dung nữ mặc áo dài chụp ngoài trời bên hồ trong thành phố. Phía sau là mặt hồ xanh rêu phẳng lặng, in bóng cây, bờ xa có hàng cây cổ thụ xanh đậm và phố xá nhòe mềm. Ánh sáng ban ngày dịu như trời râm, đều và mềm trên mặt, không nắng gắt, bóng rất nhẹ dưới cằm. Nền trầm và tối hơn người để tà áo và gương mặt nổi lên. Màu trong, hơi lạnh ở nền, da sáng hồng mịn mà còn kết cấu, má ửng hồng, môi đỏ hồng, mắt nét. Khung dọc, lấy từ đầu đến ngang đùi.", "Áo dài lụa gấm hồng phấn dệt hoa văn chìm, tay loe rộng, cổ tròn đính ngọc trai và hoa trắng nhỏ, dáng ôm eo, xẻ tà. Hoa tai nơ đính ngọc trai.", "Đứng nghiêng vai 3/4, một tay cầm quạt gỗ xòe ngang mặt, tay kia thả dọc tà áo. Nhìn thẳng ống kính, cười mỉm.", { bg: ["#1f3326", "#7f9a78"], skin: "#f8dccd", hair: "#3a2119", wear: "#efc3cb", side: 0.1, fx: "" }],
];
// Từ khóa mở trang tìm ảnh thật trên RedNote, đều là chân dung nữ
const RED = {
  ad01: "越南奥黛 写真 女 湖边 客片", cd11: "职业形象照 女 蓝色背景 客片",
  cd01: "黑白肖像 女 影棚 客片", cd02: "法式油画感写真 女 客片", cd03: "90年代港风写真 女 客片", cd04: "清冷新中式写真 女 客片", cd05: "红色背景 杂志感写真 女 客片",
  cd06: "韩系清透写真 女 客片", cd07: "Y2K 直闪写真 女 客片", cd08: "百叶窗光影写真 女 客片", cd09: "职业形象照 女 摄影工作室 实拍", cd10: "鲜花写真 女 影棚 客片",
};
const redUrl = (id) => "https://www.rednote.com/search_result?type=51&keyword=" + encodeURIComponent(RED[id]);
// Bài đã chọn cho từng bộ: mã bài, khóa mở bài, ảnh số mấy
const POST = {
  cd01: ["6aedfb83000000002a03dc5c","ABzVNdW9chmGDxit9DKk2B9SvF1hMBVTVqkEHva8QeC14=",1],
  cd02: ["6a969f590000000037034a4f","ABeCcP1Xp3-C1AsBrJ4yE2xUf3Qyukyq10TKJ6MaplBNw=",1],
  cd03: ["6a83fac8000000002c000c26","ABhzmRh3oHPrNdehB1U4F9Jm2b9IeUHQaqDb0is8OVJE0=",3],
  cd05: ["69214eb0000000001e037b46","AB-NFFUyt2AWTyOzN0_PEXVTTcqrNPyR8jbTo1KZqMRqU=",3],
  cd07: ["68c92d70000000000e0310fc","ABWl42A6_TDZAp2t3x7o2WubaS7hhdXYuG2dmxXo4jJw4=",1],
  cd08: ["6989e70e000000001a0314ea","ABhZNXeJTG-D6e9q2QIfXIC7KGNsRi89URxaYXt7P30NY=",1],
  cd09: ["6a65e444000000001102e5d2","ABhM6sqwAxT1MuFdhg1MqCnNVwImC1maUCGBcxe4NqeYQ=",1],
  cd10: ["6a22d520000000001c026608","AB8V112EMMyPkmzVmngxr2WWp3f9A0VKYwUd7adPhB2BU=",3],
};
const postUrl = ([id, key]) => "https://www.rednote.com/explore/" + id + "?xsec_token=" + key + "&xsec_source=pc_search";
function drawSet(d, n) {
  const W = 480, H = 640, c = make(W, H), g = ctx(c); let s = n * 7919 + 13;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, el = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  let q = g.createRadialGradient(250, 250, 40, 250, 320, 470); q.addColorStop(0, d.bg[1]); q.addColorStop(1, d.bg[0]); g.fillStyle = q; g.fillRect(0, 0, W, H);
  if (d.fx === "mai") { g.strokeStyle = "#4b4743"; g.lineCap = "round"; for (const [w, p] of [[7, [480, 60, 400, 90, 350, 170]], [4, [410, 92, 390, 40, 340, 30]], [3, [372, 135, 330, 130, 300, 90]]]) { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); } g.fillStyle = "#c96f78"; for (const [x, y] of [[352, 168], [342, 32], [302, 92], [396, 62], [420, 84], [372, 134]]) for (let i = 0; i < 5; i++) el(x + Math.cos(i * 1.257) * 7, y + Math.sin(i * 1.257) * 7, 6, 6); }
  const body = (all) => {
    const k = (v) => all || v;
    g.fillStyle = k(d.hair); if (d.bun) { el(240, 226, 92, 106); if (d.bun === 1) el(300, 312, 34, 30); } else { el(240, 236, d.big ? 126 : 102, d.big ? 124 : 114); g.beginPath(); g.roundRect(d.big ? 112 : 138, 230, d.big ? 256 : 204, d.big ? 190 : 230, 70); g.fill(); }
    g.fillStyle = k(d.skin); g.beginPath(); g.roundRect(204, 300, 72, 130, 26); g.fill();
    g.fillStyle = k(d.wear); g.beginPath(); g.moveTo(50, 640); g.bezierCurveTo(56, 460, 130, 440, 196, 412); g.quadraticCurveTo(240, 470, 284, 412); g.bezierCurveTo(350, 440, 424, 460, 430, 640); g.fill();
    if (d.fx === "vest" && !all) { g.fillStyle = "#f6f6f4"; g.beginPath(); g.moveTo(196, 412); g.lineTo(240, 580); g.lineTo(284, 412); g.quadraticCurveTo(240, 462, 196, 412); g.fill(); }
    g.fillStyle = k(d.skin); el(240, 252, 72, 94);
    g.fillStyle = k(d.hair); g.beginPath(); g.moveTo(164, 262); g.bezierCurveTo(158, 98, 322, 98, 316, 262); g.bezierCurveTo(304, 206, 270, 186, 226, 184); g.bezierCurveTo(196, 196, 176, 220, 164, 262); g.fill();
  };
  if (d.fx === "bong" || d.fx === "flash") { g.save(); g.translate(d.fx === "bong" ? 62 : 20, d.fx === "bong" ? 18 : 12); g.globalAlpha = d.fx === "bong" ? 0.28 : 0.5; body(d.fx === "bong" ? "#6d0308" : "#4b4843"); g.restore(); }
  body();
  if (d.side) { q = g.createLinearGradient(150, 0, 350, 0); q.addColorStop(0, "#0000"); q.addColorStop(1, "rgba(0,0,0," + d.side * 0.75 + ")"); g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore(); }
  const flower = (x, y, r, col) => { g.fillStyle = col; for (let i = 0; i < 6; i++) el(x + Math.cos(i * 1.047) * r * 0.55, y + Math.sin(i * 1.047) * r * 0.55, r * 0.55, r * 0.55); g.fillStyle = "#0000001f"; el(x, y, r * 0.4, r * 0.4); };
  if (d.fx === "hoa") for (let i = 0; i < 34; i++) { const side = i % 2, x = side ? 330 + rnd() * 170 : rnd() * 150 - 20, y = 430 + rnd() * 220; flower(d.side > 0.3 ? 330 + rnd() * 160 : x, d.side > 0.3 ? 380 + rnd() * 240 : y, 20 + rnd() * 24, d.tone[i % 3]); }
  if (d.fx === "hong") { g.strokeStyle = "#1d4a2c"; g.lineWidth = 6; g.beginPath(); g.moveTo(352, 372); g.lineTo(330, 540); g.stroke(); flower(352, 352, 32, "#c8102e"); }
  if (d.fx === "chop") { g.save(); g.translate(240, 300); g.rotate(-0.28); g.fillStyle = "rgba(35,14,0,.55)"; for (let y = -520; y < 520; y += 62) g.fillRect(-520, y, 1040, 30); g.restore(); }
  if (d.fx === "flash") { q = g.createRadialGradient(240, 270, 200, 240, 320, 430); q.addColorStop(0, "#0000"); q.addColorStop(1, "#000a"); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  return c.toDataURL("image/jpeg", 0.88);
}
const cdSets = [...SETS10, ...SETSAD].map(([id, title, prompt, wear, pose, art], i) => ({ id, title, cat: /^ad/.test(id) ? ADS : CDS, prompt, wear, pose, drawn: true, url: drawSet(art, i + 1) }));
// Mục Áo dài mặc định đổi sang áo dài của bộ, Chân dung studio mặc định giữ đồ khách
const cdWear = { [CDS]: false, [ADS]: true };
// Có ảnh thật cùng tên trong Mẫu của tôi thì dùng ảnh đó, ẩn thẻ vẽ
function placeSets() {
  for (let i = collection.length - 1; i >= 0; i--) if (collection[i].drawn) collection.splice(i, 1);
  const row = cdSets.map((s) => { const i = collection.findIndex((c) => c.mine && c.cat === s.cat && c.title === s.title); return i < 0 ? s : collection.splice(i, 1)[0]; });
  collection.unshift(...row);
  for (const c of SETCATS) { const at = lookCategories.indexOf(c); if (at > 0) lookCategories.splice(at, 1); }
  lookCategories.splice(1, 0, ...SETCATS);
}
const mineIn = window.loadMine;
window.loadMine = async function () { await mineIn(); placeSets(); };
placeSets(); loadMine();
const catIn = window.initialCat;
window.initialCat = () => (mode === 8 ? CDS : catIn());
// Lưu một ảnh thật làm thẻ của bộ: chọn tệp, kéo thả hoặc Ctrl V
async function setPhoto(base, file) {
  if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) return ($("lookMessage").textContent = "Cần ảnh JPG, PNG hoặc WebP");
  try {
    const old = collection.find((c) => c.mine && c.cat === base.cat && c.title === base.title);
    if (old && !confirm("Thay ảnh đang dùng của bộ " + base.title + "?")) return;
    const img = scalePic(limit(await decode(await read(file)), 1280)).toDataURL("image/jpeg", 0.9);
    const r = await fetch("mau", { method: "POST", body: JSON.stringify({ id: old?.id, name: base.title, cat: base.cat, prompt: old?.prompt || base.prompt, img }) });
    if (!r.ok) throw Error("Không lưu được ảnh");
    await loadMine(); openLooks(base.cat, collection.find((c) => c.mine && c.cat === base.cat && c.title === base.title));
    $("lookMessage").textContent = "Đã dùng ảnh này cho bộ " + base.title;
  } catch (e) { $("lookMessage").textContent = e.message; }
}
const baseNow = () => (libraryDialog.open && SETCATS.includes(activeLook?.cat) ? cdSets.find((s) => s.cat === activeLook.cat && s.title === activeLook.title) : null);
document.addEventListener("paste", (e) => {
  const b = baseNow(), f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith("image/"));
  if (b && f) { e.preventDefault(); e.stopImmediatePropagation(); setPhoto(b, f); }
}, true);
libraryDialog.addEventListener("dragover", (e) => { if (baseNow()) e.preventDefault(); });
libraryDialog.addEventListener("drop", (e) => { const b = baseNow(); if (b) { e.preventDefault(); e.stopPropagation(); if (e.dataTransfer.files[0]) setPhoto(b, e.dataTransfer.files[0]); } });
const pickIn = window.selectLook;
window.selectLook = function (a) {
  pickIn(a); $("cdMore")?.remove();
  for (const e of [$("mixText"), $("lookPreview").parentElement]) e.hidden = !!a.drawn;
  if (!SETCATS.includes(a.cat)) return;
  const base = cdSets.find((s) => s.cat === a.cat && s.title === a.title), d = document.createElement("div"); d.id = "cdMore"; d.className = "stack";
  if (base) {
    for (const [k, t] of [["Trang phục", base.wear], ["Dáng", base.pose]]) { const p = document.createElement("p"), b = document.createElement("b"); b.textContent = k + ": "; p.append(b, t); d.append(p); }
    d.append(tick("Đổi cả trang phục theo bộ này", cdWear[a.cat], (v) => (cdWear[a.cat] = v), "Tắt thì giữ nguyên trang phục khách đang mặc"));
  }
  if (base) {
    const f = document.createElement("input"); f.type = "file"; f.accept = "image/jpeg,image/png,image/webp"; f.hidden = true; f.onchange = () => setPhoto(base, f.files[0]);
    const p = document.createElement("p"); const post = POST[base.id];
    p.textContent = (post ? "Mở bài đã chọn, tới ảnh số " + post[2] : "Mở RedNote, tới ảnh ưng ý") + ", bấm chuột phải, chọn Sao chép hình ảnh, rồi quay lại đây bấm Ctrl V.";
    if (post) d.append(btn("Mở bài đã chọn, ảnh số " + post[2], () => window.open(postUrl(post), "_blank", "noopener")));
    d.append(btn(post ? "Tìm ảnh khác trên RedNote" : "Xem ảnh thật trên RedNote", () => window.open(redUrl(base.id), "_blank", "noopener")), btn(a.drawn ? "Chọn ảnh thật từ máy" : "Đổi ảnh khác", () => f.click()), p, f);
  }
  ($("mineTools") || $("lookGuide") || $("lookNote")).after(d);
};
const useIn = window.useLook;
window.useLook = async function () {
  const a = activeLook; if (!SETCATS.includes(a.cat)) return useIn();
  try {
    const file = a.drawn ? null : await readLook(a), base = cdSets.find((s) => s.cat === a.cat && s.title === a.title), wear = base && cdWear[a.cat];
    if (refs.length + styleRefs.length + syncRefs.length && !confirm("Bỏ các ảnh mẫu đang chọn để dùng bộ này?")) return;
    if (mode !== 8) go(8);
    refs.length = styleRefs.length = syncRefs.length = 0; if (file) refs.push(file);
    Object.assign(pickd[8], { sang: "mau", dang: 1, dangnhe: 0, dangmanh: 0, bocuc: 0, rong: 0 }); pickd[8].trangphuc = wear ? 1 : 0;
    prompts[8] = (a.cat === CDS ? "Chuyển ảnh chính thành ảnh chụp trong studio theo bộ " : "Chuyển ảnh chính thành ảnh concept áo dài theo bộ ") + a.title + ". " + noHair((a.prompt || "").replace(/\s*Khung dọc[^.]*\./g, "")) + (wear ? " Trang phục: " + noHair(base.wear) : "") + " Giữ đúng người trong ảnh chính, đủ số người.";
    libraryDialog.close(); panel(); msg("Đã chọn bộ " + a.title + ". Xem lại yêu cầu rồi bấm chạy.");
  } catch (e) { $("lookMessage").textContent = e.message; }
};
// Không có ảnh mẫu thì thiết lập bám vào phần mô tả
const ruleIn = window.toolRules;
window.toolRules = function () { const t = ruleIn(); return mode === 8 && !refs.length && !styleRefs.length && t ? t.replace(/(của |theo )?(bố cục của )?ảnh mẫu/gi, (m) => (/bố cục/i.test(m) ? "bố cục trong mô tả" : /^của /i.test(m) ? "trong mô tả" : "theo mô tả")) : t; };
panel();
