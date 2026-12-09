import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { useClerk, useUser } from "@clerk/tanstack-react-start";
import { getCurrentAuthUser, subscribeToAuthChanges, setAuthSession, clearAuthSession, UserProfile } from "./auth-rbac";
import { syncUserWithServer } from "./user-sync";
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
  const pendingAction = useRef<(() => void | Promise<void>) | null>(null);

  useEffect(() => {
    setUser(getCurrentAuthUser());
    return subscribeToAuthChanges(setUser);
  }, []);

  // Clerk is the source of truth for who is signed in; mirror it into the local
  // profile session the rest of the site reads (auth-rbac).
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !clerkUser) {
      if (getCurrentAuthUser()) clearAuthSession();
      setUser(null);
      return;
    }
    const email = (clerkUser.primaryEmailAddress?.emailAddress || "").toLowerCase();
    const existing = getCurrentAuthUser();
    if (existing && existing.id === clerkUser.id) return;

    const name = clerkUser.fullName || clerkUser.firstName || email.split("@")[0] || "Explorer";
    const profile: UserProfile = {
      id: clerkUser.id,
      name,
      email,
      avatar: name.slice(0, 2).toUpperCase(),
      // Privileged roles come only from the server-side users table (sync reply below).
      role: "explorer",
      status: "active",
      rank: "Verified Explorer",
      districtCount: 1,
    };
    (async () => {
      const syncResult = await syncUserWithServer(profile, true);
      const serverRole = syncResult?.user?.role;
      if (serverRole) {
        profile.role = serverRole as UserProfile["role"];
        if (serverRole === "super_admin") {
          profile.rank = "Super Admin";
          profile.districtCount = 38;
        }
      }
      setAuthSession(profile);
      setUser(profile);
      await handleAuthSuccess(profile);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, clerkUser?.id]);

  const handleAuthSuccess = async (signedIn: UserProfile) => {
    try {
      const { syncGuestDraftToUserAccount } = await import("./user-saved-trips");
      const synced = syncGuestDraftToUserAccount(signedIn.id);
      if (synced) {
        toast.success(`Welcome ${signedIn.name}! Your AI trip (${synced.origin} → ${synced.destination}) has been saved to your account 🎉`);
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
    toast.info("Signed out of ExplorerTN");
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
