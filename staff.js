import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const cfg=window.VEXO_CONFIG||{};
const sb=createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
let user=null,profile=null,tickets=[],selectedId=null,filter="all";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=s=>new Date(s).toLocaleString("fa-IR",{dateStyle:"medium",timeStyle:"short"});
const statuses={open:"جدید",in_progress:"در حال بررسی",answered:"پاسخ داده شد",closed:"بسته"};
const cats={general:"عمومی",account:"حساب",bug:"باگ",report:"گزارش",payment:"فروشگاه"};
function gate(msg){$("gate").hidden=false;$("workspace").hidden=true;$("gateMsg").textContent=msg}
async function boot(){
 const {data:{user:u},error}=await sb.auth.getUser();user=u;
 if(error||!user){gate("برای ورود به پنل، ابتدا از صفحه پشتیبانی وارد حساب کاربری شو.");return}
 const {data:p,error:pe}=await sb.from("profiles").select("username,role,is_banned").eq("id",user.id).maybeSingle();
 if(pe||!p){gate("اطلاعات سطح دسترسی دریافت نشد. دسترسی پنل تأیید نشد.");return}
 profile=p;
 if(p.is_banned||!["dev","owner","mod"].includes(String(p.role||"").toLowerCase())){gate("این صفحه فقط برای اعضای دارای نقش DEV، OWNER یا MOD فعال است.");return}
 $("gate").hidden=true;$("workspace").hidden=false;$("staffName").textContent=p.username||user.email||"VEXO STAFF";$("staffRole").textContent="سطح دسترسی: "+p.role.toUpperCase()+" · پنل اختصاصی تیم";
 await loadTickets();
}
async function loadTickets(){
 $("listMsg").textContent="در حال بروزرسانی...";
 const {data,error}=await sb.from("support_tickets").select("id,ticket_number,user_id,subject,category,status,created_at,updated_at").order("created_at",{ascending:false}).limit(500);
 if(error){$("listMsg").textContent="خطا در دریافت تیکت‌ها: "+error.message;return}
 tickets=data||[];$("totalCount").textContent=tickets.length;$("openCount").textContent=tickets.filter(t=>["open","in_progress"].includes(t.status)).length;
 renderList();$("listMsg").textContent=tickets.length?"آخرین "+tickets.length+" تیکت بارگذاری شد.":"هنوز تیکتی ثبت نشده است.";
}
function renderList(){
 const q=$("searchTickets").value.trim().toLowerCase();
 const rows=tickets.filter(t=>(filter==="all"||t.status===filter)&&(!q||String(t.ticket_number).includes(q)||t.subject.toLowerCase().includes(q)));
 $("staffTicketList").innerHTML=rows.length?rows.map(t=>'<button class="staff-ticket '+(selectedId===t.id?"selected":"")+'" data-ticket="'+esc(t.id)+'"><div class="staff-ticket-top"><i class="number">#'+esc(t.ticket_number)+'</i><span class="status">'+(statuses[t.status]||esc(t.status))+'</span></div><b>'+esc(t.subject)+'</b><small>'+esc(cats[t.category]||t.category)+' · '+date(t.created_at)+'</small></button>').join(""):'<p class="muted">تیکتی با این فیلتر پیدا نشد.</p>';
}
async function openTicket(id){
 selectedId=id;renderList();$("emptyDetail").hidden=true;$("staffDetail").hidden=false;$("staffDetail").innerHTML='<p class="muted">در حال باز کردن تیکت...</p>';
 const [{data:t,error:te},{data:msgs,error:me}]=await Promise.all([
 sb.from("support_tickets").select("*").eq("id",id).single(),
 sb.from("ticket_messages").select("id,ticket_id,sender_id,body,created_at").eq("ticket_id",id).order("created_at",{ascending:true})
 ]);
 if(te||me){$("staffDetail").innerHTML='<p class="message">خطا: '+esc((te||me).message)+'</p>';return}
 const messages=msgs||[];
 $("staffDetail").innerHTML='<div class="detail-head"><div><span class="eyebrow">TICKET #'+esc(t.ticket_number)+'</span><h2>'+esc(t.subject)+'</h2><div class="detail-meta"><span>'+esc(cats[t.category]||t.category)+'</span><span>· '+(statuses[t.status]||esc(t.status))+'</span><span>· '+date(t.created_at)+'</span></div><div class="ticket-user">شناسه ثبت‌کننده: '+esc(t.user_id)+'</div></div><span class="status">'+(statuses[t.status]||esc(t.status))+'</span></div><div class="messages">'+messages.map(m=>'<article class="msg '+(m.sender_id!==t.user_id?"staff":"")+'"><div class="msg-top"><b>'+(m.sender_id!==t.user_id?"پاسخ تیم پشتیبانی":"پیام بازیکن")+'</b><time>'+date(m.created_at)+'</time></div><p>'+esc(m.body)+'</p></article>').join("")+'</div><form class="reply" id="staffReply" data-ticket="'+esc(t.id)+'"><label>ارسال پاسخ به بازیکن<textarea name="body" rows="4" maxlength="4000" required placeholder="پاسخ خود را بنویس..."></textarea></label><div class="staff-actions"><button class="primary">ارسال پاسخ ↗</button><label>وضعیت تیکت<select id="ticketStatus"><option value="open">جدید</option><option value="in_progress">در حال بررسی</option><option value="answered">پاسخ داده شد</option><option value="closed">بسته</option></select></label><button type="button" class="subtle" id="saveStatus">ذخیره وضعیت</button></div><p id="replyMsg" class="message" aria-live="polite"></p></form>';
 $("ticketStatus").value=t.status;
}
$("staffTicketList").onclick=e=>{const b=e.target.closest("[data-ticket]");if(b)openTicket(b.dataset.ticket)};
$("searchTickets").oninput=renderList;
document.querySelector(".filters").onclick=e=>{const b=e.target.closest("[data-filter]");if(!b)return;filter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));renderList()};
$("refresh").onclick=()=>loadTickets();
$("staffDetail").addEventListener("submit",async e=>{if(e.target.id!=="staffReply")return;e.preventDefault();const f=e.target,btn=f.querySelector('button[type="submit"],button:not([type])');btn.disabled=true;const body=new FormData(f).get("body").trim();try{const {error}=await sb.from("ticket_messages").insert({ticket_id:f.dataset.ticket,sender_id:user.id,body});if(error)throw error;const {error:ue}=await sb.from("support_tickets").update({status:"answered",updated_at:new Date().toISOString()}).eq("id",f.dataset.ticket);if(ue)throw ue;await loadTickets();await openTicket(f.dataset.ticket)}catch(err){$("replyMsg").textContent="خطا: "+err.message}finally{btn.disabled=false}});
$("staffDetail").addEventListener("click",async e=>{if(e.target.id!=="saveStatus")return;const id=selectedId,value=$("ticketStatus").value;e.target.disabled=true;try{const {error}=await sb.from("support_tickets").update({status:value,updated_at:new Date().toISOString()}).eq("id",id);if(error)throw error;await loadTickets();await openTicket(id)}catch(err){$("replyMsg").textContent="خطا: "+err.message}finally{e.target.disabled=false}});
$("logout").onclick=async()=>{await sb.auth.signOut();location.href="support.html"};
sb.auth.onAuthStateChange((_event,session)=>{if(!session?.user)location.href="support.html"});
boot().catch(e=>gate("خطا در بارگذاری پنل: "+e.message));