"use strict";
const $ = (id) => document.getElementById(id),
  ctx = (c) => c.getContext("2d"),
  canvas = () => document.createElement("canvas");
const modes = [
    "Chỉnh màu",
    "Blend màu",
    "Hiệu ứng",
    "Chỉnh sửa AI",
    "Thay nền",
    "Chân dung",
    "Trang phục",
    "Phông trơn",
    "Concept",
    "Nâng cấp",
  ],
  icons = ["☷", "◐", "✧", "✦", "▧", "◎", "♢", "▣", "◈", "↗"];
const prompts = [
  "",
  "",
  "",
  "Xóa vật thể thừa và khôi phục chi tiết nền tự nhiên.",
  "Thay nền bằng khu vườn ngập nắng, khớp ánh sáng và bóng đổ.",
  "Làm mịn da nhẹ, giữ kết cấu da và nét mặt tự nhiên.",
  "Đổi trang phục thành bộ vest màu be thanh lịch.",
  "Tách chủ thể và thay bằng phông studio trơn màu kem.",
  "Tạo phong cách ảnh cưới điện ảnh, ánh chiều vàng dịu.",
  "Tăng độ rõ nét tự nhiên, giảm nhiễu, phục hồi chi tiết.",
];
const presets = {
  "Trong trẻo": [7, 4, 8, 0, 0, 0],
  "Nắng ấm": [5, 6, 13, 22, 0, 0],
  "Phim cũ": [4, -8, -22, 35, 0, 0],
  "Đơn sắc": [2, 15, -100, 0, 0, 0],
  Studio: [9, 8, -9, 5, 0, 0],
  "Chiều thu": [-4, 18, 9, 38, 0, 0],
  "Dịu nhẹ": [6, -12, -5, 8, 0, 0],
  "Tương phản": [-4, 27, 4, 0, 0, 0],
};
const zero = () => [0, 0, 0, 0, 0, 0],
  current = () => photos[index],
  topLayer = (p) => p.layers[p.pos];
let photos = [],
  index = 0,
  mode = 0,
  zoom = 1,
  brushSize = 36,
  erase = false,
  painting = false,
  marked = false,
  timer,
  revision = 0,
  busy = false;
function msg(s) {
  notice.textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => (notice.textContent = ""), 5200);
}
function check() {
  if (busy) {
    msg("Đang xử lý ảnh…");
    return false;
  }
  if (!current()) {
    msg("Hãy chọn ảnh trước");
    return false;
  }
  return true;
}
function run(fn) {
  if (busy) return;
  busy = true;
  Promise.resolve()
    .then(fn)
    .catch((e) => msg(e.message))
    .finally(() => (busy = false));
}
const read = (f) =>
  new Promise((res, rej) => {
    let r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(Error("Không đọc được tệp"));
    r.readAsDataURL(f);
  });
