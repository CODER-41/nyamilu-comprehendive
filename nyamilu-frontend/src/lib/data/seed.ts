// Rich Kenyan sample data for Nyamilu Junior School.
// Everything lives in-memory so the UI feels alive before the backend is wired.

export type CbcLevel = "EE" | "ME" | "AE" | "BE";

export interface ClassRow {
  id: string;
  name: string; // PP1, Grade 4, Grade 9…
  level: "pre-primary" | "primary" | "junior";
  teacherId: string;
  subjects: string[];
  enrollment: number;
}

export interface Learner {
  id: string;
  admissionNo: string;
  firstName: string;
  lastName: string;
  gender: "M" | "F";
  dob: string;
  classId: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail?: string;
  address: string;
  photoUrl?: string;
  admittedOn: string;
}

export interface Staff {
  id: string;
  name: string;
  role: "teacher" | "bursar" | "admin" | "support";
  subject?: string;
  classId?: string;
  phone: string;
  email: string;
}

export interface AttendanceRow {
  id: string;
  learnerId: string;
  date: string;
  status: "present" | "absent" | "late";
  note?: string;
}

export interface Assessment {
  id: string;
  learnerId: string;
  classId: string;
  subject: string;
  term: "Term 1" | "Term 2" | "Term 3";
  year: number;
  kind: "CAT" | "End of Term";
  score: number; // 0-100
  level: CbcLevel;
  remark?: string;
}

export interface FeeStructure {
  id: string;
  classId: string;
  term: "Term 1" | "Term 2" | "Term 3";
  year: number;
  tuition: number;
  lunch: number;
  activity: number;
  transport: number;
}

export interface Payment {
  id: string;
  learnerId: string;
  amount: number;
  method: "Cash" | "M-Pesa" | "Bank Deposit";
  reference: string;
  paidOn: string;
  term: "Term 1" | "Term 2" | "Term 3";
  year: number;
  receivedBy: string;
}

export interface Message {
  id: string;
  kind: "broadcast" | "individual";
  subject: string;
  body: string;
  sentBy: string;
  sentAt: string;
  audience: string; // "All parents" | learner id | class id
}

export interface Discipline {
  id: string;
  learnerId: string;
  date: string;
  category: "Minor" | "Moderate" | "Major";
  description: string;
  action: string;
  loggedBy: string;
}

export const CBC_SUBJECTS_PRIMARY = [
  "English",
  "Kiswahili",
  "Mathematics",
  "Science & Technology",
  "Social Studies",
  "Religious Education",
  "Creative Arts",
  "Physical & Health Education",
];
export const CBC_SUBJECTS_JUNIOR = [
  "English",
  "Kiswahili",
  "Mathematics",
  "Integrated Science",
  "Social Studies",
  "Pre-Technical Studies",
  "Agriculture",
  "Religious Education",
  "Creative Arts & Sports",
];
export const CBC_SUBJECTS_PP = [
  "Language Activities",
  "Mathematical Activities",
  "Environmental Activities",
  "Psychomotor & Creative",
  "Religious Activities",
];

export function scoreToLevel(score: number): CbcLevel {
  if (score >= 80) return "EE";
  if (score >= 50) return "ME";
  if (score >= 30) return "AE";
  return "BE";
}

export const CBC_LEVEL_META: Record<CbcLevel, { label: string; range: string; tone: string }> = {
  EE: { label: "Exceeding Expectations", range: "80–100%", tone: "bg-success/15 text-success" },
  ME: { label: "Meeting Expectations", range: "50–79%", tone: "bg-primary/15 text-primary" },
  AE: { label: "Approaching Expectations", range: "30–49%", tone: "bg-warning/25 text-warning-foreground" },
  BE: { label: "Below Expectations", range: "0–29%", tone: "bg-destructive/15 text-destructive" },
};

