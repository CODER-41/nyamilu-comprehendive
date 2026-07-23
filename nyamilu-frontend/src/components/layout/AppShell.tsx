import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth/AuthContext";
import type { Role } from "@/lib/auth/types";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, GraduationCap, ClipboardCheck, BookOpenCheck,
  Wallet, MessageSquare, ShieldAlert, UserCog, CalendarDays, LogOut, Menu, School, Baby, Settings, BarChart3,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";

interface NavItem { to: string; label: string; icon: React.ComponentType<{ className?: string }>; }

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  admin: [
    { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/app/students", label: "Learners", icon: Users },
    { to: "/app/classes", label: "Classes", icon: GraduationCap },
    { to: "/app/attendance", label: "Attendance", icon: ClipboardCheck },
    { to: "/app/academics", label: "CBC Academics", icon: BookOpenCheck },
    { to: "/app/analytics", label: "Exam Analytics", icon: BarChart3 },
    { to: "/app/fees", label: "Fees", icon: Wallet },
    { to: "/app/messages", label: "Communication", icon: MessageSquare },
    { to: "/app/discipline", label: "Discipline", icon: ShieldAlert },
    { to: "/app/staff", label: "Staff", icon: UserCog },
    { to: "/app/timetable", label: "Timetable", icon: CalendarDays },
    { to: "/app/settings", label: "Settings", icon: Settings },
  ],
  teacher: [
    { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/app/attendance", label: "Attendance", icon: ClipboardCheck },
    { to: "/app/academics", label: "Assessments", icon: BookOpenCheck },
    { to: "/app/analytics", label: "Exam Analytics", icon: BarChart3 },
    { to: "/app/students", label: "My Learners", icon: Users },
    { to: "/app/discipline", label: "Discipline", icon: ShieldAlert },
    { to: "/app/messages", label: "Messages", icon: MessageSquare },
    { to: "/app/timetable", label: "Timetable", icon: CalendarDays },
  ],
  bursar: [
    { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/app/fees", label: "Fees & Payments", icon: Wallet },
    { to: "/app/students", label: "Learners", icon: Users },
    { to: "/app/messages", label: "Reminders", icon: MessageSquare },
  ],
  parent: [
    { to: "/app/dashboard", label: "Home", icon: LayoutDashboard },
    { to: "/app/my-children", label: "My Children", icon: Baby },
    { to: "/app/fees", label: "Fees & Receipts", icon: Wallet },
    { to: "/app/messages", label: "Messages", icon: MessageSquare },
    { to: "/app/timetable", label: "Timetable", icon: CalendarDays },
  ],
};

const ROLE_LABEL: Record<Role, string> = {
  admin: "Head of Institution",
  teacher: "Teacher",
  bursar: "Bursar",
  parent: "Parent",
};

export function AppShell({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  if (!session) return null;
  const nav = NAV_BY_ROLE[session.user.role];

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden lg:flex w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
        <BrandHeader />
        <NavList nav={nav} />
        <UserFooter
          onSignOut={async () => {
            await signOut();
            navigate({ to: "/login" });
          }}
        />
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur lg:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72 bg-sidebar text-sidebar-foreground">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <BrandHeader />
              <NavList nav={nav} onNavigate={() => setMobileOpen(false)} />
              <UserFooter
                onSignOut={async () => {
                  await signOut();
                  navigate({ to: "/login" });
                }}
              />
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <School className="h-5 w-5 text-primary" />
            <span className="font-display font-semibold">Nyamilu JS</span>
          </div>
          <Badge variant="secondary" className="ml-auto capitalize">{ROLE_LABEL[session.user.role]}</Badge>
        </header>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}

function BrandHeader() {
  return (
    <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <School className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="font-display font-semibold leading-tight truncate">Nyamilu Junior</p>
        <p className="text-xs text-muted-foreground truncate">School Management</p>
      </div>
    </div>
  );
}

function NavList({ nav, onNavigate }: { nav: NavItem[]; onNavigate?: () => void }) {
  const location = useLocation();
  return (
    <nav className="flex-1 overflow-y-auto p-3 space-y-1">
      {nav.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.to || location.pathname.startsWith(item.to + "/");
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function UserFooter({ onSignOut }: { onSignOut: () => void }) {
  const { session } = useAuth();
  if (!session) return null;
  const initials = session.user.name.split(" ").map((s) => s[0]).slice(0, 2).join("");
  return (
    <div className="border-t border-sidebar-border p-3">
      <div className="flex items-center gap-3 rounded-lg p-2">
        <Avatar className="h-9 w-9">
          <AvatarFallback className="bg-primary text-primary-foreground font-semibold">{initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{session.user.name}</p>
          <p className="text-xs text-muted-foreground capitalize truncate">{ROLE_LABEL[session.user.role]}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onSignOut} aria-label="Sign out" title="Sign out">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border bg-background/60 px-6 py-6 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function PageBody({ children }: { children: ReactNode }) {
  return <div className="p-6 space-y-6">{children}</div>;
}
