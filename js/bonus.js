

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  const icon = document.querySelector("#theme-btn i");
  if (icon) icon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
}

function initBonus() {
  applyTheme(localStorage.getItem(THEME_KEY) || "light");
  document.getElementById("theme-btn").addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });


  window.addEventListener("storage", e => {
    if (e.key === STORAGE_KEY && currentUser) { loadData(); route(); }
  });
}

function behaviorSection(s) {
  const notes = (s.behavior || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const canAdd = hasRole("teacher", "admin");
  return `<h4 style="margin-top:20px">Behaviour notes</h4>
    ${notes.length ? notes.map(n => `<div class="list-item"><span>${badge(n.type)} ${esc(n.note)}</span><span class="muted">${formatDate(n.date)}</span></div>`).join("") : `<p class="muted">No notes yet.</p>`}
    ${canAdd ? `<div class="modal-actions"><button class="btn btn-outline btn-sm" data-action="addBehavior" data-id="${s.id}"><i class="fa-solid fa-plus"></i> Add note</button></div>` : ""}`;
}

actions.addBehavior = d => {
  modalForm("Add behaviour note", "saveBehavior",
    selectField("Type", "type", [["Positive", "Positive"], ["Needs attention", "Needs attention"]]) +
    textareaField("Note", "note", "", "required"), "Save", `data-id="${d.id}"`);
};
formHandlers.saveBehavior = form => {
  const d = formData(form);
  const s = students.find(x => x.id === Number(form.dataset.id));
  s.behavior = s.behavior || [];
  s.behavior.push({ date: todayISO(), type: d.type, note: d.note.trim() });
  saveData(); closeModal(); renderStudents(); toast("Note added.");
  notifyParentOfStudent(s.id, "New behaviour note for " + s.name);
};