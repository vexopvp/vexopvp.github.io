
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cfg = window.VEXO_CONFIG || {};
const $ = id => document.getElementById(id);

if (!cfg.SUPABASE_URL || !cfg.SUPABASE_PUBLISHABLE_KEY) {
  console.error("VEXO Supabase config missing");
} else {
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
    <button id="vexoLogoutBtn" hidden>خروج</button>
  `;
  document.querySelector(".topbar .nav-cta")?.before(bar);

  const auth = document.createElement("div");
  auth.className = "vexo-auth";
  auth.innerHTML = `
    <div class="vexo-auth-card">
      <button class="close" id="authClose">بستن</button>
      <h2>حساب VEXOPVP</h2>
      <p class="muted">ثبت‌نام و ورود با شماره موبایل و رمز عبور؛ بدون کد پیامکی.</p>

      <label>نام کاربری (فقط ثبت‌نام)</label>
      <input id="vUsername" maxlength="20" autocomplete="username" placeholder="مثلاً MahdiarPvP">

      <label>شماره موبایل</label>
      <input id="vPhone" type="tel" autocomplete="tel" placeholder="+98912xxxxxxx">

      <label>رمز عبور</label>
      <input id="vPassword" type="password" minlength="8" autocomplete="current-password" placeholder="حداقل ۸ کاراکتر">

      <div class="auth-row">
        <button id="vSignup">ثبت‌نام</button>
        <button id="vLogin">ورود</button>
      </div>
      <p id="vAuthMsg" class="muted" aria-live="polite"></p>
    </div>
  `;
  document.body.append(auth);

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

  const msg = t => { $("vAuthMsg").textContent = t; };
  const open = () => auth.classList.add("open");
  const close = () => auth.classList.remove("open");

  $("vexoAccountBtn").onclick = open;
  $("authClose").onclick = close;
  $("adminClose").onclick = () => admin.classList.remove("open");

  function normalizePhone(p) {
    return p.replace(/[\s()-]/g, "");
  }

  async function profile() {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;

    const { data, error } = await sb
      .from("profiles")
      .select("id,username,phone,role,is_banned")
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async function refreshHeader() {
    try {
      const p = await profile();

      $("vexoAccountBtn").textContent =
        p ? `حساب: ${p.username}` : "ورود / ثبت‌نام";

      $("vexoLogoutBtn").hidden = !p;
      $("vexoRole").hidden = !p || p.role === "player";

      $("vexoRole").textContent =
        p?.role === "owner" ? "OWNER" :
        p?.role === "dev" ? "DEV" : "";

      $("vexoAdminBtn").hidden =
        !p || !["dev", "owner"].includes(p.role) || p.is_banned;
    } catch (e) {
      console.warn(e);
    }
  }

  // ثبت‌نام بدون کد پیامکی
  $("vSignup").onclick = async () => {
    try {
      const username = $("vUsername").value.trim();
      const phone = normalizePhone($("vPhone").value);
      const password = $("vPassword").value;

      if (!/^[\p{L}\p{N}_]{3,20}$/u.test(username)) {
        throw Error("نام کاربری باید ۳ تا ۲۰ حرف/عدد یا _ باشد.");
      }

      if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
        throw Error("شماره را با کد کشور وارد کن؛ مثل +98912xxxxxxx");
      }

      if (password.length < 8) {
        throw Error("رمز باید حداقل ۸ کاراکتر باشد.");
      }

      const { data: available, error: checkErr } = await sb.rpc(
        "username_available",
        { p_username: username }
      );

      if (checkErr) throw checkErr;

      if (!available) {
        throw Error("این نام کاربری قبلاً ثبت شده است.");
      }

      const { data, error } = await sb.auth.signUp({
        phone,
        password,
        options: {
          data: { username }
        }
      });

      if (error) {
        if (/already|registered|exists/i.test(error.message)) {
          throw Error("این شماره موبایل قبلاً ثبت شده است یا امکان ثبت‌نام ندارد.");
        }
        throw error;
      }

      msg("ثبت‌نام انجام شد. حالا می‌توانی وارد شوی.");
      await refreshHeader();

      if (data.session) {
        setTimeout(close, 700);
      }
    } catch (e) {
      msg(e.message || "ثبت‌نام ناموفق بود.");
    }
  };

  // ورود با شماره موبایل و رمز عبور
  $("vLogin").onclick = async () => {
    try {
      const phone = normalizePhone($("vPhone").value);
      const password = $("vPassword").value;

      if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
        throw Error("شماره را با کد کشور وارد کن.");
      }

      const { error } = await sb.auth.signInWithPassword({
        phone,
        password
      });

      if (error) throw error;

      const p = await profile();

      if (!p) {
        throw Error("پروفایل پیدا نشد؛ با پشتیبانی تماس بگیر.");
      }

      if (p.is_banned) {
        await sb.auth.signOut();
        throw Error("این حساب مسدود شده است.");
      }

      await sb.rpc("log_vexo_event", {
        p_event: "LOGIN_SUCCESS",
        p_details: {}
      });

      msg("ورود موفق بود.");
      await refreshHeader();
      setTimeout(close, 500);
    } catch (e) {
      msg(e.message || "ورود ناموفق بود.");
    }
  };

  $("vexoLogoutBtn").onclick = async () => {
    await sb.auth.signOut();
    await refreshHeader();
    msg("خارج شدی.");
  };

  sb.auth.onAuthStateChange(() => setTimeout(refreshHeader, 0));
  refreshHeader();

  async function loadAdmin() {
    const { data: { session } } = await sb.auth.getSession();

    if (!session) throw Error("ابتدا وارد شو.");

    const res = await fetch(
      cfg.SUPABASE_URL + "/functions/v1/admin-users",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": cfg.SUPABASE_PUBLISHABLE_KEY,
          "Authorization": "Bearer " + session.access_token
        },
        body: JSON.stringify({ action: "list" })
      }
    );

    const j = await res.json();

    if (!res.ok) {
      throw Error(j.error || "خطا در دریافت پنل");
    }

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
              u.role === "owner" || u.id === session.user.id
                ? "—"
                : `<button data-user="${u.id}" data-action="${u.is_banned ? "unban" : "ban"}" class="${u.is_banned ? "" : "danger"}">${u.is_banned ? "آنبن" : "بن"}</button>`
            }
          </td>
        </tr>
      `).join("") +
      "</tbody></table>";

    $("adminLogs").innerHTML =
      "<pre>" +
      j.logs.map(l =>
        `${new Date(l.created_at).toLocaleString("fa-IR")} | ${esc(l.event)} | ${esc(JSON.stringify(l.details))}`
      ).join("\n") +
      "</pre>";
  }

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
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
    loadAdmin().catch(e => $("adminSummary").textContent = e.message);

  $("adminUsers").addEventListener("click", async e => {
    const b = e.target.closest("button[data-user]");
    if (!b) return;

    if (!confirm(
      b.dataset.action === "ban"
        ? "این حساب برای ورود مسدود شود؟"
        : "مسدودیت این حساب برداشته شود؟"
    )) return;

    try {
      const { data: { session } } = await sb.auth.getSession();

      const r = await fetch(
        cfg.SUPABASE_URL + "/functions/v1/admin-users",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": cfg.SUPABASE_PUBLISHABLE_KEY,
            "Authorization": "Bearer " + session.access_token
          },
          body: JSON.stringify({
            action: b.dataset.action,
            userId: b.dataset.user
          })
        }
      );

      const j = await r.json();

      if (!r.ok) {
        throw Error(j.error || "عملیات ناموفق");
      }

      await loadAdmin();
    } catch (e) {
      alert(e.message);
    }
  });
}
