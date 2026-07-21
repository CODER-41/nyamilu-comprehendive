import { createFileRoute, Link } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { useAuth } from "@/lib/auth/AuthContext";
import { LEARNERS, ASSESSMENTS, ATTENDANCE, classNameById, balanceForLearner, formatKes, CBC_LEVEL_META, scoreToLevel } from "@/lib/data/seed";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/my-children")({
  component: MyChildrenPage,
});

function MyChildrenPage() {
  const { session } = useAuth();
  const ids = session?.user.parentChildIds ?? [];
  const children = LEARNERS.filter((l) => ids.includes(l.id));
  return (
    <>
      <PageHeader title="My children" description="Detailed view for each of your children." />
      <PageBody>
        <div className="grid gap-4 lg:grid-cols-2">
          {children.map((c) => {
            const attendance = ATTENDANCE.filter((a) => a.learnerId === c.id);
            const present = attendance.filter((a) => a.status === "present").length;
            const rate = attendance.length ? Math.round((present / attendance.length) * 100) : 0;
            const grades = ASSESSMENTS.filter((a) => a.learnerId === c.id);
            const avg = grades.length ? Math.round(grades.reduce((s, g) => s + g.score, 0) / grades.length) : 0;
            const bal = balanceForLearner(c.id);
            return (
              <Card key={c.id}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-primary/15 text-primary flex items-center justify-center font-semibold">
                      {c.firstName[0]}{c.lastName[0]}
                    </div>
                    <div>
                      <CardTitle>{c.firstName} {c.lastName}</CardTitle>
                      <CardDescription>{classNameById(c.classId)} · Adm {c.admissionNo}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-md bg-muted p-3"><p className="text-xs text-muted-foreground">Attendance</p><p className="font-display text-lg font-bold">{rate}%</p></div>
                    <div className="rounded-md bg-muted p-3"><p className="text-xs text-muted-foreground">Average</p><p className="font-display text-lg font-bold">{avg}%</p></div>
                    <div className="rounded-md bg-muted p-3"><p className="text-xs text-muted-foreground">Fees</p><p className={`font-display text-lg font-bold ${bal > 0 ? "text-destructive" : "text-success"}`}>{formatKes(Math.max(0, bal))}</p></div>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Subject performance</p>
                    <div className="space-y-1">
                      {grades.map((g) => (
                        <div key={g.id} className="flex items-center justify-between text-sm border-b py-1">
                          <span>{g.subject}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">{g.score}%</span>
                            <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${CBC_LEVEL_META[scoreToLevel(g.score)].tone}`}>{g.level}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link to="/app/students/$id" params={{ id: c.id }} className="flex-1"><Button variant="outline" className="w-full">Full profile</Button></Link>
                    <Link to="/app/fees" className="flex-1"><Button className="w-full">Fees</Button></Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </PageBody>
    </>
  );
}
