"use strict";
// Synhon · Phông của từng phong cách: tách từ ảnh mẫu hoặc tải lên, rồi trải đúng một tấm phông cho mọi ảnh của bộ
const sceneRefs = new WeakMap(), sceneBusy = new Set(), scenePics = new Map(); let scenePick = {}, sceneLock = true, sceneAll = null;
PREF.scenePick = [() => scenePick, (v) => (scenePick = v && typeof v === "object" ? v : {})]; PREF.sceneLock = [() => sceneLock, (v) => (sceneLock = v !== false)];
// "": AI vẽ phông theo mẫu, còn lại là mã tấm phông. Chưa chọn thì dùng tấm mới tách gần nhất
const backOf = (a) => { const v = scenePick[a.id]; return v === "" || a.scenes?.some((x) => x.id === v) ? v : a.scenes?.findLast((x) => x.src === "tach")?.id || ""; };
const setBack = (a, v) => { scenePick[a.id] = v; savePrefs(); };
const sceneUrl = (id) => "mau/phong/" + id + ".jpg";
async function putScene(look, d) { const r = await fetch("mau/phong" + (d.img ? "" : "/xoa"), { method: "POST", body: JSON.stringify({ look, ...d }) }); if (!r.ok) throw Error(!d.img ? "Không xóa được phông" : r.status === 400 ? "Mỗi phong cách giữ tối đa 12 tấm phông" : "Không lưu được phông"); const list = await r.json(); for (const t of new Set([...collection, activeLook])) if (t?.id === look) t.scenes = list; return list; }
const scenesOut = (a) => Promise.all((a.scenes || []).map(async (x) => ({ name: x.name, src: x.src, img: asCanvas(await decode(sceneUrl(x.id))).toDataURL("image/jpeg", 0.92) }))).catch(() => []);
// Gắn tấm phông làm ảnh tham chiếu và viết câu dặn, dùng chung chỗ với bộ đồ
async function sceneMix(a, w) {
  const x = a.scenes?.find((s) => s.id === backOf(a)); if (!x) return { ...w, scene: null };
  const r = await fetch(sceneUrl(x.id)); if (!r.ok) throw Error("Không đọc được ảnh phông"); const scene = new File([await r.blob()], x.name + ".jpg", { type: "image/jpeg" }); sceneRefs.set(scene, x.id);
  const seg = w.seg.replace(" Ảnh tham chiếu thứ nhất chỉ để lấy phông, ánh sáng, tông màu.", "") + " PHÔNG: ảnh tham chiếu thứ " + (w.dress ? "ba" : "hai") + " là tấm phông trống dùng chung cho cả bộ ảnh. Dựng đúng tấm phông đó phía sau người: cùng màu, chất liệu, hoa văn, độ sáng, đồ dựng cảnh và vị trí. Không đổi, không thêm, không bớt. Ảnh tham chiếu thứ nhất chỉ để lấy hướng sáng và tông màu trên người.";
  return { ...w, seg, scene };
}
// Tấm phông cần trải ở bước cuối. Chỉ là chữ nên gói chạy qua đêm lưu được
const sceneUse = () => (sceneLock && lookLive() && lookNow.scene && refs.includes(lookNow.scene) ? { id: lookNow.back, props: cdProps } : null);
const scenePic = (id) => { if (!scenePics.has(id)) { scenePics.set(id, decode(sceneUrl(id)).then(asCanvas)); scenePics.get(id).catch(() => scenePics.delete(id)); if (scenePics.size > 3) scenePics.delete(scenePics.keys().next().value); } return scenePics.get(id); };
// ---- Tách phông ----
const SCENEASK = "Xóa hoàn toàn người trong ảnh, cùng quần áo, phụ kiện, đồ cầm trên tay và bóng đổ của người. Trả về đúng bối cảnh trống đó: cùng khung hình, cùng góc máy, cùng tiêu cự. Phông và đồ dựng cảnh đang thấy phải giữ y nguyên màu, chất liệu, vân, hoa văn, độ sáng, độ mờ và đúng vị trí. Chỗ người và bóng che thì nối tiếp tự nhiên theo phông quanh đó. Không người, không hình nhân, không bóng người, không thêm đồ vật, không chữ, không logo, không khung viền.";
// Tỉ lệ da và tóc trong ảnh, 1 nếu thấy rõ gương mặt. Không tính quần áo vì rèm, vải phông hay bị nhận nhầm là đồ mặc
async function whoIn(im, kinds = ["skin", "hair"]) {
  const c = asCanvas(limit(im, 1280)), w = 200, h = Math.round((200 * c.height) / c.width), M = {}, part = (k, x0 = 0, y0 = 0, x1 = w, y1 = h) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) n += M[k]?.[y * w + x] > 127; return n / Math.max(1, (x1 - x0) * (y1 - y0)); };
  for (const k of ["skin", "hair"]) try { M[k] = alphaOf(await segment(c, k), w, h); } catch {}
  // Bó hoa, nếp rèm hay bị nhận nhầm thành mặt: mặt thật phải có da hoặc tóc trong khung
  try { for (const f of await meshAll(c)) { const q = w / c.width, B = [Math.max(0, Math.floor((f.x - f.w / 2) * q)), Math.max(0, Math.floor((f.y - f.h / 2) * q)), Math.min(w, Math.ceil((f.x + f.w / 2) * q)), Math.min(h, Math.ceil((f.y + f.h / 2) * q))]; if (f.w > c.width * 0.03 && (!M.skin || part("skin", ...B) + part("hair", ...B) > 0.25)) return 1; } } catch {}
  // Rèm đỏ, tường cam giống màu da: không thấy tóc thì không phải người
  return M.hair && part("hair") < 0.003 ? 0 : kinds.reduce((n, k) => n + part(k), 0);
}
// Chỉ lấy của AI đúng chỗ người đứng, mọi điểm ảnh còn lại là của ảnh mẫu
async function eraseWho(src, pic) {
  const W = src.width, H = src.height, k = Math.min(1, 720 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), N = w * h;
  const who = Float32Array.from(alphaOf(await segment(src, "person"), w, h), (v) => (v > 40 ? 1 : 0)); let n = 0; for (const v of who) n += v; if (n < N * 0.005) throw Error("không thấy người trong ảnh mẫu");
  const ai = await settle(stretch(pic, W, H), src, "nguoi"), A = pixels(stretch(src, w, h)), B = pixels(stretch(ai, w, h)), hole = floatBlur(who, w, h, 0.012).map((v) => (v > 0.04 ? 1 : 0)), far = floatBlur(who, w, h, 0.03);
  // Cân màu lại theo phần phông sạch: bỏ dần các điểm lệch nhiều như bóng đổ, mảnh áo
  const cast = [0, 1, 2].map((c) => {
    let P = [], g = 1, b = 0; for (let i = 0; i < N; i++) { const p = 4 * i + c; if (!hole[i] && A[p] > 4 && A[p] < 250 && B[p] > 4 && B[p] < 250) P.push(p); }
    for (let t = 0; t < 6 && P.length > N * 0.02; t++) {
      let ma = 0, mb = 0, xy = 0, xx = 0; for (const p of P) { ma += A[p]; mb += B[p]; } ma /= P.length; mb /= P.length; for (const p of P) { xy += (B[p] - mb) * (A[p] - ma); xx += (B[p] - mb) ** 2; }
      g = Math.min(1.3, Math.max(0.77, xx > P.length * 9 ? xy / xx : 1)); b = ma - mb * g; const e = P.map((p) => Math.abs(A[p] - B[p] * g - b)), lim = Math.max(2, [...e].sort((x, y) => x - y)[e.length >> 1] * 2.5); P = P.filter((_, i) => e[i] <= lim);
    }
    return Uint8ClampedArray.from({ length: 256 }, (_, v) => v * g + b);
  }), recast = (d) => { for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = cast[c][d[i + c]]; return d; }; recast(B);
  // Đồ cầm tay, tóc bay, bóng đổ: chỗ AI đã xóa dính liền với người. AI vẽ lệch cả cảnh thì nâng ngưỡng, không cho lan rộng
  const dif = floatBlur(Float32Array.from(who, (_, i) => Math.max(...[0, 1, 2].map((c) => Math.abs(A[4 * i + c] - B[4 * i + c])))), w, h, 0.004), low = [0, 1, 2].map((c) => floatBlur(who.map((_, i) => A[4 * i + c] - B[4 * i + c]), w, h, 0.01)), tone = who.map((_, i) => Math.max(...low.map((x) => Math.abs(x[i])))),
    calm = (x) => { const v = x.filter((_, i) => far[i] < 0.01).sort(); return v[Math.floor(v.length * 0.75)] || 0; }, base = calm(dif), k1 = Math.max(3, base * 1.4), k2 = Math.max(3, calm(tone) * 1.4), odd = dif.map((v, i) => Math.max(v / k1, tone[i] / k2)), wide = floatBlur(who, w, h, 0.06), hard = Math.max(28, base * 2.5),
    // Bóng đổ luôn làm ảnh mẫu tối đi. Chỗ ảnh mẫu sáng hơn, hay ở xa người, chỉ là AI vẽ lệch: phải khác hẳn mới lấy của AI
    gone = (i, lim) => odd[i] > lim * (1 + 5 * (1 - Math.min(1, wide[i] / 0.12))) && (low[0][i] + low[1][i] + low[2][i] < 0 || dif[i] > hard);
  for (let lim = 1, t = 0; t < 7; t++, lim *= 1.5) {
    const seen = Uint8Array.from(hole), L = []; let n0 = 0; for (let i = 0; i < N; i++) { n0 += hole[i]; if (!seen[i] && wide[i] > 0.05 && dif[i] > hard && odd[i] > lim) seen[i] = 1; if (seen[i]) L.push(i); }
    for (let q = 0; q < L.length; q++) { const i = L[q], X = i % w; for (const p of [X && i - 1, X < w - 1 && i + 1, i - w, i + w]) if (p > 0 && p < N && !seen[p] && gone(p, lim)) { seen[p] = 1; L.push(p); } }
    if (L.length - n0 > n * 0.5) continue; const g = floatBlur(Float32Array.from(seen), w, h, 0.006); for (let i = 0; i < N; i++) if (g[i] > 0.1) hole[i] = 1; break;
  }
  const soft = floatBlur(hole, w, h, 0.004), gray = (f) => { const c = make(w, h), d = ctx(c).createImageData(w, h); for (let i = 0; i < N; i++) f(i, d.data, 4 * i); ctx(c).putImageData(d, 0, 0); return c; };
  // Màu ở mép vá kéo về đúng màu ảnh mẫu quanh đó
  const clear = hole.map((v) => 1 - v), D = [0, 1, 2].map((c) => { const x = clear.map((v, i) => v * (A[4 * i + c] - B[4 * i + c])), o = new Float32Array(N), left = new Float32Array(N).fill(1); for (const r of [0.006, 0.015, 0.04, 0.1, 0.25]) { const V = floatBlur(clear, w, h, r), X = floatBlur(x, w, h, r); for (let i = 0; i < N; i++) if (left[i] > 0 && V[i] > 1e-4) { const t = left[i] * Math.min(1, V[i] * 3); o[i] += (t * X[i]) / V[i]; left[i] -= t; } } return floatBlur(o, w, h, 0.003); }), full = (c) => { const z = make(W, H), g = ctx(z); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, W, H); const d = pixels(z); z.width = 1; return d; };
  const M = full(gray((i, d, p) => { d[p + 3] = 255 * sat((soft[i] - 0.1) * 1.6); })), T = full(gray((i, d, p) => { for (let c = 0; c < 3; c++) d[p + c] = 128 + Math.min(40, Math.max(-40, D[c][i])) * 2; d[p + 3] = 255; }));
  const z = stretch(src, W, H), im = ctx(z).getImageData(0, 0, W, H), d = im.data, Q = recast(pixels(ai));
  // Hạt ảnh: AI thường vẽ mịn hơn ảnh chụp
  const rough = (P, inside) => { const v = []; for (let i = 4; i < P.length - 8; i += 28) if (inside ? M[i + 3] === 255 : M[i + 3] === 0) v.push(Math.abs(2 * P[i + 1] - P[i - 3] - P[i + 5])); return v.length ? v.sort((x, y) => x - y)[v.length >> 1] / 1.65 : 0; }, r0 = rough(d, false), r1 = rough(Q, true), grain = Math.min(4, Math.sqrt(Math.max(0, r0 * r0 - r1 * r1)));
  for (let i = 0; i < d.length; i += 4) { const a = M[i + 3] / 255; if (!a) continue; const e = grain ? grain * (Math.random() + Math.random() + Math.random() - 1.5) * 2 : 0; for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * (1 - a) + (Q[i + c] + (T[i + c] - 128) / 2 + e) * a; }
  ctx(z).putImageData(im, 0, 0); return z;
}
async function paintScene(im, signal) {
  const src = asCanvas(limit(im, 3072)), go = async (c, more) => eraseWho(src, await paintAI(c, { model: imageModel(8), grade: $("grade").value, res: +res || 2048, prompt: SCENEASK + more, samples: [], free: true, raw: true, rules: "" }, signal || AbortSignal.timeout(360000)));
  let pic = await go(src, "");
  if ((await whoIn(pic)) > 0.03) { // Che sẵn người rồi nhờ vẽ lại một lần
    pic = await go(asCanvas(await decode(await read(await hideWho(await toBlob(src, "image/jpeg"), "all")))), "\n\nVệt mờ giữa ảnh là chỗ người đã bị xóa. Dựng lại bối cảnh nét và liền ở chỗ đó, tuyệt đối không vẽ người vào.");
    if ((await whoIn(pic, ["skin"])) > 0.03) throw Error("AI vẫn để người trong ảnh nên app không lưu. Bấm tách lại hoặc tải phông lên");
  }
  return pic.toDataURL("image/jpeg", 0.98);
}
const sceneName = (a) => { const used = new Set((a.scenes || []).map((x) => x.name)); let n = 1; const name = () => "Phông tách" + (n > 1 ? " " + n : ""); while (used.has(name())) n++; return name(); };
async function splitScene(a, signal, from) {
  if (sceneBusy.has(a.id)) return; sceneBusy.add(a.id); wearDraw(a.id); if (fitShown(a.id)) selectLook(activeLook); let bad = "";
  try {
    if ((a.scenes?.length || 0) >= 12) throw Error("đã đủ 12 tấm, xóa bớt rồi tách lại");
    const pic = await paintScene(from || (await decode(await read(await readLook(a)))), signal), list = await putScene(a.id, { img: pic, src: "tach", name: sceneName(a) }); setBack(a, list.at(-1).id);
  } catch (e) { bad = signal?.aborted ? "Đã dừng tách phông" : "Chưa tách được phông của " + a.title + ": " + e.message; if (!fitShown(a.id)) msg(bad); throw e; } finally { sceneBusy.delete(a.id); if (!bad) await wearSync(a.id); else wearDraw(a.id); if (fitShown(a.id)) { selectLook(activeLook); if (bad) lookSay(bad); } }
}
// ---- Dựng phông lớn: AI vẽ lại phông trống cho nét, app kéo màu và mảng loang về đúng phông cũ rồi phóng đủ cỡ ----
const BIG = [4000, 6000], sceneBig = new Set(), bigCost = (split) => { const m = imageModel(8), u = priceOf(1, 0, 4096, m); return u ? " ≈ " + dong(u + (split ? priceOf(1, 0, +res || 2048, m) : 0)) : ""; };
const BIGASK = "Đây là ảnh chụp một tấm phông studio trống, độ phân giải thấp. Vẽ lại đúng tấm phông đó ở độ nét cao như ảnh chụp thật bằng máy ảnh độ phân giải lớn. Giữ y nguyên: khung hình, góc máy, màu, độ sáng, hướng chuyển sáng, từng mảng loang, hoa văn, nếp vải, đồ dựng cảnh nếu có, và vị trí của chúng. Chỉ làm rõ chất liệu bề mặt thật như thớ vải, vân sơn, vân giấy, thật mịn và tự nhiên. Chỗ nào vốn mờ do xóa phông thì vẫn để mờ. Không thêm hoa văn mới, không thêm vết bẩn, không thêm đồ vật, không người, không bóng người, không chữ, không logo, không khung viền.";
// Phần phông sẽ thấy sau lưng người khi trải vào ảnh dọc 2:3
function bigCrop(im, w, h) { const z = make(w, h), g = ctx(z), k = Math.max(w / im.width, h / im.height); g.imageSmoothingQuality = "high"; g.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); return z; }
async function bigScene(plate, signal, say = () => {}) {
  const [W, H] = BIG, src = bigCrop(plate, 1440, 2160), draw = (more) => paintAI(src, { model: imageModel(8), grade: $("grade").value, res: 4096, prompt: BIGASK + more, samples: [], free: true, raw: true, rules: "" }, signal);
  say("AI đang dựng phông lớn…"); const calm = await whoIn(src); let pic = await draw("");
  if ((await whoIn(pic)) > Math.max(0.03, calm * 1.5)) { pic = await draw("\n\nLần trước ảnh ra có người. Ảnh này tuyệt đối chỉ có phông trống."); if ((await whoIn(pic)) > Math.max(0.03, calm * 1.5)) throw Error("AI cứ vẽ thêm người vào phông nên app không lưu"); }
  say("Đang phóng phông lên " + W + " × " + H + "…"); pic = asCanvas(pic);
  // AI trả ảnh nhỏ thì nhờ Real-ESRGAN phóng, đủ lớn rồi thì phóng thường để giữ vân
  if (Math.max(pic.width, pic.height) < 2600) try { pic = await upTo({ signal }, pic, H, "real", () => {}); } catch (e) { if (signal.aborted) throw e; }
  const w = 480, h = 720, N = w * h, A = pixels(stretch(src, w, h)), z = bigCrop(pic, W, H), B = pixels(stretch(z, w, h)), one = floatBlur(new Float32Array(N).fill(1), w, h, 0.012); let gap = 0;
  const D = [0, 1, 2].map((c) => floatBlur(Float32Array.from({ length: N }, (_, i) => A[4 * i + c] - B[4 * i + c]), w, h, 0.012).map((v, i) => v / one[i])); for (const d of D) { let m = 0; for (const v of d) m += v / N; for (const v of d) gap += Math.abs(v - m) / N / 3; }
  // Bù ở số thực rồi rắc hạt rất nhẹ, chuyển sáng êm không bị vằn bậc
  const g = ctx(z), row = new Float32Array(w * 3);
  for (let y0 = 0; y0 < H; y0 += 256) {
    const hh = Math.min(256, H - y0), im = g.getImageData(0, y0, W, hh), d = im.data;
    for (let y = 0, p = 0; y < hh; y++) {
      const fy = Math.min(h - 1, Math.max(0, ((y0 + y + 0.5) * h) / H - 0.5)), a = fy | 0, b = Math.min(h - 1, a + 1), t = fy - a; for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) row[3 * x + c] = D[c][a * w + x] * (1 - t) + D[c][b * w + x] * t;
      for (let x = 0; x < W; x++, p += 4) { const fx = Math.min(w - 1, Math.max(0, ((x + 0.5) * w) / W - 0.5)), l = fx | 0, q = Math.min(w - 1, l + 1), u = fx - l, e = (Math.random() + Math.random() - 1) * 1.6; for (let c = 0; c < 3; c++) d[p + c] += row[3 * l + c] * (1 - u) + row[3 * q + c] * u + e; }
    }
    g.putImageData(im, 0, y0); if (y0 % 1024 === 0) await wait(0);
  }
  z.gap = gap; return z;
}
// Phông gốc để dựng: tấm đang chọn, hoặc tấm mà bản lớn đang chọn được dựng từ đó
const bigFrom = (a) => { const L = a.scenes || [], x = L.find((s) => s.id === backOf(a)); return (x?.src === "dung" ? L.find((s) => s.id === x.of) : x) || L.findLast((s) => s.src === "tach"); };
async function makeBig(a) {
  if (sceneBusy.has(a.id)) return; const say = (t) => (fitShown(a.id) ? lookSay(t) : msg(t)); let bad = "", done = "";
  try {
    if ((a.scenes?.length || 0) >= (bigFrom(a) ? 12 : 11)) throw Error("đã đủ 12 tấm, xóa bớt rồi dựng lại");
    if (!bigFrom(a)) { say("Đang tách phông trước…"); await splitScene(a); }
    const x = bigFrom(a); sceneBusy.add(a.id); sceneBig.add(a.id); wearDraw(a.id); if (fitShown(a.id)) selectLook(activeLook);
    const z = await bigScene(asCanvas(await decode(sceneUrl(x.id))), AbortSignal.timeout(720000), say); let q = 0.94, img = z.toDataURL("image/jpeg", q); while (img.length > 24e6 && q > 0.7) img = z.toDataURL("image/jpeg", (q -= 0.06)); const odd = z.gap > 14; z.width = 1; if (img.length < 1000) throw Error("máy không đủ bộ nhớ cho ảnh cỡ này");
    const list = await putScene(a.id, { img, src: "dung", of: x.id, name: x.name.slice(0, 48) + " " + BIG.join("×") }); setBack(a, list.at(-1).id); done = "Đã dựng phông " + BIG.join(" × ") + (odd ? ". AI vẽ khác phông cũ khá nhiều, xem kỹ trước khi dùng" : "");
  } catch (e) { bad = "Chưa dựng được phông lớn: " + e.message; } finally { sceneBusy.delete(a.id); sceneBig.delete(a.id); if (done) await wearSync(a.id); else wearDraw(a.id); if (fitShown(a.id)) selectLook(activeLook); say(bad || done); }
}
async function sceneMany() {
  if (sceneAll) return sceneAll.stop.abort(); const L = collection.filter((a) => (chosenCategory === "Tất cả" || a.cat === chosenCategory) && !a.scenes?.some((x) => x.src === "tach")); if (!L.length) return lookSay("Mọi mẫu ở đây đã có phông tách");
  if (!needKey(false) || !confirm("Tách phông cho " + L.length + " mẫu chưa có, mỗi mẫu một lượt vẽ" + splitCost(L.length) + ". Chạy luôn?")) return;
  const me = (sceneAll = { stop: new AbortController(), done: 0, bad: 0, all: L.length }), next = L.slice(); let why = ""; sceneBtn();
  await Promise.all([0, 1].map(async () => { while (next.length && !me.stop.signal.aborted) { try { await splitScene(next.shift(), AbortSignal.any([me.stop.signal, AbortSignal.timeout(360000)])); me.done++; } catch (e) { me.bad++; why = e.message; if (me.bad >= 3 && !me.done) me.stop.abort(); } sceneBtn(); } }));
  sceneAll = null; sceneBtn(); msg("Đã tách phông " + me.done + "/" + me.all + " mẫu" + (me.bad ? ". Lỗi gần nhất: " + why : ""));
}
function sceneBtn() { const b = $("sceneSplit"); if (b) b.textContent = sceneAll ? "Dừng tách phông (" + sceneAll.done + "/" + sceneAll.all + ")" : "Tách phông cả mục"; }
// ---- Hàng chọn phông ----
function scenePanel(a) { const box = sceneRow(a); box.classList.add("stay"); return box; }
function sceneRow(a, view) {
  const again = () => { if (fitShown(a.id)) selectLook(activeLook); return wearSync(a.id); }, say = (t) => (view ? lookSay(t) : msg(t)), now = backOf(a), wait = sceneBusy.has(a.id);
  const box = document.createElement("div"), rail = document.createElement("div"), row = document.createElement("div"), up = document.createElement("input"), note = document.createElement("small"); box.className = "wbox pbox"; rail.className = "wrail"; row.className = "row";
  const card = (v, name, x) => {
    const d = document.createElement("div"), b = btn("", () => { setBack(a, v); again(); }), s = document.createElement("span"); d.className = "wt sc"; b.setAttribute("aria-pressed", now === v); b.classList.toggle("on", now === v); s.textContent = b.title = name;
    if (x) { const im = new Image(); im.src = sceneUrl(x.id); im.alt = ""; im.loading = "lazy"; im.decoding = "async"; b.append(im); } else { const i = document.createElement("i"); i.innerHTML = ic("sparkles"); b.append(i); } b.append(s); d.append(b);
    if (x) d.append(iconBtn("trash-2", "Xóa phông " + name, async () => { if (!confirm('Xóa phông "' + name + '"?')) return; try { await putScene(a.id, { id: x.id }); scenePics.delete(x.id); again(); } catch (e) { say(e.message); } })); return d;
  };
  rail.append(card("", isPlain(a) ? "Phông ảnh gốc" : "AI vẽ theo mẫu"), ...(a.scenes || []).map((x) => card(x.id, x.name, x))); setTimeout(() => { const e = rail.querySelector(".on"); if (e) rail.scrollLeft = e.parentElement.offsetLeft - rail.offsetLeft - 100; });
  const cut = btn(wait && !sceneBig.has(a.id) ? "Đang tách phông…" : "Tách phông từ ảnh mẫu" + splitCost(), () => { if (needKey(false)) splitScene(a).catch(() => {}); }); cut.disabled = wait;
  const big = btn(sceneBig.has(a.id) ? "Đang dựng phông lớn…" : "Dựng phông " + BIG.join("×") + bigCost(!bigFrom(a)), () => { if (needKey(false)) makeBig(a); }); big.disabled = wait; big.title = "AI vẽ lại tấm phông đang chọn cho nét rồi phóng đủ " + BIG.join(" × ") + " px. Tấm cũ vẫn giữ nguyên";
  const x0 = a.scenes?.find((x) => x.id === now), save = x0 && btn("Lưu phông ra máy", () => { const l = document.createElement("a"); l.href = sceneUrl(x0.id); l.download = x0.name.replace(/[\\/:*?"<>|]/g, " ") + ".jpg"; l.click(); });
  up.type = "file"; up.accept = "image/jpeg,image/png,image/webp"; up.hidden = true;
  up.onchange = async () => {
    const f = up.files[0]; up.value = ""; if (!f) return;
    try {
      say("Đang xem ảnh phông…"); const im = asCanvas(limit(await decode(await read(f)), 6000));
      if ((await whoIn(im)) > 0.03) { if (!confirm("Ảnh này có người. Nhờ AI xóa người để lấy phông trống, một lượt vẽ" + splitCost() + "?")) return say("Chọn một ảnh phông không có người"); if (needKey(false)) await splitScene(a, undefined, im).catch(() => {}); return; }
      const list = await putScene(a.id, { img: im.toDataURL("image/jpeg", 0.92), src: "tai", name: f.name.replace(/\.[^.]+$/, "") || "Phông tải lên" }); setBack(a, list.at(-1).id); await again();
    } catch (e) { say(e.message); }
  };
  row.append(cut, big, btn("Tải phông lên", () => up.click())); if (save) row.append(save); note.textContent = !now && isPlain(a) ? "Phong cách đang tắt nên giữ phông của ảnh gốc, chỉ thay đồ." : !now ? "Mỗi tấm AI tự vẽ phông nên các ảnh có thể khác nhau. Tách phông để xóa người khỏi ảnh mẫu, giữ nguyên phần phông còn lại." : sceneLock ? "Ảnh được trải đúng tấm phông này sau lưng người. Ảnh thấy cả chân mà AI bày đồ vật lệch thì giữ phông AI vẽ theo." : "AI chỉ nhìn tấm phông này để vẽ theo, các ảnh vẫn có thể lệch nhẹ.";
  box.append(Object.assign(document.createElement("b"), { textContent: "Phông của bộ ảnh" }), rail, note, row, up); if (now) box.append(tick("Phông giống hệt nhau ở mọi ảnh", sceneLock, (v) => { sceneLock = v; savePrefs(); wearDraw(a.id); if (fitShown(a.id)) selectLook(activeLook); }, "Tắt khi cảnh có đồ vật che trước người hoặc cần AI tự khớp phối cảnh")); return box;
}
// ---- Trải phông chung sau lưng người, giữ tóc tơ, đồ vật thật và bóng ở chân ----
async function layScene(res, src, plate, props) {
  const W = res.width, H = res.height, k = Math.min(1, 800 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), N = w * h, S = stretch(res, w, h);
  const pm = await segment(res, "person"), pa = alphaOf(pm, w, h), who = Float32Array.from(pa, (v) => (v > 90 ? 1 : 0)); let n = 0, low = 0; for (let i = 0; i < N; i++) if (who[i]) { n++; low = (i / w) | 0; } if (n < N * 0.01) throw Error("không tách được người");
  let fine = await fineWho(res, pm, null, pa, w, h), odd = 0; const plain = fine !== pm;
  if (plain) { // Đồ cầm trên tay chìa ra xa: phần dính liền với người, kể cả lòng trong, tính là của người rồi tách lại
    const A = alphaOf(fine, w, h), flood = (L, ok) => { const seen = new Uint8Array(N); for (const i of L) seen[i] = 1; for (let q = 0; q < L.length; q++) { const i = L[q], X = i % w; for (const t of [X && i - 1, X < w - 1 && i + 1, i - w, i + w]) if (t > 0 && t < N && !seen[t] && ok(t)) { seen[t] = 1; L.push(t); } } return seen; };
    const body = [], rim = []; for (let i = 0; i < N; i++) if (who[i]) body.push(i); const mine = flood(body, (t) => A[t] > 90); for (let i = 0; i < N; i++) if (!mine[i] && (i < w || i >= N - w || i % w === 0 || i % w === w - 1)) rim.push(i);
    const open = flood(rim, (t) => !mine[t]); let far = floatBlur(who, w, h, 0.02); for (let i = 0; i < N; i++) if (!who[i] && !open[i] && far[i] < 0.12) odd++;
    if (odd > N * 0.001) { for (let i = 0; i < N; i++) if (!open[i]) { who[i] = 1; pa[i] = 255; } const again = await fineWho(res, pm, null, pa, w, h); if (again !== pm) fine = again; }
  }
  const near = floatBlur(who, w, h, 0.02), lum = (c) => { const d = pixels(c), a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = lumOf(d[4 * i], d[4 * i + 1], d[4 * i + 2]); return a; }, y = lum(S), keep = new Float32Array(N);
  // Hoa, bàn, ghế có thật trong ảnh gốc: nét ở hai ảnh trùng nhau thì giữ
  if (props) {
    const fb = (a) => floatBlur(a, w, h, 0.012), O = stretch(src, w, h), x = lum(O), mx = fb(x), my = fb(y), vx = fb(x.map((v) => v * v)), vy = fb(y.map((v) => v * v)), xy = fb(x.map((v, i) => v * y[i]));
    const alike = fb(x.map((_, i) => { const a = Math.max(0, vx[i] - mx[i] ** 2), b = Math.max(0, vy[i] - my[i] ** 2); return a > 12 && b > 12 && near[i] < 0.04 && (xy[i] - mx[i] * my[i]) / Math.sqrt(a * b) > 0.72 ? 1 : 0; }));
    if (plain) { // Cả khối khác màu phông, có đủ nét trùng ảnh gốc
      const A = alphaOf(fine, w, h), seen = new Uint8Array(N); for (let s = 0; s < N; s++) if (!seen[s] && A[s] > 90 && near[s] < 0.04) { const L = [s]; let hit = 0; seen[s] = 1; for (let q = 0; q < L.length; q++) { const i = L[q], X = i % w; if (alike[i] > 0.3) hit++; for (const t of [X && i - 1, X < w - 1 && i + 1, i - w, i + w]) if (t > 0 && t < N && !seen[t] && A[t] > 90 && near[t] < 0.04) { seen[t] = 1; L.push(t); } } if (L.length > N * 0.0008 && hit > L.length * 0.12) for (const i of L) keep[i] = 1; }
    } else for (let i = 0; i < N; i++) if (alike[i] > 0.4) keep[i] = 1;
  }
  // Cảnh có đồ vật mà AI bày lệch so với tấm chung thì dán vào sẽ hụt chân, hụt ghế: để nguyên phông AI
  const z = Math.max(W / plate.width, H / plate.height), px = ((W - plate.width * z) / 2) * k, py = ((H - plate.height * z) / 2) * k, low1 = make(w, h); ctx(low1).drawImage(plate, px, py, plate.width * z * k, plate.height * z * k);
  if (plain) { const A = alphaOf(fine, w, h); for (let i = 0; i < N; i++) if (A[i] > 90 && near[i] < 0.04 && !keep[i]) odd++; }
  if (odd > N * 0.03 || low < h * 0.98) { // Người bị mép dưới cắt ngang thì luôn trải được
    const free = Float32Array.from(near, (v, i) => (v > 0.04 || keep[i] ? 0 : 1)), a = pixels(S), b = pixels(low1), fw = floatBlur(free, w, h, 0.012); let gap = 0, m = 0;
    for (let c = 0; c < 3; c++) { const [x, q] = [a, b].map((d) => floatBlur(free.map((v, i) => v * d[4 * i + c]), w, h, 0.012)); let sx = 0, sq = 0; for (let i = 0; i < N; i++) if (free[i]) { sx += x[i] / fw[i]; sq += q[i] / fw[i]; } const f = Math.min(1.4, Math.max(0.7, sx / (sq || 1))); for (let i = 0; i < N; i++) if (free[i]) { gap += Math.abs(x[i] - f * q[i]) / fw[i]; m++; } }
    layScene.gap = gap / m; if (!m || gap / m > 9) throw Error("đồ vật trong cảnh lệch so với tấm phông, giữ phông AI vẽ theo tấm đó");
  }
  const prop = floatBlur(keep, w, h, 0.004), gray = (f) => { const c = make(w, h), d = ctx(c).createImageData(w, h); for (let i = 0; i < N; i++) f(i, d.data, 4 * i); ctx(c).putImageData(d, 0, 0); return c; };
  // Đốm vân phông lấm tấm gần người mà không dính vào người: bỏ, trừ quanh tóc vì tóc tơ hay đứt đoạn
  const link = new Float32Array(N).fill(1); if (plain) try { const A = alphaOf(fine, w, h), hair = floatBlur(Float32Array.from(alphaOf(await segment(res, "hair"), w, h), (v) => (v > 90 ? 1 : 0)), w, h, 0.02), seen = new Uint8Array(N), L = []; for (let i = 0; i < N; i++) if (who[i]) { seen[i] = 1; L.push(i); } for (let q = 0; q < L.length; q++) { const i = L[q], X = i % w; for (const t of [X && i - 1, X < w - 1 && i + 1, i - w, i + w]) if (t > 0 && t < N && !seen[t] && A[t] > 70) { seen[t] = 1; L.push(t); } } const on = floatBlur(Float32Array.from(seen), w, h, 0.003); for (let i = 0; i < N; i++) link[i] = Math.max(sat(on[i] * 6), sat(hair[i] * 25)); } catch {}
  // Mặt nạ: nền trơn thì bám từng sợi tóc trong vùng sát người, nền rối thì theo dáng người
  const M = make(fine.width, fine.height), g = ctx(M); g.imageSmoothingQuality = "high"; g.drawImage(fine, 0, 0); g.globalCompositeOperation = "destination-in"; g.drawImage(gray((i, d, p) => { d[p + 3] = 255 * Math.max(sat(near[i] * 20) * link[i], sat(prop[i] * 2)); }), 0, 0, M.width, M.height);
  if (!plain) { g.globalCompositeOperation = "source-over"; g.drawImage(gray((i, d, p) => { d[p + 3] = 255 * sat(prop[i] * 1.5); }), 0, 0, M.width, M.height); }
  // Màu phông AI vẽ ở sau lưng người, để trừ khỏi mép tóc
  const F = fillFrom(S, Float32Array.from(near, (v, i) => (v > 0.04 || prop[i] > 0.05 ? 1 : 0)), w, h); if (plain) F.set(fineWho.back); const B = gray((i, d, p) => { d[p] = F[3 * i]; d[p + 1] = F[3 * i + 1]; d[p + 2] = F[3 * i + 2]; d[p + 3] = 255; });
  // Không in bóng người lên phông. Chỉ khi thấy bàn chân mới lấy bóng tiếp xúc sát sàn từ ảnh AI, để người không bị lơ lửng
  const off = Float32Array.from(who, (v, i) => (near[i] > 0.12 || prop[i] > 0.05 ? 0 : 1)), blur = (r) => { const a = floatBlur(y.map((v, i) => v * off[i]), w, h, r), b = floatBlur(off, w, h, r); return a.map((v, i) => (b[i] > 0.02 ? v / b[i] : 0)); }, q0 = blur(0.01), q3 = blur(0.03), q4 = blur(0.06), q2 = blur(0.12), q1 = floatBlur(q0.map((v, i) => v || q3[i] || q4[i] || q2[i]), w, h, 0.008), wide = floatBlur(who, w, h, 0.05), feet = low < h * 0.97;
  const T = gray((i, d, p) => { const r = q2[i] ? 1 - Math.max(0, q2[i] - q1[i] - 8) / Math.max(q2[i], 90) : 1, on = feet ? sat(wide[i] * 4) * sat((((i / w) | 0) - low + h * 0.05) / (h * 0.03)) : 0; d[p] = d[p + 1] = d[p + 2] = 255 * (1 - on * Math.min(0.4, 1 - r)); d[p + 3] = 255; });
  const base = make(W, H), b = ctx(base); b.imageSmoothingQuality = "high"; b.drawImage(plate, (W - plate.width * z) / 2, (H - plate.height * z) / 2, plate.width * z, plate.height * z); b.globalCompositeOperation = "multiply"; b.drawImage(T, 0, 0, W, H);
  const out = ctx(res), strip = (c, y0, hh) => { const s = make(W, hh), v = ctx(s); v.imageSmoothingQuality = "high"; v.drawImage(c, 0, -y0, W, H); const d = pixels(s); s.width = 1; return d; };
  for (let y0 = 0; y0 < H; y0 += 512) {
    const hh = Math.min(512, H - y0), im = out.getImageData(0, y0, W, hh), d = im.data, P = b.getImageData(0, y0, W, hh).data, A = strip(M, y0, hh), Q = plain ? strip(B, y0, hh) : null;
    for (let i = 0; i < d.length; i += 4) { const a = A[i + 3] / 255; if (a === 1) continue; const s = Math.min(1, a * 12); for (let c = 0; c < 3; c++) d[i + c] = P[i + c] * (1 - a) + (Q ? Math.max(0, d[i + c] - (1 - a) * Q[i + c]) * s : d[i + c] * a); }
    out.putImageData(im, 0, y0);
  }
  base.width = 1; return res;
}
const finishScene = window.finishImage;
window.finishImage = async function (j, stage, p, src, pic, o) {
  j.laid = false; const r = await finishScene(j, stage, p, src, pic, o); if (!o.backdrop?.id || o.mask) return r;
  if (o.framed || pic.reframed) { r[1].push("Khung ảnh đã đổi nên giữ phông AI vẽ"); return r; }
  try { stage("Trải phông chung của bộ ảnh"); await layScene(r[0], src, await scenePic(o.backdrop.id), o.backdrop.props !== false); j.laid = true; } catch (e) { if (j.signal.aborted) throw e; r[1].push("Chưa trải phông chung: " + e.message); }
  return r;
};
