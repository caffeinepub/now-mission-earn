import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import {
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  DollarSign,
  Facebook,
  Gift,
  HelpCircle,
  Home,
  Instagram,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Settings,
  Shield,
  ShoppingBag,
  Trophy,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { AdminSettings, UserProfile } from "../backend.d";
import WelcomePopup from "../components/WelcomePopup";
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

const DEFAULT_SETTINGS: AdminSettings = {
  telegramGroupLink: "https://t.me/nowmissionearn",
  telegramChannelLink: "https://t.me/nowmissionearn",
  telegramPrivateSupportLink: "https://t.me/nowmissionearn",
  telegramMeetingGroupLink: "https://t.me/nowmissionearn",
  facebookLink: "https://facebook.com",
  gmailLink: "https://gmail.com",
  instagramLink: "https://instagram.com",
  telegramLink: "https://t.me/nowmissionearn",
  activationBannerText:
    "আপনার একাউন্টটি একটিভ নয়! কাজ করার জন্য আপনার একাউন্ট একটিভ করুন ধন্যবাদ!!",
  activationBannerLink: "#",
  welcomeTitle: "Welcome to our website",
  welcomeText: "NOW MISSION EARN - Digital Income • Growth • Success",
  footerAboutText:
    "This should be used to tell a story and include any relevant information.",
  noticeText: "No notices at this time.",
};

type Page =
  | "dashboard"
  | "giftcode"
  | "myjob"
  | "jobhistory"
  | "myteam"
  | "teamleader"
  | "leaderboard"
  | "wallet"
  | "deposit"
  | "deposithistory"
  | "withdraw"
  | "gmailsell"
  | "facebooksell"
  | "telegramsell"
  | "instagramsell"
  | "updateprofile"
  | "setting"
  | "helpline"
  | "admin";

const NAV_SECTIONS = [
  {
    title: "Main",
    items: [
      { id: "dashboard" as Page, label: "Dashboard", icon: LayoutDashboard },
      { id: "giftcode" as Page, label: "Use GiftCode", icon: Gift },
    ],
  },
  {
    title: "Jobs",
    items: [
      { id: "myjob" as Page, label: "My Job", icon: BookOpen },
      { id: "jobhistory" as Page, label: "My Job History", icon: Bell },
    ],
  },
  {
    title: "Team",
    items: [
      { id: "myteam" as Page, label: "My Team", icon: Users },
      { id: "teamleader" as Page, label: "Team Leader", icon: Shield },
      { id: "leaderboard" as Page, label: "Leaderboard", icon: Trophy },
    ],
  },
  {
    title: "Payments",
    items: [
      { id: "wallet" as Page, label: "Wallet", icon: Wallet },
      { id: "deposit" as Page, label: "Deposit", icon: DollarSign },
      { id: "deposithistory" as Page, label: "Deposit History", icon: Home },
      { id: "withdraw" as Page, label: "Withdraw", icon: ShoppingBag },
    ],
  },
  {
    title: "Sell",
    items: [
      { id: "gmailsell" as Page, label: "Gmail Sell", icon: Mail },
      { id: "facebooksell" as Page, label: "Facebook Sell", icon: Facebook },
      {
        id: "telegramsell" as Page,
        label: "Telegram Sell",
        icon: MessageCircle,
      },
      {
        id: "instagramsell" as Page,
        label: "Instagram Sell",
        icon: Instagram,
      },
    ],
  },
  {
    title: "Account",
    items: [
      { id: "updateprofile" as Page, label: "Update Profile", icon: User },
      { id: "setting" as Page, label: "Setting", icon: Settings },
      { id: "helpline" as Page, label: "HelpLine", icon: HelpCircle },
    ],
  },
];

export default function DashboardPage() {
  const { actor, isFetching } = useActor();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_SETTINGS);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [copied, setCopied] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showPopup, setShowPopup] = useState(true);
  const [selectedPage, setSelectedPage] = useState<Page>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const goToLogin = useCallback(() => navigate({ to: "/login" }), [navigate]);

  useEffect(() => {
    if (isFetching || !actor) return;
    const session = getSession();
    if (!session) {
      goToLogin();
      return;
    }
    Promise.all([
      actor.getUserProfile(BigInt(session.userId)),
      actor.getAdminSettings(),
      actor.isCallerAdmin(),
    ])
      .then(([p, s, admin]) => {
        setProfile(p);
        setSettings({
          ...DEFAULT_SETTINGS,
          ...Object.fromEntries(
            Object.entries(s).map(([k, v]) => [
              k,
              v || (DEFAULT_SETTINGS as any)[k],
            ]),
          ),
        });
        setIsAdmin(admin);
      })
      .catch(() => toast.error("প্রোফাইল লোড ব্যর্থ"))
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

  async function copyReferralLink() {
    if (!profile) return;
    const link = `${window.location.origin}/signup?ref=${profile.ownReferralCode}`;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success("রেফারেল লিংক কপি হয়েছে!");
    setTimeout(() => setCopied(false), 2000);
  }

  const socialCards = [
    {
      name: "Facebook",
      icon: Facebook,
      color: "#1877F2",
      link: settings.facebookLink,
    },
    {
      name: "Gmail",
      icon: Mail,
      color: "#EA4335",
      link: settings.gmailLink,
    },
    {
      name: "Instagram",
      icon: Instagram,
      color: "#E1306C",
      link: settings.instagramLink,
    },
    {
      name: "Telegram",
      icon: MessageCircle,
      color: "#229ED9",
      link: settings.telegramLink,
    },
  ];

  const telegramCards = [
    {
      title: "Join Telegram Group",
      link: settings.telegramGroupLink,
    },
    {
      title: "Join Telegram Channel",
      link: settings.telegramChannelLink,
    },
    {
      title: "Join Private Support",
      link: settings.telegramPrivateSupportLink,
    },
    {
      title: "Join Meeting Group",
      link: settings.telegramMeetingGroupLink,
    },
  ];

  const Sidebar = (
    <aside className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
        <img
          src="/assets/uploads/gemini_generated_image_ma3qlma3qlma3qlm-019d2ba5-752d-75af-bfe4-4f41bc4718da-1.png"
          alt="NOW MISSION EARN"
          className="h-10 w-auto"
        />
        <span className="font-bold text-sm leading-tight text-sidebar-foreground">
          NOW MISSION EARN
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mb-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-sidebar-foreground/40 px-3 py-2">
              {section.title}
            </p>
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = selectedPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedPage(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-0.5 ${
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  }`}
                  data-ocid={`sidebar.${item.id}.link`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </div>
        ))}

        {isAdmin && (
          <div className="mb-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-sidebar-foreground/40 px-3 py-2">
              Admin
            </p>
            <button
              type="button"
              onClick={() => navigate({ to: "/admin" })}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-0.5 text-yellow-400 hover:bg-sidebar-accent"
              data-ocid="sidebar.admin.link"
            >
              <Shield className="w-4 h-4 shrink-0" />
              Admin Panel
            </button>
          </div>
        )}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-sidebar-border">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-bold transition-colors disabled:opacity-60"
          data-ocid="sidebar.logout_button"
        >
          <LogOut className="w-4 h-4" />
          Log out
        </button>
      </div>
    </aside>
  );

  return (
    <div
      className="min-h-screen flex bg-background"
      style={{ fontFamily: "'Hind Siliguri', sans-serif" }}
    >
      {showPopup && <WelcomePopup onClose={() => setShowPopup(false)} />}

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile sidebar drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-y-0 left-0 z-50 w-64 lg:hidden"
          >
            <div className="h-full relative">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="absolute top-3 right-3 z-10 text-white/60 hover:text-white"
                data-ocid="sidebar.close_button"
              >
                <X className="w-5 h-5" />
              </button>
              {Sidebar}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <div className="hidden lg:flex w-60 shrink-0 flex-col h-screen sticky top-0">
        {Sidebar}
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="bg-card border-b border-border px-4 py-3 flex items-center gap-3 sticky top-0 z-30">
          <button
            type="button"
            className="lg:hidden p-1.5 rounded-lg hover:bg-muted"
            onClick={() => setSidebarOpen(true)}
            data-ocid="dashboard.menu_toggle"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <span className="font-semibold text-foreground capitalize">
              {selectedPage === "dashboard"
                ? "Dashboard"
                : (NAV_SECTIONS.flatMap((s) => s.items).find(
                    (i) => i.id === selectedPage,
                  )?.label ?? selectedPage)}
            </span>
          </div>
          {profile && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <User className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm font-medium hidden sm:block">
                {profile.firstName}
              </span>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 md:p-6">
          {loadingProfile ? (
            <div className="space-y-4" data-ocid="dashboard.loading_state">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : selectedPage === "dashboard" ? (
            <DashboardHome
              profile={profile}
              settings={settings}
              copied={copied}
              onCopyLink={copyReferralLink}
              socialCards={socialCards}
              telegramCards={telegramCards}
            />
          ) : (
            <ComingSoonPage page={selectedPage} />
          )}
        </main>

        <footer className="px-6 py-4 border-t border-border">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6 text-sm">
            <div>
              <h4 className="font-bold text-foreground mb-2">
                About Our website
              </h4>
              <p className="text-muted-foreground text-xs leading-relaxed">
                {settings.footerAboutText}
              </p>
            </div>
            <div>
              <h4 className="font-bold text-foreground mb-2">Quick Links</h4>
              <ul className="space-y-1 text-xs text-muted-foreground">
                <li>
                  <a href="/" className="hover:text-primary transition-colors">
                    Home
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setSelectedPage("dashboard")}
                    className="hover:text-primary transition-colors"
                  >
                    Dashboard
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-foreground mb-2">Helps</h4>
              <ul className="space-y-1 text-xs text-muted-foreground">
                <li>
                  <button
                    type="button"
                    onClick={() => setSelectedPage("helpline")}
                    className="hover:text-primary transition-colors"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setSelectedPage("helpline")}
                    className="hover:text-primary transition-colors"
                  >
                    Contact
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-foreground mb-2">Newsletter</h4>
              <p className="text-xs text-muted-foreground">
                Follow us on Telegram for updates.
              </p>
              <a
                href={settings.telegramGroupLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity"
              >
                Follow Us
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

function DashboardHome({
  profile,
  settings,
  copied,
  onCopyLink,
  socialCards,
  telegramCards,
}: {
  profile: UserProfile | null;
  settings: AdminSettings;
  copied: boolean;
  onCopyLink: () => void;
  socialCards: { name: string; icon: any; color: string; link: string }[];
  telegramCards: { title: string; link: string }[];
}) {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Social Cards */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-3"
          data-ocid="dashboard.social.card"
        >
          {socialCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <a
                key={card.name}
                href={card.link}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-card rounded-xl p-4 flex flex-col items-center gap-3 hover:scale-105 transition-transform shadow-sm border border-border"
                data-ocid={`dashboard.social.item.${i + 1}`}
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${card.color}22` }}
                >
                  <Icon className="w-6 h-6" style={{ color: card.color }} />
                </div>
                <span className="text-sm font-semibold text-foreground">
                  {card.name}
                </span>
              </a>
            );
          })}
        </div>
      </motion.div>

      {/* Activation Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
        data-ocid="dashboard.activation.card"
      >
        <div className="flex items-start gap-3">
          <Bell className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-200">
            {settings.activationBannerText}
          </p>
        </div>
        <a
          href={settings.activationBannerLink}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 bg-amber-500 hover:bg-amber-600 text-black text-sm font-bold px-4 py-2 rounded-lg transition-colors flex items-center gap-1"
          data-ocid="dashboard.activation.button"
        >
          Click here <ChevronRight className="w-4 h-4" />
        </a>
      </motion.div>

      {/* Referral Link */}
      {profile && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-card rounded-xl p-5 border border-border shadow-sm"
          data-ocid="dashboard.referral.card"
        >
          <h3 className="font-bold text-foreground mb-3 flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            Your Refer Link
          </h3>
          <div className="flex gap-2">
            <div className="flex-1 bg-muted rounded-lg px-3 py-2.5 text-xs font-mono text-muted-foreground truncate">
              {window.location.origin}/signup?ref={profile.ownReferralCode}
            </div>
            <Button
              size="sm"
              onClick={onCopyLink}
              className="shrink-0 gap-1.5"
              data-ocid="dashboard.referral.copy_button"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? "Copied!" : "Copy"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            মোট রেফারেল:{" "}
            <span className="text-primary font-bold">
              {profile.referralCount.toString()}
            </span>
          </p>
        </motion.div>
      )}

      {/* Telegram Cards */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.15 }}
      >
        <h3 className="font-bold text-foreground mb-3">Join Our Community</h3>
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          data-ocid="dashboard.telegram.card"
        >
          {telegramCards.map((card, i) => (
            <div
              key={card.title}
              className="bg-card rounded-xl p-4 flex items-center gap-4 border border-border shadow-sm"
              data-ocid={`dashboard.telegram.item.${i + 1}`}
            >
              <div className="w-11 h-11 rounded-full bg-blue-500/15 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {card.title}
                </p>
              </div>
              <a
                href={card.link}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                data-ocid={`dashboard.telegram.join_button.${i + 1}`}
              >
                Join Now
              </a>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="bg-card rounded-xl p-6 border border-border shadow-sm"
        data-ocid="dashboard.welcome.card"
      >
        <h3 className="text-xl font-bold text-foreground mb-3">
          {settings.welcomeTitle}
        </h3>
        <p className="text-muted-foreground leading-relaxed">
          {settings.welcomeText}
        </p>
      </motion.div>
    </div>
  );
}

function ComingSoonPage({ page }: { page: Page }) {
  const label =
    NAV_SECTIONS.flatMap((s) => s.items).find((i) => i.id === page)?.label ??
    page;
  return (
    <div
      className="flex flex-col items-center justify-center py-24 gap-4"
      data-ocid="dashboard.coming_soon.card"
    >
      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
        <Shield className="w-8 h-8 text-primary" />
      </div>
      <h2 className="text-2xl font-bold text-foreground">{label}</h2>
      <p className="text-muted-foreground">
        Coming Soon — এই ফিচারটি শীঘ্রই আসছে!
      </p>
    </div>
  );
}
