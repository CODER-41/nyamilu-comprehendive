import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { fetchLearner } from "@/lib/api/learners";
import { fetchClasses, classDisplayName } from "@/lib/api/classes";
import { fetchLearnerAttendance, type AttendanceStatus } from "@/lib/api/attendance";
import { fetchReportCard, CBC_LEVEL_META } from "@/lib/api/academics";
import { fetchLearnerBalance, fetchLearnerReceipts, formatKes } from "@/lib/api/fees";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchUsers } from "@/lib/api/users";
import { linkGuardian } from "@/lib/api/learners";
import { useAuth } from "@/lib/auth/AuthContext";
import { toast } from "sonner";

const CURRENT_TERM = "Term 2";

export const Route = createFileRoute("/app/students/$id")({
  component: LearnerDetail,
});

function LearnerDetail() {
  const { id } = Route.useParams();
  const { session } = useAuth();

  const learnerQuery = useQuery({ queryKey: ["learner", id], queryFn: () => fetchLearner(id) });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const attendanceQuery = useQuery({ queryKey: ["attendance", id], queryFn: () => fetchLearnerAttendance(id) });
  const reportCardQuery = useQuery({ queryKey: ["report-card", id, CURRENT_TERM], queryFn: () => fetchReportCard(id, CURRENT_TERM) });
  const balanceQuery = useQuery({ queryKey: ["balance", id, CURRENT_TERM], queryFn: () => fetchLearnerBalance(id, CURRENT_TERM) });
  const receiptsQuery = useQuery({ queryKey: ["receipts", id], queryFn: () => fetchLearnerReceipts(id) });

  if (learnerQuery.isLoading) {
    return <PageBody><p className="text-muted-foreground">Loading…</p></PageBody>;
  }

  if (learnerQuery.isError || !learnerQuery.data) {
    return (
      <PageBody>
        <p>Learner not found.</p>
        <Link to="/app/students"><Button variant="outline" className="mt-4">Back</Button></Link>
      </PageBody>
    );
  }

  const learner = learnerQuery.data;
  const cls = classesQuery.data?.find((c) => c.id === learner.class_id);

  const attendance = attendanceQuery.data ?? [];
  const present = attendance.filter((a) => a.status === "present").length;
  const rate = attendance.length ? Math.round((present / attendance.length) * 100) : 0;

  const entries = reportCardQuery.data?.entries ?? [];
  const scored = entries.filter((e) => e.score !== null);
  const avg = scored.length ? Math.round(scored.reduce((s, e) => s + (e.score ?? 0), 0) / scored.length) : 0;

  const balance = balanceQuery.data?.balance ?? 0;
  const receipts = receiptsQuery.data ?? [];

  return (
    <>
      <PageHeader
        title={learner.full_name}
        description={`${classDisplayName(cls)} · Adm ${learner.admission_number}`}
        actions={<><Link to="/app/students"><Button variant="outline" size="sm"><ArrowLeft className="mr-2 h-4 w-4" />All learners</Button></Link>{session?.user.role === "admin" && <LinkGuardianDialog learnerId={learner.id} />}</>}
      />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Attendance</p><p className="font-display text-2xl font-bold">{attendanceQuery.isLoading ? "…" : `${rate}%`}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Average</p><p className="font-display text-2xl font-bold">{reportCardQuery.isLoading ? "…" : `${avg}%`}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Fees balance</p><p className={`font-display text-2xl font-bold ${balance > 0 ? "text-destructive" : "text-success"}`}>{balanceQuery.isLoading ? "…" : formatKes(Math.max(0, balance))}</p></CardContent></Card>
        </div>

        <Tabs defaultValue="profile">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="academics">Academics</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="fees">Fees</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card>
              <CardHeader><CardTitle>Learner profile</CardTitle></CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 text-sm">
                <Field label="Full name" value={learner.full_name} />
                <Field label="Date of birth" value={learner.date_of_birth} />
                <Field label="Admission number" value={learner.admission_number} />
                <Field label="Class" value={classDisplayName(cls)} />
                <Field label="Status" value={learner.status} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="academics">
            <Card>
              <CardHeader><CardTitle>Report card{reportCardQuery.data ? ` · ${reportCardQuery.data.term}` : ""}</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow><TableHead>Subject</TableHead><TableHead>Score</TableHead><TableHead>Level</TableHead><TableHead>Remark</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((e, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{e.subject_name}</TableCell>
                        <TableCell>{e.score !== null ? `${e.score}%` : "—"}</TableCell>
                        <TableCell>
                          {e.cbc_level ? (
                            <Badge className={CBC_LEVEL_META[e.cbc_level].tone + " border-0"}>
                              {e.cbc_level} · {CBC_LEVEL_META[e.cbc_level].label}
                            </Badge>
                          ) : "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{e.teacher_remarks ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                    {entries.length === 0 && !reportCardQuery.isLoading && (
                      <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">No assessments recorded yet.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="attendance">
            <Card>
              <CardHeader><CardTitle>Attendance log ({attendance.length} records)</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead>Recorded by</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {attendance.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell>{a.date}</TableCell>
                        <TableCell><StatusBadge status={a.status} /></TableCell>
                        <TableCell className="text-muted-foreground text-xs">{a.recorded_by}</TableCell>
                      </TableRow>
                    ))}
                    {attendance.length === 0 && !attendanceQuery.isLoading && (
                      <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-6">No attendance recorded yet.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="fees">
            <Card>
              <CardHeader><CardTitle>Receipts</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>Receipt No.</TableHead><TableHead>Payment ID</TableHead><TableHead className="text-right">PDF</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {receipts.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-mono text-xs">{r.receipt_number}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{r.payment_id}</TableCell>
                        <TableCell className="text-right">
                          {r.pdf_url ? <a href={r.pdf_url} target="_blank" rel="noreferrer" className="text-primary hover:underline">View</a> : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                    {receipts.length === 0 && !receiptsQuery.isLoading && (
                      <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-6">No receipts yet.</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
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
      <p className="mt-1 font-medium capitalize">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: AttendanceStatus }) {
  const map = {
    present: "bg-success/15 text-success",
    absent: "bg-destructive/15 text-destructive",
    late: "bg-warning/25 text-warning-foreground",
  } as const;
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium capitalize ${map[status]}`}>{status}</span>;
}

function LinkGuardianDialog({ learnerId }: { learnerId: string }) {
  const [open, setOpen] = useState(false);
  const [guardianId, setGuardianId] = useState("");
  const [relationship, setRelationship] = useState("");
  const parentsQuery = useQuery({ queryKey: ["users", "parents"], queryFn: fetchUsers });
  const queryClient = useQueryClient();
  const parents = (parentsQuery.data ?? []).filter((user) => user.role === "parent");
  const mutation = useMutation({
    mutationFn: () => linkGuardian(learnerId, { guardian_id: guardianId, relationship: relationship || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learners"] });
      toast.success("Parent linked to learner.");
      setOpen(false);
      setGuardianId("");
      setRelationship("");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not link parent."),
  });

  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button size="sm">Link parent</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Link parent account</DialogTitle></DialogHeader><div className="space-y-3"><div className="space-y-2"><Label>Parent</Label><Select value={guardianId} onValueChange={setGuardianId}><SelectTrigger><SelectValue placeholder="Choose a parent account" /></SelectTrigger><SelectContent>{parents.map((parent) => <SelectItem key={parent.id} value={parent.id}>{parent.full_name}{parent.email ? ` · ${parent.email}` : ""}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label>Relationship (optional)</Label><Input value={relationship} onChange={(event) => setRelationship(event.target.value)} placeholder="e.g. Mother, Father, Guardian" /></div></div><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!guardianId || mutation.isPending} onClick={() => mutation.mutate()}>{mutation.isPending ? "Linking…" : "Link parent"}</Button></DialogFooter></DialogContent></Dialog>;
}
