import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useNavigate } from "@tanstack/react-router";
import { Gift, Loader2, Lock, Moon, Shield, Sun, Users } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useTheme } from "../context/ThemeContext";
import { useActor } from "../hooks/useActor";

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const features = [
  {
    id: "refer",
    icon: Users,
    title: "রেফার করুন",
    desc: "বন্ধুদের রেফার করে আপনার নেটওয়ার্ক বড় করুন",
  },
  {
    id: "secure",
    icon: Shield,
    title: "নিরাপদ",
    desc: "আপনার ডেটা সম্পূর্ণ সুরক্ষিত ও এনক্রিপ্টেড",
  },
  {
    id: "reward",
    icon: Gift,
    title: "পুরস্কার পান",
    desc: "প্রতিটি সফল রেফারেলে বিশেষ সুবিধা উপভোগ করুন",
  },
];

export default function SignupPage() {
  const { actor, isFetching } = useActor();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [refLocked, setRefLocked] = useState(false);
  const [form, setForm] = useState({
    referralCode: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      setForm((prev) => ({ ...prev, referralCode: ref }));
      setRefLocked(true);
    }
  }, []);

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  function validate() {
    const errs: Record<string, string> = {};
    if (!form.referralCode.trim()) errs.referralCode = "রেফার কোড প্রয়োজন";
    if (!form.firstName.trim()) errs.firstName = "ফার্স্ট নেম প্রয়োজন";
    if (!form.lastName.trim()) errs.lastName = "লাস্ট নেম প্রয়োজন";
    if (!form.email.trim() || !/^[^@]+@[^@]+\.[^@]+$/.test(form.email))
      errs.email = "সঠিক ইমেইল দিন";
    if (!form.phone.trim()) errs.phone = "ফোন নাম্বার প্রয়োজন";
    if (!form.password) errs.password = "পাসওয়ার্ড প্রয়োজন";
    if (form.password !== form.confirmPassword)
      errs.confirmPassword = "পাসওয়ার্ড মিলছে না";
    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    if (!actor) return;
    setLoading(true);
    try {
      const valid = await actor.validateReferralCode(form.referralCode.trim());
      if (!valid) {
        setErrors({ referralCode: "রেফার কোড সঠিক নয়" });
        setLoading(false);
        return;
      }
      const passwordHash = await hashPassword(form.password);
      await actor.signup(
        form.firstName.trim(),
        form.lastName.trim(),
        form.email.trim(),
        form.phone.trim(),
        passwordHash,
        form.referralCode.trim(),
      );
      const [sessionToken, userId] = await actor.login(
        form.email.trim(),
        passwordHash,
      );
      localStorage.setItem(
        "session",
        JSON.stringify({ sessionToken, userId: userId.toString() }),
      );
      toast.success("অ্যাকাউন্ট তৈরি হয়েছে!");
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      const msg = err?.message || "";
      if (msg.includes("already exists") || msg.includes("email")) {
        toast.error("এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট আছে");
      } else {
        toast.error("সাইন আপ ব্যর্থ হয়েছে");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="/assets/uploads/gemini_generated_image_ma3qlma3qlma3qlm-019d2ba5-752d-75af-bfe4-4f41bc4718da-1.png"
              alt="NOW MISSION EARN"
              className="h-10 w-auto"
            />
            <span className="font-bold text-lg text-foreground tracking-wide">
              NOW MISSION EARN
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#how" className="hover:text-foreground transition-colors">
              কীভাবে কাজ করে
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              data-ocid="nav.theme.toggle"
            >
              {theme === "dark" ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </Button>
            <Link to="/login">
              <Button
                variant="default"
                className="rounded-full px-5"
                data-ocid="nav.login.button"
              >
                লগইন করুন
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="py-16 px-4 bg-background">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex flex-col items-center mb-10"
            >
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm mb-4">
                <img
                  src="/assets/uploads/gemini_generated_image_ma3qlma3qlma3qlm-019d2ba5-752d-75af-bfe4-4f41bc4718da-1.png"
                  alt="NOW MISSION EARN"
                  className="h-28 w-auto"
                />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-wide">
                NOW MISSION EARN
              </h1>
              <p className="text-xs text-muted-foreground tracking-widest uppercase mt-1">
                DIGITAL INCOME • GROWTH • SUCCESS
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="max-w-lg mx-auto bg-card rounded-xl shadow-card p-8"
            >
              <h2 className="text-2xl font-bold text-foreground text-center mb-6">
                সাইন আপ
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <Label
                    htmlFor="referralCode"
                    className="text-sm font-medium text-foreground"
                  >
                    রেফার কোড <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative mt-1">
                    <Input
                      id="referralCode"
                      placeholder="রেফার কোড লিখুন"
                      value={form.referralCode}
                      onChange={(e) =>
                        !refLocked && set("referralCode", e.target.value)
                      }
                      readOnly={refLocked}
                      className={
                        refLocked ? "pr-10 bg-muted cursor-not-allowed" : ""
                      }
                      data-ocid="signup.referralCode.input"
                    />
                    {refLocked && (
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                  {errors.referralCode && (
                    <p
                      className="text-destructive text-xs mt-1"
                      data-ocid="signup.referralCode.error_state"
                    >
                      {errors.referralCode}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label
                      htmlFor="firstName"
                      className="text-sm font-medium text-foreground"
                    >
                      ফার্স্ট নেম
                    </Label>
                    <Input
                      id="firstName"
                      placeholder="আপনার নাম"
                      value={form.firstName}
                      onChange={(e) => set("firstName", e.target.value)}
                      className="mt-1"
                      data-ocid="signup.firstName.input"
                    />
                    {errors.firstName && (
                      <p
                        className="text-destructive text-xs mt-1"
                        data-ocid="signup.firstName.error_state"
                      >
                        {errors.firstName}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label
                      htmlFor="lastName"
                      className="text-sm font-medium text-foreground"
                    >
                      লাস্ট নেম
                    </Label>
                    <Input
                      id="lastName"
                      placeholder="পদবি"
                      value={form.lastName}
                      onChange={(e) => set("lastName", e.target.value)}
                      className="mt-1"
                      data-ocid="signup.lastName.input"
                    />
                    {errors.lastName && (
                      <p
                        className="text-destructive text-xs mt-1"
                        data-ocid="signup.lastName.error_state"
                      >
                        {errors.lastName}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label
                    htmlFor="email"
                    className="text-sm font-medium text-foreground"
                  >
                    ইমেইল অ্যাড্রেস
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="example@email.com"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    className="mt-1"
                    data-ocid="signup.email.input"
                  />
                  {errors.email && (
                    <p
                      className="text-destructive text-xs mt-1"
                      data-ocid="signup.email.error_state"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <Label
                    htmlFor="phone"
                    className="text-sm font-medium text-foreground"
                  >
                    ফোন নাম্বার
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="01XXXXXXXXX"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    className="mt-1"
                    data-ocid="signup.phone.input"
                  />
                  {errors.phone && (
                    <p
                      className="text-destructive text-xs mt-1"
                      data-ocid="signup.phone.error_state"
                    >
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label
                      htmlFor="password"
                      className="text-sm font-medium text-foreground"
                    >
                      পাসওয়ার্ড
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={form.password}
                      onChange={(e) => set("password", e.target.value)}
                      className="mt-1"
                      data-ocid="signup.password.input"
                    />
                    {errors.password && (
                      <p
                        className="text-destructive text-xs mt-1"
                        data-ocid="signup.password.error_state"
                      >
                        {errors.password}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label
                      htmlFor="confirmPassword"
                      className="text-sm font-medium text-foreground"
                    >
                      কনফার্ম পাসওয়ার্ড
                    </Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="••••••••"
                      value={form.confirmPassword}
                      onChange={(e) => set("confirmPassword", e.target.value)}
                      className="mt-1"
                      data-ocid="signup.confirmPassword.input"
                    />
                    {errors.confirmPassword && (
                      <p
                        className="text-destructive text-xs mt-1"
                        data-ocid="signup.confirmPassword.error_state"
                      >
                        {errors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full rounded-lg font-semibold text-base py-5"
                  disabled={loading || isFetching}
                  data-ocid="signup.submit_button"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> অপেক্ষা
                      করুন...
                    </>
                  ) : (
                    "একাউন্ট খুলুন"
                  )}
                </Button>
              </form>

              <p className="text-center text-sm text-muted-foreground mt-5">
                ইতিমধ্যে অ্যাকাউন্ট আছে?{" "}
                <Link
                  to="/login"
                  className="text-primary font-medium hover:underline"
                  data-ocid="signup.login.link"
                >
                  লগইন করুন
                </Link>
              </p>
            </motion.div>
          </div>
        </section>

        <section id="how" className="py-16 px-4 bg-card">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl font-bold text-center text-foreground mb-10">
              কীভাবে কাজ করে
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {features.map((f, idx) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-background rounded-xl p-6 text-center shadow-card"
                >
                  <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mx-auto mb-4">
                    <f.icon className="w-6 h-6 text-accent-foreground" />
                  </div>
                  <h3 className="font-bold text-foreground mb-2">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-gray-900 text-white py-12 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <img
              src="/assets/uploads/gemini_generated_image_ma3qlma3qlma3qlm-019d2ba5-752d-75af-bfe4-4f41bc4718da-1.png"
              alt="NOW MISSION EARN"
              className="h-10 w-auto mb-3"
            />
            <p className="text-sm opacity-60">NOW MISSION EARN</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3">লিংক</h4>
            <ul className="space-y-1 text-sm opacity-60">
              <li>
                <a href="#how" className="hover:opacity-100 transition-opacity">
                  কীভাবে কাজ করে
                </a>
              </li>
              <li>
                <Link
                  to="/signup"
                  className="hover:opacity-100 transition-opacity"
                >
                  সাইন আপ
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="hover:opacity-100 transition-opacity"
                >
                  লগইন
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3">যোগাযোগ</h4>
            <p className="text-sm opacity-60">support@nowmissionearn.app</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
