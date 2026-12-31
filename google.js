"use strict";
// Synhon · Kết nối Google (Nano Banana 3, Gemini Flash), tự chọn model, giá tiền Việt, chạy qua đêm
const NB3 = "gemini-nano-banana-3", SUN = "gpt-image-2.6-sunburst", READER = "gemini-3.8-flash", VND = 26100;
let autoModel = true, gReader = READER, costOK = false, nightOn = false, lastRun = null, nightBag = [];
$("keyInput").insertAdjacentHTML("beforebegin", '<input id="gKey" type="password" autocomplete="off" aria-label="Khóa Google AI Studio">');
$("keyInput").insertAdjacentHTML("afterend", '<input id="vKey" type="password" autocomplete="off" aria-label="Khóa APIVN">');
let brush = "auto", vReader = ""; const vk = () => $("vKey").value.trim(), isVn = (m) => /^apivn:/.test(m || ""), vnId = (m) => m.replace(/^apivn:/, "");
const gk = () => $("gKey").value.trim(), ok = () => $("keyInput").value.trim(), gem = (m) => /^gemini/i.test(m);
const via = (m) => (isVn(m) ? (vk() ? "apivn" : null) : gem(m) && gk() ? "google" : ok() ? (gem(m) ? "gemini" : "openlux") : null);
const VNSUN = "apivn:" + SUN;
const imageModel = (m = mode) => (brush === "apivn" ? VNSUN : brush === "google" ? NB3 : brush === "openlux" ? SUN : !autoModel && !isVn($("modelId").value) ? $("modelId").value.trim() : !gk() && !ok() && vk() ? VNSUN : gk() || !ok() ? (m === 5 && ok() ? SUN : NB3) : SUN);
const readModel = () => (autoModel && gk() ? gReader : !ok() && !gk() && vk() ? (vReader ? "apivn:" + vReader : "") : $("visionId").value.trim());
const modelName = (m) => ({ [VNSUN]: "GPT Image 2.6 · APIVN", [NB3]: "Nano Banana 3", [SUN]: "GPT Image 2.6", "gpt-image-2.6-flare": "GPT Image 2.6 Flare" })[m] || m;
// USD theo bảng giá hãng, đã cộng phần ảnh gửi vào ước tính. null: chưa có giá
const PRICE = { [VNSUN]: { 1024: 60 / VND, 2048: 60 / VND, 4096: 60 / VND }, [NB3]: { 1024: 0.041, 2048: 0.058, 4096: 0.121 }, [SUN]: { 1024: 0.075, 2048: 0.13, 4096: 0.25 }, "gpt-image-2.6-flare": { 1024: 0.075, 2048: 0.13, 4096: 0.25 } };
const dong = (usd) => (usd * VND < 200 ? Math.round((usd * VND) / 10) * 10 : usd * VND < 995 ? Math.round((usd * VND) / 50) * 50 : Math.round((usd * VND) / 100) * 100).toLocaleString("vi") + "đ";
const priceOf = (n, reads, size, m = imageModel()) => (PRICE[m]?.[size || 2048] ? n * PRICE[m][size || 2048] + reads * 0.003 : null);
// Dịch lỗi Google thành việc cần làm
function tell(code, raw, free, spent) {
  if (free) return "Khóa đang ở gói miễn phí, chưa tạo ảnh được. Vào AI Studio > API keys, bấm Set up billing cho đúng dự án của khóa này.";
  if (spent) return "Hết tiền trả trước hoặc chạm hạn mức. Kiểm tra mục Billing trong AI Studio.";
  if (code === 401) return "Khóa không đúng. Chép lại khóa từ AI Studio rồi dán vào Kết nối.";
  if (code === 403) return "Khóa bị chặn quyền. Tạo khóa mới trong AI Studio, không đặt giới hạn trang web.";
  if (/location is not supported/i.test(raw)) return "Google chưa hỗ trợ nơi bạn đang kết nối. Tắt VPN rồi thử lại.";
  if (code === 404) return "Khóa này chưa dùng được model đang chọn.";
  if (code === 429) return "Gửi quá nhanh so với hạn mức. Chờ một phút rồi chạy lại.";
  if (code >= 500) return "Máy chủ đang bận hoặc mạng bị ngắt. Chạy lại sau ít phút.";
  return raw.slice(0, 200);
}
async function gcall(route, body, signal, ms = 360000, get = false) {
  for (let n = 0; ; n++) {
    const s = signal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms), g = route.startsWith("google/");
    const r = await fetch(route, { method: get ? "GET" : "POST", headers: { Authorization: "Bearer " + (g ? gk() : ok()), ...(get ? {} : { "Content-Type": "application/json" }) }, body: get ? undefined : JSON.stringify(body || {}), signal: s });
    const d = await r.json().catch(() => ({}));
    if (r.ok) return d;
    const raw = String(d.error?.message || (typeof d.error === "string" ? d.error : "") || "không có mô tả"), free = r.status === 429 && /limit: 0\b|free_tier|FreeTier/i.test(raw + JSON.stringify(d.error?.details || "")), spent = r.status === 402 || (r.status === 429 && /prepa|credit|spend|billing cap/i.test(raw.replace(/check your plan and billing details/i, "")));
    if ((r.status === 429 || r.status === 503) && !free && !spent && n < 3 && !get) { await wait(4000 * 2 ** n); if (signal?.aborted) throw Error("Đã dừng"); continue; }
    const code = r.status === 400 && /api key/i.test(raw) ? 401 : r.status, e = Error((g ? "Google " : "OpenLux ") + code + " · " + (g ? tell(code, raw, free, spent) : raw.slice(0, 160)));
    e.raw = "HTTP " + r.status + " " + (d.error?.status || "") + " · " + raw.slice(0, 1500); e.halt = free || spent || code === 401 || code === 403; throw e;
  }
}
const gRoute = (m) => (gk() ? "google/models/" : "api/gemini/") + encodeURIComponent(m) + ":generateContent";
const b64 = (c, type = "image/jpeg", q = 0.92) => c.toDataURL(type, q).split(",")[1];
const blob64 = async (b) => (await read(b)).split(",")[1];
const RATIOS = ["1:1", "3:2", "2:3", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"];
const nearRatio = (w, h) => RATIOS.reduce((a, b) => { const f = (s) => { const [x, y] = s.split(":"); return Math.abs(Math.log(x / y / (w / h))); }; return f(b) < f(a) ? b : a; });
async function gemBody(c, o, maskC) {
  const lim = asCanvas(limit(c, 2048)), low = 560 / Math.min(lim.width, lim.height), im = !maskC ? padMirror(lim) : low > 1 ? scalePic(lim, lim.width * low, lim.height * low) : lim, parts = []; let size = maskC && Math.max(c.width, c.height) < 1100 ? "1K" : { 1024: "1K", 4096: "4K" }[o.res] || "2K";
  if (maskC && Math.min(im.width, im.height) >= 512) { // sửa đúng vùng: trắng là phần được đổi
    const m = make(im.width, im.height), g = ctx(m), t = make(im.width, im.height);
    ctx(t).drawImage(maskC, 0, 0, t.width, t.height); const a = alphaOf(t), d = g.createImageData(m.width, m.height);
    a.forEach((v, i) => { const w = v > 12 ? 255 : 0; d.data[4 * i] = d.data[4 * i + 1] = d.data[4 * i + 2] = w; d.data[4 * i + 3] = 255; }); g.putImageData(d, 0, 0);
    parts.push({ inlineData: { mimeType: "image/png", data: b64(im, "image/png") }, imageMetadata: { referenceType: "BASE_IMAGE" } }, { inlineData: { mimeType: "image/png", data: b64(m, "image/png") }, imageMetadata: { referenceType: "MASK" } });
    if (size === "4K") size = "2K";
  } else { parts.push({ inlineData: { mimeType: "image/jpeg", data: b64(im) } }); maskC = null; }
  for (const s of o.samples) parts.push({ inlineData: { mimeType: "image/jpeg", data: await blob64(s) } });
  parts.push({ text: o.prompt });
  return { contents: [{ role: "user", parts }], generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { imageSize: size, ...(maskC ? {} : { aspectRatio: nearRatio(im.width, im.height) }) } } };
}
async function gemImage(d) {
  const c = d.candidates?.[0], p = (c?.content?.parts || []).filter((x) => x.inlineData?.data && !x.thought).at(-1);
  if (!p) throw Error(/SAFETY|PROHIBITED|BLOCK/i.test((c?.finishReason || "") + (d.promptFeedback?.blockReason || "")) ? "Google từ chối ảnh hoặc yêu cầu này" : "Google không trả ảnh, hãy chạy lại");
  return decode("data:" + (p.inlineData.mimeType || "image/png") + ";base64," + p.inlineData.data);
}
const paintLux = window.paintAI;
window.paintAI = async function (c, o, signal, m) {
  if (o.ready) return fitShot(o.ready, c, o, m, o.matted);
  if (!gem(o.model)) return paintLux(c, o, signal, m);
  return fitShot(await gemImage(await gcall(gRoute(o.model), await gemBody(c, o, m), signal)), c, o, m, !m);
};
const askLux = window.askVision;
window.askVision = async function (prompt, images, signal) {
  const m = readModel();
  if (!gem(m) || !gk()) return askLux(prompt, images, signal);
  const d = await gcall(gRoute(m), { contents: [{ role: "user", parts: [...images.map((c) => ({ inlineData: { mimeType: "image/jpeg", data: b64(asCanvas(limit(asCanvas(c), 1280)), "image/jpeg", 0.9) } })), { text: prompt }] }] }, signal, 120000);
  const t = (d.candidates?.[0]?.content?.parts || []).filter((p) => p.text && !p.thought).map((p) => p.text).join("");
  if (!t) throw Error("Model đọc ảnh không trả lời");
  return t;
};
window.needKey = function (vision) {
  if (via(imageModel()) && (!vision || (readModel() && via(readModel())))) return true;
  config.showModal(); $("apiStatus").textContent = brush === "apivn" && !vk() ? "Dán khóa APIVN, hoặc chọn nơi vẽ khác." : gk() || ok() || vk() ? "Bấm Kết nối để chọn model đọc ảnh." : "Dán một khóa để bắt đầu.";
  return false;
};
// Mở hộp Kết nối từ mọi nơi, bấm vào ô là chọn hết khóa cũ để dán đè
function openKeys() { if (modal.open) modal.close(); if (!config.open) config.showModal(); $(brush === "apivn" ? "vKey" : gk() || !ok() ? "gKey" : "keyInput").focus(); }
for (const k of ["gKey", "keyInput", "vKey"]) $(k).addEventListener("focus", (e) => e.target.select());
// ---- Hộp giá tiền: chạy ngay hoặc qua đêm ----
window.askCost = function (n, per, reads, samples, again = 0) {
  if (costOK) { costOK = false; return true; }
  const m = imageModel(), size = mode === 10 ? 2048 : +res || 2048, usd = priceOf(n, reads, size, m), night = m === NB3 && gk() && !($("region")?.checked && mode !== 10) && !(mode === 12 || +frameRatio) && mode !== 14;
  popup("", '<div class="cost"><img src="ui/may-anh.png" alt=""><b id="cN"></b><span id="cM"></span></div><button class="gold big" id="cNow"></button><button class="big night" id="cNight"></button><small id="cNote"></small><button id="cKey">Đổi khóa</button>');
  $("cKey").onclick = openKeys;
  $("cN").textContent = n + " ảnh"; $("cM").textContent = modelName(m) + (samples ? " · " + samples + " ảnh mẫu" : "");
  $("cNow").innerHTML = "<span>Chạy ngay</span><b></b>"; $("cNow").lastChild.textContent = usd ? "≈ " + dong(usd) : "theo giá OpenLux";
  $("cNight").hidden = !night; $("cNight").innerHTML = ic("moon-star") + "<span>Qua đêm</span><b></b>"; $("cNight").lastChild.textContent = usd ? "≈ " + dong(priceOf(n, 0, size, m) / 2 + reads * 0.003) : "";
  const said = [reads && "AI đọc riêng " + Math.min(reads, n) + " ảnh", again && again + " ảnh đã đọc rồi, dùng lại ghi chú riêng của ảnh đó"].filter(Boolean).join(", ");
  $("cNote").textContent = (said && qaMode !== "ai" ? said[0].toUpperCase() + said.slice(1) + ". " : "") + "Ảnh được gửi tới " + ({ google: "Google", apivn: "APIVN và nhà cung cấp phía sau họ" }[via(m)] || "OpenLux") + (reads && via(readModel()) === "google" && via(m) !== "google" ? ", bước đọc ảnh gửi tới Google" : "") + ". Giá ước tính, chưa tính lần chạy lại.";
  const go = (x) => () => { nightOn = x; costOK = true; modal.close(); lastRun?.(); costOK = nightOn = false; };
  $("cNow").onclick = go(false); $("cNight").onclick = go(true);
  return false;
};
// Ô yêu cầu để trống: báo người dùng ghi, hoặc dùng câu mặc định của công cụ
const DEFAULTS = [...prompts]; for (let i = 3; i < 15; i++) prompts[i] = "";
res = "2048";
const runInner = window.aiRun;
window.aiRun = function (list) {
  if (mode === 10 || prompts[mode]?.trim()) return runInner(list);
  const local = $("region")?.checked && regionMode !== "yeucau";
  if ([3, 4, 8, 11, 13, 14].includes(mode) && !refs.length && !styleRefs.length && !local && !(mode === 3 && +frameRatio)) { $("promptText")?.focus(); return msg("Ghi điều bạn muốn, hoặc chọn ảnh mẫu"); }
  prompts[mode] = refs.length || styleRefs.length ? "Làm theo ảnh mẫu, giữ người trong ảnh chính." : [5, 9].includes(mode) || local ? "" : DEFAULTS[mode] || "";
  try { return runInner(list); } finally { prompts[mode] = ""; }
};
for (const k of ["aiRun", "wedRun"]) { const f = window[k]; window[k] = function (...a) { if (k === "wedRun" || mode !== 10) lastRun = () => f(...a); if (autoModel || brush !== "auto" || isVn($("modelId").value)) $("modelId").value = imageModel(); return f(...a); }; }
// ---- Chạy qua đêm (Google Batch, nửa giá) ----
const enqOld = window.enqueue;
window.enqueue = function (p, t, fn) { const night = nightOn; if (!night) return enqOld(p, t, fn); let me; me = enqOld(p, t + " · qua đêm", (j, st) => { j.night = true; return fn(j, st); }); me.night = true; return me; };
const editOld = window.editJob;
window.editJob = async function (j, stage, p, o) {
  if (!j.night) return editOld(j, stage, p, o);
  let err; try { await nightPack(j, stage, p, o); } catch (e) { err = e; }
  j.nightDone = true;
  if (nightBag.length && !jobs.some((x) => x.night && !x.nightDone && ["queued", "running"].includes(x.status))) await sendNight(stage, j.signal);
  if (err) throw err;
};
async function nightPack(j, stage, p, o) {
  let note = ""; const from = startOf(j, p), src = await full(from);
  if (o.read !== "tat") { stage("Đọc ảnh"); note = await readPhoto(p, src, j.signal, o.read, topLayer(from)); }
  const q = { ...o, prompt: buildPrompt(o, fitNote(p, note, o)) + (await shotRule(src, o)) };
  if (sendFace) try { stage("Cắt mặt"); const f = await faceCrops(p); if (f.length) { q.samples = [...o.samples, ...f]; q.prompt += "\n\n" + f.length + " ảnh cuối là gương mặt thật của người trong ảnh chính, từ trái sang phải. Chỉ dùng để giữ nhận dạng."; } } catch {}
  if (o.samples.length) await prepSamples(o, src, q);
  stage("Đóng gói"); p.layers[0].id ??= crypto.randomUUID();
  const keepO = Object.fromEntries(["title", "want", "rules", "finish", "engine", "face", "zone", "light", "force", "keepStrength", "gu", "clean", "strength", "only", "oldVeil", "auto", "softOnly", "lightOnly", "model", "res", "grade", "backdrop", "dress", "newWear"].filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
  keepO.matted = true; keepO.free = freeShot(o);
  keepO.keepZones = (o.keepZones || []).filter((z) => z !== "vung");
  nightBag.push({ key: crypto.randomUUID(), layer: p.layers[0].id, name: p.name, o: keepO, body: await gemBody(src, q) });
}
async function sendNight(stage, signal) {
  const all = nightBag.splice(0), packs = [[]]; let size = 0;
  for (const it of all) { const n = JSON.stringify(it.body).length; if (size + n > 14e6 && packs.at(-1).length) { packs.push([]); size = 0; } packs.at(-1).push(it); size += n; }
  for (const [i, L] of packs.entries()) {
    stage("Gửi gói " + (i + 1) + "/" + packs.length);
    const d = await gcall("google/models/" + NB3 + ":batchGenerateContent", { batch: { display_name: "synhon-" + Date.now(), input_config: { requests: { requests: L.map((x) => ({ request: { contents: x.body.contents, generation_config: x.body.generationConfig }, metadata: { key: x.key } })) } } } }, signal);
    const name = d.name || d.metadata?.name; if (!/^batches\/[\w-]+$/.test(name || "")) throw Error("Google không trả mã gói");
    const r = await fetch("qua-dem", { method: "POST", body: JSON.stringify({ id: name.split("/")[1], time: Date.now(), items: L.map(({ body, ...x }) => x) }) }); if (!r.ok) throw Error("Không lưu được gói " + name);
  }
  await autosave(); await nightCheck(); msg("Đã gửi " + all.length + " ảnh. Bạn tắt app được, hôm sau mở lại để nhận.");
}
let nights = [];
const nightState = (s) => (/SUCC/.test(s) ? "xong" : /FAIL|EXPIRED|CANCEL/.test(s) ? "loi" : "cho");
async function nightCheck() {
  nights = await fetch("qua-dem").then((r) => r.json()).catch(() => []);
  if (gk()) for (const n of nights) if (n.state !== "xong") try { const d = await gcall("google/batches/" + n.id, null, null, 120000, true); n.state = nightState(String(d.metadata?.state || d.state || "")); if (n.state === "xong") n.data = d; } catch (e) { n.note = e.message; }
  const b = $("nightBtn"); if (b) { b.hidden = !nights.length; b.dataset.n = nights.length; b.classList.toggle("ready", nights.some((n) => n.state === "xong")); }
}
async function nightTake(n) {
  const d = n.data || (await gcall("google/batches/" + n.id, null, null, 300000, true)), R = d.response || d.dest || d.metadata?.output || {}, L = Array.isArray(R.inlinedResponses) ? R.inlinedResponses : R.inlinedResponses?.inlinedResponses || [];
  const miss = []; let left = 0; modal.close();
  for (const [i, it] of n.items.entries()) {
    const e = L.find((x) => x.metadata?.key === it.key) || (L.some((x) => x.metadata?.key) ? null : L[i]), p = photos.find((x) => x.layers[0].id === it.layer);
    if (!p) { miss.push(it); continue; }
    left++; enqOld(p, it.o.title, async (j, st) => { if (!e || e.error) throw Error(e?.error?.message || "Google không trả ảnh này"); await editOld(j, st, p, { ...it.o, samples: [], read: "tat", ready: await gemImage(e.response || e) }); });
  }
  if (miss.length) { await fetch("qua-dem", { method: "POST", body: JSON.stringify({ id: n.id, time: n.time, items: miss }) }); msg("Còn " + miss.length + " ảnh thuộc dự án khác. Mở dự án đó rồi nhận tiếp."); }
  else if (left) await fetch("qua-dem/xoa", { method: "POST", body: JSON.stringify({ id: n.id }) });
  await nightCheck();
}
async function nightBox() {
  popup("Qua đêm", '<div id="nL" class="stack">Đang kiểm tra…</div>'); await nightCheck(); if (!$("nL")) return;
  $("nL").replaceChildren(...nights.map((n) => { const d = document.createElement("div"), s = document.createElement("span"); d.className = "row nt " + (n.state || "cho"); s.className = "fill"; s.textContent = n.items.length + " ảnh · " + new Date(n.time).toLocaleString("vi", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) + " · " + (!gk() ? "cần khóa Google" : { xong: "đã xong", loi: "lỗi hoặc hết hạn", cho: "đang chờ" }[n.state] || n.note || "đang chờ"); d.append(s); if (n.state === "xong") { const b = btn("Nhận ảnh", () => nightTake(n)); b.className = "gold"; d.append(b); } if (n.state === "loi") d.append(btn("Bỏ", async () => { await fetch("qua-dem/xoa", { method: "POST", body: JSON.stringify({ id: n.id }) }); nightBox(); })); return d; }));
  if (!nights.length) $("nL").textContent = "Chưa có gói nào.";
}
setInterval(() => nights.length && gk() && nightCheck(), 300000);
// ---- Kết nối và tạo ảnh mới ----
async function connect() {
  const s = $("apiStatus"), t = []; s.textContent = "Đang kết nối…";
  if (gk()) try {
    const d = await gcall("google/models", null, null, 30000, true), ids = (d.models || []).map((m) => m.name.replace("models/", ""));
    const f = ids.filter((n) => /^gemini-[\d.]+-flash$/.test(n)).sort((a, b) => parseFloat(b.slice(7)) - parseFloat(a.slice(7))); if (f[0]) gReader = f[0];
    modelIds = [...new Set([...modelIds, ...ids])]; t.push(ids.includes(NB3) ? "Google sẵn sàng" : "Google nhận khóa nhưng chưa thấy Nano Banana 3, kiểm tra thanh toán");
  } catch (e) { t.push(e.message); }
  if (ok()) { await $("loadModels").onclick(); t.push($("apiStatus").textContent.startsWith("OpenLux ") ? $("apiStatus").textContent : "OpenLux sẵn sàng"); }
  if (vk()) try { t.push(await vnConnect()); } catch (e) { t.push(e.message); }
  s.textContent = t.join(" · ") || "Dán một khóa để bắt đầu."; quickModels(); savePrefs(); nightCheck(); showPrice?.();
}
window.generateBox = function () {
  if (!needKey(false)) return;
  popup("Tạo ảnh mới", '<textarea id="genText" placeholder="Tả bức ảnh bạn muốn…"></textarea><div class="row"><select id="aspect" aria-label="Khung">' + RATIOS.map((r) => "<option>" + r + "</option>").join("") + '</select><button class="gold" id="createImages">Tạo</button></div>');
  $("createImages").onclick = () => {
    const text = $("genText").value.trim(), ar = $("aspect").value, m = imageModel(3); if (!text) return; modal.close();
    run(async () => {
      job.hidden = false; progressText.textContent = "Đang tạo ảnh…"; controller = new AbortController();
      try {
        const pic = isVn(m) ? await vnMake(text, ar, controller.signal) : gem(m) ? await gemImage(await gcall(gRoute(m), { contents: [{ role: "user", parts: [{ text }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { imageSize: "2K", aspectRatio: ar } } }, controller.signal)) : await decode("data:image/png;base64," + (await openlux("images/generations", JSON.stringify({ model: m, prompt: text, n: 1, size: "auto" }), controller.signal)).data[0].b64_json);
        photos.push(photo("Ảnh tạo mới.png", scalePic(pic).toDataURL())); await show(photos.length - 1);
      } finally { job.hidden = true; }
    });
  };
};
Object.assign(PREF, { auto: [() => autoModel, (v) => (autoModel = v !== false)], gReader: [() => gReader, (v) => /^gemini-/.test(v) && (gReader = v)] });
