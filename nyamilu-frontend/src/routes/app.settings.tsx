import { createFileRoute } from "@tanstack/react-router";
import { PageBody, PageHeader } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/lib/auth/AuthContext";
import { toast } from "sonner";

export const Route = createFileRoute("/app/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { session } = useAuth();
  return (
    <>
      <PageHeader title="Settings" description="Profile and preferences" />
      <PageBody>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Profile</CardTitle><CardDescription>Your account details</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2"><Label>Name</Label><Input defaultValue={session?.user.name} /></div>
              <div className="space-y-2"><Label>Email</Label><Input defaultValue={session?.user.email} /></div>
              <div className="space-y-2"><Label>Phone</Label><Input defaultValue={session?.user.phone} /></div>
              <Button onClick={() => toast.success("Profile updated.")}>Save changes</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Notifications</CardTitle><CardDescription>How the school reaches you</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <Toggle label="Absence alerts" hint="Notify me when a learner is marked absent" />
              <Toggle label="Fee reminders" hint="Send automatic reminders before term start & mid-term" />
              <Toggle label="Broadcast SMS" hint="Send critical announcements via SMS as well" defaultOn={false} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>School</CardTitle><CardDescription>Institution details</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2"><Label>School name</Label><Input defaultValue="Nyamilu Junior School" /></div>
              <div className="space-y-2"><Label>Motto</Label><Input defaultValue="Nurturing every learner" /></div>
              <div className="space-y-2"><Label>Address</Label><Input defaultValue="Bondo, Siaya County, Kenya" /></div>
              <Button onClick={() => toast.success("School details saved.")}>Save</Button>
            </CardContent>
          </Card>
        </div>
      </PageBody>
    </>
  );
}

function Toggle({ label, hint, defaultOn = true }: { label: string; hint: string; defaultOn?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch defaultChecked={defaultOn} />
    </div>
  );
}
