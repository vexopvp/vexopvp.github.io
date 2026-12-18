
(() => {
  const cfg = window.VEXO_CONFIG || {};
  const $ = id => document.getElementById(id);

  if (!cfg.SUPABASE_URL || !cfg.SUPABASE_PUBLISHABLE_KEY) {
    console.error("VEXO config missing");
    return;
  }

  const sb = supabase.createClient(
    cfg.SUPABASE_URL,
    cfg.SUPABASE_PUBLISHABLE_KEY
  );

  const box = document.createElement("div");
  box.className = "vexo-auth open";
  box.innerHTML = `
    <div class="vexo-auth-card">
      <h2>VEXOPVP Account</h2>
      <p>ثبت‌نام بدون پیامک</p>

      <label>نام کاربری</label>
      <input id="vUsername" placeholder="MahdiarPvP">

      <label>شماره موبایل</label>
      <input id="vPhone" placeholder="09123456789">

      <label>رمز عبور</label>
      <input id="vPassword" type="password" placeholder="حداقل ۱۰ کاراکتر">

      <button id="vSignup">ثبت‌نام</button>
      <p id="vMessage"></p>
    </div>
  `;

  document.body.append(box);

  const msg = text => $("vMessage").textContent = text;

  $("vSignup").onclick = async () => {
    const username = $("vUsername").value.trim();
    const phone = $("vPhone").value.trim();
    const password = $("vPassword").value;

    const btn = $("vSignup");
    btn.disabled = true;

    try {
      if (!username || !phone || !password) {
        throw Error("همه فیلدها را پر کن.");
      }

      msg("در حال ثبت‌نام...");

      const response = await fetch(
        cfg.SUPABASE_URL + "/functions/v1/phone-auth",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": cfg.SUPABASE_PUBLISHABLE_KEY,
            "Authorization": "Bearer " + cfg.SUPABASE_PUBLISHABLE_KEY
          },
          body: JSON.stringify({ username, phone, password })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw Error(result.error || "ثبت‌نام ناموفق بود.");
      }

      msg("ثبت‌نام موفق بود! حالا می‌توانی وارد شوی.");

    } catch (error) {
      msg(error.message || "خطا در ثبت‌نام");
    } finally {
      btn.disabled = false;
    }
  };
})();

  });
}
