import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchLearners } from "@/lib/api/learners";
import { fetchClasses, classDisplayName } from "@/lib/api/classes";
import { fetchInbox } from "@/lib/api/communication";
import { fetchFeesSummary, fetchAttendanceSummary, formatKes } from "@/lib/api/dashboard";
import { fetchLearnerAttendance } from "@/lib/api/attendance";
import { fetchLearnerBalance } from "@/lib/api/fees";
import { fetchReportCard, scoreToLevel, CBC_LEVEL_META } from "@/lib/api/academics";
import { Badge } from "@/components/ui/badge";
import {
  Users, GraduationCap, Wallet, ClipboardCheck, AlertTriangle, MessageSquare,
  TrendingUp, ArrowUpRight,
} from "lucide-react";

const CURRENT_TERM = "Term 2";

export const Route = createFileRoute("/app/dashboard")({
  component: Dashboard,
});

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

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

function Stat({ label, value, hint, icon: Icon, tone = "primary" }: {
  label: string; value: string; hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "primary" | "success" | "warning" | "info";
}) {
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
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const feesQuery = useQuery({ queryKey: ["fees-summary", CURRENT_TERM], queryFn: () => fetchFeesSummary(CURRENT_TERM) });
  const attendanceQuery = useQuery({ queryKey: ["attendance-summary", todayIso()], queryFn: () => fetchAttendanceSummary(todayIso()) });
  const inboxQuery = useQuery({ queryKey: ["inbox"], queryFn: fetchInbox });

  const recentBroadcasts = [...(inboxQuery.data ?? [])]
    .filter((m) => m.type === "broadcast")
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 4);

  const isLoading = learnersQuery.isLoading || classesQuery.isLoading;

  return (
    <>
      <PageHeader
        title="Good morning, Head."
        description="Today at Nyamilu Junior — a quick view of the whole school."
      />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Stat label="Learners" value={isLoading ? "…" : String(learnersQuery.data?.length ?? 0)} hint="PP1 – Grade 9" icon={Users} />
          <Stat
            label={`Fees collected · ${CURRENT_TERM}`}
            value={feesQuery.isLoading ? "…" : formatKes(feesQuery.data?.total_collected ?? 0)}
            hint="Across all methods" icon={Wallet} tone="success"
          />
          <Stat
            label="Outstanding balance"
            value={feesQuery.isLoading ? "…" : formatKes(feesQuery.data?.total_outstanding ?? 0)}
            hint={feesQuery.data ? `${feesQuery.data.learners_with_balance} learners` : undefined}
            icon={TrendingUp} tone="warning"
          />
          <Stat
            label="Absent today"
            value={attendanceQuery.isLoading ? "…" : String(attendanceQuery.data?.absent ?? 0)}
            hint={attendanceQuery.data ? `${attendanceQuery.data.total} marked so far` : "No attendance marked yet"}
            icon={ClipboardCheck} tone="info"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Classes</CardTitle>
              <CardDescription>{classesQuery.data?.length ?? 0} classes set up</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {(classesQuery.data ?? []).map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-md border p-3">
                  <span className="text-sm font-medium">{classDisplayName(c)}</span>
                  <span className="text-xs text-muted-foreground">
                    {c.class_teacher?.full_name ?? "No teacher assigned"}
                  </span>
                </div>
              ))}
              {!classesQuery.isLoading && (classesQuery.data ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground py-4 text-center">No classes yet.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent announcements</CardTitle>
              <CardDescription><Link to="/app/messages" className="text-primary hover:underline">View all</Link></CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentBroadcasts.map((m) => (
                <div key={m.message_id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium truncate">{m.subject}</p>
                    <Badge className="capitalize text-[10px]">{m.type}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{m.body}</p>
                </div>
              ))}
              {recentBroadcasts.length === 0 && (
                <p className="text-sm text-muted-foreground py-4 text-center">No announcements yet.</p>
              )}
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
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });

  const myClass = classesQuery.data?.find((c) => c.class_teacher?.id === session?.user.id);

  const attendanceQuery = useQuery({
    queryKey: ["attendance-summary", todayIso(), myClass?.id],
    queryFn: () => fetchAttendanceSummary(todayIso(), myClass!.id),
    enabled: !!myClass,
  });

  const myLearners = (learnersQuery.data ?? []).filter((l) => l.class_id === myClass?.id);

  return (
    <>
      <PageHeader
        title={`Karibu, ${session?.user.name.split(" ")[0]}`}
        description={myClass ? `Class teacher · ${classDisplayName(myClass)}` : "No class assigned yet."}
      />
      <PageBody>
        {!myClass && !classesQuery.isLoading ? (
          <Card><CardContent className="p-6 text-center text-muted-foreground">
            You haven't been assigned as a class teacher yet. Contact the Head of Institution.
          </CardContent></Card>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-4">
              <Stat label="My learners" value={String(myLearners.length)} icon={Users} />
              <Stat label="Present today" value={attendanceQuery.isLoading ? "…" : String(attendanceQuery.data?.present ?? 0)} icon={ClipboardCheck} tone="success" />
              <Stat label="Absent today" value={attendanceQuery.isLoading ? "…" : String(attendanceQuery.data?.absent ?? 0)} icon={AlertTriangle} tone="warning" />
              <Stat label="Late today" value={attendanceQuery.isLoading ? "…" : String(attendanceQuery.data?.late ?? 0)} icon={ArrowUpRight} tone="info" />
            </div>

            <Card>
              <CardHeader><CardTitle>Quick actions</CardTitle></CardHeader>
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
              <CardHeader><CardTitle>My learners — {classDisplayName(myClass)}</CardTitle></CardHeader>
              <CardContent className="grid gap-2 md:grid-cols-2">
                {myLearners.map((l) => (
                  <Link key={l.id} to="/app/students/$id" params={{ id: l.id }} className="flex items-center gap-3 rounded-md border p-3 hover:border-primary transition">
                    <div className="h-9 w-9 rounded-full bg-primary/15 text-primary flex items-center justify-center font-semibold">
                      {l.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{l.full_name}</p>
                      <p className="text-xs text-muted-foreground truncate">{l.admission_number}</p>
                    </div>
                  </Link>
                ))}
                {myLearners.length === 0 && (
                  <p className="text-sm text-muted-foreground py-4 text-center col-span-2">No learners in this class yet.</p>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </PageBody>
    </>
  );
}

// ---------- BURSAR ----------
function BursarDashboard() {
  const feesQuery = useQuery({ queryKey: ["fees-summary", CURRENT_TERM], queryFn: () => fetchFeesSummary(CURRENT_TERM) });

  return (
    <>
      <PageHeader title="Bursar's desk" description="Fees, receipts and reminders" />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-3">
          <Stat
            label={`Collected · ${CURRENT_TERM}`}
            value={feesQuery.isLoading ? "…" : formatKes(feesQuery.data?.total_collected ?? 0)}
            icon={Wallet} tone="success"
          />
          <Stat
            label="Outstanding"
            value={feesQuery.isLoading ? "…" : formatKes(feesQuery.data?.total_outstanding ?? 0)}
            icon={TrendingUp} tone="warning"
          />
          <Stat
            label="Learners with balance"
            value={feesQuery.isLoading ? "…" : String(feesQuery.data?.learners_with_balance ?? 0)}
            icon={Users}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            <Link to="/app/fees" className="rounded-lg border p-4 hover:border-primary transition">
              <Wallet className="h-5 w-5 text-primary" />
              <p className="mt-2 font-medium">Record a payment</p>
              <p className="text-xs text-muted-foreground">Cash, M-Pesa or bank deposit</p>
            </Link>
            <Link to="/app/fees" className="rounded-lg border p-4 hover:border-primary transition">
              <Users className="h-5 w-5 text-primary" />
              <p className="mt-2 font-medium">Look up a learner</p>
              <p className="text-xs text-muted-foreground">Balance and receipts</p>
            </Link>
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}

// ---------- PARENT ----------
function ParentDashboard() {
  const { session } = useAuth();
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const inboxQuery = useQuery({ queryKey: ["inbox"], queryFn: fetchInbox });

  const recent = [...(inboxQuery.data ?? [])]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  return (
    <>
      <PageHeader
        title={`Hello, ${session?.user.name}`}
        description="Everything about your children in one place."
      />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-2">
          {(learnersQuery.data ?? []).map((c) => (
            <ChildCard key={c.id} learnerId={c.id} name={c.full_name} admissionNo={c.admission_number} classId={c.class_id} classesData={classesQuery.data} />
          ))}
          {!learnersQuery.isLoading && (learnersQuery.data ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground py-6 text-center col-span-2">No children linked to this account yet.</p>
          )}
        </div>

        <Card>
          <CardHeader><CardTitle>School announcements</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {recent.map((m) => (
              <div key={m.message_id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{m.subject}</p>
                  <Badge variant="secondary" className="text-[10px] capitalize">{m.type}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{m.body}</p>
              </div>
            ))}
            {recent.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No announcements yet.</p>
            )}
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}

function ChildCard({ learnerId, name, admissionNo, classId, classesData }: {
  learnerId: string; name: string; admissionNo: string; classId: string;
  classesData: Awaited<ReturnType<typeof fetchClasses>> | undefined;
}) {
  const attendanceQuery = useQuery({ queryKey: ["attendance", learnerId], queryFn: () => fetchLearnerAttendance(learnerId) });
  const balanceQuery = useQuery({ queryKey: ["balance", learnerId, CURRENT_TERM], queryFn: () => fetchLearnerBalance(learnerId, CURRENT_TERM) });
  const reportCardQuery = useQuery({ queryKey: ["report-card", learnerId, CURRENT_TERM], queryFn: () => fetchReportCard(learnerId, CURRENT_TERM) });

  const cls = classesData?.find((c) => c.id === classId);
  const attendance = attendanceQuery.data ?? [];
  const present = attendance.filter((a) => a.status === "present").length;
  const rate = attendance.length ? Math.round((present / attendance.length) * 100) : 0;

  const entries = reportCardQuery.data?.entries ?? [];
  const scored = entries.filter((e) => e.score !== null);
  const avg = scored.length ? Math.round(scored.reduce((s, e) => s + (e.score ?? 0), 0) / scored.length) : 0;
  const level = scored.length ? scoreToLevel(avg) : null;

  const bal = balanceQuery.data?.balance ?? 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-primary/15 text-primary flex items-center justify-center font-semibold text-lg">
            {name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
          </div>
          <div>
            <CardTitle>{name}</CardTitle>
            <CardDescription>{classDisplayName(cls)} · Adm {admissionNo}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs text-muted-foreground">Attendance</p>
            <p className="mt-1 font-display text-lg font-bold">{attendanceQuery.isLoading ? "…" : `${rate}%`}</p>
          </div>
          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs text-muted-foreground">Average</p>
            <p className="mt-1 font-display text-lg font-bold">{reportCardQuery.isLoading ? "…" : scored.length ? `${avg}%` : "—"}</p>
          </div>
          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs text-muted-foreground">CBC</p>
            {level ? (
              <p className={`mt-1 inline-block rounded px-2 py-0.5 font-display text-sm font-bold ${CBC_LEVEL_META[level].tone}`}>{level}</p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">—</p>
            )}
          </div>
        </div>
        <div className="rounded-lg border p-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Fees balance · {CURRENT_TERM}</p>
            <p className={`font-display text-lg font-bold ${bal > 0 ? "text-destructive" : "text-success"}`}>
              {balanceQuery.isLoading ? "…" : formatKes(Math.max(0, bal))}
            </p>
          </div>
          <Link to="/app/fees" className="text-sm text-primary hover:underline">View →</Link>
        </div>
      </CardContent>
    </Card>
  );
}
