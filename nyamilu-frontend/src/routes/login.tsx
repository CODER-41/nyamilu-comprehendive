import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { isDevAuthEnabled, mockUsers } from "@/lib/auth/mockAuth";
import type { Role } from "@/lib/auth/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { School, ShieldCheck, User, Wallet, Users, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

const ROLE_META: Record<Role, { label: string; icon: React.ComponentType<{ className?: string }>; hint: string }> = {
  admin: { label: "Head of Institution", icon: ShieldCheck, hint: "Full access to every module" },
  teacher: { label: "Teacher", icon: User, hint: "Attendance, assessments, discipline" },
  bursar: { label: "Bursar", icon: Wallet, hint: "Fees, payments, receipts" },
  parent: { label: "Parent / Guardian", icon: Users, hint: "See only your own children" },
};

function LoginPage() {
  const { session, signIn, signInAsRole } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (session) navigate({ to: "/app/dashboard" });
  }, [session, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await signIn(email, password);
      toast.success("Welcome back!");
      navigate({ to: "/app/dashboard" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setSubmitting(false);
    }
  };

  const quickRole = async (role: Role) => {
    setSubmitting(true);
    try {
      await signInAsRole(role);
      navigate({ to: "/app/dashboard" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-primary/90 to-primary p-10 text-primary-foreground">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <School className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold">Nyamilu Junior School</p>
            <p className="text-sm text-primary-foreground/80">Management Portal</p>
          </div>
        </div>
        <div>
          <h2 className="font-display text-4xl font-bold leading-tight">
            A calm, competent home for every learner's journey.
          </h2>
          <p className="mt-4 max-w-md text-primary-foreground/85">
            CBC assessments, attendance, fees, and parent communication —
            unified, secure, and made for PP1 through Grade 9.
          </p>
        </div>
        <p className="text-xs text-primary-foreground/70">
          © {new Date().getFullYear()} Nyamilu Junior School. All rights reserved.
        </p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2 justify-center">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <School className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-semibold">Nyamilu Junior</span>
          </div>

          <Card className="border-border/60 shadow-lg">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Sign in</CardTitle>
              <CardDescription>Use your school email to continue.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email" type="email" autoComplete="email" required
                    placeholder="you@nyamilu.sc.ke"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Link to="/login" className="text-xs text-muted-foreground hover:text-primary">
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    id="password" type="password" autoComplete="current-password" required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Sign in <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>

          {isDevAuthEnabled ? (
            <Card className="border-dashed border-primary/40 bg-primary/5">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                    Dev
                  </span>
                  <CardTitle className="text-sm font-semibold">Quick role switcher</CardTitle>
                </div>
                <CardDescription className="text-xs">
                  For local development only. Hidden once <code>VITE_MOCK_AUTH=false</code>.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2">
                {(Object.keys(ROLE_META) as Role[]).map((role) => {
                  const meta = ROLE_META[role];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={role}
                      onClick={() => quickRole(role)}
                      disabled={submitting}
                      className="group flex flex-col items-start gap-1 rounded-lg border border-border bg-card p-3 text-left transition hover:border-primary hover:shadow-sm disabled:opacity-50"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium">{meta.label}</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">{meta.hint}</span>
                      <span className="text-[10px] text-muted-foreground/70 truncate w-full">
                        {mockUsers[role].email}
                      </span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