// ---------- classes ----------
export const CLASSES: ClassRow[] = [
  { id: "cls_pp1", name: "PP1", level: "pre-primary", teacherId: "st_01", subjects: CBC_SUBJECTS_PP, enrollment: 22 },
  { id: "cls_pp2", name: "PP2", level: "pre-primary", teacherId: "st_02", subjects: CBC_SUBJECTS_PP, enrollment: 24 },
  { id: "cls_grade1", name: "Grade 1", level: "primary", teacherId: "st_03", subjects: CBC_SUBJECTS_PRIMARY, enrollment: 28 },
  { id: "cls_grade2", name: "Grade 2", level: "primary", teacherId: "st_04", subjects: CBC_SUBJECTS_PRIMARY, enrollment: 30 },
  { id: "cls_grade3", name: "Grade 3", level: "primary", teacherId: "st_05", subjects: CBC_SUBJECTS_PRIMARY, enrollment: 27 },
  { id: "cls_grade4", name: "Grade 4", level: "primary", teacherId: "st_06", subjects: CBC_SUBJECTS_PRIMARY, enrollment: 26 },
  { id: "cls_grade5", name: "Grade 5", level: "primary", teacherId: "st_07", subjects: CBC_SUBJECTS_PRIMARY, enrollment: 29 },
  { id: "cls_grade6", name: "Grade 6", level: "primary", teacherId: "st_08", subjects: CBC_SUBJECTS_PRIMARY, enrollment: 25 },
  { id: "cls_grade7", name: "Grade 7", level: "junior", teacherId: "st_09", subjects: CBC_SUBJECTS_JUNIOR, enrollment: 32 },
  { id: "cls_grade8", name: "Grade 8", level: "junior", teacherId: "st_10", subjects: CBC_SUBJECTS_JUNIOR, enrollment: 28 },
  { id: "cls_grade9", name: "Grade 9", level: "junior", teacherId: "st_11", subjects: CBC_SUBJECTS_JUNIOR, enrollment: 24 },
];

// ---------- staff ----------
export const STAFF: Staff[] = [
  { id: "st_01", name: "Mrs. Njeri Kamau", role: "teacher", subject: "Pre-primary", classId: "cls_pp1", phone: "+254 711 000 001", email: "njeri@nyamilu.sc.ke" },
  { id: "st_02", name: "Ms. Faith Chebet", role: "teacher", subject: "Pre-primary", classId: "cls_pp2", phone: "+254 711 000 002", email: "faith@nyamilu.sc.ke" },
  { id: "st_03", name: "Mr. Peter Mwangi", role: "teacher", subject: "Class Teacher", classId: "cls_grade1", phone: "+254 711 000 003", email: "peter@nyamilu.sc.ke" },
  { id: "st_04", name: "Mrs. Grace Wambui", role: "teacher", subject: "Class Teacher", classId: "cls_grade2", phone: "+254 711 000 004", email: "grace@nyamilu.sc.ke" },
  { id: "st_05", name: "Mr. Samuel Kiprop", role: "teacher", subject: "Class Teacher", classId: "cls_grade3", phone: "+254 711 000 005", email: "samuel@nyamilu.sc.ke" },
  { id: "st_06", name: "Mrs. Achieng Otieno", role: "teacher", subject: "Mathematics", classId: "cls_grade4", phone: "+254 700 100 002", email: "teacher@nyamilu.sc.ke" },
  { id: "st_07", name: "Mr. John Kilonzo", role: "teacher", subject: "English", classId: "cls_grade5", phone: "+254 711 000 007", email: "john@nyamilu.sc.ke" },
  { id: "st_08", name: "Ms. Mercy Wanjala", role: "teacher", subject: "Science", classId: "cls_grade6", phone: "+254 711 000 008", email: "mercy@nyamilu.sc.ke" },
  { id: "st_09", name: "Mr. Daniel Muriuki", role: "teacher", subject: "Integrated Science", classId: "cls_grade7", phone: "+254 711 000 009", email: "daniel@nyamilu.sc.ke" },
  { id: "st_10", name: "Mrs. Lilian Atieno", role: "teacher", subject: "Kiswahili", classId: "cls_grade8", phone: "+254 711 000 010", email: "lilian@nyamilu.sc.ke" },
  { id: "st_11", name: "Mr. Benard Kiplangat", role: "teacher", subject: "Mathematics", classId: "cls_grade9", phone: "+254 711 000 011", email: "benard@nyamilu.sc.ke" },
  { id: "st_bursar", name: "Mr. Charles Kariuki", role: "bursar", phone: "+254 700 100 003", email: "bursar@nyamilu.sc.ke" },
  { id: "st_admin", name: "Mr. Otieno (Head)", role: "admin", phone: "+254 700 100 001", email: "admin@nyamilu.sc.ke" },
];

