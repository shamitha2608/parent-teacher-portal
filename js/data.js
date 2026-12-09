// ===== USERS (used for login) =====
// role decides which menu items and features a person sees
let users = [
  { id: 1, name: "Mrs. Priya Sharma", email: "parent@demo.com", password: "parent123", role: "parent", refId: 1 },
  { id: 2, name: "Mr. Suresh Kumar", email: "teacher@demo.com", password: "teacher123", role: "teacher", refId: 1 },
  { id: 3, name: "Administrator", email: "admin@demo.com", password: "admin123", role: "admin", refId: 0 },  { id: 4, name: "Mr. Raj Patel", email: "raj@email.com", password: "parent123", role: "parent", refId: 2 },
  { id: 5, name: "Ms. Anitha Rao", email: "anitha@school.edu", password: "teacher123", role: "teacher", refId: 2 }
];

// ===== PARENTS =====
let parents = [
  { id: 1, name: "Mrs. Priya Sharma", email: "parent@demo.com", phone: "+91 98765 43210", address: "12, Anna Nagar, Chennai", preferredContact: "Email" },
  { id: 2, name: "Mr. Raj Patel", email: "raj@email.com", phone: "+91 98765 43211", address: "45, T Nagar, Chennai", preferredContact: "Phone" }
];

// ===== TEACHERS =====
let teachers = [
  { id: 1, name: "Mr. Suresh Kumar", subject: "Mathematics", classAssigned: "5-A", email: "teacher@demo.com", phone: "+91 98765 43212", availability: "Mon-Fri 9 AM - 3 PM" },
  { id: 2, name: "Ms. Anitha Rao", subject: "Science", classAssigned: "5-A", email: "anitha@school.edu", phone: "+91 98765 43213", availability: "Mon-Thu 10 AM - 4 PM" }
];

// ===== STUDENTS =====
// parentId links a student to a parent, teacherId to their class teacher
let students = [
  { id: 1, name: "Rahul Sharma", class: "5", section: "A", parentId: 1, teacherId: 1 },
  { id: 2, name: "Riya Sharma", class: "3", section: "B", parentId: 1, teacherId: 2 },
  { id: 3, name: "Amit Patel", class: "5", section: "A", parentId: 2, teacherId: 1 }
];

// ===== MESSAGES =====
let messages = [
  { id: 1, senderId: 1, receiverId: 2, subject: "Regarding academic progress", body: "Could we discuss Rahul's performance in mathematics?", timestamp: "2026-12-01 10:30", status: "Unread" }
];

// ===== ACADEMIC RECORDS =====
let academic = [
  { id: 1, studentId: 1, subject: "Mathematics", marks: 88, grade: "A", comments: "Excellent problem solving" },
  { id: 2, studentId: 1, subject: "Science", marks: 76, grade: "B+", comments: "Needs more practice in diagrams" },
  { id: 3, studentId: 3, subject: "Mathematics", marks: 69, grade: "B", comments: "Good effort" }
];

// ===== ATTENDANCE =====
let attendance = [
  { id: 1, studentId: 1, date: "2026-12-01", status: "Present" },
  { id: 2, studentId: 1, date: "2026-12-02", status: "Absent" },
  { id: 3, studentId: 1, date: "2026-12-03", status: "Present" }
];

// ===== FEES =====
let fees = [
  { id: 1, studentId: 1, feeType: "Tuition - Term 2", amount: 15000, dueDate: "2026-12-20", paidDate: "", status: "Pending" },
  { id: 2, studentId: 1, feeType: "Tuition - Term 1", amount: 15000, dueDate: "2026-06-20", paidDate: "2026-06-15", status: "Paid" }
];

// ===== EVENTS AND ANNOUNCEMENTS =====
let events = [
  { id: 1, title: "Annual Day", date: "2026-12-18", description: "Annual day celebration in the school auditorium.", type: "Event" },
  { id: 2, title: "Winter Break", date: "2026-12-24", description: "School closed from 24 Dec to 1 Jan.", type: "Announcement" }
];

// ===== MEETINGS =====
let meetings = [
  { id: 1, parentId: 1, teacherId: 1, date: "2026-12-12", time: "10:00", agenda: "Term 2 progress discussion", status: "Scheduled" }
];