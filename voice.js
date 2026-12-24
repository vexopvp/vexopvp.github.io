import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Room, RoomEvent, Track } from "https://esm.sh/livekit-client@2";

const cfg = window.VEXO_CONFIG || {};
const $ = (id) => document.getElementById(id);
const toast = (message) => {
  const el = $("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
};

if (!cfg.SUPABASE_URL || !cfg.SUPABASE_PUBLISHABLE_KEY) {
  document.querySelectorAll(".voice-join").forEach(b => b.addEventListener("click", () => toast("تنظیمات Supabase در voice-config.js کامل نیست.")));
} else {
  const supabase = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storage: window.localStorage }
  });
  let currentUser = null;
  let currentProfile = { display_name: "Vexo Player", avatar_url: null, role: "player" };
  let activeRoom = null;
  let activeRoomName = null;
  let micEnabled = false;

  const profileButton = document.createElement("button");
  profileButton.className = "profile-open";
  profileButton.id = "profileOpen";
  profileButton.textContent = "حساب من";
  document.querySelector(".topbar .nav-cta")?.before(profileButton);

  const profileModal = document.createElement("div");
  profileModal.className = "vexo-modal";
  profileModal.id = "profileModal";
  profileModal.innerHTML = `
    <div class="vexo-modal-card profile-card" role="dialog" aria-modal="true" aria-labelledby="profileTitle">
      <button class="modal-x" data-close="profileModal" aria-label="بستن">×</button>
      <span class="eyebrow">VEXOPVP ACCOUNT</span><h2 id="profileTitle">پروفایل من</h2>
      <div class="profile-preview"><img id="profileAvatarPreview" alt="تصویر پروفایل" src=""/><span id="profileIdLabel">حساب ناشناس</span></div>
      <label for="profileNameInput">اسم نمایشی</label><input id="profileNameInput" maxlength="20" minlength="2" placeholder="نام دلخواهت" />
      <label for="profileAvatarInput">عکس پروفایل (حداکثر ۲ مگابایت)</label><input id="profileAvatarInput" type="file" accept="image/png,image/jpeg,image/webp" />
      <button class="modal-primary" id="saveProfile">ذخیره پروفایل</button>
      <p class="modal-hint">حساب به‌صورت خودکار ساخته می‌شود و در همین مرورگر باقی می‌ماند.</p>
    </div>`;
  document.body.append(profileModal);

  const voiceModal = document.createElement("div");
  voiceModal.className = "vexo-modal";
  voiceModal.id = "voiceModal";
  voiceModal.innerHTML = `
    <div class="vexo-modal-card voice-live-card" role="dialog" aria-modal="true" aria-labelledby="voiceTitle">
      <button class="modal-x" data-close="voiceModal" aria-label="بستن">×</button>
      <span class="eyebrow">VEXOPVP LIVE VOICE</span><h2 id="voiceTitle">Voice Chat</h2>
      <div class="voice-live-state" id="voiceState">در حال اتصال...</div>
      <div class="voice-participants" id="voiceParticipants"></div>
      <div class="voice-controls"><button id="micToggle" class="modal-primary" disabled>فعال‌کردن میکروفون</button><button id="leaveVoice" class="modal-danger">خروج از اتاق</button></div>
      <p class="modal-hint">برای صحبت‌کردن، اجازه استفاده از میکروفون را در مرورگر تأیید کن.</p>
    </div>`;
  document.body.append(voiceModal);

  function openModal(id) { $(id).classList.add("visible"); }
  function closeModal(id) { $(id).classList.remove("visible"); }
  document.addEventListener("click", (event) => {
    const closeId = event.target?.dataset?.close;
    if (closeId) closeModal(closeId);
    if (event.target.classList?.contains("vexo-modal") && event.target.id === "profileModal") closeModal("profileModal");
  });
  profileButton.addEventListener("click", async () => { await ensureAccount(); await loadProfile(); openModal("profileModal"); });

  async function ensureAccount() {
    if (currentUser) return currentUser;
    let { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("برای ورود به ویس، اول با حساب VEXOPVP وارد شو.");
    currentUser = session.user;
    return currentUser;
  }

  async function loadProfile() {
    const user = await ensureAccount();
    const { data, error } = await supabase.from("profiles").select("display_name,avatar_url,username,role,is_banned").eq("id", user.id).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("پروفایل حساب پیدا نشد.");
    if (data.is_banned) { await supabase.auth.signOut(); throw new Error("این حساب مسدود شده است."); }
    currentProfile = { display_name: data.username || data.display_name || "Vexo Player", avatar_url: data.avatar_url || null, role: data.role || "player" };
    $("profileNameInput").value = currentProfile.display_name || "Vexo Player";
    $("profileIdLabel").textContent = `ID: ${user.id.slice(0, 8)}…`;
    $("profileAvatarPreview").src = currentProfile.avatar_url || avatarFallback(currentProfile.display_name);
  }

  function avatarFallback(name) {
    const letter = encodeURIComponent((name || "V").trim().charAt(0).toUpperCase() || "V");
    return `https://ui-avatars.com/api/?name=${letter}&background=9cff35&color=071008&bold=true&size=128`;
  }

  $("profileAvatarInput").addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
      event.target.value = "";
      toast("فقط عکس PNG/JPG/WEBP تا ۲ مگابایت مجاز است.");
      return;
    }
    $("profileAvatarPreview").src = URL.createObjectURL(file);
  });

  $("saveProfile").addEventListener("click", async () => {
    const button = $("saveProfile");
    button.disabled = true;
    try {
      const user = await ensureAccount();
      const displayName = $("profileNameInput").value.trim();
      if (displayName.length < 2 || displayName.length > 20) throw new Error("اسم باید بین ۲ تا ۲۰ حرف باشد.");
      let avatarUrl = currentProfile.avatar_url;
      const file = $("profileAvatarInput").files?.[0];
      if (file) {
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        const path = `${user.id}/avatar.${ext}`;
        const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type, cacheControl: "3600" });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from("avatars").getPublicUrl(path);
        avatarUrl = `${data.publicUrl}?v=${Date.now()}`;
      }
      const { error } = await supabase.from("profiles").update({ display_name: displayName, avatar_url: avatarUrl, updated_at: new Date().toISOString() }).eq("id", user.id);
      if (error) throw error;
      currentProfile = { display_name: displayName, avatar_url: avatarUrl };
      toast("پروفایل ذخیره شد!");
      closeModal("profileModal");
    } catch (error) { toast(error.message || "ذخیره پروفایل انجام نشد."); }
    finally { button.disabled = false; }
  });

  function renderParticipants() {
    const list = $("voiceParticipants");
    if (!activeRoom) { list.innerHTML = ""; return; }
    const participants = [activeRoom.localParticipant, ...activeRoom.remoteParticipants.values()];
    list.innerHTML = participants.map(p => {
      const name = escapeHtml(p.name || p.identity || "Player");
      const isLocal = p.identity === activeRoom.localParticipant.identity;
      const role = p.metadata ? (()=>{try{return JSON.parse(p.metadata).role||"player"}catch{return "player"}})() : "player";
      const badge = role === "owner" ? " <b class=\"vexo-owner-tag\">OWNER</b>" : role === "dev" ? " <b class=\"vexo-dev-tag\">DEV</b>" : "";
      return `<div class="voice-person"><span class="person-dot"></span><span>${name}${badge}${isLocal ? " (شما)" : ""}</span><small>${p.isSpeaking ? "در حال صحبت" : "متصل"}</small></div>`;
    }).join("") || "<p>هنوز کسی داخل اتاق نیست.</p>";
    document.querySelectorAll(".voice-card").forEach(card => {
      const roomName = card.querySelector(".voice-join")?.dataset.room;
      const count = card.querySelector(".room-count");
      if (count && roomName === activeRoomName) count.textContent = `♙ ${participants.length} نفر آنلاین`;
      else if (count) count.textContent = "♙ اتاق عمومی";
    });
  }
  function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  async function joinVoice(roomName) {
    if (activeRoom) { toast("اول از اتاق فعلی خارج شو."); return; }
    openModal("voiceModal");
    $("voiceTitle").textContent = roomName;
    $("voiceState").textContent = "در حال آماده‌سازی حساب و اتصال...";
    $("voiceParticipants").innerHTML = "";
    $("micToggle").disabled = true;
    try {
      await ensureAccount();
      await loadProfile();
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(cfg.VOICE_FUNCTION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": cfg.SUPABASE_PUBLISHABLE_KEY, "Authorization": `Bearer ${session.access_token}` },
        body: JSON.stringify({ room: roomName, displayName: currentProfile.display_name, role: currentProfile.role })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "ساخت توکن ویس ناموفق بود.");

      const room = new Room({ adaptiveStream: true, dynacast: true });
      activeRoom = room;
      activeRoomName = roomName;
      room.on(RoomEvent.TrackSubscribed, (track) => { if (track.kind === Track.Kind.Audio) { const el = track.attach(); el.autoplay = true; document.body.append(el); } });
      room.on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach(el => el.remove()));
      room.on(RoomEvent.ParticipantConnected, renderParticipants);
      room.on(RoomEvent.ParticipantDisconnected, renderParticipants);
      room.on(RoomEvent.ActiveSpeakersChanged, renderParticipants);
      room.on(RoomEvent.Disconnected, () => { activeRoom = null; activeRoomName = null; micEnabled = false; $("voiceState").textContent = "اتصال قطع شد."; $("micToggle").disabled = true; renderParticipants(); });
      await room.connect(result.url, result.token);
      $("voiceState").textContent = "وصل شدی؛ میکروفونت فعلاً خاموش است.";
      $("micToggle").disabled = false;
      $("micToggle").textContent = "فعال‌کردن میکروفون";
      renderParticipants();
    } catch (error) {
      activeRoom = null; activeRoomName = null;
      $("voiceState").textContent = error.message || "اتصال انجام نشد.";
      toast(error.message || "اتصال ویس ناموفق بود.");
    }
  }

  document.querySelectorAll(".voice-join").forEach(button => button.addEventListener("click", () => joinVoice(button.dataset.room)));
  $("micToggle").addEventListener("click", async () => {
    if (!activeRoom) return;
    try {
      micEnabled = !micEnabled;
      await activeRoom.localParticipant.setMicrophoneEnabled(micEnabled);
      $("micToggle").textContent = micEnabled ? "خاموش‌کردن میکروفون" : "فعال‌کردن میکروفون";
      $("voiceState").textContent = micEnabled ? "میکروفون روشن است؛ می‌توانی صحبت کنی." : "میکروفون خاموش شد.";
    } catch (error) { micEnabled = false; toast("دسترسی میکروفون داده نشد یا دستگاهی پیدا نشد."); }
  });
  async function leaveVoice() {
    if (activeRoom) await activeRoom.disconnect();
    activeRoom = null; activeRoomName = null; micEnabled = false;
    document.querySelectorAll(".room-count").forEach(el => el.textContent = "♙ اتاق عمومی");
    $("voiceState").textContent = "از اتاق خارج شدی.";
    $("micToggle").disabled = true;
    renderParticipants();
    closeModal("voiceModal");
  }
  $("leaveVoice").addEventListener("click", leaveVoice);

  ensureAccount().then(loadProfile).catch(error => console.warn("VEXO anonymous auth:", error));
}
