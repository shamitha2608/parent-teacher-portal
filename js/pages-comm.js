
let messageTab = "inbox";
let composePrefill = null;

function messageRecipients() {
  return users.filter(u => {
    if (u.id === currentUser.id) return false;
    if (currentUser.role === "admin") return true;
    if (currentUser.role === "parent") return u.role === "teacher" || u.role === "admin";
    return u.role === "parent" || u.role === "admin";
  });
}

function messageList(tab) {
  let list;
  if (tab === "inbox") list = messages.filter(m => m.receiverId === currentUser.id);
  else if (tab === "outbox") list = messages.filter(m => m.senderId === currentUser.id);
  else list = messages.slice();
  list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  if (!list.length) return emptyState("No messages here yet.");
  return `<div class="msg-list">${list.map(m => {
    const who = tab === "inbox" ? userName(m.senderId)
      : tab === "outbox" ? "To: " + userName(m.receiverId)
      : `${userName(m.senderId)} to ${userName(m.receiverId)}`;
    const unread = tab === "inbox" && m.status === "Unread";
    return `<button class="msg-item ${unread ? "unread" : ""}" data-action="openMessage" data-id="${m.id}">
      <div class="msg-top"><strong>${esc(who)}</strong><span class="muted">${formatStamp(m.timestamp)}</span></div>
      <div class="msg-subject">${esc(m.subject)}</div>
      <div class="muted">${esc(m.body.slice(0, 90))}${m.body.length > 90 ? "..." : ""}</div></button>`;
  }).join("")}</div>`;
}

function composeForm() {
  const to = composePrefill ? composePrefill.to : "";
  const subject = composePrefill ? composePrefill.subject : "";
  return `<form class="card" data-handler="sendMessage"><div class="form-grid">
    ${selectField("To", "to", messageRecipients().map(u => [u.id, `${u.name} (${u.role})`]), to, "required")}
    ${field("Subject", "subject", "text", subject, "required")}
    ${textareaField("Message", "body", "", "required")}
    </div><div class="modal-actions"><button class="btn" type="submit"><i class="fa-solid fa-paper-plane"></i> Send message</button></div></form>`;
}

function renderMessages() {
  const tabs = [["inbox", "Inbox", "inbox"], ["outbox", "Outbox", "paper-plane"], ["compose", "Compose", "pen"]];
  if (hasRole("admin")) tabs.push(["all", "All messages", "eye"]);
  const unread = messages.filter(m => m.receiverId === currentUser.id && m.status === "Unread").length;
  const tabsHtml = tabs.map(([key, label, icon]) =>
    `<button class="tab ${messageTab === key ? "active" : ""}" data-action="msgTab" data-tab="${key}"><i class="fa-solid fa-${icon}"></i> ${label}${key === "inbox" && unread ? ` (${unread})` : ""}</button>`).join("");
  document.getElementById("messages-content").innerHTML =
    `<div class="tabs">${tabsHtml}</div>` + (messageTab === "compose" ? composeForm() : messageList(messageTab));
}

actions.msgTab = d => { messageTab = d.tab; composePrefill = null; renderMessages(); };

actions.openMessage = d => {
  const m = messages.find(x => x.id === Number(d.id));
  if (m.receiverId === currentUser.id && m.status === "Unread") {
    m.status = "Read"; saveData(); updateNotifications(); renderMessages();
  }
  openModal(m.subject, `
    <p class="muted">From <strong>${esc(userName(m.senderId))}</strong> to <strong>${esc(userName(m.receiverId))}</strong><br>${formatStamp(m.timestamp)}</p>
    <div class="msg-body">${esc(m.body)}</div>
    <div class="modal-actions">
      <button class="btn btn-outline" data-action="closeModal">Close</button>
      ${m.receiverId === currentUser.id ? `<button class="btn" data-action="replyMessage" data-id="${m.id}"><i class="fa-solid fa-reply"></i> Reply</button>` : ""}
    </div>`);
};

actions.replyMessage = d => {
  const m = messages.find(x => x.id === Number(d.id));
  closeModal();
  messageTab = "compose";
  composePrefill = { to: m.senderId, subject: m.subject.startsWith("Re: ") ? m.subject : "Re: " + m.subject };
  renderMessages();
};

