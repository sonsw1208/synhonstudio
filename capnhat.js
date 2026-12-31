"use strict";
// Synhon · Cập nhật tại chỗ: thấy tệp chương trình đổi thì hiện nút, bấm là nạp lại và mở tiếp dự án đang làm
let banUi = "", banNew = null, banGo = false;
async function banLook() {
  if (banGo) return; const v = await fetch("ban").then((r) => (r.ok ? r.json() : null)).catch(() => null); if (!v) return; banUi ||= v.ui; banNew = v.ui !== banUi || v.may ? v : null;
  const nav = document.querySelector("nav.top"); let b = $("banBtn"); if (!banNew) return b?.remove(); if (b || !nav) return;
  b = btn("Cập nhật", banRun); b.id = "banBtn"; b.className = "gold"; b.title = "App có bản sửa mới. Bấm để nạp ngay, không cần thoát app"; nav.prepend(b);
}
async function banRun() {
  if (busy || jobs.some((j) => j.status === "running" || j.status === "queued") || splitting.size || sceneBusy.size || fitBusy) return msg("Đang có ảnh chạy. Chờ xong rồi bấm Cập nhật");
  const live = lookLive(), own = live ? [lookNow.file, lookNow.dress, lookNow.scene] : [], lost = [...refs, ...styleRefs, ...syncRefs].some((f) => !own.includes(f));
  if ((lost || marked) && !confirm("Cập nhật xong bạn phải " + [lost && "chọn lại ảnh tham chiếu", marked && "tô lại vùng chọn"].filter(Boolean).join(" và ") + ". Cập nhật luôn?")) return;
  banGo = true; const b = $("banBtn"); b.disabled = true; b.textContent = "Đang cập nhật…";
  try {
    if (photos.length) { clearTimeout(saveTimer); while (saving) await wait(100); $("saved").textContent = ""; await autosave(); if (!/^Đã tự lưu/.test($("saved").textContent)) throw Error("Chưa tự lưu được dự án nên chưa cập nhật"); }
    const now = await (await fetch("ban")).json();
    if (now.may) {
      const r = await fetch("ban/khoi-dong", { method: "POST" }); if (!r.ok) throw Error((await r.json().catch(() => ({}))).error?.message || "Không khởi động lại được");
      for (let i = 0; ; i++) { await wait(300); const v = await fetch("ban", { signal: AbortSignal.timeout(2000) }).then((x) => x.json()).catch(() => null); if (v && v.pid !== now.pid) break; if (i > 60) throw Error("App chưa chạy lại được. Đóng Synhon rồi mở lại, dự án đã được tự lưu"); }
    }
    sessionStorage.synhonPhien = session; sessionStorage.synhonBack = JSON.stringify({ n: photos.length, mode, prompts: [...prompts], look: live?.id }); window.onbeforeunload = null; location.reload();
  } catch (e) { banGo = false; b.disabled = false; b.textContent = "Cập nhật"; msg(e.message); }
}
async function banBack() {
  const t = sessionStorage.synhonBack; if (!t) return; delete sessionStorage.synhonBack;
  try {
    const s = JSON.parse(t); if (s.n && !photos.length) { recoverSession({ id: session }); await wait(50); while (busy) await wait(100); }
    if (Number.isInteger(s.mode) && s.mode !== mode) go(s.mode);
    for (let i = 0; i < 30 && s.look && !collection.length; i++) await wait(100);
    const a = s.look && collection.find((x) => x.id === s.look); if (a) { activeLook = a; await useLook(); }
    s.prompts?.forEach((v, i) => { if (typeof v === "string") prompts[i] = v; }); panel(); msg("Đã cập nhật bản mới");
  } catch (e) { msg("Đã cập nhật. Mở lại dự án ở mục Bản tự lưu"); }
}
setTimeout(banBack, 300); banLook(); setInterval(banLook, 10000); addEventListener("focus", banLook);
