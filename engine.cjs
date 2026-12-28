"use strict";
const cp = require("node:child_process"),
  path = require("node:path");
let worker,
  kind,
  timeout,
  pending = false,
  failed = new Set();
function gpu() {
  try {
    const n = cp
      .execFileSync(
        path.join(process.env.SystemRoot, "System32", "nvidia-smi.exe"),
        [
          "--query-gpu=name,memory.total,memory.free",
          "--format=csv,noheader,nounits",
        ],
        { windowsHide: true, timeout: 4000, encoding: "utf8" },
      )
      .split("\n")[0]
      .split(",");
    return { name: n[0], total: +n[1], free: +n[2] };
  } catch {
    return { name: "CPU", free: 0 };
  }
}
function release() {
  clearTimeout(timeout);
  if (worker) worker.kill();
  worker = null;
}
process.on("exit", release);
function invoke(op, buf, provider, region, extra) {
  if (kind !== op + provider) release();
  if (!worker) {
    kind = op + provider;
    worker = cp.fork(path.join(__dirname, "inference.cjs"), [], {
      serialization: "advanced",
      windowsHide: true,
      stdio: ["ignore", "ignore", "ignore", "ipc"],
    });
  }
  const child = worker;
  clearTimeout(timeout);
  return new Promise((resolve, reject) => {
    const end = (e, r) => {
      clearTimeout(timeout);
      child.removeListener("exit", exit);
      child.removeListener("error", exit);
      child.removeListener("message", got);
      if (e || !["super", "sam"].includes(op)) release();
      else timeout = setTimeout(release, op === "sam" ? 60000 : 20000);
      if (e) reject(e);
      else resolve(r);
    };
    const exit = () => end(Error("Engine đóng bất ngờ")),
      got = (m) => end(m.error ? Error(m.error) : null, m.buf);
    child.once("exit", exit);
    child.once("error", exit);
    child.once("message", got);
    timeout = setTimeout(() => end(Error("Hết thời gian xử lý")), op === "vitmatte" ? 600000 : 180000);
    child.send({ op, buf, provider, region, ...extra });
  });
}
let last = "",
  canceled = false;
module.exports = async (req, res, route, send) => {
  if (route === "engine/status")
    return send(200, JSON.stringify({ ...gpu(), last }));
  if (route === "engine/stop" && req.method === "POST") {
    canceled = true;
    release();
    return send(200, "{}");
  }
  if (pending) return send(409, "{}");
  const op = route.split("/")[1];
  if (!["super", "sam", "biref", "vitmatte"].includes(op) || req.method !== "POST")
    return send(400);
  const kho = require("./kho.cjs"), wh = JSON.parse(req.headers["x-size"] || "[0,0]"), points = JSON.parse(req.headers["x-points"] || "[]");
  if (kho.MODELS[op] && !kho.has(op)) return send(409, JSON.stringify({ error: "Chưa tải model này. Mở Kho model để tải." }));
  if (op === "vitmatte" && (!Array.isArray(wh) || wh.length !== 2 || wh.some((v) => !Number.isInteger(v) || v < 64 || v > 2048 || v % 32))) return send(400);
  if (!Array.isArray(points) || points.length > 40 || points.some((p) => !Array.isArray(p) || p.length !== 3 || p.some((v) => !Number.isFinite(v) || v < 0 || v > 1))) return send(400);
  const extra = { points, wh, file: kho.MODELS[op] && kho.file(op) };
  let size = op === "super" ? 65536 : op === "vitmatte" ? wh[0] * wh[1] * 4 : 4194304;
  if (+req.headers["content-length"] !== size) return send(400);
  let region = JSON.parse(req.headers["x-region"] || "[0,0,1,1]");
  if (
    !Array.isArray(region) ||
    region.length !== 4 ||
    region.some((a) => !Number.isFinite(a) || a < 0 || a > 1)
  )
    return send(400);
  pending = true;
  canceled = false;
  try {
    let parts = [];
    for await (let c of req) parts.push(c);
    let buf = Buffer.concat(parts),
      mode = req.headers["x-mode"],
      device =
        kho.MODELS[op] || mode === "cpu" || (failed.has(op) && mode !== "dml")
          ? "cpu"
          : mode === "dml" ||
              (kind === op + "dml" && worker) ||
              gpu().free > { super: 400, sam: 1150, biref: 8000 }[op]
            ? "dml"
            : "cpu";
    let data;
    try {
      data = await invoke(op, buf, device, region, extra);
    } catch (e) {
      if (device === "cpu" || res.destroyed || canceled || mode === "dml")
        throw e;
      failed.add(op);
      device = "cpu";
      data = await invoke(op, buf, device, region, extra);
    }
    last = op + " · " + (device === "dml" ? "DirectML + CPU" : "CPU");
    res.setHeader("X-Device", device);
    send(200, data, "application/octet-stream");
  } catch (e) {
    send(500, JSON.stringify({ error: e.message }));
  } finally {
    pending = false;
  }
};
