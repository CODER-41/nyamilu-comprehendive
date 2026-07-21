import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { DISCIPLINE, LEARNERS, classNameById, learnerById } from "@/lib/data/seed";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/discipline")({
  component: DisciplinePage,
});

function DisciplinePage() {
  const { session } = useAuth();
  const isParent = session?.user.role === "parent";
  const ids = session?.user.parentChildIds ?? [];
  const list = isParent ? DISCIPLINE.filter((d) => ids.includes(d.learnerId)) : DISCIPLINE;

  return (
    <>
      <PageHeader
        title="Discipline"
        description={isParent ? "Notes shared with you." : "Confidential discipline log."}
        actions={!isParent ? <LogIncidentDialog /> : undefined}
      />
      <PageBody>
        {list.length === 0 && (
          <Card><CardContent className="p-10 text-center text-muted-foreground">No incidents recorded.</CardContent></Card>
        )}
        <div className="space-y-3">
          {list.map((d) => {
            const l = learnerById(d.learnerId);
            return (
              <Card key={d.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/25 text-warning-foreground">
                        <ShieldAlert className="h-4 w-4" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{l?.firstName} {l?.lastName}</CardTitle>
                        <p className="text-xs text-muted-foreground">{classNameById(l?.classId ?? "")} · {d.date}</p>
                      </div>
                    </div>
                    <Badge variant={d.category === "Major" ? "destructive" : d.category === "Moderate" ? "default" : "secondary"}>{d.category}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="text-sm space-y-1">
                  <p>{d.description}</p>
                  <p className="text-muted-foreground"><span className="font-medium text-foreground">Action:</span> {d.action}</p>
                  <p className="text-xs text-muted-foreground">Logged by {d.loggedBy}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </PageBody>
    </>
  );
}

function LogIncidentDialog() {
  const [open, setOpen] = useState(false);
  const [learnerId, setLearnerId] = useState("");
  const [cat, setCat] = useState("Minor");
  const [desc, setDesc] = useState("");
  const [action, setAction] = useState("");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" />Log incident</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Log discipline incident</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Learner</Label>
            <Select value={learnerId} onValueChange={setLearnerId}>
              <SelectTrigger><SelectValue placeholder="Choose a learner" /></SelectTrigger>
              <SelectContent className="max-h-72">{LEARNERS.map((l) => <SelectItem key={l.id} value={l.id}>{l.firstName} {l.lastName} · {classNameById(l.classId)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Severity</Label>
            <Select value={cat} onValueChange={setCat}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="Minor">Minor</SelectItem><SelectItem value="Moderate">Moderate</SelectItem><SelectItem value="Major">Major</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>Description</Label><Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
          <div className="space-y-2"><Label>Action taken</Label><Input value={action} onChange={(e) => setAction(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => { toast.success("Incident logged. Parent will be notified for Moderate/Major cases."); setOpen(false); }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