async function decode(src) {
  let im = new Image();
  im.src = src;
  await im.decode();
  return im;
}
function photo(name, src) {
  return { name, layers: [{ title: "Ảnh gốc", src }], pos: 0, tune: zero() };
}
pick.onchange = () => {
  add([...pick.files]);
  pick.value = "";
};
document.ondragover = (e) => e.preventDefault();
document.ondrop = (e) => {
  e.preventDefault();
  add([...e.dataTransfer.files]);
};
function btn(label, fn, active = false) {
  let b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  if (active) b.className = "active";
  return b;
}
// Bản xem của từng lớp: giải mã ở luồng nền, thu về 2200 px, nhớ vài ảnh gần nhất. Ảnh nhỏ thì nhớ hết
const VIEW = 2200, views = new Map(), viewing = new Map(), thumbs = new Map();
let seenPhotos, seenCount = 0;
// Bỏ các bản đã nhớ của ảnh không còn trong dự án
function dropViews() {
  if (seenPhotos === photos && photos.length >= seenCount) return void (seenCount = photos.length);
  seenPhotos = photos;
  seenCount = photos.length;
  const live = new Set(photos.flatMap((p) => p.layers.map((l) => l.src)));
  for (const m of [views, thumbs]) for (const k of m.keys()) if (!live.has(k)) m.delete(k);
}
async function viewMake(src) {
  let w, h, c;
  try {
    const u = Uint8Array.fromBase64(src.slice(src.indexOf(",") + 1)),
      blob = new Blob([u], { type: src.slice(5, src.indexOf(";")) }),
      url = URL.createObjectURL(blob),
      im = new Image();
    try {
      await new Promise((ok, no) => ((im.onload = ok), (im.onerror = no), (im.src = url)));
      [w, h] = [im.naturalWidth, im.naturalHeight];
    } finally {
      URL.revokeObjectURL(url);
    }
    const s = Math.min(1, VIEW / Math.max(w, h)),
      b = await createImageBitmap(blob, { resizeWidth: Math.max(1, Math.round(w * s)), resizeHeight: Math.max(1, Math.round(h * s)), resizeQuality: "high" });
    c = make(b.width, b.height);
    ctx(c).drawImage(b, 0, 0);
    b.close();
  } catch {
    const im = await decode(src);
    [w, h] = [im.width, im.height];
    c = scalePic(im, w * Math.min(1, VIEW / Math.max(w, h)), h * Math.min(1, VIEW / Math.max(w, h)));
  }
  thumbs.set(src, scalePic(c, (c.width * 180) / Math.min(c.width, c.height), (c.height * 180) / Math.min(c.width, c.height)).toDataURL("image/jpeg", 0.82));
  return { w, h, pic: c };
}
async function viewOf(src, keep = true) {
  let v = views.get(src);
  if (v) {
    views.delete(src);
    views.set(src, v);
    return v;
  }
  if (!viewing.has(src)) viewing.set(src, viewMake(src).finally(() => viewing.delete(src)));
  v = await viewing.get(src);
  if (keep || views.size < 12) {
    views.set(src, v);
    while (views.size > 14) views.delete(views.keys().next().value);
  }
  return v;
}
// Ảnh nhỏ ở hàng dưới: chỉ làm khi nhìn thấy, lần lượt từng ảnh
const thumbWait = [];
let thumbBusy = false;
const thumbEye = new IntersectionObserver(
  (list) => {
    for (const e of list) if (e.isIntersecting) { thumbEye.unobserve(e.target); thumbWait.push(e.target); }
    thumbRun();
  },
  { rootMargin: "0px 300px" },
);
async function thumbRun() {
  if (thumbBusy) return;
  thumbBusy = true;
  for (let im; (im = thumbWait.shift()); ) {
    if (!im.isConnected) continue;
    const src = im.full;
    try {
      if (!thumbs.has(src)) await viewOf(src, false);
      im.src = thumbs.get(src);
    } catch { im.src = src; }
  }
  thumbBusy = false;
}
function thumbOn(im, src) {
  if (thumbs.has(src)) return void (im.src = thumbs.get(src));
  im.full = src;
  thumbEye.observe(im);
}
// Lúc rảnh thì chuẩn bị sẵn ảnh kế bên để bấm sang là hiện ngay
let nearTimer;
function readyNear() {
  clearTimeout(nearTimer);
  nearTimer = setTimeout(async () => {
    const at = index;
    for (const p of [photos[at + 1], photos[at - 1]]) if (p && at === index && !busy) for (const src of new Set([topLayer(p).src, p.layers[0].src])) await viewOf(src).catch(() => {});
  }, 500);
}
async function show(i) {
  leavePair();
  let seq = ++revision;
  index = i;
  zoom = 1;
  compareMode(false);
  clearMask();
  let p = current();
  empty.hidden = !!p;
  frame.hidden = !p;
  fileName.textContent = p ? p.name : "Dự án mới";
  renderList();
  panel();
  if (!p) {
    level = 0;
    meta.textContent = "Ảnh gốc luôn được giữ lại";
    return;
  }
  const l = topLayer(p),
    plain = !l.hidden && !(l.alpha < 1) && !l.partial;
  let [a, b] = await Promise.all([
    plain ? viewOf(l.src) : flatten(p).then((c) => ({ w: c.width, h: c.height, pic: c })),
    viewOf(p.layers[0].src),
  ]);
  if (seq !== revision) return;
  actualWidth = a.w;
  let s = Math.min(1, VIEW / Math.max(a.w, a.h));
  for (let c of [out, original, mask, base]) {
    c.width = Math.max(1, Math.round(a.w * s));
    c.height = Math.max(1, Math.round(a.h * s));
  }
  ctx(base).drawImage(a.pic, 0, 0, out.width, out.height);
  drawFit(ctx(original), b.pic, out.width, out.height);
  meta.textContent =
    a.w + " × " + a.h + " px   •   " + topLayer(p).title;
  paint();
  size();
  readyNear();
}
const base = canvas();
// Thu phóng: level là mức thật (1 = 100%, một điểm ảnh ra một điểm màn hình), 0 là vừa khung. look là điểm đang ở giữa khung
const LEVELS = [0.125, 0.25, 0.33, 0.5, 0.66, 0.75, 1, 1.5, 2, 3, 4, 8, 16];
let level = 0,
  look = [0.5, 0.5];
const fitScale = () =>
    Math.max(
      0.001,
      Math.min(
        (area.offsetWidth - 40) / out.width,
        (area.offsetHeight - 40) / out.height,
      ),
    ),
  fitReal = () => (out.width * fitScale() * devicePixelRatio) / actualWidth;
