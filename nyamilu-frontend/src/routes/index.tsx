import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { School, ClipboardCheck, BookOpenCheck, Wallet, MessageSquare, ShieldAlert, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { session, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && session) navigate({ to: "/app/dashboard" });
  }, [loading, session, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/40">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <School className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-semibold">Nyamilu Junior</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/login">
            <Button variant="ghost">Sign in</Button>
          </Link>
          <Link to="/login">
            <Button>Open portal <ArrowRight className="ml-1 h-4 w-4" /></Button>
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pt-12 pb-20 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" /> CBC-aligned · PP1 to Grade 9
        </div>
        <h1 className="mt-6 font-display text-4xl font-bold tracking-tight md:text-6xl">
          One quiet place to run <span className="text-primary">Nyamilu Junior School.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground md:text-lg">
          Move off spreadsheets. Track attendance, record CBC assessments, collect fees via
          M-Pesa, cash and bank — and keep every parent in the loop.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/login"><Button size="lg">Sign in to portal</Button></Link>
          <a href="#features"><Button size="lg" variant="outline">See what's inside</Button></a>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: ClipboardCheck, title: "Daily attendance", body: "Mark PP1–Grade 9 on mobile in seconds. Parents are notified the same morning." },
            { icon: BookOpenCheck, title: "CBC assessments", body: "Score 0–100 and auto-map to EE, ME, AE, BE. Printable term report cards." },
            { icon: Wallet, title: "Fees & M-Pesa", body: "Per-term structures, Cash / M-Pesa / Bank Deposit receipts, automatic reminders." },
            { icon: MessageSquare, title: "Broadcasts + DMs", body: "School-wide announcements or private messages to one parent." },
            { icon: ShieldAlert, title: "Discipline log", body: "Confidential, categorised, with actions taken and audit trail." },
            { icon: School, title: "Role-scoped", body: "Head, teachers, bursar, parents — each sees only what they should." },
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border bg-card p-6 shadow-sm">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-display text-lg font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Nyamilu Junior School. Built with care.
      </footer>
    </div>
  );
}
