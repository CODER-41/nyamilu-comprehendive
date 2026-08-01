import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import {
  fetchClasses, createClass, assignTeacher,
  classDisplayName, GRADE_LEVELS, type GradeLevel,
} from "@/lib/api/classes";
import { fetchUsers } from "@/lib/api/users";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GraduationCap, Plus, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/classes")({
  component: ClassesPage,
});

function ClassesPage() {
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });

  return (
    <>
      <PageHeader
        title="Classes"
        description="PP1 · Primary · Junior School (Grade 7–9)"
        actions={<AddClassDialog />}
      />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(classesQuery.data ?? []).map((c) => (
            <Card key={c.id}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>{classDisplayName(c)}</CardTitle>
                    <Badge variant={c.status === "active" ? "secondary" : "outline"} className="mt-1 capitalize">{c.status}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground">Class teacher</p>
                  <p className="text-sm font-medium">{c.class_teacher?.full_name ?? "Not yet assigned"}</p>
                </div>
                <AssignTeacherDialog classId={c.id} className={classDisplayName(c)} />
              </CardContent>
            </Card>
          ))}
          {!classesQuery.isLoading && (classesQuery.data ?? []).length === 0 && (
            <p className="text-muted-foreground text-sm">No classes yet. Add one to get started.</p>
          )}
        </div>
      </PageBody>
    </>
  );
}

function AddClassDialog() {
  const [open, setOpen] = useState(false);
  const [gradeLevel, setGradeLevel] = useState<GradeLevel | "">("");
  const [streamLabel, setStreamLabel] = useState("");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => createClass({ grade_level: gradeLevel as GradeLevel, stream_label: streamLabel || null }),
    onSuccess: () => {
      toast.success("Class created.");
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      setOpen(false);
      setGradeLevel("");
      setStreamLabel("");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to create class."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" />Add class</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add class</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Grade level</Label>
            <Select value={gradeLevel} onValueChange={(v) => setGradeLevel(v as GradeLevel)}>
              <SelectTrigger><SelectValue placeholder="Choose a grade" /></SelectTrigger>
              <SelectContent>
                {GRADE_LEVELS.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Stream label (optional)</Label>
            <Input value={streamLabel} onChange={(e) => setStreamLabel(e.target.value)} placeholder="e.g. A, B, North" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={!gradeLevel || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? "Saving…" : "Save class"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AssignTeacherDialog({ classId, className }: { classId: string; className: string }) {
  const [open, setOpen] = useState(false);
  const [teacherId, setTeacherId] = useState("");
  const [isClassTeacher, setIsClassTeacher] = useState(true);
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: fetchUsers });
  const teachers = (usersQuery.data ?? []).filter((u) => u.role === "teacher");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => assignTeacher({ teacher_id: teacherId, class_id: classId, is_class_teacher: isClassTeacher }),
    onSuccess: () => {
      toast.success("Teacher assigned.");
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      setOpen(false);
      setTeacherId("");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to assign teacher."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full"><UserPlus className="mr-2 h-4 w-4" />Assign teacher</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Assign teacher — {className}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Teacher</Label>
            <Select value={teacherId} onValueChange={setTeacherId}>
              <SelectTrigger><SelectValue placeholder="Choose a teacher" /></SelectTrigger>
              <SelectContent>
                {teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isClassTeacher} onChange={(e) => setIsClassTeacher(e.target.checked)} />
            Set as class teacher (primary)
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={!teacherId || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? "Saving…" : "Assign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}