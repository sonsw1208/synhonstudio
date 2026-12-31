"use strict";
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  cp = require("node:child_process");
// Khởi động lại tại chỗ thì giữ nguyên địa chỉ để cửa sổ đang mở vẫn dùng được
const BACK = /^(\d+)(\/[0-9a-f-]{36}\/)$/.exec(process.env.SYNHON_BACK || ""); delete process.env.SYNHON_BACK;
const prefix = BACK?.[2] || "/" + crypto.randomUUID() + "/",
  dir = path.join(__dirname, "Du an"),
  assets = new Set([
    "synhon.css", "nam.js", "apivn.js", "khoanh.js", "suado.js", "icons.js", "google.js", "may.js", "mau.js", "them.js", "chandung.js", "phong.js", "capnhat.js", "khung.js", "phim.js", "synhon.js", "fx-worker.js", "soi-worker.js", "lam-mo.js", "keep.js", "grade.js", "script4.js", "queue.js", "panel4.js", "extras.js", "plus4.js", "set4.js",
    "styles.css",
    "styles.js",
    "local.js",
    "models/mesh.task",
    "models/hand.task",
    "models/pose.task",
    "segment.js",
    "segment.tflite",
    "detect.tflite",
    "vision_bundle.mjs",
    "vision_wasm_internal.wasm",
    "vision_wasm_internal.js",
    "index.html",
    "studio.css",
    "studio.js",
    "more.js",
    "ai.js",
    "vision.js",
    "app.js",
    "face.js",
    "weights.js",
    "psd.js",
    "zip.js",
    "raw.js",
    "raw/index.js",
    "raw/worker.js",
    "raw/pixel.js",
    "raw/libraw.wasm",
  ]),
  mime = {
    wasm: "application/wasm",
    mjs: "text/javascript",
    task: "application/octet-stream",
    tflite: "application/octet-stream",
    js: "text/javascript",
    html: "text/html",
    css: "text/css",
  };
const { heavy } = require("./paths.cjs");
// LUMI_API chỉ dùng để kiểm thử, chỉ nhận địa chỉ trên chính máy này
const TEST = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.LUMI_API || "") ? process.env.LUMI_API : "";
const GOOGLE = TEST || "https://generativelanguage.googleapis.com";
const APIVN = TEST ? TEST + "/apivn" : "https://apivn.vn";
const API = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.LUMI_API || "") ? process.env.LUMI_API : "https://api.openlux.ai";
// Dấu của các tệp chương trình: "ui" chỉ cần nạp lại trang, "may" cần khởi động lại máy chủ
const CJS = () => fs.readdirSync(__dirname).filter((f) => f.endsWith(".cjs"));
const stampOf = (L) => crypto.createHash("sha1").update(L.map((f) => { try { const s = fs.statSync(path.join(__dirname, f)); return f + s.size + "." + s.mtimeMs; } catch { return f; } }).join("|")).digest("hex").slice(0, 16);
const UI = [...assets].filter((f) => /\.(js|css|html)$/.test(f)), bootStamp = stampOf(CJS());
function restart() {
  const env = { ...process.env, SYNHON_BACK: server.address().port + prefix };
  server.close(); server.closeAllConnections();
  cp.spawn(process.execPath, [__filename, ...process.argv.slice(2)], { cwd: __dirname, env, detached: true, windowsHide: true, stdio: "ignore" }).unref();
  setTimeout(() => process.exit(), 200);
}
let last = Date.now(),
  host;
