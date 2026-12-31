"use strict";
// Synhon 4 · Tự lưu, PSD có mặt nạ và ICC, Photoshop hai chiều, mẫu riêng, 6K
const PREF = { clean: [() => autoClean, (v) => (autoClean = v === true)], read: [() => readMode, (v) => (readMode = READS[v] ? v : "ky")], parallel: [() => parallel, (v) => (parallel = Math.min(4, Math.max(1, +v || 2)))], zone: [() => faceZone, (v) => (faceZone = ["loi", "mat", "toc"].includes(v) ? v : "mat")], light: [() => faceLight, (v) => (faceLight = LIGHT[v] ? v : "vua")], model: [() => $("modelId").value, (v) => v && ($("modelId").value = v)], vision: [() => $("visionId").value, (v) => ($("visionId").value = v || "")] };
$("modelId").insertAdjacentHTML("afterend", '<label>Mô hình đọc ảnh • /v1/chat/completions</label><input id="visionId" list="ids" placeholder="Chọn mô hình xem được ảnh"><label class="tick"></label>');
window.saveSettings = function () {
  fetch("settings", { method: "POST", body: JSON.stringify({ custom, styles: JSON.parse(localStorage.lumiStyles || "{}"), prefs: Object.fromEntries(Object.entries(PREF).map(([k, [g]]) => [k, g()])) }) }).catch(() => msg("Không lưu được thiết lập"));
};
const savePrefs = () => saveSettings();
$("modelId").addEventListener("change", savePrefs);
$("visionId").addEventListener("change", savePrefs);
const loadOld = $("loadModels").onclick;
$("loadModels").onclick = async () => {
  await loadOld();
  const ids = [...$("ids").options].map((o) => o.value);
  if (ids.length && !$("visionId").value) {
    const v = ids.filter((n) => !/image|imagine|embed|audio|tts|whisper|video|veo|sora|rerank/i.test(n));
    $("visionId").value = v.find((n) => /gemini.*flash/i.test(n)) || v.find((n) => /gpt-[4-9].*mini/i.test(n)) || v.find((n) => /gemini|gpt-[4-9]|claude|qwen.*vl/i.test(n)) || "";
    if ($("visionId").value) { $("apiStatus").textContent += " · Gợi ý mô hình đọc ảnh: " + $("visionId").value; savePrefs(); }
  }
};
// Dữ liệu dự án cũ hoặc từ tệp ngoài được làm sạch trước khi hiển thị
const cleaned = new WeakSet(), showOld = window.show;
window.show = function (i) {
  for (const p of photos) if (!cleaned.has(p)) { cleaned.add(p); p.grade = cleanGrade(p.grade); if (p.reading && typeof p.reading.text !== "string") p.reading = undefined; if (!Array.isArray(p.qa?.list)) p.qa = undefined; if (!["giu", "bo"].includes(p.flag)) p.flag = undefined; if (typeof p.lastPrompt !== "string") delete p.lastPrompt; for (const l of p.layers) if (l.reads && !Object.values(l.reads).every((t) => typeof t === "string")) delete l.reads; for (const l of p.layers) if (l.mask && !/^data:image\/png;base64,/.test(l.mask)) delete l.mask; }
  autosaveSoon();
  return showOld(i);
};
// ---- Tự lưu: mỗi lớp là một tệp, chỉ ghi phần mới ----
// Vừa cập nhật tại chỗ thì lưu tiếp vào đúng bản tự lưu cũ
const session = sessionStorage.synhonPhien || crypto.randomUUID(), sent = new Set();
let saveTimer, saving = false;
function autosaveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(autosave, 6000); }
async function autosave() {
  if (!photos.length) return;
  if (saving) return autosaveSoon();
  saving = true;
  try {
    const man = { time: Date.now(), index, cover: await coverOf(photos).catch(() => ""), photos: [] };
    for (const p of [...photos]) {
      const q = { name: p.name, pos: p.pos, tune: p.tune, grade: p.grade, retouch: p.retouch, reading: p.reading, qa: p.qa, flag: p.flag, layers: [] };
      for (const l of p.layers) {
        l.id ??= crypto.randomUUID();
        const { src, ...rest } = l;
        if (!sent.has(l.id)) { const r = await fetch("autosave/blob/" + l.id, { method: "POST", body: src }); if (!r.ok) throw Error(); sent.add(l.id); }
        q.layers.push(rest);
      }
      man.photos.push(q);
    }
    const r = await fetch("autosave/" + session, { method: "POST", body: JSON.stringify(man) });
    if (!r.ok) throw Error();
    $("saved").textContent = "Đã tự lưu " + new Date().toLocaleTimeString("vi", { hour: "2-digit", minute: "2-digit" });
  } catch { $("saved").textContent = "Chưa tự lưu được"; }
  finally { saving = false; }
}
async function recoverList(box) {
  const a = await (await fetch("autosave")).json().catch(() => []);
  for (const s of a.filter((s) => s.id !== session)) { const b = btn("", () => recoverSession(s)), t = document.createElement("span"); b.className = "pc"; t.textContent = new Date(s.time).toLocaleString("vi") + " · " + s.count + " ảnh"; b.append(coverBox(s.cover), t); box.append(b); }
}
function recoverSession(s) {
    if (busy || (photos.length && !confirm("Thay dự án đang mở?"))) return;
    modal.close();
    run(async () => {
      const m = await (await fetch("autosave/" + s.id)).json(), list = [];
      for (const p of m.photos) { for (const l of p.layers) { l.src = await (await fetch("autosave/blob/" + l.id)).text(); if (!/^data:image\/(jpeg|png|webp);base64,/.test(l.src)) throw Error("Bản tự lưu bị thiếu ảnh"); sent.add(l.id); } list.push(p); }
      selection.clear(); photos = list; await show(Math.min(m.index, list.length - 1)); msg("Đã khôi phục " + list.length + " ảnh");
    });
}
const libOld = window.library;
window.library = function () { libOld(); const h = document.createElement("h3"), d = document.createElement("div"); h.textContent = "Bản tự lưu"; d.className = "stack"; $("shelf").after(h, d); recoverList(d); };
// ---- Màu ICC và xuất ảnh ----
const ICC = Uint8Array.from(atob("AAACTGxjbXMEQAAAbW50clJHQiBYWVogB+oADAAcAAYAGwApYWNzcEFQUEwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPbWAAEAAAAA0y1sY21zAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALZGVzYwAAAQgAAAA2Y3BydAAAAUAAAABMd3RwdAAAAYwAAAAUY2hhZAAAAaAAAAAsclhZWgAAAcwAAAAUYlhZWgAAAeAAAAAUZ1hZWgAAAfQAAAAUclRSQwAAAggAAAAgZ1RSQwAAAggAAAAgYlRSQwAAAggAAAAgY2hybQAAAigAAAAkbWx1YwAAAAAAAAABAAAADGVuVVMAAAAaAAAAHABzAFIARwBCACAAYgB1AGkAbAB0AC0AaQBuAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAADAAAAAcAE4AbwAgAGMAbwBwAHkAcgBpAGcAaAB0ACwAIAB1AHMAZQAgAGYAcgBlAGUAbAB5WFlaIAAAAAAAAPbWAAEAAAAA0y1zZjMyAAAAAAABDEIAAAXe///zJQAAB5MAAP2Q///7of///aIAAAPcAADAblhZWiAAAAAAAABvoAAAOPUAAAOQWFlaIAAAAAAAACSfAAAPhAAAtsNYWVogAAAAAAAAYpcAALeHAAAY2XBhcmEAAAAAAAMAAAACZmYAAPKnAAANWQAAE9AAAApbY2hybQAAAAAAAwAAAACj1wAAVHsAAEzNAACZmgAAJmYAAA9c"), (c) => c.charCodeAt(0));
function crc32(a) { let c = -1; for (const b of a) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; }
async function tagSRGB(blob) {
  const a = new Uint8Array(await blob.arrayBuffer());
  const head = new TextDecoder("latin1").decode(a.slice(0, 4000));
  if (/ICC_PROFILE|iCCP/.test(head)) return blob; // trình duyệt đã gắn sẵn
  if (blob.type === "image/jpeg" && a[0] === 0xff) {
    let i = 2; if (a[2] === 0xff && a[3] === 0xe0) i = 4 + a[4] * 256 + a[5];
    const n = ICC.length + 16, h = new Uint8Array(18); h.set([0xff, 0xe2, n >> 8, n & 255]); h.set(new TextEncoder().encode("ICC_PROFILE\0"), 4); h.set([1, 1], 16);
    return new Blob([a.slice(0, i), h, ICC, a.slice(i)], { type: blob.type });
  }
  if (blob.type === "image/png") {
    if (new TextDecoder("latin1").decode(a.slice(33, 200)).includes("sRGB")) return blob;
    const t = new Uint8Array([0x73, 0x52, 0x47, 0x42, 0]), c = crc32(t);
    return new Blob([a.slice(0, 33), new Uint8Array([0, 0, 0, 1]), t, new Uint8Array([c >>> 24, c >>> 16, c >>> 8, c]), a.slice(33)], { type: blob.type });
  }
  return blob;
}
const blobOld = HTMLCanvasElement.prototype.toBlob;
const dlOld = window.download;
window.download = async function (blob, name) { dlOld(/\.(jpe?g|png)$/i.test(name) ? await tagSRGB(blob) : blob, name); };
window.emit = function (all) {
  saveBox.close();
  if (!check()) return;
  run(async () => {
    const ext = format.value.toLowerCase(), files = {}; let n = 0;
    if (all === 2 && !selection.size) throw Error("Chưa chọn ảnh");
    for (const p of all === 2 ? targets() : all ? photos : [current()]) {
      const c = await full(p);
      if (ext === "jpeg") { const g = ctx(c); g.globalCompositeOperation = "destination-over"; g.fillStyle = "white"; g.fillRect(0, 0, c.width, c.height); }
      const b = await new Promise((r) => blobOld.call(c, r, "image/" + ext, 0.96));
      if (!b) throw Error("Không thể xuất ảnh");
      const name = ++n + "-" + p.name.replace(/\.[^.]*$/, "").replace(/[^\p{L}\d _-]/gu, "_") + "-Synhon." + (ext === "jpeg" ? "jpg" : ext);
      if (!all) return download(b, name);
      files[name] = new Uint8Array(await (await tagSRGB(b)).arrayBuffer());
    }
    download(new Blob([fflate.zipSync(files, { level: 0 })]), "Synhon-Album.zip");
  });
};
window.psdFile = async function () {
  const p = current(), c = await full(p), children = [];
  for (const [i, l] of p.layers.entries()) {
    const k = { name: l.title, opacity: l.alpha ?? 1, hidden: l.hidden || i > p.pos, canvas: fitImage(await decode(l.src), c.width, c.height) };
    if (l.mask) { // Mặt nạ lớp: trắng là vùng AI, sửa tiếp được trong Photoshop
      const m = make(c.width, c.height), g = ctx(m), d0 = make(c.width, c.height);
      ctx(d0).drawImage(await decode(l.mask), 0, 0, c.width, c.height);
      g.fillStyle = "#000"; g.fillRect(0, 0, m.width, m.height);
      const w = make(c.width, c.height), q = ctx(w); q.fillStyle = "#fff"; q.fillRect(0, 0, w.width, w.height); q.globalCompositeOperation = "destination-in"; q.drawImage(d0, 0, 0);
      for (let n = 0; n < 4; n++) g.drawImage(w, 0, 0); // nới vùng mờ vì viền đã trộn sẵn trong lớp
      k.mask = { top: 0, left: 0, bottom: m.height, right: m.width, defaultColor: 0, canvas: m };
    }
    children.push(k);
  }
  if (p.tune.some(Boolean) || gradeOn(p) || skinOn(p)) children.push({ name: "Điều chỉnh", canvas: c });
  return new Blob([PSD.writePsd({ width: c.width, height: c.height, canvas: c, children, imageResources: { iccProfile: ICC } })]);
};
// ---- Photoshop hai chiều ----
window.psdOut = function (open = false) {
  if (!check()) return;
  const p = current();
  run(async () => {
    const b = await psdFile();
    if (open) {
      const r = await fetch("photoshop", { method: "POST", body: b });
      if (r.ok) { const { id, time } = await r.json(); watchPS(p, id, time); return msg("Đã mở trong Photoshop. Lưu tệp (Ctrl S) trong Photoshop để đưa ảnh về Synhon."); }
      msg("Không tìm thấy Photoshop. Đang tải PSD.");
    }
    download(b, "Synhon.psd");
  });
};
function watchPS(p, id, time) {
  let last = time, idle = 0;
  const t = setInterval(async () => {
    if (!photos.includes(p) || ++idle > 2400) return clearInterval(t);
    const s = await fetch("photoshop/" + id).then((r) => r.json()).catch(() => null);
    if (!s || s.time === last) return;
    const before = s.time; await wait(1500);
    const again = await fetch("photoshop/" + id).then((r) => r.json()).catch(() => null);
    if (again?.time !== before) return;
    last = before; idle = 0;
    try {
      const doc = PSD.readPsd(await (await fetch("photoshop/" + id + "/file")).arrayBuffer(), { skipLayerImageData: true, skipThumbnail: true });
      if (!doc.canvas) throw Error("Bật Maximize Compatibility trong Photoshop rồi lưu lại");
      await addLayer(p, "Từ Photoshop", doc.canvas); msg("Đã nhận ảnh từ Photoshop: " + p.name);
    } catch (e) { msg("Chưa đọc được tệp Photoshop · " + e.message); }
  }, 3000);
}
// ---- 6K, tỉ lệ cắt ----
const localOld = window.localPanel;
window.localPanel = function () { localOld(); $("longSide")?.add(new Option("6K · cạnh dài 6144", "6144"), 3); $("seedSide")?.add(new Option("6K · 6144 px (nên từ 20 GB VRAM)", "6144"), 2); if ($("seedSide")) $("seedSide").value = seedSize; };
const cropOld = window.cropStart;
window.cropStart = function () { cropOld(); const s = $("ratio"); if (!s) return; const p = current(); decode(p.layers[0].src).then((o) => s.add(new Option("Như ảnh gốc", o.width / o.height), 1)); for (const [n, v] of [["2:3", 2 / 3], ["3:4", 0.75], ["4:3", 4 / 3]]) s.add(new Option(n, v)); };
// ---- Khởi động ----
drawQueue();
panel();
