"use strict";
const { heavy } = require("./paths.cjs"),
  ort = require(heavy("node_modules/onnxruntime-node"));
let current = null,
  net = null;
async function load(n, provider, file) {
  if (n === current) return net;
  if (net) await net.release();
  net = null;
  current = null;
  let opts = {
    executionProviders: [provider],
    intraOpNumThreads: file ? Math.max(4, Math.min(10, require("node:os").availableParallelism() >> 1)) : 4,
    interOpNumThreads: 1,
    executionMode: "sequential",
    enableMemPattern: false,
    logSeverityLevel: 3,
    ...(file ? { enableCpuMemArena: false } : {}),
  };
  net = await ort.InferenceSession.create(
    file || heavy("models/" + n + ".onnx"),
    opts,
  );
  current = n;
  return net;
}
function input(buf, w, norm) {
  const n = w * w,
    out = new Float32Array(n * 3),
    mu = [0.485, 0.456, 0.406],
    sd = [0.229, 0.224, 0.225];
  if (buf.length !== 4 * n) throw Error("Invalid pixel data");
  for (let ch = 0; ch < 3; ch++)
    for (let j = 0; j < n; j++) {
      let v = buf[4 * j + ch] / 255;
      out[ch * n + j] = norm ? (v - mu[ch]) / sd[ch] : v;
    }
  return new ort.Tensor("float32", out, [1, 3, w, w]);
}
function alpha(data, offset, n, sharp) {
  let r = Buffer.alloc(n);
  for (let j = 0; j < n; j++)
    r[j] = Math.round(255 / (1 + Math.exp(-sharp * data[j + offset])));
  return r;
}
let seen = "", emb = null; // giữ kết quả đọc ảnh của SAM để bấm điểm tiếp không phải đọc lại
async function infer({ op, buf, provider, region, points = [], wh, file }) {
  if (op === "vitmatte") {
    const [w, h] = wh, n = w * h, f = new Float32Array(4 * n); if (buf.length !== 4 * n) throw Error("Invalid pixel data");
    for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) f[c * n + i] = buf[4 * i + c] / 127.5 - 1; const t = buf[4 * i + 3]; f[3 * n + i] = t < 64 ? 0 : t > 192 ? 1 : 128 / 255; }
    const m = await load(op, "cpu", file), d = (await m.run({ [m.inputNames[0]]: new ort.Tensor("float32", f, [1, 4, h, w]) }))[m.outputNames[0]].data, r = Buffer.alloc(n);
    for (let i = 0; i < n; i++) { const t = f[3 * n + i]; r[i] = t === 0 ? 0 : t === 1 ? 255 : Math.round(Math.max(0, Math.min(1, d[i])) * 255); }
    return r;
  }
  if (op === "biref") {
    let model = await load("biref", provider),
      r = await model.run({ input_image: input(buf, 1024, true) });
    return alpha(r.output_image.data, 0, 1024 ** 2, 1);
  }
  if (op === "sam") {
    const id = require("node:crypto").createHash("sha1").update(buf).digest("hex");
    if (id !== seen) { emb = await (await load("encoder", provider)).run({ pixel_values: input(buf, 1024, true) }); seen = id; }
    let em = emb, dec = await load("decoder", "cpu");
    let [x, y, w, h] = region.map((v) => v * 1024);
    let feed = {
      ...em,
      input_boxes: new ort.Tensor(
        "float32",
        Float32Array.of(x, y, x + w, y + h),
        [1, 1, 4],
      ),
      input_points: new ort.Tensor(
        "float32",
        Float32Array.of(x + w * 0.5, y + h * 0.5),
        [1, 1, 1, 2],
      ),
      input_labels: new ort.Tensor("int64", BigInt64Array.of(1n), [1, 1, 1]),
    };
    if (points.length) {
      feed.input_boxes = new ort.Tensor("float32", new Float32Array(0), [1, 0, 4]);
      feed.input_points = new ort.Tensor("float32", Float32Array.from(points.flatMap((p) => [p[0] * 1024, p[1] * 1024])), [1, 1, points.length, 2]);
      feed.input_labels = new ort.Tensor("int64", BigInt64Array.from(points.map((p) => BigInt(p[2] ? 1 : 0))), [1, 1, points.length]);
    }
    let result = await dec.run(feed),
      scores = Array.from(result.iou_scores.data),
      i = scores.indexOf(Math.max(...scores)),
      m = result.pred_masks;
    let n = m.dims.at(-1) * m.dims.at(-2);
    return alpha(m.data, i * n, n, 2);
  }
  if (op !== "super") throw Error("Unsupported operation");
  let model = await load("super", provider),
    r = await model.run({ input: input(buf, 128, false) }),
    data = r.output.data,
    n = 512 ** 2,
    out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++)
      out[4 * i + j] = Math.max(
        0,
        Math.min(255, Math.round(data[i + n * j] * 255)),
      );
    out[4 * i + 3] = 255;
  }
  return out;
}
process.on("message", async (m) => {
  try {
    let buf = await infer(m);
    process.send({ buf });
  } catch (e) {
    process.send({ error: e.message.slice(0, 400) });
  }
});
