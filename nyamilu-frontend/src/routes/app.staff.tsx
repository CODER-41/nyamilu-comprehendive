import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createUser, fetchUsers, type UserRole } from "@/lib/api/users";

export const Route = createFileRoute("/app/staff")({ component: StaffPage });

const STAFF_ROLES: UserRole[] = ["teacher", "bursar", "admin"];

function StaffPage() {
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: fetchUsers });
  const users = useMemo(() => {
    const all = usersQuery.data ?? [];
    return all.filter((user) => roleFilter === "all" || user.role === roleFilter);
  }, [roleFilter, usersQuery.data]);

  return (
    <>
      <PageHeader title="Staff & users" description="Create and manage school staff and parent portal accounts." actions={<CreateUserDialog />} />
      <PageBody>
        <Card>
          <CardContent className="flex p-4">
            <Select value={roleFilter} onValueChange={(value) => setRoleFilter(value as "all" | UserRole)}>
              <SelectTrigger className="w-full md:w-56"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All accounts</SelectItem><SelectItem value="teacher">Teachers</SelectItem><SelectItem value="parent">Parents</SelectItem><SelectItem value="bursar">Bursars</SelectItem><SelectItem value="admin">Administrators</SelectItem></SelectContent>
            </Select>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="overflow-x-auto p-0">
            {usersQuery.isError ? <p className="p-6 text-sm text-destructive">Couldn’t load user accounts.</p> : <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Phone</TableHead><TableHead>Email</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{users.map((user) => <TableRow key={user.id}><TableCell className="font-medium">{user.full_name}</TableCell><TableCell><Badge variant="secondary" className="capitalize">{user.role}</Badge></TableCell><TableCell>{user.phone ?? "—"}</TableCell><TableCell>{user.email ?? "—"}</TableCell><TableCell><Badge variant={user.status === "active" ? "secondary" : "destructive"} className="capitalize">{user.status}</Badge></TableCell></TableRow>)}{!usersQuery.isLoading && users.length === 0 && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No matching accounts.</TableCell></TableRow>}</TableBody></Table>}
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}

function CreateUserDialog() {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("teacher");
  const [password, setPassword] = useState("");
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => createUser({ full_name: fullName, email: email || undefined, phone: phone || undefined, role, password }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast.success(`${role === "parent" ? "Parent" : "Staff"} account created.`);
      setOpen(false);
      setFullName(""); setEmail(""); setPhone(""); setPassword(""); setRole("teacher");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not create user."),
  });

  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" />Add user</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Create user account</DialogTitle></DialogHeader><div className="space-y-3"><div className="space-y-2"><Label>Full name</Label><Input value={fullName} onChange={(event) => setFullName(event.target.value)} /></div><div className="space-y-2"><Label>Role</Label><Select value={role} onValueChange={(value) => setRole(value as UserRole)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STAFF_ROLES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}<SelectItem value="parent">Parent</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label>Email</Label><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></div><div className="space-y-2"><Label>Phone</Label><Input value={phone} onChange={(event) => setPhone(event.target.value)} /></div><div className="space-y-2"><Label>Temporary password</Label><Input type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} /><p className="text-xs text-muted-foreground">At least 8 characters. Supply an email or phone for sign-in.</p></div></div><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!fullName.trim() || !(email.trim() || phone.trim()) || password.length < 8 || mutation.isPending} onClick={() => mutation.mutate()}>{mutation.isPending ? "Creating…" : "Create account"}</Button></DialogFooter></DialogContent></Dialog>;
}
