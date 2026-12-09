
const STORAGE_KEY = "ptc_data_v1";
const SESSION_KEY = "ptc_session_v1";
const THEME_KEY = "ptc_theme_v1";


const actions = {};         
const formHandlers = {};   
const changeHandlers = {}; 

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    users, parents, teachers, students, messages, academic, attendance, fees, events, meetings
  }));
}

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const s = JSON.parse(raw);
    users = s.users; parents = s.parents; teachers = s.teachers; students = s.students;
    messages = s.messages; academic = s.academic; attendance = s.attendance;
    fees = s.fees; events = s.events; meetings = s.meetings;
  } catch (error) {
    console.error("Saved data was damaged. Using sample data.", error);
  }
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function nextId(list) {
  return list.length ? Math.max(...list.map(item => item.id)) + 1 : 1;
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function nowStamp() {
  const d = new Date();
  return `${todayISO()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatDate(iso) {
  if (!iso) return "-";
  return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatTime(t) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function formatStamp(ts) {
  return `${formatDate(ts.slice(0, 10))}, ${formatTime(ts.slice(11, 16))}`;
}

function formatMoney(n) {
  return "₹" + Number(n).toLocaleString("en-IN");
}

function initials(name) {
  return name.split(" ").filter(w => !/^(mr|mrs|ms|dr)\.?$/i.test(w)).map(w => w[0]).slice(0, 2).join("").toUpperCase();
}

function gradeFromMarks(m) {
  if (m >= 90) return "A+";
  if (m >= 80) return "A";
  if (m >= 70) return "B+";
  if (m >= 60) return "B";
  if (m >= 50) return "C";
  return "D";
}

function studentAverage(id) {
  const r = academic.filter(a => a.studentId === id);
  return r.length ? Math.round(r.reduce((t, a) => t + a.marks, 0) / r.length) : null;
}

function attendancePercent(id) {
  const r = attendance.filter(a => a.studentId === id);
  if (!r.length) return null;
  return Math.round(r.filter(a => a.status !== "Absent").length / r.length * 100);
}

function statusType(status) {
  if (["Paid", "Confirmed", "Present", "Read", "Positive"].includes(status)) return "success";
  if (["Pending", "Unread", "Late", "Scheduled", "Needs attention"].includes(status)) return "warning";
  if (["Overdue", "Cancelled", "Absent"].includes(status)) return "danger";
  return "info";
}
function badge(text, type) {
  return `<span class="badge badge-${type || statusType(text)}">${esc(text)}</span>`;
}

function emptyState(text) {
  return `<div class="empty"><i class="fa-regular fa-folder-open"></i>${esc(text)}</div>`;
}

function statCard(icon, label, value) {
  return `<div class="stat-card"><div class="stat-icon"><i class="fa-solid fa-${icon}"></i></div>
    <div><div class="stat-value">${value}</div><div class="stat-label">${esc(label)}</div></div></div>`;
}

function iconBtn(action, id, icon, label, cls = "btn-outline") {
  return `<button class="btn btn-sm ${cls}" data-action="${action}" data-id="${id}" title="${label}" aria-label="${label}"><i class="fa-solid fa-${icon}"></i></button>`;
}

function tableHTML(id, headers, rows) {
  if (!rows.length) return emptyState("Nothing to show yet.");
  const head = headers.map(h => `<th>${h}</th>`).join("");
  const body = rows.map(r => `<tr>${r.map((c, i) => `<td data-label="${headers[i]}">${c}</td>`).join("")}</tr>`).join("");
  return `<div class="table-wrap"><table id="${id}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function studentChips(list, selectedId, action) {
  return `<div class="chips">${list.map(s =>
    `<button type="button" class="chip ${s.id === selectedId ? "active" : ""}" data-action="${action}" data-id="${s.id}">${esc(s.name)} <small>${esc(s.class)}-${esc(s.section)}</small></button>`
  ).join("")}</div>`;
}

function field(label, name, type = "text", value = "", attrs = "") {
  return `<div class="form-row"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}></div>`;
}
function textareaField(label, name, value = "", attrs = "") {
  return `<div class="form-row full"><label for="f-${name}">${label}</label><textarea id="f-${name}" name="${name}" ${attrs}>${esc(value)}</textarea></div>`;
}
function selectField(label, name, options, selected = "", attrs = "") {
  const opts = options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(selected) ? "selected" : ""}>${esc(t)}</option>`).join("");
  return `<div class="form-row"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}" ${attrs}>${opts}</select></div>`;
}
function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function openModal(title, bodyHtml) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = bodyHtml;
  document.getElementById("modal").classList.remove("hidden");
}
function closeModal() {
  document.getElementById("modal").classList.add("hidden");
}
actions.closeModal = closeModal;

function modalForm(title, handler, fields, submitLabel = "Save", extraAttrs = "") {
  openModal(title, `<form data-handler="${handler}" ${extraAttrs}>
    <div class="form-grid">${fields}</div>
    <div class="modal-actions">
      <button type="button" class="btn btn-outline" data-action="closeModal">Cancel</button>
      <button type="submit" class="btn">${submitLabel}</button>
    </div></form>`);
}

function toast(message, type = "success") {
  const icons = { success: "circle-check", error: "circle-exclamation", info: "envelope" };
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.innerHTML = `<i class="fa-solid fa-${icons[type] || icons.success}"></i><span>${esc(message)}</span>`;
  document.getElementById("toast-container").appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function simulateEmail(to, subject) {
  toast(`Email sent to ${to}: "${subject}" (simulated)`, "info");
}

function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}