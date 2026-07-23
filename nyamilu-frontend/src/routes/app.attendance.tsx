import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { CLASSES, LEARNERS } from "@/lib/data/seed";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, X, Clock, Save } from "lucide-react";

export const Route = createFileRoute("/app/attendance")({
  component: AttendancePage,
});

type Status = "present" | "absent" | "late";

function AttendancePage() {
  const { session } = useAuth();
  const defaultClass = session?.user.teacherClassId ?? CLASSES[0].id;
  const [classId, setClassId] = useState(defaultClass);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const learners = useMemo(() => LEARNERS.filter((l) => l.classId === classId), [classId]);
  const [marks, setMarks] = useState<Record<string, Status>>({});

  const setStatus = (id: string, s: Status) => setMarks((m) => ({ ...m, [id]: s }));
  const summary = learners.reduce(
    (acc, l) => {
      const s = marks[l.id] ?? "present";
      acc[s]++;
      return acc;
    },
    { present: 0, absent: 0, late: 0 } as Record<Status, number>,
  );

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Mark each learner. Parents of absentees are notified automatically."
        actions={
          <Button onClick={() => toast.success("Attendance saved. Parents of absentees will be notified.")}>
            <Save className="mr-2 h-4 w-4" /> Save attendance
          </Button>
        }
      />
      <PageBody>
        <Card>
          <CardContent className="p-4 flex flex-col md:flex-row gap-3">
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-full md:w-56"><SelectValue placeholder="Class" /></SelectTrigger>
              <SelectContent>{CLASSES.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            <input
              type="date"
              className="rounded-md border bg-background px-3 py-2 text-sm md:w-56"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <div className="ml-auto flex flex-wrap gap-2 text-xs">
              <Pill tone="success" label={`Present ${summary.present}`} />
              <Pill tone="destructive" label={`Absent ${summary.absent}`} />
              <Pill tone="warning" label={`Late ${summary.late}`} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{CLASSES.find((c) => c.id === classId)?.name}</CardTitle>
            <CardDescription>{learners.length} learners · {date}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {learners.map((l) => {
              const s = marks[l.id] ?? "present";
              return (
                <div key={l.id} className="flex items-center gap-3 rounded-md border p-3">
                  <div className="h-9 w-9 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold">
                    {l.firstName[0]}{l.lastName[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{l.firstName} {l.lastName}</p>
                    <p className="text-xs text-muted-foreground truncate">{l.admissionNo}</p>
                  </div>
                  <div className="flex gap-1">
                    <StatusBtn active={s === "present"} tone="success" onClick={() => setStatus(l.id, "present")}><Check className="h-4 w-4" /></StatusBtn>
                    <StatusBtn active={s === "late"} tone="warning" onClick={() => setStatus(l.id, "late")}><Clock className="h-4 w-4" /></StatusBtn>
                    <StatusBtn active={s === "absent"} tone="destructive" onClick={() => setStatus(l.id, "absent")}><X className="h-4 w-4" /></StatusBtn>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}

function StatusBtn({ children, active, tone, onClick }: { children: React.ReactNode; active: boolean; tone: "success" | "warning" | "destructive"; onClick: () => void }) {
  const map = {
    success: active ? "bg-success text-success-foreground" : "hover:bg-success/10",
    warning: active ? "bg-warning text-warning-foreground" : "hover:bg-warning/10",
    destructive: active ? "bg-destructive text-destructive-foreground" : "hover:bg-destructive/10",
  } as const;
  return (
    <button onClick={onClick} className={`flex h-8 w-8 items-center justify-center rounded-md border transition ${map[tone]}`}>
      {children}
    </button>
  );
}

function Pill({ tone, label }: { tone: "success" | "destructive" | "warning"; label: string }) {
  const map = {
    success: "bg-success/15 text-success",
    destructive: "bg-destructive/15 text-destructive",
    warning: "bg-warning/25 text-warning-foreground",
  } as const;
  return <span className={`rounded-full px-3 py-1 font-medium ${map[tone]}`}>{label}</span>;
}
