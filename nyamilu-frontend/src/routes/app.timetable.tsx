import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchClasses, classDisplayName } from "@/lib/api/classes";
import { fetchSubjects } from "@/lib/api/academics";
import { fetchTimetable, type DayOfWeek } from "@/lib/api/timetable";

export const Route = createFileRoute("/app/timetable")({ component: TimetablePage });

const DAYS: { key: DayOfWeek; label: string }[] = [
  { key: "mon", label: "Mon" },
  { key: "tue", label: "Tue" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" },
  { key: "fri", label: "Fri" },
];

function TimetablePage() {
  const [classId, setClassId] = useState("");
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const selectedClass = classesQuery.data?.find((item) => item.id === classId);
  const timetableQuery = useQuery({
    queryKey: ["timetable", classId],
    queryFn: () => fetchTimetable(classId),
    enabled: Boolean(classId),
  });
  const subjectsQuery = useQuery({
    queryKey: ["subjects", selectedClass?.grade_level],
    queryFn: () => fetchSubjects(selectedClass?.grade_level),
    enabled: Boolean(selectedClass),
  });

  useEffect(() => {
    if (!classId && classesQuery.data?.[0]) setClassId(classesQuery.data[0].id);
  }, [classId, classesQuery.data]);

  const subjectNames = useMemo(
    () => new Map((subjectsQuery.data ?? []).map((subject) => [subject.id, subject.name])),
    [subjectsQuery.data],
  );

  return (
    <>
      <PageHeader title="Timetable" description="Weekly class schedule" />
      <PageBody>
        <Card>
          <CardContent className="p-4">
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-full md:w-56"><SelectValue placeholder="Class" /></SelectTrigger>
              <SelectContent>
                {(classesQuery.data ?? []).map((item) => (
                  <SelectItem key={item.id} value={item.id}>{classDisplayName(item)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{classDisplayName(selectedClass)}</CardTitle>
            <CardDescription>Entries saved by the school administration.</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {timetableQuery.isError && <p className="text-sm text-destructive">Unable to load this timetable.</p>}
            {!timetableQuery.isLoading && !timetableQuery.isError && (timetableQuery.data ?? []).length === 0 && (
              <p className="text-sm text-muted-foreground">No timetable entries have been added for this class.</p>
            )}
            {(timetableQuery.data ?? []).length > 0 && (
              <table className="w-full text-sm">
                <thead><tr><th className="p-2 text-left">Day</th><th className="p-2 text-left">Time</th><th className="p-2 text-left">Subject</th></tr></thead>
                <tbody>
                  {DAYS.flatMap((day) => (timetableQuery.data ?? []).filter((entry) => entry.day_of_week === day.key).map((entry) => (
                    <tr key={entry.id} className="border-t"><td className="p-2">{day.label}</td><td className="p-2">{entry.start_time.slice(0, 5)}–{entry.end_time.slice(0, 5)}</td><td className="p-2">{subjectNames.get(entry.subject_id) ?? "Subject"}</td></tr>
                  )))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}
