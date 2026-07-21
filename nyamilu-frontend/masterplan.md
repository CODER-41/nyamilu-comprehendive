# Nyamilu Junior School — Management System Masterplan

## 1. App Overview & Objectives
A web-based school management system for **Nyamilu Junior School**, replacing the current Excel-based workflow with a centralized, role-aware platform aligned to Kenya's **CBC (Competency Based Curriculum)** framework for **PP1 through Grade 9**.

The system gives the Head of Institution a single source of truth for students, staff, academics, fees, communication, and discipline — while giving teachers, the bursar, and parents the specific tools each of them needs.

**Primary objectives**
- Move the school off spreadsheets onto a reliable, multi-user system.
- Support CBC-style assessment and reporting.
- Streamline fee collection across cash, M-Pesa, and bank deposit.
- Improve school–parent communication (broadcast and individual).
- Keep sensitive information (grades, fees, discipline) tightly scoped by role.

## 2. Target Users
| Role | What they do |
|---|---|
| **Head of Institution (Admin — your Dad)** | Full access. Manages users, classes, fees structure, communications, oversees all reports. Uses **laptop**. |
| **Teachers** | Mark attendance, enter CBC assessments, record discipline notes, send messages to parents of their class. Mostly **mobile**. |
| **Bursar** | Manages fee structures, records payments (cash / M-Pesa / bank), issues receipts, tracks arrears. Laptop + mobile. |
| **Parents / Guardians** | See **only their own child(ren)**: progress, attendance, fees balance, receipts, announcements, discipline notes. Mostly **mobile**. |

## 3. Core Features (v1)

### 3.1 Student Records
- Admissions and profiles (bio data, guardian contacts, class, admission number).
- Class structure aligned to CBC: **PP1, PP2, Grade 1–6 (Primary), Grade 7–9 (Junior School)**.
- Guardian linkage (one parent account can view multiple children).

### 3.2 Attendance
- Daily attendance per class (Present / Absent / Late).
- Teacher-friendly mobile view.
- Automatic notification to parent when a child is marked absent.

### 3.3 CBC Academics & Reporting
- Subjects configured per grade level.
- Assessment entry by percentage (0–100), automatically mapped to CBC performance levels:
  - **EE — Exceeding Expectations (80–100%)**
  - **ME — Meeting Expectations (50–79%)**
  - **AE — Approaching Expectations (30–49%)**
  - **BE — Below Expectations (0–29%)**
- End-of-term report cards (printable PDF) showing per-subject score, CBC level, teacher remarks, and head's remarks.
- Support for continuous assessment during the term plus a terminal exam.

### 3.4 Fees Management
- Fee structure defined **per term, per class**.
- Payments recorded with method: **Cash**, **M-Pesa**, **Bank Deposit** (with reference number).
- Auto-generated receipts.
- Running balance per learner, arrears view for the bursar and Head.
- **Automatic reminders** to parents (before term start, mid-term, and when balance is outstanding).

### 3.5 Staff Management
- Teacher and non-teaching staff profiles.
- Role assignments (which classes/subjects a teacher handles).
- Login accounts for teachers and the bursar.

### 3.6 Communication
- **Broadcast messages** — school-wide announcements (e.g., school closure, events). Sent to all parents.
- **Individual messages** — targeted to a specific learner's parent (e.g., absence, discipline, fee reminder).
- Channels: in-app inbox for parents + SMS for critical messages (M-Pesa integration for delivery TBD; can start with in-app + email, add SMS gateway later).

### 3.7 Discipline Records
- Teachers and Head can log incidents against a learner (date, category, description, action taken).
- Visible to Head always, to the class teacher, and — depending on severity — shared with the parent as an individual message.

### 3.8 Timetables & Class Scheduling
- Simple weekly timetable per class, visible to teachers and parents.

## 4. High-Level Technical Direction (conceptual)
- **Web application**, responsive-first so it works well on phones for teachers and parents, and on laptops for the Head and bursar.
- **Role-based access control** — every screen and record is scoped so parents only ever see their own child.
- **Cloud-hosted database** so data is safe, backed up, and accessible from anywhere with internet.
- **Authentication** with email/phone + password; password reset supported.
- **PDF generation** for report cards and fee receipts.
- **Notifications** via in-app + email at launch; SMS gateway (e.g., Africa's Talking) as a phase-2 add-on since most parents use phones.
- **Data import tool** to bring existing Excel records (students, classes, historical fees) into the system on day one.

## 5. Conceptual Data Model (plain English)
- **Users** (Admin, Teacher, Bursar, Parent) → each with a role.
- **Learners** → belong to a Class, linked to one or more Parent users.
- **Classes** (PP1 … Grade 9) → have Subjects and a class teacher.
- **Attendance records** → per learner, per day.
- **Assessments** → per learner, per subject, per term, with score + CBC level.
- **Fee Structures** → per class, per term. **Payments** → per learner, with method + reference.
- **Messages** → broadcast or individual, with sender + recipients.
- **Discipline records** → per learner, with author and severity.

## 6. Security & Privacy
- Strict role-based rules on the server so a parent literally **cannot** query another child's data.
- Sensitive fields (fees, discipline) hidden from teachers who don't own the class.
- Audit trail on grade changes, fee entries, and discipline records.
- Regular automated backups.

## 7. Development Phases

**Phase 1 — Foundations (MVP)**
- User accounts and roles (Admin, Teacher, Bursar, Parent).
- Student records + class structure (PP1–Grade 9).
- Attendance.
- CBC assessments + printable report cards.
- Fees (structure, payments, receipts, balances).
- Broadcast + individual in-app messaging.
- Discipline records.
- Excel import for existing data.

**Phase 2 — Enhancements**
- SMS notifications (absence, fee reminders, broadcasts).
- M-Pesa Paybill/Till auto-reconciliation for payments.
- Timetable module.
- Parent mobile-optimized dashboard polish.

**Phase 3 — Nice-to-haves**
- Exam analytics (class averages, learner trend over terms).
- Library, transport, and health records.
- Staff payroll basics.

## 8. Potential Challenges & Recommendations
- **Connectivity**: some parents may have limited data — keep the parent view lightweight and consider SMS as the reliable fallback.
- **Data migration from Excel**: sheets are rarely clean. Plan a one-time cleanup pass before import.
- **Adoption**: teachers new to digital tools need a very simple mobile UI and a short training session. Prioritize clarity over feature richness.
- **M-Pesa reconciliation**: manual entry works for v1; automated Daraja integration is worth it once volumes grow.
- **Report card format**: get a sample of the current CBC report card layout your dad uses so the printed output matches what parents already recognize.

## 9. Future Expansion Ideas
- Multi-school support (if your dad ever advises other institutions).
- Online CBC assessment quizzes for learners.
- Parent-teacher meeting scheduling.
- Alumni records once Grade 9 cohorts graduate.

---

**Next step:** Once you're happy with this blueprint, we can start building **Phase 1** — beginning with authentication, roles, and the student/class foundation, which everything else sits on top of.
