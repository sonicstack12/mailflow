import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { logActivity } from "@/lib/api";
import PremiumFeedbackDialog from "@/components/feedback/PremiumFeedbackDialog";
import FeatureLockPanel from "@/components/features/FeatureLockPanel";
import { featureKeyForPath, useFeatureGates, type CustomerFeatureGate } from "@/hooks/useFeatureGates";
import {
  LayoutDashboard,
  Mail,
  FileText,
  Clock,
  Settings,
  LogOut,
  Server,
  BarChart3,
  Menu,
  ChevronRight,
  Sparkles,
  Trophy,
  PenLine,
  Eraser,
  X,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard", featureKey: null as string | null },
  { icon: Server, label: "SMTP Settings", path: "/dashboard/smtp", featureKey: "smtp" },
  { icon: FileText, label: "Templates", path: "/dashboard/templates", featureKey: "templates" },
  { icon: PenLine, label: "AI Cold Email", path: "/dashboard/cold-email", featureKey: "cold_email" },
  { icon: Eraser, label: "Lead Cleaner", path: "/dashboard/lead-cleaner", featureKey: "lead_cleaner" },
  { icon: Clock, label: "Scheduled", path: "/dashboard/scheduled", featureKey: "scheduled" },
  { icon: BarChart3, label: "Logs & Reports", path: "/dashboard/logs", featureKey: "logs" },
  { icon: Sparkles, label: "AI Jobs", path: "/dashboard/ai-jobs", featureKey: "ai_jobs" },
  { icon: Trophy, label: "Hackathons", path: "/dashboard/hackathons", featureKey: "hackathons" },
  { icon: Settings, label: "Settings", path: "/dashboard/settings", featureKey: null as string | null },
];

const DashboardSidebar = ({
  onNavigate,
  visibleItems,
  byKey,
}: {
  onNavigate?: () => void;
  visibleItems: typeof menuItems;
  byKey: Map<string, CustomerFeatureGate>;
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  useEffect(() => {
    logActivity("Visited page", { path: location.pathname });
  }, [location.pathname]);

  const handleLogout = async () => {
    await signOut();
    onNavigate?.();
    navigate("/login");
  };

  return (
    <div className="flex h-full flex-col">
      <Link
        to="/"
        className="flex items-center gap-2 px-4 lg:px-6 py-4 lg:py-5 border-b border-sidebar-border hover:opacity-90 transition-opacity"
      >
        <div className="w-8 h-8 lg:w-9 lg:h-9 rounded-lg bg-primary flex items-center justify-center">
          <Mail className="w-4 h-4 lg:w-5 lg:h-5 text-primary-foreground" />
        </div>
        <span className="text-lg lg:text-xl font-bold text-sidebar-foreground">MailFlow</span>
      </Link>

      <ScrollArea className="flex-1 px-2 lg:px-3 py-3 lg:py-4">
        <nav>
          <ul className="space-y-1">
            {visibleItems.map((item) => {
              const isActive = location.pathname === item.path;
              const gate = item.featureKey ? byKey.get(item.featureKey) : null;
              const locked = Boolean(gate?.locked);
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                    )}
                  >
                    <item.icon className="w-5 h-5 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {locked && <Lock className="w-3.5 h-3.5 ml-auto opacity-60" />}
                    {isActive && !locked && <ChevronRight className="w-4 h-4 ml-auto opacity-50" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </ScrollArea>

      <div className="px-2 lg:px-3 py-3 lg:py-4 border-t border-sidebar-border">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors w-full"
        >
          <LogOut className="w-5 h-5" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );
};

const DashboardLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const { user, profile } = useAuth();
  const location = useLocation();
  const { byKey, loading: gatesLoading, refresh } = useFeatureGates();

  const visibleItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (!item.featureKey) return true;
      const gate = byKey.get(item.featureKey);
      // While loading, keep items visible to avoid flicker; hide only when explicitly hidden.
      if (!gate) return true;
      return gate.visible;
    });
  }, [byKey]);

  const activeFeatureKey = featureKeyForPath(location.pathname);
  const activeGate = activeFeatureKey ? byKey.get(activeFeatureKey) : null;
  const showLock = Boolean(activeGate && activeGate.visible && !activeGate.can_use);

  useEffect(() => {
    if (!user || !profile) return;

    const isPremium =
      profile.subscription_tier === "premium" &&
      (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
    if (isPremium) return;

    const storageKey = `mailflow-feedback-shown:${user.id}`;
    if (sessionStorage.getItem(storageKey) === "true") return;

    const timer = window.setTimeout(() => {
      sessionStorage.setItem(storageKey, "true");
      setFeedbackOpen(true);
    }, 4 * 60 * 1000);

    return () => window.clearTimeout(timer);
  }, [profile, user]);

  // Redirect away from fully hidden features
  useEffect(() => {
    if (gatesLoading || !activeGate) return;
    if (!activeGate.visible) {
      // no-op visual: outlet replaced below when not visible via navigate
    }
  }, [activeGate, gatesLoading]);

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed left-0 top-0 z-40 h-screen w-64 bg-sidebar border-r border-sidebar-border hidden lg:block">
        <DashboardSidebar visibleItems={visibleItems} byKey={byKey} />
      </aside>

      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 h-14 bg-background/95 backdrop-blur-sm border-b border-border flex items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Mail className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="text-lg font-bold text-foreground">MailFlow</span>
        </Link>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64 bg-sidebar">
            <DashboardSidebar
              onNavigate={() => setMobileOpen(false)}
              visibleItems={visibleItems}
              byKey={byKey}
            />
          </SheetContent>
        </Sheet>
      </header>

      <div className="lg:ml-64 min-h-screen">
        <main className="p-4 lg:p-6 pt-[72px] lg:pt-6">
          {activeGate && !activeGate.visible ? (
            <div className="max-w-lg mx-auto py-16 text-center space-y-3">
              <h2 className="text-2xl font-bold text-navy-900">Feature unavailable</h2>
              <p className="text-slate-600">This feature is currently hidden by the administrator.</p>
              <Button asChild className="rounded-xl">
                <Link to="/dashboard">Back to dashboard</Link>
              </Button>
            </div>
          ) : showLock && activeGate ? (
            <FeatureLockPanel feature={activeGate} onRequested={() => void refresh()} />
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <PremiumFeedbackDialog
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        source="dashboard-timer"
        initialFullName={user?.full_name || ""}
        initialEmail={user?.email || ""}
        submitPath="/api/customer/feedback"
        afterSubmitLabel="Close"
      />
    </div>
  );
};

export default DashboardLayout;