// ---------- learners ----------
const FIRST_NAMES = ["Amani", "Baraka", "Chiku", "Dalila", "Eshe", "Faraji", "Habiba", "Imani", "Jabari", "Kesi", "Lulu", "Malaika", "Nia", "Onyango", "Pendo", "Rehema", "Sanaa", "Tumaini", "Uzuri", "Wanjiru", "Kiptoo", "Wafula", "Njoroge", "Auma", "Kamau", "Otieno", "Achieng", "Cherop", "Mumbi", "Wambui"];
const LAST_NAMES = ["Odhiambo", "Kariuki", "Mwangi", "Wafula", "Kiprop", "Otieno", "Achieng", "Njeri", "Kimani", "Wanjala", "Muriuki", "Atieno", "Kilonzo", "Onyango", "Wambugu", "Chebet", "Barasa", "Musyoka"];

function pick<T>(arr: T[], i: number): T { return arr[i % arr.length]; }

export const LEARNERS: Learner[] = Array.from({ length: 60 }).map((_, i) => {
  const classIndex = i % CLASSES.length;
  const cls = CLASSES[classIndex];
  const first = pick(FIRST_NAMES, i * 7 + 3);
  const last = pick(LAST_NAMES, i * 11 + 5);
  const guardianFirst = pick(FIRST_NAMES, i * 13);
  return {
    id: `lnr_${String(i + 1).padStart(3, "0")}`,
    admissionNo: `NJS/${2024}/${String(1000 + i)}`,
    firstName: first,
    lastName: last,
    gender: i % 2 === 0 ? "F" : "M",
    dob: `20${16 + (i % 8)}-0${(i % 9) + 1}-1${i % 9}`,
    classId: cls.id,
    guardianName: `${guardianFirst} ${last}`,
    guardianPhone: `+254 7${(20 + (i % 9))} ${String(100000 + i * 137).slice(0, 6)}`,
    guardianEmail: i % 3 === 0 ? `${guardianFirst.toLowerCase()}.${last.toLowerCase()}@gmail.com` : undefined,
    address: pick(["Bondo", "Kisumu East", "Siaya", "Ugenya", "Rarieda", "Yala"], i) + ", Kenya",
    admittedOn: `2024-01-${String((i % 28) + 1).padStart(2, "0")}`,
  };
});

// Make sure parent's linked children exist
LEARNERS[0].id = "lnr_001";
LEARNERS[0].firstName = "Njeri";
LEARNERS[0].lastName = "Wanjiru";
LEARNERS[0].guardianName = "Mrs. Wanjiru";
LEARNERS[0].guardianPhone = "+254 722 555 010";
LEARNERS[0].classId = "cls_grade4";
LEARNERS[6].id = "lnr_007";
LEARNERS[6].firstName = "Kamau";
LEARNERS[6].lastName = "Wanjiru";
LEARNERS[6].guardianName = "Mrs. Wanjiru";
LEARNERS[6].guardianPhone = "+254 722 555 010";
LEARNERS[6].classId = "cls_grade7";

// ---------- attendance (last 5 school days for Grade 4) ----------
function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
export const ATTENDANCE: AttendanceRow[] = LEARNERS.flatMap((l, i) =>
  [0, 1, 2, 3, 4].map((n) => {
    const roll = (i + n) % 10;
    const status: AttendanceRow["status"] = roll === 0 ? "absent" : roll === 1 ? "late" : "present";
    return {
      id: `att_${l.id}_${n}`,
      learnerId: l.id,
      date: daysAgo(n),
      status,
    };
  }),
);

// ---------- assessments ----------
export const ASSESSMENTS: Assessment[] = LEARNERS.flatMap((l) => {
  const cls = CLASSES.find((c) => c.id === l.classId)!;
  return cls.subjects.slice(0, 6).map((subj, si) => {
    const score = Math.max(15, Math.min(98, 40 + ((l.id.charCodeAt(4) + si * 11) % 55)));
    return {
      id: `asm_${l.id}_${si}`,
      learnerId: l.id,
      classId: l.classId,
      subject: subj,
      term: "Term 2" as const,
      year: 2026,
      kind: "End of Term" as const,
      score,
      level: scoreToLevel(score),
      remark: score >= 80 ? "Exceptional work" : score >= 50 ? "Good progress" : "Needs support",
    };
  });
});

// ---------- fees ----------
export const FEE_STRUCTURES: FeeStructure[] = CLASSES.flatMap((c) =>
  (["Term 1", "Term 2", "Term 3"] as const).map((t) => ({
    id: `fee_${c.id}_${t}`,
    classId: c.id,
    term: t,
    year: 2026,
    tuition: c.level === "junior" ? 18000 : c.level === "primary" ? 14000 : 10000,
    lunch: 4500,
    activity: 1500,
    transport: 3500,
  })),
);

