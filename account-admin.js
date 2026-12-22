
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

(() => {
  const cfg = window.VEXO_CONFIG || {};
  const $ = id => document.getElementById(id);

  if (!cfg.SUPABASE_URL || !cfg.SUPABASE_PUBLISHABLE_KEY) {
    console.error("VEXO Supabase config missing");
    return;
  }

  const sb = createClient(
    cfg.SUPABASE_URL,
    cfg.SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: true, autoRefreshToken: true } }
  );

  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = "account-admin.css";
  document.head.append(style);

  const bar = document.createElement("div");
  bar.className = "account-panel";
  bar.innerHTML = `
    <button id="vexoAccountBtn">ورود / ثبت‌نام</button>
    <span id="vexoRole" class="role-pill" hidden></span>
    <button id="vexoAdminBtn" hidden>پنل مدیریت</button>
    <button id="vexoSecurityBtn" hidden>امنیت من</button>
    <button id="vexoLogoutBtn" hidden>خروج</button>
  `;
  document.querySelector(".topbar .nav-cta")?.before(bar);

  const auth = document.createElement("div");
  auth.className = "vexo-auth";
  auth.innerHTML = `
    <div class="vexo-auth-card">
      <button class="close" id="authClose">بستن</button>
      <h2>حساب VEXOPVP</h2>
      <p class="muted">ثبت‌نام و ورود با شماره موبایل و رمز عبور؛ بدون پیامک.</p>

      <label>نام کاربری (فقط ثبت‌نام)</label>
      <input id="vUsername" maxlength="20"
        autocomplete="username" placeholder="MahdiarPvP">

      <label>شماره موبایل</label>
      <input id="vPhone" type="tel"
        autocomplete="tel" placeholder="09123456789">

      <label>رمز عبور</label>
      <input id="vPassword" type="password"
        autocomplete="current-password" placeholder="حداقل ۱۰ کاراکتر">

      <div class="auth-row">
        <button id="vSignup">ثبت‌نام</button>
        <button id="vLogin">ورود</button>
      </div>
      <p id="vAuthMsg" class="muted" aria-live="polite"></p>
    </div>
  `;
  document.body.append(auth);

  const security = document.createElement("div");
  security.className = "vexo-auth";
  security.innerHTML = `
    <div class="vexo-auth-card security-card">
      <button class="close" id="securityClose">بستن</button>
      <span class="security-kicker">VEXOPVP ACCOUNT SECURITY</span>
      <h2>امنیت حساب من</h2>
      <p id="securityIdentity" class="muted">اطلاعات حساب</p>
      <div class="security-section">
        <h3>تغییر رمز عبور</h3>
        <label for="securityNewPassword">رمز عبور جدید</label>
        <input id="securityNewPassword" type="password" autocomplete="new-password" minlength="10" placeholder="حداقل ۱۰ کاراکتر">
        <label for="securityConfirmPassword">تکرار رمز جدید</label>
        <input id="securityConfirmPassword" type="password" autocomplete="new-password" minlength="10" placeholder="تکرار رمز جدید">
        <button id="securitySavePassword" class="security-primary">ذخیره رمز جدید</button>
        <p class="muted">رمز عبور در دیتابیس پروفایل ذخیره نمی‌شود؛ Supabase Auth آن را به‌شکل امن مدیریت می‌کند.</p>
      </div>
      <div class="security-section">
        <h3>وضعیت امنیت</h3>
        <p class="security-good">● نشست حساب با Supabase Auth مدیریت می‌شود.</p>
        <p class="muted">پس از تغییر رمز، نشست فعلی به‌روزرسانی می‌شود. از رمز منحصربه‌فرد استفاده کن.</p>
      </div>
      <p id="securityMessage" class="muted" aria-live="polite"></p>
    </div>`;
  document.body.append(security);

  const admin = document.createElement("div");
  admin.className = "vexo-admin";
  admin.innerHTML = `
    <div class="vexo-admin-card">
      <button class="close" id="adminClose">بستن</button>
      <h2>VEXOPVP • Admin</h2>
      <p id="adminSummary" class="muted">در حال دریافت اطلاعات...</p>
      <div class="admin-row">
        <button id="adminRefresh">بروزرسانی</button>
      </div>
      <div id="adminUsers"></div>
      <h3>رویدادهای امنیتی</h3>
      <div id="adminLogs"></div>
    </div>
  `;
  document.body.append(admin);

  const msg = t => $("vAuthMsg").textContent = t;
  const open = () => auth.classList.add("open");
  const close = () => auth.classList.remove("open");

  $("vexoAccountBtn").onclick = open;
  $("authClose").onclick = close;
  $("adminClose").onclick = () => admin.classList.remove("open");
  $("vexoSecurityBtn").onclick = async () => {
    try {
      const p = await profile();
      if (!p || p.is_banned) throw Error("ابتدا وارد حساب معتبر شو.");
      $("securityIdentity").textContent = `${p.username} · ${String(p.role || "player").toUpperCase()}`;
      $("securityMessage").textContent = "";
      $("securityNewPassword").value = "";
      $("securityConfirmPassword").value = "";
      security.classList.add("open");
    } catch (e) { msg(e.message || "دریافت اطلاعات حساب ناموفق بود."); }
  };
  $("securityClose").onclick = () => security.classList.remove("open");
  $("securitySavePassword").onclick = async () => {
    const button = $("securitySavePassword");
    const next = $("securityNewPassword").value;
    const confirmNext = $("securityConfirmPassword").value;
    const out = $("securityMessage");
    try {
      button.disabled = true;
      if (next.length < 10 || !/[a-z]/.test(next) || !/[A-Z]/.test(next) || !/[0-9]/.test(next) || !/[!@#$%^&*()_+\\-=\\[\\]{};':"\\\\|<>?,./`~]/.test(next)) {
        throw Error("رمز باید حداقل ۱۰ کاراکتر و شامل حروف کوچک و بزرگ، عدد و نماد باشد.");
      }
      if (next !== confirmNext) throw Error("تکرار رمز با رمز جدید یکسان نیست.");
      const { data: { user }, error: userError } = await sb.auth.getUser();
      if (userError || !user) throw Error("نشست ورود معتبر نیست؛ دوباره وارد شو.");
      const { error } = await sb.auth.updateUser({ password: next });
      if (error) throw error;
      $("securityNewPassword").value = "";
      $("securityConfirmPassword").value = "";
      out.textContent = "رمز عبور با موفقیت تغییر کرد.";
    } catch (e) {
      out.textContent = e.message || "تغییر رمز انجام نشد.";
    } finally { button.disabled = false; }
  };

  function normalizePhone(value) {
    let p = String(value || "").replace(/[\s()-]/g, "");

    if (/^09\d{9}$/.test(p)) {
      p = "+98" + p.slice(1);
    }

    return p;
  }

  async function phoneAuth(action, data) {
    const response = await fetch(
      cfg.SUPABASE_URL + "/functions/v1/phone-auth",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": cfg.SUPABASE_PUBLISHABLE_KEY,
          "Authorization": "Bearer " + cfg.SUPABASE_PUBLISHABLE_KEY
        },
        body: JSON.stringify({ action, ...data })
      }
    );

    let result;
    try {
      result = await response.json();
    } catch {
      throw Error("پاسخ سرور قابل‌خواندن نیست. وضعیت تابع phone-auth را بررسی کن.");
    }

    if (!response.ok || !result?.success) {
      throw Error(result?.error || `عملیات ناموفق بود (HTTP ${response.status}).`);
    }

    return result;
  }

  async function profile() {
    const { data: { user }, error: userError } = await sb.auth.getUser();

    if (userError || !user) return null;

    const { data, error } = await sb
      .from("profiles")
      .select("id,username,phone,role,is_banned")
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  function updateProtectedContent(userProfile) {
    document.querySelectorAll("[data-auth-required]").forEach(el => {
      el.hidden = !userProfile || userProfile.is_banned;
      el.setAttribute("aria-hidden", String(!userProfile || userProfile.is_banned));
    });
  }

  window.VEXO_AUTH = {
    getProfile: profile,
    async requireUser() {
      const p = await profile();
      if (!p || p.is_banned) {
        open();
        throw new Error("برای مشاهده این بخش ابتدا وارد حساب شو.");
      }
      return p;
    }
  };

  async function refreshHeader() {
    try {
      const p = await profile();
      updateProtectedContent(p);

      $("vexoAccountBtn").textContent =
        p ? `حساب: ${p.username}` : "ورود / ثبت‌نام";

      $("vexoLogoutBtn").hidden = !p;
      $("vexoSecurityBtn").hidden = !p || p.is_banned;

      $("vexoRole").hidden =
        !p || !["dev", "owner"].includes(p.role);

      $("vexoRole").textContent =
        p?.role === "owner" ? "OWNER" :
        p?.role === "dev" ? "DEV" : "";

      $("vexoAdminBtn").hidden =
        !p || !["dev", "owner"].includes(p.role) || p.is_banned;

    } catch (e) {
      console.error("Profile error:", e);
    }
  }

  // REGISTER
  $("vSignup").onclick = async () => {
    const btn = $("vSignup");

    try {
      btn.disabled = true;

      const username = $("vUsername").value.trim();
      const phone = normalizePhone($("vPhone").value);
      const password = $("vPassword").value;

      if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
        throw Error("نام کاربری باید ۳ تا ۲۰ حرف انگلیسی، عدد یا _ باشد.");
      }

      if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
        throw Error("شماره موبایل معتبر نیست. مثال: 09123456789");
      }

      if (
        password.length < 10 ||
        !/[a-z]/.test(password) ||
        !/[A-Z]/.test(password) ||
        !/[0-9]/.test(password) ||
        !/[!@#$%^&*()_+\-=\[\]{};':"\\|<>?,./`~]/.test(password)
      ) {
        throw Error("رمز باید حداقل ۱۰ کاراکتر و شامل حرف کوچک، حرف بزرگ، عدد و نماد باشد.");
      }

      msg("در حال ثبت‌نام...");

      await phoneAuth("register", {
        username,
        phone,
        password
      });

      msg("ثبت‌نام موفق بود! حالا با شماره و رمزت وارد شو.");

    } catch (e) {
      msg(e.message || "ثبت‌نام ناموفق بود.");
    } finally {
      btn.disabled = false;
    }
  };

  // LOGIN
  $("vLogin").onclick = async () => {
    const btn = $("vLogin");

    try {
      btn.disabled = true;

      const phone = normalizePhone($("vPhone").value);
      const password = $("vPassword").value;

      if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
        throw Error("شماره موبایل معتبر نیست.");
      }

      if (!password) {
        throw Error("رمز عبور را وارد کن.");
      }

      msg("در حال ورود...");

      const result = await phoneAuth("login", {
        phone,
        password
      });

      const { error } = await sb.auth.setSession({
        access_token: result.access_token,
        refresh_token: result.refresh_token
      });

      if (error) throw error;

      const p = await profile();

      if (!p || p.is_banned) {
        await sb.auth.signOut();
        throw Error("حساب پیدا نشد یا مسدود شده است.");
      }

      await refreshHeader();

      msg("ورود موفق بود!");
      setTimeout(close, 700);

    } catch (e) {
      msg(e.message || "ورود ناموفق بود.");
    } finally {
      btn.disabled = false;
    }
  };

  // LOGOUT
  $("vexoLogoutBtn").onclick = async () => {
    await sb.auth.signOut();
    security.classList.remove("open");
    await refreshHeader();
    msg("از حساب خارج شدی.");
  };

  sb.auth.onAuthStateChange(() => {
    setTimeout(refreshHeader, 0);
  });

  refreshHeader();

  // ADMIN
  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  async function adminRequest(body) {
    const { data: { session } } = await sb.auth.getSession();

    if (!session) throw Error("ابتدا وارد حساب شو.");

    const response = await fetch(
      cfg.SUPABASE_URL + "/functions/v1/admin-users",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": cfg.SUPABASE_PUBLISHABLE_KEY,
          "Authorization": "Bearer " + session.access_token
        },
        body: JSON.stringify(body)
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw Error(result.error || "خطا در پنل مدیریت.");
    }

    return { result, session };
  }

  async function loadAdmin() {
    const { result: j, session } =
      await adminRequest({ action: "list" });

    $("adminSummary").textContent =
      `${j.users.length} حساب | نمایش حداکثر ۵۰۰ کاربر`;

    $("adminUsers").innerHTML =
      '<table><thead><tr><th>نام</th><th>شماره</th><th>نقش</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>' +
      j.users.map(u => `
        <tr>
          <td>${esc(u.username)}</td>
          <td>${esc(u.phone || "—")}</td>
          <td>${esc(u.role)}</td>
          <td>${u.is_banned ? "مسدود" : "فعال"}</td>
          <td>
            ${
              u.role === "owner" ||
              u.id === session.user.id ||
              (u.role === "dev" && u.id !== session.user.id)
                ? "—"
                : `<button data-user="${esc(u.id)}"
                    data-action="${u.is_banned ? "unban" : "ban"}">
                    ${u.is_banned ? "آنبن" : "بن"}
                  </button>`
            }
          </td>
        </tr>
      `).join("") +
      "</tbody></table>";

    $("adminLogs").innerHTML =
      "<pre>" +
      (j.logs || []).map(l =>
        `${new Date(l.created_at).toLocaleString("fa-IR")} | ${esc(l.event)} | ${esc(JSON.stringify(l.details))}`
      ).join("\n") +
      "</pre>";
  }

  $("vexoAdminBtn").onclick = async () => {
    admin.classList.add("open");

    try {
      await loadAdmin();
    } catch (e) {
      $("adminSummary").textContent = e.message;
    }
  };

  $("adminRefresh").onclick = () =>
    loadAdmin().catch(e => {
      $("adminSummary").textContent = e.message;
    });

  $("adminUsers").addEventListener("click", async e => {
    const b = e.target.closest("button[data-user]");
    if (!b) return;

    const action = b.dataset.action;

    if (!confirm(
      action === "ban"
        ? "این حساب مسدود شود؟"
        : "مسدودیت این حساب برداشته شود؟"
    )) return;

    try {
      await adminRequest({
        action,
        userId: b.dataset.user
      });

      await loadAdmin();
    } catch (err) {
      alert(err.message);
    }
  });
})();
