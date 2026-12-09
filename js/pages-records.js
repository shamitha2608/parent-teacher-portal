
function renderDashboard() {
  const role = currentUser.role;
  const kids = myStudents();
  const kidIds = kids.map(s => s.id);
  const unread = messages.filter(m => m.receiverId === currentUser.id && m.status === "Unread").length;
  const upcoming = meetingsForUser().filter(m => m.date >= todayISO() && m.status !== "Cancelled")
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 4);
  const unpaid = fees.filter(f => (role === "admin" || kidIds.includes(f.studentId)) && f.status !== "Paid");
  const dueTotal = unpaid.reduce((t, f) => t + Number(f.amount), 0);
  const requests = meetingsForUser().filter(m => m.status === "Pending").length;

  let stats;
  if (role === "parent") stats = [["user-graduate", "My children", kids.length], ["envelope", "Unread messages", unread], ["handshake", "Upcoming meetings", upcoming.length], ["indian-rupee-sign", "Fees due", formatMoney(dueTotal)]];
  else if (role === "teacher") stats = [["user-graduate", "My students", kids.length], ["envelope", "Unread messages", unread], ["handshake", "Upcoming meetings", upcoming.length], ["clock", "Meeting requests", requests]];
  else stats = [["users", "Parents", parents.length], ["chalkboard-user", "Teachers", teachers.length], ["user-graduate", "Students", students.length], ["indian-rupee-sign", "Fees pending", formatMoney(dueTotal)]];

  const recent = messages.filter(m => m.receiverId === currentUser.id).sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 4);
  const evs = events.filter(e => e.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);

  const item = (left, right) => `<div class="list-item"><span>${left}</span><span class="muted">${right}</span></div>`;
  const adminCard = role === "admin" ? `
    <div class="card"><h3>System status</h3>
      ${item("Total messages", messages.length)}${item("Total meetings", meetings.length)}${item("User accounts", users.length)}
      <div class="modal-actions"><button class="btn btn-outline btn-sm" data-action="resetDemo"><i class="fa-solid fa-rotate-left"></i> Reset demo data</button></div>
    </div>` : "";

  document.getElementById("dashboard-content").innerHTML = `
    <div class="card"><h3>Welcome back, ${esc(currentUser.name)}</h3>
      <p class="muted">${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p></div>
    <div class="grid grid-4">${stats.map(s => statCard(...s)).join("")}</div>
    <div class="grid grid-3">
      <div class="card"><h3>Recent messages</h3>
        ${recent.length ? recent.map(m => item(`<strong>${esc(userName(m.senderId))}</strong><br>${esc(m.subject)}`, m.status === "Unread" ? badge("Unread") : formatDate(m.timestamp.slice(0, 10)))).join("") : emptyState("No messages yet.")}
      </div>
      <div class="card"><h3>Upcoming meetings</h3>
        ${upcoming.length ? upcoming.map(m => item(`${esc(m.agenda)}`, `${formatDate(m.date)}, ${formatTime(m.time)}`)).join("") : emptyState("No meetings planned.")}
      </div>
      <div class="card"><h3>Events and announcements</h3>
        ${evs.length ? evs.map(e => item(esc(e.title), formatDate(e.date))).join("") : emptyState("Nothing upcoming.")}
      </div>
    </div>
    ${adminCard}`;
}

actions.resetDemo = () => {
  if (!confirm("This erases all changes and restores the sample data. Continue?")) return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(SESSION_KEY);
  location.hash = "";
  location.reload();
};

let academicStudentId = null;