formHandlers.sendMessage = form => {
  const d = formData(form);
  const receiver = users.find(u => u.id === Number(d.to));
  messages.push({
    id: nextId(messages), senderId: currentUser.id, receiverId: receiver.id,
    subject: d.subject.trim(), body: d.body.trim(), timestamp: nowStamp(), status: "Unread"
  });
  saveData();
  messageTab = "outbox"; composePrefill = null;
  renderMessages();
  toast("Message sent.");
  simulateEmail(receiver.email, d.subject.trim());
};

let eventFilter = "All";

function renderEvents() {
  const canPost = hasRole("teacher", "admin");
  const list = events.filter(e => eventFilter === "All" || e.type === eventFilter)
    .sort((a, b) => a.date.localeCompare(b.date));
  const cards = list.map(e => {
    const d = new Date(e.date + "T00:00:00");
    return `<div class="card event-card ${e.date < todayISO() ? "past" : ""}">
      <div class="date-block"><strong>${d.getDate()}</strong><span>${d.toLocaleDateString("en-IN", { month: "short" })}</span></div>
      <div class="event-body">
        <h3>${esc(e.title)} ${badge(e.type, e.type === "Event" ? "info" : "warning")}</h3>
        <p class="muted">${formatDate(e.date)}</p>
        <p>${esc(e.description)}</p>
      </div>
      ${canPost ? iconBtn("deleteEvent", e.id, "trash", "Delete", "btn-danger") : ""}
    </div>`;
  }).join("");
  document.getElementById("events-content").innerHTML = `
    <div class="toolbar">
      <select data-change="eventFilter" style="max-width:220px" aria-label="Filter events">
        ${["All", "Event", "Announcement"].map(t => `<option ${t === eventFilter ? "selected" : ""}>${t}</option>`).join("")}
      </select>
      ${canPost ? `<button class="btn" data-action="addEvent"><i class="fa-solid fa-plus"></i> Post new</button>` : ""}
    </div>
    ${cards || emptyState("No events or announcements.")}`;
}

changeHandlers.eventFilter = el => { eventFilter = el.value; renderEvents(); };

actions.addEvent = () => {
  modalForm("Post event or announcement", "saveEvent",
    field("Title", "title", "text", "", "required") +
    field("Date", "date", "date", todayISO(), "required") +
    selectField("Type", "type", [["Event", "Event"], ["Announcement", "Announcement"]]) +
    textareaField("Description", "description", "", "required"), "Post");
};
formHandlers.saveEvent = form => {
  const d = formData(form);
  events.push({ id: nextId(events), title: d.title.trim(), date: d.date, description: d.description.trim(), type: d.type });
  saveData(); closeModal(); renderEvents(); toast("Posted.");
  simulateEmail("all parents", d.title.trim());
};
actions.deleteEvent = d => {
  if (!confirm("Delete this post?")) return;
  events = events.filter(e => e.id !== Number(d.id));
  saveData(); renderEvents();
};

let calMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
const TIME_SLOTS = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "14:00", "14:30", "15:00", "15:30"];

function meetingsForUser() {
  if (currentUser.role === "parent") return meetings.filter(m => m.parentId === currentUser.refId);
  if (currentUser.role === "teacher") return meetings.filter(m => m.teacherId === currentUser.refId);
  return meetings.slice();
}

