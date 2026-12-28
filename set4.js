"use strict";
// Synhon 4 · Làm cả bộ: lọc ảnh, gu của tôi, đồng bộ màu. Tất cả chạy trên máy
async function styleOf(im) {
  const c = scalePic(limit(asCanvas(im), 640)); let skin = null;
  try { skin = alphaOf(await segment(c, "skin")); } catch {}
  return fx("styleStats", { data: pixels(c), skin });
}
const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
function mixStyles(L) {
  const S = L.filter((l) => l.s);
  return { q: L[0].q.map((_, i) => avg(L.map((l) => l.q[i]))), z: L[0].z.map((_, i) => { const v = L.map((l) => l.z[i]).filter((x) => x[2]); return v.length ? [avg(v.map((x) => x[0])), avg(v.map((x) => x[1])), 1] : [0, 0, 0]; }), c: avg(L.map((l) => l.c)), s: S.length ? [0, 1, 2].map((i) => avg(S.map((l) => l.s[i]))) : null };
}
async function applyGu(c, g, k) {
  const from = await styleOf(c);
  // Gu học từ cặp trước/sau: cộng phần thay đổi. Gu học từ ảnh đẹp: kéo về màu trung bình của các ảnh đó
  const to = g.pair ? { q: from.q.map((v, i) => Math.max(0, Math.min(255, v + g.q[i]))), z: from.z.map((v, i) => (v[2] && g.z[i][2] ? [v[0] + g.z[i][0], v[1] + g.z[i][1], 1] : [0, 0, 0])), c: from.c * g.c, s: from.s && g.s ? from.s.map((v, i) => v + g.s[i]) : null } : g;
  let skin = null;
  if (from.s && to.s) try { skin = alphaOf(blurMask(limit(await segment(c, "skin"), 1200), 3), c.width, c.height); } catch {}
  const d = pixels(c), r = await fx("styleApply", { data: d, from, to, skin, k }, [d.buffer]);
  ctx(c).putImageData(new ImageData(r.data, c.width, c.height), 0, 0);
  return c;
}
async function runSet(title, list, fn) {
  if (busy) return msg("Đang xử lý ảnh…");
  if (!list.length) return msg("Không có ảnh phù hợp");
  modal.close();
  run(async () => {
    stopped = false; queueActive = true; job.hidden = false; let n = 0;
    try { for (const p of list) { if (stopped) break; progressText.textContent = title + " · " + (n + 1) + "/" + list.length; const c = await fn(await full(p), p); if (stopped) break; result(p, title, c); c.width = 1; n++; } }
    finally { job.hidden = true; queueActive = false; await show(index); }
    msg(title + ": xong " + n + "/" + list.length + " ảnh");
  });
}
let guPick = 0;
function guBox() {
  popup("Gu của tôi và đồng bộ màu", '<label>Mức áp dụng <output id="gkv"></output><input type="range" id="gk" min="10" max="100"></label><h3>Đồng bộ cả bộ</h3><p>Lấy ảnh đang xem làm chuẩn, kéo màu và độ sáng các ảnh khác về gần giống. Nên dùng cho ảnh cùng bối cảnh.</p><button id="gSync"></button><h3>Gu của tôi</h3><div id="gList" class="stack"></div><details id="gNew"><summary>Tạo gu mới</summary><label>Tên gu<input id="gName" maxlength="40" placeholder="Ví dụ: Studio kem của mình"></label><label>Ảnh đã chỉnh ưng ý (nên 5–20 ảnh)<input type="file" id="gAfter" multiple accept="image/jpeg,image/png,image/webp"></label><label>Ảnh trước khi chỉnh, nếu có (cùng số lượng, cùng thứ tự tên)<input type="file" id="gBefore" multiple accept="image/jpeg,image/png,image/webp"></label><p>Có ảnh trước thì Synhon học đúng cách bạn chỉnh. Không có thì học màu chung của các ảnh đẹp.</p><button class="gold" id="gMake">Học gu này</button></details>');
  const others = targets().filter((p) => p !== current());
  $("gk").value = guForce * 100; $("gkv").value = Math.round(guForce * 100) + "%";
  $("gk").oninput = (e) => { guForce = e.target.value / 100; $("gkv").value = e.target.value + "%"; };
  $("gk").onchange = savePrefs;
  $("gSync").textContent = "Đồng bộ " + others.length + " ảnh " + (selection.size ? "đã chọn" : "còn lại") + " theo ảnh đang xem"; $("gSync").disabled = !others.length;
  $("gSync").onclick = async () => { if (!check()) return; const ref = await styleOf(await full(current())); runSet("Đồng bộ màu", others, (c) => applyGu(c, ref, guForce)); };
  if (!gus.length) { $("gList").textContent = "Chưa có gu nào."; $("gNew").open = true; }
  gus.forEach((g, i) => { const d = document.createElement("div"), b = document.createElement("b"); b.textContent = g.name + " · học từ " + g.n + (g.pair ? " cặp trước/sau" : " ảnh"); d.append(b, chipsRow(btn("Áp ảnh này", () => check() && runSet("Gu " + g.name, [current()], (c) => applyGu(c, g, guForce))), btn("Áp " + (selection.size ? selection.size + " ảnh đã chọn" : "cả bộ"), () => runSet("Gu " + g.name, targets(), (c) => applyGu(c, g, guForce))), btn("Xóa", () => { if (confirm("Xóa gu " + g.name + "?")) { gus.splice(i, 1); wed.gu = 0; savePrefs(); guBox(); } }))); $("gList").append(d); });
  $("gMake").onclick = async () => {
    const sort = (f) => [...f].sort((a, b) => a.name.localeCompare(b.name, "vi", { numeric: true })), A = sort($("gAfter").files), B = sort($("gBefore").files), name = $("gName").value.trim();
    if (!name || !A.length) return alert("Cần tên và ít nhất một ảnh đã chỉnh");
    if (B.length && B.length !== A.length) return alert("Số ảnh trước và sau phải bằng nhau");
    $("gMake").disabled = true;
    try {
      const st = async (f, i, t) => { $("gMake").textContent = "Đang học " + t + " " + (i + 1) + "…"; return styleOf(await decode(await read(f))); }, a = [], b = [];
      for (const [i, f] of A.entries()) a.push(await st(f, i, "ảnh sau")); for (const [i, f] of B.entries()) b.push(await st(f, i, "ảnh trước"));
      let g = mixStyles(a);
      if (b.length) { const D = a.map((x, i) => { const y = b[i]; return { q: x.q.map((v, k) => v - y.q[k]), z: x.z.map((v, k) => (v[2] && y.z[k][2] ? [v[0] - y.z[k][0], v[1] - y.z[k][1], 1] : [0, 0, 0])), c: x.c / Math.max(2, y.c), s: x.s && y.s ? x.s.map((v, k) => v - y.s[k]) : null }; }); g = { ...mixStyles(D), pair: true }; }
      gus.push({ ...g, name, n: a.length }); savePrefs(); guBox(); panel();
    } catch (e) { alert("Không học được: " + e.message); $("gMake").disabled = false; $("gMake").textContent = "Học gu này"; }
  };
}
// ---- Lọc ảnh ----
const cullData = new WeakMap(); let cullFilter = "tat", cullStop = false;
async function readCull(p) {
  const l = p.layers[0]; if (cullData.has(l)) return cullData.get(l);
  const im = await decode(l.src), c = scalePic(limit(im, 1600)), F = await meshAll(c), k = im.width / c.width, d = { faces: F.length, closed: 0 };
  const sharp = (x, y, w, h) => { const s = Math.min(1, 256 / Math.max(w, h)), t = make(Math.max(24, w * s), Math.max(24, h * s)); ctx(t).drawImage(im, x, y, w, h, 0, 0, t.width, t.height); const g = grayOf(t, t.width, t.height), W = t.width; let a = 0, b = 0, m = 0, n = 0; for (const v of g) { m += v; b += v * v; } m /= g.length; b = b / g.length - m * m; for (let j = 1; j < t.height - 1; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i; a += (4 * g[q] - g[q - 1] - g[q + 1] - g[q - W] - g[q + W]) ** 2; n++; } return a / n / (b + 30); };
  const big = F.filter((f) => f.w > c.width * 0.025);
  for (const f of big) { const e = (a, b, u, v) => Math.hypot(f.pts[a][0] - f.pts[b][0], f.pts[a][1] - f.pts[b][1]) / Math.hypot(f.pts[u][0] - f.pts[v][0], f.pts[u][1] - f.pts[v][1]); if (Math.max(e(159, 145, 33, 133), e(386, 374, 263, 362)) < 0.13) d.closed++; }
  d.sharp = big.length ? Math.max(...big.map((f) => sharp((f.x - f.w / 2) * k, (f.y - f.h / 2) * k, f.w * k, f.h * k))) : Math.max(...[0.1, 0.4, 0.7].flatMap((u) => [0.1, 0.4, 0.7].map((v) => sharp(im.width * u, im.height * v, im.width * 0.2, im.height * 0.2))));
  d.kind = big.length ? "mat" : "canh";
  const g = grayOf(c, 160, 160); let hi = 0, lo = 0; for (const v of g) { if (v > 252) hi++; if (v < 5) lo++; } d.hi = hi / 25600; d.lo = lo / 25600;
  const t = grayOf(c, 9, 8), u = grayOf(c, 8, 9); d.hash = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) d.hash.push(t[y * 9 + x] > t[y * 9 + x + 1] ? 1 : 0, u[y * 8 + x] > u[(y + 1) * 8 + x] ? 1 : 0);
  d.tint = [0, 1, 2].map((i) => stats(c)[i][0]); cullData.set(l, d); return d;
}
function judge() {
  const D = photos.map((p) => cullData.get(p.layers[0])), med = {};
  for (const k of ["mat", "canh"]) { const a = D.filter((d) => d?.kind === k).map((d) => d.sharp).sort((x, y) => x - y); med[k] = a[a.length >> 1]; }
  let group = 0;
  D.forEach((d, i) => {
    if (!d) return; d.notes = [];
    if (d.closed) d.notes.push(d.closed + " người nhắm mắt hoặc nhìn xuống"); if (D.length > 2 && d.sharp < med[d.kind] * 0.4) d.notes.push("Có thể mờ"); if (d.hi > 0.12) d.notes.push("Vùng cháy sáng lớn"); if (d.lo > 0.45) d.notes.push("Quá tối");
    d.group = 0;
    for (let k = i - 1; k >= Math.max(0, i - 12); k--) if (D[k] && D[k].hash.filter((v, n) => v !== d.hash[n]).length <= 18 && D[k].tint.every((v, n) => Math.abs(v - d.tint[n]) < 32)) { D[k].group ||= ++group; d.group = D[k].group; break; }
  });
  for (let g = 1; g <= group; g++) { const L = D.filter((d) => d?.group === g), s = (d) => -3 * d.closed - (d.hi > 0.12 ? 1 : 0) + d.sharp / (Math.max(...L.map((x) => x.sharp)) || 1), best = L.reduce((a, b) => (s(b) > s(a) ? b : a)); L.forEach((d) => (d.best = d === best)); }
  return D;
}
async function cullBox() {
  if (!photos.length) return msg("Hãy mở ảnh trước"); if (busy) return msg("Chờ xử lý xong");
  popup("Lọc ảnh", '<div class="chips" id="kF"></div><p id="kI"></p><div id="kG"></div><div class="row"><button id="kAuto">Tự đánh dấu</button><button id="kSel">Chọn các ảnh Giữ để chỉnh</button><button id="kDel">Bỏ ảnh đã đánh dấu Bỏ</button></div>');
  modal.classList.add("wide"); cullStop = false; modal.onclose = () => { cullStop = true; modal.classList.remove("wide"); modal.onclose = null; renderList(); autosaveSoon(); };
  const draw = () => {
    if (!$("kG")) return; const D = judge(), T = { tat: ["Tất cả", () => 1], loi: ["Nên xem lại", (p, d) => d?.notes.length], trung: ["Gần giống nhau", (p, d) => d?.group], giu: ["Giữ", (p) => p.flag === "giu"], bo: ["Bỏ", (p) => p.flag === "bo"] };
    $("kF").replaceChildren(...Object.entries(T).map(([k, [n, f]]) => btn(n + " · " + photos.filter((p, i) => f(p, D[i])).length, () => { cullFilter = k; draw(); }, cullFilter === k)));
    let L = photos.map((p, i) => [p, D[i]]).filter(([p, d]) => T[cullFilter][1](p, d)); if (cullFilter === "trung") L.sort((a, b) => a[1].group - b[1].group);
    $("kG").replaceChildren(...L.map(([p, d]) => { const w = document.createElement("div"), im = new Image(), t = document.createElement("small"); w.className = "kc " + (p.flag || ""); im.src = p.layers[0].src; im.loading = "lazy"; im.alt = p.name; im.onclick = () => { modal.close(); show(photos.indexOf(p)); }; t.textContent = p.name + (d ? (d.group ? " · nhóm " + d.group + (d.best ? ", tốt nhất" : "") : "") + (d.notes.length ? " · " + d.notes.join(", ") : "") : " · đang đọc…"); const set = (v) => () => { p.flag = p.flag === v ? undefined : v; draw(); }; w.append(im, t, chipsRow(btn("Giữ", set("giu"), p.flag === "giu"), btn("Bỏ", set("bo"), p.flag === "bo"))); return w; }));
  };
  $("kAuto").onclick = () => { photos.forEach((p) => { const d = cullData.get(p.layers[0]); if (d) p.flag = d.notes.includes("Có thể mờ") || (d.group && !d.best) ? "bo" : d.notes.length ? undefined : "giu"; }); draw(); };
  $("kSel").onclick = () => { const a = photos.filter((p) => p.flag === "giu"); if (!a.length) return alert("Chưa đánh dấu Giữ ảnh nào"); selection = new Set(a); modal.close(); panel(); msg("Đã chọn " + a.length + " ảnh để chỉnh"); };
  $("kDel").onclick = () => { const a = photos.filter((p) => p.flag === "bo"); if (a.length && confirm("Đưa " + a.length + " ảnh ra khỏi dự án? Tệp ảnh trên máy không bị xóa.")) { photos = photos.filter((p) => p.flag !== "bo"); selection.clear(); modal.close(); show(0); } };
  draw(); let n = 0;
  for (const p of [...photos]) { if (cullStop) return; $("kI").textContent = "Đang đọc ảnh " + ++n + "/" + photos.length + "…"; try { const had = cullData.has(p.layers[0]); await readCull(p); if (!had && (n % 4 === 0 || n === photos.length)) draw(); } catch { } await wait(0); }
  if ($("kI")) { $("kI").textContent = "Đã đọc xong. Đây là gợi ý, hãy tự xem lại trước khi bỏ ảnh. Bấm vào ảnh để mở lớn."; draw(); }
}