function renderAcademic() {
  const box = document.getElementById("academic-content");
  const list = myStudents();
  if (!list.length) { box.innerHTML = emptyState("No students linked to your account yet."); return; }
  if (!list.some(s => s.id === academicStudentId)) academicStudentId = list[0].id;
  const sid = academicStudentId;
  const canEdit = hasRole("teacher", "admin");
  const recs = academic.filter(a => a.studentId === sid);
  const avg = studentAverage(sid);
  const best = recs.length ? recs.reduce((a, b) => (b.marks > a.marks ? b : a)) : null;
  const low = recs.length ? recs.reduce((a, b) => (b.marks < a.marks ? b : a)) : null;

  const rows = recs.map(a => [
    esc(a.subject),
    `<div style="display:flex;align-items:center;gap:10px"><strong>${a.marks}</strong><div class="progress"><div class="progress-bar" style="width:${a.marks}%"></div></div></div>`,
    badge(a.grade, "info"), esc(a.comments || "-"),
    canEdit ? `<div class="row-actions">${iconBtn("editGrade", a.id, "pen", "Edit grade")}${iconBtn("deleteGrade", a.id, "trash", "Delete grade", "btn-danger")}</div>` : "-"
  ]);

  box.innerHTML = `
    <div class="toolbar">${studentChips(list, sid, "selectAcademicStudent")}
      ${canEdit ? `<button class="btn" data-action="addGrade"><i class="fa-solid fa-plus"></i> Add grade</button>` : ""}</div>
    <div class="grid grid-3">
      ${statCard("chart-line", "Average marks", avg === null ? "-" : avg + "% (" + gradeFromMarks(avg) + ")")}
      ${statCard("trophy", "Strongest subject", best ? esc(best.subject) : "-")}
      ${statCard("triangle-exclamation", "Needs attention", low ? esc(low.subject) : "-")}
    </div>
    ${tableHTML("academic-table", ["Subject", "Marks (out of 100)", "Grade", "Teacher feedback", "Actions"], rows)}`;
}

actions.selectAcademicStudent = d => { academicStudentId = Number(d.id); renderAcademic(); };

function gradeFields(a = {}) {
  return field("Subject", "subject", "text", a.subject || "", "required") +
    field("Marks (0-100)", "marks", "number", a.marks ?? "", 'min="0" max="100" required') +
    textareaField("Feedback for parents", "comments", a.comments || "");
}
actions.addGrade = () => modalForm("Add grade", "saveGrade", gradeFields(), "Save", `data-student="${academicStudentId}"`);
actions.editGrade = d => {
  const a = academic.find(x => x.id === Number(d.id));
  modalForm("Edit grade", "saveGrade", gradeFields(a), "Update", `data-id="${a.id}" data-student="${a.studentId}"`);
};
formHandlers.saveGrade = form => {
  const d = formData(form);
  const marks = Number(d.marks);
  if (isNaN(marks) || marks < 0 || marks > 100) return toast("Marks must be between 0 and 100.", "error");
  const id = Number(form.dataset.id);
  const studentId = Number(form.dataset.student);
  if (id) Object.assign(academic.find(a => a.id === id), { subject: d.subject.trim(), marks, grade: gradeFromMarks(marks), comments: d.comments });
  else academic.push({ id: nextId(academic), studentId, subject: d.subject.trim(), marks, grade: gradeFromMarks(marks), comments: d.comments });
  saveData(); closeModal(); renderAcademic(); toast("Grade saved.");
  notifyParentOfStudent(studentId, `New grade for ${d.subject.trim()}`);
};
actions.deleteGrade = d => {
  if (!confirm("Delete this grade?")) return;
  academic = academic.filter(a => a.id !== Number(d.id));
  saveData(); renderAcademic();
};

let attendanceStudentId = null;
let attendanceDate = todayISO();

