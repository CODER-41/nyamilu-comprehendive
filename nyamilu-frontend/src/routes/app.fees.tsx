import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { LEARNERS, PAYMENTS, FEE_STRUCTURES, CLASSES, classNameById, learnerById, balanceForLearner, feeExpectedForClass, formatKes } from "@/lib/data/seed";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Receipt, Send, Bell } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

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
  const outstanding = LEARNERS.map((l) => ({ l, bal: balanceForLearner(l.id) })).filter((x) => x.bal > 0);
  return (
    <>
      <PageHeader
        title="Fees & Payments"
        description="Structures, receipts, arrears and reminders."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => toast.success("Fee reminder queued for all outstanding accounts.")}>
              <Bell className="mr-2 h-4 w-4" /> Send reminders
            </Button>
            <RecordPaymentDialog />
          </>
        }
      />
      <PageBody>
        <Tabs defaultValue="payments">
          <TabsList>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="arrears">Arrears ({outstanding.length})</TabsTrigger>
            <TabsTrigger value="structures">Fee structures</TabsTrigger>
          </TabsList>

          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle>Recent payments</CardTitle>
                <CardDescription>Cash, M-Pesa and bank deposits</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead><TableHead>Learner</TableHead><TableHead>Class</TableHead>
                      <TableHead>Method</TableHead><TableHead>Reference</TableHead>
                      <TableHead className="text-right">Amount</TableHead><TableHead className="w-16"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {PAYMENTS.slice(0, 40).map((p) => {
                      const l = learnerById(p.learnerId);
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="text-sm">{p.paidOn}</TableCell>
                          <TableCell className="font-medium">{l?.firstName} {l?.lastName}</TableCell>
                          <TableCell><Badge variant="secondary">{classNameById(l?.classId ?? "")}</Badge></TableCell>
                          <TableCell><MethodBadge method={p.method} /></TableCell>
                          <TableCell className="font-mono text-xs">{p.reference}</TableCell>
                          <TableCell className="text-right font-medium text-success">{formatKes(p.amount)}</TableCell>
                          <TableCell><Button size="icon" variant="ghost" title="Receipt" onClick={() => toast.success("Receipt sent to guardian.")}><Receipt className="h-4 w-4" /></Button></TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="arrears">
            <Card>
              <CardHeader>
                <CardTitle>Outstanding balances · Term 2, 2026</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>Learner</TableHead><TableHead>Class</TableHead><TableHead>Guardian</TableHead><TableHead className="text-right">Balance</TableHead><TableHead className="w-24"></TableHead></TableRow></TableHeader>
                  <TableBody>
                    {outstanding.map(({ l, bal }) => (
                      <TableRow key={l.id}>
                        <TableCell className="font-medium">{l.firstName} {l.lastName}</TableCell>
                        <TableCell><Badge variant="secondary">{classNameById(l.classId)}</Badge></TableCell>
                        <TableCell className="text-sm">{l.guardianName}<div className="text-xs text-muted-foreground">{l.guardianPhone}</div></TableCell>
                        <TableCell className="text-right font-semibold text-destructive">{formatKes(bal)}</TableCell>
                        <TableCell><Button size="sm" variant="outline" onClick={() => toast.success(`Reminder sent to ${l.guardianName}.`)}><Send className="mr-1 h-3 w-3" />Remind</Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="structures">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {CLASSES.map((c) => {
                const struct = FEE_STRUCTURES.find((f) => f.classId === c.id && f.term === "Term 2");
                if (!struct) return null;
                return (
                  <Card key={c.id}>
                    <CardHeader>
                      <CardTitle>{c.name}</CardTitle>
                      <CardDescription>Term 2, 2026</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <Row label="Tuition" value={formatKes(struct.tuition)} />
                      <Row label="Lunch" value={formatKes(struct.lunch)} />
                      <Row label="Activity" value={formatKes(struct.activity)} />
                      <Row label="Transport" value={formatKes(struct.transport)} />
                      <div className="border-t pt-2 flex justify-between font-semibold">
                        <span>Total</span><span className="text-primary">{formatKes(struct.tuition + struct.lunch + struct.activity + struct.transport)}</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </PageBody>
    </>
  );
}

function ParentFees() {
  const { session } = useAuth();
  const ids = session?.user.parentChildIds ?? [];
  const children = LEARNERS.filter((l) => ids.includes(l.id));
  return (
    <>
      <PageHeader title="Fees & Receipts" description="Your children's fee status and history." />
      <PageBody>
        {children.map((c) => {
          const expected = feeExpectedForClass(c.classId, "Term 2");
          const paid = PAYMENTS.filter((p) => p.learnerId === c.id && p.term === "Term 2").reduce((s, p) => s + p.amount, 0);
          const bal = expected - paid;
          const payments = PAYMENTS.filter((p) => p.learnerId === c.id);
          return (
            <Card key={c.id}>
              <CardHeader>
                <CardTitle>{c.firstName} {c.lastName} · {classNameById(c.classId)}</CardTitle>
                <CardDescription>Term 2, 2026</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 md:grid-cols-3">
                  <Stat label="Expected" value={formatKes(expected)} />
                  <Stat label="Paid" value={formatKes(paid)} tone="success" />
                  <Stat label="Balance" value={formatKes(Math.max(0, bal))} tone={bal > 0 ? "destructive" : "success"} />
                </div>
                <Table>
                  <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Method</TableHead><TableHead>Reference</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>{p.paidOn}</TableCell>
                        <TableCell><MethodBadge method={p.method} /></TableCell>
                        <TableCell className="font-mono text-xs">{p.reference}</TableCell>
                        <TableCell className="text-right font-medium">{formatKes(p.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })}
      </PageBody>
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "success" | "destructive" }) {
  const c = tone === "success" ? "text-success" : tone === "destructive" ? "text-destructive" : "text-foreground";
  return (
    <div className="rounded-lg border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-1 font-display text-xl font-bold ${c}`}>{value}</p>
    </div>
  );
}
function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between"><span className="text-muted-foreground">{label}</span><span>{value}</span></div>;
}
function MethodBadge({ method }: { method: "Cash" | "M-Pesa" | "Bank Deposit" }) {
  const tone = method === "M-Pesa" ? "bg-success/15 text-success" : method === "Cash" ? "bg-warning/25 text-warning-foreground" : "bg-info/15 text-info";
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${tone}`}>{method}</span>;
}

function RecordPaymentDialog() {
  const [open, setOpen] = useState(false);
  const [learnerId, setLearnerId] = useState<string>("");
  const [method, setMethod] = useState<string>("M-Pesa");
  const [amount, setAmount] = useState<string>("");
  const [ref, setRef] = useState<string>("");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><Plus className="mr-2 h-4 w-4" />Record payment</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Record payment</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Learner</Label>
            <Select value={learnerId} onValueChange={setLearnerId}>
              <SelectTrigger><SelectValue placeholder="Choose a learner" /></SelectTrigger>
              <SelectContent className="max-h-72">
                {LEARNERS.map((l) => <SelectItem key={l.id} value={l.id}>{l.firstName} {l.lastName} · {classNameById(l.classId)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="M-Pesa">M-Pesa</SelectItem>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Bank Deposit">Bank Deposit</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Amount (KES)</Label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Reference {method === "Cash" ? "(optional)" : ""}</Label>
            <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder={method === "M-Pesa" ? "QK…" : method === "Bank Deposit" ? "KCB-…" : "e.g. Receipt #"} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => { toast.success("Payment recorded and receipt sent."); setOpen(false); }}>Save payment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
