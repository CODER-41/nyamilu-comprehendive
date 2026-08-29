import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { createLearner, fetchLearners } from "@/lib/api/learners";
import { fetchClasses, classDisplayName, type ClassOut } from "@/lib/api/classes";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/app/students")({
  component: StudentsPage,
});

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}

function initials(fullName: string) {
  const { first, last } = splitName(fullName);
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

function StudentsPage() {
  const { session } = useAuth();
  const [q, setQ] = useState("");
  const [classFilter, setClassFilter] = useState<string>("all");

  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });

  const classById = useMemo(() => {
    const map = new Map<string, ClassOut>();
    (classesQuery.data ?? []).forEach((c) => map.set(c.id, c));
    return map;
  }, [classesQuery.data]);

  const scoped = useMemo(() => {
    // Role-based scoping already happens server-side in GET /api/v1/learners/ —
    // this list is only client-side search/class filtering on top of that.
    let list = learnersQuery.data ?? [];
    if (classFilter !== "all") list = list.filter((l) => l.class_id === classFilter);
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter((l) => `${l.full_name} ${l.admission_number}`.toLowerCase().includes(s));
    }
    return list;
  }, [q, classFilter, learnersQuery.data]);

  const canEdit = session?.user.role === "admin";
  const isLoading = learnersQuery.isLoading || classesQuery.isLoading;
  const isError = learnersQuery.isError || classesQuery.isError;

  return (
    <>
      <PageHeader
        title="Learners"
        description={isLoading ? "Loading…" : `${scoped.length} learner${scoped.length === 1 ? "" : "s"}`}
        actions={
          <>
            <Button variant="outline" size="sm"><Download className="mr-2 h-4 w-4" />Export</Button>
            {canEdit ? <AdmitLearnerDialog classes={classesQuery.data ?? []} /> : null}
          </>
        }
      />
      <PageBody>
        <Card>
          <CardContent className="p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name or admission no…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
            </div>
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-full md:w-56"><SelectValue placeholder="Class" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All classes</SelectItem>
                {(classesQuery.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{classDisplayName(c)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0 overflow-x-auto">
            {isError ? (
              <p className="p-6 text-sm text-destructive">Couldn't load learners. Check your connection and try again.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Learner</TableHead>
                    <TableHead>Adm No.</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scoped.map((l) => {
                    const { first, last } = splitName(l.full_name);
                    return (
                      <TableRow key={l.id} className="hover:bg-muted/40">
                        <TableCell>
                          <Link to="/app/students/$id" params={{ id: l.id }} className="flex items-center gap-3 hover:text-primary">
                            <div className="h-8 w-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold">
                              {initials(l.full_name)}
                            </div>
                            <div>
                              <p className="font-medium">{first} {last}</p>
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{l.admission_number}</TableCell>
                        <TableCell><Badge variant="secondary">{classDisplayName(classById.get(l.class_id))}</Badge></TableCell>
                        <TableCell>
                          <Badge variant={l.status === "active" ? "secondary" : "outline"} className="capitalize">{l.status}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {!isLoading && scoped.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-10">No learners match your filters.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}

function AdmitLearnerDialog({ classes }: { classes: ClassOut[] }) {
  const [open, setOpen] = useState(false);
  const [admissionNumber, setAdmissionNumber] = useState("");
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [classId, setClassId] = useState("");
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => createLearner({
      admission_number: admissionNumber,
      full_name: fullName,
      date_of_birth: dateOfBirth,
      class_id: classId,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learners"] });
      toast.success("Learner admitted.");
      setOpen(false);
      setAdmissionNumber("");
      setFullName("");
      setDateOfBirth("");
      setClassId("");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not admit learner."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" />Admit learner</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Admit learner</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2"><Label>Full name</Label><Input value={fullName} onChange={(event) => setFullName(event.target.value)} /></div>
          <div className="space-y-2"><Label>Admission number</Label><Input value={admissionNumber} onChange={(event) => setAdmissionNumber(event.target.value)} /></div>
          <div className="space-y-2"><Label>Date of birth</Label><Input type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} /></div>
          <div className="space-y-2"><Label>Class</Label><Select value={classId} onValueChange={setClassId}><SelectTrigger><SelectValue placeholder="Choose a class" /></SelectTrigger><SelectContent>{classes.map((item) => <SelectItem key={item.id} value={item.id}>{classDisplayName(item)}</SelectItem>)}</SelectContent></Select></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!fullName.trim() || !admissionNumber.trim() || !dateOfBirth || !classId || mutation.isPending} onClick={() => mutation.mutate()}>{mutation.isPending ? "Saving…" : "Admit learner"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
