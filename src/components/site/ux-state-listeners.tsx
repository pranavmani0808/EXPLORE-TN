import { useT } from "@/hooks/use-lang";
import { lazy, Suspense, useState, useEffect } from "react";
import { WifiOff, AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { getCurrentAuthUser, subscribeToAuthChanges } from "@/lib/auth-rbac";

const ExplorerOnboardingModal = lazy(() =>
  import("@/components/site/explorer-onboarding-modal").then((m) => ({
    default: m.ExplorerOnboardingModal,
  })),
);

export function UxStateListeners() {
  const t = useT();
  const [isOffline, setIsOffline] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      toast.success(t("Back online! Your connection has been restored."), {
        icon: <CheckCircle2 className="size-4 text-sky-400" />,
      });
    };

    const handleOffline = () => {
      setIsOffline(true);
      toast.error(t("You are currently offline. ExploreTN will use cached map routes."), {
        icon: <WifiOff className="size-4 text-amber-400" />,
        duration: 8000,
      });
    };

    const handleOpenOnboarding = () => {
      setOnboardingOpen(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("etn_open_onboarding", handleOpenOnboarding);

    // Initial check for offline
    if (!navigator.onLine) {
      setIsOffline(true);
    }

    // Offer profile setup once, right after a user first signs in. Guests are never
    // interrupted; closing or skipping counts as done.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const maybeOpenOnboarding = (user: unknown) => {
      if (user && !localStorage.getItem("etn_onboarding_completed")) {
        timer = setTimeout(() => setOnboardingOpen(true), 800);
      }
    };
    maybeOpenOnboarding(getCurrentAuthUser());
    const unsubscribeAuth = subscribeToAuthChanges(maybeOpenOnboarding);

    return () => {
      clearTimeout(timer);
      unsubscribeAuth();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("etn_open_onboarding", handleOpenOnboarding);
    };
  }, [t]);

  return (
    <>
      {onboardingOpen && (
        <Suspense>
          <ExplorerOnboardingModal
            isOpen={onboardingOpen}
            onClose={() => {
              localStorage.setItem("etn_onboarding_completed", "true");
              setOnboardingOpen(false);
            }}
          />
        </Suspense>
      )}

      {isOffline && (
        <div className="fixed top-0 left-0 right-0 z-[100] bg-amber-600 text-white text-xs py-1.5 px-4 font-medium flex items-center justify-center gap-2 shadow-md font-sans">
          <WifiOff className="size-4 animate-pulse" />
          <span>
            {t("Offline Mode Active — Map routes and saved trips are loaded from local cache.")}
          </span>
        </div>
      )}
    </>
  );
}
