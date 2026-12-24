// VEXOPVP live server monitor + rank checkout
const SERVER_IP = "vexopvp.tgmc.ir";
const SERVER_VERSION = "1.21.11";
const API_URL = "https://api.mcsrvstat.us/3/" + encodeURIComponent(SERVER_IP);
const DARAMET_URL = "https://daramet.com/opop9090";
const $ = (id) => document.getElementById(id);

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;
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

$("copyIp")?.addEventListener("click", copyServerIp);
$("copyIpBottom")?.addEventListener("click", copyServerIp);
$("menuToggle")?.addEventListener("click", () => $("nav")?.classList.toggle("open"));
document.querySelectorAll("#nav a").forEach(a => a.addEventListener("click", () => $("nav")?.classList.remove("open")));

function setStatus(kind, label, detail) {
  ["statusDot", "largeStatusDot"].forEach(id => {
    const el = $(id);
    if (el) el.className = "status-dot " + kind;
  });
  if ($("statusText")) $("statusText").textContent = detail;
  if ($("largeStatus")) $("largeStatus").textContent = label;
  if ($("serverState")) {
    $("serverState").textContent = label;
    $("serverState").style.color = kind === "online" ? "#9cff35" : kind === "offline" ? "#ff6666" : "#ffc04d";
  }
}

async function updateServerStatus() {
  if ($("serverAddress")) $("serverAddress").textContent = SERVER_IP;
  if ($("playerCount")) $("playerCount").textContent = "…";
  try {
    const response = await fetch(API_URL, {cache:"no-store"});
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    if (data.online === true) {
      const online = data.players?.online ?? 0;
      const max = data.players?.max;
      if ($("playerCount")) $("playerCount").textContent = max == null ? String(online) : online + " / " + max;
      setStatus("online", "آنلاین", "سرور در دسترس است");
    } else {
      if ($("playerCount")) $("playerCount").textContent = "0";
      setStatus("offline", "آفلاین", "سرور در دسترس نیست");
    }
  } catch (error) {
    if ($("playerCount")) $("playerCount").textContent = "—";
    setStatus("checking", "نامشخص", "بررسی وضعیت ناموفق بود");
    console.warn("VEXOPVP status check failed:", error);
  }
}
updateServerStatus();
window.setInterval(updateServerStatus, 30000);

const RANKS = {
  "LEGENDARY": {price:60000, title:"LEGENDARY"},
  "SPONSOR HERO": {price:300000, title:"SPONSOR HERO"},
  "MYTHIC": {price:150000, title:"MYTHIC"},
  "VEXO": {price:350000, title:"VEXO"}
};
function toman(value) {
  return new Intl.NumberFormat("fa-IR").format(value) + " تومان";
}

function setupRankStore() {
  const style = document.createElement("style");
  style.textContent =
    ".rank-price{display:block;color:#f1f7ed;font-size:12px;font-weight:800;margin:0 0 14px}" +
    ".vexo-buy-modal{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;padding:18px;background:#020503df;backdrop-filter:blur(9px)}" +
    ".vexo-buy-modal.open{display:flex}.vexo-buy-box{width:min(100%,460px);background:linear-gradient(145deg,#17251a,#090f0b);border:1px solid #40563e;border-radius:17px;padding:25px;box-shadow:0 25px 90px #000b;text-align:right}" +
    ".vexo-buy-box h2{margin:0 0 8px;color:#f4f8f3;font-size:23px}.vexo-buy-sub{color:#aab8ad;font-size:12px;margin:0 0 18px}" +
    ".vexo-buy-warning{border:1px solid #ff4545;background:#ff33331a;color:#ff6b6b;border-radius:10px;padding:15px;line-height:2;font-size:13px;font-weight:800}" +
    ".vexo-buy-warning strong{display:block;font-size:15px;margin-bottom:5px}.vexo-buy-price{margin:17px 0;color:#e9f1e7;font-size:13px}" +
    ".vexo-buy-actions{display:flex;gap:10px;margin-top:20px}.vexo-buy-actions button{flex:1;border:0;border-radius:8px;padding:12px;font:800 12px 'Vazirmatn';cursor:pointer}" +
    ".vexo-buy-continue{background:#9cff35;color:#10170b}.vexo-buy-cancel{background:#202b22;color:#e8eee8;border:1px solid #3a493c}" +
    "@media(max-width:420px){.vexo-buy-box{padding:20px}.vexo-buy-actions{flex-direction:column}}";
  document.head.appendChild(style);

  const modal = document.createElement("div");
  modal.id = "vexoBuyModal";
  modal.className = "vexo-buy-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.innerHTML =
    '<div class="vexo-buy-box" dir="rtl">' +
    '<h2>تأیید خرید رنک</h2><p class="vexo-buy-sub" id="vexoBuyRank"></p>' +
    '<div class="vexo-buy-warning"><strong>⚠️ هشدار مهم</strong>' +
    'هنگام دونیت، حتماً نام کاربری ماینکرفت خود را در قسمت توضیحات پرداخت بنویسید. ' +
    'اگر آیدی را وارد نکنید، ممکن است تحویل رنک شما با تأخیر مواجه شود.</div>' +
    '<div class="vexo-buy-price" id="vexoBuyPrice"></div>' +
    '<div class="vexo-buy-actions"><button type="button" class="vexo-buy-cancel" id="vexoBuyCancel">بازگشت</button>' +
    '<button type="button" class="vexo-buy-continue" id="vexoBuyContinue">تأیید و رفتن به دارمت ↗</button></div></div>';
  document.body.appendChild(modal);

  const closeModal = () => modal.classList.remove("open");
  modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
  $("vexoBuyCancel").addEventListener("click", closeModal);
  $("vexoBuyContinue").addEventListener("click", () => window.location.assign(DARAMET_URL));

  const cards = Array.from(document.querySelectorAll(".rank-card"));
  const sponsor = cards.find(card => card.querySelector('[data-rank="SPONSOR"]'));
  const hero = cards.find(card => card.querySelector('[data-rank="HERO"]'));
  if (sponsor) {
    const title = sponsor.querySelector("h3");
    const desc = sponsor.querySelector("p");
    const button = sponsor.querySelector(".rank-action");
    if (title) title.textContent = "SPONSOR HERO";
    if (desc) desc.textContent = "رنک اسپانسر هیرو";
    if (button) button.dataset.rank = "SPONSOR HERO";
    if (hero) hero.remove();
  }
  const grid = document.querySelector(".rank-grid");
  if (grid) grid.style.gridTemplateColumns = "repeat(4, minmax(0, 1fr))";

  document.querySelectorAll(".rank-action").forEach(button => {
    const rank = button.dataset.rank;
    const info = RANKS[rank];
    if (!info) return;
    const card = button.closest(".rank-card");
    if (card && !card.querySelector(".rank-price")) {
      const price = document.createElement("strong");
      price.className = "rank-price";
      price.textContent = toman(info.price);
      button.before(price);
    }
    button.textContent = "خرید رنک";
    button.addEventListener("click", () => {
      $("vexoBuyRank").textContent = "رنک انتخاب‌شده: " + info.title;
      $("vexoBuyPrice").textContent = "مبلغ پرداخت: " + toman(info.price);
      modal.classList.add("open");
    });
  });
  const note = document.querySelector(".rank-footnote");
  if (note) note.textContent = "پس از انتخاب رنک، هشدار پرداخت نمایش داده می‌شود و سپس به صفحه دونیت دارمت منتقل می‌شوید.";
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupRankStore);
else setupRankStore();
