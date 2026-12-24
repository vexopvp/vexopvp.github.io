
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

  const bar = document.createElement("div");
  bar.className = "account-panel";
  bar.innerHTML = `
    <button id="vexoAccountBtn">ورود / حساب من</button>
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
      <p class="muted">با ایمیل خودت حساب بساز یا وارد حساب VEXOPVP شو. شماره تلفن و نام کاربری لازم نیست.</p>
      <label for="vEmail">آدرس ایمیل</label>
      <input id="vEmail" type="email" maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false" required placeholder="you@example.com">
      <label for="vPassword">رمز عبور</label>
      <input id="vPassword" type="password" autocomplete="current-password" minlength="10" required placeholder="رمز عبور (حداقل ۱۰ کاراکتر)">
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
      <h3 class="admin-ticket-title">صندوق تیکت بازیکنان</h3>
      <p class="muted">فقط حساب‌های دارای دسترسی مدیریت می‌توانند تیکت‌ها را ببینند و پاسخ دهند.</p>
      <div id="adminTickets"><p class="muted">در حال بارگذاری...</p></div>
      <h3>رویدادهای امنیتی</h3>
      <div id="adminLogs"></div>
    </div>
  `;
  document.body.append(admin);

  const msg = t => $("vAuthMsg").textContent = t;
  const open = () => { auth.classList.add("open"); document.body.classList.add("auth-open"); setTimeout(() => $("vEmail")?.focus(), 80); };
  const close = () => { auth.classList.remove("open"); document.body.classList.remove("auth-open"); };

  $("vexoAccountBtn").onclick = open;
  document.addEventListener("click", e => { if(e.target.closest("#staticLoginCta,#staticSignupCta,#vexoAccountBtn,#ticketOpenLogin,#ticketOpenSignup")) { e.preventDefault(); open(); } });
  $("authClose").onclick = close;
  auth.addEventListener("click", e => { if(e.target === auth) close(); });
  document.addEventListener("keydown", e => { if(e.key === "Escape") close(); });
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

  async function profile() {
    const { data: { user }, error: userError } = await sb.auth.getUser();

    if (userError || !user) return null;

    const { data, error } = await sb
      .from("profiles")
      .select("id,username,role,is_banned")
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async function updateProtectedContent(userProfile, authUser) {
    const signedIn = !!authUser;
    const allowed = signedIn && !userProfile?.is_banned;
    document.querySelectorAll("[data-auth-required]").forEach(el => {
      el.hidden = !allowed;
      el.setAttribute("aria-hidden", String(!allowed));
    });
    if ($("ticketLoginPrompt")) $("ticketLoginPrompt").hidden = allowed;
    if ($("staticLoginCta")) $("staticLoginCta").hidden = signedIn;
    if ($("staticSignupCta")) $("staticSignupCta").hidden = signedIn;
  }

  window.VEXO_AUTH = {
    getProfile: profile,
    async requireUser() {
      const {data:{user},error} = await sb.auth.getUser();
      if (error || !user) {
        open();
        throw new Error("برای مشاهده این بخش ابتدا وارد حساب شو.");
      }
      let p = null;
      try { p = await profile(); } catch (e) { console.warn("Profile lookup skipped for authenticated ticket access:", e); }
      if (p?.is_banned) throw new Error("این حساب مسدود شده است.");
      return p || {id:user.id,username:user.email?.split("@")[0] || "Player",role:"player"};
    }
  };

  async function refreshHeader() {
    try {
      const {data:{user},error:userError} = await sb.auth.getUser();
      const p = user ? await profile().catch(e => { console.warn("Profile lookup:",e); return null; }) : null;
      const banned = !!p?.is_banned;
      await updateProtectedContent(p,user && !banned ? user : null);
      bar.hidden = !user || banned;
      $("vexoAccountBtn").hidden = !user || banned;
      $("vexoAccountBtn").textContent = user ? `حساب: ${(p?.username || user.email?.split("@")[0] || "PLAYER").toUpperCase()}` : "ورود / ثبت‌نام";
      $("vexoLogoutBtn").hidden = !user;
      $("vexoSecurityBtn").hidden = !user || banned;
      $("vexoRole").hidden = !p || !["dev","owner"].includes(p.role);
      $("vexoRole").textContent = p?.role === "owner" ? "OWNER" : p?.role === "dev" ? "DEV" : "";
      $("vexoAdminBtn").hidden = !p || !["dev","owner"].includes(p.role) || banned;
    } catch (e) {
      console.error("Auth/header refresh error:", e);
    }
  }

  // EMAIL SIGNUP
  $("vSignup").onclick = async () => {
    const btn=$("vSignup"), email=$("vEmail").value.trim().toLowerCase(), password=$("vPassword").value;
    try {
      btn.disabled=true;
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error("یک آدرس ایمیل معتبر وارد کن.");
      if(password.length<10 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) throw Error("رمز باید حداقل ۱۰ کاراکتر و شامل حروف کوچک و بزرگ، عدد و نماد باشد.");
      msg("در حال ساخت حساب با ایمیل...");
      const {data,error}=await sb.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin + "/"}});
      if(error) throw error;
      if(data.session) { const p=await profile(); if(!p) throw Error("پروفایل هنوز آماده نیست؛ دوباره وارد شو."); await refreshHeader(); await loadPlayerTickets(); msg("حساب با موفقیت ساخته شد."); setTimeout(close,900); }
      else msg("ایمیل تأیید برایت ارسال شد. صندوق ورودی یا Spam را بررسی کن و لینک تأیید را بزن؛ بعد با همین ایمیل وارد شو.");
    } catch(e) {
      const m = String(e?.message || "");
      msg(/already registered|already exists/i.test(m) ? "این ایمیل قبلاً حساب دارد؛ از دکمه ورود استفاده کن." : /email not confirmed/i.test(m) ? "ایمیل هنوز تأیید نشده؛ لینک تأیید را از Inbox یا Spam باز کن." : (m || "ثبت‌نام ناموفق بود."));
    }
    finally { btn.disabled=false; }
  };
  // EMAIL LOGIN
  $("vLogin").onclick = async () => {
    const btn=$("vLogin"),email=$("vEmail").value.trim().toLowerCase(),password=$("vPassword").value;
    try {
      btn.disabled=true;
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error("ایمیل معتبر را وارد کن.");
      if(!password) throw Error("رمز عبور را وارد کن.");
      msg("در حال ورود...");
      const {data,error}=await sb.auth.signInWithPassword({email,password});
      if(error) throw error;
      const p=await profile(); if(!p||p.is_banned){await sb.auth.signOut();throw Error("حساب پیدا نشد یا مسدود شده است.");}
      await refreshHeader(); await loadPlayerTickets(); msg("ورود موفق بود!"); setTimeout(close,700);
    } catch(e) {
      const m = String(e?.message || "");
      msg(/email not confirmed/i.test(m) ? "حساب ساخته شده، اما ایمیل هنوز تأیید نشده؛ لینک تأیید را باز کن." : /invalid login credentials/i.test(m) ? "ایمیل یا رمز اشتباه است؛ اگر هنوز حساب نساختی، ثبت‌نام کن." : (m || "ورود ناموفق بود."));
    }
    finally { btn.disabled=false; }
  };
  // LOGOUT
  $("vexoLogoutBtn").onclick = async () => {
    await sb.auth.signOut();
    security.classList.remove("open");
    await refreshHeader();
    $("playerTicketList").innerHTML = '<p class="ticket-empty">برای دیدن تیکت‌ها وارد حساب شو.</p>';
    $("playerTicketDetail").hidden = true;
    msg("از حساب خارج شدی.");
  };

  sb.auth.onAuthStateChange(() => {
    setTimeout(async () => { await refreshHeader(); await loadPlayerTickets(); }, 0);
  });

  refreshHeader();
  loadPlayerTickets();


  // PLAYER SUPPORT TICKETS — all access is also enforced by Supabase RLS.
  const ticketStatusLabel = s => ({open:"جدید",in_progress:"در حال بررسی",answered:"پاسخ داده شد",closed:"بسته"})[s] || s;
  const ticketCategoryLabel = s => ({general:"عمومی",account:"حساب",bug:"باگ",report:"گزارش",payment:"فروشگاه"})[s] || s;
  const ticketDate = v => new Date(v).toLocaleString("fa-IR",{dateStyle:"short",timeStyle:"short"});
  let activePlayerTicket = null;
  let activeAdminTicket = null;

  async function loadPlayerTickets() {
    const list = $("playerTicketList");
    if (!list) return;
    try {
      const { data:{user} } = await sb.auth.getUser();
      if (!user) { list.innerHTML = '<p class="ticket-empty">برای مشاهده درخواست‌ها وارد حساب شو.</p>'; return; }
      const {data,error} = await sb.from("support_tickets")
        .select("id,ticket_number,subject,category,status,created_at,updated_at")
        .order("created_at",{ascending:false}).limit(30);
      if (error) throw error;
      if (!data?.length) { list.innerHTML = '<p class="ticket-empty">هنوز تیکتی ثبت نکردی. از فرم کناری درخواستت رو بفرست.</p>'; return; }
      list.innerHTML = data.map(t => `
        <button type="button" class="ticket-list-item ${activePlayerTicket===t.id?"selected":""}" data-player-ticket="${esc(t.id)}">
          <span class="ticket-item-top"><b><span class="ticket-number">#${esc(t.ticket_number)}</span> ${esc(t.subject)}</b><i class="ticket-status status-${esc(t.status)}">${ticketStatusLabel(t.status)}</i></span>
          <small>${ticketCategoryLabel(t.category)} · ${ticketDate(t.created_at)}</small>
        </button>`).join("");
    } catch(e) { list.innerHTML = '<p class="ticket-error">'+esc(e.message||"دریافت تیکت‌ها ناموفق بود.")+'</p>'; }
  }

  async function renderTicketMessages(target, ticket, messages, currentUserId, staffView) {
    target.innerHTML = `
      <div class="ticket-detail-head"><div><span class="ticket-kicker">TICKET #${esc(ticket.ticket_number)}</span><h3>${esc(ticket.subject)}</h3><small>${ticketCategoryLabel(ticket.category)} · ${ticketStatusLabel(ticket.status)}</small></div><span class="ticket-status status-${esc(ticket.status)}">${ticketStatusLabel(ticket.status)}</span></div>
      <div class="ticket-messages">${messages.map(m => {
        const mine = m.sender_id === currentUserId;
        const staff = staffView ? !mine : !mine;
        return `<article class="ticket-message ${staff?"from-staff":"from-player"}"><div><b>${staff?"پشتیبانی VEXO":(staffView?"بازیکن":"شما")}</b><time>${ticketDate(m.created_at)}</time></div><p>${esc(m.body)}</p></article>`;
      }).join("")}</div>
      ${ticket.status==="closed" && !staffView ? '<p class="ticket-closed-note">این تیکت بسته شده است و امکان ارسال پاسخ جدید ندارد.</p>' : `
      <form class="ticket-reply-form" data-ticket-reply-form="${esc(ticket.id)}">
        <textarea name="body" rows="3" maxlength="4000" required placeholder="${staffView?"پاسخ تیم پشتیبانی...":"پیام جدید برای پشتیبانی..."}"></textarea>
        <button class="ticket-submit" type="submit">${staffView?"ارسال پاسخ به بازیکن":"ارسال پاسخ"} ↗</button>
      </form>`}
    `;
  }

  async function openPlayerTicket(ticketId) {
    try {
      const {data:{user}} = await sb.auth.getUser();
      if (!user) throw Error("برای مشاهده تیکت وارد حساب شو.");
      const [{data:ticket,error:ticketError},{data:messages,error:messageError}] = await Promise.all([
        sb.from("support_tickets").select("*").eq("id",ticketId).single(),
        sb.from("ticket_messages").select("id,ticket_id,sender_id,body,created_at").eq("ticket_id",ticketId).order("created_at",{ascending:true})
      ]);
      if(ticketError) throw ticketError; if(messageError) throw messageError;
      if(ticket.user_id!==user.id) throw Error("دسترسی به این تیکت مجاز نیست.");
      activePlayerTicket=ticketId;
      const detail=$("playerTicketDetail"); detail.hidden=false;
      await renderTicketMessages(detail,ticket,messages,user.id,false);
      await loadPlayerTickets();
    } catch(e) { $("playerTicketDetail").hidden=false; $("playerTicketDetail").innerHTML='<p class="ticket-error">'+esc(e.message)+'</p>'; }
  }

  $("ticketCreateForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const out=$("ticketCreateMessage"),button=e.submitter;
    try {
      button.disabled=true; out.textContent="در حال ارسال...";
      const {data:{user}}=await sb.auth.getUser();
      if(!user) { open(); throw Error("ابتدا وارد حساب شو."); }
      const subject=$("ticketSubject").value.trim(),body=$("ticketBody").value.trim(),category=$("ticketCategory").value;
      if(subject.length<4||body.length<5) throw Error("موضوع و توضیحات را کامل وارد کن.");
      const {data:ticket,error}=await sb.from("support_tickets").insert({user_id:user.id,subject,category}).select("id").single();
      if(error) throw error;
      const {error:messageError}=await sb.from("ticket_messages").insert({ticket_id:ticket.id,sender_id:user.id,body});
      if(messageError) throw messageError;
      $("ticketCreateForm").reset(); out.textContent="تیکت با موفقیت ثبت شد؛ پاسخ تیم را همین‌جا دریافت می‌کنی.";
      await loadPlayerTickets(); await openPlayerTicket(ticket.id);
    } catch(err) { out.textContent=err.message||"ثبت تیکت انجام نشد."; }
    finally { button.disabled=false; }
  });

  $("ticketRefresh")?.addEventListener("click",loadPlayerTickets);
  $("playerTicketList")?.addEventListener("click",e=>{
    const b=e.target.closest("[data-player-ticket]"); if(b) openPlayerTicket(b.dataset.playerTicket);
  });
  $("playerTicketDetail")?.addEventListener("submit",async e=>{
    const form=e.target.closest("[data-ticket-reply-form]"); if(!form)return; e.preventDefault();
    const button=form.querySelector("button");
    try {
      button.disabled=true;
      const {data:{user}}=await sb.auth.getUser(); if(!user) throw Error("ابتدا وارد حساب شو.");
      const body=new FormData(form).get("body").toString().trim(); if(!body) throw Error("پیام خالی است.");
      const {error}=await sb.from("ticket_messages").insert({ticket_id:form.dataset.ticketReplyForm,sender_id:user.id,body});
      if(error) throw error;
      await openPlayerTicket(form.dataset.ticketReplyForm);
    } catch(err) { alert(err.message||"ارسال پاسخ ناموفق بود."); }
    finally { button.disabled=false; }
  });

  async function loadAdminTickets() {
    const root=$("adminTickets"); if(!root)return;
    const {data:tickets,error}=await sb.from("support_tickets")
      .select("id,ticket_number,user_id,subject,category,status,created_at,updated_at")
      .order("created_at",{ascending:false}).limit(100);
    if(error) throw error;
    if(!tickets?.length){root.innerHTML='<p class="ticket-empty">هنوز تیکتی ثبت نشده است.</p>';return;}
    const ids=[...new Set(tickets.map(t=>t.user_id))];
    const {data:users,error:userError}=await sb.from("profiles").select("id,username").in("id",ids);
    if(userError) throw userError;
    const names=Object.fromEntries((users||[]).map(u=>[u.id,u.username]));
    root.innerHTML='<div class="admin-ticket-list">'+tickets.map(t=>`
      <article class="admin-ticket-row"><div><b><span class="ticket-number">#${esc(t.ticket_number)}</span> ${esc(t.subject)}</b><small>${esc(names[t.user_id]||"Player")} · ${ticketCategoryLabel(t.category)} · ${ticketDate(t.created_at)}</small></div><span class="ticket-status status-${esc(t.status)}">${ticketStatusLabel(t.status)}</span><button type="button" data-admin-ticket-open="${esc(t.id)}">مشاهده و پاسخ</button></article>`).join("")+'</div><div id="adminTicketDetail" class="ticket-detail" hidden></div>';
  }

  async function openAdminTicket(ticketId) {
    try {
      const [{data:ticket,error:ticketError},{data:messages,error:messageError}] = await Promise.all([
        sb.from("support_tickets").select("*").eq("id",ticketId).single(),
        sb.from("ticket_messages").select("id,ticket_id,sender_id,body,created_at").eq("ticket_id",ticketId).order("created_at",{ascending:true})
      ]);
      if(ticketError) throw ticketError; if(messageError) throw messageError;
      const detail=$("adminTicketDetail"); activeAdminTicket=ticketId; detail.hidden=false;
      await renderTicketMessages(detail,ticket,messages,ticket.user_id,true);
      detail.insertAdjacentHTML("beforeend",`
        <div class="admin-ticket-controls"><label>وضعیت تیکت <select id="adminTicketStatus"><option value="open">جدید</option><option value="in_progress">در حال بررسی</option><option value="answered">پاسخ داده شد</option><option value="closed">بسته</option></select></label><button type="button" id="adminTicketSaveStatus">ذخیره وضعیت</button></div>`);
      $("adminTicketStatus").value=ticket.status;
      $("adminTicketSaveStatus").onclick=async()=>{
        try{const status=$("adminTicketStatus").value;const {error}=await sb.from("support_tickets").update({status,updated_at:new Date().toISOString()}).eq("id",ticketId);if(error)throw error;await loadAdminTickets();await openAdminTicket(ticketId);}
        catch(err){alert(err.message||"ذخیره وضعیت ناموفق بود.");}
      };
    } catch(e) { const d=$("adminTicketDetail");if(d){d.hidden=false;d.innerHTML='<p class="ticket-error">'+esc(e.message)+'</p>';} }
  }

  $("adminTickets")?.addEventListener("click",e=>{
    const b=e.target.closest("[data-admin-ticket-open]"); if(b) openAdminTicket(b.dataset.adminTicketOpen);
  });
  $("adminTickets")?.addEventListener("submit",async e=>{
    const form=e.target.closest("[data-ticket-reply-form]"); if(!form)return; e.preventDefault();
    const button=form.querySelector("button");
    try{
      button.disabled=true;const {data:{user}}=await sb.auth.getUser();if(!user)throw Error("نشست مدیریت منقضی شده است.");
      const body=new FormData(form).get("body").toString().trim();if(!body)throw Error("متن پاسخ خالی است.");
      const {error}=await sb.from("ticket_messages").insert({ticket_id:form.dataset.ticketReplyForm,sender_id:user.id,body});if(error)throw error;
      const {error:updateError}=await sb.from("support_tickets").update({status:"answered",updated_at:new Date().toISOString()}).eq("id",form.dataset.ticketReplyForm);if(updateError)throw updateError;
      await loadAdminTickets();await openAdminTicket(form.dataset.ticketReplyForm);
    }catch(err){alert(err.message||"ارسال پاسخ ناموفق بود.");}
    finally{button.disabled=false;}
  });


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
      '<table><thead><tr><th>نام بازیکن</th><th>ایمیل</th><th>نقش</th><th>وضعیت</th><th>عملیات</th></tr></thead><tbody>' +
      j.users.map(u => `
        <tr>
          <td>${esc(u.display_name || u.username)}</td>
          <td dir="ltr">${esc(u.email || "—")}</td>
          <td>${esc(u.role === "owner" ? "OWNER" : u.role === "dev" ? "DEV" : "PLAYER")}</td>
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
    await loadAdminTickets();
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
