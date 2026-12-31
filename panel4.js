"use strict";
// Synhon 4 · Bảng công cụ
const chip = (label, on, fn, title = "") => { const b = btn(label, () => { const v = fn(); if (typeof v === "boolean") b.classList.toggle("active", v); }, on); b.title = title; b.setAttribute("aria-pressed", on); return b; };
const chipsRow = (...b) => { const d = document.createElement("div"); d.className = "chips"; d.append(...b.filter(Boolean)); return d; };
const block = (title, ...kids) => { const d = document.createElement("details"), s = document.createElement("summary"); s.textContent = title; d.append(s, ...kids); return d; };
const picker = (label, list, val, set) => { const l = document.createElement("label"), s = document.createElement("select"); l.textContent = label; for (const [v, n] of list) s.add(new Option(n, v)); s.value = val; s.onchange = () => set(s.value); l.append(s); return l; };
const tick = (label, on, set, title = "") => { const l = document.createElement("label"), i = document.createElement("input"); i.type = "checkbox"; i.checked = on; i.onchange = () => set(i.checked); l.className = "tick"; l.title = title; l.append(i, " " + label); return l; };

// Lựa chọn riêng của từng công cụ, giữ khi đổi công cụ
const pickd = { 4: { khoa: 1, dang: 1, sang: "mau", tone: "Giữ tông gốc" }, 8: { khoa: 1, dang: 1, sang: "mau", tone: "Giữ tông gốc" }, 5: { viec: "da", tone: "", muc: "Vừa", phan: ["Môi", "Mắt", "Má hồng", "Lông mày"], deu: 1, mun: 1, vungda: "da" }, 6: { viec: "vay", gau: "giu", chi: 1, voancu: 0, chivoan: 1 }, 9: { style: "Tự chọn", tp: 0, dang: 0, muc: "Vừa" } };
const SWAP = [
  ["khoa", "Khóa người", "Giữ nguyên khuôn mặt, tóc, cơ thể và trang phục của mọi người, chỉ hòa ánh sáng và bóng cho hợp cảnh mới"],
  ["dang", "Giữ dáng và góc mặt", "Giữ đúng dáng đứng ngồi, vị trí tay chân và góc quay đầu"],
  ["vitri", "Ép vị trí gốc", "Đặt người đúng vị trí, đúng cỡ và đúng mép cắt như ảnh gốc"],
  ["rong", "Mở rộng khung", "Lùi máy ra, thêm sàn, thêm chân váy và khoảng thở quanh người"],
  ["bocuc", "Bố cục theo mẫu", "Sắp xếp phông và đạo cụ theo bố cục của ảnh mẫu, người giữ nguyên cỡ và vị trí"],
  ["daocu", "Thay đạo cụ", "Dùng đạo cụ của ảnh mẫu thay cho đạo cụ cũ"],
  ["trangphuc", "Thay trang phục", "Thay trang phục và phụ kiện theo ảnh mẫu cho hợp cảnh"],
  ["voan", "Voan, mũ theo mẫu", "Thêm voan hoặc mũ như trong ảnh mẫu"],
  ["chinhtp", "Chỉnh trang phục", "Là phẳng, sửa gọn trang phục hiện có"],
  ["dangnhe", "Chỉnh dáng nhẹ", "Được chỉnh nhẹ tay và vai cho hợp cảnh"],
  ["dangmanh", "Chỉnh dáng mạnh", "Được đổi dáng để hợp cảnh mẫu, vẫn đúng giải phẫu"],
  ["latmau", "Lật ảnh mẫu", ""],
];
const LIGHTS = { mau: ["Theo mẫu", "Ánh sáng và màu theo ảnh mẫu, bóng tiếp xúc đúng hướng sáng"], goc: ["Giữ sáng gốc", "Giữ hướng sáng và màu da của ảnh gốc, chỉnh cảnh theo ánh sáng đó"], hoa: ["Hòa hai nguồn", "Hòa ánh sáng gốc trên người với ánh sáng của cảnh mẫu"], manh: ["Đánh sáng mạnh", "Ánh sáng theo mẫu với đèn chính mạnh hơn, khối rõ trên người"] };
const SKINS = ["Giữ tông gốc", "Theo ảnh mẫu", ...RULES["Skin tone"].map(([n]) => n).slice(1)];
const FACE_JOBS = { da: "Làm da", makeup: "Makeup", toc: "Sửa tóc", tay: "Tay và móng" };
const TONES5 = ["Hồng đào", "Cam đất", "Đỏ trầm", "Sáng trong", "Sáng mềm", "Theo mẫu"];
const toggles = (o, list) => chipsRow(...list.map(([k, n, t]) => chip(n, !!o[k], () => !!(o[k] = o[k] ? 0 : 1), t)));
const oneOf = (list, get, set) => { const row = chipsRow(...list.map(([v, n, t]) => chip(n, get() === v, () => { set(v); panel(); }, t))); return row; };

