"use strict";
// Synhon 4 · Dùng mẫu theo chỉ dẫn riêng, Concept, gộp yêu cầu, đổi nhanh mô hình, quản lý dự án
pickd[5].viec ||= "da";
FACE_JOBS.kieutoc = "Đổi kiểu tóc";
window.useLook = async function () {
  const a = activeLook;
  try {
    const file = await readLook(a), cat = a.cat, t = a.prompt || LOOK_TEXT[a.id] || "";
    const [dest, lead, list] = cat === "Tóc" ? [5, "Đổi kiểu tóc theo ảnh mẫu, giữ nguyên gương mặt, đường chân tóc tự nhiên và trang phục.", refs]
      : cat === "Váy cưới" ? [6, "Thay váy theo ảnh mẫu, vừa với dáng người trong ảnh, giữ khuôn mặt, tay, tóc và nền.", refs]
      : cat === "Voan" ? [6, "Đặt voan theo ảnh mẫu, giữ khuôn mặt, tóc và váy.", refs]
      : cat === "Hiệu ứng" ? [11, "Thêm hiệu ứng theo ảnh mẫu, giữ người và bối cảnh.", styleRefs]
      : DRAWN.has(a.id) ? [3, "Vẽ lại ảnh chính theo chất liệu của ảnh mẫu, giữ bố cục.", styleRefs]
      : [SM, "", styleRefs];
    const had = refs.length + styleRefs.length + syncRefs.length, kind = list === refs ? "refs" : "styleRefs";
    if (mode !== dest && ![13, 14].includes(mode)) {
      if (had && !confirm("Đổi công cụ và bỏ các ảnh mẫu đang chọn?")) return;
      if (cat === "Tóc") pickd[5].viec = "kieutoc";
      if (cat === "Váy cưới") pickd[6].viec = "vay";
      if (cat === "Voan") pickd[6].viec = "voan";
      if (dest === SM) pickd[SM].look = "mau"; go(dest);
    } else if (cat === "Tóc" || cat === "Váy cưới" || cat === "Voan") { pickd[mode] && (pickd[mode].viec = { Tóc: "kieutoc", "Váy cưới": "vay", Voan: "voan" }[cat]); }
    const to = kind === "refs" ? refs : styleRefs;
    if (["Tóc", "Váy cưới", "Voan"].includes(cat)) to.length = 0; // mỗi lượt chỉ theo một kiểu
    else if (to.length >= 3) to.pop();
    to.push(file);
    if (DRAWN.has(a.id)) { keep = false; keepSet.clear(); }
    if (mode !== 14) prompts[mode] = [lead, t].filter(Boolean).join(" ");
    libraryDialog.close(); panel();
    msg("Đã gắn mẫu " + a.title + ". Xem lại yêu cầu rồi bấm chạy.");
  } catch (e) { $("lookMessage").textContent = e.message; }
};
const selNow = window.selectLook;
window.selectLook = function (a) { selNow(a); $("lookGuide")?.remove(); const t = a.prompt || LOOK_TEXT[a.id]; if (t) { const p = document.createElement("p"); p.id = "lookGuide"; p.textContent = t; $("lookNote").after(p); } };
// ---- Concept ----
let concepts = [];
async function loadConcepts() { concepts = await fetch("concept").then((r) => r.json()).catch(() => []); }
const cImg = (c, k) => "concept/" + c.id + "-" + k + ".jpg?" + c.time;
function editConcept(c) {
  popup(c ? "Sửa concept" : "Thêm concept", '<label>Tên concept<input id="cName" maxlength="60"></label><label>Mô tả gửi AI (không bắt buộc)<textarea id="cText" placeholder="Ví dụ: vườn hồng buổi sáng, bàn tiệc trắng, giữ váy và vest của khách."></textarea></label><label>Thêm ảnh · tối đa 6, ảnh đầu là bìa<input type="file" id="cFiles" multiple accept="image/jpeg,image/png,image/webp"></label><div id="cImgs" class="thumbs"></div><button class="gold" id="cSave">Lưu concept</button>');
  $("cName").value = c?.name || ""; $("cText").value = c?.prompt || "";
  let imgs = c ? c.keys.map((k) => ({ key: k, url: cImg(c, k) })) : [];
  const draw = () => { $("cImgs").replaceChildren(...imgs.map((v, i) => { const b = btn("", () => { imgs.splice(i, 1); draw(); }), im = new Image(); im.src = v.url || v.data; im.alt = "Ảnh " + (i + 1); b.title = "Bỏ ảnh này"; b.append(im); return b; })); };
  draw();
  $("cFiles").onchange = async (e) => { for (const f of e.target.files) if (imgs.length < 6) try { imgs.push({ data: scalePic(limit(await decode(await read(f)), 1536)).toDataURL("image/jpeg", 0.9) }); } catch { alert("Không đọc được " + f.name); } e.target.value = ""; draw(); };
  $("cSave").onclick = async () => {
    const name = $("cName").value.trim();
    if (!name || !imgs.length) return alert("Cần tên và ít nhất một ảnh");
    const r = await fetch("concept", { method: "POST", body: JSON.stringify({ id: c?.id, name, prompt: $("cText").value.trim(), imgs: imgs.map((v) => v.data || v.key) }) });
    if (!r.ok) return alert("Không lưu được concept");
    await loadConcepts(); modal.close(); panel();
  };
}
async function useConcept(c) {
  const files = [];
  for (const k of c.keys.slice(0, 4)) files.push(new File([await (await fetch(cImg(c, k))).blob()], c.name + " " + (files.length + 1) + ".jpg", { type: "image/jpeg" }));
  refs.splice(0, refs.length, ...files);
  prompts[mode] = (mode === 8 ? "Đưa người trong ảnh chính vào bối cảnh của các ảnh concept. Các ảnh concept là cùng một set, hãy lấy không gian, đạo cụ và ánh sáng." : "Thay nền theo bối cảnh của các ảnh mẫu.") + (c.prompt ? " " + c.prompt : "");
  panel(); msg("Đã chọn concept " + c.name);
}
function conceptShelf() {
  const d = block("Concept của tôi · " + concepts.length), row = document.createElement("div");
  row.className = "thumbs"; d.open = true;
  for (const c of concepts) {
    const b = btn("", () => useConcept(c)), im = new Image(), s = document.createElement("span");
    im.src = cImg(c, c.keys[0]); im.alt = c.name; s.textContent = c.name + " · " + c.keys.length + " ảnh"; b.append(im, s);
    const w = document.createElement("div"); w.append(b, chipsRow(btn("Sửa", () => editConcept(c)), btn("Xóa", async () => { if (confirm("Xóa concept " + c.name + "?")) { await fetch("concept/xoa", { method: "POST", body: JSON.stringify({ id: c.id }) }); await loadConcepts(); panel(); } }))); row.append(w);
  }
  d.append(row, btn("＋ Thêm concept", () => editConcept())); return d;
}
// ---- Gộp yêu cầu ----
function mergeAsk() {
  if (!check()) return;
  const m = mode, text = prompts[m]?.trim(), rules = [toolRules(), scenarioRules()].filter(Boolean).join("\n");
  if (!text) return msg("Ghi yêu cầu trước");
  if (!needKey(true)) return;
  if (!confirm("Gửi phần chữ này đến OpenLux để viết gọn? Không gửi ảnh. Tốn một lượt gọi mô hình đọc.")) return;
  enqueue(current(), "Gộp yêu cầu", async (j, stage) => {
    stage("Đang viết lại");
    const t = (await askVision("Viết lại các ý sau thành một yêu cầu chỉnh ảnh bằng tiếng Việt, rõ, không trùng lặp, tối đa 8 câu. Nếu có ý mâu thuẫn, ưu tiên phần YÊU CẦU CỦA KHÁCH. Không thêm ý mới. Chỉ trả về đoạn yêu cầu.\n\nYÊU CẦU CỦA KHÁCH:\n" + text + (rules ? "\n\nTHIẾT LẬP ĐANG BẬT:\n" + rules : ""), [], j.signal)).trim();
    popup("Yêu cầu đã gộp", '<p>Sửa lại nếu cần.</p><textarea id="mgText" style="height:240px"></textarea><div class="row"><button onclick="modal.close()">Bỏ</button><button class="gold" id="mgUse">Dùng cho ô yêu cầu</button></div>');
    $("mgText").value = t; $("mgUse").onclick = () => { prompts[m] = $("mgText").value.trim(); modal.close(); if (mode === m) panel(); };
  });
}
// ---- Thêm vào bảng công cụ ----
function checkBlock() {
  const b = block("Giống người và tự kiểm tra");
  b.append(tick("Gửi kèm ảnh cắt khuôn mặt", sendFace, (v) => { sendFace = v; savePrefs(); }, "AI nhìn rõ mặt thật nên vẽ giống hơn. Tối đa 4 mặt."),
    picker("Kiểm tra sau khi vẽ", [["tat", "Tắt"], ["may", "Trên máy: số mặt, độ giống, khung ảnh"], ["ai", "Trên máy và AI: thêm tay, váy, vật lạ"]], qaMode, (v) => { qaMode = v; savePrefs(); }),
    tick("Lỗi nặng thì tự chạy lại một lần", qaRetry, (v) => { qaRetry = v; savePrefs(); }, "Có thể tốn thêm một lượt vẽ"),
    tick("AI vẽ gần quá thì thu về đúng cỡ và vẽ bù viền", fillEdge, (v) => { fillEdge = v; savePrefs(); }, "Chỉ tốn thêm một lượt vẽ ở ảnh bị phóng gần"));
  b.insertAdjacentHTML("beforeend", "<p>Mức có AI tốn thêm một lượt đọc cho mỗi ảnh. Ảnh cần xem lại có dấu ! trên dải phim.</p>");
  return b;
}
const panelNow = window.panel;
window.panel = function () {
  panelNow();
  if (mode >= 3 && mode !== 14) tools.querySelector(".gold")?.before(checkBlock());
  if (mode === 4 || mode === 8) { const s = tools.querySelector(".lookShelf"), c = conceptShelf(); s ? s.after(c) : tools.prepend(c); }
  if (mode >= 3 && ![10, 14].includes(mode)) $("promptText")?.after(btn("Nhờ AI gộp và viết gọn", mergeAsk));
  if (mode === 6 && pickd[6].viec !== "sua") tools.querySelector(".chips")?.after(tick("Tách viền kỹ", fineEdge, (v) => { fineEdge = v; savePrefs(); }, "Chạy trên máy, chậm hơn nhưng viền ren và voan mềm hơn"));
  if (mode === 6 && pickd[6].viec === "voan") tools.querySelector(".chips")?.after(tick("Chỉ lấy phần voan từ ảnh AI", !!pickd[6].chivoan, (v) => (pickd[6].chivoan = v ? 1 : 0), "Phần còn lại giữ y ảnh gốc"));
  const p = current();
  if (p?.qa?.list.length) { const d = document.createElement("div"); d.className = "qa" + (p.qa.bad ? " bad" : ""); d.append(Object.assign(document.createElement("b"), { textContent: p.qa.bad ? "Cần xem lại" : "Lưu ý nhỏ" }), ...p.qa.list.map((t) => Object.assign(document.createElement("div"), { textContent: "• " + t })), btn("Đã xem, bỏ ghi chú", () => { p.qa = undefined; renderList(); panel(); })); tools.prepend(d); }
};
const listNow = window.renderList;
window.renderList = function () { listNow(); [...strip.children].forEach((b, i) => { const q = photos[i]?.qa; b.classList.toggle("needs", !!q?.bad); if (q?.list.length) b.title += "\n" + q.list.join("\n"); }); };
// ---- Đổi nhanh mô hình ----
let modelIds = [];
const isImage = (n) => /image|imagine|banana|flux|seedream|dall/i.test(n), isRead = (n) => !isImage(n) && !/embed|audio|tts|whisper|video|veo|sora|rerank|moderation/i.test(n);
function quickModels() {
  for (const [id, box, ok] of [["qImage", $("modelId"), isImage], ["qRead", $("visionId"), isRead]]) {
    const s = $(id), v = box.value.trim();
    s.replaceChildren(...[...new Set([v, ...modelIds.filter(ok)])].map((n) => new Option(n || "Chưa chọn", n)));
    s.add(new Option("Tải danh sách, cài đặt…", "*")); s.value = v;
    s.onchange = () => { if (s.value === "*") { s.value = box.value; return config.showModal(); } box.value = s.value; savePrefs(); };
  }
}
config.insertAdjacentHTML("beforeend", '<div id="qm"><label>Vẽ<select id="qImage"></select></label><label>Đọc<select id="qRead"></select></label></div>');
for (const id of ["modelId", "visionId"]) $(id).addEventListener("change", quickModels);
const loadNow = $("loadModels").onclick;
$("loadModels").onclick = async () => { await loadNow(); const a = [...$("ids").options].map((o) => o.value).filter(Boolean); if (a.length) { modelIds = a.slice(0, 600); savePrefs(); } quickModels(); };
var gus = [], guForce = 0.7;
Object.assign(PREF, { gus: [() => gus, (v) => Array.isArray(v) && (gus = v.filter((g) => typeof g?.name === "string" && Array.isArray(g.q) && g.q.length === 17 && Array.isArray(g.z) && g.z.length === 5))], guForce: [() => guForce, (v) => (guForce = Math.min(1, Math.max(0.1, +v || 0.7)))], sendFace: [() => sendFace, (v) => (sendFace = v !== false)], qaMode: [() => qaMode, (v) => (qaMode = ["tat", "may", "ai"].includes(v) ? v : "may")], qaRetry: [() => qaRetry, (v) => (qaRetry = !!v)], fillEdge: [() => fillEdge, (v) => (fillEdge = v !== false)], fineEdge: [() => fineEdge, (v) => (fineEdge = v !== false)], models: [() => modelIds, (v) => Array.isArray(v) && (modelIds = v.filter((x) => typeof x === "string"))] });
// ---- Quản lý dự án ----
window.library = function () {
  popup("Dự án", '<div class="row"><button class="gold" id="pSave">Lưu dự án đang mở</button><button id="pNew">Dự án mới</button><button onclick="modal.close();project.click()">Mở tệp</button><button onclick="modal.close();saveProject()">Tải tệp</button></div><input id="pFind" placeholder="Tìm dự án…"><select id="pSort"><option value="time">Mới nhất trước</option><option value="name">Tên A-Z</option></select><div class="stack" id="pList"></div><h3>Bản tự lưu</h3><div class="stack" id="pAuto"></div>');
  let all = [];
  const draw = () => {
    const q = cleanStr($("pFind").value), by = $("pSort").value, list = all.filter((a) => cleanStr(a.title).includes(q)).sort((a, b) => (by === "name" ? a.title.localeCompare(b.title, "vi") : b.time - a.time));
    $("pList").replaceChildren(...list.map((a) => {
      const r = document.createElement("div"), o = btn(a.title, () => openSaved(a)); r.className = "row pj"; o.className = "fill pc"; o.textContent = ""; const tx = document.createElement("span"); tx.textContent = a.title; o.append(coverBox(a.cover), tx); tx.append(Object.assign(document.createElement("small"), { textContent: new Date(a.time).toLocaleString("vi") + (a.count ? " · " + a.count + " ảnh" : "") + " · " + (a.size / 1e6).toFixed(0) + " MB" }));
      r.append(o, btn("Đổi tên", async () => { const n = prompt("Tên mới", a.title); if (n?.trim()) { await fetch("projects/doi-ten", { method: "POST", body: JSON.stringify({ id: a.id, name: n.trim() }) }); get(); } }), btn("Xóa", async () => { if (confirm('Chuyển "' + a.title + '" vào thư mục Da xoa?')) { await fetch("projects/xoa", { method: "POST", body: JSON.stringify({ id: a.id }) }); get(); } }));
      return r;
    }));
    if (!list.length) $("pList").textContent = all.length ? "Không có dự án khớp." : "Chưa có dự án nào được lưu.";
  };
  const get = async () => { all = await fetch("projects").then((r) => r.json()).catch(() => []); if ($("pList")) draw(); };
  $("pFind").oninput = $("pSort").onchange = draw;
  $("pSave").onclick = async () => { if (!check()) return; const name = prompt("Tên dự án"); if (!name) return; const r = await fetch("projects", { method: "POST", body: JSON.stringify({ name, photos, index, cover: await coverOf(photos).catch(() => "") }) }); r.ok ? get() : alert("Lưu thất bại"); };
  $("pNew").onclick = () => { if (!busy && (!photos.length || confirm("Đóng dự án hiện tại? Hãy lưu trước nếu cần."))) { photos = []; selection.clear(); anchor = 0; show(0); modal.close(); pick.click(); } };
  get(); recoverList($("pAuto"));
};
async function openSaved(a) {
  if (busy || (photos.length && !confirm("Thay dự án đang mở?"))) return;
  const r = await fetch("projects/" + a.id); if (!r.ok) return msg("Không mở được dự án");
  const blob = await r.blob(), dt = new DataTransfer(); dt.items.add(new File([blob], "saved.lumi")); project.files = dt.files; project.onchange(); modal.close(); lateCover(a, blob);
}
