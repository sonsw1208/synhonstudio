"use strict";
let queueActive = false,
  controller,
  stopped = false,
  failed = [],
  choices = {},
  refs = [],
  styleRefs = [],
  syncRefs = [],
  quality = "high",
  res = "1024",
  finish = "0",
  keep = false,
  reqMode = 3;
const styles = {
  "Thể loại": "Cưới|Gia đình|Thời trang|Phóng sự|Chân dung",
  "Nâng cấp": "Khử nhiễu|Tăng nét tự nhiên|Phục hồi chi tiết",
  "Cân bằng trắng": "Trung tính|Ấm nhẹ|Lạnh nhẹ",
  "Phong cách": "Cưới Hàn trong trẻo|Studio sang trọng|Điện ảnh|Editorial",
  "Ánh sáng":
    "Butterfly|Rembrandt|Cửa sổ mềm|Ngược sáng viền|Flash CCD|Nắng chiều vàng",
  "Hiệu ứng Film": "Hạt phim mịn|Phim màu pastel|Phim đen trắng",
  "Phông nền": "Studio|Vườn hoa|Bãi biển|Đường phố",
  "Màu phông": "Xám|Kem|Trắng|Xanh pastel",
  "Dọn cảnh": "Xóa vật thể thừa|Làm sạch sàn|Gỡ dây điện",
  "Cứu sáng": "Cứu vùng tối|Phục hồi vùng sáng",
  "Sửa cảnh": "Chỉnh đường chân trời|Sắp xếp hoa|Làm phẳng rèm",
  Da: "Làm mịn tự nhiên|Đều màu da|Xóa mụn và vết",
  Tóc: "Gọn tóc con|Tóc búi thấp|Sóng nhẹ|Tóc thẳng",
  "Skin tone": "Hồng đào|Sáng trong|Sáng mềm|Nâu ấm",
  "Retouch mặt": "Giữ đặc điểm thật|Làm sáng mắt|Giảm quầng thâm",
  "Trang điểm": "Makeup theo mẫu|Tự nhiên|Cam đào|Hồng nhẹ",
  Body: "Chỉnh tư thế|Gọn eo nhẹ",
  "Kéo chân": "Nhẹ|Vừa",
  "Trang phục": "Giữ nguyên|Vest|Váy cưới|Áo dài",
  "Phom váy": "Váy chữ A|Đuôi cá|Công chúa",
  "Đuôi váy": "Trải tròn|Dài mềm",
  Voan: "Voan bay|Voan dài|Voan ngắn",
  "Chỉnh dáng": "Đứng thẳng|Dáng ngồi|Nắm tay|Theo ảnh mẫu",
  "Cỡ người": "Cận cảnh|Bán thân|Toàn thân",
  "Khung ảnh": "Giữ khung|Bố cục đối xứng|Quy tắc một phần ba",
};
const recipes = {
  "Cưới Hàn": {
    "Thể loại": "Cưới",
    "Phong cách": "Cưới Hàn trong trẻo",
    "Ánh sáng": "Cửa sổ mềm",
    Da: "Đều màu da",
  },
  "Studio xám": {
    "Phông nền": "Studio",
    "Màu phông": "Xám",
    "Ánh sáng": "Rembrandt",
  },
  "Biển xanh": {
    "Phông nền": "Bãi biển",
    "Cân bằng trắng": "Lạnh nhẹ",
    "Ánh sáng": "Nắng chiều vàng",
  },
};
function scriptsBox() {
  popup(
    "Kịch bản chỉnh ảnh",
    '<div id="savedStyles" class="grid"></div><div class="grid"><button id="resetStyle">Đặt lại</button><button id="saveStyle">Lưu thiết lập</button></div><div id="groups" class="grid"></div><button onclick="modal.close()" class="gold">Dùng kịch bản</button>',
  );
  let saved = JSON.parse(localStorage.lumiStyles || "{}");
  for (let [name, v] of Object.entries({ ...recipes, ...saved }))
    $("savedStyles").append(
      btn(name, () => {
        choices = { ...v };
        scriptsBox();
      }),
    );
  $("resetStyle").onclick = () => {
    choices = {};
    scriptsBox();
  };
  $("saveStyle").onclick = () => {
    let n = prompt("Tên thiết lập");
    if (n) {
      saved[n] = choices;
      localStorage.lumiStyles = JSON.stringify(saved);
      saveSettings();
      scriptsBox();
    }
  };
  for (let [k, opts] of Object.entries(styles)) {
    let label = document.createElement("label"),
      s = document.createElement("select");
    label.textContent = k;
    s.add(new Option("Mặc định", ""));
    for (let v of opts.split("|")) s.add(new Option(v, v));
    s.value = choices[k] || "";
    s.onchange = () => (choices[k] = s.value);
    label.append(s);
    $("groups").append(label);
  }
  modal.onclose = () => {
    if ($("scenario"))
      $("scenario").textContent = "Kịch bản · " + scenarioText();
    modal.onclose = null;
  };
}
function scenarioText() {
  return (
    Object.entries(choices)
      .filter(([k, v]) => v)
      .map(([k, v]) => k + " — " + v)
      .join(", ") || "Chưa chọn"
  );
}
const examples = {
  3: [
    "Phục chế ảnh cũ, xóa vết xước, phục hồi màu tự nhiên.",
    "Phân tích lỗi trong vùng chỉ định và tự sửa giải phẫu, chi tiết, ánh sáng.",
    "Dọn cảnh, bỏ người và đồ vật thừa trong nền.",
  ],
  4: [
    "Thay nền theo ảnh tham chiếu, giữ đúng chủ thể.",
    "Thay nền bằng studio sáng, tạo bóng tiếp xúc tự nhiên.",
  ],
  5: [
    "Đều màu da và xóa mụn, giữ lỗ chân lông.",
    "Trang điểm hồng đào theo ảnh mẫu.",
    "Làm gọn tóc con, tạo sóng mềm.",
  ],
  6: [
    "Chỉ ghép váy theo ảnh mẫu. Giữ nguyên dáng, người và nền.",
    "Thêm voan dài theo mẫu, giữ nguyên váy.",
    "Phục hồi chi tiết ren và nếp gấp tự nhiên.",
  ],
  7: ["Làm sạch phông trơn, xóa nếp nhăn và vết bẩn trên sàn."],
  8: [
    "Giữ nguyên người, trang phục, dáng và thay bối cảnh theo mẫu.",
    "Đổi bối cảnh, trang phục và dáng theo concept mẫu.",
  ],
  9: [
    "Đánh giá và phục hồi chi tiết tự nhiên, không đổi bối cảnh.",
    "Nâng cấp ảnh phong cách Hàn Quốc, giữ nguyên gương mặt.",
  ],
  10: [
    "Studio sáng trong. Đọc ánh sáng và váy, sửa ám vàng, cân sáng phông trơn, làm phẳng nếp váy.",
    "Decor cưới. Giữ bố cục, làm dày hoa, sắp xếp rèm, xử lý đạo cụ lỗi, giữ chất liệu váy.",
    "Lookbook thương mại. Tạo ánh sáng mềm, da sáng tự nhiên, màu decor tươi trong.",
  ],
  11: [
    "Relight với ánh sáng ngược nhẹ, bóng đổ hợp lý.",
    "Thêm cánh hoa bay theo chiều gió.",
    "Thêm sương sớm mỏng và nắng xuyên lá.",
  ],
};
modes.push("Ảnh cưới", "Hiệu ứng AI");
icons.push("♕", "✺");
prompts.push(examples[10][0], examples[11][0]);
function mainPanel() {
  basicPanel();
  if (mode === 1) {
    tools.insertAdjacentHTML(
      "afterbegin",
      '<label>Cân màu theo ảnh mẫu<input type="file" accept="image/*" onchange="matchColor(this.files[0])"></label>',
    );
    return;
  }
  if (mode === 2) {
    for (let n of ["Tuyết", "Cánh hoa", "Sương", "Nắng xiên"])
      tools.append(btn(n, () => atmosphere(n)));
    return;
  }
  if (mode < 3) return;
  tools.innerHTML =
    (mode === 7
      ? '<details open><summary>Làm sạch trên máy</summary>Phông<input type="range" value="85" id="wall"> Sàn<input type="range" value="75" id="floorAmt">Mịn chuyển sắc<input type="range" value="60" id="soft"><button onclick="smoothBg()">Làm sạch tự động</button></details>'
      : "") +
    (mode === 9
      ? '<p>Nội suy trên máy · cạnh dài</p><div class="grid"><button onclick="resizeLong(4096)">4K</button><button onclick="resizeLong(8192)">8K</button></div>'
      : "") +
    '<button id="scenario" onclick="scriptsBox()"></button><select id="recipes"></select><textarea placeholder="Yêu cầu chỉnh sửa" id="promptText"></textarea><label><input type="checkbox" id="region"> Chỉ chỉnh vùng tô</label><div id="brush" hidden><select id="shape"><option value="paint">Cọ</option><option value="lasso">Lasso</option><option value="rect">Chữ nhật</option></select>Cỡ cọ<input type="range" min="4" max="160" id="radius">Mềm mép<input type="range" value="3" max="40" id="feather"><div class="grid"><button id="rub">Tẩy</button><button onclick="undoMask()">Lùi nét</button><button onclick="clearMask()">Xóa vùng</button><button onclick="quick(\'face\')">Mặt</button><button onclick="chooseMask(\'skin\')">Màu da</button><button onclick="chooseMask(\'hair\')">Vùng tóc</button><button onclick="chooseMask(\'outfit\')">Quần áo</button><button onclick="chooseMask(\'bg\')">Nền</button><button onclick="invertMask()">Đảo vùng</button></div><button onclick="zoneCheck()" title="AI chỉ xem vùng đã tô, ghi ra lỗi và cách sửa. Ghi chú được dùng khi bạn chạy vùng này.">AI tìm lỗi trong vùng tô</button></div><label>Tham chiếu · tối đa 3<input multiple type="file" accept="image/png,image/jpeg,image/webp" id="ref"></label><details><summary>Ảnh gu và đồng bộ</summary><label>Gu màu · tối đa 3<input multiple type="file" accept="image/*" id="taste"></label><label>Đồng bộ · tối đa 4<input multiple type="file" accept="image/*" id="syncRef"></label></details><small id="refText"></small><div class="grid"><label>Độ phân giải AI<select id="resolution"><option value="1024">1K</option><option value="2048">2K</option><option value="4096">4K</option><option value="0">Tự động</option></select></label><label>Cỡ xuất<select id="finishSize"><option value="0">Cỡ gốc</option><option value="4096">4K</option><option value="8192">8K</option></select></label></div><label>Mức áp dụng<input type="range" value="100" id="strength"></label><label><input type="checkbox" id="faceKeep"> Ghép mặt gốc trên máy</label><label><input type="checkbox" id="lace"> Đọc và giữ chi tiết váy</label><button class="gold" onclick="aiRun([current()])">✦ Chỉnh ảnh này</button><button id="whole" onclick="aiRun(targets())"></button><button onclick="aiRun(photos.filter(p=>p.layers.length===1))">Chạy ảnh chưa làm</button><button id="retry" onclick="aiRun(failed.filter(p=>photos.includes(p)))">Chạy lại ảnh lỗi</button>';
  $("scenario").textContent = "Kịch bản · " + scenarioText();
  let sel = $("recipes");
  sel.add(new Option("Chọn gợi ý hoặc tự nhập", ""));
  examples[mode].forEach((t, i) =>
    sel.add(
      new Option(
        mode === 10
          ? ["Studio sáng trong", "Decor cưới", "Lookbook thương mại"][i]
          : t,
        t,
      ),
    ),
  );
  sel.onchange = () => {
    if (sel.value) $("promptText").value = prompts[mode] = sel.value;
  };
  $("promptText").value = prompts[mode];
  $("promptText").oninput = (e) => (prompts[mode] = e.target.value);
  $("region").checked = marked;
  $("region").onchange = () => {
    leavePair();
    compareMode(false);
    $("brush").hidden = mask.hidden = !$("region").checked;
  };
  $("region").onchange();
  $("radius").value = brushSize;
  $("radius").oninput = (e) => (brushSize = +e.target.value);
  erase = false;
  $("rub").onclick = (e) =>
    e.target.classList.toggle("active", (erase = !erase));
  $("resolution").value = res;
  $("resolution").onchange = (e) => (res = e.target.value);
  $("finishSize").value = finish;
  $("finishSize").onchange = (e) => (finish = e.target.value);
  $("faceKeep").checked = keep;
  $("faceKeep").onchange = (e) => (keep = e.target.checked);
  for (let [id, a, n] of [
    ["ref", refs, 3],
    ["taste", styleRefs, 3],
    ["syncRef", syncRefs, 4],
  ])
    $(id).onchange = (e) => {
      a.splice(0, a.length, ...[...e.target.files].slice(0, n));
      refInfo();
    };
  refInfo();
  updateRun();
}
function refInfo() {
  $("refText").textContent = [...refs, ...styleRefs, ...syncRefs]
    .map((f) => f.name)
    .join(", ");
  if ($("refText").textContent)
    $("refText").append(
      btn("Xóa ảnh mẫu", () => {
        refs = [];
        styleRefs = [];
        syncRefs = [];
        panel();
      }),
    );
  if (typeof refThumbs === "function") refThumbs();
}
function updateRun() {
  if ($("whole")) {
    $("whole").textContent =
      (selection.size ? "Chạy đã chọn" : "Chạy cả bộ") +
      " · " +
      targets().length +
      " ảnh";
    $("retry").hidden = !failed.length;
  }
}
function go(n) {
  if (busy && !queueActive) return;
  mode = n;
  refs = [];
  styleRefs = [];
  syncRefs = [];
  panel();
}
modes.forEach((n, i) => {
  let b = btn(n, () => go(i));
  b.innerHTML = "<b>" + icons[i] + "</b>" + n;
  nav.append(b);
});
mainPanel();
config.innerHTML =
  '<div class="stack"><h2>OpenLux</h2><p>Chỉ dùng khóa OpenLux cá nhân. Khóa ở trong bộ nhớ của phiên này. Tải danh sách chỉ gửi khóa đến api.openlux.ai. Chọn mô hình hỗ trợ chỉnh ảnh.</p><label>API token</label><input id="keyInput" type="password" autocomplete="off"><button id="loadModels">Tải mô hình theo khóa</button><label>Mô hình • /v1/images/edits</label><input id="modelId" value="gpt-image-2.6-flare" list="ids"><datalist id="ids"></datalist><select id="modelList" hidden></select><label>Chất lượng</label><select id="grade"><option>high</option><option>medium</option><option>low</option><option>auto</option></select><p id="apiStatus"></p><button class="gold" onclick="config.close()">Xong</button></div>';
