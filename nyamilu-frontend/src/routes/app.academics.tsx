import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { CLASSES, LEARNERS, ASSESSMENTS, scoreToLevel, CBC_LEVEL_META } from "@/lib/data/seed";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Save, Printer } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/app/academics")({
  component: AcademicsPage,
});

function AcademicsPage() {
  const { session } = useAuth();
  const defaultClass = session?.user.teacherClassId ?? CLASSES[3].id;
  const [classId, setClassId] = useState(defaultClass);
  const cls = CLASSES.find((c) => c.id === classId)!;
  const [subject, setSubject] = useState(cls.subjects[0]);
  const [scores, setScores] = useState<Record<string, number>>({});

  const learners = useMemo(() => LEARNERS.filter((l) => l.classId === classId), [classId]);

  const distribution = useMemo(() => {
    const d = { EE: 0, ME: 0, AE: 0, BE: 0 } as Record<"EE" | "ME" | "AE" | "BE", number>;
    learners.forEach((l) => {
      const s = scores[l.id];
      if (typeof s === "number" && !Number.isNaN(s)) d[scoreToLevel(s)]++;
    });
    return d;
  }, [learners, scores]);

  return (
    <>
      <PageHeader
        title="CBC Academics"
        description="Enter scores (0–100). Levels auto-map: EE 80+, ME 50–79, AE 30–49, BE 0–29."
        actions={
          <>
            <Button variant="outline" size="sm"><Printer className="mr-2 h-4 w-4" />Report cards</Button>
            <Button size="sm" onClick={() => toast.success("Assessments saved.")}><Save className="mr-2 h-4 w-4" />Save</Button>
          </>
        }
      />
      <PageBody>
        <Card>
          <CardContent className="p-4 flex flex-col md:flex-row gap-3">
            <Select value={classId} onValueChange={(v) => { setClassId(v); setSubject(CLASSES.find((c) => c.id === v)!.subjects[0]); }}>
              <SelectTrigger className="w-full md:w-52"><SelectValue /></SelectTrigger>
              <SelectContent>{CLASSES.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger className="w-full md:w-72"><SelectValue /></SelectTrigger>
              <SelectContent>{cls.subjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </CardContent>
        </Card>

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
            <CardTitle>{cls.name} · {subject}</CardTitle>
            <CardDescription>Term 2, 2026 · End of term</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Learner</TableHead><TableHead className="w-32">Score (0–100)</TableHead><TableHead>Level</TableHead><TableHead>Previous</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {learners.map((l) => {
                  const s = scores[l.id];
                  const level = typeof s === "number" && !Number.isNaN(s) ? scoreToLevel(s) : null;
                  const prev = ASSESSMENTS.find((a) => a.learnerId === l.id && a.subject === subject);
                  return (
                    <TableRow key={l.id}>
                      <TableCell className="font-medium">{l.firstName} {l.lastName}</TableCell>
                      <TableCell>
                        <Input
                          type="number" min={0} max={100}
                          value={s ?? ""}
                          onChange={(e) => setScores((m) => ({ ...m, [l.id]: Number(e.target.value) }))}
                          placeholder="—"
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        {level ? <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${CBC_LEVEL_META[level].tone}`}>{level}</span> : <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {prev ? `${prev.score}% · ${prev.level}` : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}
