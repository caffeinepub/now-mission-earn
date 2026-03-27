import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, LogOut, Save, Shield } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { AdminSettings, UserProfile } from "../backend.d";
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
  activationBannerText: "আপনার একাউন্টটি একটিভ নয়!",
  activationBannerLink: "#",
  welcomeTitle: "Welcome to our website",
  welcomeText: "NOW MISSION EARN - Digital Income • Growth • Success",
  footerAboutText:
    "This should be used to tell a story and include any relevant information.",
  noticeText: "No notices at this time.",
};

export default function AdminPage() {
  const { actor, isFetching } = useActor();
  const navigate = useNavigate();

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState<Array<[bigint, UserProfile]>>([]);
  const [_loadingData, setLoadingData] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const goToLogin = useCallback(() => navigate({ to: "/login" }), [navigate]);

  useEffect(() => {
    if (isFetching || !actor) return;
    const session = getSession();
    if (!session) {
      goToLogin();
      return;
    }
    Promise.all([
      actor.isCallerAdmin(),
      actor.getAdminSettings(),
      actor.getAllUsers(),
    ])
      .then(([adminStatus, s, userList]) => {
        setIsAdmin(adminStatus);
        setSettings({
          ...DEFAULT_SETTINGS,
          ...Object.fromEntries(
            Object.entries(s).map(([k, v]) => [
              k,
              v || (DEFAULT_SETTINGS as any)[k],
            ]),
          ),
        });
        setUsers(userList);
      })
      .catch(() => {
        toast.error("ডেটা লোড ব্যর্থ");
        setIsAdmin(false);
      })
      .finally(() => setLoadingData(false));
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

  async function handleSave() {
    if (!actor) return;
    setSaving(true);
    try {
      await actor.setAdminSettings(settings);
      toast.success("সেটিংস সেভ হয়েছে!");
    } catch {
      toast.error("সেভ ব্যর্থ হয়েছে");
    } finally {
      setSaving(false);
    }
  }

  function update(key: keyof AdminSettings, value: string) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  function formatDate(ts: bigint) {
    try {
      return new Date(Number(ts / BigInt(1_000_000))).toLocaleDateString(
        "bn-BD",
        {
          year: "numeric",
          month: "short",
          day: "numeric",
        },
      );
    } catch {
      return "-";
    }
  }

  const loading = isFetching || isAdmin === null;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-card border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/">
            <div className="flex items-center gap-2">
              <img
                src="/assets/uploads/gemini_generated_image_ma3qlma3qlma3qlm-019d2ba5-752d-75af-bfe4-4f41bc4718da-1.png"
                alt="NOW MISSION EARN"
                className="h-10 w-auto"
              />
              <span className="font-bold text-lg text-foreground">
                NOW MISSION EARN
              </span>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
              অ্যাডমিন
            </span>
            <Button
              variant="outline"
              className="rounded-full px-4 gap-2"
              onClick={handleLogout}
              disabled={loggingOut}
              data-ocid="admin.logout_button"
            >
              <LogOut className="w-4 h-4" />
              লগআউট
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 py-8 px-4">
        <div className="max-w-4xl mx-auto">
          {loading ? (
            <div className="space-y-4" data-ocid="admin.loading_state">
              <Skeleton className="h-10 w-48" />
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : !isAdmin ? (
            <div
              className="flex flex-col items-center justify-center py-24 gap-4"
              data-ocid="admin.error_state"
            >
              <Shield className="w-12 h-12 text-destructive" />
              <p className="text-2xl font-bold text-destructive">
                🚫 অ্যাক্সেস নেই
              </p>
              <p className="text-muted-foreground">
                এই পেজে প্রবেশের অনুমতি নেই।
              </p>
              <Button asChild>
                <Link to="/dashboard" data-ocid="admin.dashboard.link">
                  ড্যাশবোর্ডে ফিরুন
                </Link>
              </Button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-foreground">
                  অ্যাডমিন প্যানেল
                </h1>
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="gap-2"
                  data-ocid="admin.save_button"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  সব সেটিংস সেভ করুন
                </Button>
              </div>

              {/* Notice */}
              <Section title="📋 নোটিশ">
                <Field label="নোটিশ টেক্সট">
                  <Textarea
                    value={settings.noticeText}
                    onChange={(e) => update("noticeText", e.target.value)}
                    rows={3}
                    className="resize-none"
                    data-ocid="admin.notice.textarea"
                  />
                </Field>
              </Section>

              {/* Telegram Links */}
              <Section title="✈️ Telegram লিংক">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Telegram Group Link">
                    <Input
                      value={settings.telegramGroupLink}
                      onChange={(e) =>
                        update("telegramGroupLink", e.target.value)
                      }
                      data-ocid="admin.telegram_group.input"
                    />
                  </Field>
                  <Field label="Telegram Channel Link">
                    <Input
                      value={settings.telegramChannelLink}
                      onChange={(e) =>
                        update("telegramChannelLink", e.target.value)
                      }
                      data-ocid="admin.telegram_channel.input"
                    />
                  </Field>
                  <Field label="Private Support Link">
                    <Input
                      value={settings.telegramPrivateSupportLink}
                      onChange={(e) =>
                        update("telegramPrivateSupportLink", e.target.value)
                      }
                      data-ocid="admin.telegram_support.input"
                    />
                  </Field>
                  <Field label="Meeting Group Link">
                    <Input
                      value={settings.telegramMeetingGroupLink}
                      onChange={(e) =>
                        update("telegramMeetingGroupLink", e.target.value)
                      }
                      data-ocid="admin.telegram_meeting.input"
                    />
                  </Field>
                  <Field label="Main Telegram Link">
                    <Input
                      value={settings.telegramLink}
                      onChange={(e) => update("telegramLink", e.target.value)}
                      data-ocid="admin.telegram_main.input"
                    />
                  </Field>
                </div>
              </Section>

              {/* Social Links */}
              <Section title="📱 সোশ্যাল মিডিয়া লিংক">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Facebook Link">
                    <Input
                      value={settings.facebookLink}
                      onChange={(e) => update("facebookLink", e.target.value)}
                      data-ocid="admin.facebook.input"
                    />
                  </Field>
                  <Field label="Gmail Link">
                    <Input
                      value={settings.gmailLink}
                      onChange={(e) => update("gmailLink", e.target.value)}
                      data-ocid="admin.gmail.input"
                    />
                  </Field>
                  <Field label="Instagram Link">
                    <Input
                      value={settings.instagramLink}
                      onChange={(e) => update("instagramLink", e.target.value)}
                      data-ocid="admin.instagram.input"
                    />
                  </Field>
                </div>
              </Section>

              {/* Activation Banner */}
              <Section title="🔔 Activation Banner">
                <Field label="Banner Text">
                  <Textarea
                    value={settings.activationBannerText}
                    onChange={(e) =>
                      update("activationBannerText", e.target.value)
                    }
                    rows={2}
                    className="resize-none"
                    data-ocid="admin.activation_text.textarea"
                  />
                </Field>
                <Field label="Banner Link">
                  <Input
                    value={settings.activationBannerLink}
                    onChange={(e) =>
                      update("activationBannerLink", e.target.value)
                    }
                    data-ocid="admin.activation_link.input"
                  />
                </Field>
              </Section>

              {/* Welcome Section */}
              <Section title="👋 Welcome সেকশন">
                <Field label="Welcome Title">
                  <Input
                    value={settings.welcomeTitle}
                    onChange={(e) => update("welcomeTitle", e.target.value)}
                    data-ocid="admin.welcome_title.input"
                  />
                </Field>
                <Field label="Welcome Text">
                  <Textarea
                    value={settings.welcomeText}
                    onChange={(e) => update("welcomeText", e.target.value)}
                    rows={3}
                    className="resize-none"
                    data-ocid="admin.welcome_text.textarea"
                  />
                </Field>
              </Section>

              {/* Footer */}
              <Section title="🦶 Footer">
                <Field label="About Text">
                  <Textarea
                    value={settings.footerAboutText}
                    onChange={(e) => update("footerAboutText", e.target.value)}
                    rows={3}
                    className="resize-none"
                    data-ocid="admin.footer_about.textarea"
                  />
                </Field>
              </Section>

              <Button
                onClick={handleSave}
                disabled={saving}
                size="lg"
                className="w-full gap-2"
                data-ocid="admin.save_bottom_button"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                সব সেটিংস সেভ করুন
              </Button>

              {/* Users Table */}
              <Section title={`👥 ইউজার লিস্ট (${users.length} জন)`}>
                {users.length === 0 ? (
                  <p
                    className="text-muted-foreground text-center py-8"
                    data-ocid="admin.users.empty_state"
                  >
                    কোনো ইউজার নেই
                  </p>
                ) : (
                  <div
                    className="overflow-x-auto"
                    data-ocid="admin.users.table"
                  >
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>নাম</TableHead>
                          <TableHead>ইমেইল</TableHead>
                          <TableHead>ফোন</TableHead>
                          <TableHead>রেফারেল কোড</TableHead>
                          <TableHead>যোগ দিয়েছেন</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {users.map(([id, user], idx) => (
                          <TableRow
                            key={id.toString()}
                            data-ocid={`admin.users.item.${idx + 1}`}
                          >
                            <TableCell className="font-mono text-xs">
                              {id.toString()}
                            </TableCell>
                            <TableCell>
                              {user.firstName} {user.lastName}
                            </TableCell>
                            <TableCell className="text-sm">
                              {user.email}
                            </TableCell>
                            <TableCell className="text-sm">
                              {user.phone}
                            </TableCell>
                            <TableCell>
                              <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                                {user.ownReferralCode}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {formatDate(user.createdAt)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </Section>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}

function Section({
  title,
  children,
}: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-xl border border-border p-6 space-y-4">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      {children}
    </div>
  );
}

function Field({
  label,
  children,
}: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
