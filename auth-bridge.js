/* VEXOPVP auth bridge: keeps the sign-in dialog usable if the main module fails. */
(() => {
  "use strict";
  const cfg = window.VEXO_CONFIG || {};
  let fallbackClientPromise;
  const $ = id => document.getElementById(id);
  const show = (node, text) => { if (node) node.textContent = text; };

  function buildFallbackDialog() {
    let modal = document.getElementById("vexoAuthBridge");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "vexoAuthBridge";
    modal.className = "vexo-auth open";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "vexoBridgeTitle");
    modal.innerHTML = `
      <div class="vexo-auth-card">
        <button type="button" class="close" id="vexoBridgeClose">بستن ✕</button>
        <span class="security-kicker">VEXOPVP PLAYER ACCOUNT</span>
        <h2 id="vexoBridgeTitle">ورود / ثبت‌نام VEXOPVP</h2>
        <p class="muted">با ایمیل و رمز عبور وارد شو یا حساب رایگان بساز.</p>
        <label for="vexoBridgeEmail">ایمیل</label>
        <input id="vexoBridgeEmail" type="email" autocomplete="email" inputmode="email" dir="ltr" placeholder="you@example.com" required>
        <label for="vexoBridgePassword">رمز عبور</label>
        <input id="vexoBridgePassword" type="password" autocomplete="current-password" placeholder="رمز عبور" required>
        <div class="auth-row">
          <button type="button" id="vexoBridgeSignup">ثبت‌نام رایگان</button>
          <button type="button" id="vexoBridgeLogin">ورود</button>
        </div>
        <p id="vexoBridgeMessage" class="muted" role="status" aria-live="polite">در حال آماده‌سازی امن ورود...</p>
      </div>`;
    document.body.append(modal);
    document.body.classList.add("auth-open");
    const close = () => { modal.classList.remove("open"); document.body.classList.remove("auth-open"); };
    $("vexoBridgeClose").addEventListener("click", close);
    modal.addEventListener("click", e => { if (e.target === modal) close(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && modal.classList.contains("open")) close(); });
    return modal;
  }

  async function getClient() {
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_PUBLISHABLE_KEY) throw new Error("تنظیمات اتصال حساب در سایت پیدا نشد.");
    if (!fallbackClientPromise) {
      fallbackClientPromise = import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm")
        .then(({ createClient }) => createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        }));
    }
    return fallbackClientPromise;
  }

  async function submit(mode) {
    const out = $("vexoBridgeMessage");
    const email = $("vexoBridgeEmail")?.value.trim().toLowerCase() || "";
    const password = $("vexoBridgePassword")?.value || "";
    const buttons = [$("vexoBridgeSignup"), $("vexoBridgeLogin")].filter(Boolean);
    try {
      buttons.forEach(b => b.disabled = true);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("یک آدرس ایمیل معتبر وارد کن.");
      if (mode === "signup" && (password.length < 10 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password))) {
        throw new Error("رمز باید حداقل ۱۰ کاراکتر و شامل حروف کوچک، بزرگ، عدد و نماد باشد.");
      }
      if (mode === "login" && !password) throw new Error("رمز عبور را وارد کن.");
      show(out, mode === "signup" ? "در حال ساخت حساب..." : "در حال ورود...");
      const sb = await getClient();
      if (mode === "signup") {
        const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + "/" } });
        if (error) throw error;
        if (data.session) {
          show(out, "حساب ساخته شد و وارد شدی. اگر پروفایل نمایش داده نشد، یک بار صفحه را تازه‌سازی کن.");
        } else {
          show(out, "حساب ساخته شد. ایمیل تأیید را در Inbox یا Spam باز کن و لینک آن را بزن.");
        }
      } else {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: profile, error: profileError } = await sb.from("profiles").select("id,is_banned").eq("id", data.user.id).maybeSingle();
        if (profileError) throw profileError;
        if (!profile || profile.is_banned) {
          await sb.auth.signOut();
          throw new Error("پروفایل حساب پیدا نشد یا حساب مسدود است. با پشتیبانی تماس بگیر.");
        }
        show(out, "ورود موفق بود! صفحه در چند لحظه تازه‌سازی می‌شود...");
        setTimeout(() => location.reload(), 850);
      }
    } catch (error) {
      console.error("VEXOPVP auth bridge:", error);
      const m = String(error?.message || "");
      show(out, /email not confirmed/i.test(m) ? "حساب ساخته شده، اما ایمیل هنوز تأیید نشده؛ لینک تأیید را از Inbox یا Spam باز کن." : /invalid login credentials/i.test(m) ? "ایمیل یا رمز اشتباه است؛ اگر حساب نداری، ثبت‌نام کن." : /already registered|already exists/i.test(m) ? "این ایمیل قبلاً حساب دارد؛ وارد شو." : (m || "اتصال به سامانه حساب ناموفق بود. دوباره تلاش کن."));
    } finally {
      buttons.forEach(b => b.disabled = false);
    }
  }

  document.addEventListener("click", event => {
    const trigger = event.target.closest("#staticLoginCta,#staticSignupCta,#vexoAccountBtn,#ticketOpenLogin,#ticketOpenSignup");
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    const existing = document.querySelector(".vexo-auth");
    if (existing) {
      existing.classList.add("open");
      document.body.classList.add("auth-open");
      setTimeout(() => document.getElementById("vEmail")?.focus(), 50);
      return;
    }
    const modal = buildFallbackDialog();
    $("vexoBridgeSignup").addEventListener("click", () => submit("signup"));
    $("vexoBridgeLogin").addEventListener("click", () => submit("login"));
    setTimeout(() => $("vexoBridgeEmail")?.focus(), 60);
    getClient().then(() => show($("vexoBridgeMessage"), "ایمیل و رمز عبور را وارد کن."))
      .catch(error => show($("vexoBridgeMessage"), "سامانه ورود بارگذاری نشد: " + error.message));
  }, true);

  window.addEventListener("error", event => {
    if (/account-admin\.js/.test(event.filename || "")) {
      console.error("VEXOPVP account module failed:", event.message);
    }
  });
})();