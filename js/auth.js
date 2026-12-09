
let currentUser = null;

function loadSession() {
  const id = localStorage.getItem(SESSION_KEY);
  currentUser = id ? users.find(u => u.id === Number(id)) || null : null;
}

function login(email, password) {
  const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
  if (!user) return false;
  currentUser = user;
  localStorage.setItem(SESSION_KEY, user.id);
  return true;
}

function logout() {
  currentUser = null;
  localStorage.removeItem(SESSION_KEY);
}

function hasRole(...roles) {
  return currentUser && roles.includes(currentUser.role);
}

function emailTaken(email) {
  return users.some(u => u.email.toLowerCase() === email.trim().toLowerCase());
}

function myStudents() {
  if (currentUser.role === "parent") return students.filter(s => s.parentId === currentUser.refId);
  if (currentUser.role === "teacher") return students.filter(s => s.teacherId === currentUser.refId);
  return students;
}
function studentName(id) { const s = students.find(x => x.id === id); return s ? s.name : "Unknown student"; }
function parentName(id) { const p = parents.find(x => x.id === id); return p ? p.name : "Unknown parent"; }
function teacherName(id) { const t = teachers.find(x => x.id === id); return t ? t.name : "Not assigned"; }
function userName(id) { const u = users.find(x => x.id === id); return u ? u.name : "Unknown user"; }

function notifyParentOfStudent(studentId, subject) {
  const s = students.find(x => x.id === studentId);
  const p = s && parents.find(x => x.id === s.parentId);
  if (p) simulateEmail(p.email, subject);
}

function createParentAccount(d) {
  const parent = {
    id: nextId(parents), name: d.name.trim(), email: d.email.trim(), phone: d.phone.trim(),
    address: d.address || "", preferredContact: d.preferredContact || "Email"
  };
  parents.push(parent);
  users.push({ id: nextId(users), name: parent.name, email: parent.email, password: d.password, role: "parent", refId: parent.id });
  if (d.childName && d.childName.trim()) {
    const section = d.childSection || "A";
    const teacher = teachers.find(t => t.classAssigned === `${d.childClass}-${section}`);
    students.push({
      id: nextId(students), name: d.childName.trim(), class: String(d.childClass), section,
      parentId: parent.id, teacherId: teacher ? teacher.id : 0
    });
  }
  saveData();
  return parent;
}

function createTeacherAccount(d) {
  const teacher = {
    id: nextId(teachers), name: d.name.trim(), subject: d.subject.trim(), classAssigned: d.classAssigned.trim(),
    email: d.email.trim(), phone: d.phone.trim(), availability: d.availability || ""
  };
  teachers.push(teacher);
  users.push({ id: nextId(users), name: teacher.name, email: teacher.email, password: d.password, role: "teacher", refId: teacher.id });
  students.forEach(s => {
    if (!s.teacherId && `${s.class}-${s.section}` === teacher.classAssigned) s.teacherId = teacher.id;
  });
  saveData();
  return teacher;
}