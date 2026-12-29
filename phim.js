"use strict";
// Synhon · Phím tắt theo Lightroom Classic. Dùng e.code (vị trí phím) nên bật bộ gõ tiếng Việt vẫn chạy
let copied = null, beforeOn = false, slideAt = -1;
const has = () => !!current(), typing = (t) => t.matches?.("textarea,select,[contenteditable]") || (t.matches?.("input") && !["range", "checkbox", "file"].includes(t.type));
function beforeView() {
  if (!check()) return;
  if (beforeOn && !original.hidden) { beforeOn = false; compareMode(false); return msg("Sau"); }
  leavePair(); compareMode(false); original.hidden = false; original.style.clipPath = "none"; mask.style.opacity = 0; beforeOn = true; msg("Trước");
}
const cmpNow = window.compareMode;
window.compareMode = function (on) { beforeOn = false; mask.style.opacity = ""; return cmpNow(on); };
function step(d) { if (photos.length < 2) return; const n = Math.max(0, Math.min(photos.length - 1, d === "a" ? 0 : d === "z" ? photos.length - 1 : index + d)); if (n !== index) show(n).then(() => strip.children[n]?.scrollIntoView({ block: "nearest", inline: "nearest" })); }
function flagIt(v, next) { if (!check()) return; const p = current(); p.flag = v; renderList(); autosaveSoon(); msg(v === "giu" ? "Đã đánh dấu Giữ" : v === "bo" ? "Đã đánh dấu Bỏ" : "Đã bỏ dấu"); if (next) step(1); }
function dropRejected() { const a = photos.filter((p) => p.flag === "bo"); if (!a.length) return msg("Chưa có ảnh nào đánh dấu Bỏ"); if (!confirm("Đưa " + a.length + " ảnh đánh dấu Bỏ ra khỏi dự án? Tệp trên máy không bị xóa.")) return; const c = current(); photos = photos.filter((p) => p.flag !== "bo"); selection.clear(); show(Math.max(0, photos.indexOf(c))); }
function brushOn(heal) { if (!check()) return; regionMode = heal ? "phucche" : "yeucau"; go(mode >= 3 && mode !== 10 && !heal && group !== "may" && group !== "bo" ? mode : 3); openSec(""); $("region").checked = true; $("region").onchange(); $("shape").value = "paint"; held.shape = "paint"; msg(heal ? "Tô lên vết cần xóa rồi bấm Chỉnh ảnh" : "Tô vùng cần sửa. Giữ Alt để tẩy"); }
function overlay() { if (!marked) return msg("Chưa có vùng tô"); mask.style.opacity = mask.style.opacity === "0" ? "" : "0"; }
const setNow = () => ({ grade: current().grade ? structuredClone(current().grade) : undefined, tune: [...current().tune] });
function pasteTo(list, s) { if (!s) return msg("Chưa sao chép thông số màu"); for (const p of list) { remember(p); p.grade = s.grade ? structuredClone(s.grade) : undefined; p.tune = [...s.tune]; } paint(); panel(); autosaveSoon(); msg("Đã dán màu cho " + list.length + " ảnh"); }
const chosen = () => (selection.size ? targets() : [current()]);
function bw() { if (!check()) return; const p = current(); remember(p); p.grade ??= newGrade(); const g = p.grade.global; p.grade.on = true; g.saturation = g.saturation <= -100 ? 0 : -100; paint(); gradePanel();}
function resetTone() { if (!check()) return; const p = current(); remember(p); p.grade = newGrade(); p.tune = p.tune.map(() => 0); paint(); panel(); msg("Đã đặt lại màu"); }
const sliders = () => (page === "da" && group === "may" ? [...tools.querySelectorAll(".gs")] : $("gradeBox")?.hidden ? [] : [...$("gradeBox").querySelectorAll(".gs")]);
function slidePick(d) { if (!check()) return; if (!sliders().length) go(0); const S = sliders(); if (!S.length) return; slideAt = (slideAt + d + S.length) % S.length; S.forEach((s, i) => s.classList.toggle("sel", i === slideAt)); S[slideAt].scrollIntoView({ block: "nearest" }); }
function slideBy(d, big) { const s = sliders()[slideAt]; if (!s) return slidePick(1); if (d) s.querySelectorAll("button")[d < 0 ? 0 : 1].dispatchEvent(new MouseEvent("click", { shiftKey: big })); else { remember(current()); s.querySelector("input").ondblclick(); } }
const hideBars = (...c) => { const on = !c.every((x) => document.body.classList.contains(x)); c.forEach((x) => document.body.classList.toggle(x, on)); size(); setTimeout(size, 60); };
// ---- Thu phóng: Z, Space, bấm vào ảnh, kéo ảnh, Ctrl + lăn chuột ----
let lastLevel = 1;
// Vừa khung <-> mức phóng gần nhất từ 100% trở lên. Ảnh nhỏ mà vừa khung đã là 100% thì lên 200%
function zoomKey(x, y) {
  if (!has()) return;
  if (level && !side) return zoomTo(0);
  const f = fitReal(), r = Math.abs(lastLevel / f - 1) < 0.05 ? lastLevel * 2 : lastLevel;
  zoomTo(r, x, y);
}
const goZoom = (d) => has() && zoomBy(d);
const pctBtn = bar.querySelector('[title="Cỡ thật"]');
const sizeNow = window.size;
window.size = function () {
  sizeNow(); if (level >= 1) lastLevel = level;
  pctBtn.firstChild.textContent = level ? fit.textContent : "1:1"; area.classList.toggle("zoomed", !!level); sharpen(false);
};
// Bản xem trước chỉ rộng 2200 px. Khi phóng quá mức đó thì vẽ thêm bản đủ điểm ảnh cho nét
const sharp = canvas(); sharp.id = "sharp"; sharp.hidden = true; out.after(sharp);
let sharpTimer = 0, sharpRev = 0, sharpOk = false, sharpRun = false;
function sharpen(stale) {
  if (stale) { sharpRev++; sharpOk = false; sharp.hidden = true; }
  clearTimeout(sharpTimer);
  const need = level && !side && has() && actualWidth > out.width && parseFloat(frame.style.width) * devicePixelRatio > out.width * 1.05;
  if (!need) { sharp.hidden = true; return; }
  if (sharpOk) { sharp.hidden = false; return; }
  sharpTimer = setTimeout(async () => {
    if (busy || sharpRun) return sharpen(false);
    sharpRun = true; const rev = sharpRev, p = current();
    try {
      const c = await full(p), o = await decode(p.layers[0].src); if (rev !== sharpRev || p !== current()) return;
      sharp.width = c.width; sharp.height = c.height; ctx(sharp).drawImage(c, 0, 0);
      if (original.width !== c.width) { original.width = c.width; original.height = c.height; drawFit(ctx(original), o, c.width, c.height); }
      sharpOk = true;
    } catch { return; } finally { sharpRun = false; }
    sharpen(false);
  }, 350);
}
const paintSharp = window.paint;
window.paint = function () { paintSharp(); sharpen(true); };
// Space: bấm nhanh là phóng hoặc về vừa khung, giữ và kéo là dời ảnh
window.addEventListener("keydown", (e) => {
  if (e.code !== "Space" || !has() || typing(e.target) || e.target.matches?.('input[type="checkbox"],input[type="file"]') || document.querySelector("dialog[open]")) return;
  e.preventDefault(); if (e.repeat || space) return;
  space = { at: performance.now(), moved: false }; area.classList.add("hand");
});
function endSpace(tap) { if (!space) return; const s = space; space = null; area.classList.remove("hand"); if (tap && !s.moved && performance.now() - s.at < 400) zoomKey(); }
window.addEventListener("keyup", (e) => { if (e.code === "Space" && space) { e.preventDefault(); endSpace(true); } });
window.addEventListener("blur", () => { endSpace(false); endPan(); });
const endPan = () => { pan = null; area.classList.remove("drag"); };
area.addEventListener("pointerdown", (e) => {
  if (e.button || !has() || side || !frame.contains(e.target) || e.target.closest("#loops")) return;
  // Đang cầm cọ, chấm điểm hay kéo so sánh thì để công cụ đó làm việc, trừ khi giữ Space
  if (!space && (e.target === mask || wbPick || area.classList.contains("picking") || area.classList.contains("looping") || !split.hidden)) return;
  e.stopPropagation(); if (space) space.moved = true;
  pan = { x: e.clientX, y: e.clientY, l: area.scrollLeft, t: area.scrollTop, moved: !!space, id: e.pointerId };
  area.setPointerCapture(e.pointerId);
}, true);
area.addEventListener("pointermove", (e) => {
  if (!pan || e.pointerId !== pan.id) return; const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
  if (!pan.moved && Math.hypot(dx, dy) < 5) return;
  pan.moved = true; if (level) { area.classList.add("drag"); area.scrollTo(pan.l - dx, pan.t - dy); look = spot(); }
});
area.addEventListener("pointerup", (e) => { const p = pan; if (!p || e.pointerId !== p.id) return; endPan(); if (!p.moved) zoomKey(e.clientX, e.clientY); });
area.addEventListener("pointercancel", endPan);
// Ctrl + lăn chuột: phóng ngay tại con trỏ. Luôn chặn để trình duyệt không phóng cả giao diện
window.addEventListener("wheel", (e) => {
  if (!e.ctrlKey) return; e.preventDefault();
  if (!has() || !area.contains(e.target) || document.querySelector("dialog[open]")) return;
  const f = fitReal(), low = Math.min(f, 1), r = Math.min(16, Math.max(low, (level || f) * Math.exp(-e.deltaY * (e.deltaMode ? 0.06 : 0.002))));
  zoomTo(r <= f && f <= 1 ? 0 : r, e.clientX, e.clientY);
}, { passive: false });
function escKey() { if (wbPick) { wbPick = false; area.classList.remove("picking"); return gradePanel(); } if (beforeOn || !original.hidden) { leavePair(); compareMode(false); return zoomBy(0); } if (sec) return openSec(""); if (page) return $("tools").querySelector(".back button")?.click(); if (document.body.matches(".noL,.noR,.noF,.noT")) { document.body.classList.remove("noL", "noR", "noF", "noT"); return size(); } if (selection.size) { selection.clear(); renderList(); updateRun(); } }
// [tổ hợp, việc làm, mô tả, nhóm]. Dấu * là cho giữ phím để lặp
const KEYS = [
  ["ArrowLeft*", () => step(-1), "Ảnh trước", "Xem"], ["ArrowRight*", () => step(1), "Ảnh sau", "Xem"], ["Home", () => step("a"), "", ""], ["End", () => step("z"), "", ""],
  ["Backslash", beforeView, "Trước / sau", "Xem"], ["KeyY", () => pairView(), "Trước sau cạnh nhau", "Xem"], ["Shift+KeyY", () => check() && compare.onclick(), "Kéo so sánh", "Xem"],
  ["KeyZ", () => zoomKey(), "Phóng 100% / vừa khung (hoặc bấm Space, bấm vào ảnh)", "Xem"], ["Ctrl+Equal*", () => goZoom(1), "Phóng to", "Xem"], ["Ctrl+Minus*", () => goZoom(-1), "Thu nhỏ", "Xem"], ["Ctrl+Shift+Equal*", () => goZoom(1), "", ""], ["Ctrl+Shift+Minus*", () => goZoom(-1), "", ""], ["Ctrl+Digit0", () => goZoom(0), "Vừa khung", "Xem"], ["Ctrl+Numpad0", () => goZoom(0), "", ""], ["Ctrl+Alt+Digit0", () => has() && zoomTo(1), "Cỡ thật 100%", "Xem"], ["Ctrl+Alt+Numpad0", () => has() && zoomTo(1), "", ""], ["Ctrl+NumpadAdd*", () => goZoom(1), "", ""], ["Ctrl+NumpadSubtract*", () => goZoom(-1), "", ""],
  ["KeyF", () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()), "Toàn màn hình", "Xem"], ["KeyL", () => document.body.classList.toggle("dim", (dark = !dark)), "Nền tối / sáng", "Xem"],
  ["Tab", () => hideBars("noL", "noR"), "Ẩn hai bên", "Xem"], ["Shift+Tab", () => hideBars("noL", "noR", "noF", "noT"), "Ẩn tất cả thanh", "Xem"], ["F5", () => hideBars("noT"), "", ""], ["F6", () => hideBars("noF"), "Ẩn dải ảnh", "Xem"], ["F7", () => hideBars("noL"), "", ""], ["F8", () => hideBars("noR"), "", ""],
  ["KeyP", () => flagIt("giu"), "Giữ ảnh", "Chọn ảnh"], ["KeyX", () => flagIt("bo"), "Bỏ ảnh", "Chọn ảnh"], ["KeyU", () => flagIt(), "Bỏ dấu", "Chọn ảnh"], ["Shift+KeyP", () => flagIt("giu", 1), "Giữ và sang ảnh sau", "Chọn ảnh"], ["Shift+KeyX", () => flagIt("bo", 1), "Bỏ và sang ảnh sau", "Chọn ảnh"],
  ["KeyG", () => check() && cullBox(), "Lưới lọc ảnh", "Chọn ảnh"], ["KeyE", () => { leavePair(); compareMode(false); zoomBy(0); }, "Về xem một ảnh", "Chọn ảnh"], ["Ctrl+KeyA", () => { selection = new Set(photos); renderList(); updateRun(); }, "Chọn hết", "Chọn ảnh"], ["Ctrl+KeyD", () => { selection = new Set(); renderList(); updateRun(); }, "Bỏ chọn", "Chọn ảnh"], ["Delete", () => has() && removePhoto(), "Bỏ khỏi dự án", "Chọn ảnh"], ["Ctrl+Backspace", dropRejected, "Dọn ảnh đánh dấu Bỏ", "Chọn ảnh"],
  ["KeyD", () => check() && go(0), "Bảng chỉnh màu", "Chỉnh"], ["KeyR", () => check() && cropStart(), "Cắt ảnh", "Chỉnh"], ["KeyK", () => brushOn(false), "Cọ tô vùng", "Chỉnh"], ["KeyB", () => check() && loopToggle(), "Khoanh vùng, ghi yêu cầu", "Chỉnh"], ["KeyQ", () => brushOn(true), "Xóa vết, vật thừa", "Chỉnh"], ["KeyO", overlay, "Ẩn hiện vùng tô", "Chỉnh"], ["KeyV", bw, "Đen trắng", "Chỉnh"], ["KeyW", () => { if (!check()) return; go(0); wbPick = true; area.classList.add("picking"); gradePanel(); msg("Bấm vào chỗ đáng lẽ là trắng hoặc xám"); }, "Chấm điểm trắng", "Chỉnh"],
  ["Ctrl+KeyU", () => { if (!check()) return; go(0); autoTone(); }, "Tự cân sáng, màu", "Chỉnh"], ["Ctrl+Shift+KeyR", resetTone, "Đặt lại màu", "Chỉnh"],
  ["Comma*", () => slidePick(-1), "Thanh trượt trước", "Chỉnh"], ["Period*", () => slidePick(1), "Thanh trượt sau", "Chỉnh"], ["Minus*", () => slideBy(-1), "Giảm (Shift ×5)", "Chỉnh"], ["Equal*", () => slideBy(1), "Tăng (Shift ×5)", "Chỉnh"], ["Shift+Minus*", () => slideBy(-1, true), "", ""], ["Shift+Equal*", () => slideBy(1, true), "", ""], ["Semicolon", () => slideBy(0), "Về 0", "Chỉnh"],
  ["Ctrl+KeyZ*", () => backStep(-1), "Lùi", "Tệp và thao tác"], ["Ctrl+KeyY*", () => backStep(1), "Làm lại", "Tệp và thao tác"], ["Ctrl+Shift+KeyZ*", () => backStep(1), "", ""],
  ["Ctrl+Shift+KeyC", () => { if (check()) { copied = setNow(); msg("Đã chép thông số màu"); } }, "Chép thông số màu", "Tệp và thao tác"], ["Ctrl+Shift+KeyV", () => check() && pasteTo(chosen(), copied), "Dán thông số màu", "Tệp và thao tác"], ["Ctrl+Alt+KeyV", () => check() && (index ? pasteTo([current()], { grade: photos[index - 1].grade, tune: photos[index - 1].tune }) : msg("Đây là ảnh đầu tiên")), "Lấy màu của ảnh trước", "Tệp và thao tác"], ["Ctrl+Shift+KeyS", () => check() && (selection.size ? pasteTo(targets().filter((p) => p !== current()), setNow()) : msg("Chọn các ảnh cần đồng bộ trước")), "Đồng bộ màu ảnh đã chọn", "Tệp và thao tác"],
  ["Ctrl+Shift+KeyI", () => pick.click(), "Thêm ảnh", "Tệp và thao tác"], ["Ctrl+Shift+KeyE", () => check() && exportOpen(), "Xuất ảnh", "Tệp và thao tác"], ["Ctrl+KeyE", () => check() && psdOut(true), "Mở bằng Photoshop", "Tệp và thao tác"], ["Ctrl+KeyS", () => check() && saveProject(), "Lưu dự án", "Tệp và thao tác"], ["Ctrl+KeyO", () => library(), "Mở dự án", "Tệp và thao tác"], ["Ctrl+Comma", () => config.showModal(), "Cài đặt", "Tệp và thao tác"],
  ["Ctrl+Enter", () => tools.querySelector(".run")?.click(), "Chạy công cụ đang mở", "Tệp và thao tác"], ["Ctrl+Slash", () => keyBox(), "Bảng phím tắt", "Tệp và thao tác"], ["Shift+Slash", () => keyBox(), "", ""],
  ...["sua", "mau", "bo"].map((g, i) => ["Ctrl+Digit" + (i + 1), () => pickGroup(g), "", ""]),
];
const ZOOMKEY = /^Ctrl\+(Alt\+|Shift\+)?(Equal|Minus|NumpadAdd|NumpadSubtract|Digit0|Numpad0)$/;
const KEYMAP = new Map(KEYS.map((k) => [k[0].replace("*", ""), k]));
const nice = (k) => k.replace("*", "").split("+").map((x) => ({ ArrowLeft: "←", ArrowRight: "→", Backslash: "\\", Equal: "=", Minus: "−", Comma: ",", Period: ".", Semicolon: ";", Slash: "/", Delete: "Del", Backspace: "⌫" })[x] || x.replace(/^(Key|Digit)/, ""));
window.addEventListener("keydown", (e) => {
  const t = e.target, inBox = modal.open || config.open || saveBox.open || document.querySelector("dialog[open]");
  if (e.code === "Tab" && (inBox || typing(t) || t.matches?.(":focus-visible"))) return; // vẫn cho dùng Tab để đi giữa các nút
  if (e.code === "F5") e.preventDefault(); // tránh tải lại trang làm mất khóa đã dán
  // Phím phóng ảnh chạy cả khi đang gõ chữ hay đang chạy AI, và không để trình duyệt phóng cả giao diện. Ctrl 0 vẫn cho trình duyệt về 100%
  const combo = (e.ctrlKey || e.metaKey ? "Ctrl+" : "") + (e.altKey ? "Alt+" : "") + (e.shiftKey ? "Shift+" : "") + (e.code || (/^[a-z]$/i.test(e.key) ? "Key" + e.key.toUpperCase() : ""));
  if (ZOOMKEY.test(combo) || (combo === "KeyZ" && !inBox && (!typing(t) || t.matches("select")))) {
    if (!/^Ctrl\+(Digit|Numpad)0$/.test(combo)) e.preventDefault(); e.stopImmediatePropagation();
    const z = KEYMAP.get(combo); if (z && !inBox && (!e.repeat || z[0].endsWith("*"))) z[1](); return;
  }
  if (inBox) { if (modal.open && $("keyList") && e.code === "Slash" && (e.ctrlKey || e.shiftKey)) { e.preventDefault(); modal.close(); } return; }
  const mod = e.ctrlKey || e.metaKey;
  if (typing(t) && !(mod && ["Enter", "Slash"].includes(e.code)) && e.code !== "Escape") return;
  if (e.code === "Escape") { if (typing(t)) t.blur(); else if (!busy) escKey(); return; }
  if (t.type === "range" && /^(Arrow|Home|End)/.test(e.code)) return;
  if (["BracketLeft", "BracketRight"].includes(e.code) && e.shiftKey && !mod) { const f = $("feather"); if (f) { f.value = +f.value + (e.code === "BracketLeft" ? -2 : 2); held.feather = f.value; msg("Mềm mép " + f.value); } e.preventDefault(); return e.stopImmediatePropagation(); }
  const k = KEYMAP.get(combo); if (!k) return;
  e.preventDefault(); e.stopImmediatePropagation(); if ((e.repeat && !k[0].endsWith("*")) || busy) return;
  k[1]();
}, true);
function keyBox() {
  popup("Phím tắt", '<div id="keyList"></div><p>Bấm vào ảnh: phóng ngay chỗ đó, bấm lại để về vừa khung. Kéo ảnh để dời, đang cầm cọ thì giữ Space rồi kéo. Ctrl + lăn chuột: phóng tại con trỏ. [ và ]: cỡ cọ, thêm Shift: mềm mép. Alt khi tô: tẩy. Ctrl 1 đến 3: ba nút bên trái. Esc: quay lại.</p>'); modal.classList.add("wide");
  const G = {}; for (const [k, , n, g] of KEYS) if (n) (G[g] ??= []).push([k, n]);
  $("keyList").replaceChildren(...Object.entries(G).map(([g, L]) => { const d = document.createElement("section"), h = document.createElement("h3"); h.textContent = g; d.append(h, ...L.map(([k, n]) => { const r = document.createElement("div"), s = document.createElement("span"); s.textContent = n; r.append(s, ...nice(k).map((x) => Object.assign(document.createElement("kbd"), { textContent: x }))); return r; })); return d; }));
}
modal.addEventListener("close", () => modal.classList.remove("wide"));
// Dấu Giữ, Bỏ trên dải ảnh
const listKeys = window.renderList;
window.renderList = function () { listKeys(); [...strip.children].forEach((b, i) => { const f = photos[i]?.flag; b.classList.toggle("rej", f === "bo"); if (f) { const m = document.createElement("i"); m.className = "fl " + f; m.innerHTML = ic(f === "giu" ? "check" : "x"); b.append(m); } }); };
// Nhắc phím ngay trên chú thích của nút
for (const [t, k] of Object.entries({ "Hai bên": "Y", "Kéo so sánh": "Shift Y", "Vừa khung": "Ctrl 0", "Cỡ thật": "Z", "To ra": "Ctrl +", "Nhỏ lại": "Ctrl −", "Cắt ảnh": "R", "Đổi nền sáng tối": "L", "Làm lại": "Ctrl Y" })) { const b = bar.querySelector('[title="' + t + '"]'); if (b) b.title += " (" + k + ")"; }
for (const [id, k] of [["setBtn", "Ctrl ,"], ["openBtn", "Ctrl O"], ["addBtn", "Ctrl Shift I"], ["allBtn", "Ctrl A"], ["cullBtn", "G"], ["delBtn", "Del"]]) $(id).title += " (" + k + ")";
$("outBtn").title = "Xuất (Ctrl Shift E)"; [...dock.children].forEach((b, i) => (b.title = "Ctrl " + (i + 1)));
{ const b = btn("Phím tắt", () => { config.close(); keyBox(); }); b.title = "Ctrl /"; config.querySelector(".stack").append(b); }
