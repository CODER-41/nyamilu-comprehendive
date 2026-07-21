import { createFileRoute, Link } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { LEARNERS, CLASSES, classNameById, balanceForLearner, formatKes } from "@/lib/data/seed";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Download } from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/app/students")({
  component: StudentsPage,
});

function StudentsPage() {
  const { session } = useAuth();
  const [q, setQ] = useState("");
  const [classFilter, setClassFilter] = useState<string>("all");

  const scoped = useMemo(() => {
    let list = LEARNERS;
    if (session?.user.role === "teacher" && session.user.teacherClassId) {
      list = list.filter((l) => l.classId === session.user.teacherClassId);
    }
    if (session?.user.role === "parent") {
      const ids = session.user.parentChildIds ?? [];
      list = list.filter((l) => ids.includes(l.id));
    }
    if (classFilter !== "all") list = list.filter((l) => l.classId === classFilter);
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter((l) =>
        `${l.firstName} ${l.lastName} ${l.admissionNo} ${l.guardianName}`.toLowerCase().includes(s),
      );
    }
    return list;
  }, [q, classFilter, session]);

  const canEdit = session?.user.role === "admin";

  return (
    <>
      <PageHeader
        title="Learners"
        description={`${scoped.length} learner${scoped.length === 1 ? "" : "s"}`}
        actions={
          <>
            <Button variant="outline" size="sm"><Download className="mr-2 h-4 w-4" />Export</Button>
            {canEdit ? <Button size="sm"><Plus className="mr-2 h-4 w-4" />Admit learner</Button> : null}
          </>
        }
      />
      <PageBody>
        <Card>
          <CardContent className="p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name, admission or guardian…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
            </div>
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-full md:w-56"><SelectValue placeholder="Class" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All classes</SelectItem>
                {CLASSES.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Learner</TableHead>
                  <TableHead>Adm No.</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Guardian</TableHead>
                  <TableHead className="hidden md:table-cell">Contact</TableHead>
                  {session?.user.role !== "teacher" ? <TableHead className="text-right">Fees</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {scoped.map((l) => {
                  const bal = balanceForLearner(l.id);
                  return (
                    <TableRow key={l.id} className="hover:bg-muted/40">
                      <TableCell>
                        <Link to="/app/students/$id" params={{ id: l.id }} className="flex items-center gap-3 hover:text-primary">
                          <div className="h-8 w-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold">
                            {l.firstName[0]}{l.lastName[0]}
                          </div>
                          <div>
                            <p className="font-medium">{l.firstName} {l.lastName}</p>
                            <p className="text-xs text-muted-foreground">{l.gender === "F" ? "Female" : "Male"}</p>
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{l.admissionNo}</TableCell>
                      <TableCell><Badge variant="secondary">{classNameById(l.classId)}</Badge></TableCell>
                      <TableCell className="text-sm">{l.guardianName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground hidden md:table-cell">{l.guardianPhone}</TableCell>
                      {session?.user.role !== "teacher" ? (
                        <TableCell className="text-right">
                          {bal > 0 ? (
                            <span className="text-destructive font-medium">{formatKes(bal)}</span>
                          ) : (
                            <span className="text-success font-medium">Cleared</span>
                          )}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  );
                })}
                {scoped.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-10">No learners match your filters.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}