function attendanceMarkPanel(list) {
  const rows = list.map(s => {
    const existing = attendance.find(a => a.studentId === s.id && a.date === attendanceDate);
    const current = existing ? existing.status : "Present";
    const radios = ["Present", "Late", "Absent"].map(st =>
      `<label class="radio"><input type="radio" name="st-${s.id}" value="${st}" ${current === st ? "checked" : ""}> ${st}</label>`).join("");
    return [esc(s.name), `${esc(s.class)}-${esc(s.section)}`, `<div class="radio-group">${radios}</div>`];
  });
  return `<form class="card" data-handler="saveAttendance">
    <h3>Mark attendance</h3>
    <div class="toolbar"><div class="form-row"><label for="att-date">Date</label>
      <input type="date" id="att-date" value="${attendanceDate}" max="${todayISO()}" data-change="attendanceDate"></div></div>
    ${tableHTML("mark-table", ["Student", "Class", "Status"], rows)}
    <div class="modal-actions"><button class="btn" type="submit"><i class="fa-solid fa-floppy-disk"></i> Save attendance</button></div></form>`;
}

changeHandlers.attendanceDate = el => { attendanceDate = el.value || todayISO(); renderAttendance(); };

formHandlers.saveAttendance = form => {
  myStudents().forEach(s => {
    const chosen = form.querySelector(`input[name="st-${s.id}"]:checked`);
    if (!chosen) return;
    const existing = attendance.find(a => a.studentId === s.id && a.date === attendanceDate);
    if (existing) existing.status = chosen.value;
    else attendance.push({ id: nextId(attendance), studentId: s.id, date: attendanceDate, status: chosen.value });
  });
  saveData(); renderAttendance(); toast("Attendance saved for " + formatDate(attendanceDate) + ".");
};

