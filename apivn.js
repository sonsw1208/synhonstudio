"use strict";
// Synhon · Nối APIVN (https://apivn.vn/v1, chuẩn OpenAI). Trong app, model của APIVN có tiền tố "apivn:"
const vnCall = async (route, body, signal, ms = 355000) => {
  for (let n = 0; ; n++) {
    const s = signal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms), r = await fetch("apivn/" + route, { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + vk(), ...(typeof body === "string" ? { "Content-Type": "application/json" } : {}) }, body: body || undefined, signal: s, redirect: "error" });
    const d = await r.json().catch(() => ({})); if (r.ok) return d;
    const raw = String(d.error?.message || d.message || (typeof d.error === "string" ? d.error : "") || "không có mô tả"), c = r.status;
    if (c === 429 && n < 3) { await wait(4000 * 2 ** n); if (signal?.aborted) throw Error("Đã dừng"); continue; }
    const vi = c === 401 ? "Khóa sai, hết hạn, hết hạn mức hoặc đã bị tắt. Chép lại khóa APIVN." : c === 403 ? (/quota|balance|số dư|insufficient/i.test(raw) ? "Tài khoản APIVN hết tiền. Nạp thêm rồi chạy lại." : "Hết tiền, hoặc khóa bị giới hạn nhóm. Khóa cần ở nhóm Tự động hoặc Image.") : c === 413 ? "Ảnh gửi đi quá nặng." : c === 429 ? "Gửi quá nhanh. Chờ một phút rồi chạy lại." : /model_not_found|no available channel/i.test(raw) ? "Khóa này không gọi được model, hoặc model đang tạm ngưng." : c === 504 || c === 524 ? "Máy chủ vẽ quá lâu. Chạy lại, hoặc chọn cỡ ảnh nhỏ hơn." : c >= 500 ? "Máy chủ APIVN đang bận hoặc lỗi. Chờ một hai phút rồi chạy lại." : raw.slice(0, 200);
    const e = Error("APIVN " + c + " · " + vi); e.code = c; e.raw = "HTTP " + c + " · " + raw.slice(0, 1500); e.halt = c === 401 || c === 403; throw e;
  }
};
// Tài liệu APIVN chỉ ghi ba khung 1:1, 3:2, 2:3. Ảnh khung khác được nới mép soi gương cho vừa rồi cắt trả lại
const VN_SHAPE = [[1, 1], [3, 2], [2, 3]], VN_DOC = ["1024x1024", "1536x1024", "1024x1536"];
let vnTier = 0; // 0: thử cỡ lớn. 1: chỉ dùng cỡ ghi trong tài liệu. 2: bỏ cả vùng chọn
function vnFrame(c) {
  const a = c.width / c.height, i = VN_SHAPE.map(([x, y]) => Math.abs(Math.log(x / y / a))).reduce((m, v, k, L) => (v < L[m] ? k : m), 0), R = VN_SHAPE[i][0] / VN_SHAPE[i][1];
  let W = c.width, H = c.height; if (Math.abs(R / a - 1) < 0.012) return { i, W, H, x: 0, y: 0, pic: c }; a < R ? (W = Math.round(H * R)) : (H = Math.round(W / R));
  const x = Math.floor((W - c.width) / 2), y = Math.floor((H - c.height) / 2), z = make(W, H), g = ctx(z);
  for (const k of [-1, 0, 1]) { g.save(); if (W > c.width) { g.translate(x + (k ? (k < 0 ? 0 : 2 * c.width) : 0), 0); if (k) g.scale(-1, 1); } else { g.translate(0, y + (k ? (k < 0 ? 0 : 2 * c.height) : 0)); if (k) g.scale(1, -1); } g.drawImage(c, 0, 0); g.restore(); }
  return { i, W, H, x, y, pic: z };
}
const vnSize = (i, res) => { if (vnTier || res <= 1024) return VN_DOC[i]; const [a, b] = VN_SHAPE[i], k = Math.floor(Math.min(res, 3840) / Math.max(a, b) / 16) * 16, m = a === b ? Math.min(k, 2048) : k; return a * m + "x" + b * m; };
const vnPic = (d) => { const b = d.data?.[0]?.b64_json; if (!b) throw Error("APIVN không trả ảnh, hãy chạy lại"); return decode("data:image/png;base64," + b.replace(/^data:[^,]+,/, "")); };
async function vnPaint(c, o, signal, m) {
  const im = asCanvas(limit(c, 2048)), F = vnFrame(im), src = await toBlob(F.pic, "image/jpeg"); let pic;
  for (;;) {
    const tier = vnTier, fd = new FormData(); fd.append("model", vnId(o.model)); fd.append("prompt", o.prompt); fd.append("size", vnSize(F.i, o.res || 2048)); if (!tier) fd.append("quality", o.grade || "high");
    fd.append("image", src, "source.jpg"); for (const [i, b] of o.samples.entries()) fd.append("image", b, "ref" + i + ".jpg");
    if (m && tier < 2) { const cut = make(F.W, F.H), g = ctx(cut); g.fillRect(0, 0, F.W, F.H); g.globalCompositeOperation = "destination-out"; g.drawImage(m, F.x, F.y, im.width, im.height); fd.append("mask", await toBlob(cut), "mask.png"); }
    try { pic = await vnPic(await vnCall("images/edits", fd, signal)); break; } catch (e) {
      // Chỉ lùi khi máy chủ chê tham số, không lùi khi ảnh bị từ chối vì nội dung
      const why = e.raw || ""; if (e.code !== 400 || /safety|policy|moderation|content_/i.test(why) || !/size|resolution|quality|mask|param|unsupported|not supported|kích thước/i.test(why) || tier >= (m ? 2 : 1)) throw e;
      if (vnTier === tier) vnTier = !tier && !/mask/i.test(why) ? 1 : 2;
    }
  }
  const w = pic.naturalWidth || pic.width, h = pic.naturalHeight || pic.height;
  if (Math.max(w, h) < Math.min(1500, o.res || 2048)) msg("APIVN trả ảnh nhỏ: " + w + " × " + h + " px");
  if (F.pic !== im && Math.abs(w / h / (F.W / F.H) - 1) < 0.02) { const k = w / F.W, z = make(im.width * k, im.height * k); ctx(z).drawImage(pic, -F.x * k, -F.y * k, w, h); pic = z; }
  return fitShot(pic, c, o, m);
}
const paintVn = window.paintAI; window.paintAI = async function (c, o, signal, m) { return isVn(o.model) && !o.ready ? vnPaint(c, o, signal, m) : paintVn(c, o, signal, m); };
const askVn = window.askVision;
window.askVision = async function (prompt, images, signal) {
  const model = readModel(); if (!isVn(model)) return askVn(prompt, images, signal);
  const d = await vnCall("chat/completions", JSON.stringify({ model: vnId(model), stream: false, messages: [{ role: "user", content: [{ type: "text", text: prompt }, ...images.map((c) => ({ type: "image_url", image_url: { url: limit(asCanvas(c), 1280).toDataURL("image/jpeg", 0.9) } }))] }] }), signal, 120000), m = d.choices?.[0]?.message?.content, t = typeof m === "string" ? m : (m || []).map((x) => x.text || "").join("");
  if (!t) throw Error("Model đọc ảnh của APIVN không trả lời"); return t;
};
async function vnConnect() {
  const ids = ((await vnCall("models", null, null, 30000)).data || []).map((m) => m.id), ver = (s) => parseFloat(/[\d.]+/.exec(s)?.[0]) || 0, top = (re) => ids.filter((n) => re.test(n)).sort((a, b) => ver(b) - ver(a))[0];
  vReader = top(/^gemini-[\d.]+-flash$/) || top(/^gemini-[\d.]+-flash(-lite)?/) || top(/^gpt-[\d.]+.*mini$/) || top(/^claude-haiku/) || "";
  if (vReader && isImage(vReader)) vReader = "";
  if (!ids.includes(SUN)) return "APIVN nhận khóa nhưng chưa thấy " + SUN + ", khóa cần ở nhóm Tự động hoặc Image";
  return "APIVN sẵn sàng" + (vReader || readModel() ? "" : ". Khóa này không đọc ảnh được, hãy đặt AI đọc ảnh ở mức Tắt");
}
const vnMake = async (text, ar, signal) => { const [a, b] = ar.split(":").map(Number), i = a === b ? 0 : a > b ? 1 : 2; return vnPic(await vnCall("images/generations", JSON.stringify({ model: SUN, prompt: text, size: VN_DOC[i] }), signal)); };
// ---- Chọn nơi vẽ ----
function brushRow() {
  const s = $("brushSeg"); if (!s) return; s.replaceChildren(...[["auto", "Tự chọn"], ["google", "Google"], ["openlux", "OpenLux"], ["apivn", "APIVN"]].map(([k, n]) => { const b = btn(n, () => { brush = k; savePrefs(); brushRow(); showPrice(); }, brush === k); b.setAttribute("aria-pressed", brush === k); return b; }));
  $("brushNote").textContent = { auto: "Ưu tiên Google, rồi OpenLux, rồi APIVN.", google: "Nano Banana 3.", openlux: "GPT Image 2.6 Sunburst qua OpenLux.", apivn: "GPT Image 2.6 Sunburst qua APIVN, giá niêm yết 60đ mỗi ảnh." }[brush];
}
$("vKey").addEventListener("change", () => { if (vk() && brush === "auto") { brush = "apivn"; brushRow(); savePrefs(); } showPrice(); });
PREF.brush = [() => brush, (v) => { if (["auto", "google", "openlux", "apivn"].includes(v)) { brush = v; brushRow(); } }];
