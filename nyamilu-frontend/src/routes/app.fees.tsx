import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { useAuth } from "@/lib/auth/AuthContext";
import { fetchLearners } from "@/lib/api/learners";
import { fetchClasses, classDisplayName } from "@/lib/api/classes";
import {
  fetchFeeStructures, createFeeStructure, recordPayment,
  fetchLearnerBalance, fetchLearnerReceipts,
  formatKes, type PaymentMethod,
} from "@/lib/api/fees";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const CURRENT_TERM = "Term 2";

export const Route = createFileRoute("/app/fees")({
  component: FeesPage,
});

function FeesPage() {
  const { session } = useAuth();
  const isParent = session?.user.role === "parent";
  if (isParent) return <ParentFees />;
  return <StaffFees />;
}

function StaffFees() {
  return (
    <>
      <PageHeader
        title="Fees & Payments"
        description="Structures, payments and learner balances."
        actions={<RecordPaymentDialog />}
      />
      <PageBody>
        <Tabs defaultValue="lookup">
          <TabsList>
            <TabsTrigger value="lookup">Look up a learner</TabsTrigger>
            <TabsTrigger value="structures">Fee structures</TabsTrigger>
          </TabsList>

          <TabsContent value="lookup">
            <LearnerLookup />
          </TabsContent>

          <TabsContent value="structures">
            <FeeStructures />
          </TabsContent>
        </Tabs>
      </PageBody>
    </>
  );
}

