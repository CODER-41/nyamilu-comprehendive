import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { STAFF, classNameById } from "@/lib/data/seed";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/app/staff")({
  component: StaffPage,
});

function StaffPage() {
  return (
    <>
      <PageHeader
        title="Staff"
        description="Teachers, bursar and administration"
        actions={<Button size="sm"><Plus className="mr-2 h-4 w-4" />Add staff</Button>}
      />
      <PageBody>
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Subject / Assignment</TableHead><TableHead>Class</TableHead><TableHead>Phone</TableHead><TableHead>Email</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {STAFF.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell><Badge variant="secondary" className="capitalize">{s.role}</Badge></TableCell>
                    <TableCell>{s.subject ?? "—"}</TableCell>
                    <TableCell>{s.classId ? classNameById(s.classId) : "—"}</TableCell>
                    <TableCell className="text-sm">{s.phone}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{s.email}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}
