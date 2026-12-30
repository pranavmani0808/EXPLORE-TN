import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { useClerk, useUser } from "@clerk/tanstack-react-start";
import { getCurrentAuthUser, subscribeToAuthChanges, setAuthSession, clearAuthSession, UserProfile } from "./auth-rbac";
import { syncUserWithServer } from "./user-sync";
import { hydrateExplorerActivity } from "./explorer-sync";
import { syncAccount, watchAccountSync } from "./account-sync";
import { toast } from "sonner";

interface AuthGuardContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  requireAuth: (action: () => void | Promise<void>, promptMessage?: string) => void;
  openAuthModal: (promptMessage?: string, mode?: "signIn" | "signUp") => void;
  closeAuthModal: () => void;
  logout: () => Promise<void>;
}

const AuthGuardContext = createContext<AuthGuardContextType | undefined>(undefined);

export function AuthGuardProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser();
  const clerk = useClerk();
  const [user, setUser] = useState<UserProfile | null>(null);
  const syncedId = useRef<string | null>(null);
  const pendingAction = useRef<(() => void | Promise<void>) | null>(null);

  useEffect(() => {
    setUser(getCurrentAuthUser());
    return subscribeToAuthChanges(setUser);
  }, []);

  useEffect(watchAccountSync, []);

  // Clerk is the source of truth for who is signed in; mirror it into the local
  // profile session the rest of the site reads (auth-rbac).
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !clerkUser) {
      syncedId.current = null;
      if (getCurrentAuthUser()) clearAuthSession();
      setUser(null);
      return;
    }
    const email = (clerkUser.primaryEmailAddress?.emailAddress || "").toLowerCase();
    const existing = getCurrentAuthUser();
    if (syncedId.current === clerkUser.id) return;
    syncedId.current = clerkUser.id;
    const returning = existing?.id === clerkUser.id ? existing : null;

    const name = clerkUser.fullName || clerkUser.firstName || email.split("@")[0] || "Explorer";
    const profile: UserProfile = {
      id: clerkUser.id,
      name,
      email,
      avatar: name.slice(0, 2).toUpperCase(),
      // Privileged roles come only from the server-side users table (sync reply below).
      role: "explorer",
      status: "active",
      rank: "Explorer",
      districtCount: 1,
    };
    (async () => {
      const syncResult = await syncUserWithServer({ ...profile, avatar: clerkUser.imageUrl }, true);
      if (syncResult?.valid === false) {
        toast.error(syncResult.message || "This account is suspended.");
        clearAuthSession();
        setUser(null);
        await clerk.signOut().catch(() => null);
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
      // A failed sync must not downgrade a returning user's saved role.
      const next = returning && !serverRole ? returning : profile;
      setAuthSession(next);
      setUser(next);
      void hydrateExplorerActivity(next.id);
      await handleAuthSuccess(next);
      // Last, so a "save" that asked for sign-in is not undone by a copy already on the account.
      void syncAccount();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, clerkUser?.id]);

  const handleAuthSuccess = async (signedIn: UserProfile) => {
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

  const openAuthModal = (customPromptMessage?: string, mode: "signIn" | "signUp" = "signIn") => {
    if (customPromptMessage) toast.info(customPromptMessage);
    if (mode === "signUp") clerk.openSignUp();
    else clerk.openSignIn();
  };

  const requireAuth = (action: () => void | Promise<void>, customPromptMessage?: string) => {
    if (getCurrentAuthUser()) {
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
    clerk.closeSignIn();
  };

  const logout = async () => {
    clearAuthSession();
    setUser(null);
    await clerk.signOut().catch(() => null);
    toast.info("Signed out of ExploreTN");
  };

  return (
    <AuthGuardContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        requireAuth,
        openAuthModal,
        closeAuthModal,
        logout,
      }}
    >
      {children}
    </AuthGuardContext.Provider>
  );
}

export function useAuthGuard(): AuthGuardContextType {
  const context = useContext(AuthGuardContext);
  if (!context) {
    throw new Error("useAuthGuard must be used within an AuthGuardProvider");
  }
  return context;
}
