"use strict";
// Synhon 4 · AI đọc ảnh, hàng chờ song song, quy trình chỉnh ảnh
let queueShut = false, jobs = [], jobSeq = 0, parallel = Math.min(4, Math.max(1, +localStorage.lumiParallel || 2)), engineChain = Promise.resolve();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Các mô hình nặng trên máy chỉ chạy lần lượt để không tranh VRAM
function withEngine(j, fn) {
  const go = async () => {
    while (busy) await wait(150);
    if (j.signal.aborted) throw Error("Đã dừng");
    busy = queueActive = true; stopped = false; j.local = true;
    try { return await fn(); } finally { busy = queueActive = j.local = false; }
  };
  const r = engineChain.then(go, go);
  engineChain = r.catch(() => {});
  return r;
}
function enqueue(p, title, fn) {
  const j = { id: ++jobSeq, p, title, fn, status: "queued", stage: "Đang chờ", ctl: new AbortController() };
  j.signal = j.ctl.signal;
  if (p?.layers?.[p.pos] && p.tune) j.from = { src: topLayer(p).src, tune: [...p.tune], grade: p.grade && structuredClone(p.grade) };
  queueShut = false;
  jobs.push(j); pump();
  return j;
}
// Bốn bước của một lượt chỉnh, chỉ tiến không lùi
const STEPS = ["Đọc ảnh", "AI chỉnh", "Cỡ lớn", "Mặt gốc"];
const stepOf = (s) => (/^1 ·|^Cắt ảnh|^Khoanh vùng/.test(s) ? 1 : /^2 ·/.test(s) ? 2 : /^3 ·|^Upscale/.test(s) ? 3 : 4);
function pump() {
  drawQueue();
  while (jobs.filter((j) => j.status === "running").length < parallel) {
    const j = jobs.find((j) => j.status === "queued");
    if (!j) break;
    j.status = "running";
    j.at = Date.now();
    const stage = (s) => { j.stage = s; j.step = Math.max(j.step || 0, stepOf(s)); drawQueue(); };
    (async () => j.fn(j, stage))()
      .then(() => { j.status = "done"; j.stage = (j.warn ? "Cần xem lại · " : "Xong · ") + Math.round((Date.now() - j.at) / 1000) + " giây"; failed = failed.filter((p) => p !== j.p); })
      .catch((e) => {
        j.status = j.signal.aborted ? "stopped" : "failed";
        j.stage = j.signal.aborted ? "Đã dừng" : e.message; j.raw = e.raw; j.halt = e.halt || / (401|403) /.test(e.message);
        if (j.status === "failed" && !failed.includes(j.p)) failed.push(j.p);
        if (e.halt || / (401|403) /.test(e.message)) for (const q of jobs) if (q.status === "queued") { q.status = "failed"; q.stage = "Chưa chạy, sửa lỗi kết nối trước"; }
      })
      .finally(() => { updateRun(); if (jobs.every((q) => q.status === "done" && !q.warn)) queueShut = true; pump(); });
  }
  drawQueue();
}
function stopJob(j) {
  if (j.status === "queued") { j.status = "stopped"; j.stage = "Đã dừng"; }
  else if (j.status === "running") { j.ctl.abort(); if (j.local) cancelJob(); }
  drawQueue();
}
function drawQueue() {
  const box = $("queue");
  if (!box) return;
  box.hidden = !jobs.length;
  const live = jobs.filter((j) => j.status === "running" || j.status === "queued").length, now = jobs.filter((j) => j.status === "running").length;
  box.innerHTML = '<div class="row"><b class="fill">' + (now ? "Đang xử lý " + now + " ảnh" + (live > now ? " · chờ " + (live - now) : "") : "Hàng chờ") + '</b><label>Song song <select id="parallelSel"><option>1</option><option>2</option><option>3</option><option>4</option></select></label></div><div id="queueList"></div>';
  box.classList.toggle("shut", queueShut);
  $("parallelSel").value = parallel;
  $("parallelSel").onchange = (e) => { localStorage.lumiParallel = parallel = +e.target.value; pump(); };
  for (const j of jobs.slice(-12)) {
    const r = document.createElement("div"), a = document.createElement("span");
    r.className = "job " + j.status + (j.warn ? " warn" : ""); a.className = "fill"; a.textContent = j.p.name + " · " + j.title + " — " + j.stage; a.title = a.textContent;
    r.append(a);
    if (j.status === "running" && j.flow) { const k = j.step || 1, t = document.createElement("div"), n = document.createElement("small"); a.textContent = j.p.name + " · " + j.title; t.className = "st4"; t.append(...STEPS.map((s, i) => Object.assign(document.createElement("i"), { className: i + 1 < k ? "ok" : i + 1 === k ? "on" : "", title: s, textContent: s }))); n.textContent = "Bước " + k + "/4 · " + j.stage.replace(/^\d · /, ""); r.append(t, n); }
    if (j.status === "failed") { a.textContent = j.p.name + " · " + j.title; const w = document.createElement("p"); w.className = "why"; w.textContent = j.stage; r.append(w); if (j.raw) { const d = document.createElement("details"), h = document.createElement("summary"), t = document.createElement("p"); h.textContent = "Lỗi gốc"; t.textContent = j.raw; d.append(h, t); r.append(d); } if (j.halt) r.append(btn("Đổi khóa", () => openKeys())); }
    if (j.status === "queued" || j.status === "running") r.append(btn("Dừng", () => stopJob(j)));
    $("queueList").append(r);
  }
  const f = document.createElement("div"); f.className = "chips";
  if (live) f.append(btn("Dừng tất cả", () => [...jobs].forEach(stopJob)));
  if (live < jobs.length) f.append(btn("Xóa mục xong", () => { jobs = jobs.filter((j) => j.status === "running" || j.status === "queued"); drawQueue(); }));
  box.append(f);
}
// Thêm lớp mà không phá vùng người dùng đang tô
async function addLayer(p, title, c, m) {
  const src = await packLater(asCanvas(c));
  const seen = p === current(), hold = seen && (marked || painting || busy), pos = p.pos, tune = p.tune, gr = p.grade;
  layer(p, title, src);
  const l = topLayer(p);
  if (m) l.mask = limit(m, 2048).toDataURL("image/png");
  if (hold) { p.pos = pos; p.tune = tune; p.grade = gr; renderList(); msg("Đã có lớp mới: " + title + ". Bấm tên lớp để xem."); }
  else if (seen) await show(index);
  else renderList();
}
// ---- Gọi OpenLux ----
async function openlux(route, body, signal, ms = 360000) {
  const key = $("keyInput").value.trim();
  if (!key) throw Error("Nhập khóa OpenLux trong Cài đặt AI");
  for (let n = 0; ; n++) {
    const r = await fetch("api/" + route, { method: "POST", headers: { Authorization: "Bearer " + key, ...(typeof body === "string" ? { "Content-Type": "application/json" } : {}) }, body, signal: AbortSignal.any([signal, AbortSignal.timeout(ms)]), redirect: "error" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) return d;
    if (r.status === 429 && n < 3) { await wait(4000 * 2 ** n); if (signal.aborted) throw Error("Đã dừng"); continue; }
    throw Error("OpenLux " + r.status + " · " + String(d.error?.message || "Kiểm tra kết nối, khóa và mô hình").slice(0, 160));
  }
}
let readMode = localStorage.lumiRead || "ky";
const READS = { tat: "Tắt", nhanh: "Nhanh", ky: "Kỹ", loi: "Tìm lỗi" };
const READ_KEYS = { nguoi: "Người", anh_sang: "Ánh sáng", vay: "Váy và trang phục", voan: "Voan và phụ kiện", dang: "Dáng và tay", boi_canh: "Bối cảnh", do_vat: "ĐỒ VẬT PHẢI CÒN ĐỦ, đúng vị trí, trừ khi yêu cầu bảo bỏ", loi: "Lỗi cần sửa", phuong_an: "Phương án" };
const readerPrompt = (mode, want) =>
  "Bạn là giám đốc hình ảnh của một studio ảnh cưới. Hãy nhìn ảnh và ghi lại điều thấy được để người chỉnh ảnh làm theo. Chỉ tả điều có thật trong ảnh, không đoán tên hay nhận dạng người.\n" +
  { nhanh: "Viết thật ngắn, mỗi mục một câu.", ky: "Viết cụ thể: hướng và độ gắt của sáng, ám màu, phom váy, cổ, tay, eo, tùng, kiểu ren và vị trí hoa văn, chiều dài voan, vị trí từng bàn tay, đạo cụ.", loi: "Tập trung tìm lỗi: ngón tay, vải nhăn, tóc rối, rác, dây, phông nhăn, cháy sáng, ám màu, vật cắt vào người. Nêu rõ vị trí từng lỗi." }[mode] +
  (want ? "\nYêu cầu của khách: " + want : "") +
  '\nTrả về đúng một đối tượng JSON với các khóa: nguoi, anh_sang, vay, voan, dang, boi_canh, do_vat (chuỗi; do_vat liệt kê từng món đồ trong ảnh kèm vị trí: hoa, bánh, đồ trên bàn, đạo cụ, trang sức), loi (mảng chuỗi "vị trí: lỗi -> cách sửa"), phuong_an (chuỗi, tối đa 5 câu: cách chỉnh hợp với riêng ảnh này và phần phải giữ nguyên). Không coi hoa, bánh, đồ trên bàn hay đạo cụ là lỗi, không đề xuất bỏ chúng trừ khi khách yêu cầu. Không đề xuất đổi khung hình, góc máy hay cỡ cảnh. Mục nào không có thì để chuỗi rỗng.';
async function askVision(prompt, images, signal) {
  const model = $("visionId").value.trim();
  if (!model) throw Error("Chọn mô hình đọc ảnh trong Cài đặt AI");
  const content = [{ type: "text", text: prompt }];
  for (const c of images) content.push({ type: "image_url", image_url: { url: limit(asCanvas(c), 1280).toDataURL("image/jpeg", 0.9) } });
  const d = await openlux("chat/completions", JSON.stringify({ model, messages: [{ role: "user", content }] }), signal, 120000);
  const m = d.choices?.[0]?.message?.content, t = typeof m === "string" ? m : (m || []).map((x) => x.text || "").join("");
  if (!t) throw Error("Mô hình đọc ảnh không trả lời");
  return t;
}
function readingText(raw) {
  try {
    const o = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
    return Object.entries(READ_KEYS).filter(([k]) => o[k]?.length).map(([k, n]) => n + ": " + (Array.isArray(o[k]) ? o[k].map((x) => (typeof x === "string" ? x : Object.values(x).join(" "))).join("; ") : typeof o[k] === "string" ? o[k] : Object.values(o[k]).join("; "))).join("\n");
  } catch { return raw.trim(); }
}
// Đọc riêng vùng đang tô: gửi ảnh đã làm tối phần ngoài vùng và ảnh cắt sát vùng
const zoneNotes = new WeakMap();
const zoneOn = () => !!$("region")?.checked && marked;
const zoneKey = () => ({ src: topLayer(current()).src.length, a: alphaOf(mask, 96, 96) });
// So có dung sai: cùng một vùng tô, trình duyệt thu nhỏ bằng GPU và CPU ra vài điểm mép lệch nhau
const sameZone = (a, b) => !!a && !!b && a.src === b.src && a.a.every((v, i) => Math.abs(v - b.a[i]) < 90);
const zoneEdited = (p, zone) => { const z = zoneNotes.get(p); return !!z?.edited && sameZone(z.zone, zone); };
function zonePics(c, m) {
  const mw = 512, mh = Math.max(1, Math.round((c.height * 512) / c.width)), a = alphaOf(m, mw, mh);
  let x = mw, y = mh, u = -1, v = -1;
  for (let i = 0; i < a.length; i++) if (a[i] > 40) { const X = i % mw, Y = (i / mw) | 0; if (X < x) x = X; if (X > u) u = X; if (Y < y) y = Y; if (Y > v) v = Y; }
  if (u < 0) throw Error("Vùng tô đang trống");
  const s = c.width / mw, e = Math.max(u - x, v - y) * 0.15 + 6;
  x = Math.max(0, x - e) * s; y = Math.max(0, y - e) * s; u = Math.min(mw, u + 1 + e) * s; v = Math.min(mh, v + 1 + e) * s;
  const crop = make(Math.round(u - x), Math.round(v - y)); ctx(crop).drawImage(c, -Math.round(x), -Math.round(y));
  const all = scalePic(limit(c, 1280)), lit = make(all.width, all.height), g = ctx(lit), q = ctx(all);
  g.drawImage(m, 0, 0, lit.width, lit.height); g.globalCompositeOperation = "source-in"; g.drawImage(all, 0, 0);
  q.fillStyle = "#000a"; q.fillRect(0, 0, all.width, all.height); q.drawImage(lit, 0, 0);
  return [all, crop];
}
async function readZone(p, c, m, zone, want, signal, how = readMode) {
  const z = zoneNotes.get(p), key = how + "|" + want;
  if (sameZone(z?.zone, zone) && (z.edited || z.key === key)) return z.text;
  const text = readingText(await askVision(readerPrompt(how === "tat" ? "loi" : how, want) + "\nẢnh 1 là toàn ảnh, phần ngoài vùng cần sửa đã được làm tối. Ảnh 2 là ảnh cắt sát vùng đó. Chỉ tìm lỗi và nêu cách sửa cho phần nằm trong vùng sáng, không nhận xét phần bị làm tối và không coi việc làm tối là lỗi.", zonePics(c, m), signal));
  zoneNotes.set(p, { zone, key, text });
  return text;
}
function zoneCheck() {
  if (!check()) return;
  if (!zoneOn()) return msg("Tô vùng cần kiểm tra trước");
  const p = current(), zone = zoneKey(), m = scalePic(mask), want = prompts[mode] || "", z = zoneNotes.get(p);
  if (sameZone(z?.zone, zone) && (z.edited || z.how === "loi")) return showReading(p, zone);
  if (!needKey(true)) return;
  if (!confirm("Gửi vùng đang tô cùng ảnh đang xem để AI tìm lỗi? Tốn một lượt gọi mô hình đọc ảnh.")) return;
  enqueue(p, "AI tìm lỗi trong vùng", async (j, stage) => {
    stage("Đang đọc vùng tô");
    await readZone(p, await full(p), m, zone, want, j.signal, "loi");
    Object.assign(zoneNotes.get(p), { how: "loi" });
    if (!modal.open) showReading(p, zone);
  });
}
// Ghi chú đọc ảnh nằm trên chính lớp ảnh đã đọc, không gắn với yêu cầu: đổi phong cách bao nhiêu lần cũng chỉ đọc một lần
const NEUTRAL = 'Ghi chú này dùng cho nhiều yêu cầu khác nhau, nên khóa phuong_an để chuỗi rỗng. Khóa dang phải tả thật kỹ dáng của riêng ảnh này, từng người một: đứng hay ngồi, hướng thân và vai, đầu nghiêng và quay về đâu, tay trái ở đâu, tay phải ở đâu, chân, hướng nhìn.';
const reading1 = new WeakMap();
// Tách ghi chú thành từng mục theo READ_KEYS
function noteParts(t) {
  const out = {}, names = Object.entries(READ_KEYS); let at = "";
  for (const line of t.split("\n")) { const k = names.find(([, n]) => line.startsWith(n + ": ")); if (k) { at = k[0]; out[at] = line.slice(k[1].length + 2); } else if (at) out[at] += "\n" + line; }
  return out;
}
const joinParts = (s, keys) => keys.filter((k) => s[k]?.trim()).map((k) => READ_KEYS[k] + ": " + s[k].trim()).join("\n");
// Trả về ghi chú dùng lại được, hoặc null nếu phải gọi AI đọc
function savedReading(p, l, how) {
  const r = p.reading;
  if (r?.edited) return r.text;
  if (l.reads) return l.reads[how] ?? null;
  if (r?.key?.startsWith(how + "|" + l.src.length + "|")) return r.text; // bản lưu kiểu cũ
  // Lớp kết quả còn nguyên người và dáng, nhưng váy, phông, ánh sáng đã khác. Lớp nào đã đổi dáng thì phải đọc lại
  for (let i = p.layers.indexOf(l); i > 0; i--) {
    if (p.layers[i].newPose) return null;
    const o = p.layers[i - 1].reads;
    if (o) return joinParts(noteParts(o[how] ?? Object.values(o)[0]), ["nguoi", "dang"]) || null;
  }
  return null;
}
// Bỏ các món trang sức đang đeo khỏi ghi chú đồ vật, giữ hoa và đạo cụ
const JEWEL = /trang sức|phụ kiện|dây chuyền|vòng (cổ|tay)|mặt dây|lắc (tay|chân)|khuyên|bông tai|hoa tai|nhẫn|đồng hồ|kẹp tóc|cài tóc|trâm|vương miện/i;
const noJewel = (t) => t.split(/[;\n]/).map((x) => x.trim()).filter((x) => x && !JEWEL.test(x)).join("; ");
// Chọn phần ghi chú hợp với việc đang làm: đổi phông thì không dặn giữ phông cũ, đổi trang phục thì không dặn giữ váy cũ
function fitNote(p, note, o) {
  if (!note || p.reading?.edited || o.spot) return note;
  const s = noteParts(note); if (!Object.keys(s).length) return note;
  const L = [], add = (k, name = READ_KEYS[k]) => s[k]?.trim() && L.push(name + ": " + s[k].trim());
  add("nguoi");
  if (!freePose(o)) add("dang", "Dáng và tay của riêng ảnh này, giữ đúng" + (o.newWear ? " (váy áo nhắc ở đây là đồ cũ, chỉ để tả chỗ đặt tay, không vẽ lại)" : ""));
  if (!o.newWear) { add("vay"); add("voan"); }
  if (o.dress && s.do_vat) s.do_vat = noJewel(s.do_vat); // mặc cả bộ mới thì không dặn giữ trang sức cũ, kẻo AI vẽ lẫn hai món
  if (o.exact) return L.join("\n"); // chép y hệt ảnh chuẩn: đồ, phụ kiện, phông đều theo ảnh chuẩn, không dặn giữ món cũ
  if (o.scene) {
    add("do_vat", "Đồ vật trong ảnh gốc (giữ món người đang đeo, đang cầm hoặc ở phía trước, trừ khi yêu cầu bảo bỏ; món thuộc phông cũ ở phía sau thì bỏ cùng phông)");
    add("loi", "Lỗi cần sửa (bỏ qua lỗi của phông cũ)");
  } else { add("anh_sang"); add("boi_canh"); add("do_vat"); add("loi"); }
  return L.join("\n");
}
// Có phải trả tiền đọc ảnh cho lần chạy tới không
const needRead = (p, how = readMode) => how !== "tat" && !!p && savedReading(p, topLayer(p), how) === null && !jobs.some((j) => j.edit && j.p === p && j.from?.src === topLayer(p).src && ["queued", "running"].includes(j.status));
async function readPhoto(p, c, signal, how = readMode, l = topLayer(p), fresh = false) {
  for (;;) {
    const old = fresh ? null : savedReading(p, l, how), w = reading1.get(l);
    if (old !== null) return old;
    if (!w || w.how !== how) break;
    // Lượt khác đang đọc đúng ảnh này: đợi dùng chung. Lượt đó hỏng thì tự đọc
    try { return await w.job; } catch { if (signal.aborted) throw Error("Đã dừng"); }
  }
  const me = { how, job: (async () => readingText(await askVision(readerPrompt(how, "") + "\n" + NEUTRAL, [c], signal)))() };
  reading1.set(l, me);
  try {
    const text = await me.job;
    for (const x of new Set([l, ...p.layers.filter((x) => x.src === l.src)])) x.reads = { ...x.reads, [how]: text };
    if (!p.reading?.edited || fresh) p.reading = { key: "", text };
    autosaveSoon();
    return text;
  } finally { if (reading1.get(l) === me) reading1.delete(l); }
}
// Ảnh nguồn của một lượt là ảnh đang xem lúc bấm chạy, dù lượt trước đã thêm lớp kết quả lên trên
function startOf(j, p) {
  const f = j.from, i = f && topLayer(p).src !== f.src ? p.layers.findIndex((l) => l.src === f.src) : -1;
  return i < 0 ? p : { name: p.name, layers: p.layers, pos: i, tune: f.tune, grade: f.grade };
}
function showReading(p, zone) {
  popup((zone ? "Lỗi trong vùng tô · " : "AI đọc ảnh · ") + p.name, '<p>Sửa lại nếu AI đọc sai. Bản đã sửa sẽ dùng cho các lần chạy sau của ' + (zone ? "đúng vùng tô này" : "ảnh này") + '.</p><textarea id="readEdit" style="height:330px"></textarea><div class="row"><button id="readAgain">Bỏ bản này, đọc lại khi chạy</button><button class="gold" id="readKeep">Dùng bản này</button></div>');
  if (zone) {
    $("readEdit").value = zoneNotes.get(p)?.text || "";
    $("readKeep").onclick = () => { zoneNotes.set(p, { zone, edited: true, text: $("readEdit").value.trim() }); modal.close(); };
    $("readAgain").onclick = () => { zoneNotes.delete(p); modal.close(); };
    return;
  }
  $("readEdit").value = p.reading?.text || "";
  $("readKeep").onclick = () => { p.reading = { key: "", edited: true, text: $("readEdit").value.trim() }; modal.close(); };
  $("readAgain").onclick = () => { p.reading = undefined; for (const l of p.layers) delete l.reads; modal.close(); };
}
function readNow() {
  if (!check()) return;
  const p = current();
  if (p.reading) return showReading(p);
  if (!needKey(true)) return;
  if (!confirm("Gửi ảnh đang xem đến OpenLux để đọc? Tốn một lượt gọi mô hình đọc ảnh.")) return;
  if (readMode === "tat") readMode = "ky";
  enqueue(p, "AI đọc ảnh", async (j, stage) => { stage("Đang đọc ảnh"); const l = topLayer(p); await readPhoto(p, await full(p), j.signal, readMode, l, true); if (!modal.open) showReading(p); });
}
function needKey(vision) {
  if (!$("keyInput").value.trim() || (vision && !$("visionId").value.trim())) { config.showModal(); $("apiStatus").textContent = $("keyInput").value.trim() ? "Chọn mô hình đọc ảnh, hoặc đặt AI đọc ảnh ở mức Tắt." : "Nhập khóa OpenLux trước."; return false; }
  return true;
}
// Một lượt vẽ lại bằng API. c: canvas nguồn, trả về canvas kết quả đúng tỉ lệ nguồn
async function paintAI(c, o, signal, apiMask) {
  const im = limit(c, 4096), fd = new FormData();
  fd.append("model", o.model); fd.append("quality", o.grade); fd.append("prompt", o.prompt); fd.append("n", "1");
  if (o.model.includes("grok-imagine")) fd.append("response_format", "b64_json");
  else if (o.res) { const f = o.res / Math.max(im.width, im.height), u = (n) => Math.max(16, Math.round((n * f) / 16) * 16); fd.append("size", u(im.width) + "x" + u(im.height)); }
  else fd.append("size", "auto");
  fd.append("image", await toBlob(im, "image/jpeg"), "source.jpg");
  for (const [i, b] of o.samples.entries()) fd.append("image", b, "ref" + i + ".jpg");
  if (apiMask) {
    const cut = make(im.width, im.height), q = ctx(cut);
    q.fillRect(0, 0, cut.width, cut.height); q.globalCompositeOperation = "destination-out"; q.drawImage(apiMask, 0, 0, cut.width, cut.height);
    fd.append("mask", await toBlob(cut), "mask.png");
  }
  const d = await openlux("images/edits", fd, signal), b = d.data?.[0]?.b64_json;
  if (!b) throw Error("OpenLux không trả ảnh");
  return fitShot(await decode("data:image/png;base64," + b), c, o, apiMask);
}
async function upTo(j, pic, side, engine, stage) {
  if (Math.max(pic.width, pic.height) * 1.35 >= side) return pic; // phóng ít thì không cần mô hình
  if (engine === "real") { stage("Upscale Real-ESRGAN"); const up = asCanvas(await withEngine(j, () => enhance(pic, side))), z = stretch(pic, up.width, up.height), g = ctx(z); g.globalAlpha = 0.6; g.drawImage(up, 0, 0); return z; } // trộn với bản phóng thường để giữ vân phông, vải không bị nứt nét
  if (/^seed/.test(engine)) { stage("Upscale SeedVR2"); return withEngine(j, () => advancedImage(engine, pic, [2048, 4096, 6144, 8192].find((k) => k >= side) || 8192, seedOffload)); }
  return pic;
}
const GUARD = "Giữ đúng nhận dạng từng người: nét mặt, tỉ lệ khuôn mặt, nốt ruồi, tuổi, số người và vị trí trái phải. Phần không được nhắc tới thì giữ như ảnh gốc. Mọi đồ vật và đạo cụ đang có (hoa, bánh, đồ trên bàn, vật cầm tay) phải còn đủ, đúng chỗ, trừ khi yêu cầu nói rõ là bỏ. Không thêm chữ, logo hay viền.";
// Mặc đồ mới: quần áo phải ôm người thật, không phải tấm hình phẳng dán lên
const NOSHADE = "BÓNG (bắt buộc, ưu tiên hơn ảnh mẫu và mọi mô tả ánh sáng ở trên): phông phía sau sạch, không có bóng của người, tóc, tay hay quần áo đổ lên phông, không viền tối quanh người. Người đứng cách xa phông. Chỉ khi thấy bàn chân hoặc người ngồi thì giữ bóng mềm sát chỗ chạm sàn, chạm ghế.";
const WORN = "MẶC ĐỒ: quần áo mới phải được mặc thật trên người, không phải hình phẳng dán chồng lên. Ảnh mẫu chỉ cho biết kiểu, màu, chất vải và chi tiết, không lấy dáng trải phẳng, bề rộng hay góc chụp của món đồ. Cỡ đồ theo vòng ngực, eo, hông, đùi thật của người này: váy áo cũ xòe hay rộng hơn thì đường bao quần áo phải thu lại sát người, phần trống ra để lộ phông, không trải đồ mới cho kín chỗ váy áo cũ. Quần: cạp ôm eo, thân ôm hông, có đáy quần và nếp gấp tỏa từ đáy ra hai bên hông, hai ống bọc tròn quanh từng đùi, gấu ống cong theo đùi. Quần ngắn và quần ôm phải bó sát mông và đùi, gấu áp vào da, không loe, không phồng như chân váy, trừ khi ảnh mẫu cho thấy rõ là ống rộng. Áo: ôm ngực và eo, vải căng ở ngực, nhăn ở eo và nách. Mép vải có độ dày và đổ bóng mảnh lên da, tay che phần vải phía sau, sáng tối trên vải cùng hướng với người. Quần áo cũ phải hết sạch. Hình xăm, nốt ruồi trên da giữ nguyên hình và chỗ như ảnh gốc.";
const WORNSET = " Trang sức cũ (dây chuyền, mặt dây, vòng, khuyên) cũng tháo hết, không trộn hình món cũ vào món mới. Trang sức mới vẽ đủ và sắc nét từng mắt xích, đúng hình mặt dây trong ảnh bộ đồ: dây chuyền nằm sát da quanh cổ và rủ xuống ngực, đồng hồ quấn quanh một cổ tay với mặt số thấy rõ, vòng tay quấn ở cổ tay còn lại, nhẫn ở ngón tay. Bộ đồ có đồng hồ hay vòng tay mà cổ tay nằm trong khung hình thì bắt buộc phải thấy. Món nào thuộc phần cơ thể ngoài khung hình thì bỏ qua.";
function buildPrompt(o, reading) {
  if (o.raw) return o.want;
  return [freeShot(o) || o.mask ? "Chỉnh ảnh đầu tiên." : "Chỉnh ảnh đầu tiên và trả về đúng khung hình đó: bốn mép ảnh cắt đúng chỗ cũ, người giữ đúng cỡ và vị trí, khoảng trống trên đầu và hai bên giữ nguyên.", o.want && "YÊU CẦU:\n" + o.want, o.rules && "THIẾT LẬP:\n" + o.rules, reading && "GHI CHÚ TỪ BƯỚC ĐỌC ẢNH (dùng để giữ đúng chi tiết và sửa lỗi, yêu cầu ở trên được ưu tiên):\n" + reading, o.refNote, o.newWear && !o.exact && WORN + (o.dress ? WORNSET : ""), (o.exact || o.scene || o.backdrop?.id) && !o.mask && NOSHADE, o.exact ? GUARD.replace(/ Phần không được nhắc tới[^]*?nói rõ là bỏ\./, " Phông, nền, đồ đạc và vật bày phía sau của ảnh đầu tiên phải bỏ hết.") : GUARD + (o.newWear && o.dress ? " Riêng quần áo và trang sức khách đang đeo trong ảnh đầu tiên thì phải thay hết bằng đồ trong ảnh bộ đồ." : "")].filter(Boolean).join("\n\n");
}
function padTo(c, pad, ratio) {
  let W = c.width * (1 + 2 * pad), H = c.height * (1 + 2 * pad);
  if (ratio) W / H < ratio ? (W = H * ratio) : (H = W / ratio);
  const b = make(W, H), q = ctx(b), x = Math.floor((b.width - c.width) / 2), y = Math.floor((b.height - c.height) / 2);
  q.fillStyle = "#ccc"; q.fillRect(0, 0, b.width, b.height); q.drawImage(c, x, y);
  const m = make(b.width, b.height), g = ctx(m), e = Math.max(2, Math.round(Math.min(c.width, c.height) * 0.012));
  g.fillRect(0, 0, m.width, m.height); g.clearRect(x + e, y + e, c.width - 2 * e, c.height - 2 * e);
  return [b, blurMask(m, e / 2)];
}
async function autoMask(kind, c) {
  const m = await segment(c, kind === "mat" ? "face" : kind === "da" ? "skin" : kind === "toc" ? "hair" : kind === "vay" ? "outfit" : "bg");
  return blurMask(limit(m, 2048), 5);
}
// ---- Gửi kèm mặt, tách vùng kỹ, tự kiểm tra ----
let sendFace = true, qaMode = "may", qaRetry = false, fineEdge = true;
async function faceCrops(p) {
  const c = asCanvas(await decode(p.layers[0].src)), out = [];
  for (const f of (await meshAll(c)).sort((a, b) => b.w - a.w).slice(0, 4).sort((a, b) => a.x - b.x)) {
    const e = Math.max(f.w, f.h) * 1.9, s = Math.min(768, Math.max(256, e)), t = make(s, s), g = ctx(t);
    g.imageSmoothingQuality = "high"; g.fillStyle = "#888"; g.fillRect(0, 0, s, s); g.drawImage(c, f.x - e / 2, f.y - e / 2, e, e, 0, 0, s, s);
    out.push(await toBlob(t, "image/jpeg"));
  }
  return out;
}
async function matteOf(j, c, stage) {
  if (fineEdge) try { stage("Tách viền tóc, voan"); return await withEngine(j, () => cutMask(c, KHO.vitmatte?.has ? "voan" : "")); } catch (e) { if (j.signal.aborted) throw e; }
  return segment(c, "person");
}
// Kéo ảnh AI về đúng vị trí và màu của ảnh gốc trước khi ghép riêng một phần
async function settle(over, src, kind, loops) {
  const W = src.width, H = src.height;
  try {
    const F = await flowOf(over, src); let P = [];
    for (let y = 0; y < F.gh; y++) for (let x = 0; x < F.gw; x++) { const k = y * F.gw + x; if (F.tex[k] && F.cf[k] > 0.65) { const u = ((x + 0.5) / F.gw) * W, v = ((y + 0.5) / F.gh) * H; P.push([[u, v], [u + F.fx[k] * W, v + F.fy[k] * H]]); } }
    let T;
    for (let n = 0; n < 4 && P.length > 24; n++) {
      T = fitSim(P.map((q) => q[0]), P.map((q) => q[1]));
      const e = P.map(([a, b]) => { const [x, y] = T.go(a); return Math.hypot(x - b[0], y - b[1]); }), lim = Math.max(W * 0.0015, [...e].sort((a, b) => a - b)[e.length >> 1] * 2.5);
      P = P.filter((_, i) => e[i] <= lim);
    }
    if (T && P.length > 24 && Math.abs(T.t[0] - 1) < 0.15 && Math.abs(T.t[1]) < 0.1) {
      const z = stretch(kind === "nguoi" || kind === "hinh" ? over : src, W, H), g = ctx(z); g.imageSmoothingQuality = "high"; g.setTransform(...T.t); g.drawImage(over, 0, 0); over = z;
    }
  } catch {}
  if (kind === "hinh") return over; // ảnh bày đồ: chỉ khớp vị trí, đổi màu một món không được kéo màu món khác
  // Cân màu theo phần không đổi: loại vùng đang thay ở cả hai ảnh
  const k = 320 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), A = pixels(stretch(src, w, h)), B = pixels(stretch(over, w, h)), skip = new Uint8Array(w * h);
  if (loops) { const z = make(w, h), g = ctx(z); g.fillStyle = g.strokeStyle = "#f00"; for (const q of loops) { const b = loopBox({ pts: q }); g.lineWidth = Math.max((b[2] - b[0]) * w, (b[3] - b[1]) * h) * 0.7; fillPoly(g, q.map(([x, y]) => [x * w, y * h])); g.stroke(); } alphaOf(z).forEach((v, i) => { if (v > 20) skip[i] = 1; }); }
  else for (const c of [src, over]) for (const z of kind === "nguoi" ? ["person"] : kind === "toc" ? ["hair"] : ["outfit", "hair"]) try { alphaOf(blurMask(stretch(await segment(c, z), w, h), 3)).forEach((v, i) => { if (v > 20) skip[i] = 1; }); } catch {}
  const lut = [0, 1, 2].map((c) => {
    const p = []; for (let i = 0; i < w * h; i++) if (!skip[i] && A[4 * i + c] > 4 && A[4 * i + c] < 250 && B[4 * i + c] > 4 && B[4 * i + c] < 250) p.push([B[4 * i + c], A[4 * i + c]]);
    const t = new Float32Array(256).map((_, i) => i); if (p.length < 400) return t;
    const mean = (j) => p.reduce((s, v) => s + v[j], 0) / p.length, mb = mean(0), ma = mean(1); let xy = 0, xx = 0; for (const [b, a] of p) { xy += (b - mb) * (a - ma); xx += (b - mb) ** 2; }
    const g = Math.max(0.7, Math.min(1.4, xy / (xx || 1))); return t.map((i) => { const v = Math.max(0, Math.min(255, (i - mb) * g + ma)), e = Math.max(0, Math.min(1, (i - 215) / 40)); return v + (i - v) * e; }); // trắng cháy giữ nguyên để không ám màu
  });
  const d = ctx(over).getImageData(0, 0, W, H), a = d.data;
  for (let i = 0; i < a.length; i += 4) { a[i] = lut[0][a[i]]; a[i + 1] = lut[1][a[i + 1]]; a[i + 2] = lut[2][a[i + 2]]; }
  ctx(over).putImageData(d, 0, 0);
  return over;
}
async function faceShield(S) {
  const m = make(S.width, S.height), F = await meshAll(S).catch(() => []);
  for (const f of F) {
    const z = make(S.width, S.height), g = ctx(z); g.fillStyle = "#000"; g.filter = "blur(" + Math.max(2, f.w * 0.05) + "px)";
    fillPoly(g, OVAL.map((i) => [f.x + (f.pts[i][0] - f.x) * 0.86, f.y + (f.pts[i][1] - f.y) * 0.86])); ctx(m).drawImage(z, 0, 0);
  }
  return alphaOf(m);
}
// Vùng được phép lấy từ ảnh AI. Trả về canvas alpha
async function onlyZone(kind, src, over, o, j, stage) {
  const k = 1280 / Math.max(src.width, src.height), w = Math.round(src.width * k), h = Math.round(src.height * k), S = stretch(src, w, h), V = stretch(over, w, h);
  const grab = async (c, z, r) => { try { return alphaOf(blurMask(stretch(await segment(c, z), w, h), r)); } catch { return new Uint8Array(w * h); } };
  const a = new Uint8Array(w * h), face = await faceShield(S);
  if (kind === "voan") {
    const mV = alphaOf(await matteOf(j, V, stage), w, h), mS = o.oldVeil ? alphaOf(await matteOf(j, S, stage), w, h) : null, x = pixels(blurMask(S, 2)), y = pixels(blurMask(V, 2)), d = new Float32Array(w * h);
    let base = 0, n = 0; // bù phần AI đổi sáng chung cả ảnh
    for (let i = 0; i < d.length; i++) { d[i] = (Math.abs(x[4 * i] - y[4 * i]) + Math.abs(x[4 * i + 1] - y[4 * i + 1]) + Math.abs(x[4 * i + 2] - y[4 * i + 2])) / 3; if (i % 7 === 0) { base += Math.min(d[i], 30); n++; } }
    base = Math.min(10, base / n);
    const g = make(w, h), q = ctx(g), im = q.createImageData(w, h);
    for (let i = 0; i < d.length; i++) im.data[4 * i + 3] = Math.max(0, Math.min(1, (d[i] - base - 2) / 8)) * Math.max(mV[i], mS ? mS[i] : 0);
    q.putImageData(im, 0, 0); const z = alphaOf(blurMask(g, 4));
    for (let i = 0; i < a.length; i++) a[i] = Math.min(255, z[i] * 1.6);
  } else {
    const z = kind === "toc" ? "hair" : "outfit", r = kind === "toc" ? 7 : 5, A = await grab(S, z, r), B = await grab(V, z, r);
    let M = null, N = null;
    if (kind === "vay") { M = alphaOf(blurMask(stretch(await matteOf(j, V, stage), w, h), 1.5)); N = alphaOf(blurMask(stretch(await matteOf(j, S, stage), w, h), 1.5)); }
    for (let i = 0; i < a.length; i++) a[i] = Math.max(Math.min(255, B[i] * 1.8) * (M ? Math.max(0.15, M[i] / 255) : 1), Math.min(255, A[i] * 1.8) * (N ? Math.max(0.15, N[i] / 255) : 1));
  }
  const m = make(w, h), q = ctx(m), im = q.createImageData(w, h);
  for (let i = 0; i < a.length; i++) im.data[4 * i + 3] = a[i] * (1 - face[i] / 255);
  q.putImageData(im, 0, 0);
  return m;
}
async function inspect(p, src, over, o, j, stage) {
  const list = []; let bad = false;
  if (qaMode === "tat" || o.raw) return { list, bad };
  stage("Tự kiểm tra ảnh");
  try {
    const A = await meshAll(limit(src, 2400)), B = await meshAll(limit(over, 2400));
    if (A.length !== B.length) { list.push("Ảnh trước có " + A.length + " mặt, ảnh sau có " + B.length + " mặt"); bad = true; }
    const S = limit(src, 2400), V = limit(over, 2400), pairs = pairFaces(A, B, V.width / S.width, V.height / S.height);
    pairs.forEach(([a, b], i) => {
      const s = dot(faceChip(asCanvas(S), a), faceChip(asCanvas(V), b));
      if (s < 0.5) { list.push("Mặt thứ " + (i + 1) + " từ trái khác nhiều so với gốc"); bad = true; }
      else if (s < 0.68) list.push("Mặt thứ " + (i + 1) + " từ trái hơi khác gốc, nên phóng to xem");
    });
  } catch {}
  if (o.shot) { list.push(o.shot); bad = true; }
  if (o.reframed) list.push("AI trả ảnh khác tỉ lệ nên đã cắt mép");
  if (qaMode === "ai") try {
    const t = await askVision('Ảnh 1 là ảnh gốc, ảnh 2 là ảnh đã chỉnh. Yêu cầu chỉnh: ' + (o.want || "hoàn thiện ảnh").slice(0, 900) + '\nTìm lỗi do chỉnh sửa ở ảnh 2: ngón tay hoặc tay chân sai, thêm hay mất người, váy, voan hoặc ren đứt gãy, vật lạ, chữ lạ, viền ghép lộ. Bỏ qua thay đổi đúng theo yêu cầu. Trả về đúng JSON {"loi":[{"nang":true hoặc false,"mo_ta":"vị trí và lỗi, dưới 15 từ"}]}. Không có lỗi thì để mảng rỗng.', [src, over], j.signal);
    for (const e of (JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)).loi || []).slice(0, 6)) if (typeof e.mo_ta === "string") { list.push(e.mo_ta.slice(0, 140)); if (e.nang === true) bad = true; }
  } catch (e) { if (j.signal.aborted) throw e; list.push("AI chưa kiểm tra được: " + e.message.slice(0, 80)); }
  return { list, bad };
}
async function faceFrom(orig, src) {
  try { const a = asCanvas(orig), A = await meshAll(a), B = await meshAll(src); if (A.length && A.length === B.length && pairFaces(A, B, src.width / a.width, src.height / a.height).every(([x, y]) => dot(faceChip(a, x), faceChip(src, y)) > 0.82)) return src; } catch {}
  return orig;
}
async function finishImage(j, stage, p, src, pic, o) {
  // src: ảnh nguồn ở cỡ xuất gốc, pic: ảnh AI. Trả về ảnh AI ở cỡ xuất đã ghép chi tiết gốc
  const long = Math.max(src.width, src.height), side = Math.min(8192, o.finish || long), k = side / long, notes = [];
  if (o.engine) try { pic = await upTo(j, pic, side, o.engine, stage); } catch (e) { if (j.signal.aborted) throw e; notes.push("Upscale lỗi (" + e.message.slice(0, 80) + "), đã phóng thường"); }
  if (j.signal.aborted) throw Error("Đã dừng");
  const res = stretch(pic, src.width * k, src.height * k), orig = await decode(p.layers[0].src);
  const same = !o.framed && !pic.reframed && Math.abs(orig.width / orig.height / (src.width / src.height) - 1) < 0.02;
  // Mọi bản tạo cả ảnh đều lấy lại nét thật của tóc, da, tay, vải từ ảnh gốc. Chỗ AI đổi khác thì tự bỏ qua
  if (same && ![o.exact, o.raw, o.mask, o.auto, o.only, o.softOnly, o.loops, o.lightOnly, freePose(o), pic.shot, pic.who].some(Boolean)) o = { ...o, keepZones: [...new Set([...(o.keepZones || []), "toc", ...(o.newWear ? [] : ["ren"]), "tay"])], quiet: !o.keepZones?.length };
  if (o.keepZones?.length) {
    if (!same) notes.push("Khung ảnh đã đổi nên không giữ chi tiết gốc");
    else { const r = await keepDetails(res, orig, o.keepZones, { light: o.light, force: o.force, custom: o.keepMask, strength: o.keepStrength, tight: o.quiet, wear: o.dress, stage }); if (!o.quiet) notes.push(...r.notes); }
  }
  if (o.face) { stage("Ghép mặt gốc"); const r = await restoreFaces(res, await faceFrom(orig, src), { zone: o.zone, light: o.light, force: o.force }); notes.push(...r.notes); }
  if (same && !o.mask && !o.raw && !o.loops) { stage("Làm sạch viền tóc"); try { await cleanHair(res, orig); } catch (e) { notes.push("Chưa làm sạch viền tóc: " + e.message); } }
  return [res, notes];
}
async function editJob(j, stage, p, o) {
  j.flow = true; j.step = 0;
  const from = startOf(j, p), base0 = topLayer(from);
  let src = await full(from), m = o.mask, reading = "", framed = false;
  if (!o.raw && (o.read !== "tat" || zoneEdited(p, o.spot))) { stage(o.spot ? "1 · AI đọc vùng tô" : savedReading(p, base0, o.read) !== null ? "1 · Ảnh này đã đọc, dùng lại ghi chú" : "1 · AI đọc ảnh"); try { reading = o.spot ? await readZone(p, src, o.mask, o.spot, o.want, j.signal, o.read) : await readPhoto(p, src, j.signal, o.read, base0); } catch (e) { if (j.signal.aborted || / (401|403) /.test(e.message)) throw e; msg("Không đọc được ảnh nên chạy bằng yêu cầu gốc: " + e.message); } }
  const q = { ...o, prompt: buildPrompt(o, fitNote(p, reading, o)) };
  if (!m) q.prompt += await shotRule(src, o);
  if (o.fix) q.prompt += "\n\nLẦN TRƯỚC BỊ LỖI, LẦN NÀY PHẢI TRÁNH: " + o.fix;
  if (sendFace && !o.raw && !o.split && !o.ready && !(m && /^gemini/.test(o.model))) try {
    stage("Cắt ảnh khuôn mặt"); const f = o.faces || (await faceCrops(p));
    if (f.length) { o = { ...o, faces: f }; q.samples = [...o.samples, ...f]; q.prompt += "\n\n" + f.length + " ảnh cuối cùng là ảnh cắt gương mặt thật của người trong ảnh chính, từ trái sang phải. Chỉ dùng để giữ đúng nhận dạng, không đổi bố cục và không chèn các ảnh này vào kết quả."; }
  } catch {}
  if (!m && o.samples.length && !o.ready) { stage("Che người mẫu trong ảnh mẫu"); await prepSamples(o, src, q); }
  p.lastPrompt = q.prompt;
  if (o.pad || o.ratio) { [src, m] = padTo(src, o.pad || 0, o.ratio); framed = true; }
  if (o.auto) { stage("Khoanh vùng tự động"); m = await autoMask(o.auto, src); }
  let over, notes = [];
  if (m && o.split) {
    // Phục chế riêng từng vùng: cắt sát, gửi ở độ phân giải cao, dán lại
    const mw = Math.round((src.width * 512) / Math.max(src.width, src.height)), mh = Math.round((src.height * 512) / Math.max(src.width, src.height));
    const { list } = await fx("parts", { mask: alphaOf(m, mw, mh), w: mw, h: mh });
    if (!list.length) throw Error("Vùng chọn quá nhỏ");
    const zones = list.sort((a, b) => b.area - a.area).slice(0, 8);
    over = stretch(src, src.width, src.height);
    for (const [i, z] of zones.entries()) {
      stage("2 · Sửa vùng " + (i + 1) + "/" + zones.length);
      const s = src.width / mw, [x, y, u, v] = z.box.map((n) => n * s), e = Math.min(Math.max(u - x, v - y) * 1.7 + 40, Math.max(src.width, src.height));
      const w = Math.round(Math.min(src.width, Math.max(e, 256))), h = Math.round(Math.min(src.height, Math.max(e, 256))), X = Math.round(Math.max(0, Math.min(src.width - w, (x + u - w) / 2))), Y = Math.round(Math.max(0, Math.min(src.height - h, (y + v - h) / 2)));
      const crop = make(w, h), cm = make(w, h);
      ctx(crop).drawImage(src, -X, -Y); ctx(cm).drawImage(m, -X, -Y, src.width, src.height);
      const r = await paintAI(crop, { ...q, res: Math.min(q.res || 2048, 2048) }, j.signal, cm);
      ctx(over).drawImage(r, X, Y, w, h);
    }
    if (o.face) { stage("Ghép mặt gốc"); notes = (await restoreFaces(over, await decode(p.layers[0].src), o)).notes; }
  } else {
    stage("2 · AI chỉnh ảnh");
    const lock = !m && !o.raw && !freeShot(o), pic = lock ? await paintTrue(src, q, o, j, stage) : await paintAI(src, q, j.signal, o.softOnly ? null : m);
    if (pic.ring) j.ring = true;
    if (pic.who) j.who = true;
    stage("3 · Hoàn thiện");
    if (pic.reframed || pic.shot) o = { ...o, reframed: pic.reframed, shot: pic.shot };
    [over, notes] = await finishImage(j, stage, p, src, pic, { ...o, framed });
    if (o.shot) notes = [...notes, o.shot];
  }
  if (over.width !== src.width) src = stretch(src, over.width, over.height);
  if (o.only) { stage("Căn vị trí và màu"); over = await settle(over, src, o.only); stage("Ghép riêng phần đã đổi"); m = await onlyZone(o.only, src, over, o, j, stage); }
  if (o.loops && !o.whole) { stage("Ghép vùng khoanh vào ảnh gốc"); over = await settle(over, src, "", o.loops); m = await loopZone(src, over, o.loops); }
  const c = stretch(src, src.width, src.height);
  if (m) { const g = ctx(over); g.save(); g.globalCompositeOperation = "destination-in"; g.drawImage(m, 0, 0, over.width, over.height); g.restore(); }
  ctx(c).globalAlpha = o.strength ?? 1; ctx(c).drawImage(over, 0, 0); ctx(c).globalAlpha = 1;
  if (o.clean && !j.laid) { stage("Làm sạch phông"); try { await cleanBackdrop(c, o.mask); } catch (e) { notes.push("Chưa làm sạch phông: " + e.message); } }
  if (o.gu) { stage("Áp gu màu"); await applyGu(c, o.gu.g, o.gu.k); }
  if (j.signal.aborted) throw Error("Đã dừng");
  const qa = await inspect(p, src, c, o, j, stage);
  if (qa.bad && qaRetry && !j.retried) { j.retried = true; over.width = c.width = 1; msg(p.name + ": " + qa.list[0] + ". Đang chạy lại một lần."); return editJob(j, stage, p, { ...o, fix: qa.list.join("; ") }); }
  if (j.handWarn) { qa.list.push(j.handWarn); j.handWarn = undefined; }
  if (j.who) { qa.list.push("AI vẽ sai người hai lần, app đã giữ người thật của ảnh gốc và chỉ lấy phông mới. Trang phục chưa đổi"); j.who = false; }
  if (j.ring) { qa.list.push("Cỡ cảnh đúng ảnh gốc, riêng dải sát mép do app bù vì AI vẽ thiếu. Xem lại quanh mép"); j.ring = false; }
  p.qa = qa.list.length ? qa : undefined; j.warn = qa.bad;
  const had = new Set(p.layers); await addLayer(p, o.title, c, m);
  if (freePose(o) || /Chỉnh dáng nhẹ/.test(o.rules || "")) for (const l of p.layers) if (!had.has(l)) l.newPose = true;
  if (notes.length) msg(p.name + ": " + notes.join(" · "));
  over.width = c.width = 1;
}
