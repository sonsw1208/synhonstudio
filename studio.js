"use strict";
let selection = new Set(),
  actualWidth = 1,
  anchor = 0,
  side = false,
  pan = null,
  space = null;
const targets = () =>
  selection.size ? photos.filter((p) => selection.has(p)) : photos;
const make = (w, h) => {
  let c = canvas();
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
function scalePic(im, w = im.width, h = im.height) {
  let c = make(w, h),
    g = ctx(c);
  g.imageSmoothingQuality = "high";
  g.drawImage(im, 0, 0, c.width, c.height);
  return c;
}
function limit(im, n, up = false) {
  let k = n / Math.max(im.width, im.height);
  return !up && k >= 1 ? im : scalePic(im, im.width * k, im.height * k);
}
// Ảnh kín (không có chỗ trong suốt) lưu JPEG mức cao nhất: mắt không phân biệt được, nhẹ hơn PNG vài lần. Có chỗ trong suốt thì vẫn PNG
function isSolid(c) {
  let s = scalePic(c, Math.min(400, c.width), Math.min(400, c.height)),
    d = ctx(s).getImageData(0, 0, s.width, s.height).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return false;
  return true;
}
const packPic = (c) => (isSolid(c) ? c.toDataURL("image/jpeg", 1) : c.toDataURL());
// Như trên nhưng nén ở luồng phụ, giao diện không bị khựng
async function packLater(c) {
  let b = await new Promise((r) => (isSolid(c) ? c.toBlob(r, "image/jpeg", 1) : c.toBlob(r)));
  if (!b) throw Error("Không đủ bộ nhớ cho ảnh");
  return new Promise((ok, no) => {
    let f = new FileReader();
    f.onload = () => ok(f.result);
    f.onerror = () => no(Error("Không đủ bộ nhớ cho ảnh"));
    f.readAsDataURL(b);
  });
}
// Ảnh nhỏ của một lớp, dùng chung kho nhớ trong app.js
const thumbInto = (im, l) => thumbOn(im, l.src);
function result(p, title, c) {
  let src = packPic(c);
  if (src.length < 10) throw Error("Không đủ bộ nhớ cho ảnh");
  layer(p, title, src);
}
const buttons = (el, ...args) => args.forEach(([t, f]) => el.append(btn(t, f)));
function popup(title, html) {
  modal.innerHTML =
    '<div class="stack"><div class="row"><h2 class="fill"></h2><button onclick="modal.close()">✕</button></div>' +
    html +
    "</div>";
  modal.querySelector("h2").textContent = title;
  if (!modal.open) modal.showModal();
}
function library() {
  popup(
    "Dự án",
    '<p>Lưu bản .lumi để giữ ảnh và các lớp. Bản mở mới sẽ thay dự án đang xem.</p><button onclick="modal.close();saveProject()">Lưu bản hiện tại</button><button onclick="modal.close();project.click()">Mở tệp .lumi</button><button id="newProject">Tạo dự án mới</button><div class="stack" id="shelf"></div>',
  );
  $("newProject").onclick = () => {
    if (
      !busy &&
      (!photos.length || confirm("Đóng dự án hiện tại? Hãy lưu trước nếu cần."))
    ) {
      photos = [];
      selection.clear();
      anchor = 0;
      show(0);
      modal.close();
      pick.click();
    }
  };
  if (location.protocol === "http:") {
    let s = $("shelf");
    s.append(
      btn("Lưu vào thư viện trên máy", async () => {
        if (!check()) return;
        let name = prompt("Tên dự án");
        if (!name) return;
        let r = await fetch("projects", {
          method: "POST",
          body: JSON.stringify({ name, photos, index }),
        });
        if (r.ok) library();
        else alert("Lưu thất bại");
      }),
    );
    fetch("projects")
      .then((r) => r.json())
      .then((arr) =>
        arr.forEach((a) =>
          s.append(
            btn(a.name, async () => {
              if (
                !busy &&
                (!photos.length || confirm("Thay dự án hiện tại?"))
              ) {
                let r = await fetch("projects/" + a.id);
                if (!r.ok) return;
                let dt = new DataTransfer();
                dt.items.add(new File([await r.blob()], "saved.lumi"));
                project.files = dt.files;
                project.onchange();
                modal.close();
              }
            }),
          ),
        ),
      );
  }
}
async function addFile(f) {
  if (/\.psd$/i.test(f.name)) {
    let doc = PSD.readPsd(await f.arrayBuffer());
    if (!doc.canvas) throw Error("Thiếu ảnh tổng hợp PSD");
    let p = photo(f.name, doc.canvas.toDataURL());
    for (let l of doc.children || [])
      if (l.canvas) {
        let c = make(doc.width, doc.height);
        ctx(c).drawImage(l.canvas, l.left, l.top);
        p.layers.push({
          src: c.toDataURL(),
          title: l.name || "PSD",
          partial: true,
          hidden: l.hidden,
          alpha: l.opacity ?? 1,
        });
      }
    return p;
  }
  if (/\.(arw|cr[23]|dng|nef|raf|rw2|orf)$/i.test(f.name)) return photo(f.name, await readRaw(f));
  if (!/^image\/(png|jpeg|webp)$/.test(f.type))
    throw Error("Định dạng không hỗ trợ");
  let src = await read(f);
  await decode(src);
  return photo(f.name, src);
}
function add(files) {
  run(async () => {
    let start = photos.length,
      errors = [];
    for (let f of files) {
      try {
        photos.push(await addFile(f));
      } catch (e) {
        errors.push(f.name + " • " + e.message);
      }
    }
    if (photos.length > start) {
      selection.clear();
      await show(start);
    }
    if (errors.length) msg(errors[0]);
  });
}
const historyMap = new WeakMap();
function hist(p) {
  if (!historyMap.has(p)) historyMap.set(p, [[], []]);
  return historyMap.get(p);
}
function snapshot(p) {
  return {
    layers: p.layers.map((l) => ({ ...l })),
    pos: p.pos,
    tune: [...p.tune],
  };
}
function remember(p) {
  let [u, r] = hist(p);
  u.push(snapshot(p));
  if (u.length > 20) u.shift();
  r.length = 0;
}
function backStep(step) {
  if (!check()) return;
  let p = current(),
    h = hist(p),
    i = step < 0 ? 0 : 1;
  if (!h[i].length) return msg("Không còn thao tác");
  h[1 - i].push(snapshot(p));
  Object.assign(p, h[i].pop());
  show(index);
}
async function flatten(p) {
  let a = await decode(topLayer(p).src),
    c = make(a.width, a.height),
    g = ctx(c),
    start = p.pos;
  while (
    start > 0 &&
    (p.layers[start].hidden ||
      p.layers[start].alpha < 1 ||
      p.layers[start].partial)
  )
    start--;
  for (let k = start; k <= p.pos; k++) {
    let l = p.layers[k];
    if (l.hidden) continue;
    g.globalAlpha = l.alpha ?? 1;
    drawFit(g, k === p.pos ? a : await decode(l.src), c.width, c.height);
  }
  g.globalAlpha = 1;
  return c;
}
function renderList() {
  dropViews();
  anchor = Math.min(anchor, Math.max(0, photos.length - 1));
  strip.replaceChildren();
  layers.replaceChildren();
  stackBar.replaceChildren();
  updateRun();
  count.textContent = selection.size
    ? "Đã chọn " + selection.size + "/" + photos.length
    : photos.length + " ảnh";
  $("dropSel").hidden = !selection.size;
  photos.forEach((p, i) => {
    let b = btn(
        "",
        (e) => {
          if (e.shiftKey) {
            for (let j = Math.min(anchor, i); j <= Math.max(anchor, i); j++)
              selection.add(photos[j]);
            renderList();
          } else if (e.ctrlKey || e.metaKey) {
            selection.has(p) ? selection.delete(p) : selection.add(p);
            anchor = i;
            renderList();
          } else if (!busy || queueActive) {
            anchor = i;
            show(i);
          }
        },
        i === index,
      ),
      im = new Image();
    thumbInto(im, topLayer(p));
    b.classList.toggle("chosen", selection.has(p));
    b.title = p.name + (p.layers.length > 1 ? " • " + (p.layers.length - 1) + " lớp kết quả" : " • Chưa chỉnh") + " • Ctrl hoặc Shift để chọn nhiều";
    b.append(im);
    if (p.layers.length > 1) b.append(Object.assign(document.createElement("i"), { className: "n", textContent: p.layers.length - 1 }));
    strip.append(b);
  });
  let p = current();
  if (!p) return;
  strip.children[index]?.scrollIntoView({
    block: "nearest",
    inline: "nearest",
  });
  p.layers.forEach((l, i) => {
    let row = document.createElement("div");
    row.className = "row";
    let b = btn(
      l.title,
      () => {
        if (!busy) {
          p.pos = i;
          p.tune = zero();
          show(index);
        }
      },
      i === p.pos,
    );
    b.classList.add("fill");
    row.append(
      btn(l.hidden ? "○" : "◉", () => {
        if (!busy) {
          remember(p);
          l.hidden = !l.hidden;
          show(index);
        }
      }),
      b,
    );
    layers.prepend(row);
  });
  let l = topLayer(p);
  stackBar.innerHTML =
    "<label>Độ đục · " +
    Math.round((l.alpha ?? 1) * 100) +
    '%<input id="alpha" type="range" value="' +
    Math.round((l.alpha ?? 1) * 100) +
    '"></label>';
  $("alpha").onchange = (e) => {
    if (!busy) {
      remember(p);
      l.alpha = e.target.value / 100;
      show(index);
    }
  };
  stackBar.append(
    Object.assign(btn("Nhập lớp", mergeLayers), {
      title: "Gộp các lớp từ dưới lên đến lớp đang xem thành một. Ảnh gốc, lớp ẩn và lớp phía trên được giữ lại. Ctrl Z để hoàn tác.",
    }),
  );
}
// Gộp mọi lớp đang hiện từ lớp 1 đến lớp đang xem, đúng như hình trên màn hình
function mergeLayers() {
  if (!check()) return;
  let p = current(),
    end = p.pos,
    part = p.layers.slice(1, end + 1);
  if (part.filter((l) => !l.hidden).length + (p.tune.some(Boolean) || gradeOn(p) || skinOn(p) ? 1 : 0) < 2)
    return msg("Cần ít nhất hai lớp đang hiện, tính đến lớp đang xem");
  run(async () => {
    let c = await full(p),
      src = packPic(c);
    if (src.length < 10) throw Error("Không đủ bộ nhớ cho ảnh");
    remember(p);
    let hidden = part.filter((l) => l.hidden);
    p.layers.splice(1, end, ...hidden, { title: "Lớp đã nhập", src });
    p.pos = hidden.length + 1;
    p.tune = zero();
    p.grade = undefined;
    p.retouch = undefined;
    await show(index);
    msg("Đã nhập " + (part.length - hidden.length) + " lớp thành một");
  });
}
function dropSelect() {
  selection = new Set();
  renderList();
  if (group === "bo") panel();
}
function selectSet() {
  selection = selection.size ? new Set() : new Set(photos);
  renderList();
}
function operate(title, fn, all = false) {
  if (!check()) return;
  run(async () => {
    for (let p of all ? targets() : [current()]) {
      let c = await fn(await full(p), p);
      if (c) result(p, title, c);
    }
    await show(index);
  });
}
function leavePair() {
  side = false;
  area.classList.remove("pair");
}
function pairView() {
  if (!check()) return;
  let next = !side;
  leavePair();
  compareMode(false);
  if (next) {
    side = true;
    level = 0;
    area.classList.add("pair");
    original.hidden = false;
    mask.hidden = true;
    zoom = Math.min(
      0.49,
      ((area.clientWidth - 42) /
        2 /
        out.width /
        (parseFloat(frame.style.width) / out.width)) *
        zoom,
    );
    size();
  } else zoomBy(0);
}
function nativeView() {
  zoomTo(1);
}
function pairExport() {
  if (!check()) return;
  run(async () => {
    let c = await full(current()),
      a = await decode(current().layers[0].src),
      z = make(c.width * 2, c.height);
    drawFit(ctx(z), a, c.width, c.height);
    ctx(z).drawImage(c, c.width, 0);
    z.toBlob((b) => download(b, "Synhon-Truoc-Sau.jpg"), "image/jpeg", 0.96);
  });
}
async function psdFile() {
  let p = current(),
    c = await full(p),
    children = [];
  for (let [i, l] of p.layers.entries()) {
    children.push({
      name: l.title,
      opacity: l.alpha ?? 1,
      hidden: l.hidden || i > p.pos,
      canvas: fitImage(await decode(l.src), c.width, c.height),
    });
  }
  if (p.tune.some(Boolean)) children.push({ name: "Điều chỉnh", canvas: c });
  return new Blob([
    PSD.writePsd({ width: c.width, height: c.height, canvas: c, children }),
  ]);
}
function psdOut(open = false) {
  if (!check()) return;
  run(async () => {
    let b = await psdFile();
    if (open && location.protocol === "http:") {
      let r = await fetch("photoshop", { method: "POST", body: b });
      if (r.ok) return msg("Đã gửi PSD tới Photoshop");
      msg("Không tìm thấy Photoshop. Đang tải PSD.");
    }
    download(b, "Synhon.psd");
  });
}
function cropStart() {
  if (!check()) return;
  popup(
    "Cắt ảnh",
    '<p>Kéo một hình chữ nhật trên ảnh để chọn khung.</p><canvas id="cropView"></canvas><select id="ratio"><option value="0">Tự do</option><option value="1">1:1</option><option value=".8">4:5</option><option value="1.5">3:2</option><option value="1.77778">16:9</option><option value=".5625">9:16</option></select><button id="cut" class="gold">Cắt thành lớp mới</button>',
  );
  let c = $("cropView"),
    r,
    pt;
  c.width = out.width;
  c.height = out.height;
  c.style.maxHeight = "none";
  c.style.cursor = "crosshair";
  let g = ctx(c);
  g.drawImage(out, 0, 0);
  let xy = (e) => [
    Math.min(1, Math.max(0, e.offsetX / c.clientWidth)),
    Math.min(1, Math.max(0, e.offsetY / c.clientHeight)),
  ];
  c.onpointerdown = (e) => {
    pt = xy(e);
    c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = (e) => {
    if (!pt) return;
    let [x, y] = xy(e),
      w = Math.abs(x - pt[0]),
      h = Math.abs(y - pt[1]),
      k = (+$("ratio").value * c.height) / c.width;
    if (k) {
      w = Math.min(w, h * k);
      h = w / k;
    }
    r = [Math.min(pt[0], x), Math.min(pt[1], y), w, h];
    g.drawImage(out, 0, 0);
    g.fillStyle = "#0009";
    g.fillRect(0, 0, c.width, c.height);
    let t = r.map((n, i) => n * (i % 2 ? c.height : c.width));
    if (w * h) g.drawImage(out, ...t, ...t);
  };
  c.onpointerup = () => (pt = null);
  $("cut").onclick = () => {
    if (!r || r[2] * r[3] < 0.0001) return;
    modal.close();
    operate("Cắt ảnh", (im) => {
      let z = make(im.width * r[2], im.height * r[3]);
      ctx(z).drawImage(im, -r[0] * im.width, -r[1] * im.height);
      return z;
    });
  };
}
window.addEventListener("keydown", (e) => {
  if (
    e.target.matches("input,textarea,select") ||
    modal.open ||
    config.open ||
    saveBox.open
  )
    return;
  if (e.ctrlKey && e.key.toLowerCase() === "z") {
    e.preventDefault();
    backStep(e.shiftKey ? 1 : -1);
  }
  if (["[", "]"].includes(e.key)) {
    brushSize = Math.min(
      160,
      Math.max(4, brushSize + (e.key === "[" ? -4 : 4)),
    );
    if ($("radius")) $("radius").value = brushSize;
  }
});
if (location.protocol === "http:")
  setInterval(() => fetch("ping").catch(() => {}), 30000);
