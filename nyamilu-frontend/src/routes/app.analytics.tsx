import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";

import {
  CLASSES, LEARNERS, ASSESSMENTS, CBC_LEVEL_META, classNameById,
  type CbcLevel,
} from "@/lib/data/seed";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, TrendingUp, TrendingDown, Award, Users } from "lucide-react";
import { useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from "recharts";

export const Route = createFileRoute("/app/analytics")({
  head: () => ({
    meta: [
      { title: "Exam Analytics · Nyamilu Junior School" },
      { name: "description", content: "CBC exam analytics — class performance, subject mastery, and top learners at Nyamilu Junior School." },
      { property: "og:title", content: "Exam Analytics · Nyamilu Junior" },
      { property: "og:description", content: "Insightful CBC assessment analytics for the Head of Institution." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AnalyticsPage,
});

const LEVEL_COLORS: Record<CbcLevel, string> = {
  EE: "hsl(142 71% 45%)",
  ME: "hsl(160 84% 39%)",
  AE: "hsl(38 92% 50%)",
  BE: "hsl(0 84% 60%)",
};

function AnalyticsPage() {
  const { session } = useAuth();
  const [scope, setScope] = useState<string>("all");
  const [subject, setSubject] = useState<string>("all");

  const filtered = useMemo(() => {
    return ASSESSMENTS.filter((a) => {
      if (scope !== "all" && a.classId !== scope) return false;
      if (subject !== "all" && a.subject !== subject) return false;
      return true;
    });
  }, [scope, subject]);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    ASSESSMENTS.forEach((a) => {
      if (scope === "all" || a.classId === scope) set.add(a.subject);
    });
    return Array.from(set).sort();
  }, [scope]);

  const totalEntries = filtered.length;
  const avgScore = totalEntries ? Math.round(filtered.reduce((s, a) => s + a.score, 0) / totalEntries) : 0;
  const meOrBetter = filtered.filter((a) => a.score >= 50).length;
  const meetingPct = totalEntries ? Math.round((meOrBetter / totalEntries) * 100) : 0;

  const levelDist = useMemo(() => {
    const d: Record<CbcLevel, number> = { EE: 0, ME: 0, AE: 0, BE: 0 };
    filtered.forEach((a) => { d[a.level]++; });
    return (["EE", "ME", "AE", "BE"] as CbcLevel[]).map((k) => ({
      name: k, label: CBC_LEVEL_META[k].label, value: d[k], fill: LEVEL_COLORS[k],
    }));
  }, [filtered]);

  const classPerf = useMemo(() => {
    return CLASSES.map((c) => {
      const rows = filtered.filter((a) => a.classId === c.id);
      const avg = rows.length ? Math.round(rows.reduce((s, a) => s + a.score, 0) / rows.length) : 0;
      return { name: c.name, avg, entries: rows.length };
    }).filter((r) => r.entries > 0);
  }, [filtered]);

  const subjectPerf = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    filtered.forEach((a) => {
      const cur = map.get(a.subject) ?? { total: 0, count: 0 };
      cur.total += a.score; cur.count++;
      map.set(a.subject, cur);
    });
    return Array.from(map.entries())
      .map(([subj, v]) => ({ subject: subj, avg: Math.round(v.total / v.count) }))
      .sort((a, b) => b.avg - a.avg);
  }, [filtered]);

  const topLearners = useMemo(() => {
    const perLearner = new Map<string, { total: number; count: number }>();
    filtered.forEach((a) => {
      const cur = perLearner.get(a.learnerId) ?? { total: 0, count: 0 };
      cur.total += a.score; cur.count++;
      perLearner.set(a.learnerId, cur);
    });
    return Array.from(perLearner.entries())
      .map(([id, v]) => {
        const l = LEARNERS.find((x) => x.id === id)!;
        return {
          id,
          name: `${l.firstName} ${l.lastName}`,
          className: classNameById(l.classId),
          avg: Math.round(v.total / v.count),
          subjects: v.count,
        };
      })
      .sort((a, b) => b.avg - a.avg);
  }, [filtered]);

  const strugglers = useMemo(() => topLearners.slice().reverse().slice(0, 5), [topLearners]);

  // Mock term trend (Term 1 → Term 2 → Term 3 projected)
  const termTrend = useMemo(() => {
    const base = avgScore || 60;
    return [
      { term: "Term 1", avg: Math.max(20, base - 6) },
      { term: "Term 2", avg: base },
      { term: "Term 3", avg: Math.min(98, base + 3) },
    ];
  }, [avgScore]);

  function exportCsv() {
    const rows = [
      ["Learner", "Class", "Subject", "Term", "Score", "Level"],
      ...filtered.map((a) => {
        const l = LEARNERS.find((x) => x.id === a.learnerId)!;
        return [`${l.firstName} ${l.lastName}`, classNameById(a.classId), a.subject, a.term, String(a.score), a.level];
      }),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `exam-analytics-${scope}-${subject}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  const canView = session?.user.role === "admin" || session?.user.role === "teacher";
  if (!canView) {
    return (
      <>
        <PageHeader title="Exam Analytics" description="Restricted view" />
        <PageBody>
          <Card><CardContent className="p-8 text-sm text-muted-foreground">
            Exam analytics are available to the Head of Institution and teachers.
          </CardContent></Card>
        </PageBody>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Exam Analytics"
        description="CBC assessment insights across classes, subjects, and learners."
        actions={
          <Button variant="outline" onClick={exportCsv} className="gap-2">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />
      <PageBody>
        <div className="flex flex-wrap gap-3">
          <Select value={scope} onValueChange={(v) => { setScope(v); setSubject("all"); }}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All classes</SelectItem>
              {CLASSES.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger className="w-56"><SelectValue placeholder="Subject" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All subjects</SelectItem>
              {subjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <StatCard icon={Users} label="Assessment entries" value={totalEntries.toString()} />
          <StatCard icon={Award} label="Average score" value={`${avgScore}%`} />
          <StatCard icon={TrendingUp} label="Meeting expectations+" value={`${meetingPct}%`} tone="success" />
          <StatCard icon={TrendingDown} label="Below expectations" value={`${levelDist.find(d => d.name === "BE")?.value ?? 0}`} tone="danger" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>CBC Level Distribution</CardTitle>
              <CardDescription>How learners are performing against expectations.</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={levelDist} dataKey="value" nameKey="label" innerRadius={55} outerRadius={95} paddingAngle={2}>
                    {levelDist.map((entry) => <Cell key={entry.name} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Class Average Scores</CardTitle>
              <CardDescription>Mean score per class for the current filter.</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classPerf}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="avg" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Subject Mastery</CardTitle>
              <CardDescription>Strongest and weakest subjects overall.</CardDescription>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectPerf} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <YAxis type="category" dataKey="subject" width={140} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="avg" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Term-on-Term Trend</CardTitle>
              <CardDescription>Average score progression across terms.</CardDescription>
            </CardHeader>
            <CardContent className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={termTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="term" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="avg" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <LearnerTable title="Top Performers" description="Highest average across selected filters." rows={topLearners.slice(0, 10)} tone="success" />
          <LearnerTable title="Needing Support" description="Learners with lowest averages — plan interventions." rows={strugglers} tone="danger" />
        </div>
      </PageBody>
    </>
  );
}

function StatCard({
  icon: Icon, label, value, tone,
}: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; tone?: "success" | "danger" }) {
  const toneCls = tone === "success" ? "text-success" : tone === "danger" ? "text-destructive" : "text-primary";
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className={`mt-1 font-display text-2xl font-semibold ${toneCls}`}>{value}</p>
          </div>
          <Icon className={`h-8 w-8 ${toneCls} opacity-70`} />
        </div>
      </CardContent>
    </Card>
  );
}

function LearnerTable({
  title, description, rows, tone,
}: {
  title: string; description: string;
  rows: { id: string; name: string; className: string; avg: number; subjects: number }[];
  tone: "success" | "danger";
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Learner</TableHead>
              <TableHead>Class</TableHead>
              <TableHead className="text-right">Average</TableHead>
              <TableHead className="text-right">Subjects</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center text-sm text-muted-foreground py-6">No data for the current filters.</TableCell></TableRow>
            ) : rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell>{r.className}</TableCell>
                <TableCell className="text-right">
                  <Badge className={tone === "success" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}>
                    {r.avg}%
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-muted-foreground">{r.subjects}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
