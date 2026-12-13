// آدرس سرور ماینکرفت را اینجا وارد کن؛ مثال: play.example.com
const SERVER_IP = "vexopvp.tgmc.ir";
const API_URL = `https://api.mcsrvstat.us/3/${encodeURIComponent(SERVER_IP)}`;

const $ = (id) => document.getElementById(id);
const addressEl = $("serverAddress");
const statusText = $("statusText");
const statusDot = $("statusDot");

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

async function copyServerIp() {
  if (!SERVER_IP || SERVER_IP === "YOUR_SERVER_IP") {
    showToast("اول آدرس سرور را در فایل script.js تنظیم کن.");
    return;
  }
  try {
    await navigator.clipboard.writeText(SERVER_IP);
    showToast("آدرس سرور کپی شد!");
  } catch {
    showToast("کپی خودکار در این مرورگر در دسترس نیست.");
  }
}

$("copyIp").addEventListener("click", copyServerIp);
$("copyIpBottom").addEventListener("click", copyServerIp);
$("menuToggle").addEventListener("click", () => $("nav").classList.toggle("open"));
document.querySelectorAll("#nav a").forEach(a => a.addEventListener("click", () => $("nav").classList.remove("open")));

async function updateServerStatus() {
  if (!SERVER_IP || SERVER_IP === "YOUR_SERVER_IP") {
    addressEl.textContent = "YOUR_SERVER_IP";
    statusText.textContent = "آدرس سرور را تنظیم کن";
    $("serverState").textContent = "تنظیم نشده";
    $("playerCount").textContent = "—";
    statusDot.style.background = "#ffbf3f";
    return;
  }

  addressEl.textContent = SERVER_IP;
  try {
    const response = await fetch(API_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("Status API unavailable");
    const data = await response.json();

    if (data.online) {
      $("serverState").textContent = "آنلاین";
      $("playerCount").textContent = `${data.players?.online ?? 0} / ${data.players?.max ?? "?"}`;
      statusText.textContent = "سرور آنلاین است";
      statusDot.style.background = "#9cff35";
      statusDot.style.boxShadow = "0 0 10px #9cff35";
    } else {
      $("serverState").textContent = "آفلاین";
      $("playerCount").textContent = "0";
      statusText.textContent = "سرور در دسترس نیست";
      statusDot.style.background = "#ff5555";
      statusDot.style.boxShadow = "0 0 10px #ff5555";
    }
  } catch {
    $("serverState").textContent = "نامشخص";
    $("playerCount").textContent = "—";
    statusText.textContent = "بررسی وضعیت ناموفق بود";
    statusDot.style.background = "#ffbf3f";
    statusDot.style.boxShadow = "0 0 10px #ffbf3f";
  }
}

updateServerStatus();
setInterval(updateServerStatus, 60000);
