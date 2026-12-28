"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  cp = require("node:child_process");
const root = require("./paths.cjs").heavy("Advanced"),
  weights = path.join(root, "models");
const python = path.join(
  root,
  "python",
  "cpython-3.12.16-windows-x86_64-none",
  "python.exe",
);
const packages = path.join(root, "env", "Lib", "site-packages");
const kho = require("./kho.cjs");
const models = {
  sam31: ["sam3.1_multiplex.pt", 3502755717],
  seed3: ["seedvr2_ema_3b_fp16.safetensors", 6783018808],
  seed7: ["seedvr2_ema_7b_fp16.safetensors", 16479334424],
  vae: ["ema_vae_fp16.safetensors", 501324814],
};
const ready = (k) =>
  kho.MODELS[k] ? kho.has(k) :
  fs.statSync(path.join(weights, models[k][0]), { throwIfNoEntry: false })
    ?.size === models[k][1];
const installed = () =>
  fs.existsSync(python) &&
  [
    "torch",
    "torchvision",
    "diffusers",
    "cv2",
    "peft",
    "transformers",
    "omegaconf",
    "gguf",
  ].every((x) => fs.existsSync(path.join(packages, x)));
let current = null,
  busy = false;
function stop() {
  if (current) current.kill();
}
process.on("exit", stop);
function execute(args, dir, res) {
  const env = {
    ...process.env,
    PYTHONNOUSERSITE: "1",
    PYTHONUTF8: "1",
    PYTHONDONTWRITEBYTECODE: "1",
    PYTHONPATH: [root, packages].join(path.delimiter),
    HF_HUB_OFFLINE: "1",
    TRANSFORMERS_OFFLINE: "1",
    PYTORCH_CUDA_ALLOC_CONF: "expandable_segments:True",
  };
  delete env.PYTHONHOME;
  return new Promise((resolve, reject) => {
    const child = cp.spawn(python, args, {
      windowsHide: true,
      cwd: dir,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    current = child;
    let text = "";
    let recv = (d) => {
      text = (text + d.toString()).slice(-3800);
    };
    child.stdout.on("data", recv);
    child.stderr.on("data", recv);
    res.once("close", () => {
      if (current === child) stop();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      current = null;
      if (code === 0) return resolve();
      let reason = /out of memory|CUDA error: memory/i.test(text)
        ? "Thiếu VRAM. Giảm cỡ ảnh hoặc bật chuyển bớt sang RAM."
        : /CUDA is not available|no NVIDIA driver|not compiled with CUDA/i.test(
              text,
            )
          ? "Cần GPU NVIDIA và trình điều khiển CUDA tương thích."
          : text.trim().split(/\r?\n/).slice(-2).join(" ").slice(-320);
      reject(Error(reason || "Tiến trình đã dừng"));
    });
  });
}
module.exports = async (req, res, route, send) => {
  if (route === "advanced/status")
    return send(
      200,
      JSON.stringify({
        runtime: installed(),
        seed3: ready("seed3") && ready("vae"),
        seed7: ready("seed7") && ready("vae"),
        sam31: ready("sam31"),
        ...Object.fromEntries(["seed3f", "seed7f", "seed7s"].map((k) => [k, ready(k) && ready("vae")])),
      }),
    );
  if (req.method !== "POST") return send(405);
  if (route === "advanced/stop") {
    stop();
    return send(200, "{}");
  }
  if (busy) return send(409, JSON.stringify({ error: "Đang có tác vụ khác" }));
  const op = route.slice(9);
  if (!["sam31", "seed3", "seed7", "seed3f", "seed7f", "seed7s"].includes(op)) return send(400);
  if (!installed() || !ready(op) || (op !== "sam31" && !ready("vae")))
    return send(
      409,
      JSON.stringify({
        error: "Chưa đủ tệp của engine. Xem AI Engine để biết trạng thái.",
      }),
    );
  busy = true;
  let temp;
  try {
    const buf = [];
    let n = 0;
    for await (const chunk of req) {
      n += chunk.length;
      if (n > 340000000) throw Error("Ảnh vượt quá giới hạn truyền 340 MB");
      buf.push(chunk);
    }
    const bytes = Buffer.concat(buf);
    if (bytes.length < 24 || bytes.readUInt32BE(0) !== 0x89504e47)
      throw Error("Ảnh không hợp lệ");
    let w = bytes.readUInt32BE(16),
      h = bytes.readUInt32BE(20);
    if (!w || !h || w * h > 100000000) throw Error("Ảnh vượt giới hạn 100 MP");
    temp = fs.mkdtempSync(path.join(os.tmpdir(), "Synhon-"));
    let input = path.join(temp, "image.png"),
      output = path.join(temp, "result.png");
    fs.writeFileSync(input, bytes);
    if (op === "sam31" && req.headers["x-text"]) {
      const text = decodeURIComponent(req.headers["x-text"]).trim();
      if (!text || text.length > 80) throw Error("Tên vật không hợp lệ");
      try { await execute([path.join(__dirname, "sam-mo-ta.py"), input, output, path.join(weights, models.sam31[0]), text, String(Math.min(0.9, Math.max(0.1, +req.headers["x-limit"] || 0.5))), req.headers["x-mode"] === "cpu" ? "cpu" : "auto"], root, res); }
      catch (e) { throw /KHONG_THAY/.test(e.message) ? Error("Không thấy vật này trong ảnh") : e; }
    } else if (op === "sam31") {
      const box = JSON.parse(req.headers["x-box"] || "[]");
      if (
        !Array.isArray(box) ||
        box.length !== 4 ||
        box.some((v) => !Number.isFinite(v) || v < 0 || v > 1)
      )
        throw Error("Vùng chọn không hợp lệ");
      await execute(
        [
          path.join(root, "segment31.py"),
          input,
          output,
          ...box.map(String),
          req.headers["x-mode"] === "cpu" ? "cpu" : "auto",
        ],
        root,
        res,
      );
    } else {
      const side = Number(req.headers["x-side"]);
      if (![2048, 4096, 6144, 8192].includes(side))
        throw Error("Cỡ xuất không hợp lệ");
      const short = Math.max(
        16,
        Math.round((side * Math.min(w, h)) / Math.max(w, h)),
      );
      const dir = path.join(root, "seed");
      const args = [
        "inference_cli.py",
        input,
        "--output",
        output,
        "--output_format",
        "png",
        "--model_dir",
        kho.MODELS[op] ? kho.vae(path.join(weights, models.vae[0])) : weights,
        "--dit_model",
        kho.MODELS[op]?.file || models[op][0],
        "--resolution",
        String(short),
        "--max_resolution",
        String(side),
        "--batch_size",
        "1",
        "--vae_encode_tiled",
        "--vae_decode_tiled",
        "--attention_mode",
        "sdpa",
      ];
      if (req.headers["x-offload"] === "yes")
        args.push(
          "--blocks_to_swap",
          op.startsWith("seed7") ? "36" : "32",
          "--swap_io_components",
          "--dit_offload_device",
          "cpu",
          "--vae_offload_device",
          "cpu",
          "--tensor_offload_device",
          "cpu",
          "--vae_encode_tile_size",
          "512",
          "--vae_decode_tile_size",
          "512",
        );
      await execute(args, dir, res);
      if (!fs.existsSync(output))
        output = path.join(temp, "image_upscaled.png");
    }
    if (!fs.existsSync(output)) throw Error("Không tìm thấy ảnh đầu ra");
    send(200, fs.readFileSync(output), "image/png");
  } catch (e) {
    send(500, JSON.stringify({ error: e.message }));
  } finally {
    busy = false;
    if (
      temp &&
      path.dirname(temp) === os.tmpdir() &&
      path.basename(temp).startsWith("Synhon-")
    )
      fs.rmSync(temp, { recursive: true, force: true });
  }
};
