"use strict";
// Synhon · Công cụ chạy trên máy: mỗi việc một trang riêng, kèm kho model
let KHO = {}, ADV = {}, GPU = {}, khoTimer = 0, page = "", pts = [], picking = false, addPoint = true;
const cutSet = { edge: "", wide: 2 }, upSet = { model: "real", side: 4096, ram: true };
const SEED = { seed3f: "SeedVR2 3B nhẹ", seed3: "SeedVR2 3B", seed7f: "SeedVR2 7B nhẹ", seed7: "SeedVR2 7B", seed7s: "SeedVR2 7B nét" };
const upList = () => [["", "Phóng thường"], ["real", "Real-ESRGAN"], ...Object.entries(SEED).filter(([k]) => ADV[k])];
async function khoLoad() {
  const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  [KHO, ADV] = await Promise.all([get("kho"), get("advanced/status")]);
  return KHO;
}
// ---- Tách nền và tinh viền ----
async function cutMask(c, edge = KHO.vitmatte?.has ? cutSet.edge : "") {
  const m = await biMask(c);
  return edge ? refineEdge(c, m, edge) : m;
}
async function matte(im, tri) { // im, tri cùng cỡ, chia hết cho 32
  if (stopped) throw Error("Đã dừng");
  const w = im.width, h = im.height, d = ctx(im).getImageData(0, 0, w, h).data; for (let i = 0; i < tri.length; i++) d[4 * i + 3] = tri[i];
  controller = new AbortController(); engineRunning = true;
  try {
    const r = await fetch("engine/vitmatte", { method: "POST", headers: { "X-Size": JSON.stringify([w, h]), "X-Mode": "cpu" }, body: d, signal: controller.signal });
    if (!r.ok) throw Error((await r.json().catch(() => ({}))).error || "Không chạy được ViTMatte");
    lastDevice = "CPU"; return new Uint8Array(await r.arrayBuffer());
  } finally { engineRunning = false; }
}
// Tóc: soi từng ô ở cỡ lớn. Voan: xem cả ảnh một lượt để hiểu độ trong
async function refineEdge(c, m, edge = "toc") {
  const hair = edge === "toc", side = Math.min(hair ? 2048 : 1280, Math.max(1024, Math.max(c.width, c.height))), k = side / Math.max(c.width, c.height), r32 = (v) => Math.max(64, Math.round((v * k) / 32) * 32), W = r32(c.width), H = r32(c.height);
  const im = stretch(c, W, H), a0 = stretch(m, W, H), rad = (Math.max(W, H) * (hair ? 0.007 : 0.022) * cutSet.wide) / 2, soft = alphaOf(blurMask(a0, rad)), hard = alphaOf(a0), tri = new Uint8Array(W * H);
  for (let i = 0; i < tri.length; i++) tri[i] = soft[i] > 246 && hard[i] > 240 ? 255 : soft[i] < 9 && hard[i] < 16 ? 0 : 128;
  const out = new Float32Array(W * H), sum = new Float32Array(W * H), T = hair ? 768 : 4096, step = T - 128;
  const cells = []; for (let y = 0; y < H; y += step) { for (let x = 0; x < W; x += step) { cells.push([Math.max(0, Math.min(x, W - T)), Math.max(0, Math.min(y, H - T))]); if (x + T >= W) break; } if (y + T >= H) break; }
  let n = 0;
  for (const [x, y] of cells) {
    const w = Math.min(T, W), h = Math.min(T, H), t = new Uint8Array(w * h); let need = false;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = tri[(y + j) * W + x + i]; t[j * w + i] = v; if (v === 128) need = true; }
    progressText.textContent = "Tinh viền " + ++n + "/" + cells.length;
    let r = t; if (need) { const q = make(w, h); ctx(q).drawImage(im, -x, -y); r = await matte(q, t); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const g = Math.min(i + 1, j + 1, w - i, h - j, 64), p = (y + j) * W + x + i; out[p] += r[j * w + i] * g; sum[p] += g; }
  }
  const z = make(W, H), g = ctx(z), d = g.createImageData(W, H);
  for (let i = 0; i < out.length; i++) { d.data[4 * i] = 255; d.data[4 * i + 1] = 47; d.data[4 * i + 2] = 72; d.data[4 * i + 3] = out[i] / sum[i]; }
  g.putImageData(d, 0, 0); return z;
}
const cutBy = (c, m) => { const g = ctx(c); g.globalCompositeOperation = "destination-in"; g.imageSmoothingQuality = "high"; g.drawImage(m, 0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; return c; };
// ---- Chạy cho một ảnh hoặc cả bộ ----
function runLocal(title, list, fn) {
  localTask(title, async () => {
    try { for (const [i, p] of list.entries()) { if (stopped) break; progressText.textContent = title + (list.length > 1 ? " · " + (i + 1) + "/" + list.length : ""); const c = await fn(await full(p), p); if (!stopped) result(p, title, c); } }
    finally { await show(index); }
  });
}
// ---- Vùng chọn ----
const maskOn = () => { mask.hidden = !(page === "chon" || page === "ten") || !current(); };
const setMaskIn = window.setMask;
window.setMask = function (m, invert) {
  if ($("region")) return setMaskIn(m, invert);
  const g = ctx(mask); maskSave(); g.clearRect(0, 0, mask.width, mask.height); g.drawImage(m, 0, 0, mask.width, mask.height); marked = true; maskOn(); mayPanel();
};
function dots() { frame.querySelectorAll(".pt").forEach((e) => e.remove()); if (page === "chon") for (const [x, y, on] of pts) { const i = document.createElement("i"); i.className = "pt" + (on ? "" : " bo"); i.style.left = x * 100 + "%"; i.style.top = y * 100 + "%"; frame.append(i); } }
frame.addEventListener("pointerdown", (e) => {
  if (page !== "chon" || group !== "may" || e.button || busy) { if (group === "may" && page !== "da") e.stopPropagation(); return; }
  e.stopPropagation(); e.preventDefault(); const r = frame.getBoundingClientRect();
  pts.push([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, addPoint && !e.altKey ? 1 : 0].map((v) => Math.min(1, Math.max(0, v)))); dots(); pickRun();
}, true);
function pickRun() {
  if (!pts.some((p) => p[2])) { clearMask(); return mayPanel(); }
  localTask("Chọn vật", async () => {
    if (stopped) throw Error("Đã dừng"); const c = scalePic(out, 1024, 1024); controller = new AbortController(); engineRunning = true;
    try {
      const r = await fetch("engine/sam", { method: "POST", headers: { "X-Points": JSON.stringify(pts), "X-Mode": deviceChoice }, body: ctx(c).getImageData(0, 0, 1024, 1024).data, signal: controller.signal });
      if (!r.ok) throw Error((await r.json().catch(() => ({}))).error || "Không chọn được vật");
      const d = new Uint8Array(await r.arrayBuffer()), s = Math.sqrt(d.length), m = make(s, s), g = ctx(m), q = g.createImageData(s, s); d.forEach((v, i) => { q.data.set([255, 47, 72, v], 4 * i); }); g.putImageData(q, 0, 0); setMask(m);
    } finally { engineRunning = false; }
  });
}
const NAMES = { "Voan": "bridal veil", "Váy cưới": "wedding dress", "Vest": "suit", "Hoa cầm tay": "bouquet", "Tóc": "hair", "Mặt": "face", "Bàn tay": "hand", "Nhẫn": "ring", "Vương miện": "tiara", "Giày": "shoe", "Ghế": "chair", "Rèm": "curtain", "Nến": "candle", "Cây": "tree", "Đèn": "lamp", "Dây điện": "cable", "Người": "person" };
function findRun(text) {
  text = text.trim(); if (!text) return msg("Ghi tên vật cần tìm");
  const key = Object.keys(NAMES).find((k) => k.toLowerCase() === text.toLowerCase()), en = key ? NAMES[key] : text;
  if (/[^\x20-\x7e]/.test(en)) return msg("Tên này chưa có trong danh sách. Ghi bằng tiếng Anh, ví dụ: red car");
  localTask("Tìm " + text.toLowerCase(), async () => {
    advancedRunning = true; controller = new AbortController();
    try {
      const r = await fetch("advanced/sam31", { method: "POST", body: await toBlob(out, "image/png"), headers: { "X-Text": encodeURIComponent(en), "X-Limit": "0.5", "X-Mode": deviceChoice }, signal: controller.signal });
      if (!r.ok) throw Error((await r.json().catch(() => ({}))).error || "Không chạy được SAM 3.1");
      const u = URL.createObjectURL(await r.blob()); try { setMask(await decode(u)); } finally { URL.revokeObjectURL(u); }
    } finally { advancedRunning = false; }
  });
}
// Làm gì với vùng vừa chọn
function useMask() {
  const box = document.createElement("div"); box.className = "stack"; if (!marked) return box;
  const keepM = () => scalePic(mask), go3 = btn("Sửa vùng này bằng AI", () => { const m = keepM(); go(3); clearMask(); setMask(m); $("promptText").focus(); }); go3.className = "gold big";
  const two = document.createElement("div"); two.className = "grid";
  two.append(btn("Tách vật ra", () => { const m = keepM(); runLocal("Tách vật", [current()], async (c) => cutBy(c, m)); }), btn("Đảo vùng", () => { const m = keepM(), g = ctx(mask); maskSave(); g.clearRect(0, 0, mask.width, mask.height); g.fillStyle = "#ff2f48"; g.fillRect(0, 0, mask.width, mask.height); g.globalCompositeOperation = "destination-out"; g.drawImage(m, 0, 0); g.globalCompositeOperation = "source-over"; }),
    btn("Mịn viền", () => (KHO.vitmatte?.has ? localTask("Mịn viền", async () => setMask(await refineEdge(out, keepM(), "toc"))) : needModel("vitmatte"))), btn("Bỏ chọn", () => { pts = []; dots(); clearMask(); marked = false; mayPanel(); }));
  box.append(go3, two); return box;
}
// ---- Các trang ----
const TIP = (t) => Object.assign(document.createElement("p"), { className: "tip", textContent: t });
const runRow = (one, title, fn, many = true) => { const d = document.createElement("div"); d.className = "runbar"; const b = btn(one, () => check() && runLocal(title, [current()], fn)); b.className = "gold big run"; d.append(b); const L = targets(); if (many && photos.length > 1) { const m = btn("Cả " + L.length, () => runLocal(title, L, fn)); m.className = "many"; d.append(m); } return d; };
const edgeRow = () => [Object.assign(document.createElement("b"), { textContent: "Viền" }), chipsRow(...[["", "Thường"], ["toc", "Tóc tơ"], ["voan", "Voan, ren"]].map(([v, n]) => chip(n, cutSet.edge === v && (!v || KHO.vitmatte?.has), () => { if (v && !KHO.vitmatte?.has) return needModel("vitmatte"); cutSet.edge = v; mayPanel(); }))), cutSet.edge && KHO.vitmatte?.has ? picker("Bề rộng viền", [["1", "Hẹp"], ["2", "Vừa"], ["3.5", "Rộng"]], String(cutSet.wide), (v) => (cutSet.wide = +v)) : null].filter(Boolean);
const needModel = (id) => { msg("Tải " + KHO_INFO[id][0] + " một lần rồi dùng mãi"); openPage("kho"); };
const PAGES = [
  ["chon", "Bấm chọn vật", "mouse-pointer-click", () => [TIP("Bấm vào vật trên ảnh."), chipsRow(chip("Thêm vào", addPoint, () => { addPoint = true; mayPanel(); }), chip("Bỏ bớt", !addPoint, () => { addPoint = false; mayPanel(); }), pts.length ? chip("Lùi điểm", false, () => { pts.pop(); dots(); pickRun(); }) : null), useMask()]],
  ["ten", "Tìm theo tên", "text-search", () => { if (!ADV.sam31) return [TIP("Chưa thấy đủ tệp SAM 3.1 trong Lumi Studio 3.")]; const i = document.createElement("input"), row = document.createElement("div"); i.id = "findText"; i.placeholder = "Tên vật, hoặc tiếng Anh"; i.onkeydown = (e) => e.key === "Enter" && findRun(i.value); row.className = "row"; i.classList.add("fill"); const b = btn("Tìm", () => findRun(i.value)); b.className = "gold"; row.append(i, b); return [row, chipsRow(...Object.keys(NAMES).map((n) => chip(n, false, () => { i.value = n; findRun(n); }))), useMask()]; }],
  ["tach", "Tách nền", "scissors", () => [...edgeRow(), runRow("Tách nền", "Tách nền", async (c) => cutBy(c, await cutMask(c)))]],
  ["thay", "Thay nền", "replace", () => { const l = document.createElement("label"), f = document.createElement("input"); l.textContent = "Ảnh nền mới"; f.type = "file"; f.id = "bgPick"; f.accept = "image/png,image/jpeg,image/webp"; l.append(f); fileButtons(l); return [l, ...edgeRow(), runRow("Thay nền", "Thay nền", async (c, p) => { if (!$("bgPick")?.files[0]) throw Error("Chọn ảnh nền trước"); return localProcess(c, p, "bg", $("bgPick").files[0]); }, false)]; }],
  ["don", "Dọn phông", "brush-cleaning", () => [TIP("Làm mềm phông, giữ người nét."), ...edgeRow(), runRow("Dọn phông", "Dọn phông", (c, p) => localProcess(c, p, "clean"))]],
  ["phong", "Phóng nét", "image-upscale", () => {
    const L = upList(), seed = /^seed/.test(upSet.model); if (!L.some(([k]) => k === upSet.model)) upSet.model = "real";
    const go = btn("Thêm bản SeedVR2 khác", () => openPage("kho")); go.className = "link";
    return [Object.assign(document.createElement("b"), { textContent: "Cách phóng" }), chipsRow(...L.map(([k, n]) => chip(n, upSet.model === k, () => { upSet.model = k; mayPanel(); }))), Object.assign(document.createElement("b"), { textContent: "Cạnh dài" }), chipsRow(...[[2048, "2K"], [4096, "4K"], [6144, "6K"], [8192, "8K"]].map(([v, n]) => chip(n, upSet.side === v, () => { upSet.side = v; mayPanel(); }))),
      seed ? tick("Dùng thêm RAM", upSet.ram, (v) => (upSet.ram = v), "Nên bật khi card dưới 12 GB") : null, seed && GPU.total && GPU.total < 12000 ? TIP("Card " + Math.round(GPU.total / 1024) + " GB chạy SeedVR2 rất chậm và có thể thiếu bộ nhớ. Thử 2K trước.") : null, go,
      runRow("Phóng nét", "Phóng nét", async (c) => { if (Math.max(c.width, c.height) >= upSet.side) throw Error("Ảnh đã lớn hơn cỡ này, chọn cỡ cao hơn"); return /^seed/.test(upSet.model) ? advancedImage(upSet.model, c, upSet.side, upSet.ram) : upSet.model === "real" ? enhance(c, upSet.side) : limit(c, upSet.side, true); })].filter(Boolean);
  }],
  ["goc", "Trả lại nét gốc", "undo", () => { const t = document.createElement("div"); t.className = "tiles tall"; for (const [ico, n, fn] of [["scan-face", "Mặt gốc", (c, p) => localProcess(c, p, "face")], ["feather", "Vải, ren gốc", (c, p) => localProcess(c, p, "dress")], ["user-round", "Cả người gốc", (c, p) => localProcess(c, p, "lock")]]) { const b = btn("", () => { if (!check()) return; if (!current().pos) return msg("Mở lớp kết quả trước, đây đang là ảnh gốc"); runLocal(n, [current()], fn); }); b.innerHTML = ic(ico) + "<span>" + n + "</span>"; t.append(b); } const h = btn("", () => check() && manualFace()); h.innerHTML = ic("mouse-pointer-click") + "<span>Ghép mặt tay</span>"; t.append(h); return [TIP("Lấy phần thật từ ảnh gốc đắp lên ảnh AI. Hai ảnh cần cùng dáng."), t]; }],
  ["sang", "Cân sáng nhanh", "sun-medium", () => [TIP("Cân sáng, dịu nền, mịn da nhẹ, rõ vải. Không tốn tiền."), runRow("Cân sáng", "Cân sáng nhanh", (c, p) => localProcess(c, p, "auto"))]],
  ["kho", "Kho model", "package", khoPage],
];
const KHO_INFO = {
  vitmatte: ["ViTMatte", "Viền tóc, voan mịn", 0], seed3f: ["SeedVR2 3B nhẹ", "Phóng nét chi tiết", 1], seed7f: ["SeedVR2 7B nhẹ", "Phóng nét kỹ hơn", 2], seed7s: ["SeedVR2 7B nét", "Phóng nét, sắc cạnh", 2],
};
const gb = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + " GB" : Math.round(n / 1e6) + " MB");
function khoPage() {
  const box = document.createElement("div"); box.className = "stack"; box.id = "khoBox"; khoDraw(box);
  clearInterval(khoTimer); khoTimer = setInterval(async () => { if (!$("khoBox") || page !== "kho" || group !== "may") return clearInterval(khoTimer); await khoLoad(); if ($("khoBox")) khoDraw($("khoBox")); }, 1500);
  return [box];
}
function khoDraw(box) {
  const small = GPU.total && GPU.total < 12000;
  box.replaceChildren(...Object.entries(KHO_INFO).map(([id, [n, use, heavy]]) => {
    const k = KHO[id] || {}, d = document.createElement("div"), live = k.state === "tai" || k.state === "kiem", pct = k.size ? Math.min(100, (k.got / k.size) * 100) : 0; d.className = "kho" + (k.has ? " co" : "");
    d.innerHTML = "<div><b></b><small></small></div><span></span>"; d.querySelector("b").textContent = n; d.querySelector("small").textContent = use + " · " + gb(k.size || 0);
    const act = (a) => fetch("kho/" + a + "/" + id, { method: "POST" }).then(khoLoad).then(() => $("khoBox") && khoDraw($("khoBox")));
    const s = d.querySelector("span");
    if (k.has) { s.className = "ok"; s.innerHTML = ic("check"); s.title = "Bấm để xóa khỏi máy"; s.onclick = () => confirm("Xóa " + n + " khỏi máy? Muốn dùng lại phải tải lại.") && act("xoa"); }
    else s.append(live ? btn("Dừng", () => act("dung")) : Object.assign(btn(k.got ? "Tải tiếp" : "Tải", () => { if (heavy === 2 && small && !confirm(n + " nặng " + gb(k.size) + ". Card " + Math.round(GPU.total / 1024) + " GB của máy này sẽ chạy rất chậm hoặc không chạy được. Vẫn tải?")) return; act("tai"); }), { className: heavy ? "" : "gold" }));
    if (live || k.error) { const p = document.createElement("p"); p.textContent = k.state === "kiem" ? "Đang kiểm tra tệp…" : live ? gb(k.got) + " / " + gb(k.size) + " · " + pct.toFixed(0) + "%" : k.error; d.append(p); }
    if (live) { const b = document.createElement("i"); b.style.width = pct + "%"; d.append(b); }
    if (heavy === 2 && small && !k.has && !live) { const p = document.createElement("p"); p.textContent = "Nặng so với card của máy này"; d.append(p); }
    return d;
  }));
  const have = [["SAM 3.1", ADV.sam31], ["SAM 2.1 Tiny", 1], ["BiRefNet Lite", 1], ["Real-ESRGAN", 1], ["SeedVR2 3B gốc", ADV.seed3], ["SeedVR2 7B gốc", ADV.seed7], ["MediaPipe mặt, tay", 1]].filter((x) => x[1]).map((x) => x[0]);
  box.append(TIP("Đã có sẵn: " + have.join(", ") + "."));
}
// Công cụ nào chạy bằng card đồ họa trên máy này. BiRefNet cần khoảng 8 GB trống nên card nhỏ sẽ chạy bằng CPU
const GPU_NOTE = { chon: "Dùng GPU khi card còn trống khoảng 1,2 GB, không đủ thì chạy bằng CPU", ten: "Dùng GPU NVIDIA, thiếu bộ nhớ thì chuyển sang CPU và chậm hơn", phong: "Real-ESRGAN và SeedVR2 dùng GPU. Phóng thường thì không", tach: "", thay: "", don: "" };
const usesGpu = (id) => ["chon", "ten", "phong"].includes(id) || (["tach", "thay", "don"].includes(id) && GPU.total > 10000);
const gpuTag = (id) => { const t = Object.assign(document.createElement("em"), { className: "gpu", textContent: "GPU" }); t.title = GPU_NOTE[id] || "Dùng GPU trên máy này"; return t; };
function localCards() {
  const h = document.createElement("div"), t = document.createElement("div"); h.className = "lh"; h.append(Object.assign(document.createElement("b"), { textContent: "Trên máy" }), Object.assign(document.createElement("small"), { textContent: "Miễn phí, không cần khóa" })); t.className = "feats local";
  for (const [id, n, i] of PAGES) { const b = feat(i, n, "", () => openPage(id)); if (usesGpu(id)) b.append(gpuTag(id)); t.append(b); }
  return [h, t];
}
// Rời trang công cụ, về lại cột tính năng
function closePage() { if (page === "chon" || page === "ten") clearMask(); page = ""; pts = []; dots(); mask.hidden = true; area.classList.remove("picking"); if ([3, 9, 12, 14].includes(mode)) { group = "sua"; panel(); } else go(3); }
function openPage(id) { page = id; group = "may"; pts = []; dots(); mayPanel(); }
function mayPanel() {
  leavePair(); tools.replaceChildren(); $("gradeBox") && ($("gradeBox").hidden = true); paintDock(); maskOn(); area.classList.toggle("picking", page === "chon");
  const P = PAGES.find((x) => x[0] === page);
  if (!P) return closePage();
  heading.textContent = ""; const top = backRow(P[1], closePage); if (usesGpu(page)) top.append(gpuTag(page)); tools.append(top, ...P[3]());
}
window.localPanel = () => (page ? openPage(page) : closePage());
window.localPanelAfter = () => {};
Object.assign(PREF, { cutSet: [() => cutSet, (v) => v && Object.assign(cutSet, { edge: ["", "toc", "voan"].includes(v.edge) ? v.edge : "", wide: +v.wide || 2 })] });
khoLoad().then(() => typeof panel === "function" && current() && group !== "may" && panel()); fetch("engine/status").then((r) => r.json()).then((d) => { GPU = d; if (group === "sua" && !sec && !$("promptText")?.value && !busy) panel(); }).catch(() => {});