function renderAttendance() {
  const box = document.getElementById("attendance-content");
  const list = myStudents();
  if (!list.length) { box.innerHTML = emptyState("No students linked to your account yet."); return; }
  if (!list.some(s => s.id === attendanceStudentId)) attendanceStudentId = list[0].id;
  const sid = attendanceStudentId;
  const recs = attendance.filter(a => a.studentId === sid).sort((a, b) => b.date.localeCompare(a.date));
  const count = st => recs.filter(r => r.status === st).length;
  const pct = attendancePercent(sid);
  const rows = recs.map(r => [formatDate(r.date), new Date(r.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long" }), badge(r.status)]);

  box.innerHTML = (hasRole("teacher", "admin") ? attendanceMarkPanel(list) : "") + `
    <h3 class="section-title">Attendance report</h3>
    <div class="toolbar">${studentChips(list, sid, "selectAttendanceStudent")}</div>
    ${pct !== null && pct < 75 ? `<div class="alert"><i class="fa-solid fa-triangle-exclamation"></i> Attendance is below 75%.</div>` : ""}
    <div class="grid grid-4">
      ${statCard("circle-check", "Present", count("Present"))}${statCard("clock", "Late", count("Late"))}
      ${statCard("circle-xmark", "Absent", count("Absent"))}${statCard("percent", "Attendance", pct === null ? "-" : pct + "%")}
    </div>
    <div class="card"><div class="progress"><div class="progress-bar" style="width:${pct || 0}%"></div></div></div>
    ${tableHTML("attendance-table", ["Date", "Day", "Status"], rows)}`;
}
actions.selectAttendanceStudent = d => { attendanceStudentId = Number(d.id); renderAttendance(); };

function feeStatus(f) {
  if (f.status === "Paid") return "Paid";
  return f.dueDate < todayISO() ? "Overdue" : "Pending";
}

function renderFees() {
  const isAdmin = hasRole("admin");
  const kidIds = myStudents().map(s => s.id);
  const list = fees.filter(f => kidIds.includes(f.studentId)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const sum = arr => arr.reduce((t, f) => t + Number(f.amount), 0);
  const rows = list.map(f => {
    const st = feeStatus(f);
    let acts = "";
    if (st !== "Paid") acts += isAdmin ? iconBtn("markPaid", f.id, "check", "Mark as paid") : `<button class="btn btn-sm" data-action="payFee" data-id="${f.id}"><i class="fa-solid fa-credit-card"></i> Pay</button>`;
    if (isAdmin) acts += iconBtn("deleteFee", f.id, "trash", "Delete fee", "btn-danger");
    return [esc(studentName(f.studentId)), esc(f.feeType), formatMoney(f.amount), formatDate(f.dueDate), f.paidDate ? formatDate(f.paidDate) : "-", badge(st), `<div class="row-actions">${acts || "-"}</div>`];
  });
  document.getElementById("fees-content").innerHTML = `
    <div class="toolbar"><span></span>${isAdmin ? `<button class="btn" data-action="addFee"><i class="fa-solid fa-plus"></i> Add fee</button>` : ""}</div>
    <div class="grid grid-3">
      ${statCard("hourglass-half", "Total due", formatMoney(sum(list.filter(f => f.status !== "Paid"))))}
      ${statCard("circle-check", "Total paid", formatMoney(sum(list.filter(f => f.status === "Paid"))))}
      ${statCard("triangle-exclamation", "Overdue items", list.filter(f => feeStatus(f) === "Overdue").length)}
    </div>
    ${tableHTML("fees-table", ["Student", "Fee", "Amount", "Due date", "Paid on", "Status", "Actions"], rows)}`;
}

actions.payFee = d => {
  const f = fees.find(x => x.id === Number(d.id));
  openModal("Pay fee", `<form data-handler="confirmPayment" data-id="${f.id}">
    <ul class="detail-list">
      <li><span class="muted">Student</span><strong>${esc(studentName(f.studentId))}</strong></li>
      <li><span class="muted">Fee</span><strong>${esc(f.feeType)}</strong></li>
      <li><span class="muted">Amount</span><strong>${formatMoney(f.amount)}</strong></li>
    </ul>
    <div class="form-grid" style="margin-top:16px">${selectField("Payment method", "method", [["UPI", "UPI"], ["Card", "Debit / credit card"], ["Net banking", "Net banking"]])}</div>
    <p class="muted" style="margin-top:12px">This is a demo. No real payment is made.</p>
    <div class="modal-actions"><button type="button" class="btn btn-outline" data-action="closeModal">Cancel</button>
      <button type="submit" class="btn">Pay ${formatMoney(f.amount)}</button></div></form>`);
};

formHandlers.confirmPayment = form => {
  const d = formData(form);
  const f = fees.find(x => x.id === Number(form.dataset.id));
  f.status = "Paid"; f.paidDate = todayISO();
  saveData(); renderFees();
  openModal("Payment receipt", `<div class="receipt"><i class="fa-solid fa-circle-check big-icon"></i>
    <h3>Payment successful</h3>
    <ul class="detail-list" style="text-align:left;margin-top:14px">
      <li><span class="muted">Receipt no.</span><strong>RCPT-${String(f.id).padStart(4, "0")}-${String(Date.now()).slice(-5)}</strong></li>
      <li><span class="muted">Student</span><strong>${esc(studentName(f.studentId))}</strong></li>
      <li><span class="muted">Fee</span><strong>${esc(f.feeType)}</strong></li>
      <li><span class="muted">Amount</span><strong>${formatMoney(f.amount)}</strong></li>
      <li><span class="muted">Method</span><strong>${esc(d.method)}</strong></li>
      <li><span class="muted">Date</span><strong>${formatDate(f.paidDate)}</strong></li>
    </ul>
    <div class="modal-actions"><button class="btn" data-action="closeModal">Done</button></div></div>`);
};

actions.markPaid = d => {
  const f = fees.find(x => x.id === Number(d.id));
  f.status = "Paid"; f.paidDate = todayISO(); saveData(); renderFees(); toast("Marked as paid.");
};
actions.deleteFee = d => {
  if (!confirm("Delete this fee entry?")) return;
  fees = fees.filter(f => f.id !== Number(d.id)); saveData(); renderFees();
};
actions.addFee = () => {
  modalForm("Add fee", "saveFee",
    selectField("Student", "studentId", students.map(s => [s.id, `${s.name} (${s.class}-${s.section})`])) +
    field("Fee type", "feeType", "text", "", "required") +
    field("Amount (INR)", "amount", "number", "", 'min="1" required') +
    field("Due date", "dueDate", "date", "", "required"), "Add fee");
};
formHandlers.saveFee = form => {
  const d = formData(form);
  fees.push({ id: nextId(fees), studentId: Number(d.studentId), feeType: d.feeType.trim(), amount: Number(d.amount), dueDate: d.dueDate, paidDate: "", status: "Pending" });
  saveData(); closeModal(); renderFees(); toast("Fee added.");
  notifyParentOfStudent(Number(d.studentId), "New fee: " + d.feeType.trim());
};

let reportType = "progress";

function buildReport(type) {
  const list = myStudents();
  if (type === "attendance") {
    return { title: "Attendance report", headers: ["Student", "Class", "Present", "Late", "Absent", "Percentage"],
      rows: list.map(s => { const r = attendance.filter(a => a.studentId === s.id); const p = attendancePercent(s.id);
        return [s.name, `${s.class}-${s.section}`, r.filter(a => a.status === "Present").length, r.filter(a => a.status === "Late").length, r.filter(a => a.status === "Absent").length, p === null ? "-" : p + "%"]; }) };
  }
  if (type === "communication") {
    return { title: "Communication report", headers: ["User", "Role", "Sent", "Received", "Unread"],
      rows: users.map(u => [u.name, u.role, messages.filter(m => m.senderId === u.id).length, messages.filter(m => m.receiverId === u.id).length, messages.filter(m => m.receiverId === u.id && m.status === "Unread").length]) };
  }
  if (type === "fees") {
    return { title: "Fee report", headers: ["Student", "Total billed", "Paid", "Pending", "Overdue"],
      rows: list.map(s => { const f = fees.filter(x => x.studentId === s.id); const sum = a => a.reduce((t, x) => t + Number(x.amount), 0);
        return [s.name, formatMoney(sum(f)), formatMoney(sum(f.filter(x => x.status === "Paid"))), formatMoney(sum(f.filter(x => x.status !== "Paid"))), formatMoney(sum(f.filter(x => feeStatus(x) === "Overdue")))]; }) };
  }
  return { title: "Student progress report", headers: ["Student", "Class", "Subjects", "Average marks", "Overall grade", "Attendance"],
    rows: list.map(s => { const avg = studentAverage(s.id); const p = attendancePercent(s.id);
      return [s.name, `${s.class}-${s.section}`, academic.filter(a => a.studentId === s.id).length, avg === null ? "-" : avg, avg === null ? "-" : gradeFromMarks(avg), p === null ? "-" : p + "%"]; }) };
}

function renderReports() {
  const types = [["progress", "Student progress"], ["attendance", "Attendance"]];
  if (hasRole("admin")) types.push(["communication", "Communication"], ["fees", "Fees"]);
  if (!types.some(t => t[0] === reportType)) reportType = "progress";
  const report = buildReport(reportType);
  document.getElementById("reports-content").innerHTML = `
    <div class="toolbar">
      <select data-change="reportType" style="max-width:260px" aria-label="Report type">
        ${types.map(([v, t]) => `<option value="${v}" ${v === reportType ? "selected" : ""}>${t}</option>`).join("")}
      </select>
      <div class="row-actions">
        <button class="btn btn-outline" data-action="exportReport"><i class="fa-solid fa-file-csv"></i> Export CSV</button>
        <button class="btn" data-action="printReport"><i class="fa-solid fa-file-pdf"></i> Print / Save PDF</button>
      </div>
    </div>
    <h3 class="section-title">${esc(report.title)}</h3>
    <p class="muted">Generated on ${formatDate(todayISO())}</p><br>
    ${tableHTML("report-table", report.headers, report.rows.map(r => r.map(esc)))}`;
}
changeHandlers.reportType = el => { reportType = el.value; renderReports(); };
actions.exportReport = () => {
  const r = buildReport(reportType);
  downloadCSV(`${r.title}.csv`, [r.headers, ...r.rows]);
  toast("CSV downloaded.");
};
actions.printReport = () => window.print();