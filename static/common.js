const hosted = false;
const blocked = new Set();
const modeNames = { practice: "Ôn tập", random: "Trộn đề", exam: "Thi thử" };

function duration(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h
    ? [h, m, s].map((v) => String(v).padStart(2, "0")).join(":")
    : [m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function formatQuestion() {
  if (typeof renderMathInElement === "function") {
    try {
      renderMathInElement(document.querySelector("article") || document.body);
    } catch (_) {}
  }
  if (typeof hljs !== "undefined" && hljs.highlightAll) {
    try {
      document.querySelectorAll("pre.source code").forEach((el) => hljs.highlightElement(el));
    } catch (_) {}
  }
}

function applySavedTheme() {
  const dark = userStore.theme === "dark";
  document.documentElement.classList.toggle("dark", dark);
}

function themeSwitch() {
  const isDark = document.documentElement.classList.toggle("dark");
  userStore.theme = isDark ? "dark" : "light";
}

function installApp() {
  pop(
    "Phiên bản Offline",
    `<p>Bạn đang dùng <b>QuizLab bản offline</b>. Toàn bộ dữ liệu đề thi được nạp cục bộ từ <code>sets_data.js</code> / <code>sets.json</code> và tiến độ làm bài lưu trên trình duyệt của bạn (<code>localStorage</code>).</p>
     <button class="wide primary" onclick="modal.close()">Đã hiểu</button>`
  );
}

function passwordBox() {
  pop(
    "Đổi mật khẩu",
    `<p class="muted">Phiên bản offline chạy hoàn toàn trên máy, không cần đăng nhập hay mật khẩu.</p>
     <button class="wide primary" onclick="modal.close()">Đóng</button>`
  );
}

function openSettings() {
  const isDark = document.documentElement.classList.contains("dark");
  pop(
    "Cài đặt · Offline",
    `<p><b>${esc(typeof username !== "undefined" ? username : "local")}</b> · <span class="muted">Chế độ offline</span></p>
     <button class="wide" onclick="themeSwitch();this.textContent=document.documentElement.classList.contains('dark')?'Dùng chế độ sáng':'Dùng chế độ tối'">${isDark ? "Dùng chế độ sáng" : "Dùng chế độ tối"}</button>
     <button class="wide" onclick="exportProgress()">Sao lưu tiến độ (JSON)</button>
     <button class="wide" onclick="clearAllProgress()">Xóa toàn bộ tiến độ làm bài</button>
     <button class="wide primary" onclick="modal.close()">Đóng</button>`
  );
}

function exportProgress() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(prefix)) data[k] = localStorage.getItem(k);
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "quizlab-progress.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function clearAllProgress() {
  if (!confirm("Xóa toàn bộ tiến độ, lịch sử và đề đã ghim trên trình duyệt này?")) return;
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(prefix)) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
  modal.close();
  if (typeof home === "function") home();
}

window.addEventListener("DOMContentLoaded", () => {
  applySavedTheme();
  const navButtons = Array.from(document.querySelectorAll("header nav button"));
  const settingsBtn = navButtons.find((b) => b.textContent.includes("Cài đặt"));
  if (settingsBtn) settingsBtn.onclick = openSettings;
  const exitBtn = navButtons.find((b) => b.textContent.includes("Đăng xuất"));
  if (exitBtn) exitBtn.hidden = true;
});
