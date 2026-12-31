"use strict";
// Synhon · Tủ đồ chung (tách từ ảnh tải lên) và sửa từng món đồ ngay trên ảnh, nằm trong mục Trang phục của tab Sửa
// Món: [tên, là quần áo, nằm trên tóc]
const FITS = { "Áo": [1, 0], "Váy": [1, 0], "Quần": [1, 0], "Áo khoác, vest": [1, 0], "Cổ áo": [1, 0], "Tay áo": [1, 0], "Eo, thắt lưng": [1, 0], "Giày": [0, 0], "Trang sức": [0, 0], "Khăn voan": [0, 1], "Mũ, cài tóc": [0, 1], "Túi": [0, 0], "Món khác": [1, 1] };
const FITDO = {
  mau: ["Đổi màu", "Tên màu, ví dụ: đỏ đô", (t) => "đổi sang màu " + t + ". Chỉ đổi màu vải, giữ nguyên kiểu, chất vải, ren, họa tiết, nếp gấp, độ bóng và độ đậm nhạt của nếp"],
  kieu: ["Đổi kiểu", "Ví dụ: cổ vuông, dáng chữ A", (t) => "đổi kiểu thành " + t + ". Giữ màu và chất vải nếu yêu cầu này không nhắc tới"],
  vai: ["Đổi chất vải", "Ví dụ: lụa satin bóng nhẹ", (t) => "đổi chất vải thành " + t + ". Giữ kiểu dáng, độ dài và màu nếu yêu cầu này không nhắc tới"],
  hoa: ["Đổi họa tiết", "Ví dụ: thêu hoa sen nhỏ ở tà", (t) => "đổi họa tiết thành " + t + ". Họa tiết đi theo nếp vải, giữ kiểu dáng và độ dài"],
  dai: ["Dài, ngắn", "Ví dụ: dài chạm đất, tay lửng", (t) => "chỉnh độ dài: " + t + ". Giữ kiểu, màu, chất vải và họa tiết"],
  them: ["Thêm món này", "Tả món cần thêm", (t) => "thêm vào, đeo hoặc mặc đúng chỗ, mỗi món một chiếc: " + t],
  bo: ["Bỏ món này", "Ghi rõ món nào nếu có nhiều", (t) => "bỏ hẳn" + (t ? " (" + t + ")" : "") + ", chỗ đó hiện lại tự nhiên lớp đồ hoặc tóc bên dưới. Người vẫn mặc kín đáo như cũ"],
  theo: ["Theo bộ đồ", "Ghi rõ món nào nếu có nhiều", (t) => "thay bằng đúng món tương ứng trong ảnh bộ đồ" + (t ? " (" + t + ")" : "") + ": đúng kiểu, màu, chất vải, họa tiết, độ dài"],
};
const FITBLANK = ["bo", "theo"], NOCUT = ["Áo", "Váy", "Quần", "Cổ áo", "Tay áo"]; // quần áo chính thì chỉ đổi, không bỏ
const FITCOL = [["#ffffff", "trắng"], ["#f4ead8", "trắng ngà"], ["#e8d3b0", "be"], ["#d9b36c", "vàng ánh kim"], ["#f2c230", "vàng tươi"], ["#e9772b", "cam"], ["#f4b8c4", "hồng phấn"], ["#d8527c", "hồng sen"], ["#c81e2b", "đỏ tươi"], ["#741425", "đỏ đô"], ["#b9a3d6", "tím nhạt"], ["#a9cbe8", "xanh da trời nhạt"], ["#1f3f77", "xanh navy"], ["#1f6b4a", "xanh ngọc lục bảo"], ["#a9bd98", "xanh lá xám"], ["#7a4a2c", "nâu"], ["#9a9a9a", "xám"], ["#161616", "đen"]];
const fitRows = [], fitOwn = new WeakSet(); let fitId = 0, fitList = [], fitNow = null, fitBusy = 0, fitTurn = 0; // fitNow: { key, name, file }
const rowOK = (r) => r.text.trim() || FITBLANK.includes(r.act);
const fitUse = () => fitRows.filter((r) => rowOK(r) && (r.act !== "theo" || fitNow));
// Có dòng "Theo bộ đồ" thì chỉ lấy món đó, không có thì mặc cả bộ
const fitWhole = () => !!fitNow && !fitUse().some((r) => r.act === "theo");
const fitAny = () => !!fitNow || fitUse().length > 0;
function fitText() {
  const L = fitUse(); if (!L.length && !fitNow) return "";
  const head = !fitNow ? "" : fitWhole() ? "Ảnh bày bộ đồ gửi kèm là bộ cần mặc. Thay toàn bộ quần áo và phụ kiện của khách bằng đúng từng món trong ảnh đó: đúng kiểu, màu, chất vải, họa tiết, cổ áo, tay áo, độ dài, đủ món, mỗi món một chiếc, đeo đúng chỗ, không thêm món nào ngoài ảnh đó. Không chép nền, cách bày đồ hay người mặc." : "Ảnh bày bộ đồ gửi kèm chỉ để lấy đúng món được nhắc dưới đây, các món khác trong ảnh đó bỏ qua.";
  const rows = L.map((r) => "- " + r.mon + ": " + FITDO[r.act][2](r.text.trim()) + ".");
  return [head, rows.length && (fitWhole() ? "Sau khi mặc bộ đó thì sửa thêm:" : "Sửa đúng các món sau, món không nhắc tới giữ y nguyên kiểu, màu, chất vải và chi tiết:"), ...rows, "Đồ sau khi sửa phải thật như có sẵn lúc chụp: ôm đúng dáng người, nếp gấp theo dáng, bóng đổ cùng hướng sáng, tay và tóc đang che ở đâu thì vẫn che ở đó. Giữ nguyên mặt, kiểu tóc, tư thế, tay, tỉ lệ cơ thể và khung hình."].filter(Boolean).join("\n");
}
// Vùng lấy từ ảnh AI: "ao" gồm mọi quần áo, "dau" được đụng tới đồ cài trên tóc
const fitZone = () => { if (!fitAny()) return "vay"; const L = fitUse(), w = fitWhole() || five.do.trim(); return "mon" + (w || L.some((r) => FITS[r.mon][0]) ? "-ao" : "") + (fitWhole() || L.some((r) => FITS[r.mon][1]) ? "-dau" : ""); };
const fitClear = () => { fitRows.length = 0; fitNow = null; fitTurn++; };
// ---- Tách đồ từ ảnh tải lên, dùng chung cho Phong cách và Tủ đồ ----
async function wornIn(im) {
  const c = asCanvas(limit(im, 1280)); try { if ((await meshAll(c)).some((f) => f.w > c.width * 0.03)) return true; } catch {}
  try { const a = alphaOf(await segment(c, "skin"), 160, 160); let n = 0; for (const v of a) if (v > 127) n++; return n > a.length * 0.01; } catch { return false; }
}
// Trả về ảnh và cách lưu: "ngoai" là phải nhờ AI tách, "tai" là dùng nguyên ảnh. null: thôi
async function fitRead(f, force, say) {
  say("Đang xem ảnh…"); const im = asCanvas(limit(await decode(await read(f)), 2560));
  if (!(await notSheet(im))) { say(force ? "Ảnh này đã là đồ bày trên nền trắng nên dùng luôn, không tốn lượt vẽ" : ""); return { im, how: "tai" }; }
  const how = force || ((await wornIn(im)) && confirm("Ảnh này có người mặc. Bấm OK để AI tách riêng bộ đồ, một lượt vẽ" + splitCost() + ". Bấm Hủy để dùng nguyên ảnh.")) ? "ngoai" : "tai"; say("");
  return how === "ngoai" && !needKey(false) ? null : { im, how };
}
const fitJpg = (im) => scalePic(limit(im, 1280)).toDataURL("image/jpeg", 0.9), fitName = (f, how, list) => { const b = how === "ngoai" ? "Đồ từ ảnh" : f.name.replace(/\.[^.]+$/, "") || "Đồ tải lên", used = new Set(list.map((x) => x.name)); let n = 1; while (used.has(b + (n > 1 ? " " + n : ""))) n++; return b + (n > 1 ? " " + n : ""); };
// Nút chọn tệp: force là bấm "Tách đồ từ ảnh tải lên"
function fitPicker(label, force, run) {
  const up = document.createElement("input"), b = btn(label, () => up.click()); up.type = "file"; up.accept = "image/jpeg,image/png,image/webp"; up.hidden = true; up.onchange = () => { const f = up.files[0]; up.value = ""; if (f) run(f, force); }; b.append(up); up.onclick = (e) => e.stopPropagation(); return b;
}
// ---- Sửa ảnh bộ đồ bằng lời: thêm đồng hồ, bỏ túi, đổi màu ----
const SHEETASK = (t) => "TASK: edit the attached flat-lay product sheet (clothes and accessories laid on pure white). Apply only this request, written in Vietnamese by the user: \"" + t + "\".\n\nEverything the request does not mention must stay exactly as it is: same items, same position, same size, same colour, fabric, prints, lettering and detail. Do not rearrange, zoom, crop or redraw the sheet. A new item goes in an empty white gap, does not touch or overlap other items, one piece only (a pair for shoes or earrings), scaled down if the gap is small, shot from the same angle with the same soft studio light, real product photo. If an item is removed, leave clean pure white there. No person, no face, no hands, no mannequin, no text, no label, no border.";
// Chỉ lấy của AI đúng món đã đổi, món khác giữ nguyên điểm ảnh cũ. whole: AI bày lại cả tấm nên phải dùng nguyên ảnh AI
async function sheetMix(src, pic) {
  const W = src.width, H = src.height, q = 900 / Math.max(W, H), w = Math.round(W * q), h = Math.round(H * q), N = w * h, ai = await settle(stretch(pic, W, H), src, "hinh"), A = pixels(stretch(src, w, h)), B = pixels(stretch(ai, w, h));
  // Cân trắng nền theo tấm cũ để chỗ ghép không lộ
  const white = (d, c) => { const v = []; for (let i = 0; i < N; i += 5) if (Math.min(A[4 * i], A[4 * i + 1], A[4 * i + 2]) > 235 && Math.min(B[4 * i], B[4 * i + 1], B[4 * i + 2]) > 225) v.push(d[4 * i + c]); return v.length ? v.sort((x, y) => x - y)[v.length >> 1] : 255; }, paper = [0, 1, 2].map((c) => white(A, c)), gain = paper.map((v, c) => v / white(B, c));
  const raw = new Float32Array(N), blank = new Float32Array(N); for (let i = 0; i < N; i++) { let m = 0; for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(A[4 * i + c] - Math.min(255, B[4 * i + c] * gain[c]))); raw[i] = m; blank[i] = Math.min(A[4 * i], A[4 * i + 1], A[4 * i + 2]) > 236 ? 1 : 0; }
  const dif = floatBlur(raw, w, h, 0.004), room = floatBlur(blank, w, h, 0.004), bin = new Uint8Array(N); for (let i = 0; i < N; i++) if (dif[i] > (room[i] > 0.95 ? 7 : 20)) bin[i] = 255;
  const { list, id } = await fx("parts", { mask: bin, w, h }), sum = new Map(); for (let i = 0; i < N; i++) if (bin[i]) { const s = sum.get(id[i]) || { hit: 0, free: 0 }; s.hit += dif[i]; s.free += room[i] > 0.95; sum.set(id[i], s); }
  const top = Math.max(0, ...[...sum.values()].map((s) => s.hit)), keep = new Set(list.filter((p) => { const s = sum.get(p.id); return s && p.area > N * 0.00012 && s.hit > top * (s.free > p.area * 0.6 ? 0.02 : 0.12); }).map((p) => p.id));
  if (!keep.size || top < N * 0.004) return { none: true };
  const on = Float32Array.from(id, (v, i) => (bin[i] && keep.has(v) ? 1 : 0)), ink = blank.reduce((n, v) => n + 1 - v, 0), hit = on.reduce((n, v, i) => n + (v && !blank[i]), 0), wide = floatBlur(on, w, h, 0.007), m = make(w, h), d = ctx(m).createImageData(w, h);
  // Hơn nửa số đồ cũ bị đổi: AI bày lại cả tấm, vá từng mảnh sẽ rách hình
  const whole = hit > ink * 0.5; for (let i = 0; i < N; i++) d.data[4 * i + 3] = whole ? 255 : 255 * sat((wide[i] - 0.03) * 7); ctx(m).putImageData(d, 0, 0);
  const out = stretch(src, W, H), g = ctx(out), im = g.getImageData(0, 0, W, H), z = pixels(ai), M = pixels(stretch(m, W, H)); for (let i = 0; i < z.length; i += 4) { const a = M[i + 3] / 255; if (!a) continue; const v = [0, 1, 2].map((c) => Math.min(255, z[i + c] * gain[c])), t = sat((Math.min(...v) - 240) / 8); for (let c = 0; c < 3; c++) im.data[i + c] = im.data[i + c] * (1 - a) + (v[c] + (paper[c] - v[c]) * t) * a; }
  g.putImageData(im, 0, 0); return { pic: out, whole };
}
async function sheetPaint(url, t, signal) {
  // Đưa về một trong ba khổ AI vẽ được, thiếu bao nhiêu thêm trắng bấy nhiêu
  const m = asCanvas(await decode(url)), r = m.width / m.height, R = [1, 1.5, 1 / 1.5].reduce((p, q) => (Math.abs(Math.log(q / r)) < Math.abs(Math.log(p / r)) ? q : p)), near = Math.abs(r / R - 1) < 0.01, W = near ? m.width : Math.round(Math.max(m.width, m.height * R)), H = near ? m.height : Math.round(W / R), c = make(W, H), g = ctx(c);
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(m, ((W - m.width) / 2) | 0, ((H - m.height) / 2) | 0);
  const pic = asCanvas(await paintAI(c, { model: imageModel(8), grade: $("grade").value, res: +res || 2048, prompt: SHEETASK(t), samples: [], free: true, raw: true, rules: "" }, signal || AbortSignal.timeout(360000))), bad = await notSheet(pic);
  if (bad) throw Error("AI trả về " + bad + " nên app không lưu. Bấm sửa lại"); const o = await sheetMix(c, pic); if (o.none) throw Error("AI trả ảnh y như cũ. Tả rõ hơn món cần sửa rồi thử lại");
  return { img: asCanvas(limit(o.pic, 1536)).toDataURL("image/jpeg", 0.93), whole: o.whole };
}
const sheetBox = document.createElement("dialog"); sheetBox.className = "sheetBox"; document.body.append(sheetBox); let sheetNow = null, sheetJobs = 0; // sheetNow: { key, x, a }
const sheetBtn = (key, x, a) => iconBtn("pencil", "Sửa bộ đồ " + x.name, () => sheetOpen(key, x, a), "wed");
// Gắn ảnh có người mặc vào bộ đã lưu, để AI biết đồ ôm hay rộng, gấu tới đâu
function wornRow(key, x, a, say) {
  const box = document.createElement("div"), t = document.createElement("small"); box.className = "wornRow"; if (x.mac) { const im = new Image(); im.src = "mau/" + key + "-mac.jpg?" + x.mac; im.alt = "Ảnh lúc mặc"; box.append(im); }
  t.textContent = x.mac ? "Đồ sẽ ôm và dài đúng như ảnh lúc mặc này." : x.src === "tach" ? "Độ ôm đang theo ảnh mẫu của phong cách. Có ảnh khác thì gắn vào đây." : "Chưa có ảnh lúc mặc. Gắn ảnh gốc có người mặc để đồ ôm đúng như thật, không tốn lượt vẽ.";
  box.append(t, fitPicker(x.mac ? "Đổi ảnh lúc mặc" : "Gắn ảnh lúc mặc", false, async (f) => { try { say("Đang gắn ảnh…"); const mac = fitJpg(await decode(await read(f))), r = await fetch("mau/" + key.split("/")[0] + "/mac", { method: "POST", body: JSON.stringify({ look: a?.id, id: x.id, mac }) }); if (!r.ok) throw Error("bấm Cập nhật rồi thử lại"); const list = await r.json(), y = list.find((v) => v.id === x.id); if (a) for (const l of new Set([...collection, activeLook])) { if (l?.id === a.id) l.outfits = list; } if (!a) fitList = list; if (a && lookLive()?.id === a.id && pickOf(a) === x.id) await wearSync(a.id); if (fitNow?.key === key) await fitWear(key, y); if (sheetBox.open && sheetNow?.key === key) sheetOpen(key, y, a, "", "Đã gắn ảnh lúc mặc."); } catch (e) { say("Chưa gắn được ảnh: " + e.message); } })); return box;
}
// key: "do/mã" là đồ của phong cách a, "tu/mã" là tủ đồ chung
function sheetOpen(key, x, a, text = "", note = "") {
  const me = (sheetNow = { key, x, a }), im = new Image(), t = document.createElement("textarea"), n = document.createElement("small"), go = btn("Sửa bộ đồ" + splitCost(), () => run()), head = document.createElement("div"), end = document.createElement("div"); im.src = "mau/" + key + ".jpg"; im.alt = x.name; head.className = "sbh"; end.className = "row"; n.textContent = note || "Mỗi lần sửa lưu thành một bộ mới, bộ cũ vẫn còn.";
  t.value = text; t.rows = 2; t.maxLength = 400; t.placeholder = "Ví dụ: thêm cái đồng hồ dây da nâu"; t.setAttribute("aria-label", "Muốn sửa gì ở bộ đồ này"); t.oninput = () => { go.disabled = !t.value.trim(); }; t.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!go.disabled) run(); } if (e.key === "Escape") sheetBox.close(); };
  const run = async () => {
    const ask = t.value.trim(), full = () => (a ? (a.outfits?.length || 0) >= 12 && "Mỗi phong cách giữ tối đa 12 bộ đồ, xóa bớt rồi sửa" : fitList.length >= 60 && "Tủ đồ đã đủ 60 bộ, xóa bớt rồi sửa"); if (!ask) return; if (full()) return void (n.textContent = full()); if (!needKey(false)) return;
    go.disabled = t.disabled = true; go.textContent = "Đang sửa…"; n.textContent = "Đóng cửa sổ này vẫn chạy tiếp, xong app sẽ báo."; sheetJobs++;
    try {
      const r = await sheetPaint("mau/" + key + ".jpg", ask), list = a ? a.outfits || [] : fitList, used = new Set(list.map((v) => v.name)), base = ask[0].toUpperCase() + ask.slice(1, 40), d = { img: r.img, src: x.src, name: base, from: x.id }; for (let i = 2; used.has(d.name); i++) d.name = base + " " + i;
      const y = (a ? await putFit(a.id, d) : await fitPut(d)).at(-1), k = (a ? "do/" : "tu/") + y.id;
      if (a) { if (pickOf(a) === x.id || fitShown(a.id)) { setPick(a, y.id); if (fitShown(a.id)) selectLook(activeLook); wearSync(a.id); } else wearDraw(a.id); }
      if (fitNow?.key === key || (!a && mode === 3)) await fitWear(k, y); else fitDraw();
      const say = "Đã lưu bộ mới: " + y.name + (r.whole ? ". AI bày lại cả tấm, bạn xem kỹ các món cũ" : ""); if (sheetNow === me && sheetBox.open) sheetOpen(k, y, a, "", say); else msg(say);
    } catch (e) { const bad = "Chưa sửa được: " + e.message; if (sheetNow === me && sheetBox.open) { n.textContent = bad; go.disabled = t.disabled = false; go.textContent = "Sửa bộ đồ" + splitCost(); } else msg(bad); } finally { sheetJobs--; }
  };
  const add = (v, all) => btn(v, () => { if (t.disabled) return; const o = t.value.trim(); t.value = all ? (o ? o + ", " + v[0].toLowerCase() + v.slice(1) : v) : (o ? o + ", " : "") + v.replace("…", " "); t.oninput(); t.focus(); });
  head.append(Object.assign(document.createElement("b"), { textContent: x.name }), iconBtn("x", "Đóng", () => sheetBox.close())); end.append(go); t.oninput();
  sheetBox.replaceChildren(head, im, chipsRow(add("Thêm đồng hồ", true), add("Thêm kính râm", true), add("Thêm khuyên tai", true), add("Thêm túi xách", true), add("Thêm mũ", true), add("Bỏ…"), add("Đổi màu…")), t, n, end, wornRow(key, x, a, (v) => (n.textContent = v))); if (!sheetBox.open) sheetBox.showModal(); t.focus();
}
// ---- Tủ đồ ----
async function fitLoad() { try { const r = await fetch("mau/tu"); fitList = r.ok ? await r.json() : []; } catch { fitList = []; } fitDraw(); }
async function fitPut(d) { const r = await fetch("mau/tu" + (d.img ? "" : "/xoa"), { method: "POST", body: JSON.stringify(d) }); if (!r.ok) throw Error(!d.img ? "Không xóa được bộ đồ" : r.status === 400 ? "Tủ đồ đã đủ 60 bộ, xóa bớt rồi thêm" : "Không lưu được bộ đồ. Bấm Cập nhật hoặc mở lại app rồi thử lại"); return (fitList = await r.json()); }
async function fitTake(f, force) {
  if (fitList.length >= 60) return msg("Tủ đồ đã đủ 60 bộ, xóa bớt rồi thêm");
  let on = false, mac; const turn = fitTurn;
  try {
    const got = await fitRead(f, force, msg); if (!got) return; let img;
    if (got.how === "ngoai") { on = true; fitBusy++; fitDraw(); msg("AI đang tách bộ đồ, bạn cứ làm việc khác"); mac = fitJpg(got.im); img = await cutFit(got.im); } else img = fitJpg(got.im);
    const x = (await fitPut({ img, mac, src: got.how, name: fitName(f, got.how, fitList) })).at(-1); if (turn === fitTurn) await fitWear("tu/" + x.id, x); msg("Đã thêm " + x.name + " vào tủ đồ");
  } catch (e) { msg("Chưa thêm được bộ đồ: " + e.message); } finally { if (on) fitBusy--; fitDraw(); }
}
async function fitWear(key, x) {
  const turn = ++fitTurn; if (!key) { fitNow = null; return fitDraw(); }
  try { const r = await fetch("mau/" + key + ".jpg"); if (!r.ok) throw Error("Không đọc được ảnh bộ đồ"); const file = new File([await r.blob()], x.name + ".jpg", { type: "image/jpeg" }); if (turn !== fitTurn) return; wearRefs.set(file, x.src); wornRefs.set(file, await wornPic(key, x, collection.find((a) => "do/" + x.id === key && a.outfits?.some((v) => v.id === x.id)))); if (turn !== fitTurn) return; fitOwn.add(file); fitNow = { key, name: x.name, file }; } catch (e) { msg(e.message); }
  fitDraw();
}
// ---- Trong mục Trang phục ----
let fitTell = () => {};
const fitDraw = () => { const old = tools?.querySelector(".fitBox"); if (old) old.replaceWith(fitBox(fitTell)); };
function fitBox(tell) {
  fitTell = tell; const box = document.createElement("div"), lines = document.createElement("div"), rail = document.createElement("div"), row = document.createElement("div"), note = document.createElement("small"), h = (t) => Object.assign(document.createElement("b"), { textContent: t }); box.className = "fitBox"; lines.className = "fitRows"; rail.className = "wrail"; row.className = "row"; box.onclick = (e) => e.stopPropagation();
  const say = () => { const miss = fitRows.some((r) => r.act === "theo") && !fitNow; note.textContent = miss ? "Chọn một bộ đồ bên dưới để lấy món" : fitNow ? (fitWhole() ? "Sẽ mặc cả bộ " + fitNow.name + ". Chỉ muốn lấy một món thì thêm món đó rồi chọn Theo bộ đồ" : "Chỉ lấy món đã chọn từ bộ " + fitNow.name) : ""; note.hidden = !note.textContent; tell(); };
  const draw = () => lines.replaceChildren(...fitRows.map(line)), put = (e) => { draw(); say(); if (e) lines.querySelector('input[data-f="' + e + '"]')?.focus({ preventScroll: true }); };
  const line = (r) => {
    const d = document.createElement("div"), top = document.createElement("div"), a = document.createElement("select"), t = document.createElement("input"), n = h(r.mon), sw = document.createElement("div"); d.className = "fitRow"; top.className = "ft"; sw.className = "fsw";
    for (const [k, v] of Object.entries(FITDO)) if (k !== "bo" || !NOCUT.includes(r.mon)) a.add(new Option(v[0], k)); a.value = r.act; a.setAttribute("aria-label", "Sửa gì ở " + r.mon); a.onchange = () => { r.act = a.value; put(FITBLANK.includes(r.act) ? 0 : r.id); };
    t.value = r.text; t.dataset.f = r.id; t.placeholder = FITDO[r.act][1]; t.maxLength = 400; t.setAttribute("aria-label", FITDO[r.act][0] + " " + r.mon); t.oninput = () => { r.text = t.value; for (const b of sw.children) b.classList?.toggle("on", b.dataset.c === t.value); say(); };
    top.append(n, a, iconBtn("trash-2", "Bỏ dòng " + r.mon, () => { fitRows.splice(fitRows.indexOf(r), 1); put(); })); d.append(top, t);
    if (r.act === "mau") {
      for (const [c, name] of FITCOL) { const b = btn("", () => { t.value = name; t.oninput(); }); b.style.background = c; b.title = name; b.dataset.c = name; b.setAttribute("aria-label", "Màu " + name); b.classList.toggle("on", name === r.text); sw.append(b); }
      const own = document.createElement("input"); own.type = "color"; own.value = /#[0-9a-f]{6}/i.exec(r.text)?.[0] || "#c81e2b"; own.title = "Màu tự chọn"; own.setAttribute("aria-label", own.title); own.oninput = () => { t.value = nearCol(own.value) + " (mã màu " + own.value + ")"; t.oninput(); }; sw.append(own); d.append(sw);
    }
    return d;
  };
  const card = (key, name, x, mine, a) => {
    const d = document.createElement("div"), b = btn("", () => fitWear(key, x)), s = document.createElement("span"), on = (fitNow?.key || "") === key; d.className = x ? "wt fit" : "wt"; b.setAttribute("aria-pressed", on); b.classList.toggle("on", on); s.textContent = b.title = name;
    if (x) { const im = new Image(); im.src = "mau/" + key + ".jpg"; im.alt = ""; im.loading = "lazy"; b.append(im); } else { const i = document.createElement("i"); i.innerHTML = ic("user-round"); b.append(i); } b.append(s); d.append(b);
    if (mine) d.append(iconBtn("trash-2", "Xóa bộ đồ " + name, async () => { if (!confirm('Xóa bộ đồ "' + name + '" khỏi tủ đồ?')) return; try { await fitPut({ id: x.id }); if (fitNow?.key === key) { fitNow = null; fitTurn++; } fitDraw(); } catch (e) { msg(e.message); } })); if (x) d.append(sheetBtn(key, x, a)); return d;
  };
  rail.append(card("", "Giữ đồ khách"), ...fitList.toReversed().map((x) => card("tu/" + x.id, x.name, x, true)), ...collection.flatMap((a) => (a.outfits || []).map((x) => card("do/" + x.id, a.title + " · " + x.name, x, false, a))));
  setTimeout(() => { const e = rail.querySelector(".on"); if (e) rail.scrollLeft = e.parentElement.offsetLeft - rail.offsetLeft - 90; });
  const cut = fitPicker(fitBusy ? "Đang tách đồ…" : "Tách đồ từ ảnh tải lên" + splitCost(), true, fitTake); cut.disabled = fitBusy > 0; row.append(cut, fitPicker("Tải bộ đồ lên", false, fitTake));
  const adds = chipsRow(...Object.keys(FITS).map((m) => btn("＋ " + m, () => { if (fitRows.length >= 8) return msg("Tối đa 8 dòng cho mỗi lần chạy"); const r = { id: ++fitId, mon: m, act: FITS[m][0] && m !== "Món khác" ? "mau" : fitNow ? "theo" : "them", text: "" }; fitRows.push(r); put(r.act === "theo" ? 0 : r.id); })));
  box.append(h("Sửa từng món"), adds, lines, h("Thay bằng bộ đồ khác"), rail, note, row); draw(); say(); return box;
}
function nearCol(hex) { const v = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = v(hex), far = (c) => v(c).reduce((s, x, i) => s + (x - a[i]) ** 2, 0); return FITCOL.reduce((p, q) => (far(q[0]) < far(p[0]) ? q : p))[1]; }
// ---- Gửi AI: gắn ảnh bộ đồ vào đúng lượt chạy này rồi trả lại danh sách ảnh mẫu của người dùng ----
const runFit = window.aiRun;
window.aiRun = function (list) {
  if (mode !== 3 || ($("region")?.checked && regionMode !== "yeucau")) return runFit(list);
  const miss = fitRows.find((r) => !rowOK(r)); if (miss) { fiveOpen = "do"; panel(); tools.querySelector('input[data-f="' + miss.id + '"]')?.focus(); return msg("Ghi thêm cho dòng " + miss.mon + ", hoặc bỏ dòng đó"); }
  if (!fitNow) return fitRows.some((r) => r.act === "theo") ? msg("Chọn một bộ đồ trong mục Trang phục để lấy món") : runFit(list);
  if (refs.length + styleRefs.length + syncRefs.length >= 3) return msg("Bộ đồ cần một chỗ trong 3 ảnh mẫu. Bỏ bớt một ảnh mẫu rồi chạy lại.");
  const f = fitNow.file; refs.push(f); try { return runFit(list); } finally { const i = refs.indexOf(f); if (i >= 0) refs.splice(i, 1); lastRun = () => window.aiRun(list); }
};
// ---- Ghép: chỉ lấy phần đồ đã đổi, kể cả tà dài hơn, giày, túi, trang sức. Mặt, tóc, phông là của ảnh gốc ----
const zoneOld = window.onlyZone;
window.onlyZone = async function (kind, src, over, o, j, stage) {
  if (!/^mon/.test(kind)) return zoneOld(kind, src, over, o, j, stage);
  const k = 1280 / Math.max(src.width, src.height), w = Math.round(src.width * k), h = Math.round(src.height * k), S = stretch(src, w, h), V = stretch(over, w, h);
  const grab = async (c, z, r) => { try { return alphaOf(blurMask(stretch(await segment(c, z), w, h), r)); } catch { return new Uint8Array(w * h); } };
  const hS = await grab(S, "hair", 3), bV = kind.includes("-dau") ? await grab(V, "bg", 2) : null, hV = bV ? await grab(V, "hair", 2) : null, face = await faceShield(S), cS = await matteOf(j, S, stage), cV = await matteOf(j, V, stage), mS = alphaOf(cS, w, h), mV = alphaOf(cV, w, h);
  // Vùng quần áo tính như kiểu "vay" cũ, dùng chung hai lượt tách viền
  let base = null; if (kind.includes("-ao")) { const A = await grab(S, "outfit", 5), B = await grab(V, "outfit", 5), M = alphaOf(blurMask(stretch(cV, w, h), 1.5)), N = alphaOf(blurMask(stretch(cS, w, h), 1.5)); base = A.map((v, i) => Math.max(Math.min(255, B[i] * 1.8) * Math.max(0.15, M[i] / 255), Math.min(255, v * 1.8) * Math.max(0.15, N[i] / 255)) * (1 - face[i] / 255)); }
  const x = pixels(blurMask(S, 1.6)), y = pixels(blurMask(V, 1.6)), d = new Float32Array(w * h), bin = new Uint8Array(w * h); let s = 0, n = 0;
  for (let i = 0; i < d.length; i++) { d[i] = (Math.abs(x[4 * i] - y[4 * i]) + Math.abs(x[4 * i + 1] - y[4 * i + 1]) + Math.abs(x[4 * i + 2] - y[4 * i + 2])) / 3; if (i % 7 === 0 && mS[i] < 20 && mV[i] < 20) { s += Math.min(d[i], 30); n++; } }
  const cut = Math.min(12, n ? s / n : 4) + 14; for (let i = 0; i < bin.length; i++) if (d[i] > cut && Math.max(mS[i], mV[i]) > 100) bin[i] = 255;
  const { list, id } = await fx("parts", { mask: bin, w, h }), ok = new Set(list.filter((q) => q.area > w * h * 0.00006).map((q) => q.id)), t = make(w, h), q = ctx(t), im = q.createImageData(w, h); for (let i = 0; i < id.length; i++) if (ok.has(id[i])) im.data[4 * i + 3] = 255; q.putImageData(im, 0, 0);
  const soft = alphaOf(blurMask(t, 3)), m = make(w, h), g = ctx(m), z = g.createImageData(w, h);
  // Tóc gốc luôn được giữ. Riêng đồ cài đầu thì được nằm đè lên tóc, trừ chỗ AI vẽ lại tóc hoặc phông
  for (let i = 0; i < soft.length; i++) { const hair = bV ? Math.min(hS[i], Math.max(hV[i], bV[i])) : hS[i]; z.data[4 * i + 3] = Math.max(base?.[i] || 0, Math.min(255, soft[i] * 3) * (1 - Math.min(1, hair / 200)) * (1 - face[i] / 255)); }
  g.putImageData(z, 0, 0); return m;
};
fitLoad(); if (mode === 3) panel();