export const PAYMENTS: Payment[] = LEARNERS.flatMap((l, i) => {
  const paidCount = (i % 3) + 1;
  return Array.from({ length: paidCount }).map((_, k) => {
    const method = (["Cash", "M-Pesa", "Bank Deposit"] as const)[(i + k) % 3];
    const ref =
      method === "M-Pesa"
        ? `QK${String(Date.now()).slice(-4)}${i}${k}`
        : method === "Bank Deposit"
        ? `KCB-${100000 + i * 3 + k}`
        : `CASH-${i}${k}`;
    return {
      id: `pay_${l.id}_${k}`,
      learnerId: l.id,
      amount: [5000, 8000, 12000, 4500][((i + k) % 4)],
      method,
      reference: ref,
      paidOn: daysAgo(k * 7 + (i % 20)),
      term: "Term 2" as const,
      year: 2026,
      receivedBy: "Mr. Kariuki (Bursar)",
    };
  });
});

// ---------- messages ----------
export const MESSAGES: Message[] = [
  { id: "msg_1", kind: "broadcast", subject: "Term 2 Opening", body: "Dear parents, Term 2 opens on Monday 5th May 2026. Please ensure all learners report by 7:30 AM in full uniform.", sentBy: "Head of Institution", sentAt: daysAgo(20), audience: "All parents" },
  { id: "msg_2", kind: "broadcast", subject: "AGM & Prize Giving", body: "You are cordially invited to our Annual General Meeting and Prize Giving on Saturday 14th June 2026 from 9:00 AM.", sentBy: "Head of Institution", sentAt: daysAgo(10), audience: "All parents" },
  { id: "msg_3", kind: "individual", subject: "Absence Notification", body: "Njeri was marked absent today. Kindly confirm the reason.", sentBy: "Mrs. Achieng (Grade 4)", sentAt: daysAgo(2), audience: "lnr_001" },
  { id: "msg_4", kind: "individual", subject: "Fee Balance Reminder", body: "Your Term 2 fee balance is KES 8,500. Kindly clear before mid-term.", sentBy: "Mr. Kariuki (Bursar)", sentAt: daysAgo(5), audience: "lnr_007" },
  { id: "msg_5", kind: "broadcast", subject: "Mid-term Break", body: "Mid-term break runs 20th – 24th June. Learners resume on 25th.", sentBy: "Head of Institution", sentAt: daysAgo(1), audience: "All parents" },
];

// ---------- discipline ----------
export const DISCIPLINE: Discipline[] = [
  { id: "dsc_1", learnerId: "lnr_007", date: daysAgo(6), category: "Minor", description: "Late submission of Mathematics homework.", action: "Verbal warning; homework completed same day.", loggedBy: "Mrs. Achieng" },
  { id: "dsc_2", learnerId: "lnr_012", date: daysAgo(3), category: "Moderate", description: "Disruptive behaviour during assembly.", action: "Guidance session with class teacher; parent notified.", loggedBy: "Mr. Muriuki" },
  { id: "dsc_3", learnerId: "lnr_025", date: daysAgo(9), category: "Major", description: "Fighting during break time.", action: "Suspension pending parent meeting.", loggedBy: "Head of Institution" },
];

// ---------- helpers ----------
export function classNameById(id: string) {
  return CLASSES.find((c) => c.id === id)?.name ?? id;
}

export function learnerById(id: string) {
  return LEARNERS.find((l) => l.id === id);
}

export function feeExpectedForClass(classId: string, term: "Term 1" | "Term 2" | "Term 3", year = 2026) {
  const f = FEE_STRUCTURES.find((s) => s.classId === classId && s.term === term && s.year === year);
  if (!f) return 0;
  return f.tuition + f.lunch + f.activity + f.transport;
}

export function balanceForLearner(learnerId: string, term: "Term 1" | "Term 2" | "Term 3" = "Term 2", year = 2026) {
  const l = learnerById(learnerId);
  if (!l) return 0;
  const expected = feeExpectedForClass(l.classId, term, year);
  const paid = PAYMENTS.filter((p) => p.learnerId === learnerId && p.term === term && p.year === year).reduce((s, p) => s + p.amount, 0);
  return expected - paid;
}

export function formatKes(n: number) {
  return `KES ${n.toLocaleString("en-KE")}`;
}
