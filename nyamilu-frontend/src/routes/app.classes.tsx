import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { CLASSES, STAFF } from "@/lib/data/seed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap } from "lucide-react";

export const Route = createFileRoute("/app/classes")({
  component: ClassesPage,
});

function ClassesPage() {
  return (
    <>
      <PageHeader title="Classes" description="PP1 · Primary · Junior School (Grade 7–9)" />
      <PageBody>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CLASSES.map((c) => {
            const teacher = STAFF.find((s) => s.id === c.teacherId);
            return (
              <Card key={c.id}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle>{c.name}</CardTitle>
                      <Badge variant="secondary" className="mt-1 capitalize">{c.level.replace("-", " ")}</Badge>
                    </div>
                    <div className="ml-auto text-right">
                      <p className="text-xs text-muted-foreground">Enrollment</p>
                      <p className="font-display text-xl font-bold">{c.enrollment}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Class teacher</p>
                    <p className="text-sm font-medium">{teacher?.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Subjects</p>
                    <div className="flex flex-wrap gap-1">
                      {c.subjects.map((s) => <span key={s} className="rounded bg-muted px-2 py-0.5 text-xs">{s}</span>)}
                    </div>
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
