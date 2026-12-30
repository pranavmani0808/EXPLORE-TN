import React, { Suspense, createContext, lazy, useContext, useState, useEffect, useRef } from "react";
import type { User } from "@supabase/supabase-js";
import { X } from "lucide-react";
import { isLoginGone, supabase } from "./supabase-client";
import { getCurrentAuthUser, subscribeToAuthChanges, setAuthSession, clearAuthSession, UserProfile } from "./auth-rbac";
import { syncUserWithServer } from "./user-sync";
import { hydrateExplorerActivity } from "./explorer-sync";
import { syncAccount, watchAccountSync } from "./account-sync";
import { toast } from "sonner";

const SupabaseAuthCard = lazy(() =>
  import("@/components/site/supabase-auth-card").then((m) => ({ default: m.SupabaseAuthCard })),
);

interface AuthGuardContextType {
  user: UserProfile | null;
  authUser: User | null;
  isLoaded: boolean;
  isAuthenticated: boolean;
  requireAuth: (action: () => void | Promise<void>, promptMessage?: string) => void;
  openAuthModal: (promptMessage?: string, mode?: "signIn" | "signUp") => void;
  closeAuthModal: () => void;
  logout: () => Promise<void>;
}

const AuthGuardContext = createContext<AuthGuardContextType | undefined>(undefined);