function LearnerLookup() {
  const [learnerId, setLearnerId] = useState<string>("");
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });

  const balanceQuery = useQuery({
    queryKey: ["balance", learnerId, CURRENT_TERM],
    queryFn: () => fetchLearnerBalance(learnerId, CURRENT_TERM),
    enabled: !!learnerId,
  });
  const receiptsQuery = useQuery({
    queryKey: ["receipts", learnerId],
    queryFn: () => fetchLearnerReceipts(learnerId),
    enabled: !!learnerId,
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <Label>Learner</Label>
          <Select value={learnerId} onValueChange={setLearnerId}>
            <SelectTrigger className="mt-2"><SelectValue placeholder="Choose a learner" /></SelectTrigger>
            <SelectContent className="max-h-72">
              {(learnersQuery.data ?? []).map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.full_name} · {classDisplayName(classesQuery.data?.find((c) => c.id === l.class_id))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {learnerId && (
        <>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">Balance · {CURRENT_TERM}</p>
              <p className={`mt-1 font-display text-2xl font-bold ${
                (balanceQuery.data?.balance ?? 0) > 0 ? "text-destructive" : "text-success"
              }`}>
                {balanceQuery.isLoading ? "…" : formatKes(Math.max(0, balanceQuery.data?.balance ?? 0))}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Receipts</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Receipt No.</TableHead><TableHead>Payment ID</TableHead><TableHead className="text-right">PDF</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {(receiptsQuery.data ?? []).map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs">{r.receipt_number}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{r.payment_id}</TableCell>
                      <TableCell className="text-right">
                        {r.pdf_url ? <a href={r.pdf_url} target="_blank" rel="noreferrer" className="text-primary hover:underline">View</a> : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                  {(receiptsQuery.data ?? []).length === 0 && !receiptsQuery.isLoading && (
                    <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-6">No receipts yet.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function FeeStructures() {
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const structuresQuery = useQuery({ queryKey: ["fee-structures"], queryFn: fetchFeeStructures });

  const currentTermStructures = useMemo(
    () => (structuresQuery.data ?? []).filter((s) => s.term === CURRENT_TERM),
    [structuresQuery.data],
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <AddFeeStructureDialog />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {currentTermStructures.map((s) => {
          const cls = classesQuery.data?.find((c) => c.id === s.class_id);
          return (
            <Card key={s.id}>
              <CardHeader>
                <CardTitle>{classDisplayName(cls)}</CardTitle>
                <CardDescription>{s.term}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between font-semibold">
                  <span>Total</span><span className="text-primary">{formatKes(s.amount)}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {currentTermStructures.length === 0 && !structuresQuery.isLoading && (
          <p className="text-muted-foreground text-sm">No fee structures set for {CURRENT_TERM} yet.</p>
        )}
      </div>
    </div>
  );
}

function AddFeeStructureDialog() {
  const [open, setOpen] = useState(false);
  const [classId, setClassId] = useState("");
  const [amount, setAmount] = useState("");
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => createFeeStructure({ class_id: classId, term: CURRENT_TERM, amount: Number(amount) }),
    onSuccess: () => {
      toast.success("Fee structure added.");
      queryClient.invalidateQueries({ queryKey: ["fee-structures"] });
      setOpen(false);
      setClassId("");
      setAmount("");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to add fee structure."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" />Add fee structure</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add fee structure — {CURRENT_TERM}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Class</Label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger><SelectValue placeholder="Choose a class" /></SelectTrigger>
              <SelectContent>
                {(classesQuery.data ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{classDisplayName(c)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Total amount (KES)</Label>
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            disabled={!classId || !amount || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Saving…" : "Save structure"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RecordPaymentDialog() {
  const [open, setOpen] = useState(false);
  const [learnerId, setLearnerId] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("mpesa");
  const [amount, setAmount] = useState("");
  const [ref, setRef] = useState("");
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      recordPayment({
        learner_id: learnerId,
        term: CURRENT_TERM,
        amount: Number(amount),
        method,
        reference_number: ref || null,
      }),
    onSuccess: (result) => {
      toast.success(`Payment recorded. Receipt ${result.receipt.receipt_number}.`);
      queryClient.invalidateQueries({ queryKey: ["balance", learnerId] });
      queryClient.invalidateQueries({ queryKey: ["receipts", learnerId] });
      setOpen(false);
      setLearnerId(""); setAmount(""); setRef("");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to record payment."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" />Record payment</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Record payment — {CURRENT_TERM}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Learner</Label>
            <Select value={learnerId} onValueChange={setLearnerId}>
              <SelectTrigger><SelectValue placeholder="Choose a learner" /></SelectTrigger>
              <SelectContent className="max-h-72">
                {(learnersQuery.data ?? []).map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.full_name} · {classDisplayName(classesQuery.data?.find((c) => c.id === l.class_id))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Method</Label>
              <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mpesa">M-Pesa</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank">Bank Deposit</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Amount (KES)</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Reference {method === "cash" ? "(optional)" : ""}</Label>
            <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder={method === "mpesa" ? "QK…" : method === "bank" ? "KCB-…" : "e.g. Receipt #"} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            disabled={!learnerId || !amount || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Saving…" : "Save payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ParentFees() {
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses });

  return (
    <>
      <PageHeader title="Fees & Receipts" description="Your children's fee status and history." />
      <PageBody>
        {(learnersQuery.data ?? []).map((c) => (
          <ChildFeeCard key={c.id} learnerId={c.id} name={c.full_name} classId={c.class_id} classesData={classesQuery.data} />
        ))}
        {!learnersQuery.isLoading && (learnersQuery.data ?? []).length === 0 && (
          <p className="text-muted-foreground text-sm">No children linked to this account yet.</p>
        )}
      </PageBody>
    </>
  );
}

function ChildFeeCard({ learnerId, name, classId, classesData }: {
  learnerId: string; name: string; classId: string;
  classesData: Awaited<ReturnType<typeof fetchClasses>> | undefined;
}) {
  const balanceQuery = useQuery({ queryKey: ["balance", learnerId, CURRENT_TERM], queryFn: () => fetchLearnerBalance(learnerId, CURRENT_TERM) });
  const receiptsQuery = useQuery({ queryKey: ["receipts", learnerId], queryFn: () => fetchLearnerReceipts(learnerId) });
  const cls = classesData?.find((c) => c.id === classId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{name} · {classDisplayName(cls)}</CardTitle>
        <CardDescription>{CURRENT_TERM}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border p-4">
          <p className="text-xs text-muted-foreground">Balance</p>
          <p className={`mt-1 font-display text-xl font-bold ${(balanceQuery.data?.balance ?? 0) > 0 ? "text-destructive" : "text-success"}`}>
            {balanceQuery.isLoading ? "…" : formatKes(Math.max(0, balanceQuery.data?.balance ?? 0))}
          </p>
        </div>
        <Table>
          <TableHeader><TableRow><TableHead>Receipt No.</TableHead><TableHead className="text-right">PDF</TableHead></TableRow></TableHeader>
          <TableBody>
            {(receiptsQuery.data ?? []).map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs">{r.receipt_number}</TableCell>
                <TableCell className="text-right">
                  {r.pdf_url ? <a href={r.pdf_url} target="_blank" rel="noreferrer" className="text-primary hover:underline">View</a> : "—"}
                </TableCell>
              </TableRow>
            ))}
            {(receiptsQuery.data ?? []).length === 0 && !receiptsQuery.isLoading && (
              <TableRow><TableCell colSpan={2} className="text-center text-muted-foreground py-6">No receipts yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}