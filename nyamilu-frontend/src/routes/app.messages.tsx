import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { fetchLearners } from "@/lib/api/learners";
import { fetchClasses, classDisplayName } from "@/lib/api/classes";
import {
  fetchInbox, sendBroadcast, sendIndividualMessage, markMessageRead,
  type InboxItemOut,
} from "@/lib/api/communication";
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

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });
}

function MessagesPage() {
  const { session } = useAuth();
  const canBroadcast = session?.user.role === "admin";
  const canMessageIndividual = session?.user.role === "admin" || session?.user.role === "teacher";
  const queryClient = useQueryClient();

  const inboxQuery = useQuery({ queryKey: ["inbox"], queryFn: fetchInbox });

  const markReadMutation = useMutation({
    mutationFn: (messageId: string) => markMessageRead(messageId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["inbox"] }),
  });

  const sorted = [...(inboxQuery.data ?? [])].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  return (
    <>
      <PageHeader
        title="Communication"
        description="Announcements and messages sent to you."
        actions={
          <div className="flex gap-2">
            {canBroadcast ? <BroadcastDialog /> : null}
            {canMessageIndividual ? <IndividualDialog /> : null}
          </div>
        }
      />
      <PageBody>
        <div className="space-y-3">
          {sorted.map((m) => (
            <MessageCard
              key={m.message_id}
              message={m}
              onOpen={() => {
                if (!m.read_at) markReadMutation.mutate(m.message_id);
              }}
            />
          ))}
          {!inboxQuery.isLoading && sorted.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-10">Your inbox is empty.</p>
          )}
        </div>
      </PageBody>
    </>
  );
}

function MessageCard({ message: m, onOpen }: { message: InboxItemOut; onOpen: () => void }) {
  const isUnread = !m.read_at;
  return (
    <Card className={isUnread ? "border-primary/40" : undefined} onClick={onOpen}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${m.type === "broadcast" ? "bg-primary/15 text-primary" : "bg-info/15 text-info"}`}>
              {m.type === "broadcast" ? <Megaphone className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
            </div>
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                {m.subject}
                {isUnread && <span className="h-2 w-2 rounded-full bg-primary" />}
              </CardTitle>
              <CardDescription>{formatDateTime(m.created_at)}</CardDescription>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge variant={m.type === "broadcast" ? "default" : "secondary"} className="capitalize">{m.type}</Badge>
            <span className="text-[10px] text-muted-foreground capitalize">{m.delivery_status} · {m.channel.replace("_", "-")}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm">{m.body}</p>
      </CardContent>
    </Card>
  );
}

function BroadcastDialog() {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const mutation = useMutation({
    mutationFn: () => sendBroadcast({ subject, body }),
    onSuccess: () => {
      toast.success("Broadcast sent to all parents.");
      setOpen(false);
      setSubject("");
      setBody("");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to send broadcast."),
  });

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
          <Button disabled={!subject || !body || mutation.isPending} onClick={() => mutation.mutate()}>
            <Send className="mr-2 h-4 w-4" />{mutation.isPending ? "Sending…" : "Send"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function IndividualDialog() {
  const [open, setOpen] = useState(false);
  const [learnerId, setLearnerId] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const learnersQuery = useQuery({ queryKey: ["learners"], queryFn: fetchLearners, enabled: open });
  const classesQuery = useQuery({ queryKey: ["classes"], queryFn: fetchClasses, enabled: open });

  const mutation = useMutation({
    mutationFn: () => sendIndividualMessage({ learner_id: learnerId, subject, body }),
    onSuccess: () => {
      toast.success("Message sent to guardian.");
      setOpen(false);
      setLearnerId("");
      setSubject("");
      setBody("");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to send message."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm"><MessageSquare className="mr-2 h-4 w-4" />New message</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Message a parent</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Recipient (learner)</Label>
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
          <div className="space-y-2"><Label>Subject</Label><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
          <div className="space-y-2"><Label>Message</Label><Textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={!learnerId || !subject || !body || mutation.isPending} onClick={() => mutation.mutate()}>
            <Send className="mr-2 h-4 w-4" />{mutation.isPending ? "Sending…" : "Send"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}