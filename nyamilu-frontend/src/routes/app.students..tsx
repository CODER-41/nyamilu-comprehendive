import { createFileRoute, Link } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { learnerById, classNameById, ASSESSMENTS, ATTENDANCE, PAYMENTS, DISCIPLINE, balanceForLearner, formatKes, CBC_LEVEL_META } from "@/lib/data/seed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/app/students/$id")({
  component: LearnerDetail,
});

function LearnerDetail() {
  const { id } = Route.useParams();
  const learner = learnerById(id);
  if (!learner) {
    return (
      <PageBody>
        <p>Learner not found.</p>
        <Link to="/app/students"><Button variant="outline" className="mt-4">Back</Button></Link>
      </PageBody>
    );
  }

  const attendance = ATTENDANCE.filter((a) => a.learnerId === id);
  const present = attendance.filter((a) => a.status === "present").length;
  const rate = attendance.length ? Math.round((present / attendance.length) * 100) : 0;
  const assessments = ASSESSMENTS.filter((a) => a.learnerId === id);
  const avg = assessments.length ? Math.round(assessments.reduce((s, a) => s + a.score, 0) / assessments.length) : 0;
  const payments = PAYMENTS.filter((p) => p.learnerId === id);
  const bal = balanceForLearner(id);
  const disc = DISCIPLINE.filter((d) => d.learnerId === id);

  return (
    <>
      <PageHeader
        title={`${learner.firstName} ${learner.lastName}`}
        description={`${classNameById(learner.classId)} · Adm ${learner.admissionNo}`}
        actions={<Link to="/app/students"><Button variant="outline" size="sm"><ArrowLeft className="mr-2 h-4 w-4" />All learners</Button></Link>}
      />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-4">
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Attendance</p><p className="font-display text-2xl font-bold">{rate}%</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Average</p><p className="font-display text-2xl font-bold">{avg}%</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Fees balance</p><p className={`font-display text-2xl font-bold ${bal > 0 ? "text-destructive" : "text-success"}`}>{formatKes(Math.max(0, bal))}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Discipline notes</p><p className="font-display text-2xl font-bold">{disc.length}</p></CardContent></Card>
        </div>

        <Tabs defaultValue="profile">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="academics">Academics</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="fees">Fees</TabsTrigger>
            <TabsTrigger value="discipline">Discipline</TabsTrigger>
          </TabsList>
          <TabsContent value="profile">
            <Card>
              <CardHeader><CardTitle>Learner profile</CardTitle></CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 text-sm">
                <Field label="Full name" value={`${learner.firstName} ${learner.lastName}`} />
                <Field label="Gender" value={learner.gender === "F" ? "Female" : "Male"} />
                <Field label="Date of birth" value={learner.dob} />
                <Field label="Admission number" value={learner.admissionNo} />
                <Field label="Admitted on" value={learner.admittedOn} />
                <Field label="Class" value={classNameById(learner.classId)} />
                <Field label="Guardian" value={learner.guardianName} />
                <Field label="Guardian phone" value={learner.guardianPhone} />
                {learner.guardianEmail ? <Field label="Guardian email" value={learner.guardianEmail} /> : null}
                <Field label="Address" value={learner.address} />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="academics">
            <Card>
              <CardHeader><CardTitle>CBC assessments · Term 2, 2026</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow><TableHead>Subject</TableHead><TableHead>Score</TableHead><TableHead>Level</TableHead><TableHead>Remark</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>
                    {assessments.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.subject}</TableCell>
                        <TableCell>{a.score}%</TableCell>
                        <TableCell><Badge className={CBC_LEVEL_META[a.level].tone + " border-0"}>{a.level} · {CBC_LEVEL_META[a.level].label}</Badge></TableCell>
                        <TableCell className="text-muted-foreground">{a.remark}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="attendance">
            <Card>
              <CardHeader><CardTitle>Attendance log (last {attendance.length} days)</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {attendance.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell>{a.date}</TableCell>
                        <TableCell><StatusBadge status={a.status} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="fees">
            <Card>
              <CardHeader><CardTitle>Payments</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Method</TableHead><TableHead>Reference</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>{p.paidOn}</TableCell>
                        <TableCell>{p.method}</TableCell>
                        <TableCell className="font-mono text-xs">{p.reference}</TableCell>
                        <TableCell className="text-right font-medium">{formatKes(p.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="discipline">
            <Card>
              <CardHeader><CardTitle>Discipline records</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {disc.length === 0 ? <p className="text-sm text-muted-foreground">No incidents recorded.</p> : disc.map((d) => (
                  <div key={d.id} className="rounded-md border p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{d.date}</p>
                      <Badge variant={d.category === "Major" ? "destructive" : d.category === "Moderate" ? "default" : "secondary"}>{d.category}</Badge>
                    </div>
                    <p className="mt-1 text-sm">{d.description}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Action: {d.action} · Logged by {d.loggedBy}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </PageBody>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: "present" | "absent" | "late" }) {
  const map = {
    present: "bg-success/15 text-success",
    absent: "bg-destructive/15 text-destructive",
    late: "bg-warning/25 text-warning-foreground",
  } as const;
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium capitalize ${map[status]}`}>{status}</span>;
}