function size() {
  if (level) zoom = level / fitReal();
  let s = fitScale() * zoom;
  frame.style.width = out.width * s + "px";
  frame.style.height = out.height * s + "px";
  fit.textContent =
    zoom === 1 ? "Vừa khung" : Math.round(fitReal() * zoom * 100) + "%";
  if (level) {
    let a = area.getBoundingClientRect(),
      f = frame.getBoundingClientRect();
    area.scrollLeft += f.left + look[0] * f.width - a.left - a.width / 2;
    area.scrollTop += f.top + look[1] * f.height - a.top - a.height / 2;
  }
}
// Vị trí trên ảnh (0 đến 1) ứng với một điểm màn hình, mặc định là giữa khung
function spot(x, y) {
  let a = area.getBoundingClientRect(),
    f = frame.getBoundingClientRect(),
    k = (n) => Math.min(1, Math.max(0, n));
  return [
    k(((x ?? a.left + a.width / 2) - f.left) / f.width),
    k(((y ?? a.top + a.height / 2) - f.top) / f.height),
  ];
}
// Phóng tới mức r, giữ nguyên điểm ảnh nằm dưới (x, y). Không đưa điểm thì giữ chỗ đang xem
function zoomTo(r, x, y) {
  if (!current()) return;
  if (side) {
    leavePair();
    zoom = 1;
    compareMode(false);
  }
  if (!r || Math.abs(r / fitReal() - 1) < 0.02) {
    level = 0;
    zoom = 1;
    return size();
  }
  if (x != null) {
    let p = spot(x, y),
      a = area.getBoundingClientRect(),
      k = r / fitReal(),
      w = out.width * fitScale() * k,
      h = out.height * fitScale() * k;
    look = [
      p[0] + (a.left + a.width / 2 - x) / w,
      p[1] + (a.top + a.height / 2 - y) / h,
    ];
  }
  level = r;
  size();
  look = spot();
}
// d > 0: mức lớn hơn kế tiếp, d < 0: mức nhỏ hơn, 0: vừa khung
function zoomBy(d) {
  if (!d) return zoomTo(0);
  let f = fitReal(),
    now = level || f,
    L = LEVELS.filter(
      (r) => r >= Math.min(f, 1) && Math.abs(r / f - 1) > 0.04,
    )
      .concat(f)
      .sort((a, b) => a - b),
    r =
      d > 0
        ? L.find((r) => r > now * 1.01)
        : L.reverse().find((r) => r < now * 0.99);
  if (r) zoomTo(r);
}
area.addEventListener("scroll", () => {
  if (level && !frame.hidden) look = spot();
});
window.onresize = () => size();
function compareMode(on) {
  original.hidden = split.hidden = !on;
  compare.classList.toggle("active", on);
  divider.oninput();
  mask.hidden = on || !$("region") || !$("region").checked;
  size();
}
divider.oninput = () =>
  (original.style.clipPath = "inset(0 " + (100 - divider.value) + "% 0 0)");
