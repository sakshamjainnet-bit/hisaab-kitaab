const $=id=>document.getElementById(id);
const SUPABASE_URL = "https://ximexhmurhkgdhmdkoba.supabase.co";
const SUPABASE_KEY = "sb_publishable_s_YSvxTSrrFm1nFCIfdLTA_-5FETklW";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
const today=new Date().toISOString().slice(0,10);
$("today").textContent=new Date().toLocaleDateString("hi-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
$("attendanceDate").value=today;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let staff=load("hk_staff",[]), attendance=load("hk_attendance",{}), transactions=load("hk_transactions",[]), ownerPin=localStorage.getItem("hk_pin")||"1234", unlocked=false;
function money(n){return "₹"+Number(n||0).toLocaleString("en-IN")}
function toast(s){$("toast").textContent=s;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2100)}
function go(id){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===id));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.go===id));if(id==="attendance")renderAttendance();if(id==="staff")renderStaff();if(id==="accounts")renderTransactions();if(id==="home")renderHome();if(id==="owner")renderOwner()}
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
function renderHome(){let day=attendance[today]||{};let present=Object.values(day).filter(x=>x==="present"||x==="half").length;let income=transactions.filter(t=>t.date===today&&t.type==="income").reduce((a,t)=>a+t.amount,0);let expense=transactions.filter(t=>t.date===today&&t.type==="expense").reduce((a,t)=>a+t.amount,0);$("presentSummary").textContent=`${present}/${staff.length}`;$("todaySummary").textContent=money(income-expense);$("staffCount").textContent=staff.length;$("presentCount").textContent=present;$("entryCount").textContent=transactions.length}
function renderAttendance(){let date=$("attendanceDate").value||today;let day=attendance[date]||{};$("attendanceList").innerHTML=staff.length?staff.map(s=>`<div class="record"><div><b>${esc(s.name)}</b><small>${esc(s.phone||"मोबाइल नंबर नहीं")}</small></div><select data-att="${s.id}" aria-label="${esc(s.name)} की हाज़िरी"><option value="present" ${day[s.id]==="present"?"selected":""}>Present</option><option value="half" ${day[s.id]==="half"?"selected":""}>Half Day</option><option value="absent" ${(!day[s.id]||day[s.id]==="absent")?"selected":""}>Absent</option></select></div>`).join(""):'<p class="empty">अभी कोई कर्मचारी नहीं है। Owner Panel से कर्मचारी जोड़ें।</p>';document.querySelectorAll("[data-att]").forEach(el=>el.addEventListener("change",()=>{attendance[date]??={};attendance[date][el.dataset.att]=el.value;save("hk_attendance",attendance);renderHome();toast("हाज़िरी सेव हो गई")}))}
$("attendanceDate").addEventListener("change",renderAttendance);
function renderStaff(){$("staffList").innerHTML=staff.length?staff.map(s=>`<div class="record"><div><b>${esc(s.name)}</b><small>${esc(s.phone||"मोबाइल नंबर नहीं")}</small></div><span class="pill">कर्मचारी</span></div>`).join(""):'<p class="empty">अभी कोई कर्मचारी नहीं जोड़ा गया।</p>'}
function renderTransactions(){let income=transactions.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0),expense=transactions.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0);$("incomeTotal").textContent=money(income);$("expenseTotal").textContent=money(expense);$("transactionList").innerHTML=transactions.length?[...transactions].reverse().map(t=>`<div class="record"><div><b>${esc(t.note)}</b><small>${new Date(t.date+"T00:00:00").toLocaleDateString("hi-IN")}</small></div><b style="color:${t.type==="income"?"#087f63":"#b45c32"}">${t.type==="income"?"+":"−"}${money(t.amount)}</b></div>`).join(""):'<p class="empty">अभी कोई लेन-देन नहीं है।</p>'}
$("transactionForm").addEventListener("submit",e=>{e.preventDefault();if(!unlocked){toast("लेन-देन जोड़ने के लिए Owner Panel unlock करें");return}transactions.push({id:Date.now(),note:$("txNote").value.trim(),amount:Number($("txAmount").value),type:$("txType").value,date:today});save("hk_transactions",transactions);e.target.reset();renderTransactions();renderHome();toast("लेन-देन सेव हो गया")});
$("pinForm").addEventListener("submit",e=>{e.preventDefault();if($("ownerPin").value===ownerPin){unlocked=true;$("pinError").textContent="";renderOwner();toast("Owner Panel खुल गया")}else{$("pinError").textContent="गलत PIN। दोबारा कोशिश करें।"}});
function renderOwner(){$("ownerLock").hidden=unlocked;$("ownerTools").hidden=!unlocked}
$("staffForm").addEventListener("submit",e=>{e.preventDefault();if(!unlocked)return;staff.push({id:String(Date.now()),name:$("staffName").value.trim(),phone:$("staffPhone").value.trim()});save("hk_staff",staff);e.target.reset();renderStaff();renderAttendance();renderHome();toast("कर्मचारी जोड़ दिया गया")});
$("changePinForm").addEventListener("submit",e=>{e.preventDefault();if(!unlocked)return;ownerPin=$("newPin").value;localStorage.setItem("hk_pin",ownerPin);e.target.reset();toast("PIN बदल दिया गया")});
$("lockOwner").addEventListener("click",()=>{unlocked=false;$("ownerPin").value="";renderOwner();toast("Owner Panel lock हो गया")});
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
renderHome();renderStaff();renderTransactions();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js").catch(()=>{});
