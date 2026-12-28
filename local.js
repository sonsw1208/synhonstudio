"use strict";
let engineRunning = false,
  deviceChoice = "auto",
  lastDevice = "",
  handsNet,
  meshNet,
  localOpen = false;
const localBtn = $("localTab");
function engineTools() {
  localBtn.classList.remove("active");
  if (mode < 3) return;
  const grid = $("brush")?.querySelector(".grid");
  if (grid)
    buttons(
      grid,
      ["Vật trong khung", () => samSelect()],
      ["Bàn tay", () => markPart("hand")],
      ["Viền mặt", () => markPart("face")],
      ["Chủ thể", () => biSelect(false)],
      ["Nền", () => biSelect(true)],
    );
  if ($("finishSize"))
    $("finishSize").parentNode.parentNode.insertAdjacentHTML(
      "afterend",
      '<label>Làm nét bằng<select id="postModel"><option value="">Không dùng mô hình</option><option value="real">Real-ESRGAN x4</option><option value="seed3">SeedVR2 3B FP16</option><option value="seed7">SeedVR2 7B FP16</option></select></label>',
    );
  if (mode === 4)
    tools.prepend(btn("BiRefNet · Tách nền", () => localApply("cut")));
  if (mode === 9) tools.prepend(btn("SeedVR2 / Real-ESRGAN", localPanel));
}
async function status() {
  let el = $("deviceInfo");
  if (!el) return;
  try {
    let d = await (await fetch("engine/status")).json();
    el.textContent =
      d.name +
      (d.total ? " · " + d.free + " / " + d.total + " MB trống" : "") +
      (d.last ? " · Lần cuối " + d.last : "");
  } catch {
    el.textContent = "Mở lại ứng dụng bằng Synhon Studio.exe";
  }
}
function localPanel() {
  if (busy) return msg("Chờ tác vụ đang chạy hoặc bấm Dừng");
  localOpen = true;
  for (let b of nav.children) b.classList.remove("active");
  localBtn.classList.add("active");
  heading.textContent = "AI Engine";
  tools.replaceChildren();
  mask.hidden = true;
  leavePair();
  compareMode(false);
  tools.innerHTML =
    '<div id="localTools"><article><strong>Chạy trên máy</strong><p id="deviceInfo">Kiểm tra thiết bị…</p><select id="device"><option value="auto">Tự động · DirectML và CPU</option><option value="cpu">Chỉ CPU cho các mô hình ONNX</option></select><button onclick="status()">Cập nhật bộ nhớ</button></article>' +
    '<article><h3>BiRefNet Lite · Chủ thể</h3><div class="row"><button onclick="localApply(\'cut\')">Tách nền</button><button onclick="localApply(\'clean\')">Dọn phông</button></div><button onclick="localApply(\'lock\')">Ghép lại người từ ảnh gốc</button><label>Thay nền bằng ảnh trên máy<input type="file" id="bgFile" accept="image/png,image/jpeg,image/webp"></label></article>' +
    '<article><h3>SAM 2.1 Tiny · Khoanh đối tượng</h3><p>Vẽ hình chữ nhật quanh vật thể rồi bấm Phân vùng. Dùng cọ hoặc tẩy để tinh chỉnh.</p><button onclick="startSAM()">Khoanh vùng trên ảnh</button></article>' +
    '<article><h3>Chân dung · MediaPipe</h3><div class="grid" id="parts"></div><button onclick="localApply(\'face\')">Khớp và ghép mặt gốc</button><button onclick="localApply(\'dress\')">Khôi phục chi tiết vải từ gốc</button><p>Ghép lại người và vải cần cùng tư thế, cùng khung hình.</p></article>' +
    '<article><h3>Real-ESRGAN x4 · Tăng chi tiết</h3><select id="longSide"><option value="2">Gấp 2 · tối đa 8192 px</option><option value="4">Gấp 4 · tối đa 8192 px</option><option value="4096">4K · cạnh dài 4096</option><option value="8192">8K · cạnh dài 8192</option></select><button class="gold" onclick="localApply(\'up\')">Nâng cấp bằng AI</button><p>Chia ảnh thành từng ô. Chọn kích thước lớn hơn ảnh gốc. 8K có thể mất nhiều phút.</p></article>' +
    '<article><h3>Ảnh cưới · Tự động</h3><p>Cân sáng, làm dịu nền, làm mịn vùng da và tăng độ rõ của vải. Không gọi API.</p><button onclick="localApply(\'auto\')">Chạy một chạm</button><label><input id="allEngines" type="checkbox"> Dùng cho bộ ảnh đã chọn hoặc cả bộ</label></article></div>';
  addAdvanced();
  $("device").value = deviceChoice;
  $("device").onchange = (e) => (deviceChoice = e.target.value);
  $("bgFile").onchange = (e) => {
    let f = e.target.files[0];
    if (f) localApply("bg", f);
  };
  for (let [kind, title] of [
    ["hand", "Bàn tay"],
    ["face", "Viền mặt"],
    ["hair", "Tóc"],
    ["outfit", "Trang phục"],
  ])
    $("parts").append(
      btn(title, () => {
        if (!check()) return;
        go(kind === "outfit" ? 6 : 5);
        if (kind === "hand") {
          $("promptText").value = prompts[5] =
            "Sửa các lỗi ngón tay và bàn tay trong vùng, giữ nguyên tư thế, nhẫn và ánh sáng.";
        }
        if (kind === "hair" || kind === "outfit") chooseMask(kind);
        else markPart(kind);
      }),
    );
  status();
}
function startSAM(v31 = false) {
  if (!check()) return;
  go(3);
  $("region").checked = true;
  $("region").onchange();
  clearMask();
  $("shape").value = "rect";
  $("brush").prepend(
    btn(v31 ? "Phân vùng bằng SAM 3.1" : "Phân vùng bằng SAM 2.1", () =>
      samSelect(v31),
    ),
  );
  msg("Kéo hình chữ nhật quanh vật thể trên ảnh");
}
async function predict(op, c, region = [0, 0, 1, 1]) {
  if (stopped) throw Error("Đã dừng");
  let im = ctx(c).getImageData(0, 0, c.width, c.height);
  controller = new AbortController();
  engineRunning = true;
  try {
    let r = await fetch("engine/" + op, {
      method: "POST",
      headers: { "X-Region": JSON.stringify(region), "X-Mode": deviceChoice },
      body: im.data,
      signal: controller.signal,
    });
    if (!r.ok) {
      let v = await r.json();
      throw Error(v.error || "Không chạy được " + op);
    }
    lastDevice = r.headers.get("X-Device") === "dml" ? "DirectML + CPU" : "CPU";
    let data = new Uint8ClampedArray(await r.arrayBuffer());
    if (op === "super") return new ImageData(data, 512, 512);
    let side = Math.sqrt(data.length),
      m = make(side, side),
      g = ctx(m),
      d = g.createImageData(side, side);
    for (let j = 0; j < data.length; j++) {
      d.data[j * 4] = 255;
      d.data[j * 4 + 1] = 47;
      d.data[j * 4 + 2] = 72;
      d.data[j * 4 + 3] = data[j];
    }
    g.putImageData(d, 0, 0);
    return m;
  } finally {
    engineRunning = false;
  }
}
const biMask = (c) => predict("biref", scalePic(c, 1024, 1024));
function localTask(title, fn) {
  if (!check()) return;
  run(async () => {
    stopped = false;
    job.hidden = false;
    progressText.textContent = title;
    lastDevice = "";
    try {
      await fn();
      if (stopped) throw Error("Đã dừng");
      msg(title + " · Xong " + lastDevice);
    } finally {
      job.hidden = true;
      status();
    }
  });
}
function setMask(m, invert = false) {
  $("region").checked = true;
  $("region").onchange();
  maskSave();
  let g = ctx(mask);
  g.save();
  g.clearRect(0, 0, mask.width, mask.height);
  if (invert) {
    g.fillStyle = "#ff3956";
    g.fillRect(0, 0, mask.width, mask.height);
    g.globalCompositeOperation = "destination-out";
  }
  g.drawImage(m, 0, 0, mask.width, mask.height);
  g.restore();
  marked = true;
  $("shape").value = "paint";
}
function biSelect(invert) {
  localTask("BiRefNet", async () => setMask(await cutMask(out), invert));
}
function samSelect(v31 = false) {
  if (!marked) return msg("Vẽ hình chữ nhật quanh vật thể trước");
  localTask(v31 ? "SAM 3.1" : "SAM 2.1", async () => {
    let w = mask.width,
      h = mask.height,
      d = ctx(mask).getImageData(0, 0, w, h).data,
      x = w,
      y = h,
      r = 0,
      b = 0;
    for (let i = 0; i < w * h; i++)
      if (d[4 * i + 3] > 80) {
        let u = i % w,
          v = Math.floor(i / w);
        x = Math.min(x, u);
        y = Math.min(y, v);
        r = Math.max(r, u);
        b = Math.max(b, v);
      }
    if (r - x < 4 || b - y < 4) throw Error("Vùng chọn quá nhỏ");
    let m = v31
      ? await advancedImage("sam31", out, 0, false, [
          x / w,
          y / h,
          (r - x) / w,
          (b - y) / h,
        ])
      : await predict("sam", scalePic(out, 1024, 1024), [
          x / w,
          y / h,
          (r - x) / w,
          (b - y) / h,
        ]);
    setMask(m);
  });
}
async function keypoints(im, hand) {
  const mp = await moduleVision();
  let s = limit(im, 1280);
  if (hand) {
    handsNet ??= await mp.HandLandmarker.createFromOptions(wasmPaths, {
      baseOptions: { modelAssetPath: "models/hand.task" },
      numHands: 6,
      minHandDetectionConfidence: 0.35,
    });
    let all = handsNet.detect(s).landmarks;
    if (Math.max(s.width, s.height) > 650) {
      let edge = Math.floor(Math.min(s.width, s.height) * 0.55),
        sub = make(edge, edge);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 3; i++) {
          let x = Math.round(((s.width - edge) * i) / 2),
            y = Math.round(((s.height - edge) * j) / 3);
          ctx(sub).drawImage(s, -x, -y);
          for (let pts of handsNet.detect(sub).landmarks) {
            let mapped = pts.map((a) => ({
              x: (a.x * edge + x) / s.width,
              y: (a.y * edge + y) / s.height,
            }));
            if (
              !all.some(
                (other) =>
                  Math.hypot(
                    other[9].x - mapped[9].x,
                    other[9].y - mapped[9].y,
                  ) < 0.06,
              )
            )
              all.push(mapped);
          }
        }
    }
    return all;
  }
  meshNet ??= await mp.FaceLandmarker.createFromOptions(wasmPaths, {
    baseOptions: { modelAssetPath: "models/mesh.task" },
    numFaces: 8,
    minFaceDetectionConfidence: 0.4,
  });
  let landmarks = meshNet.detect(s).faceLandmarks;
  if (landmarks.length) return landmarks;
  let boxes = await faces(s);
  for (let [x, y, w, h] of boxes) {
    let edge = Math.round(Math.max(w * s.width, h * s.height) * 2.25),
      left = (x + w / 2) * s.width - edge / 2,
      top = (y + h / 2) * s.height - edge / 2;
    let tile = make(384, 384);
    ctx(tile).drawImage(s, left, top, edge, edge, 0, 0, 384, 384);
    let pts = meshNet.detect(tile).faceLandmarks[0];
    if (pts)
      landmarks.push(
        pts.map((p) => ({
          x: (p.x * edge + left) / s.width,
          y: (p.y * edge + top) / s.height,
        })),
      );
  }
  return landmarks;
}
function markPart(kind) {
  localTask(kind === "hand" ? "Bàn tay" : "Khuôn mặt", async () => {
    let hand = kind === "hand",
      list = await keypoints(out, hand);
    if (!list.length)
      throw Error("Không tìm thấy vùng phù hợp. Dùng cọ để chọn thủ công.");
    let m = make(out.width, out.height),
      g = ctx(m);
    g.fillStyle = g.strokeStyle = "#ff3956";
    g.lineCap = g.lineJoin = "round";
    for (let pts of list) {
      let xy = (i) => [pts[i].x * m.width, pts[i].y * m.height],
        poly = (ids) => {
          g.beginPath();
          g.moveTo(...xy(ids[0]));
          for (let i of ids.slice(1)) g.lineTo(...xy(i));
        };
      if (hand) {
        let a = xy(0),
          b = xy(9);
        g.lineWidth = Math.max(5, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.36);
        poly([0, 1, 5, 9, 13, 17]);
        g.closePath();
        g.fill();
        g.stroke();
        for (let k = 1; k <= 17; k += 4) {
          poly([k, k + 1, k + 2, k + 3]);
          g.stroke();
        }
      } else {
        poly([
          10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365,
          379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93,
          234, 127, 162, 21, 54, 103, 67, 109,
        ]);
        g.closePath();
        g.fill();
      }
    }
    setMask(m);
  });
}
async function alignedFaces(c) {
  try {
    let list = await keypoints(c, false);
    if (list.length)
      return list
        .map((pts) => {
          let x = pts.map((p) => p.x),
            y = pts.map((p) => p.y),
            a = Math.min(...x),
            b = Math.min(...y),
            eyes = [];
          eyes[36] = [x[33], y[33]];
          eyes[45] = [x[263], y[263]];
          return [a, b, Math.max(...x) - a, Math.max(...y) - b, eyes];
        })
        .sort((a, b) => a[0] - b[0]);
  } catch {}
  return faces(c);
}
function blendPart(c, src, m, opacity = 1) {
  let t = fitImage(src, c.width, c.height),
    q = ctx(t);
  q.globalCompositeOperation = "destination-in";
  q.drawImage(m, 0, 0, c.width, c.height);
  let g = ctx(c);
  g.save();
  g.globalAlpha = opacity;
  g.drawImage(t, 0, 0);
  g.restore();
  t.width = 1;
  return c;
}
async function enhance(im, target) {
  let n = Math.max(im.width, im.height);
  if (target <= n) return im;
  let input = limit(im, Math.ceil(target / 4)),
    w = input.width,
    h = input.height,
    k = target / Math.max(w, h),
    outC = make(w * k, h * k),
    g = ctx(outC),
    tile = make(128, 128),
    u = ctx(tile),
    big = make(512, 512),
    i = 0,
    step = 104,
    total = Math.ceil(w / step) * Math.ceil(h / step);
  let padded = make(w + 256, h + 256),
    a = ctx(padded);
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++) {
      a.save();
      a.translate(128 + (x === 1 ? 2 * w : 0), 128 + (y === 1 ? 2 * h : 0));
      a.scale(x ? -1 : 1, y ? -1 : 1);
      a.drawImage(input, 0, 0);
      a.restore();
    }
  try {
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step) {
        progressText.textContent =
          "Real-ESRGAN · Ô " + ++i + " / " + total + " " + lastDevice;
        u.drawImage(padded, x + 116, y + 116, 128, 128, 0, 0, 128, 128);
        let data = await predict("super", tile);
        ctx(big).putImageData(data, 0, 0);
        let sw = Math.min(step, w - x),
          sh = Math.min(step, h - y);
        g.drawImage(
          big,
          48,
          48,
          sw * 4,
          sh * 4,
          Math.round(x * k),
          Math.round(y * k),
          Math.round((x + sw) * k) - Math.round(x * k),
          Math.round((y + sh) * k) - Math.round(y * k),
        );
      }
  } finally {
    await fetch("engine/stop", { method: "POST" }).catch(() => {});
  }
  g.globalCompositeOperation = "destination-in";
  g.drawImage(input, 0, 0, outC.width, outC.height);
  g.globalCompositeOperation = "source-over";
  return outC;
}
async function localProcess(c, p, action, f, target) {
  if (action === "up") {
    let n = Math.max(c.width, c.height),
      t = target <= 4 ? Math.min(n * target, 8192) : target;
    if (n >= t) throw Error("Ảnh đã đạt kích thước này. Chọn mức lớn hơn.");
    return enhance(c, t);
  }
  if (action === "face") {
    if (!(await restore(c, p)))
      throw Error("Không khớp mặt. Thử ghép thủ công.");
    return c;
  }
  if (action === "dress") {
    let m = await segment(c, "outfit");
    return blendPart(c, await decode(p.layers[0].src), m, 0.83);
  }
  let original = action === "lock" ? await decode(p.layers[0].src) : c;
  let m = await cutMask(original),
    w = c.width,
    h = c.height,
    g = ctx(c);
  if (action === "cut") {
    g.globalCompositeOperation = "destination-in";
    g.drawImage(m, 0, 0, w, h);
    return c;
  }
  if (action === "lock") return blendPart(c, original, m);
  let base = make(w, h),
    q = ctx(base);
  if (action === "bg") {
    let bg = await decode(await read(f)),
      z = Math.max(w / bg.width, h / bg.height);
    q.drawImage(
      bg,
      (w - bg.width * z) / 2,
      (h - bg.height * z) / 2,
      bg.width * z,
      bg.height * z,
    );
    return blendPart(base, c, m);
  }
  if (action === "auto") {
    let rgb = stats(c).map((a) => a[0]),
      l = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
    let temp = make(w, h);
    adjust(temp, c, [
      Math.max(-8, Math.min(24, (133 - l) * 0.35)),
      5,
      3,
      0,
      0,
      0,
    ]);
    g.drawImage(temp, 0, 0);
    try {
      let skin = await segment(c, "skin");
      adjust(temp, c, [3, -2, 0, 0, 1.5, 0]);
      blendPart(c, temp, skin, 0.29);
    } catch {}
    try {
      let cloth = await segment(c, "outfit");
      adjust(temp, c, [0, 10, 2, 0, 0, 0]);
      blendPart(c, temp, cloth, 0.55);
    } catch {}
    temp.width = 1;
  }
  q.filter =
    "blur(" + Math.max(1, w * (action === "auto" ? 0.0015 : 0.009)) + "px)";
  q.drawImage(c, 0, 0);
  q.filter = "none";
  q.globalCompositeOperation = "destination-over";
  q.drawImage(c, 0, 0);
  q.globalCompositeOperation = "source-over";
  return blendPart(base, c, m);
}
function localApply(action, f) {
  let title = {
      cut: "Tách nền",
      clean: "Dọn phông",
      up: "Real-ESRGAN",
      face: "Ghép mặt",
      dress: "Giữ vải",
      bg: "Thay nền",
      lock: "Khôi phục người",
      auto: "Ảnh cưới tự động",
    }[action],
    t = +($("longSide")?.value || 2),
    list = $("allEngines")?.checked ? targets() : [current()];
  localTask(title, async () => {
    try {
      for (let [i, p] of list.entries()) {
        if (stopped) break;
        progressText.textContent =
          title + " · " + (i + 1) + " / " + list.length;
        let c = await localProcess(await full(p), p, action, f, t);
        if (!stopped) {
          result(p, title, c);
          c.width = 1;
        }
      }
    } finally {
      await show(index);
      localPanelAfter();
    }
  });
}
function localPanelAfter() {
  setTimeout(() => {
    if (!busy) localPanel();
  }, 50);
}