compare.onclick = () => {
  if (check()) leavePair();
  compareMode(original.hidden);
};
function adjust(c, img, t) {
  let g = ctx(c);
  g.clearRect(0, 0, c.width, c.height);
  g.save();
  g.filter =
    "brightness(" +
    (100 + t[0]) +
    "%) contrast(" +
    (100 + t[1]) +
    "%) saturate(" +
    (100 + t[2]) +
    "%) sepia(" +
    t[3] +
    "%) blur(" +
    (t[4] * c.width) / 1200 +
    "px)";
  g.drawImage(img, 0, 0, c.width, c.height);
  g.restore();
  if (t[5]) {
    let v = g.createRadialGradient(
      c.width / 2,
      c.height / 2,
      0,
      c.width / 2,
      c.height / 2,
      Math.hypot(c.width, c.height) / 2,
    );
    v.addColorStop(0.3, "transparent");
    v.addColorStop(1, "rgba(0,0,0," + t[5] / 100 + ")");
    g.fillStyle = v;
    g.fillRect(0, 0, c.width, c.height);
  }
}
function paint() {
  if (current()) adjust(out, base, current().tune);
  previewPresets();
}
async function full(p) {
  let img = await flatten(p),
    c = canvas();
  c.width = img.width;
  c.height = img.height;
  if (!p.tune.some(Boolean)) return img;
  adjust(c, img, p.tune);
  return c;
}
function layer(p, title, src) {
  remember(p);
  p.layers.push({ title, src });
  p.pos = p.layers.length - 1;
  p.tune = zero();
}
function removePhoto() {
  if (check() && confirm("Bỏ ảnh này khỏi dự án?")) {
    selection.clear();
    photos.splice(index, 1);
    show(Math.max(0, index - 1));
  }
}
function removeLayer() {
  if (!check()) return;
  let p = current();
  if (!p.pos) return msg("Luôn giữ lại ảnh gốc");
  remember(p);
  p.layers.splice(p.pos, 1);
  p.pos--;
  p.tune = zero();
  show(index);
}
function apply(all) {
  if (!check()) return;
  let v = [...current().tune];
  if (!v.some(Boolean))
    return msg("Chọn preset hoặc điều chỉnh thanh trượt trước");
  run(async () => {
    let list = all ? targets() : [current()];
    for (let p of list) {
      let c = await full({ ...p, tune: v });
      let src = c.toDataURL("image/png");
      if (src.length < 10) throw Error("Ảnh quá lớn");
      layer(p, "Màu • " + p.layers.length, src);
    }
    await show(index);
    msg("Đã tạo lớp mới cho " + list.length + " ảnh");
  });
}
function basicPanel() {
  heading.textContent = modes[mode];
  tools.replaceChildren();
  mask.hidden = true;
  [...nav.children].forEach((b, i) => b.classList.toggle("active", mode === i));
  if (mode < 3) {
    let t = current()?.tune || zero();
    if (mode === 1) {
      let grid = document.createElement("div");
      grid.className = "grid";
      for (let [name, v] of Object.entries(presets))
        grid.append(
          btn(
            name,
            () => {
              if (check()) {
                current().tune = [...v];
                paint();
                panel();
              }
            },
            String(t) === String(v),
          ),
        );
      tools.append(grid);
    }
    for (let i of mode === 2 ? [4, 5] : [0, 1, 2, 3]) {
      let l = document.createElement("label"),
        s = document.createElement("input");
      s.type = "range";
      s.min = i >= 3 ? 0 : -100;
      s.max = i === 4 ? 16 : 100;
      s.value = t[i];
      s.disabled = !current();
      l.innerHTML =
        '<div class="row"><span class="fill">' +
        ["Độ sáng", "Tương phản", "Bão hòa", "Sắc nâu", "Làm mờ", "Tối góc"][
          i
        ] +
        "</span><output>" +
        t[i] +
        "</output></div>";
      s.onpointerdown = () => {
        if (current()) remember(current());
      };
      s.oninput = () => {
        t[i] = +s.value;
        l.querySelector("output").value = s.value;
        paint();
      };
      l.append(s);
      tools.append(l);
    }
    let a = btn("Tạo lớp mới", () => apply(false));
    a.className = "gold";
    tools.append(
      a,
      btn("Áp dụng cho cả bộ ảnh", () => apply(true)),
      btn("Đặt lại điều chỉnh", () => {
        if (check()) {
          current().tune = zero();
          paint();
          panel();
        }
      }),
    );
  }
}
function download(blob, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function saveProject() {
  if (check())
    download(
      new Blob([JSON.stringify({ photos, index })]),
      "Synhon-" + Date.now() + ".synhon",
    );
}
project.onchange = () => {
  let f = project.files[0];
  project.value = "";
  if (!f) return;
  run(async () => {
    let d = JSON.parse(await f.text());
    if (!Array.isArray(d.photos) || !d.photos[d.index])
      throw Error("Dự án không hợp lệ");
    for (let p of d.photos) {
      if (
        !p.layers[p.pos] ||
        !Array.isArray(p.tune) ||
        p.tune.length !== 6 ||
        !p.tune.every(Number.isFinite)
      )
        throw Error("Dữ liệu sai");
      for (let l of p.layers) {
        if (!/^data:image\/(jpeg|png|webp);base64,/.test(l.src))
          throw Error("Sai định dạng");
        await decode(l.src);
      }
    }
    selection.clear();
    photos = d.photos;
    await show(d.index);
  });
};
function exportOpen() {
  if (check()) saveBox.showModal();
}
function emit(all) {
  saveBox.close();
  if (!check()) return;
  run(async () => {
    let ext = format.value.toLowerCase(),
      files = {},
      n = 0;
    if (all === 2 && !selection.size) throw Error("Chưa chọn ảnh");
    for (let p of all === 2 ? targets() : all ? photos : [current()]) {
      let c = await full(p);
      if (ext === "jpeg") {
        let g = ctx(c);
        g.globalCompositeOperation = "destination-over";
        g.fillStyle = "white";
        g.fillRect(0, 0, c.width, c.height);
      }
      let blob = await new Promise((r) => c.toBlob(r, "image/" + ext, 0.96));
      if (!blob) throw Error("Không thể xuất ảnh");
      let name =
        ++n +
        "-" +
        p.name.replace(/\.[^.]*$/, "").replace(/[^\p{L}\d _-]/gu, "_") +
        "-Synhon." +
        ext;
      if (!all) return download(blob, name);
      files[name] = new Uint8Array(await blob.arrayBuffer());
    }
    download(new Blob([fflate.zipSync(files, { level: 0 })]), "Synhon-Album.zip");
  });
}
window.onbeforeunload = (e) => {
  if (photos.length) {
    e.preventDefault();
    e.returnValue = true;
  }
};
