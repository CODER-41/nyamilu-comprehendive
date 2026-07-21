import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { CLASSES } from "@/lib/data/seed";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

export const Route = createFileRoute("/app/timetable")({
  component: TimetablePage,
});

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
const PERIODS = [
  { time: "8:00 – 8:35" },
  { time: "8:40 – 9:15" },
  { time: "9:20 – 9:55" },
  { time: "10:00 – 10:30", tea: true },
  { time: "10:30 – 11:05" },
  { time: "11:10 – 11:45" },
  { time: "11:50 – 12:25" },
  { time: "12:30 – 1:30", lunch: true },
  { time: "1:30 – 2:05" },
  { time: "2:10 – 2:45" },
];

function slot(day: string, period: number, subjects: string[]) {
  if (period === 3) return "TEA BREAK";
  if (period === 7) return "LUNCH";
  const seed = day.charCodeAt(0) + period * 7;
  return subjects[seed % subjects.length];
}

function TimetablePage() {
  const { session } = useAuth();
  const [classId, setClassId] = useState(session?.user.teacherClassId ?? CLASSES[0].id);
  const cls = CLASSES.find((c) => c.id === classId)!;
  return (
    <>
      <PageHeader title="Timetable" description="Weekly class schedule" />
      <PageBody>
        <Card>
          <CardContent className="p-4">
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-full md:w-56"><SelectValue /></SelectTrigger>
              <SelectContent>{CLASSES.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{cls.name}</CardTitle><CardDescription>Sample weekly schedule</CardDescription></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="text-left p-2 text-xs text-muted-foreground">Time</th>
                  {DAYS.map((d) => <th key={d} className="text-left p-2 text-xs text-muted-foreground">{d}</th>)}
                </tr>
              </thead>
              <tbody>
                {PERIODS.map((p, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-2 text-xs text-muted-foreground whitespace-nowrap">{p.time}</td>
                    {DAYS.map((d) => {
                      const val = slot(d, i, cls.subjects);
                      const isBreak = val === "TEA BREAK" || val === "LUNCH";
                      return (
                        <td key={d} className="p-2">
                          <div className={`rounded-md px-2 py-1 text-xs ${isBreak ? "bg-muted text-muted-foreground text-center italic" : "bg-primary/10 text-primary font-medium"}`}>
                            {val}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}
