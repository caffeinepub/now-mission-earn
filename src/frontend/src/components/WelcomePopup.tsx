import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useActor } from "../hooks/useActor";

interface WelcomePopupProps {
  onClose: () => void;
}

export default function WelcomePopup({ onClose }: WelcomePopupProps) {
  const { actor, isFetching } = useActor();
  const [view, setView] = useState<"main" | "notice">("main");
  const [notice, setNotice] = useState<string | null>(null);
  const [loadingNotice, setLoadingNotice] = useState(false);

  async function handleNoticeClick() {
    if (!actor || isFetching) return;
    setLoadingNotice(true);
    try {
      const s = await actor.getAdminSettings();
      setNotice(s.noticeText || "কোনো নোটিশ নেই।");
    } catch {
      setNotice("নোটিশ লোড করা যায়নি।");
    } finally {
      setLoadingNotice(false);
      setView("notice");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.7)" }}
      data-ocid="welcome.modal"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.92 }}
          transition={{ duration: 0.22 }}
          className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl"
          style={{
            background: "oklch(0.16 0.04 255)",
            border: "1px solid oklch(0.28 0.04 255)",
          }}
        >
          {view === "main" ? (
            <div className="p-7 flex flex-col items-center gap-5">
              <div className="text-center">
                <h2
                  className="text-2xl font-bold mb-1"
                  style={{ color: "oklch(0.95 0.02 248)" }}
                >
                  স্বাগতম! 🎉
                </h2>
                <p
                  className="text-sm"
                  style={{ color: "oklch(0.65 0.02 255)" }}
                >
                  একটি অপশন বেছে নিন:
                </p>
              </div>

              <div className="w-full flex flex-col gap-3">
                <a
                  href="https://t.me/nowmissionearn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-white transition-opacity hover:opacity-90"
                  style={{ background: "oklch(0.48 0.16 248)" }}
                  data-ocid="welcome.telegram.button"
                >
                  <svg
                    aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.248-1.97 9.283c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.088 14.86l-2.948-.924c-.64-.203-.653-.64.136-.948l11.527-4.447c.535-.194 1.002.131.759.707z" />
                  </svg>
                  Join Telegram
                </a>

                <button
                  type="button"
                  onClick={handleNoticeClick}
                  disabled={loadingNotice}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                  style={{ background: "oklch(0.52 0.15 145)" }}
                  data-ocid="welcome.notice.button"
                >
                  {loadingNotice ? (
                    <svg
                      aria-hidden="true"
                      className="animate-spin"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                  ) : (
                    <svg
                      aria-hidden="true"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                      <line x1="6" y1="1" x2="6" y2="4" />
                      <line x1="10" y1="1" x2="10" y2="4" />
                      <line x1="14" y1="1" x2="14" y2="4" />
                    </svg>
                  )}
                  নোটিশ
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-white transition-opacity hover:opacity-90"
                  style={{ background: "oklch(0.52 0.21 27)" }}
                  data-ocid="welcome.close.button"
                >
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                  বন্ধ করুন
                </button>
              </div>
            </div>
          ) : (
            <div className="p-7 flex flex-col gap-5">
              <h3
                className="text-xl font-bold text-center"
                style={{ color: "oklch(0.95 0.02 248)" }}
              >
                📋 নোটিশ
              </h3>
              <div
                className="rounded-xl p-4 text-sm leading-relaxed min-h-[80px]"
                style={{
                  background: "oklch(0.20 0.03 255)",
                  color: "oklch(0.85 0.02 248)",
                }}
              >
                {notice || "কোনো নোটিশ নেই।"}
              </div>
              <button
                type="button"
                onClick={() => setView("main")}
                className="w-full py-3 rounded-xl font-bold text-white transition-opacity hover:opacity-90"
                style={{ background: "oklch(0.48 0.16 248)" }}
                data-ocid="welcome.back.button"
              >
                ← ফিরে যান
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
