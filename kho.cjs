"use strict";
// Kho model: tải thẳng từ Hugging Face về "Kho model", tải tiếp khi bị ngắt, kiểm tra SHA-256 trước khi dùng
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { Readable } = require("node:stream"), { pipeline } = require("node:stream/promises");
const dir = path.join(__dirname, "Kho model"), HOST = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.LUMI_API || "") ? process.env.LUMI_API : "https://huggingface.co";
const MODELS = {
  vitmatte: { repo: "Xenova/vitmatte-small-composition-1k", from: "onnx/model.onnx", file: "vitmatte.onnx", size: 104e6 },
  seed3f: { repo: "numz/SeedVR2_comfyUI", file: "seedvr2_ema_3b_fp8_e4m3fn.safetensors", size: 3.39e9, sha: "3bf1e43ebedd570e7e7a0b1b60d6a02e105978f505c8128a241cde99a8240cff" },
  seed7f: { repo: "AInVFX/SeedVR2_comfyUI", file: "seedvr2_ema_7b_fp8_e4m3fn_mixed_block35_fp16.safetensors", size: 8.47e9, sha: "3d68b5ec0b295ae28092e355c8cad870edd00b817b26587d0cb8f9dd2df19bb2" },
  seed7s: { repo: "AInVFX/SeedVR2_comfyUI", file: "seedvr2_ema_7b_sharp_fp8_e4m3fn_mixed_block35_fp16.safetensors", size: 8.47e9, sha: "0d2c5b8be0fda94351149c5115da26aef4f4932a7a2a928c6f184dda9186e0be" },
};
const file = (id) => path.join(dir, MODELS[id].file), has = (id) => fs.existsSync(file(id)), jobs = {};
const sizeOf = (f) => fs.statSync(f, { throwIfNoEntry: false })?.size || 0;
async function sha(f, j) { const h = crypto.createHash("sha256"); for await (const b of fs.createReadStream(f, { highWaterMark: 4 << 20 })) { h.update(b); if (j.ctl.signal.aborted) throw Error("Đã dừng"); } return h.digest("hex"); }
async function download(id) {
  const m = MODELS[id], j = (jobs[id] = { state: "tai", got: 0, size: m.size, ctl: new AbortController() }), part = file(id) + ".part";
  try {
    fs.mkdirSync(dir, { recursive: true });
    const url = HOST + "/" + m.repo + "/resolve/main/" + (m.from || m.file);
    const info = await fetch(url, { method: "HEAD", redirect: "manual", signal: AbortSignal.any([j.ctl.signal, AbortSignal.timeout(30000)]) });
    if (info.status >= 400) throw Error("Kho Hugging Face báo lỗi " + info.status);
    const want = m.sha || /^"?([0-9a-f]{64})"?$/.exec(info.headers.get("x-linked-etag") || "")?.[1]; j.size = +info.headers.get("x-linked-size") || m.size;
    if (!want) throw Error("Không có mã kiểm tra của tệp nên không tải");
    let have = sizeOf(part); if (have > j.size) { fs.rmSync(part); have = 0; }
    const st = fs.statfsSync(dir), free = st.bavail * st.bsize; if (free < j.size - have + 1e9) throw Error("Ổ đĩa còn " + (free / 1e9).toFixed(1) + " GB, không đủ chỗ");
    if (have < j.size) {
      const r = await fetch(url, { signal: j.ctl.signal, headers: have ? { Range: "bytes=" + have + "-" } : {} });
      if (!r.ok) throw Error("Không tải được, mã " + r.status);
      if (have && r.status !== 206) have = 0;
      j.got = have;
      await pipeline(Readable.fromWeb(r.body), async function* (s) { for await (const b of s) { j.got += b.length; yield b; } }, fs.createWriteStream(part, { flags: have ? "a" : "w" }), { signal: j.ctl.signal });
    }
    j.got = j.size; j.state = "kiem";
    if ((await sha(part, j)) !== want) { fs.rmSync(part, { force: true }); throw Error("Tệp tải về bị sai, hãy tải lại"); }
    fs.renameSync(part, file(id)); delete jobs[id];
  } catch (e) { j.state = "loi"; j.error = j.ctl.signal.aborted ? "Đã tạm dừng" : /fetch failed|terminated|ECONN|ENOTFOUND|timeout/i.test(e.message + (e.cause?.code || "")) ? "Mạng bị ngắt, bấm Tải để tải tiếp" : e.message; }
}
// SeedVR2 cần tệp VAE nằm cùng thư mục: nối cứng sang tệp có sẵn để khỏi tốn thêm chỗ
function vae(src) { const f = path.join(dir, "ema_vae_fp16.safetensors"); if (sizeOf(f) !== sizeOf(src)) { fs.rmSync(f, { force: true }); try { fs.linkSync(src, f); } catch { fs.copyFileSync(src, f); } } return dir; }
module.exports = { busy: () => Object.values(jobs).some((j) => ["tai", "kiem"].includes(j.state)), MODELS, dir, file, has, vae, async route(req, route, send) {
  const [, act, id] = route.split("/");
  if (!act && req.method === "GET") return send(200, JSON.stringify(Object.fromEntries(Object.keys(MODELS).map((k) => { const j = jobs[k]; return [k, { has: has(k), size: j?.size || MODELS[k].size, got: j?.got || sizeOf(file(k) + ".part"), state: has(k) ? "co" : j?.state || "", error: j?.error }]; }))));
  if (req.method !== "POST" || !Object.hasOwn(MODELS, id || "")) return send(400);
  const live = ["tai", "kiem"].includes(jobs[id]?.state);
  if (act === "tai") { if (!live && !has(id)) download(id); }
  else if (act === "dung") jobs[id]?.ctl.abort();
  else if (act === "xoa") { if (live) return send(409); for (const f of [file(id), file(id) + ".part"]) fs.rmSync(f, { force: true }); delete jobs[id]; }
  else return send(400);
  return send(200, "{}");
} };
