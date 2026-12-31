"use strict";
// Synhon Studio · Giao diện: 3 nút hình, khung ngắm, mỗi công cụ chỉ hiện phần cần dùng
const GROUPS = [
  ["sua", "Sửa", "wand-sparkles", [[3, "Sửa"], [9, "Nâng cấp"], [12, "Mở rộng"], [14, "Tự do"]]],
  ["mau", "Màu", "palette", [[15, "Màu AI"], [0, "Chỉnh tay"], [1, "Bộ màu"], [2, "Không khí"]]],
  ["bo", "Cả bộ", "images", []],
];
const HINT = { 3: "Bạn muốn đổi gì?", 4: "Tả nền mới…", 5: "Ghi thêm nếu cần…", 6: "Tả váy hoặc voan…", 7: "Tả phông…", 8: "Tả concept…", 9: "Để trống cũng được", 11: "Tả hiệu ứng…", 12: "Phần mở thêm có gì?", 13: "Bạn muốn gì?", 14: "Câu lệnh gửi nguyên văn…", 15: "Ghi thêm nếu cần…" };
// Công cụ không còn nút riêng, chỉ mở khi chọn một Phong cách
const STYLE = { 4: "Nền", 5: "Kiểu tóc", 6: "Trang phục", 7: "Phông", 8: "Concept", 11: "Hiệu ứng", 13: "Tự do" };
let group = "sua", sec = ""; const lastMode = {}, held = { postModel: "real" };
for (const [id, n] of [["nightBtn", "moon-star"], ["openBtn", "folder-open"], ["setBtn", "settings-2"], ["addBtn", "plus"], ["allBtn", "copy-check"], ["cullBtn", "eye"], ["delBtn", "trash-2"]]) { $(id).innerHTML = ic(n); $(id).setAttribute("aria-label", $(id).title); }
$("outBtn").innerHTML = ic("download") + "<span>Xuất</span>";
document.querySelector("#saveBox .x").innerHTML = ic("x");
// ---- Thanh xem ảnh ----
let dark = false;
const TOOLS = [["undo-2", "Lùi (Ctrl Z)", () => backStep(-1)], ["redo-2", "Làm lại", () => backStep(1)], 0, ["columns-2", "Hai bên", () => pairView()], ["square-split-horizontal", "Kéo so sánh", () => compare.onclick()], ["images", "Xuất ảnh ghép Trước Sau", () => pairExport()], 0, ["zoom-out", "Nhỏ lại", () => zoomBy(-0.25)], ["maximize", "Vừa khung", () => zoomBy(0)], ["zoom-in", "To ra", () => zoomBy(0.25)], ["1:1", "Cỡ thật", () => nativeView()], 0, ["crop", "Cắt ảnh", () => cropStart()], ["contrast", "Đổi nền sáng tối", () => document.body.classList.toggle("dim", (dark = !dark))], ["layers", "Các lớp", () => ($("layerPanel").hidden = !$("layerPanel").hidden)]];
for (const t of TOOLS) { if (!t) { bar.append(document.createElement("hr")); continue; } const b = btn("", t[2]); b.innerHTML = ICONS[t[0]] ? ic(t[0]) : "<b>" + t[0] + "</b>"; b.title = t[1]; b.setAttribute("aria-label", t[1]); bar.append(b); }
// ---- Dock ----
for (const [id, name, icon, list] of GROUPS) { const b = btn("", () => pickGroup(id)); b.innerHTML = ic(icon) + "<span>" + name + "</span>"; b.dataset.g = id; dock.append(b); }
function pickGroup(id) { group = id; const g = GROUPS.find((x) => x[0] === id); page = ""; pts = []; dots(); if (g[3].length) go(lastMode[id] ?? g[3][0][0]); else setPanel(); }
const goNow = window.go;
window.go = function (m) { const g = GROUPS.find((x) => x[3].some(([k]) => k === m)); group = g ? g[0] : "sua"; if (m !== mode) sec = ""; page = ""; dots(); area.classList.remove("picking"); return goNow(m); };
function paintDock() {
  for (const b of dock.children) { const on = b.dataset.g === (group === "may" ? "sua" : group); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }
  const g = GROUPS.find((x) => x[0] === group) || ["", "", "", []], tabs = g[3].length > 1 && !STYLE[mode];
  subs.classList.toggle("four", g[3].length > 4 || g[0] === "mau");
  subs.replaceChildren(...(tabs ? g[3].map(([m, n, v]) => btn(n, () => { if (v) { pickd[m].viec = v; sec = ""; } go(m); }, m === mode && (!v || pickd[m].viec === v))) : []));
  heading.textContent = g[3].length > 1 ? "" : { bo: "Cả bộ" }[group] || "";
}
function setPanel() {
  leavePair(); mask.hidden = true; tools.replaceChildren(); $("gradeBox") && ($("gradeBox").hidden = true); paintDock();
  const t = document.createElement("div"); t.className = "tiles tall"; const n = selection.size || photos.length;
  for (const [icon, name, fn] of [["eye", "Lọc ảnh", cullBox], ["copy", "Làm giống hệt ảnh đang xem", copyExact], ["layers", "Dùng chung một phông", sameBack], ["palette", "Gu và đồng bộ màu", guBox], ["copy-check", selection.size ? "Bỏ chọn " + n + " ảnh" : "Chọn cả bộ", () => { selectSet(); setPanel(); }], ["list-checks", "Chọn ảnh chưa làm", () => { selection.clear(); photos.forEach((p) => p.layers.length === 1 && selection.add(p)); renderList(); setPanel(); }], ["image-plus", "Tạo ảnh mới", generateBox], ["sparkles", "Phong cách", () => openLooks()], ["image-upscale", "Phóng nét cả bộ", () => openPage("phong")]]) { const b = btn("", fn); b.innerHTML = ic(icon) + "<span>" + name + "</span>"; t.append(b); }
  tools.append(t);
}
// ---- Gọn bảng công cụ: phần chính ở ngoài, phần còn lại vào Tuỳ chỉnh ----
const ART = { studio: "art-studio", decor: "art-decor", lookbook: "art-look" };
function priceTag(b) { const s = document.createElement("small"), size = mode === 10 ? 2048 : +res || 2048, usd = priceOf(1, needRead(current()) ? 1 : 0, size); s.textContent = usd ? "≈ " + dong(usd) : ""; b.append(s); }
function showPrice() { for (const s of tools.querySelectorAll(".run > small")) { const usd = priceOf(1, needRead(current()) ? 1 : 0, mode === 10 ? 2048 : +res || 2048); s.textContent = usd ? "≈ " + dong(usd) : ""; } }
const manyText = (n) => "Cả " + n, manyTip = (n) => "Chỉnh " + (selection.size ? n + " ảnh đã chọn" : mode === 10 ? n + " ảnh chưa làm" : "cả " + n + " ảnh");
// Ô chọn tệp bằng tiếng Việt
function fileButtons(root) {
  for (const i of root.querySelectorAll('input[type="file"]')) { if (i.hidden || i.nextElementSibling?.className === "fp") continue; const s = document.createElement("span"), draw = () => { const n = i.files.length; s.textContent = n ? (n > 1 ? n + " ảnh" : i.files[0].name) : "Chọn ảnh"; s.classList.toggle("on", !!n); }; s.className = "fp"; i.classList.add("vh"); i.addEventListener("change", draw); draw(); i.after(s); }
}
// Mỗi tính năng là một thẻ riêng, mở ra chỉ thấy đúng phần đó
const feat = (icon, name, val, fn) => { const b = btn("", fn); b.innerHTML = ic(icon) + "<span></span><small></small>"; b.children[1].textContent = name; b.children[2].textContent = val; return b; };
const backRow = (name, fn) => { const d = document.createElement("div"); d.className = "back"; const b = btn("", fn); b.className = "round"; b.innerHTML = ic("arrow-left"); b.title = "Quay lại"; b.setAttribute("aria-label", "Quay lại"); d.append(b, Object.assign(document.createElement("b"), { textContent: name })); return d; };
const pickText = (id) => { const e = $(id); return e ? e.selectedOptions[0].textContent : ""; }, cut = (t, n = 22) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
const FEATS = [
  ["nguoi", "Giữ người", "users-round", /^Khóa người/, () => (pickd[mode]?.khoa ? "Đang khóa" : "Tự do")],
  ["sang", "Ánh sáng, da", "lamp", /^(Ánh sáng và tone|Tone da mọi)/, () => LIGHTS[pickd[mode]?.sang]?.[0] || ""],
  ["vung", "Vùng và viền", "scissors", /^(Vùng tự khoanh|Tách viền)/, () => (mode === 5 ? { da: "Cả da", mat: "Da mặt" }[pickd[5].vungda] || "Tắt" : fineEdge ? "Kỹ" : "Nhanh")],
  ["mau", "Ảnh tham chiếu", "images", /^(Tham chiếu|Cân màu theo|Ảnh gu và|AI đọc váy)/, () => { const n = refs.length + styleRefs.length + syncRefs.length; return n ? n + " ảnh" : "Chưa có"; }],
  ["goi", "Gợi ý, kịch bản", "lightbulb", /^(Kịch bản|Chọn gợi ý|Nhờ AI gộp|Lưu yêu cầu|Thêm các nút|Studio Pro gửi|Xóa preset)/, () => { const t = scenarioText(); return t === "Chưa chọn" ? "" : cut(t); }],
  ["doc", "AI đọc ảnh", "scan-search", /^(AI đọc ảnh|Đọc thử)/, () => READS[readMode] || ""],
  ["co", "Cỡ và độ nét", "expand", /^(Độ phân giải|Làm nét bằng|Mức áp dụng|Cỡ xuất|Upscale trên)/, () => (mode === 10 ? (+wed.size ? +wed.size / 1024 + "K" : "Cỡ gốc") : pickText("resolution"))],
  ["mat", "Giữ mặt gốc", "scan-face", /^(Sau khi tạo|Ghép lại mặt|Ghép mặt thủ|Mặt gốc)/, () => ((mode === 10 ? wed.face : keep) ? "Đang bật" : "Tắt")],
  ["gu", "Gu màu", "swatch-book", /^Gu màu/, () => (wed.gu && gus[wed.gu - 1] ? cut(gus[wed.gu - 1].name) : "Không")],
  ["kt", "Tự kiểm tra", "clipboard-check", /^Giống người/, () => ({ tat: "Tắt", may: "Trên máy", ai: "Máy và AI" })[qaMode]],
  ["lenh", "Lệnh đã gửi", "terminal", /^Xem lệnh/, null],
  ["khac", "Khác", "ellipsis", /./, () => ""],
];
const DROP = /^(Tách nền tại máy|BiRefNet|SeedVR2 \/|Nội suy trên máy|4K8K|1 Đọc ảnh)/;
const MAIN = /^(Tông|MứcNhẹ|Gấu váy|Phong cách ảnh|Mức độ hoàn|Nới mỗi|Khung ảnh|Chỉ lấy|Chỉ ghép|Thay voan|Đều màu|Môi|Chỉnh trang|Chỉ chỉnh)/;
function openSec(id) {
  sec = id; const on = !!sec; tools.classList.toggle("in", on);
  for (const e of tools.querySelectorAll(":scope > .sec")) e.hidden = e.dataset.s !== sec;
  const g = tools.querySelector(":scope > .feats"); if (g) for (const b of g.children) { const f = FEATS.find((x) => x[0] === b.dataset.f); b.children[2].textContent = f[4]?.() || ""; }
  $("panel").scrollTop = 0;
}
function tidy() {
  if (mode < 3) { for (const p of tools.querySelectorAll(":scope > p")) p.remove(); if (mode === 0) tools.replaceChildren(...(current() ? [] : [Object.assign(document.createElement("p"), { textContent: "Thêm ảnh để chỉnh màu." })])); if (mode === 1) { fileButtons(tools); for (const l of [...tools.querySelectorAll(":scope > label")]) if (l.querySelector("input[type=range]")) l.remove(); } if (mode !== 0) for (const b of tools.querySelectorAll(":scope > button")) { if (b.textContent === "Tạo lớp mới") b.textContent = "Chốt thành lớp"; if (b.textContent === "Áp dụng cho cả bộ ảnh") { b.textContent = "Áp cả " + targets().length + " ảnh"; b.hidden = photos.length < 2; } if (b.textContent === "Đặt lại điều chỉnh") b.textContent = "Đặt lại"; } return; }
  const main = tools.querySelector(":scope > .gold"), keepOut = new Set([tools.querySelector(":scope > .qa"), tools.querySelector(":scope > .cards"), tools.querySelector(":scope > .lookShelf"), $("promptText"), main]);
  const task = tools.querySelector(":scope > .chips"); if (task && (mode === 5 || mode === 6)) task.remove();
  for (const d of tools.querySelectorAll(":scope > details")) if (/^Concept của tôi/.test(d.firstChild.textContent)) { keepOut.add(d); if (/· 0$/.test(d.firstChild.textContent)) d.open = false; }
  const region = $("region")?.closest("label"); if (region) { keepOut.add(region); keepOut.add($("brush")); region.lastChild.textContent = " Chỉ sửa vùng tô"; region.classList.add("tick"); }
  if (mode === 7) keepOut.add(tools.querySelector(":scope > details"));
  const many = $("whole") || (mode === 10 && main?.nextElementSibling), fail = $("retry"), rest = [...tools.children].find((e) => e.textContent === "Chạy ảnh chưa làm");
  const S = {}, shelf = tools.querySelector(":scope > .lookShelf"), job1 = pickd[mode]?.viec; fileButtons(tools);
  if (shelf) { [...shelf.children].forEach((e) => e.textContent === "Xem mẫu voan" && (job1 === "voan" ? [...shelf.children].forEach((x) => x !== e && x.remove()) : e.remove())); if ((mode === 5 && job1 !== "kieutoc") || job1 === "sua") shelf.remove(); }
  for (const e of [...tools.children]) {
    if (keepOut.has(e) || e.classList.contains("stay") || [many, fail, rest].includes(e)) continue;
    const t = (e.id === "refText" ? "Tham chiếu" : e.textContent).trim();
    if (DROP.test(t)) { e.remove(); continue; }
    if (MAIN.test(t) && !["mat"].includes(FEATS.find((f) => f[3].test(t))[0])) { if (e.tagName === "LABEL" && e.querySelector("select")) { let r = tools.querySelector(":scope > .opts"); if (!r) { r = document.createElement("div"); r.className = "opts"; $("promptText").before(r); } r.append(e); } else (tools.querySelector(":scope > .opts") || $("promptText")).before(e); continue; }
    const f = FEATS.find((x) => x[3].test(t))[0]; (S[f] ??= []).push(e);
  }
  if ($("promptText")) { $("promptText").placeholder = mode === 10 ? "Ghi thêm nếu cần…" : HINT[mode] || ""; }
  if ($("postModel")) $("postModel").replaceChildren(...upList().map(([v, n]) => new Option(v ? n : "Không", v)));
  for (const id of ["postModel", "strength", "feather", "padSize", "shape"]) { const e = $(id); if (!e) continue; if (held[id] !== undefined) e.value = held[id]; e.addEventListener("change", () => (held[id] = e.value)); e.dispatchEvent(new Event("input")); }
  const grid = document.createElement("div"); grid.className = "feats"; const secs = [];
  for (const [id, name, icon, , val] of FEATS) {
    if (!S[id] || id === "goi" || (mode === SM && id === "mat" && netOn())) { S[id]?.forEach((e) => (e.hidden = true)); continue; }
    if (id === "lenh") { const b = feat(icon, name, "", () => S[id][0].onclick()); b.dataset.f = id; grid.append(b); S[id].forEach((e) => e.remove()); continue; }
    const box = document.createElement("div"); box.className = "sec stack"; box.dataset.s = id; box.append(backRow(name, () => openSec("")));
    for (const e of S[id]) { if (e.tagName === "DETAILS") { e.open = true; e.classList.add("flat"); if (S[id].length < 2 || id === "nguoi") e.firstChild.hidden = true; } box.append(e); }
    secs.push(box); const b = feat(icon, name, val?.() || "", () => openSec(id)); b.dataset.f = id; grid.append(b);
  }
  const foot = document.createElement("div"); foot.className = "runbar";
  if (main) { main.innerHTML = "<span>" + (mode === 10 && current()?.layers.length > 1 ? "Làm lại" : "Chỉnh ảnh") + "</span>"; main.classList.add("run", "big"); priceTag(main); foot.append(main); }
  if (many) { const n = selection.size || (mode === 10 ? photos.filter((p) => p.layers.length === 1).length : photos.length); many.textContent = manyText(n); many.title = manyTip(n); many.classList.add("many"); many.hidden = photos.length < 2 || !n; foot.append(many); }
  rest?.remove();
  if (fail) foot.append(fail);
  tools.append(grid, ...secs, ...(group === "sua" && !STYLE[mode] ? localCards() : []), foot);
  if (STYLE[mode]) tools.prepend(backRow("Phong cách · " + STYLE[mode], () => go(3))); if (!S[sec]) sec = ""; openSec(sec);
}
const updOld = window.updateRun;
window.updateRun = function () { updOld(); const w = $("whole") || (mode === 10 && tools.querySelector(".runbar > .many")); if (w) { const n = mode === 10 && !selection.size ? photos.filter((p) => p.layers.length === 1).length : targets().length; w.textContent = manyText(n); w.title = manyTip(n); w.hidden = photos.length < 2 || !n; } };
const panelNow4 = window.panel;
window.panel = function () {
  if (group === "may") return mayPanel();
  if (group === "bo") return setPanel();
  const g = GROUPS.find((x) => x[3].some(([m]) => m === mode)); if (g) { group = g[0]; lastMode[group] = mode; }
  panelNow4();
  if ($("gradeBox")) $("gradeBox").hidden = mode !== 0 || !current();
  if (mode === 10) dressCards(ART);
  const shelf = tools.querySelector(".lookShelf > button"); if (shelf) shelf.textContent = "Phong cách ›";
  tidy(); paintDock();
};
// ---- Khung ngắm: khoá nét mỗi khi mở ảnh ----
const showNow = window.show;
window.show = async function (i) {
  const r = await showNow(i); document.body.classList.toggle("has", !!current());
  frame.classList.remove("lock"); void frame.offsetWidth; frame.classList.add("lock");
  if (!photos.length) { meta.textContent = ""; drawRecent(); } else meta.textContent = meta.textContent.split("•")[0].trim();
  if (group === "may") { pts = []; dots(); mayPanel(); }
  return r;
};
const popOld = window.popup;
window.popup = function (t, h) { popOld(t, h); const x = modal.querySelector(".row button"); if (x) { x.innerHTML = ic("x"); x.className = "round x"; x.title = "Đóng"; x.setAttribute("aria-label", "Đóng"); } };
for (const d of [modal, config, saveBox]) d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
// ---- Cài đặt gọn ----
(() => {
  const w = document.createElement("div"), adv = document.createElement("details"); w.className = "stack";
  w.innerHTML = '<div class="row"><h2 class="fill">Kết nối</h2><button class="round x" title="Đóng"></button></div><label>Google AI Studio<span class="tag">nên dùng</span><i id="k1"></i></label><label>OpenLux<span class="tag soft">thêm cho ảnh cận mặt</span><i id="k2"></i></label><label>APIVN<span class="tag soft">GPT Image 2.6 Sunburst</span><i id="k4"></i></label><div class="brush"><b>Vẽ ảnh bằng</b><div class="seg" id="brushSeg"></div><small id="brushNote"></small></div><button class="gold big" id="connectBtn">Kết nối</button><div id="k3"></div><small>Khóa chỉ dùng trong lần mở này, không ghi ra máy.</small>';
  const st = $("apiStatus"), parts = { modelId: $("modelId"), visionId: $("visionId"), grade: $("grade"), lm: $("loadModels"), ids: $("ids"), list: $("modelList"), qm: $("qm") };
  w.querySelector("#k1").replaceWith($("gKey")); w.querySelector("#k2").replaceWith($("keyInput")); w.querySelector("#k3").replaceWith(st); w.querySelector("#k4").replaceWith($("vKey"));
  adv.innerHTML = '<summary>Model</summary>'; const auto = tick("Tự chọn model", autoModel, (v) => { autoModel = v; $("qm").hidden = v; savePrefs(); showPrice(); }); auto.id = "autoTick";
  const g = document.createElement("label"); g.textContent = "Chất lượng GPT Image"; g.append(parts.grade); adv.append(auto, parts.qm, g);
  const hide = document.createElement("div"); hide.hidden = true; hide.append(parts.modelId, parts.visionId, parts.lm, parts.ids, parts.list); w.append(adv, hide);
  config.replaceChildren(w); const x = w.querySelector(".x"); x.innerHTML = ic("x"); x.onclick = () => config.close(); $("connectBtn").onclick = connect; $("gKey").placeholder = "Dán khóa Google"; $("keyInput").placeholder = "Dán khóa OpenLux"; $("vKey").placeholder = "Dán khóa APIVN (sk-…)"; brushRow();
})();
// ---- Khởi động ----
fetch("settings").then((r) => r.json()).then((o) => { for (const [k, v] of Object.entries(o.prefs || {})) PREF[k]?.[1](v); }).catch(() => {}).finally(() => { $("autoTick").querySelector("input").checked = autoModel; $("qm").hidden = autoModel; quickModels(); if (!photos.length) { mode = 3; group = "sua"; } panel(); });
loadConcepts().then(() => (mode === 4 || mode === 8) && panel());
drawRecent(); loadCaps();
nightCheck(); mode = 3; panel();
