import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { fetchLearners } from "@/lib/api/learners";
import { fetchClasses, classDisplayName } from "@/lib/api/classes";
import {
  fetchClassAttendance, markAttendance,
  type AttendanceStatus, type AttendanceMarkItem,
} from "@/lib/api/attendance";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, X, Clock, Save } from "lucide-react";

export const Route = createFileRoute("/app/attendance")({
  component: AttendancePage,
});

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function AttendancePage() {
  const [classId, setClassId] = useState<string>("");
  const [date, setDate] = useState(todayIso());
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const queryClient = useQueryClient();

  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });

  // Default to the first class once classes have loaded.
  useEffect(() => {
    if (!classId && classesQuery.data && classesQuery.data.length > 0) {
      setClassId(classesQuery.data[0].id);
    }
  }, [classId, classesQuery.data]);

  const existingQuery = useQuery({
    queryKey: ["class-attendance", classId, date],
    queryFn: () => fetchClassAttendance(classId, date),
    enabled: !!classId,
  });

  // Pre-fill marks from whatever's already saved for this class+date.
  useEffect(() => {
    if (existingQuery.data) {
      const seeded: Record<string, AttendanceStatus> = {};
      existingQuery.data.forEach((a) => { seeded[a.learner_id] = a.status; });
      setMarks(seeded);
    } else {
      setMarks({});
    }
  }, [existingQuery.data]);

  const learners = useMemo(
    () => (learnersQuery.data ?? []).filter((l) => l.class_id === classId),
    [learnersQuery.data, classId],
  );

  const setStatus = (id: string, s: AttendanceStatus) => setMarks((m) => ({ ...m, [id]: s }));

  const summary = learners.reduce(
    (acc, l) => {
      const s = marks[l.id] ?? "present";
      acc[s]++;
      return acc;
    },
    { present: 0, absent: 0, late: 0 } as Record<AttendanceStatus, number>,
  );

  const mutation = useMutation({
    mutationFn: () => {
      const entries: AttendanceMarkItem[] = learners.map((l) => ({
        learner_id: l.id,
        status: marks[l.id] ?? "present",
      }));
      return markAttendance(classId, { date, entries });
    },
    onSuccess: () => {
      toast.success("Attendance saved.");
      queryClient.invalidateQueries({ queryKey: ["class-attendance", classId, date] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save attendance."),
  });

  const currentClass = classesQuery.data?.find((c) => c.id === classId);
  const isLoading = classesQuery.isLoading || learnersQuery.isLoading;

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Mark each learner for the selected date."
        actions={
          <Button onClick={() => mutation.mutate()} disabled={!classId || learners.length === 0 || mutation.isPending}>
            <Save className="mr-2 h-4 w-4" /> {mutation.isPending ? "Saving…" : "Save attendance"}
          </Button>
        }
      />
      <PageBody>
        <Card>
          <CardContent className="p-4 flex flex-col md:flex-row gap-3">
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-full md:w-56"><SelectValue placeholder="Class" /></SelectTrigger>
              <SelectContent>
                {(classesQuery.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{classDisplayName(c)}</SelectItem>
                ))}
              </SelectContent>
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
            <CardTitle>{classDisplayName(currentClass)}</CardTitle>
            <CardDescription>
              {isLoading ? "Loading…" : `${learners.length} learner${learners.length === 1 ? "" : "s"} · ${date}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {existingQuery.isError && (
              <p className="text-sm text-destructive">
                Couldn't load attendance for this class — you may not be assigned to teach it.
              </p>
            )}
            {learners.map((l) => {
              const s = marks[l.id] ?? "present";
              return (
                <div key={l.id} className="flex items-center gap-3 rounded-md border p-3">
                  <div className="h-9 w-9 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold">
                    {l.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{l.full_name}</p>
                    <p className="text-xs text-muted-foreground truncate">{l.admission_number}</p>
                  </div>
                  <div className="flex gap-1">
                    <StatusBtn active={s === "present"} tone="success" onClick={() => setStatus(l.id, "present")}><Check className="h-4 w-4" /></StatusBtn>
                    <StatusBtn active={s === "late"} tone="warning" onClick={() => setStatus(l.id, "late")}><Clock className="h-4 w-4" /></StatusBtn>
                    <StatusBtn active={s === "absent"} tone="destructive" onClick={() => setStatus(l.id, "absent")}><X className="h-4 w-4" /></StatusBtn>
                  </div>
                </div>
              );
            })}
            {!isLoading && learners.length === 0 && (
              <p className="text-sm text-muted-foreground py-6 text-center">No learners in this class yet.</p>
            )}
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