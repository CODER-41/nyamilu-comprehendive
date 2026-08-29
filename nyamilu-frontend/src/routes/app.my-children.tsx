import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { fetchClasses, classDisplayName } from "@/lib/api/classes";
import { fetchLearners } from "@/lib/api/learners";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/my-children")({ component: MyChildrenPage });

function MyChildrenPage() {
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const learners = learnersQuery.data ?? [];

  return (
    <>
      <PageHeader title="My children" description="Learners linked to your parent account." />
      <PageBody>
        {learnersQuery.isError && <p className="text-sm text-destructive">Couldn’t load linked learners.</p>}
        {!learnersQuery.isLoading && !learnersQuery.isError && learners.length === 0 && <Card><CardContent className="p-10 text-center text-muted-foreground">No children are linked to this account yet. Ask the school administrator to link your account.</CardContent></Card>}
        <div className="grid gap-4 lg:grid-cols-2">
          {learners.map((learner) => {
            const initials = learner.full_name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
            const schoolClass = classesQuery.data?.find((item) => item.id === learner.class_id);
            return <Card key={learner.id}><CardHeader><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">{initials}</div><div><CardTitle>{learner.full_name}</CardTitle><p className="text-sm text-muted-foreground">{classDisplayName(schoolClass)} · Adm {learner.admission_number}</p></div></div></CardHeader><CardContent className="flex gap-2"><Link to="/app/students/$id" params={{ id: learner.id }} className="flex-1"><Button variant="outline" className="w-full">Full profile</Button></Link><Link to="/app/fees" className="flex-1"><Button className="w-full">Fees & receipts</Button></Link></CardContent></Card>;
          })}
        </div>
      </PageBody>
    </>
  );
}
