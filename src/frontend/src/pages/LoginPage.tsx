import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Moon, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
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

export default function LoginPage() {
  const { actor, isFetching } = useActor();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const errs: Record<string, string> = {};
    if (!email.trim() || !/^[^@]+@[^@]+\.[^@]+$/.test(email))
      errs.email = "সঠিক ইমেইল দিন";
    if (!password) errs.password = "পাসওয়ার্ড প্রয়োজন";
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
      const passwordHash = await hashPassword(password);
      const [sessionToken, userId] = await actor.login(
        email.trim(),
        passwordHash,
      );
      localStorage.setItem(
        "session",
        JSON.stringify({ sessionToken, userId: userId.toString() }),
      );
      toast.success("লগইন সফল!");
      navigate({ to: "/dashboard" });
    } catch {
      toast.error("ইমেইল বা পাসওয়ার্ড ভুল");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Navbar */}
      <header className="bg-card border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/signup">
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
          </Link>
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
            <Link to="/signup">
              <Button
                variant="outline"
                className="rounded-full px-5"
                data-ocid="nav.signup.button"
              >
                সাইন আপ
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          {/* Logo hero */}
          <div className="flex flex-col items-center mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm mb-3">
              <img
                src="/assets/uploads/gemini_generated_image_ma3qlma3qlma3qlm-019d2ba5-752d-75af-bfe4-4f41bc4718da-1.png"
                alt="NOW MISSION EARN"
                className="h-24 w-auto"
              />
            </div>
            <h1 className="text-xl font-bold text-foreground tracking-wide">
              NOW MISSION EARN
            </h1>
            <p className="text-xs text-muted-foreground tracking-widest uppercase mt-1">
              DIGITAL INCOME • GROWTH • SUCCESS
            </p>
          </div>

          <div className="bg-card rounded-xl shadow-card p-8">
            <h2 className="text-2xl font-bold text-foreground text-center mb-2">
              লগইন
            </h2>
            <p className="text-center text-sm text-muted-foreground mb-6">
              আপনার অ্যাকাউন্টে প্রবেশ করুন
            </p>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="email" className="text-sm font-medium">
                  ইমেইল অ্যাড্রেস
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="example@email.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((p) => ({ ...p, email: "" }));
                  }}
                  className="mt-1"
                  data-ocid="login.email.input"
                />
                {errors.email && (
                  <p
                    className="text-destructive text-xs mt-1"
                    data-ocid="login.email.error_state"
                  >
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="password" className="text-sm font-medium">
                  পাসওয়ার্ড
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((p) => ({ ...p, password: "" }));
                  }}
                  className="mt-1"
                  data-ocid="login.password.input"
                />
                {errors.password && (
                  <p
                    className="text-destructive text-xs mt-1"
                    data-ocid="login.password.error_state"
                  >
                    {errors.password}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full rounded-lg font-semibold text-base py-5"
                disabled={loading || isFetching}
                data-ocid="login.submit_button"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> অপেক্ষা
                    করুন...
                  </>
                ) : (
                  "লগইন করুন"
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-muted-foreground mt-5">
              অ্যাকাউন্ট নেই?{" "}
              <Link
                to="/signup"
                className="text-primary font-medium hover:underline"
                data-ocid="login.signup.link"
              >
                সাইন আপ করুন
              </Link>
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