export function AuthGuardProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"signIn" | "signUp">("signIn");
  const [modalPrompt, setModalPrompt] = useState<string | null>(null);

  const syncedId = useRef<string | null>(null);
  const pendingAction = useRef<(() => void | Promise<void>) | null>(null);

  useEffect(() => {
    setUser(getCurrentAuthUser());
    return subscribeToAuthChanges(setUser);
  }, []);

  useEffect(watchAccountSync, []);

  const handleAuthSuccess = async (signedIn: UserProfile) => {
    setModalOpen(false);
    setModalPrompt(null);
    try {
      const { syncGuestDraftToUserAccount } = await import("./user-saved-trips");
      const synced = syncGuestDraftToUserAccount(signedIn.id);
      if (synced) {
        toast.success(`Saved "${synced.title}" to your trips`);
      }
    } catch (err) {
      console.error("Error syncing guest draft:", err);
    }
    const action = pendingAction.current;
    pendingAction.current = null;
    if (action) {
      try {
        await action();
        toast.success("Action completed successfully ✓");
      } catch (err) {
        console.error("[AuthGuard] Failed to complete pending action:", err);
      }
    }
  };

  // Forgets this browser's copy of a login that was deleted or ended elsewhere.
  const dropDeadLogin = async () => {
    syncedId.current = null;
    clearAuthSession();
    setUser(null);
    setAuthUser(null);
    await supabase.auth.signOut({ scope: "local" }).catch(() => null);
    toast.info("You have been signed out. This login is no longer active.");
  };

  const applySupabaseUser = async (sbUser: User | null) => {
    setAuthUser(sbUser);
    if (!sbUser) {
      syncedId.current = null;
      if (getCurrentAuthUser()) clearAuthSession();
      setUser(null);
      return;
    }

    const email = (sbUser.email || "").toLowerCase();
    const existing = getCurrentAuthUser();
    if (syncedId.current === sbUser.id) return;
    syncedId.current = sbUser.id;
    const returning = existing?.id === sbUser.id ? existing : null;

    const meta = (sbUser.user_metadata || {}) as Record<string, unknown>;
    const rawName =
      (typeof meta["full_name"] === "string" && meta["full_name"]) ||
      (typeof meta["name"] === "string" && meta["name"]) ||
      email.split("@")[0] ||
      "Explorer";
    const avatarUrl = typeof meta["avatar_url"] === "string" ? meta["avatar_url"] : undefined;
    const provider = sbUser.app_metadata?.provider === "google" ? "google" : "email";

    const profile: UserProfile = {
      id: sbUser.id,
      name: rawName,
      email,
      avatar: rawName.slice(0, 2).toUpperCase(),
      // Privileged roles come only from the server-side users table (sync reply below).
      role: "explorer",
      status: "active",
      rank: "Explorer",
      districtCount: 1,
      authProvider: provider,
    };

    const syncResult = await syncUserWithServer({ ...profile, ...(avatarUrl && { avatar: avatarUrl }) }, true);
    if (syncResult?.valid === false) {
      toast.error(syncResult.message || "This account is suspended.");
      clearAuthSession();
      setUser(null);
      setAuthUser(null);
      await supabase.auth.signOut().catch(() => null);
      return;
    }
    if (syncResult?.error && (await isLoginGone())) {
      await dropDeadLogin();
      return;
    }
    const serverRole = syncResult?.user?.role;
    if (serverRole) {
      profile.role = serverRole as UserProfile["role"];
      if (serverRole === "super_admin") {
        profile.rank = "Super Admin";
        profile.districtCount = 38;
      }
    }
    const next = returning && !serverRole ? returning : profile;
    setAuthSession(next);
    setUser(next);
    void hydrateExplorerActivity(next.id);
    await handleAuthSuccess(next);
    // Last, so a "save" that asked for sign-in is not undone by a copy already on the account.
    void syncAccount();
  };

  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setIsLoaded(true);
        if (data.session?.user) {
          void applySupabaseUser(data.session.user);
        } else {
          // Only clear local profile if there's an unbacked session when auth explicitly settles on non-admin routes.
          const current = getCurrentAuthUser();
          const pathname = typeof window !== "undefined" ? window.location.pathname : "";
          if (current && pathname !== "/admin" && pathname !== "/ops") {
            clearAuthSession();
            setUser(null);
          }
        }
      })
      .catch(() => {
        if (active) setIsLoaded(true);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setIsLoaded(true);
      if (event === "SIGNED_OUT") {
        syncedId.current = null;
        clearAuthSession();
        setAuthUser(null);
        setUser(null);
        return;
      }
      if (session?.user) {
        if (event === "USER_UPDATED") syncedId.current = null;
        void applySupabaseUser(session.user);
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // An open tab finds out when the visitor comes back to it.
  const signedInId = authUser?.id;
  useEffect(() => {
    if (!signedInId) return;
    const onVisible = async () => {
      if (document.visibilityState !== "visible") return;
      // Checked again after the wait: they may have signed out or switched account meanwhile.
      if ((await isLoginGone()) && syncedId.current === signedInId) await dropDeadLogin();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [signedInId]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuthModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const openAuthModal = (customPromptMessage?: string, mode: "signIn" | "signUp" = "signIn") => {
    setModalMode(mode);
    setModalPrompt(customPromptMessage || null);
    setModalOpen(true);
  };

  const requireAuth = (action: () => void | Promise<void>, customPromptMessage?: string) => {
    if (authUser || getCurrentAuthUser()) {
      Promise.resolve(action()).catch((err) => {
        console.error("[AuthGuard] Action execution error:", err);
      });
      return;
    }
    pendingAction.current = action;
    openAuthModal(customPromptMessage || "Sign in to save this item to your account.");
  };

  const closeAuthModal = () => {
    pendingAction.current = null;
    setModalOpen(false);
    setModalPrompt(null);
  };

  const logout = async () => {
    syncedId.current = null;
    clearAuthSession();
    setAuthUser(null);
    setUser(null);
    await supabase.auth.signOut().catch(() => null);
    toast.info("Signed out of ExploreTN");
  };

  return (
    <AuthGuardContext.Provider
      value={{
        user,
        authUser,
        isLoaded,
        isAuthenticated: !!(authUser || user),
        requireAuth,
        openAuthModal,
        closeAuthModal,
        logout,
      }}
    >
      {children}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="ExploreTN Authentication"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeAuthModal();
          }}
        >
          <div className="relative w-full max-w-md">
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign-in dialog"
              className="absolute right-4 top-4 z-10 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="size-4" />
            </button>
            <Suspense fallback={<div className="h-64 rounded-2xl bg-white p-6 text-center text-sm text-slate-500">Loading sign-in…</div>}>
              <SupabaseAuthCard
                initialMode={modalMode}
                headingLevel="h2"
                promptMessage={modalPrompt}
                redirectPath={typeof window !== "undefined" ? window.location.pathname + window.location.search : "/"}
                onSuccess={() => setModalOpen(false)}
              />
            </Suspense>
          </div>
        </div>
      )}
    </AuthGuardContext.Provider>
  );
}

export function useAuthGuard() {
  const context = useContext(AuthGuardContext);
  if (!context) {
    throw new Error("useAuthGuard must be used within an AuthGuardProvider");
  }
  return context;
}
