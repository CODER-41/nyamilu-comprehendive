import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { fetchLearners } from "@/lib/api/learners";
import { createDisciplineRecord, fetchDisciplineRecords, type Severity } from "@/lib/api/discipline";
import { useAuth } from "@/lib/auth/AuthContext";

export const Route = createFileRoute("/app/discipline")({ component: DisciplinePage });

function DisciplinePage() {
  const { session } = useAuth();
  const recordsQuery = useQuery({ queryKey: ["discipline"], queryFn: fetchDisciplineRecords });
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });
  const learnersById = new Map((learnersQuery.data ?? []).map((learner) => [learner.id, learner]));
  const canCreate = session?.user.role === "admin" || session?.user.role === "teacher";

  return (
    <>
      <PageHeader title="Discipline" description={canCreate ? "Confidential discipline log." : "Notes shared with you."} actions={canCreate ? <LogIncidentDialog learners={learnersQuery.data ?? []} /> : undefined} />
      <PageBody>
        {recordsQuery.isError && <p className="text-sm text-destructive">Unable to load discipline records.</p>}
        {!recordsQuery.isLoading && !recordsQuery.isError && (recordsQuery.data ?? []).length === 0 && (
          <Card><CardContent className="p-10 text-center text-muted-foreground">No incidents recorded.</CardContent></Card>
        )}
        <div className="space-y-3">
          {(recordsQuery.data ?? []).map((record) => {
            const learner = learnersById.get(record.learner_id);
            return (
              <Card key={record.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/25 text-warning-foreground"><ShieldAlert className="h-4 w-4" /></div>
                      <div>
                        <CardTitle className="text-base">{learner?.full_name ?? "Learner"}</CardTitle>
                        {record.category && <p className="text-xs text-muted-foreground">{record.category}</p>}
                      </div>
                    </div>
                    <Badge variant={record.severity === "severe" ? "destructive" : record.severity === "moderate" ? "default" : "secondary"}>{record.severity}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-1 text-sm"><p>{record.description}</p><p className="text-muted-foreground"><span className="font-medium text-foreground">Action:</span> {record.action_taken ?? "—"}</p></CardContent>
              </Card>
            );
          })}
        </div>
      </PageBody>
    </>
  );
}

function LogIncidentDialog({ learners }: { learners: Awaited<ReturnType<typeof fetchLearners>> }) {
  const [open, setOpen] = useState(false);
  const [learnerId, setLearnerId] = useState("");
  const [category, setCategory] = useState("");
  const [severity, setSeverity] = useState<Severity>("minor");
  const [description, setDescription] = useState("");
  const [action, setAction] = useState("");
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => createDisciplineRecord({ learner_id: learnerId, category, severity, description, action_taken: action || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["discipline"] });
      toast.success("Incident recorded.");
      setOpen(false);
      setLearnerId("");
      setCategory("");
      setDescription("");
      setAction("");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save incident."),
  });

  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" />Log incident</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Log discipline incident</DialogTitle></DialogHeader><div className="space-y-3"><div className="space-y-2"><Label>Learner</Label><Select value={learnerId} onValueChange={setLearnerId}><SelectTrigger><SelectValue placeholder="Choose a learner" /></SelectTrigger><SelectContent>{learners.map((learner) => <SelectItem key={learner.id} value={learner.id}>{learner.full_name}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label>Category</Label><Input placeholder="e.g. uniform, late, fighting" value={category} onChange={(event) => setCategory(event.target.value)} /></div><div className="space-y-2"><Label>Severity</Label><Select value={severity} onValueChange={(value) => setSeverity(value as Severity)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="minor">Minor</SelectItem><SelectItem value="moderate">Moderate</SelectItem><SelectItem value="severe">Severe</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label>Description</Label><Textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} /></div><div className="space-y-2"><Label>Action taken</Label><Input value={action} onChange={(event) => setAction(event.target.value)} /></div></div><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!learnerId || !category.trim() || !description.trim() || mutation.isPending} onClick={() => mutation.mutate()}>Save</Button></DialogFooter></DialogContent></Dialog>;
}