let advancedRunning = false,
  seedPreset = "seed3",
  seedSize = 4096,
  seedOffload = false;
function addAdvanced() {
  const card = document.createElement("article");
  card.innerHTML =
    '<h3>SeedVR2 · FP16</h3><select id="seedModel"><option value="seed3">3B FP16 · Tiêu chuẩn</option><option value="seed7">7B FP16 · Chi tiết cao</option></select><select id="seedSide"><option value="2048">2K · 2048 px</option><option value="4096">4K · 4096 px</option><option value="8192">8K · 8192 px</option></select><label><input type="checkbox" id="seedRam"> Chuyển bớt sang RAM</label><button class="gold" id="seedStart">Nâng cấp SeedVR2</button><p id="seedState">Đang đọc thông tin tệp…</p><h3>SAM 3.1 · Multiplex</h3><p>Khoanh đối tượng bằng hình chữ nhật để tạo vùng chọn. Có thể tinh chỉnh bằng cọ.</p><button id="sam31Start">Khoanh vùng với SAM 3.1</button><p id="samState"></p><button id="refreshAI">Cập nhật trạng thái tệp</button>';
  $("localTools").children[0].after(card);
  $("seedModel").value = seedPreset;
  $("seedSide").value = seedSize;
  $("seedRam").checked = seedOffload;
  $("seedSide").onchange = (e) => (seedSize = +e.target.value);
  $("seedRam").onchange = (e) => (seedOffload = e.target.checked);
  $("seedModel").onchange = (e) => {
    seedPreset = e.target.value;
    refreshAdvanced();
  };
  $("seedStart").onclick = runSeed;
  $("sam31Start").onclick = () => startSAM(true);
  $("refreshAI").onclick = refreshAdvanced;
  refreshAdvanced();
}
async function refreshAdvanced() {
  try {
    let a = await (await fetch("advanced/status")).json();
    if (!$("seedState")) return;
    for (let [key, id, b] of [
      [seedPreset, "seedState", "seedStart"],
      ["sam31", "samState", "sam31Start"],
    ]) {
      $(id).textContent = !a.runtime
        ? "Đang chờ thư viện Python."
        : !a[key]
          ? "Chưa đủ tệp trọng số."
          : "Đã có tệp · Chạy cục bộ";
      $(b).disabled = !a.runtime || !a[key];
    }
  } catch {
    if ($("seedState"))
      $("seedState").textContent = "Hãy mở lại bằng Synhon Studio.exe";
  }
}
async function advancedImage(op, im, side = 0, offload = false, box = []) {
  if (stopped) throw Error("Đã dừng");
  advancedRunning = true;
  controller = new AbortController();
  try {
    let data = await toBlob(im, "image/png");
    if (stopped) throw Error("Đã dừng");
    let r = await fetch("advanced/" + op, {
      method: "POST",
      body: data,
      headers: {
        "X-Side": String(side),
        "X-Offload": offload ? "yes" : "no",
        "X-Box": JSON.stringify(box),
        "X-Mode": deviceChoice,
      },
      signal: controller.signal,
    });
    if (!r.ok) {
      let info = await r.json().catch(() => ({}));
      throw Error(info.error || "Không thể chạy engine trên máy này");
    }
    let url = URL.createObjectURL(await r.blob());
    try {
      let c = scalePic(await decode(url));
      if (op !== "sam31") {
        let g = ctx(c);
        g.globalCompositeOperation = "destination-in";
        g.drawImage(im, 0, 0, c.width, c.height);
        g.globalCompositeOperation = "source-over";
      }
      return c;
    } finally {
      URL.revokeObjectURL(url);
    }
  } finally {
    advancedRunning = false;
  }
}
function runSeed() {
  let model = seedPreset,
    side = seedSize,
    offload = seedOffload,
    title = model === "seed3" ? "SeedVR2 3B FP16" : "SeedVR2 7B FP16",
    list = $("allEngines").checked ? targets() : [current()];
  localTask(title, async () => {
    try {
      for (let [i, p] of list.entries()) {
        if (stopped) break;
        progressText.textContent =
          title + " · " + (i + 1) + " / " + list.length;
        let image = await full(p);
        if (Math.max(image.width, image.height) >= side)
          throw Error("Ảnh đã đạt cỡ này. Chọn cạnh dài lớn hơn.");
        let c = await advancedImage(model, image, side, offload);
        if (!stopped) result(p, title, c);
        c.width = 1;
        image.width = 1;
      }
    } finally {
      await show(index);
      localPanelAfter();
    }
  });
}
