
const $ = id => document.getElementById(id);

const SUPABASE_URL = "https://ximexhmurhkgdhmdkoba.supabase.co";
const SUPABASE_KEY = "sb_publishable_s_YSvxTSrrFm1nFCIfdLTA_-5FETklW";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const today = new Date().toISOString().slice(0, 10);

let user = null;
let staff = [];
let attendance = [];
let transactions = [];

function money(n) {
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}

function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2200);
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));
}

function showLogin() {
  $("loginPage").hidden = false;
  $("appContent").hidden = true;
}

function showApp() {
  $("loginPage").hidden = true;
  $("appContent").hidden = false;

  $("today").textContent = new Date().toLocaleDateString("hi-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  $("attendanceDate").value = today;
}

async function login(e) {
  e.preventDefault();
  $("authError").textContent = "Logging in...";

  const { data, error } = await db.auth.signInWithPassword({
    email: $("loginEmail").value.trim(),
    password: $("loginPassword").value
  });

  if (error) {
    $("authError").textContent = error.message;
    return;
  }

  user = data.user;
  await startApp();
}

async function logout() {
  await db.auth.signOut();
  user = null;
  staff = [];
  attendance = [];
  transactions = [];
  showLogin();
  toast("Logged out");
}

async function startApp() {
  if (!user) return;

  showApp();

  const results = await Promise.all([
    db.from("staff").select("*").order("name"),
    db.from("attendance").select("*"),
    db.from("transactions").select("*").order("transaction_date", { ascending: false })
  ]);

  for (const result of results) {
    if (result.error) {
      toast(result.error.message);
      return;
    }
  }

  staff = results[0].data || [];
  attendance = results[1].data || [];
  transactions = results[2].data || [];

  renderHome();
  renderStaff();
  renderAttendance();
  renderTransactions();
}

function go(id) {
  document.querySelectorAll("#appContent .page").forEach(page => {
    page.classList.toggle("active", page.id === id);
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("selected", button.dataset.go === id);
  });

  if (id === "home") renderHome();
  if (id === "attendance") renderAttendance();
  if (id === "staff") renderStaff();
  if (id === "accounts") renderTransactions();
}

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => go(button.dataset.go));
});

function renderHome() {
  const present = attendance.filter(a =>
    a.attendance_date === today &&
    (a.status === "present" || a.status === "half")
  ).length;

  const income = transactions
    .filter(t => t.transaction_date === today && t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expense = transactions
    .filter(t => t.transaction_date === today && t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  $("presentSummary").textContent = `${present}/${staff.length}`;
  $("todaySummary").textContent = money(income - expense);
  $("staffCount").textContent = staff.length;
  $("presentCount").textContent = present;
  $("entryCount").textContent = transactions.length;
}

function renderStaff() {
  $("staffList").innerHTML = staff.length
    ? staff.map(s => `
      <div class="record">
        <div>
          <b>${esc(s.name)}</b>
          <small>${esc(s.phone || "मोबाइल नंबर नहीं")}</small>
          <small>Salary: ${money(s.monthly_salary)}</small>
        </div>
        <span class="pill">कर्मचारी</span>
      </div>
    `).join("")
    : '<p class="empty">अभी कोई कर्मचारी नहीं है।</p>';
}

function renderAttendance() {
  const date = $("attendanceDate").value || today;

  $("attendanceList").innerHTML = staff.length
    ? staff.map(s => {
      const record = attendance.find(a =>
        a.staff_id === s.id && a.attendance_date === date
      );

      const status = record?.status || "absent";

      return `
        <div class="record">
          <div>
            <b>${esc(s.name)}</b>
            <small>${esc(s.phone || "")}</small>
          </div>
          <select data-att="${s.id}">
            <option value="present" ${status === "present" ? "selected" : ""}>Present</option>
            <option value="half" ${status === "half" ? "selected" : ""}>Half Day</option>
            <option value="absent" ${status === "absent" ? "selected" : ""}>Absent</option>
          </select>
        </div>
      `;
    }).join("")
    : '<p class="empty">पहले कर्मचारी जोड़ें।</p>';

  document.querySelectorAll("[data-att]").forEach(el => {
    el.addEventListener("change", () => saveAttendance(el));
  });
}

async function saveAttendance(el) {
  const staffId = el.dataset.att;
  const date = $("attendanceDate").value || today;

  const existing = attendance.find(a =>
    a.staff_id === staffId && a.attendance_date === date
  );

  let result;

  if (existing) {
    result = await db.from("attendance")
      .update({ status: el.value })
      .eq("id", existing.id);
  } else {
    result = await db.from("attendance").insert({
      owner_id: user.id,
      staff_id: staffId,
      attendance_date: date,
      status: el.value
    });
  }

  if (result.error) {
    toast(result.error.message);
    return;
  }

  await startApp();
  toast("हाज़िरी सेव हो गई");
}

$("attendanceDate").addEventListener("change", renderAttendance);

function renderTransactions() {
  const income = transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expense = transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  $("incomeTotal").textContent = money(income);
  $("expenseTotal").textContent = money(expense);

  $("transactionList").innerHTML = transactions.length
    ? transactions.map(t => `
      <div class="record">
        <div>
          <b>${esc(t.note)}</b>
          <small>${esc(t.transaction_date)}</small>
        </div>
        <b>${t.type === "income" ? "+" : "−"}${money(t.amount)}</b>
      </div>
    `).join("")
    : '<p class="empty">अभी कोई लेन-देन नहीं है।</p>';
}

$("transactionForm")?.addEventListener("submit", async e => {
  e.preventDefault();

  const { error } = await db.from("transactions").insert({
    owner_id: user.id,
    note: $("txNote").value.trim(),
    amount: Number($("txAmount").value),
    type: $("txType").value,
    transaction_date: today
  });

  if (error) {
    toast(error.message);
    return;
  }

  e.target.reset();
  await startApp();
  toast("लेन-देन सेव हो गया");
});

$("staffForm").addEventListener("submit", async e => {
  e.preventDefault();

  const { error } = await db.from("staff").insert({
    owner_id: user.id,
    name: $("staffName").value.trim(),
    phone: $("staffPhone").value.trim(),
    monthly_salary: Number($("staffSalary").value || 0),
    joining_date: today,
    status: "active"
  });

  if (error) {
    toast(error.message);
    return;
  }

  e.target.reset();
  await startApp();
  toast("कर्मचारी जोड़ दिया गया");
});

$("loginForm").addEventListener("submit", login);
$("logoutBtn").addEventListener("click", logout);

async function init() {
  const { data, error } = await db.auth.getSession();

  if (error) {
    showLogin();
    return;
  }

  if (data.session) {
    user = data.session.user;
    await startApp();
  } else {
    showLogin();
  }
}

init();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