function calendarHTML(mine) {
  const y = calMonth.getFullYear(), mo = calMonth.getMonth();
  const firstDay = new Date(y, mo, 1).getDay();
  const daysInMonth = new Date(y, mo + 1, 0).getDate();
  const label = calMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  let cells = "";
  for (let i = 0; i < firstDay; i++) cells += `<div class="cal-day empty-cell"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${y}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const today = mine.filter(m => m.date === key && m.status !== "Cancelled");
    const tip = today.map(m => `${formatTime(m.time)} ${m.agenda}`).join(" | ");
    cells += `<div class="cal-day ${key === todayISO() ? "today" : ""} ${today.length ? "has" : ""}" title="${esc(tip)}">${d}${today.length ? `<span class="cal-dot"></span>` : ""}</div>`;
  }
  const dows = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(x => `<div class="cal-dow">${x}</div>`).join("");
  return `<div class="card calendar">
    <div class="cal-head">
      <button class="icon-btn" data-action="calPrev" aria-label="Previous month"><i class="fa-solid fa-chevron-left"></i></button>
      <strong>${label}</strong>
      <button class="icon-btn" data-action="calNext" aria-label="Next month"><i class="fa-solid fa-chevron-right"></i></button>
    </div>
    <div class="cal-grid">${dows}${cells}</div></div>`;
}

function renderMeetings() {
  const mine = meetingsForUser().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const rows = mine.map(m => {
    const who = currentUser.role === "parent" ? teacherName(m.teacherId)
      : currentUser.role === "teacher" ? parentName(m.parentId)
      : `${parentName(m.parentId)} / ${teacherName(m.teacherId)}`;
    let acts = "";
    if (m.status === "Pending" && hasRole("teacher", "admin")) acts += iconBtn("confirmMeeting", m.id, "check", "Confirm meeting", "btn-outline");
    if (m.status !== "Cancelled") acts += iconBtn("cancelMeeting", m.id, "xmark", "Cancel meeting", "btn-danger");
    return [formatDate(m.date), formatTime(m.time), esc(who), esc(m.agenda), badge(m.status), `<div class="row-actions">${acts}</div>`];
  });
  document.getElementById("meetings-content").innerHTML = `
    <div class="toolbar"><span class="muted">Dates with a pink dot have meetings.</span>
      <button class="btn" data-action="scheduleMeeting"><i class="fa-solid fa-calendar-plus"></i> Schedule meeting</button></div>
    ${calendarHTML(mine)}
    ${tableHTML("meetings-table", ["Date", "Time", "With", "Agenda", "Status", "Actions"], rows)}`;
}

actions.calPrev = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderMeetings(); };
actions.calNext = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderMeetings(); };

actions.scheduleMeeting = () => {
  let who = "";
  if (hasRole("parent", "admin")) who += selectField("Teacher", "teacherId", teachers.map(t => [t.id, `${t.name} (${t.subject})`]), "", "required");
  if (hasRole("teacher", "admin")) {
    const own = currentUser.role === "teacher"
      ? parents.filter(p => students.some(s => s.parentId === p.id && s.teacherId === currentUser.refId)) : parents;
    who += selectField("Parent", "parentId", (own.length ? own : parents).map(p => [p.id, p.name]), "", "required");
  }
  modalForm("Schedule a meeting", "saveMeeting",
    who + field("Date", "date", "date", "", `min="${todayISO()}" required`) +
    selectField("Time", "time", TIME_SLOTS.map(t => [t, formatTime(t)])) +
    textareaField("Agenda", "agenda", "", "required"), "Schedule");
};

formHandlers.saveMeeting = form => {
  const d = formData(form);
  const parentId = currentUser.role === "parent" ? currentUser.refId : Number(d.parentId);
  const teacherId = currentUser.role === "teacher" ? currentUser.refId : Number(d.teacherId);
  if (d.date < todayISO()) return toast("Please choose today or a future date.", "error");
  if (meetings.some(m => m.teacherId === teacherId && m.date === d.date && m.time === d.time && m.status !== "Cancelled"))
    return toast("That teacher already has a meeting at this time.", "error");
  const status = currentUser.role === "parent" ? "Pending" : "Confirmed";
  meetings.push({ id: nextId(meetings), parentId, teacherId, date: d.date, time: d.time, agenda: d.agenda.trim(), status });
  saveData(); closeModal(); renderMeetings(); updateNotifications();
  toast(status === "Pending" ? "Meeting requested. Waiting for teacher confirmation." : "Meeting scheduled.");
  const other = currentUser.role === "parent" ? teachers.find(t => t.id === teacherId) : parents.find(p => p.id === parentId);
  if (other) simulateEmail(other.email, "Meeting on " + formatDate(d.date));
};

actions.confirmMeeting = d => {
  const m = meetings.find(x => x.id === Number(d.id));
  m.status = "Confirmed"; saveData(); renderMeetings(); updateNotifications();
  toast("Meeting confirmed.");
  const p = parents.find(x => x.id === m.parentId);
  if (p) simulateEmail(p.email, "Meeting confirmed for " + formatDate(m.date));
};
actions.cancelMeeting = d => {
  if (!confirm("Cancel this meeting?")) return;
  meetings.find(x => x.id === Number(d.id)).status = "Cancelled";
  saveData(); renderMeetings(); updateNotifications(); toast("Meeting cancelled.");
};