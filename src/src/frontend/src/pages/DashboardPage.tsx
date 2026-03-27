import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Copy, LogOut, Mail, Phone, User, Users } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { UserProfile } from "../backend.d";
import { useActor } from "../hooks/useActor";

function getSession() {
  try {
    const raw = localStorage.getItem("session");
    if (!raw) return null;
    return JSON.parse(raw) as { sessionToken: string; userId: string };
  } catch {
    return null;
  }
}

export default function DashboardPage() {
  const { actor, isFetching } = useActor();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [copied, setCopied] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const goToLogin = useCallback(() => navigate({ to: "/login" }), [navigate]);

  useEffect(() => {
    if (isFetching || !actor) return;
    const session = getSession();
    if (!session) {
      goToLogin();
      return;
    }
    actor
      .getUserProfile(BigInt(session.userId))
      .then((p) => setProfile(p))
      .catch(() => {
        toast.error("প্রোফাইল লোড ব্যর্থ");
      })
      .finally(() => setLoadingProfile(false));
  }, [actor, isFetching, goToLogin]);

  async function handleLogout() {
    const session = getSession();
    if (!session || !actor) return;
    setLoggingOut(true);
    try {
      await actor.logout(session.sessionToken);
    } catch {
      /* ignore */
    }
    localStorage.removeItem("session");
    navigate({ to: "/login" });
  }

  async function copyReferralCode() {
    if (!profile) return;
    await navigator.clipboard.writeText(profile.ownReferralCode);
    setCopied(true);
    toast.success("রেফার কোড কপি হয়েছে!");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-white border-b border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/">
            <span className="text-2xl font-bold text-primary">স্বাধীন</span>
          </Link>
          <Button
            variant="outline"
            className="rounded-full px-5 gap-2"
            onClick={handleLogout}
            disabled={loggingOut}
            data-ocid="dashboard.logout_button"
          >
            <LogOut className="w-4 h-4" />
            লগআউট
          </Button>
        </div>
      </header>

      <main className="flex-1 py-10 px-4">
        <div className="max-w-3xl mx-auto">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-bold text-foreground mb-8"
          >
            ড্যাশবোর্ড
          </motion.h1>

          {loadingProfile ? (
            <div className="space-y-4" data-ocid="dashboard.loading_state">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : profile ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-5"
            >
              <div
                className="bg-white rounded-xl shadow-card p-6"
                data-ocid="dashboard.card"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-7 h-7 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-foreground">
                      {profile.firstName} {profile.lastName}
                    </h2>
                    <p className="text-sm text-muted-foreground">সদস্য</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-background">
                    <Mail className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">ইমেইল</p>
                      <p className="text-sm font-medium text-foreground truncate">
                        {profile.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-background">
                    <Phone className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">ফোন</p>
                      <p className="text-sm font-medium text-foreground">
                        {profile.phone}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-card p-6">
                <h3 className="font-bold text-foreground mb-3">
                  আপনার রেফার কোড
                </h3>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-background border border-border rounded-lg px-4 py-3">
                    <span className="text-lg font-bold tracking-widest text-primary">
                      {profile.ownReferralCode}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={copyReferralCode}
                    className="shrink-0 h-11 w-11"
                    data-ocid="dashboard.copy_button"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-accent" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  এই কোড বন্ধুদের সাথে শেয়ার করুন
                </p>
              </div>

              <div className="bg-white rounded-xl shadow-card p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
                    <Users className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">মোট রেফারেল</p>
                    <p className="text-2xl font-bold text-foreground">
                      আপনি{" "}
                      <span className="text-primary">
                        {profile.referralCount.toString()}
                      </span>{" "}
                      জনকে রেফার করেছেন
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div
              className="text-center py-20 text-muted-foreground"
              data-ocid="dashboard.error_state"
            >
              প্রোফাইল লোড করা সম্ভব হয়নি
            </div>
          )}
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-muted-foreground border-t border-border">
        © {new Date().getFullYear()}. Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
