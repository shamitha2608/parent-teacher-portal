
function removeStudentData(studentId) {
  academic = academic.filter(a => a.studentId !== studentId);
  attendance = attendance.filter(a => a.studentId !== studentId);
  fees = fees.filter(f => f.studentId !== studentId);
  students = students.filter(s => s.id !== studentId);
}

function renderParents() {
  const rows = parents.map(p => {
    const kids = students.filter(s => s.parentId === p.id).map(s => esc(s.name)).join(", ") || "-";
    return [esc(p.name), esc(p.email), esc(p.phone), kids, esc(p.preferredContact),
      `<div class="row-actions">${iconBtn("editParent", p.id, "pen", "Edit parent")}${iconBtn("deleteParent", p.id, "trash", "Delete parent", "btn-danger")}</div>`];
  });
  document.getElementById("parents-content").innerHTML = `
    <div class="toolbar">
      <input class="search" type="search" placeholder="Search parents..." data-filter-table="parents-table">
      <button class="btn" data-action="addParent"><i class="fa-solid fa-user-plus"></i> Register parent</button>
    </div>
    ${tableHTML("parents-table", ["Name", "Email", "Phone", "Children", "Contact via", "Actions"], rows)}`;
}

actions.addParent = () => {
  modalForm("Register parent", "saveNewParent",
    field("Full name", "name", "text", "", "required") +
    field("Email", "email", "email", "", "required") +
    field("Phone", "phone", "tel", "", "required") +
    field("Home address", "address") +
    selectField("Preferred contact", "preferredContact", [["Email", "Email"], ["Phone", "Phone"], ["SMS", "SMS"]]) +
    field("Password (minimum 6)", "password", "password", "", "required minlength=6") +
    field("Child name (optional)", "childName") +
    field("Child class (1-12)", "childClass", "number", "", 'min="1" max="12"') +
    selectField("Section", "childSection", [["A", "A"], ["B", "B"], ["C", "C"], ["D", "D"]]),
    "Register");
};

formHandlers.saveNewParent = form => {
  const d = formData(form);
  if (emailTaken(d.email)) return toast("That email is already registered.", "error");
  if (d.childName && !d.childClass) return toast("Please enter the child's class.", "error");
  createParentAccount(d);
  closeModal(); renderParents(); toast("Parent registered.");
};

actions.editParent = d => {
  const p = parents.find(x => x.id === Number(d.id));
  modalForm("Edit parent", "updateParent",
    field("Full name", "name", "text", p.name, "required") +
    field("Phone", "phone", "tel", p.phone, "required") +
    field("Home address", "address", "text", p.address) +
    selectField("Preferred contact", "preferredContact", [["Email", "Email"], ["Phone", "Phone"], ["SMS", "SMS"]], p.preferredContact),
    "Update", `data-id="${p.id}"`);
};

formHandlers.updateParent = form => {
  const d = formData(form);
  const p = parents.find(x => x.id === Number(form.dataset.id));
  Object.assign(p, { name: d.name, phone: d.phone, address: d.address, preferredContact: d.preferredContact });
  const u = users.find(x => x.role === "parent" && x.refId === p.id);
  if (u) u.name = p.name;
  saveData(); closeModal(); renderParents(); toast("Parent updated.");
};

actions.deleteParent = d => {
  if (!confirm("Delete this parent, their children and all linked records?")) return;
  const id = Number(d.id);
  students.filter(s => s.parentId === id).forEach(s => removeStudentData(s.id));
  meetings = meetings.filter(m => m.parentId !== id);
  users = users.filter(u => !(u.role === "parent" && u.refId === id));
  parents = parents.filter(p => p.id !== id);
  saveData(); renderParents(); toast("Parent deleted.");
};


function renderTeachers() {
  const rows = teachers.map(t => [
    esc(t.name), esc(t.subject), esc(t.classAssigned), esc(t.email), esc(t.phone), esc(t.availability),
    `<div class="row-actions">${iconBtn("editTeacher", t.id, "pen", "Edit teacher")}${iconBtn("deleteTeacher", t.id, "trash", "Delete teacher", "btn-danger")}</div>`
  ]);
  document.getElementById("teachers-content").innerHTML = `
    <div class="toolbar">
      <input class="search" type="search" placeholder="Search teachers..." data-filter-table="teachers-table">
      <button class="btn" data-action="addTeacher"><i class="fa-solid fa-user-plus"></i> Register teacher</button>
    </div>
    ${tableHTML("teachers-table", ["Name", "Subject", "Class", "Email", "Phone", "Availability", "Actions"], rows)}`;
}

function teacherFields(t = {}) {
  return field("Full name", "name", "text", t.name || "", "required") +
    field("Subject", "subject", "text", t.subject || "", "required") +
    field("Class assigned (example 5-A)", "classAssigned", "text", t.classAssigned || "", "required") +
    field("Phone", "phone", "tel", t.phone || "", "required") +
    field("Availability", "availability", "text", t.availability || "");
}

actions.addTeacher = () => {
  modalForm("Register teacher", "saveNewTeacher",
    teacherFields() + field("Email", "email", "email", "", "required") +
    field("Password (minimum 6)", "password", "password", "", "required minlength=6"), "Register");
};
formHandlers.saveNewTeacher = form => {
  const d = formData(form);
  if (emailTaken(d.email)) return toast("That email is already registered.", "error");
  createTeacherAccount(d);
  closeModal(); renderTeachers(); toast("Teacher registered.");
};

