import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { MESSAGES, LEARNERS, classNameById } from "@/lib/data/seed";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Megaphone, Send, MessageSquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/messages")({
  component: MessagesPage,
});

function MessagesPage() {
  const { session } = useAuth();
  const canBroadcast = session?.user.role === "admin" || session?.user.role === "bursar";
  const isParent = session?.user.role === "parent";
  const ids = session?.user.parentChildIds ?? [];

  const visible = MESSAGES.filter((m) => {
    if (!isParent) return true;
    return m.kind === "broadcast" || ids.includes(m.audience);
  });

  return (
    <>
      <PageHeader
        title="Communication"
        description={isParent ? "Announcements and messages from the school." : "Broadcasts and individual messages to parents."}
        actions={
          !isParent ? (
            <div className="flex gap-2">
              {canBroadcast ? <BroadcastDialog /> : null}
              <IndividualDialog />
            </div>
          ) : null
        }
      />
      <PageBody>
        <div className="space-y-3">
          {visible.map((m) => (
            <Card key={m.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${m.kind === "broadcast" ? "bg-primary/15 text-primary" : "bg-info/15 text-info"}`}>
                      {m.kind === "broadcast" ? <Megaphone className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
                    </div>
                    <div>
                      <CardTitle className="text-base">{m.subject}</CardTitle>
                      <CardDescription>{m.sentBy} · {m.sentAt}</CardDescription>
                    </div>
                  </div>
                  <Badge variant={m.kind === "broadcast" ? "default" : "secondary"} className="capitalize">{m.kind}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{m.body}</p>
                <p className="mt-2 text-xs text-muted-foreground">To: {m.audience === "All parents" ? "All parents" : LEARNERS.find((l) => l.id === m.audience) ? `${LEARNERS.find((l) => l.id === m.audience)?.guardianName} (${classNameById(LEARNERS.find((l) => l.id === m.audience)?.classId ?? "")})` : m.audience}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </PageBody>
    </>
  );
}

function BroadcastDialog() {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline" size="sm"><Megaphone className="mr-2 h-4 w-4" />Broadcast</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Broadcast to all parents</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2"><Label>Subject</Label><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Term 3 opening" /></div>
          <div className="space-y-2"><Label>Message</Label><Textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Type your announcement…" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => { toast.success("Broadcast queued for all parents."); setOpen(false); }}><Send className="mr-2 h-4 w-4" />Send</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function IndividualDialog() {
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><MessageSquare className="mr-2 h-4 w-4" />New message</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Message a parent</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Recipient (learner)</Label>
            <Select value={to} onValueChange={setTo}>
              <SelectTrigger><SelectValue placeholder="Choose a learner" /></SelectTrigger>
              <SelectContent className="max-h-72">
                {LEARNERS.map((l) => <SelectItem key={l.id} value={l.id}>{l.firstName} {l.lastName} · {classNameById(l.classId)} — {l.guardianName}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>Subject</Label><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
          <div className="space-y-2"><Label>Message</Label><Textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => { toast.success("Message sent to guardian."); setOpen(false); }}><Send className="mr-2 h-4 w-4" />Send</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
