import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Check, CloudDownload } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/hooks/use-lang";
import { isSavedOffline, saveOffline } from "@/lib/offline";
import { cn } from "@/lib/utils";

/** Keeps the page on the phone, so it opens without signal. Hidden where the browser cannot do that. */
export function SaveOffline({ className }: { className?: string }) {
  const t = useT();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [state, setState] = useState<"none" | "idle" | "saving" | "saved">("none");

  useEffect(() => {
    let live = true;
    if (!navigator.serviceWorker?.controller && !import.meta.env.PROD) return;
    if (!("serviceWorker" in navigator) || !("caches" in window)) return;
    isSavedOffline(path).then(
      (saved) => live && setState(saved ? "saved" : "idle"),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [path]);

  if (state === "none") return null;
  const save = async () => {
    setState("saving");
    try {
      await saveOffline(path);
      setState("saved");
      toast.success(t("Saved. This page now opens without signal."));
    } catch {
      setState("idle");
      toast.error(t("The page could not be saved. Check your connection and try again."));
    }
  };
  return (
    <button
      type="button"
      onClick={save}
      disabled={state === "saving"}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200 bg-white px-4 font-semibold text-[#0670B8] hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0670B8] disabled:opacity-60",
        className,
      )}
    >
      {state === "saved" ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <CloudDownload className="size-4" aria-hidden />
      )}
      {state === "saved"
        ? t("Saved for offline. Update it")
        : state === "saving"
          ? t("Saving...")
          : t("Save for offline")}
    </button>
  );
}