function photoshop() {
  const found = [];
  for (const d of "CDEFGH") for (const base of ["Program Files/Adobe", "App", "Apps", "Adobe", "Program Files", ""]) {
    const root = d + ":/" + base;
    let names = [];
    try { names = fs.readdirSync(root); } catch { continue; }
    for (const n of names) {
      const m = /^Adobe Photoshop (?:CC )?(\d{4})$/.exec(n), exe = path.join(root, n, "Photoshop.exe");
      if (m && fs.existsSync(exe)) found.push([+m[1], exe]);
    }
  }
  return found.sort((a, b) => b[0] - a[0])[0]?.[1];
}
async function body(req, max) {
  const a = [];
  let n = 0;
  for await (const v of req) { if ((n += v.length) > max) throw Error("Dữ liệu quá lớn"); a.push(v); }
  return Buffer.concat(a);
}
const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/, auto = path.join(dir, "Tu luu"), mine = path.join(__dirname, "Mau rieng");
const put = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + ".tmp", d); fs.renameSync(f + ".tmp", f); };
const sessions = () => { try { return fs.readdirSync(auto).filter((f) => f.endsWith(".json")).map((f) => ({ f, id: f.slice(0, -5), time: fs.statSync(path.join(auto, f)).mtimeMs })).sort((a, b) => b.time - a.time); } catch { return []; } };
// Giữ 3 phiên gần nhất, dọn các lớp không còn phiên nào dùng
function tidy() {
  const all = sessions(), used = new Set();
  for (const s of all.slice(3)) fs.rmSync(path.join(auto, s.f), { force: true });
  for (const s of all.slice(0, 3)) for (const p of JSON.parse(fs.readFileSync(path.join(auto, s.f))).photos) for (const l of p.layers) used.add(l.id);
  const b = path.join(auto, "lop");
  for (const f of fs.existsSync(b) ? fs.readdirSync(b) : []) if (!used.has(f) && Date.now() - fs.statSync(path.join(b, f)).mtimeMs > 3600000) fs.rmSync(path.join(b, f), { force: true });
}
const conc = path.join(__dirname, "Concept"), conceptList = () => { try { return JSON.parse(fs.readFileSync(path.join(conc, "concept.json"))); } catch { return []; } };
// Ảnh lúc có người mặc của một bộ đồ: <mã>-mac.jpg nằm cạnh ảnh bày đồ. d.mac: ảnh mới, d.from: chép từ bộ gốc khi sửa
const putWorn = (box, id, d) => {
  const f = path.join(box, id + "-mac.jpg"); if (typeof d.mac === "string" && /^data:image\/jpeg;base64,/.test(d.mac)) { put(f, Buffer.from(d.mac.split(",")[1], "base64")); return true; }
  const g = UUID.test(d.from || "") ? path.join(box, d.from + "-mac.jpg") : ""; if (!g || !fs.existsSync(g)) return false; fs.copyFileSync(g, f); return true;
};
const mineList = () => { try { return JSON.parse(fs.readFileSync(path.join(mine, "mau.json"))); } catch { return []; } };
// Cầu nối Google và Gemini qua OpenLux. Chỉ mở đúng các đường cần dùng, khóa không ghi ra tệp
async function cloud(req, route, send) {
  const post = req.method === "POST"; let url, m; const id = "([\\w.%-]{3,90})";
  if (!post && route === "google/models") url = GOOGLE + "/v1beta/models?pageSize=1000";
  else if (post && (m = new RegExp("^google/models/" + id + ":(generateContent|batchGenerateContent)$").exec(route))) url = GOOGLE + "/v1beta/models/" + m[1] + ":" + m[2];
  else if ((m = /^google\/batches\/([\w-]{3,90})$/.exec(route)) && !post) url = GOOGLE + "/v1beta/batches/" + m[1];
  else if (post && (m = new RegExp("^api/gemini/" + id + ":generateContent$").exec(route))) url = API + "/v1beta/models/" + m[1] + ":generateContent";
  else if (!post && route === "apivn/models") url = APIVN + "/v1/models";
  else if (post && (m = /^apivn\/(images\/edits|images\/generations|chat\/completions)$/.exec(route))) url = APIVN + "/v1/" + m[1];
  else return false;
  const key = /^Bearer (\S+)$/.exec(req.headers.authorization || "")?.[1];
  if (!key) { send(401); return true; }
  const r = await fetch(url, { method: req.method, redirect: "error", signal: AbortSignal.timeout(355000), headers: { ...(route.startsWith("google/") ? { "x-goog-api-key": key } : { Authorization: "Bearer " + key }), ...(post ? { "Content-Type": (route.startsWith("apivn/") && req.headers["content-type"]) || "application/json" } : {}) }, body: post ? await body(req, 120e6) : undefined });
  let out = Buffer.from(await r.arrayBuffer());
  // APIVN trả liên kết ảnh khi tạo mới: tải về ngay vì liên kết có hạn
  if (r.ok && route.startsWith("apivn/images/")) try {
    const d = JSON.parse(out), p = d.data?.[0];
    if (p?.url && !p.b64_json) {
      const u = new URL(p.url); if (u.protocol !== "https:" && !(TEST && p.url.startsWith(TEST + "/"))) throw Error();
      const g = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(120000) }), b = Buffer.from(await g.arrayBuffer());
      if (g.ok && /^image\//.test(g.headers.get("content-type") || "") && b.length < 80e6) out = Buffer.from(JSON.stringify({ data: [{ b64_json: b.toString("base64") }] }));
    }
  } catch {}
  send(r.status, out); return true;
}
const JPG = /^data:image\/jpeg;base64,/, capDir = path.join(mine, "cuoi"), capList = () => { try { return JSON.parse(fs.readFileSync(path.join(capDir, "cuoi.json"))); } catch { return []; } };
// Ảnh bìa dự án: Du an/bia/<mốc thời gian>-<số ảnh>.jpg. Thiếu bìa thì dự án vẫn mở bình thường
const bia = path.join(dir, "bia"), putCover = (time, n, img) => { if (typeof img === "string" && JPG.test(img)) put(path.join(bia, time + "-" + (Math.floor(+n) || 0) + ".jpg"), Buffer.from(img.split(",")[1], "base64")); };
const coverMap = () => { try { return new Map(fs.readdirSync(bia).filter((f) => /^\d+-\d+\.jpg$/.test(f)).map((f) => [f.split("-")[0], f])); } catch { return new Map(); } };
const nightDir = path.join(__dirname, "Qua dem");
async function more(req, route, send) {
  const post = req.method === "POST";
  let m;
  if (route === "autosave") return send(200, JSON.stringify(sessions().map((s) => { try { const d = JSON.parse(fs.readFileSync(path.join(auto, s.f))); return { id: s.id, time: s.time, count: d.photos.length, cover: /^data:image\/jpeg;base64,/.test(d.cover) ? d.cover : "" }; } catch { return null; } }).filter(Boolean)));
  if ((m = /^autosave\/blob\/([^/]+)$/.exec(route)) && UUID.test(m[1])) {
    const f = path.join(auto, "lop", m[1]);
    if (post) { put(f, await body(req, 500e6)); return send(201, "{}"); }
    return fs.existsSync(f) ? send(200, fs.readFileSync(f), "text/plain") : send(404);
  }
  if ((m = /^autosave\/([^/]+)$/.exec(route)) && UUID.test(m[1])) {
    const f = path.join(auto, m[1] + ".json");
    if (post) { const d = await body(req, 60e6); JSON.parse(d); put(f, d); try { tidy(); } catch {} return send(201, "{}"); }
    return fs.existsSync(f) ? send(200, fs.readFileSync(f)) : send(404);
  }
  if (route === "qua-dem" && !post) return send(200, JSON.stringify((fs.existsSync(nightDir) ? fs.readdirSync(nightDir) : []).filter((f) => f.endsWith(".json")).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(nightDir, f))); } catch { return null; } }).filter(Boolean).sort((a, b) => b.time - a.time)));
  if (/^qua-dem(\/xoa)?$/.test(route) && post) {
    const d = JSON.parse(await body(req, 20e6)); if (!/^[\w-]{3,90}$/.test(d.id || "")) return send(400);
    const f = path.join(nightDir, d.id + ".json");
    if (route === "qua-dem") { if (!Array.isArray(d.items)) return send(400); put(f, JSON.stringify(d)); } else fs.rmSync(f, { force: true });
    return send(200, "{}");
  }
  if (route === "mau" && !post) return send(200, JSON.stringify(mineList()));
  if ((m = /^mau\/([0-9a-f-]{36})\.jpg(\?\d+)?$/.exec(route)) && UUID.test(m[1])) { const f = path.join(mine, m[1] + ".jpg"); return fs.existsSync(f) ? send(200, fs.readFileSync(f), "image/jpeg") : send(404); }
  if (route === "mau" && post) {
    const d = JSON.parse(await body(req, 20e6)), list = mineList(), old = list.find((x) => x.id === d.id), id = old?.id || crypto.randomUUID();
    if (typeof d.name !== "string" || typeof d.cat !== "string" || (!old && !d.img)) return send(400);
    if (d.img) { if (!/^data:image\/jpeg;base64,/.test(d.img)) return send(400); put(path.join(mine, id + ".jpg"), Buffer.from(d.img.split(",")[1], "base64")); }
    const v = { id, name: d.name.slice(0, 60), cat: d.cat.slice(0, 40), prompt: String(d.prompt || "").slice(0, 4000), wear: String(d.wear || "").slice(0, 1000), pose: String(d.pose || "").slice(0, 1000), time: Date.now() };
    old ? Object.assign(old, v) : list.push(v);
    put(path.join(mine, "mau.json"), JSON.stringify(list));
    return send(201, JSON.stringify({ id }));
  }
  // Các bộ đồ của một phong cách: tách từ ảnh mẫu hoặc tải lên
  if ((m = /^mau\/do\/([0-9a-f-]{36})(-mac)?\.jpg$/.exec(route)) && UUID.test(m[1]) && !post) { const f = path.join(mine, "Do", m[1] + (m[2] || "") + ".jpg"); return fs.existsSync(f) ? send(200, fs.readFileSync(f), "image/jpeg") : send(404); }
  if (/^mau\/do(\/xoa|\/mac)?$/.test(route) && post) {
    const d = JSON.parse(await body(req, 20e6)), list = mineList(), look = list.find((x) => x.id === d.look); if (!look) return send(404); look.outfits = look.outfits || [];
    if (route === "mau/do") {
      if (typeof d.img !== "string" || !/^data:image\/jpeg;base64,/.test(d.img) || look.outfits.length >= 12) return send(400);
      const id = crypto.randomUUID(); fs.mkdirSync(path.join(mine, "Do"), { recursive: true }); put(path.join(mine, "Do", id + ".jpg"), Buffer.from(d.img.split(",")[1], "base64"));
      look.outfits.push({ id, name: String(d.name || "Bộ đồ").slice(0, 60), src: ["tach", "ngoai"].includes(d.src) ? d.src : "tai", time: Date.now(), ...(putWorn(path.join(mine, "Do"), id, d) && { mac: 1 }) });
    } else if (route === "mau/do/mac") { const x = look.outfits.find((x) => x.id === d.id); if (!x) return send(404); if (!putWorn(path.join(mine, "Do"), x.id, { mac: d.mac })) return send(400); x.mac = Date.now();
    } else { if (!look.outfits.some((x) => x.id === d.id)) return send(404); look.outfits = look.outfits.filter((x) => x.id !== d.id); }
    put(path.join(mine, "mau.json"), JSON.stringify(list)); if (route === "mau/do/xoa") for (const e of [".jpg", "-mac.jpg"]) fs.rmSync(path.join(mine, "Do", d.id + e), { force: true });
    return send(201, JSON.stringify(look.outfits));
  }
  // Tủ đồ chung, không gắn với phong cách nào
  if (/^mau\/tu(\/|$)/.test(route)) {
    const box = path.join(mine, "Tu do"), file = path.join(box, "tu.json"), all = () => { try { return JSON.parse(fs.readFileSync(file)); } catch { return []; } };
    if (route === "mau/tu" && !post) return send(200, JSON.stringify(all()));
    if ((m = /^mau\/tu\/([0-9a-f-]{36})(-mac)?\.jpg$/.exec(route)) && UUID.test(m[1]) && !post) { const f = path.join(box, m[1] + (m[2] || "") + ".jpg"); return fs.existsSync(f) ? send(200, fs.readFileSync(f), "image/jpeg") : send(404); }
    if (!/^mau\/tu(\/xoa|\/mac)?$/.test(route) || !post) return send(404);
    const d = JSON.parse(await body(req, 20e6)); let list = all();
    if (route === "mau/tu") {
      if (typeof d.img !== "string" || !/^data:image\/jpeg;base64,/.test(d.img) || list.length >= 60) return send(400);
      const id = crypto.randomUUID(); fs.mkdirSync(box, { recursive: true }); put(path.join(box, id + ".jpg"), Buffer.from(d.img.split(",")[1], "base64"));
      list.push({ id, name: String(d.name || "Bộ đồ").slice(0, 60), src: d.src === "ngoai" ? "ngoai" : "tai", time: Date.now(), ...(putWorn(box, id, d) && { mac: 1 }) }); put(file, JSON.stringify(list));
    } else if (route === "mau/tu/mac") { const x = list.find((x) => x.id === d.id); if (!x) return send(404); if (!putWorn(box, x.id, { mac: d.mac })) return send(400); x.mac = Date.now(); put(file, JSON.stringify(list));
    } else { if (!list.some((x) => x.id === d.id)) return send(404); list = list.filter((x) => x.id !== d.id); put(file, JSON.stringify(list)); for (const e of [".jpg", "-mac.jpg"]) fs.rmSync(path.join(box, d.id + e), { force: true }); }
    return send(201, JSON.stringify(list));
  }
  // Các tấm phông trống của một phong cách, cách lưu giống bộ đồ
  if ((m = /^mau\/phong\/([0-9a-f-]{36})\.jpg$/.exec(route)) && UUID.test(m[1]) && !post) { const f = path.join(mine, "Phong", m[1] + ".jpg"); return fs.existsSync(f) ? send(200, fs.readFileSync(f), "image/jpeg") : send(404); }
  if (/^mau\/phong(\/xoa)?$/.test(route) && post) {
    const d = JSON.parse(await body(req, 60e6)), list = mineList(), look = list.find((x) => x.id === d.look); if (!look) return send(404); look.scenes = look.scenes || [];
    if (route === "mau/phong") {
      if (typeof d.img !== "string" || !/^data:image\/jpeg;base64,/.test(d.img) || look.scenes.length >= 12) return send(400);
      const id = crypto.randomUUID(); fs.mkdirSync(path.join(mine, "Phong"), { recursive: true }); put(path.join(mine, "Phong", id + ".jpg"), Buffer.from(d.img.split(",")[1], "base64"));
      look.scenes.push({ id, name: String(d.name || "Phông").slice(0, 60), src: ["tach", "dung"].includes(d.src) ? d.src : "tai", ...(UUID.test(d.of || "") ? { of: d.of } : {}), time: Date.now() });
    } else { if (!look.scenes.some((x) => x.id === d.id)) return send(404); look.scenes = look.scenes.filter((x) => x.id !== d.id); }
    put(path.join(mine, "mau.json"), JSON.stringify(list)); if (route !== "mau/phong") fs.rmSync(path.join(mine, "Phong", d.id + ".jpg"), { force: true });
    return send(201, JSON.stringify(look.scenes));
  }
  // Các mục của kho phong cách, giữ cả mục đang trống. Đổi tên mục thì đổi luôn các mẫu bên trong
  if (route === "mau/muc" && !post) { try { return send(200, fs.readFileSync(path.join(mine, "muc.json"))); } catch { return send(200, '["Chân dung studio"]'); } }
  if (route === "mau/muc" && post) {
    const d = JSON.parse(await body(req, 20000));
    if (!Array.isArray(d.list) || d.list.length > 60 || d.list.some((x) => typeof x !== "string" || !x.trim() || x.length > 40)) return send(400);
    if (d.from && d.to) { const list = mineList(); for (const x of list) if (x.cat === d.from) x.cat = String(d.to).slice(0, 40); put(path.join(mine, "mau.json"), JSON.stringify(list)); }
    put(path.join(mine, "muc.json"), JSON.stringify(d.list));
    return send(200, "{}");
  }
  if (route === "mau/xoa" && post) {
    const { id } = JSON.parse(await body(req, 1000)), list = mineList();
    const gone = list.find((x) => x.id === id); if (!gone) return send(404);
    put(path.join(mine, "mau.json"), JSON.stringify(list.filter((x) => x.id !== id)));
    fs.rmSync(path.join(mine, id + ".jpg"), { force: true }); for (const x of gone?.outfits || []) if (UUID.test(x.id)) for (const e of [".jpg", "-mac.jpg"]) fs.rmSync(path.join(mine, "Do", x.id + e), { force: true });
    for (const x of gone?.scenes || []) if (UUID.test(x.id)) fs.rmSync(path.join(mine, "Phong", x.id + ".jpg"), { force: true });
    return send(200, "{}");
  }
  if (route === "cuoi" && !post) return send(200, JSON.stringify(capList()));
  if ((m = /^cuoi\/([0-9a-f]{16}-(truoc|sau)\.jpg)(\?\d+)?$/.exec(route)) && !post) { const f = path.join(capDir, m[1]); return fs.existsSync(f) ? send(200, fs.readFileSync(f), "image/jpeg") : send(404); }
  if (/^cuoi(\/xoa)?$/.test(route) && post) {
    const d = JSON.parse(await body(req, 20e6)); if (typeof d.key !== "string" || !d.key || d.key.length > 300) return send(400);
    const id = crypto.createHash("sha256").update(d.key).digest("hex").slice(0, 16), list = capList().filter((x) => x.id !== id);
    if (route === "cuoi") {
      if (![d.truoc, d.sau].every((v) => typeof v === "string" && JPG.test(v))) return send(400);
      for (const k of ["truoc", "sau"]) put(path.join(capDir, id + "-" + k + ".jpg"), Buffer.from(d[k].split(",")[1], "base64"));
      list.push({ key: d.key, id, time: Date.now() });
    }
    put(path.join(capDir, "cuoi.json"), JSON.stringify(list));
    if (route !== "cuoi") for (const k of ["truoc", "sau"]) fs.rmSync(path.join(capDir, id + "-" + k + ".jpg"), { force: true });
    return send(200, "{}");
  }
  if ((m = /^projects\/bia\/(\d+-\d+\.jpg)$/.exec(route)) && !post) { const f = path.join(bia, m[1]); return fs.existsSync(f) ? send(200, fs.readFileSync(f), "image/jpeg") : send(404); }
  if (route === "concept" && !post) return send(200, JSON.stringify(conceptList()));
  if ((m = /^concept\/([0-9a-f-]{36})-([0-9a-f]{8})\.jpg(\?\d+)?$/.exec(route)) && UUID.test(m[1])) { const f = path.join(conc, m[1] + "-" + m[2] + ".jpg"); return fs.existsSync(f) ? send(200, fs.readFileSync(f), "image/jpeg") : send(404); }
  if (route === "concept" && post) {
    const d = JSON.parse(await body(req, 60e6)), list = conceptList(), old = list.find((x) => x.id === d.id), id = old?.id || crypto.randomUUID(), keys = [];
    if (typeof d.name !== "string" || !Array.isArray(d.imgs) || !d.imgs.length || d.imgs.length > 6) return send(400);
    for (const v of d.imgs) {
      if (old?.keys.includes(v)) { keys.push(v); continue; }
      if (typeof v !== "string" || !/^data:image\/jpeg;base64,/.test(v)) return send(400);
      const k = crypto.randomBytes(4).toString("hex"); put(path.join(conc, id + "-" + k + ".jpg"), Buffer.from(v.split(",")[1], "base64")); keys.push(k);
    }
    for (const k of old?.keys || []) if (!keys.includes(k)) fs.rmSync(path.join(conc, id + "-" + k + ".jpg"), { force: true });
    const v = { id, name: d.name.slice(0, 60), prompt: String(d.prompt || "").slice(0, 4000), keys, time: Date.now() };
    old ? Object.assign(old, v) : list.push(v);
    put(path.join(conc, "concept.json"), JSON.stringify(list)); return send(201, "{}");
  }
  if (route === "concept/xoa" && post) {
    const { id } = JSON.parse(await body(req, 1000)), list = conceptList(), c = list.find((x) => x.id === id);
    if (!c) return send(404);
    put(path.join(conc, "concept.json"), JSON.stringify(list.filter((x) => x !== c)));
    for (const k of c.keys) fs.rmSync(path.join(conc, id + "-" + k + ".jpg"), { force: true });
    return send(200, "{}");
  }
  if (/^projects\//.test(route) && post) {
    const d = JSON.parse(await body(req, 2e6));
    if (!/^\d+-[a-f0-9]+\.lumi$/.test(d.id || "") || !fs.existsSync(path.join(dir, d.id))) return send(404);
    if (route === "projects/bia") { putCover(d.id.split("-")[0], d.count, d.img); return send(200, "{}"); }
    if (route === "projects/xoa") { const t = path.join(dir, "Da xoa"); fs.mkdirSync(t, { recursive: true }); fs.renameSync(path.join(dir, d.id), path.join(t, d.id)); return send(200, "{}"); }
    if (typeof d.name !== "string" || !d.name.trim()) return send(400);
    const to = path.join(dir, d.id.split("-")[0] + "-" + Buffer.from(d.name.trim().slice(0, 32)).toString("hex") + ".lumi");
    if (to !== path.join(dir, d.id)) { if (fs.existsSync(to)) return send(409); fs.renameSync(path.join(dir, d.id), to); }
    return send(200, "{}");
  }
  if ((m = /^photoshop\/(Synhon-\d+\.psd)(\/file)?$/.exec(route)) && !post) {
    const f = path.join(dir, m[1]);
    if (!fs.existsSync(f)) return send(404);
    return m[2] ? send(200, fs.readFileSync(f), "application/octet-stream") : send(200, JSON.stringify({ time: fs.statSync(f).mtimeMs }));
  }
  send(404);
}
const server = http.createServer(async (req, res) => {
  const send = (s, v = "", type = "application/json") => {
    if (!res.destroyed) {
      res.writeHead(s, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        // Bộ giải mã RAW chạy đa luồng cần trang được cách ly
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "require-corp",
        "Content-Security-Policy":
          "default-src 'self'; worker-src 'self' blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
      });
      res.end(v);
    }
  };
  if (
    req.headers.host !== host ||
    !req.url.startsWith(prefix) ||
    (req.method === "POST" && req.headers.origin !== "http://" + host) ||
    req.headers["sec-fetch-site"] === "cross-site"
  )
    return send(403);
  let route = req.url.slice(prefix.length) || "index.html";
  last = Date.now();
  try {
    if ((/^(autosave|mau|concept|qua-dem|cuoi)(\/|$)/.test(route) || /^projects\/(doi-ten|xoa|bia(\/[\d-]+\.jpg)?)$/.test(route)) || route.startsWith("photoshop/")) return await more(req, route, send);
    if (route.startsWith("advanced/"))
      return await require("./advanced.cjs")(req, res, route, send);
    if (/^kho(\/|$)/.test(route)) return await require("./kho.cjs").route(req, route, send);
    if (route.startsWith("engine/"))
      return await require("./engine.cjs")(req, res, route, send);
    if (/^ui\/[\w-]+\.(png|woff2)$/.test(route)) return send(200, fs.readFileSync(path.join(__dirname, route)), route.endsWith("png") ? "image/png" : "font/woff2");
    if (await cloud(req, route, send)) return;
    if (/^looks\/[a-z0-9]+\.jpg$/.test(route))
      return send(
        200,
        fs.readFileSync(heavy(route)),
        "image/jpeg",
      );
    if (assets.has(route))
      return send(
        200,
        fs.readFileSync(path.join(__dirname, route)),
        mime[route.split(".").pop()] +
          (/\.(wasm|tflite)$/.test(route) ? "" : "; charset=utf-8"),
      );
    if (route === "ping") return send(204);
    if (route === "ban") return send(200, JSON.stringify({ ui: stampOf(UI), may: stampOf(CJS()) !== bootStamp, pid: process.pid }));
    if (route === "ban/khoi-dong" && req.method === "POST") {
      // Tệp mới viết hỏng thì không khởi động lại, app đang mở vẫn chạy tiếp
      for (const f of CJS()) if (cp.spawnSync(process.execPath, ["--check", path.join(__dirname, f)], { windowsHide: true }).status) return send(409, JSON.stringify({ error: { message: "Tệp " + f + " của bản mới bị lỗi nên chưa cập nhật" } }));
      if (require("./kho.cjs").busy()) return send(409, JSON.stringify({ error: { message: "Đang tải model, chờ tải xong rồi cập nhật" } }));
      send(200, "{}"); return setTimeout(restart, 100);
    }
    if (
      (route === "api/models" && req.method === "GET") ||
      (["api/images/edits", "api/images/generations", "api/chat/completions"].includes(route) &&
        req.method === "POST")
    ) {
      let auth = req.headers.authorization;
      if (!auth?.startsWith("Bearer ")) return send(401);
      let opt = {
        headers: { Authorization: auth },
        method: req.method,
        redirect: "error",
        signal: AbortSignal.timeout(355000),
      };
      if (req.method === "POST") {
        opt.headers["Content-Type"] = req.headers["content-type"];
        opt.headers["Content-Length"] = req.headers["content-length"];
        opt.body = req;
        opt.duplex = "half";
      }
      let r = await fetch(API + "/v1/" + route.slice(4), opt);
      return send(r.status, Buffer.from(await r.arrayBuffer()));
    }
    if (route === "settings") {
      let f = path.join(dir, "presets.json");
      if (req.method === "POST") {
        let arr = [],
          size = 0;
        for await (let v of req) {
          size += v.length;
          if (size > 2000000) return send(413);
          arr.push(v);
        }
        let data = JSON.parse(Buffer.concat(arr));
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(f, JSON.stringify(data));
        return send(200, "{}");
      }
      return send(200, fs.existsSync(f) ? fs.readFileSync(f) : "{}");
    }
    if (route === "projects" && req.method === "GET") {
      let arr = [], cv = coverMap();
      if (fs.existsSync(dir))
        for (let f of fs.readdirSync(dir).sort().reverse())
          if (/^\d+-[a-f0-9]+\.lumi$/.test(f))
            arr.push({
              cover: cv.has(f.split("-")[0]) ? "projects/bia/" + cv.get(f.split("-")[0]) : "", count: +(cv.get(f.split("-")[0]) || "").split(/[-.]/)[1] || 0,
              id: f, title: Buffer.from(f.split("-")[1].split(".")[0], "hex").toString(), time: +f.split("-")[0], size: fs.statSync(path.join(dir, f)).size,
              name:
                Buffer.from(f.split("-")[1].split(".")[0], "hex").toString() +
                " · " +
                new Date(+f.split("-")[0]).toLocaleString("vi"),
            });
      return send(200, JSON.stringify(arr));
    }
    if (/^projects\/\d+-[a-f0-9]+\.lumi$/.test(route))
      return send(200, fs.readFileSync(path.join(dir, path.basename(route))));
    if (req.method === "POST" && ["projects", "photoshop"].includes(route)) {
      let parts = [],
        size = 0;
      for await (let part of req) {
        size += part.length;
        if (size > 450000000) return send(413);
        parts.push(part);
      }
      let data = Buffer.concat(parts);
      fs.mkdirSync(dir, { recursive: true });
      if (route === "projects") {
        let { name, cover, photos: list } = JSON.parse(data), time = Date.now();
        if (!name || typeof name !== "string") return send(400);
        fs.writeFileSync(
          path.join(
            dir,
            time +
              "-" +
              Buffer.from(name.slice(0, 32)).toString("hex") +
              ".lumi",
          ),
          data,
          { flag: "wx" },
        );
        try { putCover(time, list?.length, cover); } catch {}
      } else {
        let ps = photoshop();
        if (!ps || data.toString("ascii", 0, 4) !== "8BPS") return send(404);
        let f = path.join(dir, "Synhon-" + Date.now() + ".psd");
        fs.writeFileSync(f, data, { flag: "wx" });
        cp.spawn(ps, [f], { detached: true, stdio: "ignore" }).unref();
        return send(201, JSON.stringify({ id: path.basename(f), time: fs.statSync(f).mtimeMs }));
      }
      return send(201, "{}");
    }
    send(404);
  } catch (e) {
    send(502, JSON.stringify({ error: { message: "Không thể đọc tệp hoặc kết nối dịch vụ · " + String(e.cause?.code || e.name || "") } }));
  }
});
// Cổng cũ có thể chưa kịp nhả khi khởi động lại
let tries = 0;
if (BACK) server.on("error", (e) => (e.code === "EADDRINUSE" && ++tries < 60 ? setTimeout(() => server.listen(+BACK[1], "127.0.0.1"), 150) : process.exit(1)));
server.listen(BACK ? +BACK[1] : 0, "127.0.0.1", () => {
  host = "127.0.0.1:" + server.address().port;
  if (BACK) return;
  let url = "http://" + host + prefix;
  if (process.argv.includes("--test")) return console.log(url);
  let edge = path.join(
    process.env["ProgramFiles(x86)"],
    "Microsoft/Edge/Application/msedge.exe",
  );
  cp.spawn(edge, ["--app=" + url, "--window-size=1440,940"], {
    detached: true,
    stdio: "ignore",
  }).unref();
});
setInterval(() => {
  if (Date.now() - last > 600000) process.exit();
}, 30000);
