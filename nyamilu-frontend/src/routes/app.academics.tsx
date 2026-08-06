import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { fetchLearners } from "@/lib/api/learners";
import { fetchClasses, classDisplayName } from "@/lib/api/classes";
import {
  fetchSubjects, submitAssessment, fetchReportCard,
  scoreToLevel, CBC_LEVEL_META,
  type CbcLevel, type AssessmentType,
} from "@/lib/api/academics";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Save, Printer } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const CURRENT_TERM = "Term 2";
const ASSESSMENT_TYPE: AssessmentType = "terminal";

export const Route = createFileRoute("/app/academics")({
  component: AcademicsPage,
});

function AcademicsPage() {
  return (
    <>
      <PageHeader
        title="CBC Academics"
        description="Enter scores and view report cards."
      />
      <PageBody>
        <Tabs defaultValue="enter">
          <TabsList>
            <TabsTrigger value="enter">Enter scores</TabsTrigger>
            <TabsTrigger value="report-card">Report card</TabsTrigger>
          </TabsList>
          <TabsContent value="enter"><EnterScores /></TabsContent>
          <TabsContent value="report-card"><ReportCardView /></TabsContent>
        </Tabs>
      </PageBody>
    </>
  );
}

function EnterScores() {
  const [classId, setClassId] = useState<string>("");
  const [subjectId, setSubjectId] = useState<string>("");
  const [scores, setScores] = useState<Record<string, string>>({});

  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });

  const currentClass = classesQuery.data?.find((c) => c.id === classId);

  const subjectsQuery = useQuery({
    queryKey: ["subjects", currentClass?.grade_level],
    queryFn: () => fetchSubjects(currentClass?.grade_level),
    enabled: !!currentClass,
  });

  useEffect(() => {
    if (!classId && classesQuery.data && classesQuery.data.length > 0) {
      setClassId(classesQuery.data[0].id);
    }
  }, [classId, classesQuery.data]);

  useEffect(() => {
    if (subjectsQuery.data && subjectsQuery.data.length > 0) {
      setSubjectId(subjectsQuery.data[0].id);
    } else {
      setSubjectId("");
    }
  }, [subjectsQuery.data]);

  const learners = useMemo(
    () => (learnersQuery.data ?? []).filter((l) => l.class_id === classId),
    [learnersQuery.data, classId],
  );

  const distribution = useMemo(() => {
    const d = { EE: 0, ME: 0, AE: 0, BE: 0 } as Record<CbcLevel, number>;
    learners.forEach((l) => {
      const raw = scores[l.id];
      const s = raw !== undefined && raw !== "" ? Number(raw) : NaN;
      if (!Number.isNaN(s)) d[scoreToLevel(s)]++;
    });
    return d;
  }, [learners, scores]);

  const currentSubject = subjectsQuery.data?.find((s) => s.id === subjectId);

  const mutation = useMutation({
    mutationFn: async () => {
      const toSubmit = learners
        .map((l) => ({ learnerId: l.id, raw: scores[l.id] }))
        .filter((x) => x.raw !== undefined && x.raw !== "");

      const results = await Promise.allSettled(
        toSubmit.map(({ learnerId, raw }) =>
          submitAssessment({
            learner_id: learnerId,
            subject_id: subjectId,
            term: CURRENT_TERM,
            assessment_type: ASSESSMENT_TYPE,
            score: Number(raw),
          }),
        ),
      );

      const failed = results.filter((r) => r.status === "rejected").length;
      return { total: toSubmit.length, failed };
    },
    onSuccess: ({ total, failed }) => {
      if (failed === 0) {
        toast.success(`Saved ${total} assessment${total === 1 ? "" : "s"}.`);
      } else {
        toast.error(`${failed} of ${total} assessments failed to save.`);
      }
      setScores({});
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save assessments."),
  });

  const isLoading = classesQuery.isLoading || learnersQuery.isLoading;
  const hasScoresToSave = Object.values(scores).some((v) => v !== undefined && v !== "");

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => mutation.mutate()} disabled={!hasScoresToSave || mutation.isPending}>
          <Save className="mr-2 h-4 w-4" /> {mutation.isPending ? "Saving…" : "Save"}
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row gap-3">
          <Select value={classId} onValueChange={setClassId}>
            <SelectTrigger className="w-full md:w-52"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              {(classesQuery.data ?? []).map((c) => (
                <SelectItem key={c.id} value={c.id}>{classDisplayName(c)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={subjectId} onValueChange={setSubjectId} disabled={!currentClass || (subjectsQuery.data ?? []).length === 0}>
            <SelectTrigger className="w-full md:w-72"><SelectValue placeholder="Subject" /></SelectTrigger>
            <SelectContent>
              {(subjectsQuery.data ?? []).map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {currentClass && !subjectsQuery.isLoading && (subjectsQuery.data ?? []).length === 0 && (
        <p className="text-sm text-muted-foreground">
          No subjects set up for {classDisplayName(currentClass)}'s grade level yet.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        {(["EE", "ME", "AE", "BE"] as const).map((k) => {
          const meta = CBC_LEVEL_META[k];
          return (
            <Card key={k}>
              <CardContent className="p-5">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{k} · {meta.range}</p>
                <p className="mt-2 font-display text-2xl font-bold">{distribution[k]}</p>
                <p className={`mt-2 inline-block rounded px-2 py-0.5 text-xs font-medium ${meta.tone}`}>{meta.label}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{classDisplayName(currentClass)} {currentSubject ? `· ${currentSubject.name}` : ""}</CardTitle>
          <CardDescription>{CURRENT_TERM} · Terminal assessment</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow><TableHead>Learner</TableHead><TableHead className="w-32">Score (0–100)</TableHead><TableHead>Level</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {learners.map((l) => {
                const raw = scores[l.id] ?? "";
                const numeric = raw !== "" ? Number(raw) : NaN;
                const level = !Number.isNaN(numeric) ? scoreToLevel(numeric) : null;
                return (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{l.full_name}</TableCell>
                    <TableCell>
                      <Input
                        type="number" min={0} max={100}
                        value={raw}
                        onChange={(e) => setScores((m) => ({ ...m, [l.id]: e.target.value }))}
                        placeholder="—"
                        className="w-24"
                        disabled={!subjectId}
                      />
                    </TableCell>
                    <TableCell>
                      {level ? <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${CBC_LEVEL_META[level].tone}`}>{level}</span> : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                  </TableRow>
                );
              })}
              {!isLoading && learners.length === 0 && (
                <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-6">No learners in this class yet.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function ReportCardView() {
  const [learnerId, setLearnerId] = useState<string>("");
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });

  const reportCardQuery = useQuery({
    queryKey: ["report-card", learnerId, CURRENT_TERM],
    queryFn: () => fetchReportCard(learnerId, CURRENT_TERM),
    enabled: !!learnerId,
  });

  const learner = learnersQuery.data?.find((l) => l.id === learnerId);
  const cls = classesQuery.data?.find((c) => c.id === learner?.class_id);
  const entries = reportCardQuery.data?.entries ?? [];
  const scored = entries.filter((e) => e.score !== null);
  const average = scored.length
    ? Math.round(scored.reduce((s, e) => s + (e.score ?? 0), 0) / scored.length)
    : null;

  return (
    <div className="space-y-4">
      <Card className="print:hidden">
        <CardContent className="p-4 flex flex-col md:flex-row gap-3 items-start md:items-center">
          <Select value={learnerId} onValueChange={setLearnerId}>
            <SelectTrigger className="w-full md:w-72"><SelectValue placeholder="Choose a learner" /></SelectTrigger>
            <SelectContent className="max-h-72">
              {(learnersQuery.data ?? []).map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.full_name} · {classDisplayName(classesQuery.data?.find((c) => c.id === l.class_id))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline" size="sm"
            className="md:ml-auto"
            disabled={!learnerId || entries.length === 0}
            onClick={() => window.print()}
          >
            <Printer className="mr-2 h-4 w-4" />Print report card
          </Button>
        </CardContent>
      </Card>

      {learnerId && (
        <div className="print:shadow-none print:border-0">
          <Card>
            <CardHeader>
              <CardTitle>{learner?.full_name ?? "—"}</CardTitle>
              <CardDescription>
                {classDisplayName(cls)} · Adm {learner?.admission_number} · {CURRENT_TERM}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {reportCardQuery.isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
              {!reportCardQuery.isLoading && entries.length === 0 && (
                <p className="text-sm text-muted-foreground">No assessments recorded for {CURRENT_TERM} yet.</p>
              )}
              {entries.length > 0 && (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>Subject</TableHead><TableHead>Score</TableHead><TableHead>Level</TableHead><TableHead>Remarks</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.map((e, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">{e.subject_name}</TableCell>
                          <TableCell>{e.score !== null ? `${e.score}%` : "—"}</TableCell>
                          <TableCell>
                            {e.cbc_level ? (
                              <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${CBC_LEVEL_META[e.cbc_level].tone}`}>
                                {e.cbc_level} · {CBC_LEVEL_META[e.cbc_level].label}
                              </span>
                            ) : "—"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{e.teacher_remarks ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {average !== null && (
                    <div className="flex justify-end">
                      <div className="rounded-lg border p-4 text-right">
                        <p className="text-xs text-muted-foreground">Average</p>
                        <p className="font-display text-xl font-bold">{average}%</p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}