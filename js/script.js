

const pageRenderers = {
  dashboard: renderDashboard, parents: renderParents, teachers: renderTeachers, students: renderStudents,
  messages: renderMessages, academic: renderAcademic, attendance: renderAttendance, fees: renderFees,
  events: renderEvents, meetings: renderMeetings, reports: renderReports
};

function allowedPages() {
  return [...document.querySelectorAll(".nav-links a[data-role]")]
    .filter(a => a.dataset.role.split(" ").includes(currentUser.role))
    .map(a => a.getAttribute("href").slice(1));
}

function applyRoleToNav() {
  document.querySelectorAll(".nav-links a[data-role]").forEach(a => {
    a.parentElement.classList.toggle("hidden", !a.dataset.role.split(" ").includes(currentUser.role));
  });
}

function updateNotifications() {
  if (!currentUser) return;
  let count = messages.filter(m => m.receiverId === currentUser.id && m.status === "Unread").length;
  if (currentUser.role === "teacher") count += meetings.filter(m => m.teacherId === currentUser.refId && m.status === "Pending").length;
  const badgeEl = document.getElementById("notif-badge");
  badgeEl.textContent = count;
  badgeEl.classList.toggle("hidden", count === 0);
}

function route() {
  if (!currentUser) return;
  let id = location.hash.slice(1) || "dashboard";
  if (!pageRenderers[id] || !allowedPages().includes(id)) id = "dashboard";
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === id));
  document.querySelectorAll(".nav-links a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
  pageRenderers[id]();
  updateNotifications();
  document.getElementById("nav-links").classList.remove("open");
  window.scrollTo({ top: 0 });
}

function startApp() {
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("user-chip").textContent = `${currentUser.name} (${currentUser.role})`;
  applyRoleToNav();
  route();
}

function showLogin() {
  document.getElementById("app").classList.add("hidden");
  document.getElementById("login-screen").classList.remove("hidden");
}


document.addEventListener("click", e => {
  if (e.target.id === "modal") return closeModal();
  const el = e.target.closest("[data-action]");
  if (el && actions[el.dataset.action]) actions[el.dataset.action](el.dataset, el);
});
document.addEventListener("submit", e => {
  const name = e.target.dataset.handler;
  if (name && formHandlers[name]) { e.preventDefault(); formHandlers[name](e.target); }
});
document.addEventListener("change", e => {
  const name = e.target.dataset.change;
  if (name && changeHandlers[name]) changeHandlers[name](e.target);
});
document.addEventListener("input", e => {          // search boxes above tables
  const tableId = e.target.dataset.filterTable;
  if (!tableId) return;
  const q = e.target.value.toLowerCase();
  document.querySelectorAll(`#${tableId} tbody tr`).forEach(tr => {
    tr.style.display = tr.textContent.toLowerCase().includes(q) ? "" : "none";
  });
});
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
window.addEventListener("hashchange", route);


document.getElementById("login-form").addEventListener("submit", e => {
  e.preventDefault();
  const ok = login(document.getElementById("login-email").value, document.getElementById("login-password").value);
  if (!ok) return toast("Incorrect email or password.", "error");
  e.target.reset();
  location.hash = "#dashboard";
  startApp();
  toast(`Welcome, ${currentUser.name}.`);
});

document.getElementById("auth-toggle").addEventListener("click", e => {
  e.preventDefault();
  const registering = document.getElementById("register-form").classList.toggle("hidden") === false;
  document.getElementById("login-form").classList.toggle("hidden", registering);
  document.getElementById("auth-subtitle").textContent = registering ? "Create your account" : "Sign in to continue";
  e.target.textContent = registering ? "Already have an account? Sign in" : "New here? Create an account";
});

document.getElementById("reg-role").addEventListener("change", e => {
  document.getElementById("reg-parent-fields").classList.toggle("hidden", e.target.value !== "parent");
  document.getElementById("reg-teacher-fields").classList.toggle("hidden", e.target.value !== "teacher");
});

document.getElementById("register-form").addEventListener("submit", e => {
  e.preventDefault();
  const v = id => document.getElementById(id).value.trim();
  const role = v("reg-role");
  if (emailTaken(v("reg-email"))) return toast("That email is already registered.", "error");
  const base = { name: v("reg-name"), email: v("reg-email"), phone: v("reg-phone"), password: document.getElementById("reg-password").value };
  if (role === "parent") {
    if (v("reg-child") && !v("reg-class")) return toast("Please enter the child's class.", "error");
    createParentAccount({ ...base, childName: v("reg-child"), childClass: v("reg-class"), childSection: v("reg-section") });
  } else {
    if (!v("reg-subject") || !v("reg-assigned")) return toast("Please enter subject and class assigned.", "error");
    createTeacherAccount({ ...base, subject: v("reg-subject"), classAssigned: v("reg-assigned"), availability: v("reg-availability") });
  }
  login(base.email, base.password);
  location.hash = "#dashboard";
  startApp();
  toast("Account created. Welcome!");
});

document.getElementById("logout-btn").addEventListener("click", e => {
  e.preventDefault();
  logout();
  location.hash = "";
  showLogin();
});

document.getElementById("menu-toggle").addEventListener("click", () => {
  document.getElementById("nav-links").classList.toggle("open");
});
document.getElementById("notif-btn").addEventListener("click", () => { location.hash = "#messages"; });


loadData();
loadSession();
if (typeof initBonus === "function") initBonus();
if (currentUser) startApp(); else showLogin();