actions.editTeacher = d => {
  const t = teachers.find(x => x.id === Number(d.id));
  modalForm("Edit teacher", "updateTeacher", teacherFields(t), "Update", `data-id="${t.id}"`);
};
formHandlers.updateTeacher = form => {
  const d = formData(form);
  const t = teachers.find(x => x.id === Number(form.dataset.id));
  Object.assign(t, { name: d.name, subject: d.subject, classAssigned: d.classAssigned, phone: d.phone, availability: d.availability });
  const u = users.find(x => x.role === "teacher" && x.refId === t.id);
  if (u) u.name = t.name;
  saveData(); closeModal(); renderTeachers(); toast("Teacher updated.");
};

actions.deleteTeacher = d => {
  if (!confirm("Delete this teacher? Their students will become unassigned.")) return;
  const id = Number(d.id);
  students.forEach(s => { if (s.teacherId === id) s.teacherId = 0; });
  meetings = meetings.filter(m => m.teacherId !== id);
  users = users.filter(u => !(u.role === "teacher" && u.refId === id));
  teachers = teachers.filter(t => t.id !== id);
  saveData(); renderTeachers(); toast("Teacher deleted.");
};


let selectedStudentId = null;

function renderStudents() {
  const box = document.getElementById("students-content");
  const list = myStudents();
  const addBtn = hasRole("admin") ? `<button class="btn" data-action="addStudent"><i class="fa-solid fa-plus"></i> Add student</button>` : "";
  if (!list.length) {
    box.innerHTML = `<div class="toolbar"><span></span>${addBtn}</div>${emptyState("No students linked to your account yet.")}`;
    return;
  }
  if (!list.some(s => s.id === selectedStudentId)) selectedStudentId = list[0].id;
  const s = list.find(x => x.id === selectedStudentId);

  const avg = studentAverage(s.id);
  const att = attendancePercent(s.id);
  const due = fees.filter(f => f.studentId === s.id && f.status !== "Paid").reduce((t, f) => t + Number(f.amount), 0);
  const parent = parents.find(p => p.id === s.parentId);
  const teacher = teachers.find(t => t.id === s.teacherId);
  const grades = academic.filter(a => a.studentId === s.id);
  const gradeRows = grades.map(a => [esc(a.subject), a.marks, badge(a.grade, "info")]);

  box.innerHTML = `
    <div class="toolbar">${studentChips(list, s.id, "selectStudent")}${addBtn}</div>
    <div class="card">
      <div class="profile-head">
        <div class="avatar">${esc(initials(s.name))}</div>
        <div><h3>${esc(s.name)}</h3><p class="muted">Class ${esc(s.class)}-${esc(s.section)}</p></div>
        ${hasRole("admin") ? `<div style="margin-left:auto">${iconBtn("deleteStudent", s.id, "trash", "Delete student", "btn-danger")}</div>` : ""}
      </div>
      <div class="grid grid-3">
        ${statCard("chart-line", "Average marks", avg === null ? "-" : avg + "%")}
        ${statCard("calendar-check", "Attendance", att === null ? "-" : att + "%")}
        ${statCard("indian-rupee-sign", "Fees due", formatMoney(due))}
      </div>
      <div class="grid grid-2">
        <div>
          <h4>Details</h4>
          <ul class="detail-list">
            <li><span class="muted">Parent</span><strong>${esc(parent ? parent.name : "-")}</strong></li>
            <li><span class="muted">Parent phone</span><strong>${esc(parent ? parent.phone : "-")}</strong></li>
            <li><span class="muted">Class teacher</span><strong>${esc(teacher ? teacher.name : "Not assigned")}</strong></li>
            <li><span class="muted">Teacher email</span><strong>${esc(teacher ? teacher.email : "-")}</strong></li>
          </ul>
        </div>
        <div>
          <h4>Academic snapshot</h4>
          ${grades.length ? tableHTML("snapshot-table", ["Subject", "Marks", "Grade"], gradeRows) : emptyState("No grades recorded yet.")}
        </div>
      </div>
      ${typeof behaviorSection === "function" ? behaviorSection(s) : ""}
    </div>`;
}

actions.selectStudent = d => { selectedStudentId = Number(d.id); renderStudents(); };

actions.addStudent = () => {
  modalForm("Add student", "saveStudent",
    field("Student name", "name", "text", "", "required") +
    field("Class (1-12)", "class", "number", "", 'min="1" max="12" required') +
    selectField("Section", "section", [["A", "A"], ["B", "B"], ["C", "C"], ["D", "D"]]) +
    selectField("Parent", "parentId", parents.map(p => [p.id, p.name])) +
    selectField("Class teacher", "teacherId", [[0, "Not assigned"], ...teachers.map(t => [t.id, t.name])]),
    "Add student");
};
formHandlers.saveStudent = form => {
  const d = formData(form);
  if (!parents.length) return toast("Register a parent first.", "error");
  students.push({ id: nextId(students), name: d.name.trim(), class: String(d.class), section: d.section, parentId: Number(d.parentId), teacherId: Number(d.teacherId) });
  saveData(); closeModal(); renderStudents(); toast("Student added.");
};
actions.deleteStudent = d => {
  if (!confirm("Delete this student and all their records?")) return;
  removeStudentData(Number(d.id));
  saveData(); renderStudents(); toast("Student deleted.");
};