async function request(route, body, signal) {
  let key = $("keyInput").value.trim();
  if (!key) throw Error("Nhập khóa OpenLux");
  let r = await fetch(
    location.protocol === "http:"
      ? "api/" + route
      : "https://api.openlux.ai/v1/" + route,
    {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + key,
        ...(typeof body === "string"
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body,
      signal,
      redirect: "error",
    },
  );
  let data = await r.json().catch(() => ({}));
  if (!r.ok)
    throw Error(
      "OpenLux " +
        r.status +
        " · " +
        String(
          data.error?.message || "Kiểm tra kết nối, khóa và mô hình",
        ).slice(0, 160),
    );
  return data.data;
}
$("loadModels").onclick = async () => {
  let s = $("apiStatus");
  s.textContent = "Đang kiểm tra…";
  try {
    let a = await request("models", null, AbortSignal.timeout(30000));
    let list = $("modelList");
    list.replaceChildren(new Option("Chọn mô hình từ danh sách", ""));
    $("ids").replaceChildren();
    for (let m of a) {
      list.add(new Option(m.id, m.id));
      $("ids").append(new Option(m.id, m.id));
    }
    list.hidden = false;
    list.onchange = () => {
      if (list.value) $("modelId").value = list.value;
    };
    s.textContent = a.length + " mô hình · chỉ chọn loại hỗ trợ images/edits";
  } catch (e) {
    s.textContent = e.message;
  }
};
const toBlob = (c, type = "image/png") =>
  new Promise((resolve, reject) =>
    (c.toBlob ? c : scalePic(c)).toBlob(
      (b) => (b ? resolve(b) : reject(Error("Không thể tạo ảnh"))),
      type,
      0.96,
    ),
  );
function cancelJob() {
  stopped = true;
  controller?.abort();
  if (advancedRunning)
    fetch("advanced/stop", { method: "POST" }).catch(() => {});
  if (engineRunning) fetch("engine/stop", { method: "POST" }).catch(() => {});
}
async function editOne(p, o) {
  let c = await full(p);
  if (o.pad) {
    let b = make(c.width * (1 + 2 * o.pad), c.height * (1 + 2 * o.pad)),
      q = ctx(b);
    q.fillStyle = "#ccc";
    q.fillRect(0, 0, b.width, b.height);
    let x = Math.floor((b.width - c.width) / 2),
      y = Math.floor((b.height - c.height) / 2);
    q.drawImage(c, x, y);
    o.mask = make(b.width, b.height);
    let m = ctx(o.mask);
    m.fillRect(0, 0, b.width, b.height);
    m.clearRect(x, y, c.width, c.height);
    c = b;
  }
  let im = limit(c, 4096),
    fd = new FormData();
  fd.append("model", o.model);
  fd.append("quality", o.grade);
  fd.append("prompt", o.prompt);
  fd.append("n", "1");
  if (o.model.includes("grok-imagine")) {
    fd.append("response_format", "b64_json");
  } else if (o.res) {
    let f = o.res / Math.max(im.width, im.height),
      unit = (n) => Math.max(16, Math.round((n * f) / 16) * 16);
    fd.append("size", unit(im.width) + "x" + unit(im.height));
  } else fd.append("size", "auto");
  fd.append("image", await toBlob(im, "image/jpeg"), "source.jpg");
  for (let [i, b] of o.samples.entries())
    fd.append("image", b, "ref" + i + ".jpg");
  if (o.mask) {
    let cut = make(im.width, im.height),
      q = ctx(cut);
    q.fillRect(0, 0, cut.width, cut.height);
    q.globalCompositeOperation = "destination-out";
    q.drawImage(o.mask, 0, 0, cut.width, cut.height);
    fd.append("mask", await toBlob(cut), "mask.png");
  }
  controller = new AbortController();
  let data = await request(
    "images/edits",
    fd,
    AbortSignal.any([controller.signal, AbortSignal.timeout(360000)]),
  );
  let src = data?.[0]?.b64_json;
  if (!src) throw Error("OpenLux không trả ảnh base64");
  let pic = await decode("data:image/png;base64," + src);
  if (/^seed/.test(o.post)) {
    let goal = o.finish || Math.min(8192, Math.max(c.width, c.height));
    if (Math.max(pic.width, pic.height) < goal) {
      let side = [2048, 4096, 8192].find((k) => k >= goal);
      pic = await advancedImage(o.post, pic, side, o.postRAM);
    }
  }
  if (o.real) {
    pic = await enhance(
      pic,
      o.finish || Math.min(8192, Math.max(c.width, c.height)),
    );
  }
  if (o.finish) c = limit(c, o.finish, true);
  let g = ctx(c),
    over = fitImage(pic, c.width, c.height);
  let info = "";
  if (o.keep) {
    try {
      if (!(await restore(over, p))) info = " · Không khớp mặt";
    } catch {
      info = " · Lỗi ghép mặt";
    }
  }
  if (o.mask) {
    let q = ctx(over);
    q.globalCompositeOperation = "destination-in";
    q.drawImage(o.mask, 0, 0, over.width, over.height);
  }
  g.globalAlpha = o.strength;
  g.drawImage(over, 0, 0);
  result(p, o.title + info, c);
}
function aiRun(list) {
  if (!check()) return;
  if (!list.length) return msg("Không có ảnh phù hợp");
  if (!$("keyInput").value.trim()) return config.showModal();
  let local = $("region").checked;
  if (local && (!marked || list.length !== 1 || list[0] !== current()))
    return msg("Tô vùng và chạy riêng ảnh đang xem");
  let n = list.length;
  if (
    !confirm(
      "Gửi " +
        n +
        " ảnh cùng " +
        (refs.length + styleRefs.length + syncRefs.length) +
        " ảnh mẫu đến OpenLux bằng khóa của bạn? Có thể phát sinh phí.",
    )
  )
    return;
  let o = {
    pad: mode === 12 ? +$("padSize").value : 0,
    title: modes[mode],
    mask: local ? softened(+$("feather").value) : null,
    res: +res,
    finish: +finish,
    real: $("postModel")?.value === "real",
    post: $("postModel")?.value,
    postRAM: seedOffload,
    keep,
    strength: +$("strength").value / 100,
    model: $("modelId").value.trim(),
    grade: $("grade").value,
    samples: [],
    prompt:
      "Chỉnh ảnh đầu tiên, giữ nhận dạng, tỷ lệ và mọi chi tiết không được yêu cầu thay đổi. " +
      prompts[mode] +
      ". " +
      scenarioText() +
      ". " +
      ($("lace").checked
        ? "Phân tích và giữ từng chi tiết ren, họa tiết, mép váy. "
        : "") +
      "Sau ảnh chính lần lượt là " +
      refs.length +
      " ảnh tham chiếu, " +
      styleRefs.length +
      " ảnh gu màu, " +
      syncRefs.length +
      " ảnh đồng bộ bối cảnh.",
  };
  if (mode === 14) o.prompt = prompts[mode];
  let samples = [...refs, ...styleRefs, ...syncRefs];
  run(async () => {
    queueActive = true;
    failed = [];
    stopped = false;
    job.hidden = false;
    let err = "",
      done = 0;
    try {
      for (let f of samples)
        o.samples.push(
          await toBlob(limit(await decode(await read(f)), 1536), "image/jpeg"),
        );
      for (let [i, p] of list.entries()) {
        if (stopped) break;
        progressText.textContent =
          "OpenLux · " + (i + 1) + "/" + n + " · " + p.name;
        try {
          await editOne(p, o);
          done++;
        } catch (e) {
          if (stopped) break;
          failed.push(p);
          err = e.message;
          if (/401|403/.test(err)) break;
        }
        if (p === current()) await show(index);
        else renderList();
      }
    } finally {
      job.hidden = true;
      queueActive = false;
      updateRun();
    }
    msg(
      (stopped ? "Đã dừng · " : "") + done + "/" + n + " ảnh hoàn tất. " + err,
    );
  });
}
