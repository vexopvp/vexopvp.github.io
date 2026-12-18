// VEXOPVP live server monitor
const SERVER_IP = "vexopvp.tgmc.ir";
const SERVER_VERSION = "1.21.11";
const API_URL = `https://api.mcsrvstat.us/3/${encodeURIComponent(SERVER_IP)}`;
const $ = (id) => document.getElementById(id);

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2300);
}

async function copyServerIp() {
  try {
    await navigator.clipboard.writeText(SERVER_IP);
    showToast("آدرس سرور کپی شد!");
  } catch {
    const field = document.createElement("textarea");
    field.value = SERVER_IP;
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    showToast(copied ? "آدرس سرور کپی شد!" : "کپی انجام نشد؛ IP را دستی کپی کن.");
  }
}

$("copyIp").addEventListener("click", copyServerIp);
$("copyIpBottom").addEventListener("click", copyServerIp);
$("menuToggle").addEventListener("click", () => $("nav").classList.toggle("open"));
document.querySelectorAll("#nav a").forEach(a => a.addEventListener("click", () => $("nav").classList.remove("open")));

function setStatus(kind, label, detail) {
  for (const id of ["statusDot", "largeStatusDot"]) {
    $(id).className = `status-dot ${kind}`;
  }
  $("statusText").textContent = detail;
  $("largeStatus").textContent = label;
  $("serverState").textContent = label;
  $("serverState").style.color = kind === "online" ? "#9cff35" : kind === "offline" ? "#ff6666" : "#ffc04d";
}

function updateClock() {
  $("lastUpdated").textContent = new Date().toLocaleTimeString("fa-IR", {hour:"2-digit", minute:"2-digit", second:"2-digit"});
}

async function updateServerStatus() {
  $("serverAddress").textContent = SERVER_IP;
  $("playerCount").textContent = "…";
  $("lastCheck").textContent = "در حال دریافت اطلاعات";
  try {
    const response = await fetch(API_URL, {cache:"no-store"});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    if (data.online === true) {
      const online = data.players?.online ?? 0;
      const max = data.players?.max;
      $("playerCount").textContent = max == null ? String(online) : `${online} / ${max}`;
      setStatus("online", "آنلاین", "سرور در دسترس است");
      $("lastCheck").textContent = "پاسخ موفق از سرور";
    } else {
      $("playerCount").textContent = "0";
      setStatus("offline", "آفلاین", "سرور در دسترس نیست");
      $("lastCheck").textContent = "سرور پاسخ آنلاین نداده است";
    }
  } catch (error) {
    $("playerCount").textContent = "—";
    setStatus("checking", "نامشخص", "بررسی وضعیت ناموفق بود");
    $("lastCheck").textContent = "خطا در اتصال به سرویس وضعیت";
    console.warn("VEXOPVP status check failed:", error);
  }
  updateClock();
}

updateServerStatus();
window.setInterval(updateServerStatus, 30000);


// Rank store buttons remain placeholders until checkout is configured.
document.querySelectorAll(".rank-action").forEach(button => {
  button.addEventListener("click", () => {
    showToast(`جزئیات و خرید رنک ${button.dataset.rank} به‌زودی فعال می‌شود.`);
  });
});