function toolBlock() {
  const o = pickd[mode], out = [];
  if (mode === 4 || mode === 8) {
    out.push(block("Khóa người và thích nghi", toggles(o, SWAP)), block("Ánh sáng và tone da", oneOf(Object.entries(LIGHTS).map(([k, [n, t]]) => [k, n, t]), () => o.sang, (v) => (o.sang = v)), picker("Tone da mọi người", SKINS.map((n) => [n, n]), o.tone, (v) => (o.tone = v))));
    out[0].open = true;
  }
  if (mode === 5) {
    out.push(oneOf(Object.entries(FACE_JOBS), () => o.viec, (v) => (o.viec = v)));
    if (o.viec === "da") out.push(toggles(o, [["deu", "Đều màu da"], ["mun", "Xóa mụn, vết"]]));
    if (o.viec === "makeup") out.push(chipsRow(...["Môi", "Mắt", "Má hồng", "Lông mày"].map((n) => chip(n, o.phan.includes(n), () => { o.phan = o.phan.includes(n) ? o.phan.filter((x) => x !== n) : [...o.phan, n]; return o.phan.includes(n); }))));
    if (o.viec === "da" || o.viec === "makeup") out.push(picker("Tông", [["", "Tự nhiên"], ...TONES5.map((n) => [n, n])], o.tone, (v) => (o.tone = v)), picker("Mức", ["Nhẹ", "Vừa", "Rõ"].map((n) => [n, n]), o.muc, (v) => (o.muc = v)));
    if (o.viec === "da") out.push(picker("Vùng tự khoanh", [["da", "Cả da: mặt, cổ, vai, tay"], ["mat", "Chỉ da mặt"], ["", "Không tự khoanh"]], o.vungda, (v) => (o.vungda = v)));
  }
  if (mode === 6) {
    out.push(oneOf([["vay", "Áp phom váy"], ["voan", "Voan"], ["sua", "Sửa gọn trang phục"]], () => o.viec, (v) => (o.viec = v)));
    if (o.viec === "vay") out.push(toggles(o, [["chi", "Chỉ ghép váy", "Chỉ lấy vùng trang phục từ ảnh AI, phần còn lại giữ y ảnh gốc"]]), picker("Gấu váy", [["giu", "Giữ phom gốc"], ["day", "Đầy và cân hai bên"], ["xoe", "Xòe công chúa"], ["ve", "Vẽ lại mép gấu"]], o.gau, (v) => (o.gau = v)));
    if (o.viec === "voan") out.push(toggles(o, [["voancu", "Thay voan cũ", "Bật khi ảnh gốc đã có voan"]]));
    out.push(chipsRow(btn("AI đọc váy mẫu", () => readRef("vay")), btn("AI đọc voan mẫu", () => readRef("voan")), btn("AI đọc dáng", () => readRef("dang"))));
  }
  if (mode === 9) out.push(picker("Phong cách ảnh", ["Tự chọn", "Hàn Quốc", "Studio phông trơn", "Theo ảnh mẫu"].map((n) => [n, n]), o.style, (v) => (o.style = v)), picker("Mức độ hoàn thiện", ["Nhẹ", "Vừa", "Toàn diện"].map((n) => [n, n]), o.muc, (v) => (o.muc = v)), toggles(o, [["tp", "Chỉnh trang phục"], ["dang", "Chỉnh dáng nhẹ"]]));
  return out;
}
function toolRules() {
  const o = pickd[mode], r = [];
  if (!o) return "";
  if (mode === 4 || mode === 8) {
    for (const [k, , t] of SWAP) if (o[k] && t) r.push(k === "khoa" && o.trangphuc ? "Giữ nguyên khuôn mặt, tóc và cơ thể của mọi người" : t);
    r.push(LIGHTS[o.sang][1]);
    if (o.tone === "Theo ảnh mẫu") r.push("Tông da mọi người theo da người trong ảnh mẫu");
    else if (o.tone !== "Giữ tông gốc") r.push(RULES["Skin tone"].find(([n]) => n === o.tone)[1] + ", áp cho mọi người trong ảnh");
  }
  if (mode === 5) {
    const tone = { "Hồng đào": "tông hồng đào, da căng bóng nhẹ, môi bóng", "Cam đất": "tông cam đất ấm", "Đỏ trầm": "tông đỏ trầm", "Sáng trong": "sáng và trong, da sứ, má hồng tự nhiên", "Sáng mềm": "dịu, tương phản thấp, da mượt", "Theo mẫu": "theo ảnh tham chiếu" }[o.tone];
    if (o.viec === "da") r.push("Chỉ xử lý da, giữ lỗ chân lông và nét mặt", o.deu && "Đều màu da mặt, cổ, vai và tay", o.mun && "Bỏ mụn và vết tạm thời, giữ nốt ruồi");
    if (o.viec === "makeup") r.push("Chỉ trang điểm phần: " + (o.phan.join(", ") || "môi") + ". Các phần khác của gương mặt giữ nguyên, không đổi hình dáng mắt, mũi, môi");
    if (o.viec === "toc") r.push("Chỉ sửa tóc: gọn tóc con, sợi rõ, giữ kiểu và màu tóc, không đụng tới mặt");
    if (o.viec === "kieutoc") r.push("Chỉ đổi kiểu tóc theo ảnh tham chiếu hoặc mô tả, chân tóc tự nhiên, giữ gương mặt, tai, trang phục và nền");
    if (o.viec === "tay") r.push("Chỉ sửa bàn tay và móng: đủ năm ngón, khớp tự nhiên, móng sạch, giữ nhẫn và tư thế");
    if ((o.viec === "da" || o.viec === "makeup") && tone) r.push("Theo " + tone.replace(/^theo /, ""));
    if (o.viec === "da" || o.viec === "makeup") r.push("Mức độ: " + o.muc.toLowerCase());
  }
  if (mode === 6) {
    if (o.viec === "vay") r.push("Đổi phom và chất liệu váy theo ảnh tham chiếu nếu có", o.chi && "Chỉ thay váy, giữ nguyên người, tay, tóc và nền", { giu: "Giữ phom gấu váy như gốc", day: "Gấu váy đầy và cân hai bên", xoe: "Tùng xòe công chúa, vẽ lại tà", ve: "Vẽ lại mép gấu váy sạch và liền" }[o.gau]);
    if (o.viec === "voan") r.push(o.voancu ? "Bỏ hết voan cũ rồi đặt voan mới theo ảnh tham chiếu" : "Thêm voan theo ảnh tham chiếu, không đổi tóc và váy", "Voan trong, thấy được tóc và nền phía sau");
    if (o.viec === "sua") r.push("Là phẳng nếp nhăn xấu, sửa cổ áo, ve vest và tà váy cho gọn, giữ đúng kiểu và hoa văn");
  }
  if (mode === 9) r.push({ "Nhẹ": "Nâng chất lượng nhẹ, không đổi cảnh", "Vừa": "Nâng ánh sáng, độ trong và chi tiết, không đổi cảnh", "Toàn diện": "Hoàn thiện mức tạp chí: ánh sáng, da, vải, nền, không đổi cảnh" }[o.muc], { "Hàn Quốc": RULES["Phong cách"][0][1], "Studio phông trơn": "Phông xám sạch, chuyển sáng êm", "Theo ảnh mẫu": "Bám màu và ánh sáng của ảnh mẫu" }[o.style], o.tp && "Là phẳng và sửa gọn trang phục", o.dang ? "Chỉnh dáng nhẹ" : "Giữ nguyên dáng");
  return r.filter(Boolean).map((t) => "- " + t + ".").join("\n");
}
async function readRef(kind) {
  if (!check() || !needKey(true)) return;
  const f = refs[0], p = current();
  if (kind !== "dang" && !f) return msg("Thêm ảnh tham chiếu trước");
  if (!confirm("Gửi " + (kind === "dang" ? "ảnh đang xem" : "ảnh tham chiếu") + " đến OpenLux để đọc?")) return;
  const m = mode, ask = { vay: "Tả riêng chiếc váy trong ảnh để thợ khác vẽ lại đúng: cổ, tay, eo, phom tùng, đuôi, lớp vải, ren và vị trí hoa văn, nơ, chi tiết cách điệu.", voan: "Tả riêng voan trong ảnh: chiều dài, số lớp, viền, hoa, cách gắn lên tóc, hướng bay, độ trong.", dang: "Tả dáng từng người: đứng hay ngồi, hướng thân, đầu, tay, chân, điểm tựa." }[kind] + " Viết tối đa 6 câu tiếng Việt, chỉ tả điều thấy được, không nhận dạng người.";
  enqueue(p, "AI đọc " + { vay: "váy", voan: "voan", dang: "dáng" }[kind], async (j, stage) => {
    stage("Đang đọc");
    const t = (await askVision(ask, [kind === "dang" ? await full(p) : await decode(await read(f))], j.signal)).trim();
    prompts[m] = (prompts[m] ? prompts[m] + "\n" : "") + t;
    if (mode === m && $("promptText")) $("promptText").value = prompts[m];
    msg("Đã ghi mô tả vào ô yêu cầu");
  });
}
const syncNote = new WeakMap(), keepSet = new Set();
let autoClean = false;
const cleanTick = () => { const t = tick("Tự làm sạch phông sau khi tạo", autoClean, (v) => { autoClean = v; savePrefs(); }, "Dành cho phông trơn. Chạy trên máy, không tốn API, giữ nguyên người. Có vùng tô thì chỉ làm trong vùng."); t.classList.add("stay"); return t; };
let splitZones = true, regionMode = "yeucau", frameRatio = "0";
function afterBlock() {
  const box = block("Sau khi tạo ảnh · giữ chi tiết gốc"), upd = () => (box.firstChild.textContent = "Sau khi tạo ảnh · " + [keep && "ghép mặt", ...[...keepSet].map((k) => KEEP[k].split(",")[0].toLowerCase())].filter(Boolean).join(", "));
  box.append(
    tick("Tự thay mặt gốc", keep, (v) => { keep = v; upd(); }),
    picker("Vùng thay mặt", [["loi", "Lõi mặt: mắt, mũi, miệng"], ["mat", "Cả mặt"], ["toc", "Mặt và chân tóc"]], faceZone, (v) => { faceZone = v; savePrefs(); }),
    picker("Hòa ánh sáng lên mặt", [["nhe", "Nhẹ"], ["vua", "Vừa"], ["manh", "Mạnh"]], faceLight, (v) => { faceLight = v; savePrefs(); }),
    tick("Ép ghép khi góc mặt đổi", faceForce, (v) => (faceForce = v), "Kiểm tra kỹ mắt và miệng sau khi ghép"),
    chipsRow(...Object.entries(KEEP).map(([k, n]) => chip(n, keepSet.has(k), () => { keepSet.has(k) ? keepSet.delete(k) : keepSet.add(k); upd(); return keepSet.has(k); }))),
    btn("Giữ chi tiết ngay trên lớp đang xem", keepNow),
  );
  box.insertAdjacentHTML("beforeend", "<p>Chạy trên máy, không tốn API. Cần ảnh AI giữ gần đúng dáng gốc. Phần nào lệch quá sẽ được bỏ qua và báo lại.</p>");
  upd();
  return box;
}
function keepNow() {
  if (!check()) return;
  const p = current(), kinds = [...keepSet];
  if (!p.pos) return msg("Chọn một lớp kết quả, không phải ảnh gốc");
  if (!kinds.length && !keep) return msg("Bấm chọn chi tiết cần giữ trước");
  if (kinds.includes("vung") && !marked) return msg("Tô vùng cần giữ trước");
  const m = marked ? blurMask(scalePic(mask), 3) : null;
  run(async () => {
    job.hidden = false; progressText.textContent = "Đang khớp chi tiết gốc…";
    try {
      const c = await full(p), o = await decode(p.layers[0].src);
      if (Math.abs(o.width / o.height / (c.width / c.height) - 1) > 0.02) throw Error("Khung ảnh đã đổi so với ảnh gốc");
      const r = await keepDetails(c, o, kinds, { light: faceLight, force: faceForce, custom: m, stage: (s) => (progressText.textContent = s) });
      if (keep) { progressText.textContent = "Ghép mặt gốc"; const f = await restoreFaces(c, o, { zone: faceZone, light: faceLight, force: faceForce }); r.done += f.done; r.notes.push(...f.notes); }
      if (!r.done) throw Error(r.notes.join(" · ") || "Không có chi tiết nào khớp");
      result(p, "Giữ chi tiết gốc", c); await show(index); msg(r.notes.join(" · ") || "Đã giữ chi tiết gốc");
    } finally { job.hidden = true; }
  });
}
// ---- Ảnh cưới 1 chạm ----
const WED = {
  studio: ["Studio", "Phông trơn trắng, xám, kem, ít decor. Hợp ảnh tối, ám vàng, váy nhăn.", "Hoàn thiện ảnh cưới studio phông trơn. Khử ám vàng, nâng sáng mềm và đều, phông liền sạch với chuyển sáng êm, giữ bóng tiếp xúc dưới chân. Là phẳng váy và vest, tùng váy đầy và cân, ren rõ từng họa tiết. Da sáng tự nhiên, còn lỗ chân lông. Không thêm hoa hay đạo cụ mới."],
  decor: ["Decor", "Set có hoa, rèm, nến, cổng, bãi cỏ. Hoa dày hơn, rèm gọn, đồ lỗi được sửa.", "Hoàn thiện ảnh cưới có decor. Giữ bố cục và đúng loại đạo cụ đang có. Làm hoa dày và tươi, treo lại rèm cho đều nếp, sửa đồ lỗi và dọn rác. Ánh sáng có lớp trước sau, người nổi bật khỏi nền. Giữ chất liệu và họa tiết váy, da tự nhiên."],
  lookbook: ["Lookbook", "Set decor muốn sáng, trong, màu bật. Không hợp ảnh cần giữ không khí tối.", "Hoàn thiện ảnh cưới kiểu lookbook thương mại. Nâng sáng trong trẻo, tương phản nhẹ, trắng sạch, màu decor tươi nhưng không gắt. Da sáng mịn có sắc hồng, trang phục phẳng và gọn. Người là điểm sáng nhất khung hình. Giữ bố cục và đạo cụ hiện có."],
};
const wed = { preset: "studio", size: "0", engine: "real", face: true, keepz: ["ren"], scen: false };
function weddingPanel() {
  tools.replaceChildren();
  const cards = document.createElement("div"); cards.className = "cards";
  const all = { ...WED, ...Object.fromEntries(Object.entries(custom).map(([k, t]) => ["@" + k, [k, "Preset của bạn", t]])) };
  for (const [k, [n, d]] of Object.entries(all)) { const b = btn("", () => { wed.preset = k; panel(); }, wed.preset === k); b.innerHTML = "<b></b><span></span>"; b.children[0].textContent = n; b.children[1].textContent = d; cards.append(b); }
  const t = document.createElement("textarea"); t.id = "promptText"; t.placeholder = "Yêu cầu thêm (không bắt buộc). Ví dụ: xóa ghế nhựa bên trái, làm phẳng tà váy."; t.value = wed.extra || ""; t.oninput = () => (wed.extra = t.value);
  const steps = document.createElement("p"); steps.className = "steps"; steps.textContent = "1 Đọc ảnh → 2 Chỉnh ảnh → 3 Cỡ gốc tới 8K → 4 Mặt và ren gốc";
  const keepC = chipsRow(chip("Mặt gốc", wed.face, () => (wed.face = !wed.face)), ...["ren", "tay", "toc", "hoatai", "khop"].map((k) => chip(KEEP[k], wed.keepz.includes(k), () => { wed.keepz = wed.keepz.includes(k) ? wed.keepz.filter((x) => x !== k) : [...wed.keepz, k]; return wed.keepz.includes(k); })));
  const todo = photos.filter((p) => p.layers.length === 1), one = btn(current()?.layers.length > 1 ? "Làm lại ảnh này" : "Chỉnh ảnh này", () => wedRun([current()])); one.className = "gold";
  tools.append(cards, t, btn("Lưu yêu cầu thêm thành preset", () => { if (!wed.extra?.trim()) return msg("Ghi yêu cầu trước"); const n = prompt("Tên preset"); if (n) { custom[n] = wed.extra; saveSettings(); panel(); } }), steps,
    picker("AI đọc ảnh", Object.entries(READS), readMode, (v) => { readMode = v; savePrefs(); }), btn("Đọc thử, xem và sửa ghi chú", readNow),
    picker("Cỡ xuất", [["0", "Cỡ gốc"], ["4096", "4K"], ["6144", "6K"], ["8192", "8K"]], wed.size, (v) => (wed.size = v)),
    picker("Upscale trên máy", upList(), wed.engine, (v) => (wed.engine = v)),
    picker("Gu màu sau khi vẽ", [["", "Không dùng"], ...gus.map((g, i) => [String(i + 1), g.name])], String(wed.gu || ""), (v) => (wed.gu = +v)), keepC, tick("Thêm các nút đang chọn ở Kịch bản", wed.scen, (v) => (wed.scen = v)), btn("Kịch bản · " + scenarioText(), scriptsBox), one,
    btn(selection.size ? "Chỉnh " + selection.size + " ảnh đã chọn" : "Chỉnh " + todo.length + " ảnh chưa làm", () => wedRun(selection.size ? targets() : photos.filter((p) => p.layers.length === 1))));
  one.before(cleanTick());
  if (failed.length) tools.append(btn("Chạy lại " + failed.length + " ảnh lỗi", () => wedRun(failed.filter((p) => photos.includes(p)))));
  if (custom[wed.preset.slice(1)] && wed.preset[0] === "@") tools.append(btn("Xóa preset này", () => { if (confirm("Xóa preset " + wed.preset.slice(1) + "?")) { dropCap(wed.preset); delete custom[wed.preset.slice(1)]; wed.preset = "studio"; saveSettings(); panel(); } }));
}
function askCost(n, perEdit, reads, samples) {
  return confirm("Gửi " + n + " ảnh" + (samples ? " cùng " + samples + " ảnh mẫu" : "") + " đến OpenLux bằng khóa của bạn?\n\nTối thiểu " + n * perEdit + " lượt vẽ" + (reads ? " và " + reads + " lượt đọc ảnh" : "") + ". Có thể phát sinh phí.");
}
const willRead = (list, o) => (qaMode === "ai" && !o.raw ? list.length : 0) + (o.read === "tat" || o.raw ? 0 : list.filter((p) => (o.spot ? !zoneEdited(p, o.spot) : needRead(p, o.read))).length);
const readBefore = (list, o) => (o.read === "tat" || o.raw || o.spot ? 0 : list.filter((p) => !needRead(p, o.read)).length);
function wedRun(list) {
  if (!current()) return msg("Hãy mở ảnh trước");
  if (!list.length) return msg("Không còn ảnh chưa làm. Chọn ảnh bằng Ctrl hoặc Shift để làm lại.");
  if (!needKey(readMode !== "tat")) return;
  const s = wed.preset[0] === "@" ? [wed.preset.slice(1), "", custom[wed.preset.slice(1)]] : WED[wed.preset];
  const o = { title: s[0], want: s[2] + (wed.extra?.trim() && wed.extra !== s[2] ? "\nYêu cầu thêm, ưu tiên cao nhất: " + wed.extra.trim() : ""), rules: wed.scen ? scenarioRules() : "", model: $("modelId").value.trim(), grade: $("grade").value, res: 2048, samples: [], read: readMode, finish: +wed.size, engine: wed.engine, face: wed.face, zone: faceZone, light: faceLight, force: faceForce, keepZones: [...wed.keepz], clean: autoClean, gu: wed.gu && gus[wed.gu - 1] ? { g: gus[wed.gu - 1], k: guForce } : null };
  if (!askCost(list.length, 1, willRead(list, o), 0, readBefore(list, o))) return;
  for (const p of list) enqueue(p, s[0], (j, st) => editJob(j, st, p, o)).edit = true;
}
// ---- Bảng chung ----
const panelOld = window.panel;
window.panel = function () {
  panelOld();
  if (mode === 10) weddingPanel();
  else if (mode >= 3) {
    $("faceKeep")?.closest("label").remove(); $("lace")?.closest("label").remove();
    const first = tools.querySelector(".gold"), text = $("promptText");
    const extra = toolBlock(), shelf = tools.querySelector(".lookShelf");
    if (extra.length) shelf ? shelf.after(...extra) : tools.prepend(...extra);
    if (mode !== 14) text.after(picker("AI đọc ảnh trước khi sửa", Object.entries(READS), readMode, (v) => { readMode = v; savePrefs(); }), btn("Đọc thử, xem và sửa ghi chú", readNow));
    if (mode === 3 || mode === 13) text.after(picker("Khung ảnh", [["0", "Giữ khung"], [String(2 / 3), "Mở ra 2:3"], ["0.75", "Mở ra 3:4"], ["0.8", "Mở ra 4:5"], ["1", "Mở ra 1:1"], ["1.5", "Mở ra 3:2"], [String(4 / 3), "Mở ra 4:3"], [String(16 / 9), "Mở ra 16:9"]], frameRatio, (v) => (frameRatio = v)));
    if (mode === 4 || mode === 8) $("refText")?.after(btn("Cân màu theo ảnh mẫu", () => (refs[0] ? matchColor(refs[0], false) : msg("Chọn ảnh tham chiếu trước"))));
    first?.before(afterBlock());
    if (mode !== 14) first?.before(cleanTick());
    $("finishSize")?.add(new Option("6K", "6144"), 2);
    if ($("finishSize")) $("finishSize").value = finish;
    $("brush")?.append(picker("Cách sửa vùng", [["yeucau", "Theo yêu cầu"], ["phucche", "Phục chế một nút"], ["dep", "Làm đẹp mặt, da, tóc"]], regionMode, (v) => (regionMode = v)), tick("Sửa riêng từng vùng rời nhau", splitZones, (v) => (splitZones = v), "Mỗi vùng được cắt sát và gửi riêng ở độ phân giải cao. Tốn một lượt vẽ cho mỗi vùng."));
    if (current()?.lastPrompt) tools.append(btn("Xem lệnh đã gửi AI", () => { popup("Lệnh đã gửi", '<textarea id="sentText" readonly style="height:360px"></textarea><button id="copySent">Chép</button>'); $("sentText").value = current().lastPrompt; $("copySent").onclick = () => navigator.clipboard.writeText($("sentText").value).then(() => ($("copySent").textContent = "Đã chép")); }));
  }
  gradePanel();
};
const thumbsOld = window.refThumbs;
window.refThumbs = function () {
  thumbsOld();
  for (const f of syncRefs) { const i = document.createElement("input"); i.placeholder = f.name + ": là thứ gì? (giày, hoa, phông…)"; i.value = syncNote.get(f) || ""; i.oninput = () => syncNote.set(f, i.value); $("refText")?.append(i); }
};
window.aiRun = function (list) {
  if (!current()) return msg("Hãy mở ảnh trước");
  if (mode === 10) return wedRun(list);
  if (!list.length) return msg("Không có ảnh phù hợp");
  const raw = mode === 14, local = $("region").checked, k = pickd[mode] || {};
  if (!needKey(!raw && readMode !== "tat")) return;
  if (local && (!marked || list.length !== 1 || list[0] !== current())) return msg("Tô vùng và chạy riêng ảnh đang xem");
  if (keepSet.has("vung") && !marked) return msg("Đang bật giữ Vùng đang tô nhưng chưa tô vùng nào");
  if (mode === 12 || +frameRatio) if (local) return msg("Mở rộng khung không dùng cùng vùng chọn");
  const regionText = local ? { yeucau: "", phucche: "Phục chế vùng được chọn: sửa lỗi giải phẫu, vải, tóc và chi tiết hỏng, khớp ánh sáng và độ nét với xung quanh.", dep: "Làm đẹp tự nhiên vùng được chọn: da đều màu còn lỗ chân lông, tóc gọn, mắt và môi rõ, không đổi nét mặt." }[regionMode] : "";
  const flip = (mode === 4 || mode === 8) && k.latmau, files = [...refs, ...styleRefs, ...syncRefs];
  const note = [refs.length && refs.length + " ảnh tham chiếu", styleRefs.length && styleRefs.length + " ảnh gu, chỉ lấy màu và ánh sáng", syncRefs.length && syncRefs.length + " ảnh đồng bộ của cùng bộ ảnh, giữ giống về: " + syncRefs.map((f) => syncNote.get(f) || "bối cảnh").join(", ")].filter(Boolean);
  // Người mẫu trong ảnh mẫu được che trước khi gửi: "all" cả người, "dau" chỉ đầu tóc vì còn cần xem trang phục
  const hideRef = freePose({ rules: toolRules() }) || mode === 5 || mode === 13 || (mode === 6 && k.viec === "voan") || ((mode === 4 || mode === 8) && k.voan) ? "" : mode === 3 || mode === 6 || ((mode === 4 || mode === 8) && (k.trangphuc || k.tone === "Theo ảnh mẫu")) || (mode === 9 && k.tp) ? "dau" : "all";
  const o = {
    hide: [...refs.map((f) => wearHide(f) ?? hideRef), ...styleRefs.map(() => "all"), ...syncRefs.map(() => "")],
    backdrop: !local && mode === 8 ? sceneUse() : null,
    title: modes[mode], raw, scene: !local && [4, 7, 8].includes(mode), newWear: !local && (((mode === 4 || mode === 8) && !!k.trangphuc) || (mode === 3 && fitAny())), want: raw ? prompts[14] : [regionText, regionMode === "yeucau" || !local ? prompts[mode] : ""].filter(Boolean).join("\n"),
    rules: [toolRules(), scenarioRules()].filter(Boolean).join("\n"),
    refNote: note.length ? "Các ảnh sau ảnh chính theo thứ tự: " + note.join("; ") + ". Không chép người, chữ hay logo từ các ảnh này." + (refs.some((f) => wearRefs.has(f)) ? " Riêng ảnh bộ đồ thì giữ đúng chữ và hình in trên vải." : "") : "",
    model: $("modelId").value.trim(), grade: $("grade").value, res: +res, samples: [], read: raw ? "tat" : readMode,
    pad: mode === 12 ? +$("padSize").value : 0, ratio: mode === 3 || mode === 13 ? +frameRatio : 0,
    mask: local ? softened(+$("feather").value) : null, spot: local ? zoneKey() : null, clean: !raw && autoClean, split: local && splitZones,
    auto: local ? "" : mode === 5 ? (k.viec === "da" ? k.vungda : k.viec === "makeup" ? "mat" : k.viec === "toc" ? "toc" : "") : "",
    only: local ? "" : mode === 6 && k.viec === "vay" && k.chi ? "vay" : mode === 6 && k.viec === "voan" && k.chivoan ? "voan" : mode === 5 && k.viec === "kieutoc" ? "toc" : mode === 3 && fiveDress() ? fitZone() : "", oldVeil: !!k.voancu,
    softOnly: mode === 5 && !local, strength: +$("strength").value / 100, finish: +finish, engine: $("postModel")?.value ?? held.postModel,
    lightOnly: ((mode === SM && netOn()) || (mode === 3 && fiveNet())) && !local, face: mode === SM ? !netOn() : keep && !(mode === 3 && fiveNet()), zone: faceZone, light: faceLight, force: faceForce, keepZones: [...keepSet].filter((z) => !(((mode === 3 && fitAny()) || (!local && (mode === 4 || mode === 8) && k.trangphuc)) && ["ren", "khop", "hoatai", "vuongmien"].includes(z))), keepMask: marked ? blurMask(scalePic(mask), 3) : null,
  };
  o.dress = o.newWear && refs.some((f) => wearRefs.has(f)); // có ảnh cả bộ đồ: thay luôn trang sức
  const now = mode === 8 && !local ? lookLive() : null; if (now && !lookNow.plain) o.want = lookTrim(o.want, now.prompt, o.dress); if (now && lookNow.plain && !lookNow.scene) o.scene = false; // chỉ thay đồ: giữ phông ảnh gốc
  const wornPicIn = o.dress && wornRefs.get(refs.find((f) => wearRefs.has(f)));
  if (!askCost(list.length, 1, willRead(list, o), files.length + (o.dress ? 1 : 0) + (wornPicIn ? 1 : 0), readBefore(list, o))) return;
  const prep = (async () => { for (const f of files) { let c = limit(await decode(await read(f)), 1536); if (flip && refs.includes(f)) { const z = make(c.width, c.height), g = ctx(z); g.translate(z.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); c = z; } o.samples.push(await toBlob(c, "image/jpeg")); }
    if (o.dress) try { const c = smallWear(asCanvas(await decode(await read(refs.find((f) => wearRefs.has(f)))))); if (c) { o.samples.push(await toBlob(c, "image/jpeg")); o.hide.push(""); o.refNote += " Ảnh tham chiếu thứ " + o.samples.length + " là ảnh phóng to các phụ kiện nhỏ của chính bộ đồ đó, dùng để vẽ đúng chi tiết, không phải món thêm."; } } catch (e) { console.warn(e); }
    if (wornPicIn) try { const [c, cut] = await wornBody(asCanvas(await decode(await read(wornPicIn)))); o.samples.push(await toBlob(limit(c, 1536), "image/jpeg")); o.hide.push(cut ? "" : "dau"); o.refNote += " Ảnh tham chiếu thứ " + o.samples.length + " là người khác đang mặc bộ đồ này. BẮT BUỘC theo ảnh đó về cách đồ nằm trên người: độ bó hay rộng ở eo, hông, đùi, ngực, tay, cạp cao hay thấp, gấu dừng ở đâu trên đùi hoặc chân, nếp căng và nếp nhăn. Quần trong ảnh đó bó sát thì ở đây cũng bó sát đùi, không loe, không rộng. Không lấy từ ảnh đó: người, da, tóc, dáng, phông, ánh sáng và món nào không có trong ảnh bộ đồ."; } catch (e) { console.warn(e); } })();
  prep.catch(() => {});
  for (const p of list) enqueue(p, o.title, async (j, st) => { await prep; await editJob(j, st, p, o); }).edit = !o.raw && !o.spot && o.read !== "tat";
};
