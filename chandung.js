"use strict";
// Synhon · Phong cách của tôi: thêm, sửa, nhân bản, xóa. Mọi mẫu nằm trong thư mục "Mau rieng"
// Trang phục và gợi ý dáng của ba mẫu cũ, dùng khi mẫu chưa có các ô này
const LOOK_BASE = {"Nền xanh than thanh lịch": ["Váy đen trơn không tay, cổ tròn, dáng ôm gọn, hoa tai ngọc trai nhỏ, dây chuyền mảnh.", "Đứng hơi nghiêng vai, một tay ôm ngang eo, tay kia chống khuỷu và chạm nhẹ cằm. Nhìn thẳng ống kính, cười mỉm."], "Á Đông thanh lãnh": ["Áo choàng vải lanh mỏng màu trắng ngà, cổ chéo, tay rộng. Tóc đen búi thấp sau gáy, vài sợi buông bên má, cài hoa mộc lan, không trang sức.", "Đứng xoay vai 3/4, mặt quay lại nhìn thẳng ống kính. Một tay nâng nhẹ bông mộc lan trước ngực, cười rất khẽ."], "Hàn trong trẻo": ["Áo hai dây trắng trơn. Tóc đen dài thả, mái thưa ngang mày, một chiếc nhẫn vàng mảnh.", "Ngồi chống hai khuỷu tay, hai bàn tay đỡ má, đầu nghiêng nhẹ. Nhìn thẳng ống kính, cười mỉm."]};
let cdProps = true, cdWear = false, lookGone = null;
PREF.cdProps = [() => cdProps, (v) => (cdProps = v !== false)]; PREF.cdWear = [() => cdWear, (v) => (cdWear = v === true)];
window.initialCat = () => "Tất cả";
window.loadMine = async function () {
  const a = await fetch("mau").then((r) => r.json()).catch(() => []), muc = await fetch("mau/muc").then((r) => r.json()).catch(() => ["Chân dung studio"]); collection.length = 0; lookCategories.splice(1); lookCategories.push(...muc);
  for (const m of a) { const [w, d] = LOOK_BASE[m.name] || ["", ""]; collection.push({ id: m.id, cat: m.cat, title: m.name, url: "mau/" + m.id + ".jpg?" + m.time, prompt: m.prompt || "", wear: m.wear ?? w, pose: m.pose ?? d, mine: true, outfits: Array.isArray(m.outfits) ? m.outfits : [] }); if (!lookCategories.includes(m.cat)) lookCategories.push(m.cat); }
};
const saveLook = async (d) => { const r = await fetch("mau", { method: "POST", body: JSON.stringify(d) }); if (!r.ok) throw Error("Không lưu được phong cách"); return (await r.json()).id; };
const lookJpg = async (f) => scalePic(limit(await decode(await read(f)), 1280)).toDataURL("image/jpeg", 0.9);
// ---- Bộ đồ của từng phong cách: tách từ ảnh mẫu bằng AI hoặc tải lên ----
const wearRefs = new WeakMap(), splitting = new Set(); let wearPick = {}, splitAll = null;
PREF.wearPick = [() => wearPick, (v) => (wearPick = v && typeof v === "object" ? v : {})];
// "": giữ đồ khách, "mau": đồ của mẫu khi chưa tách (đã tách thì dùng bộ tách), còn lại là mã bộ đồ
const pickOf = (a) => { const v = wearPick[a.id], cut = a.outfits?.findLast((x) => x.src === "tach")?.id; return v === "" || a.outfits?.some((x) => x.id === v) ? v : cut || (v === "mau" || (cdWear && a.wear) ? "mau" : ""); };
const setPick = (a, v) => { wearPick[a.id] = v; savePrefs(); };
// Có ảnh bộ đồ riêng thì che cả người mẫu ở ảnh phong cách để AI không lấy nhầm đồ
const wearHide = (f) => (wearRefs.has(f) ? (wearRefs.get(f) === "tach" ? "" : "dau") : refs.some((x) => wearRefs.has(x)) ? "all" : undefined);
async function putFit(look, d) { const r = await fetch("mau/do" + (d.img ? "" : "/xoa"), { method: "POST", body: JSON.stringify({ look, ...d }) }); if (!r.ok) throw Error(d.img ? "Không lưu được bộ đồ" : "Không xóa được bộ đồ"); const list = await r.json(); for (const t of new Set([...collection, activeLook])) if (t?.id === look) t.outfits = list; return list; }
const fitShown = (id) => libraryDialog.open && $("lookDetail") && activeLook?.id === id;
async function splitLook(a, signal) {
  if (splitting.has(a.id)) return; splitting.add(a.id); wearDraw(a.id); if (fitShown(a.id)) selectLook(activeLook); let bad = "";
  try {
    const pic = await flatPaint(await decode(await read(await readLook(a))), [], { model: imageModel(8), grade: $("grade").value, res: +res || 2048, more: "\n\nHandheld toys, food, flowers and backdrop objects are not part of the outfit: leave them out." }, signal);
    const dead = [];
    // Bộ tách hỏng của lần trước (ảnh người mẫu) thì dọn đi, chỉ sau khi đã lưu được bộ mới
    for (const x of a.outfits || []) if (x.src === "tach") try { if (await notSheet(asCanvas(await decode("mau/do/" + x.id + ".jpg")))) dead.push(x.id); } catch {}
    const used = new Set((a.outfits || []).filter((x) => !dead.includes(x.id)).map((x) => x.name)); let n = 1; const name = () => "Đồ tách" + (n > 1 ? " " + n : ""); while (used.has(name())) n++;
    const list = await putFit(a.id, { img: pic, src: "tach", name: name() }); setPick(a, list.at(-1).id); for (const id of dead) await putFit(a.id, { id }).catch(() => {});
  } catch (e) { bad = signal?.aborted ? "Đã dừng tách đồ" : "Chưa tách được đồ của " + a.title + ": " + e.message; if (!fitShown(a.id)) msg(bad); throw e; } finally { splitting.delete(a.id); if (!bad) await wearSync(a.id); else wearDraw(a.id); if (fitShown(a.id)) { selectLook(activeLook); if (bad) lookSay(bad); } }
}
const splitCost = (n = 1) => { const u = priceOf(n, 0, +res || 2048, imageModel(8)); return u ? " ≈ " + dong(u) : ""; };
async function splitMany() {
  if (splitAll) return splitAll.stop.abort(); const L = collection.filter((a) => (chosenCategory === "Tất cả" || a.cat === chosenCategory) && !a.outfits?.some((x) => x.src === "tach")); if (!L.length) return lookSay("Mọi mẫu ở đây đã có đồ tách");
  if (!needKey(false) || !confirm("Tách đồ cho " + L.length + " mẫu chưa có, mỗi mẫu một lượt vẽ" + splitCost(L.length) + ". Chạy luôn?")) return;
  const me = (splitAll = { stop: new AbortController(), done: 0, bad: 0, all: L.length }), next = L.slice(); let why = ""; splitBtn();
  await Promise.all([0, 1].map(async () => { while (next.length && !me.stop.signal.aborted) { try { await splitLook(next.shift(), AbortSignal.any([me.stop.signal, AbortSignal.timeout(360000)])); me.done++; } catch (e) { me.bad++; why = e.message; if (me.bad >= 3 && !me.done) me.stop.abort(); } splitBtn(); } }));
  splitAll = null; splitBtn(); msg("Đã tách đồ " + me.done + "/" + me.all + " mẫu" + (me.bad ? ". Lỗi gần nhất: " + why : ""));
}
function splitBtn() { const b = $("lookSplit"); if (b) b.textContent = splitAll ? "Dừng tách đồ (" + splitAll.done + "/" + splitAll.all + ")" : "Tách đồ cả mục"; }
// ---- Phong cách đang dùng: đổi bộ đồ ngay ở cột phải ----
let lookNow = null; // { id, file, dress, seg }: phong cách đang gắn, ảnh bộ đồ và câu trang phục trong yêu cầu
const lookLive = () => (lookNow && mode === 8 && refs[0] === lookNow.file ? collection.find((x) => x.id === lookNow.id) : null);
async function wearOf(a) {
  const pick = pickOf(a), fit = a.outfits?.find((x) => x.id === pick), wear = pick === "mau"; let dress = null;
  if (fit) { const r = await fetch("mau/do/" + fit.id + ".jpg"); if (!r.ok) throw Error("Không đọc được ảnh bộ đồ"); dress = new File([await r.blob()], fit.name + ".jpg", { type: "image/jpeg" }); wearRefs.set(dress, fit.src); }
  const seg = dress ? " TRANG PHỤC: ảnh tham chiếu thứ hai là bộ đồ cần mặc. Thay toàn bộ quần áo và phụ kiện của khách bằng đúng từng món trong ảnh đó: đúng kiểu, màu, chất vải, họa tiết, cổ áo, tay áo, độ dài, đủ món và mỗi món một chiếc, đeo đúng chỗ. Không thêm món khác. Không chép nền, cách bày đồ hay người mặc trong ảnh đó. Ảnh tham chiếu thứ nhất chỉ để lấy phông, ánh sáng, tông màu." : wear ? " Trang phục: " + (noHair(a.wear) || "theo đúng trang phục trong ảnh mẫu.") : " Giữ nguyên trang phục khách đang mặc: đúng kiểu, màu, ren và hoa văn.";
  return { pick, fit, wear, dress, seg };
}
const wearDraw = (id) => { const a = lookLive(), old = tools?.querySelector(":scope > .wbox"); if (a && a.id === id && old) old.replaceWith(wearPanel(a)); };
function wearPanel(a) { const box = wearRow(a); box.classList.add("stay"); return box; }
// Đổi ảnh bộ đồ và đúng câu trang phục, giữ nguyên phần yêu cầu người dùng tự gõ
let wearTurn = 0;
async function wearSync(id) {
  const a = lookLive(), turn = ++wearTurn; if (!a || a.id !== id) return;
  try {
    const now = lookNow, w = await wearOf(a); if (turn !== wearTurn || lookNow !== now || lookLive()?.id !== id) return;
    const at = refs.indexOf(now.dress), had = now.dress && at > 0;
    if (w.dress && !had && refs.length + styleRefs.length + syncRefs.length >= 3) { msg("Đã đủ 3 ảnh tham chiếu. Bỏ bớt một ảnh rồi chọn lại bộ đồ."); setPick(a, now.pick); return wearDraw(id); }
    if (had) refs.splice(at, 1); if (w.dress) refs.splice(1, 0, w.dress);
    const t = prompts[8] || ""; prompts[8] = t.includes(now.seg) ? t.replace(now.seg, () => w.seg) : t + "\nƯu tiên câu này hơn mọi yêu cầu trang phục phía trên:" + w.seg;
    pickd[8].trangphuc = w.wear || w.dress ? 1 : 0; Object.assign(now, { dress: w.dress, seg: w.seg, pick: w.pick }); panel();
    msg(w.fit ? "Sẽ mặc bộ " + w.fit.name : w.wear ? "Sẽ mặc đồ của mẫu" : "Giữ đồ khách đang mặc");
  } catch (e) { msg(e.message); }
}
// Hàng chọn bộ đồ: có view là trong cửa sổ Phong cách, không có là ở cột phải
function wearRow(a, view) {
  const again = () => { if (fitShown(a.id)) selectLook(activeLook); return wearSync(a.id); }, say = (t) => (view ? lookSay(t) : msg(t));
  const box = document.createElement("div"), rail = document.createElement("div"), row = document.createElement("div"), up = document.createElement("input"), now = pickOf(a), wait = splitting.has(a.id); box.className = "wbox"; rail.className = "wrail"; row.className = "row";
  const card = (v, name, src, x) => {
    const d = document.createElement("div"), b = btn("", () => { setPick(a, v); again(); }), s = document.createElement("span"); d.className = x ? "wt fit" : "wt"; b.setAttribute("aria-pressed", now === v); b.classList.toggle("on", now === v); s.textContent = name; b.title = name;
    if (src) { const im = new Image(); im.src = src; im.alt = ""; im.loading = "lazy"; b.append(im); } else { const i = document.createElement("i"); i.innerHTML = ic(v ? "shirt" : "user-round"); b.append(i); } b.append(s); d.append(b);
    if (x) d.append(iconBtn("trash-2", "Xóa bộ đồ " + name, async () => { if (!confirm('Xóa bộ đồ "' + name + '"?')) return; try { await putFit(a.id, { id: x.id }); again(); } catch (e) { say(e.message); } })); return d;
  };
  setTimeout(() => { const e = rail.querySelector(".on"); if (e) rail.scrollLeft = e.parentElement.offsetLeft - rail.offsetLeft - 100; }); rail.append(card("", "Giữ đồ khách"), ...(a.outfits?.some((x) => x.src === "tach") ? [] : [card("mau", "Đồ của mẫu")]), ...(a.outfits || []).map((x) => card(x.id, x.name, "mau/do/" + x.id + ".jpg", x)));
  if (view && now && now !== "mau") view.src = "mau/do/" + now + ".jpg";
  const cut = btn(wait ? "Đang tách đồ…" : "Tách đồ từ ảnh mẫu" + splitCost(), () => { if (needKey(false)) splitLook(a).catch(() => {}); }); cut.disabled = wait;
  up.type = "file"; up.accept = "image/jpeg,image/png,image/webp"; up.hidden = true; up.onchange = async () => { const f = up.files[0]; if (!f) return; try { const list = await putFit(a.id, { img: await lookJpg(f), src: "tai", name: f.name.replace(/\.[^.]+$/, "") || "Đồ tải lên" }); setPick(a, list.at(-1).id); again(); } catch (e) { say(e.message); } };
  row.append(cut, btn("Tải bộ đồ lên", () => up.click())); const sty = document.createElement("div"), pic = new Image(), nm = document.createElement("span"), tick = document.createElement("i"); sty.className = "wsty"; pic.src = a.url; pic.alt = ""; nm.innerHTML = "<small>Phong cách</small><b></b>"; nm.lastChild.textContent = a.title; tick.innerHTML = ic("check"); sty.append(pic, nm, tick);
  box.append(sty, Object.assign(document.createElement("b"), { textContent: "Kèm bộ đồ" }), rail, Object.assign(document.createElement("small"), { textContent: "Sẽ dùng: phông, ánh sáng của mẫu + " + (!now ? "đồ khách đang mặc" : now === "mau" ? "đồ của mẫu" : "bộ " + a.outfits.find((x) => x.id === now).name) }), row); return box;
}
const iconBtn = (icon, title, fn, cls = "") => { const b = btn("", (e) => { e.stopPropagation(); fn(); }); b.innerHTML = ic(icon); b.title = title; b.setAttribute("aria-label", title); b.className = cls; return b; };
// ---- Các mục: thêm, đổi tên, xóa ----
let catEdit = null; // null: không gõ, "": thêm mục, tên: đổi tên mục đó
const lookSay = (t) => ($("lookMessage") ? ($("lookMessage").textContent = t) : msg(t));
async function saveCats(list, from, to) { const r = await fetch("mau/muc", { method: "POST", body: JSON.stringify({ list, from, to }) }); if (!r.ok) throw Error("Không lưu được mục"); await loadMine(); }
function drawCats() {
  const box = $("lookCats"), pick = (c) => { chosenCategory = c; catEdit = null; $("lookCards").scrollTop = 0; renderLooks(); };
  const form = () => {
    const f = document.createElement("form"), i = document.createElement("input"), e = document.createElement("span"), old = catEdit; f.className = "catForm"; i.maxLength = 40; i.placeholder = "Tên mục, ví dụ: Ảnh cưới"; i.value = old; i.setAttribute("aria-label", old ? "Tên mới của mục" : "Tên mục mới"); e.setAttribute("role", "status");
    const ok = btn("Lưu", () => {}); ok.type = "submit"; const no = btn("Hủy", () => { catEdit = null; renderLooks(); }); no.type = "button"; i.onkeydown = (k) => { k.stopPropagation(); if (k.key === "Escape") { k.preventDefault(); no.click(); } };
    f.onsubmit = async (v) => {
      v.preventDefault(); const n = i.value.trim(), L = lookCategories.slice(1); if (!n) return (e.textContent = "Gõ tên mục"); if (n === old) return no.click(); if (lookCategories.some((c) => c !== old && c.toLowerCase() === n.toLowerCase())) return (e.textContent = "Đã có mục này");
      ok.disabled = true; try { await saveCats(old ? L.map((c) => (c === old ? n : c)) : [...L, n], old || undefined, old ? n : undefined); pick(n); } catch (x) { e.textContent = x.message; ok.disabled = false; }
    };
    f.append(i, ok, no, e); setTimeout(() => { i.focus(); i.select(); }); return f;
  };
  const out = []; for (const c of lookCategories) {
    if (catEdit && c === catEdit) { out.push(form()); continue; } const b = btn(c, () => pick(c), c === chosenCategory); b.setAttribute("aria-pressed", c === chosenCategory); out.push(b);
    if (c === chosenCategory && c !== "Tất cả" && catEdit === null) out.push(iconBtn("pencil", "Đổi tên mục " + c, () => { catEdit = c; renderLooks(); }, "catBtn"), iconBtn("trash-2", "Xóa mục " + c, () => dropCat(c), "catBtn"));
  }
  if (catEdit === "") out.push(form()); else { const b = btn("＋ Thêm mục", () => { catEdit = ""; renderLooks(); }); b.className = "catAdd"; out.push(b); } box.replaceChildren(...out);
}
async function dropCat(c) {
  const n = collection.filter((t) => t.cat === c).length; if (n) return alert('Mục "' + c + '" còn ' + n + " phong cách. Xóa hoặc chuyển chúng sang mục khác trước.");
  if (!confirm('Xóa mục "' + c + '"?')) return; try { await saveCats(lookCategories.slice(1).filter((x) => x !== c)); chosenCategory = "Tất cả"; renderLooks(); } catch (e) { lookSay(e.message); }
}
// ---- Cửa sổ Phong cách ----
window.openLooks = function (cat = "Tất cả", a = null) {
  if (busy) return msg("Chờ xử lý xong để đổi phong cách"); chosenCategory = lookCategories.includes(cat) ? cat : "Tất cả"; lookFilter = ""; catEdit = null; activeLook = a || collection.find((t) => t.id === activeLook?.id) || collection[0] || null;
  libraryDialog.innerHTML = '<div class="bookTop"><h2>Phong cách</h2><input id="lookSearch" placeholder="Tìm phong cách…"><button id="lookSplit"></button><button class="gold" id="lookAdd">＋ Thêm phong cách</button><button id="lookClose">Đóng ×</button></div><div id="lookCats"></div><div id="lookUndo" hidden></div><div class="bookBody"><div id="lookCards"></div><div id="lookDetail"></div></div>';
  $("lookSearch").oninput = (e) => { lookFilter = e.target.value; renderLooks(); }; $("lookAdd").onclick = () => editLook(); $("lookSplit").onclick = splitMany; $("lookSplit").title = "AI tách quần áo, phụ kiện của mọi mẫu trong mục đang xem ra ảnh nền trắng"; splitBtn(); $("lookClose").onclick = () => libraryDialog.close(); libraryDialog.classList.remove("zoomed"); renderLooks(); if (!libraryDialog.open) libraryDialog.showModal();
};
window.renderLooks = function () {
drawCats();
  const u = $("lookUndo"); u.hidden = !lookGone; u.replaceChildren(); if (lookGone) u.append("Đã xóa " + lookGone.name, btn("Hoàn tác", async () => { const g = lookGone; lookGone = null; try { const { fits = [], ...look } = g, id = await saveLook(look); for (const x of fits) await putFit(id, x); await loadMine(); openLooks("Tất cả", collection.find((t) => t.id === id)); panel(); } catch (e) { lookGone = g; $("lookMessage") ? ($("lookMessage").textContent = e.message) : msg(e.message); } }));
  const q = cleanStr(lookFilter), L = collection.filter((t) => (chosenCategory === "Tất cả" || t.cat === chosenCategory) && cleanStr(t.title + " " + t.cat + " " + t.prompt).includes(q)), box = $("lookCards");
  box.replaceChildren(...L.map((a) => { const d = document.createElement("div"), b = btn("", () => selectLook(a)), im = new Image(), t = document.createElement("span"), s = document.createElement("span"); d.className = "lc"; d.dataset.key = a.id; im.loading = "lazy"; im.src = a.url; im.alt = ""; s.textContent = a.title; b.className = "pick"; b.append(im, s); b.ondblclick = () => useLook(); t.className = "lt"; t.append(iconBtn("pencil", "Sửa " + a.title, () => editLook(a)), iconBtn("trash-2", "Xóa " + a.title, () => dropLook(a))); d.append(b, t); return d; }));
  if (!L.length) { const p = document.createElement("div"); p.className = "lnone"; p.append(lookFilter.trim() ? "Không tìm thấy phong cách nào" : chosenCategory === "Tất cả" ? "Chưa có phong cách nào" : "Mục " + chosenCategory + " chưa có phong cách nào", ...(lookFilter.trim() ? [] : [btn("＋ Thêm phong cách", () => editLook())])); box.append(p); $("lookDetail").replaceChildren(); return; }
  selectLook(L.find((t) => t.id === activeLook?.id) || L[0]);
};
window.selectLook = function (a) {
  activeLook = a; const d = $("lookDetail"), v = new Image(); v.id = "lookView"; v.src = a.url; v.alt = a.title; v.onclick = () => libraryDialog.classList.toggle("zoomed");
  for (const c of $("lookCards").children) { c.classList.toggle("active", c.dataset.key === a.id); c.querySelector(".pick")?.setAttribute("aria-pressed", c.dataset.key === a.id); }
  const h = document.createElement("div"), t = document.createElement("div"), out = [v, h]; h.className = "lhead"; t.append(Object.assign(document.createElement("b"), { id: "lookTitle", textContent: a.title }), Object.assign(document.createElement("small"), { textContent: a.cat }));
  h.append(t, iconBtn("pencil", "Sửa", () => editLook(a)), iconBtn("copy", "Nhân bản", () => editLook(a, true)), iconBtn("trash-2", "Xóa", () => dropLook(a)));
  for (const [k, x] of [["Phông, ánh sáng, màu", a.prompt], ["Trang phục", a.wear], ["Gợi ý dáng khi chụp", a.pose]]) if (x) { const p = document.createElement("p"); p.append(Object.assign(document.createElement("b"), { textContent: k + ": " }), x); out.push(p); }
  if (!a.prompt) out.push(Object.assign(document.createElement("p"), { className: "lwarn", textContent: "Chưa có mô tả. App xóa người mẫu trước khi gửi, nên có mô tả thì kết quả sát hơn nhiều." }));
  out.splice(2, 0, wearRow(a, v)); const k = tick("Giữ hoa, bánh, đồ trên bàn và đạo cụ", cdProps, (x) => { cdProps = x; savePrefs(); }, "Tắt thì được dọn trống tiền cảnh"), go = btn("Dùng phong cách này", () => useLook()); go.id = "lookAI"; go.className = "gold";
  const m = document.createElement("details"), r = document.createElement("div"), l = document.createElement("label"), o = document.createElement("output"), i = document.createElement("input"), p = btn("Xem thử", () => (v.dataset.preview ? selectLook(a) : ((v.src = a.url), previewLook()))); m.innerHTML = "<summary>Chỉ áp màu của mẫu, miễn phí</summary>"; m.className = "lcolor"; r.className = "row"; p.id = "lookPreview"; i.type = "range"; i.min = 0; i.max = 100; i.value = Math.round(lookStrength * 100); o.value = i.value + "%"; i.oninput = () => { lookStrength = i.value / 100; o.value = i.value + "%"; if (v.dataset.preview) previewLook(); }; l.append("Mức phối màu ", o, i); r.append(p, btn("Áp màu", () => applyLook(false)), btn("Áp cả bộ", () => applyLook(true))); m.append(l, r);
  const n = Object.assign(document.createElement("p"), { id: "lookMessage" }); n.setAttribute("role", "status"); d.replaceChildren(...out, k, go, n, m); d.scrollTop = 0;
};
async function dropLook(a) {
  if (!confirm('Xóa phong cách "' + a.title + '"?')) return;
  try {
    const f = await readLook(a), img = await lookJpg(f).catch(() => null), fits = await Promise.all((a.outfits || []).map(async (x) => ({ name: x.name, src: x.src, img: (await decode("mau/do/" + x.id + ".jpg").then((c) => asCanvas(c).toDataURL("image/jpeg", 0.92))) }))).catch(() => []), r = await fetch("mau/xoa", { method: "POST", body: JSON.stringify({ id: a.id }) }); if (!r.ok) throw Error("Không xóa được phong cách");
    lookGone = img ? { name: a.title, cat: a.cat, prompt: a.prompt, wear: a.wear, pose: a.pose, img, fits } : null; const i = collection.indexOf(a); await loadMine(); openLooks(chosenCategory, collection[Math.min(i, collection.length - 1)]); panel();
  } catch (e) { $("lookMessage") ? ($("lookMessage").textContent = e.message) : msg(e.message); }
}
// ---- Thêm và sửa ----
let lookPut = null;
window.editLook = function (a, copy = false) {
  if (libraryDialog.open) libraryDialog.close(); let img = null, url = a?.url || "", dirty = false; const isNew = !a || copy;
  popup(a ? (copy ? "Nhân bản phong cách" : "Sửa phong cách") : "Thêm phong cách", '<div class="lform"><div class="lside"><button id="mDrop"><span></span></button><div class="row"><button id="mPick">Chọn ảnh</button><button id="mView">Ảnh đang mở</button></div><button id="mAI"></button><input type="file" id="mFile" accept="image/jpeg,image/png,image/webp" hidden></div><div class="stack"><label>Tên<input id="mName" maxlength="60" placeholder="Ví dụ: Nền kem nắng nhẹ"></label><label>Mục<select id="mCat"></select></label><label>Phông, ánh sáng, màu<textarea id="mPrompt" rows="6" maxlength="4000" placeholder="Phông màu gì, chất liệu gì, sáng từ đâu, mềm hay gắt, tông màu ấm hay lạnh…"></textarea></label><label>Trang phục <small>chỉ gửi khi bật Đổi cả trang phục</small><textarea id="mWear" rows="2" maxlength="1000"></textarea></label><label>Gợi ý dáng khi chụp <small>chỉ để bạn xem, không gửi AI</small><textarea id="mPose" rows="2" maxlength="1000"></textarea></label><p id="mMsg" role="status"></p><div class="row"><button class="gold" id="mSave">Lưu</button><button id="mBack">Hủy</button></div></div></div>');
  const say = (t) => ($("mMsg").textContent = t), show = () => { const b = $("mDrop"); b.style.backgroundImage = img || url ? 'url("' + (img || url) + '")' : ""; b.classList.toggle("has", !!(img || url)); b.firstChild.textContent = img || url ? "Đổi ảnh" : "Kéo ảnh vào đây, bấm để chọn, hoặc Ctrl V"; };
  for (const c of lookCategories.slice(1)) $("mCat").add(new Option(c, c)); if (!$("mCat").length) $("mCat").add(new Option("Chân dung studio", "Chân dung studio"));
  $("mName").value = a ? (copy ? (a.title + " 2").slice(0, 60) : a.title) : ""; $("mCat").value = a?.cat || (chosenCategory !== "Tất cả" && lookCategories.includes(chosenCategory) ? chosenCategory : lookCategories[1]) || "Chân dung studio"; $("mPrompt").value = a?.prompt || ""; $("mWear").value = a?.wear || ""; $("mPose").value = a?.pose || ""; $("mAI").innerHTML = ic("sparkles") + "<span>AI viết mô tả từ ảnh</span>"; show();
  lookPut = async (f) => { if (!f || !/^image\/(jpeg|png|webp)$/.test(f.type)) return say("Cần ảnh JPG, PNG hoặc WebP"); try { img = await lookJpg(f); dirty = true; say(""); show(); } catch { say("Không đọc được ảnh này"); } };
  $("mFile").onchange = (e) => { lookPut(e.target.files[0]); e.target.value = ""; }; $("mPick").onclick = $("mDrop").onclick = () => $("mFile").click(); $("mView").onclick = () => { if (!current()) return say("Chưa mở ảnh nào"); img = scalePic(limit(out, 1280)).toDataURL("image/jpeg", 0.9); dirty = true; show(); };
  $("mDrop").ondragover = (e) => e.preventDefault(); $("mDrop").ondrop = (e) => { e.preventDefault(); e.stopPropagation(); lookPut(e.dataTransfer.files[0]); };
  for (const k of ["mName", "mCat", "mPrompt", "mWear", "mPose"]) $(k).addEventListener("input", () => { dirty = true; say(""); });
  $("mAI").onclick = async () => {
    if (!img && !url) return say("Chọn ảnh trước"); if (!readModel() || !via(readModel())) return say("Cần khóa AI đọc được ảnh. Mở Cài đặt, dán khóa rồi bấm Kết nối."); if ([$("mPrompt"), $("mWear"), $("mPose")].some((e) => e.value.trim()) && !confirm("Thay phần chữ đang có bằng mô tả của AI?")) return;
    $("mAI").disabled = true; say("AI đang xem ảnh…"); const at = $("mAI");
    try {
      const t = await askVision('Đây là ảnh mẫu phong cách của một studio chân dung. Viết lại để người khác dựng đúng phong cách này cho một khách khác. Trả về đúng một đối tượng JSON tiếng Việt với các khóa: ten (tên phong cách, dưới 6 từ), mo_ta (4 đến 7 câu: phông và chất liệu, màu phông, đạo cụ nền, hướng và độ mềm của sáng, bóng, tương phản, tông màu, cách da bắt sáng. TUYỆT ĐỐI không tả gương mặt, kiểu tóc, dáng, tay hay danh tính người mẫu), trang_phuc (1 câu tả trang phục và phụ kiện, không nhắc tóc), dang (1 câu gợi ý dáng chụp).', [await decode(img || url)], AbortSignal.timeout(120000)), j = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)); if ($("mAI") !== at) return;
      const s = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : ""); if (!s(j.mo_ta, 4000)) throw Error("AI không trả mô tả, hãy thử lại"); $("mPrompt").value = s(j.mo_ta, 4000); $("mWear").value = s(j.trang_phuc, 1000); $("mPose").value = s(j.dang, 1000); if (!$("mName").value.trim()) $("mName").value = s(j.ten, 60); dirty = true; say("AI đã viết xong. Đọc lại rồi bấm Lưu.");
    } catch (e) { if ($("mAI") === at) say(e instanceof SyntaxError ? "AI trả lời sai mẫu, hãy thử lại" : e.message); } finally { at.disabled = false; }
  };
  $("mBack").onclick = () => { if (dirty && !confirm("Bỏ các thay đổi chưa lưu?")) return; dirty = false; modal.close(); openLooks(chosenCategory, a); };
  $("mSave").onclick = async () => {
    const name = $("mName").value.trim(), cat = $("mCat").value.trim() || "Chân dung studio"; if (!name) { say("Đặt tên cho phong cách"); return $("mName").focus(); } if (!img && !url) return say("Chọn ảnh mẫu");
    if (collection.some((t) => t.title.toLowerCase() === name.toLowerCase() && (isNew || t.id !== a.id))) { say("Đã có phong cách tên này, đặt tên khác"); return $("mName").focus(); }
    $("mSave").disabled = true;
    try { const id = await saveLook({ id: isNew ? undefined : a.id, name, cat, prompt: $("mPrompt").value.trim(), wear: $("mWear").value.trim(), pose: $("mPose").value.trim(), img: img || (copy ? await lookJpg(await readLook(a)) : null) }); dirty = false; await loadMine(); modal.close(); openLooks(chosenCategory === cat ? cat : "Tất cả", collection.find((t) => t.id === id)); panel(); } catch (e) { say(e.message); $("mSave").disabled = false; }
  };
  setTimeout(() => $("mName")?.focus());
};
document.addEventListener("paste", (e) => { if (!modal.open || !$("mDrop")) return; const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith("image/")); if (f) { e.preventDefault(); e.stopImmediatePropagation(); lookPut?.(f); } }, true);
// ---- Dùng phong cách ----
window.useLook = async function () {
  const a = activeLook; if (!a) return;
  try {
    const file = await readLook(a);
    if ([14, 13].includes(mode) || (mode === SM && pickd[SM].look === "mau")) { if (styleRefs.length >= 3) styleRefs.pop(); styleRefs.push(file); libraryDialog.close(); panel(); return msg("Đã gắn mẫu " + a.title); }
    if (refs.length + styleRefs.length + syncRefs.length && !confirm("Bỏ các ảnh mẫu đang chọn để dùng phong cách này?")) return;
    const { pick, fit, wear, dress, seg } = await wearOf(a); if (mode !== 8) go(8); refs.length = styleRefs.length = syncRefs.length = 0; refs.push(file); if (dress) refs.push(dress); lookNow = { id: a.id, file, dress, seg, pick };
    Object.assign(pickd[8], { sang: "mau", dang: 1, dangnhe: 0, dangmanh: 0, bocuc: 0, rong: 0, trangphuc: wear || dress ? 1 : 0 });
    prompts[8] = "Chuyển ảnh chính sang phong cách " + a.title + ". " + noHair((a.prompt || "Lấy phông, ánh sáng và tông màu của ảnh mẫu.").replace(/\s*Khung dọc[^.]*\./g, "")) + seg + (cdProps ? " BẮT BUỘC giữ nguyên mọi đồ vật và đạo cụ ở phía trước và trong tay (hoa, bánh, ruy băng, đồ trên bàn, mặt bàn), đủ món, đúng vị trí, đúng kích thước và màu. Chỉ thay phông phía sau người và ánh sáng." : " Được dọn bỏ đồ vật ở tiền cảnh cho hợp phong cách.") + " Giữ đúng người trong ảnh chính, đủ số người.";
    libraryDialog.close(); panel(); msg("Đã chọn phong cách " + a.title + (dress ? ", mặc bộ " + fit.name : "") + ". Xem lại yêu cầu rồi bấm chạy.");
  } catch (e) { $("lookMessage") ? ($("lookMessage").textContent = e.message) : msg(e.message); }
};
// Hàng phong cách trong cột phải
window.galleryPanel = function () {
  if (!tools || tools.querySelector(".lookShelf") || ![1, 2, 3, 4, 5, 6, 8, 10, 11, 13, 14].includes(mode)) return;
  const g = document.createElement("div"), r = document.createElement("div"); g.className = "lookShelf"; r.className = "lookRail"; g.append(btn("Phong cách ›", () => openLooks()), r);
  for (const a of collection.slice(0, 10)) { const b = btn("", () => openLooks("Tất cả", a)), im = new Image(); im.src = a.url; im.alt = a.title; b.title = a.title; b.append(im); r.append(b); } r.append(iconBtn("plus", "Thêm phong cách", () => editLook(), "ladd")); tools.prepend(g); const on = lookLive(); if (on) g.after(wearPanel(on));
};
// Không có ảnh mẫu thì thiết lập bám vào phần mô tả
const ruleIn = window.toolRules;
window.toolRules = function () { const t = ruleIn(); return mode === 8 && !refs.length && !styleRefs.length && t ? t.replace(/(của |theo )?(bố cục của )?ảnh mẫu/gi, (m) => (/bố cục/i.test(m) ? "bố cục trong mô tả" : /^của /i.test(m) ? "trong mô tả" : "theo mô tả")) : t; };
loadMine().then(() => panel());
