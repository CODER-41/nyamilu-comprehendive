import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  LEARNERS, CLASSES, PAYMENTS, ATTENDANCE, ASSESSMENTS, MESSAGES, DISCIPLINE,
  balanceForLearner, formatKes, classNameById, learnerById, CBC_LEVEL_META,
} from "@/lib/data/seed";
import {
  Users, GraduationCap, Wallet, ClipboardCheck, AlertTriangle, MessageSquare,
  TrendingUp, ArrowUpRight,
} from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/app/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { session } = useAuth();
  if (!session) return null;
  switch (session.user.role) {
    case "admin": return <AdminDashboard />;
    case "teacher": return <TeacherDashboard />;
    case "bursar": return <BursarDashboard />;
    case "parent": return <ParentDashboard />;
  }
}

function Stat({ label, value, hint, icon: Icon, tone = "primary" }: { label: string; value: string; hint?: string; icon: React.ComponentType<{ className?: string }>; tone?: "primary" | "success" | "warning" | "info" }) {
  const toneMap: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/15 text-success",
    warning: "bg-warning/25 text-warning-foreground",
    info: "bg-info/15 text-info",
  };
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
            <p className="mt-2 font-display text-2xl font-bold">{value}</p>
            {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
          </div>
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${toneMap[tone]}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- ADMIN ----------
function AdminDashboard() {
  const totalLearners = LEARNERS.length;
  const totalStaff = 13;
  const feesCollected = PAYMENTS.reduce((s, p) => s + p.amount, 0);
  const outstanding = LEARNERS.reduce((s, l) => s + Math.max(0, balanceForLearner(l.id)), 0);
  const absencesToday = ATTENDANCE.filter((a) => a.status === "absent" && a.date === new Date().toISOString().slice(0, 10)).length;

  return (
    <>
      <PageHeader
        title="Good morning, Head."
        description="Today at Nyamilu Junior — a quick view of the whole school."
      />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Stat label="Learners" value={String(totalLearners)} hint="PP1 – Grade 9" icon={Users} />
          <Stat label="Fees collected · Term 2" value={formatKes(feesCollected)} hint="Across all methods" icon={Wallet} tone="success" />
          <Stat label="Outstanding balance" value={formatKes(outstanding)} hint="Follow-up needed" icon={TrendingUp} tone="warning" />
          <Stat label="Absent today" value={String(absencesToday)} hint="Parents auto-notified" icon={ClipboardCheck} tone="info" />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Classes at a glance</CardTitle>
              <CardDescription>Enrollment per class · CBC ladder</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {CLASSES.map((c) => (
                <div key={c.id} className="flex items-center gap-4">
                  <div className="w-20 text-sm font-medium">{c.name}</div>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, (c.enrollment / 35) * 100)}%` }} />
                  </div>
                  <div className="w-16 text-right text-sm text-muted-foreground">{c.enrollment}</div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent announcements</CardTitle>
              <CardDescription><Link to="/app/messages" className="text-primary hover:underline">View all</Link></CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {MESSAGES.slice(0, 4).map((m) => (
                <div key={m.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium truncate">{m.subject}</p>
                    <Badge variant={m.kind === "broadcast" ? "default" : "secondary"} className="capitalize text-[10px]">{m.kind}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{m.body}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent payments</CardTitle>
              <CardDescription>Last five transactions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {PAYMENTS.slice(0, 5).map((p) => {
                const l = learnerById(p.learnerId);
                return (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{l?.firstName} {l?.lastName}</p>
                      <p className="text-xs text-muted-foreground truncate">{p.method} · {p.reference}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-success">{formatKes(p.amount)}</p>
                      <p className="text-xs text-muted-foreground">{p.paidOn}</p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Discipline log</CardTitle>
              <CardDescription>Latest incidents</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {DISCIPLINE.map((d) => {
                const l = learnerById(d.learnerId);
                return (
                  <div key={d.id} className="rounded-md border p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{l?.firstName} {l?.lastName} <span className="text-xs text-muted-foreground">· {classNameById(l?.classId ?? "")}</span></p>
                      <Badge variant={d.category === "Major" ? "destructive" : d.category === "Moderate" ? "default" : "secondary"}>{d.category}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{d.description}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </PageBody>
    </>
  );
}

// ---------- TEACHER ----------
function TeacherDashboard() {
  const { session } = useAuth();
  const classId = session?.user.teacherClassId ?? "cls_grade4";
  const cls = CLASSES.find((c) => c.id === classId);
  const myLearners = LEARNERS.filter((l) => l.classId === classId);
  const today = new Date().toISOString().slice(0, 10);
  const attendanceToday = ATTENDANCE.filter((a) => a.date === today && myLearners.some((l) => l.id === a.learnerId));
  const present = attendanceToday.filter((a) => a.status === "present").length;
  const absent = attendanceToday.filter((a) => a.status === "absent").length;
  const late = attendanceToday.filter((a) => a.status === "late").length;

  return (
    <>
      <PageHeader
        title={`Karibu, ${session?.user.name.split(" ")[0]}`}
        description={`Class teacher · ${cls?.name}`}
      />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-4">
          <Stat label="My learners" value={String(myLearners.length)} icon={Users} />
          <Stat label="Present today" value={String(present)} icon={ClipboardCheck} tone="success" />
          <Stat label="Absent today" value={String(absent)} icon={AlertTriangle} tone="warning" />
          <Stat label="Late today" value={String(late)} icon={ArrowUpRight} tone="info" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-3">
            <Link to="/app/attendance" className="rounded-lg border p-4 hover:border-primary transition">
              <ClipboardCheck className="h-5 w-5 text-primary" />
              <p className="mt-2 font-medium">Mark attendance</p>
              <p className="text-xs text-muted-foreground">Present · Absent · Late</p>
            </Link>
            <Link to="/app/academics" className="rounded-lg border p-4 hover:border-primary transition">
              <GraduationCap className="h-5 w-5 text-primary" />
              <p className="mt-2 font-medium">Enter assessments</p>
              <p className="text-xs text-muted-foreground">Auto-maps to CBC level</p>
            </Link>
            <Link to="/app/messages" className="rounded-lg border p-4 hover:border-primary transition">
              <MessageSquare className="h-5 w-5 text-primary" />
              <p className="mt-2 font-medium">Message parents</p>
              <p className="text-xs text-muted-foreground">Individual or class-wide</p>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>My learners — {cls?.name}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 md:grid-cols-2">
            {myLearners.map((l) => (
              <div key={l.id} className="flex items-center gap-3 rounded-md border p-3">
                <div className="h-9 w-9 rounded-full bg-primary/15 text-primary flex items-center justify-center font-semibold">
                  {l.firstName[0]}{l.lastName[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{l.firstName} {l.lastName}</p>
                  <p className="text-xs text-muted-foreground truncate">{l.admissionNo}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}

// ---------- BURSAR ----------
function BursarDashboard() {
  const total = PAYMENTS.reduce((s, p) => s + p.amount, 0);
  const byMpesa = PAYMENTS.filter((p) => p.method === "M-Pesa").reduce((s, p) => s + p.amount, 0);
  const byCash = PAYMENTS.filter((p) => p.method === "Cash").reduce((s, p) => s + p.amount, 0);
  const byBank = PAYMENTS.filter((p) => p.method === "Bank Deposit").reduce((s, p) => s + p.amount, 0);
  const inArrears = LEARNERS.filter((l) => balanceForLearner(l.id) > 0);

  return (
    <>
      <PageHeader title="Bursar's desk" description="Fees, receipts and reminders" />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-4">
          <Stat label="Collected · Term 2" value={formatKes(total)} icon={Wallet} tone="success" />
          <Stat label="M-Pesa" value={formatKes(byMpesa)} icon={Wallet} />
          <Stat label="Cash" value={formatKes(byCash)} icon={Wallet} />
          <Stat label="Bank Deposit" value={formatKes(byBank)} icon={Wallet} />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Learners with outstanding balance</CardTitle>
            <CardDescription>{inArrears.length} of {LEARNERS.length} learners</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {inArrears.slice(0, 12).map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{l.firstName} {l.lastName} · {classNameById(l.classId)}</p>
                  <p className="text-xs text-muted-foreground truncate">Guardian: {l.guardianName} · {l.guardianPhone}</p>
                </div>
                <p className="text-sm font-semibold text-destructive">{formatKes(balanceForLearner(l.id))}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}

// ---------- PARENT ----------
function ParentDashboard() {
  const { session } = useAuth();
  const ids = session?.user.parentChildIds ?? [];
  const children = LEARNERS.filter((l) => ids.includes(l.id));

  return (
    <>
      <PageHeader
        title={`Hello, ${session?.user.name}`}
        description="Everything about your children in one place."
      />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-2">
          {children.map((c) => {
            const bal = balanceForLearner(c.id);
            const attendance = ATTENDANCE.filter((a) => a.learnerId === c.id);
            const present = attendance.filter((a) => a.status === "present").length;
            const rate = attendance.length ? Math.round((present / attendance.length) * 100) : 0;
            const grades = ASSESSMENTS.filter((a) => a.learnerId === c.id);
            const avg = grades.length ? Math.round(grades.reduce((s, g) => s + g.score, 0) / grades.length) : 0;
            const level = avg >= 80 ? "EE" : avg >= 50 ? "ME" : avg >= 30 ? "AE" : "BE";

            return (
              <Card key={c.id}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-primary/15 text-primary flex items-center justify-center font-semibold text-lg">
                      {c.firstName[0]}{c.lastName[0]}
                    </div>
                    <div>
                      <CardTitle>{c.firstName} {c.lastName}</CardTitle>
                      <CardDescription>{classNameById(c.classId)} · Adm {c.admissionNo}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-muted p-3">
                      <p className="text-xs text-muted-foreground">Attendance</p>
                      <p className="mt-1 font-display text-lg font-bold">{rate}%</p>
                    </div>
                    <div className="rounded-lg bg-muted p-3">
                      <p className="text-xs text-muted-foreground">Average</p>
                      <p className="mt-1 font-display text-lg font-bold">{avg}%</p>
                    </div>
                    <div className="rounded-lg bg-muted p-3">
                      <p className="text-xs text-muted-foreground">CBC</p>
                      <p className={`mt-1 inline-block rounded px-2 py-0.5 font-display text-sm font-bold ${CBC_LEVEL_META[level as "EE"].tone}`}>{level}</p>
                    </div>
                  </div>
                  <div className="rounded-lg border p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Fees balance · Term 2</p>
                      <p className={`font-display text-lg font-bold ${bal > 0 ? "text-destructive" : "text-success"}`}>{formatKes(Math.max(0, bal))}</p>
                    </div>
                    <Link to="/app/fees" className="text-sm text-primary hover:underline">View →</Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>School announcements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {MESSAGES.filter((m) => m.kind === "broadcast" || ids.includes(m.audience)).slice(0, 5).map((m) => (
              <div key={m.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{m.subject}</p>
                  <Badge variant="secondary" className="text-[10px] capitalize">{m.kind}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{m.body}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{m.sentBy} · {m.sentAt}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}
