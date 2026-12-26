import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, Bookmark, Compass, LayoutDashboard, LogIn, LogOut, Settings } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLang, useT } from "@/hooks/use-lang";
import { isAdminUser } from "@/lib/auth-rbac";
import { useAuthGuard } from "@/lib/auth-guard-context";

const ITEM = "min-h-11 cursor-pointer gap-3 rounded-lg px-3 text-sm font-medium";

/** Saved places, travel alerts and settings. `children` is the button that opens it. */
export function ProfileMenu({
  children,
  side = "bottom",
}: {
  children: ReactNode;
  side?: "top" | "bottom";
}) {
  const t = useT();
  const { user, openAuthModal, logout } = useAuthGuard();
  const { lang } = useLang();
  const [alertsOpen, setAlertsOpen] = useState(false);
  const ta = lang === "ta";

  const handleLogOut = async () => {
    await logout();
    window.location.replace("/");
  };

  return (
    <>
      {/* Not modal: a modal menu locks page scroll and shifts the fixed bars. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
        <DropdownMenuContent
          side={side}
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className="w-60 rounded-xl p-1.5 shadow-xl motion-reduce:animate-none"
        >
          {user && (
            <>
              <p className="truncate px-3 pb-1 pt-2 text-sm font-semibold text-foreground">
                {user.name}
              </p>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className={ITEM}>
                <Link to="/profile">
                  <Compass className="text-primary" aria-hidden />
                  {ta ? "சுயவிவரம்" : t("Explorer Profile")}
                </Link>
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem asChild className={ITEM}>
            <Link to="/saved">
              <Bookmark className="text-primary" aria-hidden />
              {ta ? "சேமித்த இடங்கள்" : t("Saved places")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem className={ITEM} onSelect={() => setAlertsOpen(true)}>
            <Bell className="text-primary" aria-hidden />
            {ta ? "பயண எச்சரிக்கைகள்" : t("Travel alerts")}
          </DropdownMenuItem>
          <DropdownMenuItem asChild className={ITEM}>
            <Link to="/settings">
              <Settings className="text-primary" aria-hidden />
              {ta ? "அமைப்புகள்" : t("Settings")}
            </Link>
          </DropdownMenuItem>
          {isAdminUser(user) && (
            <DropdownMenuItem asChild className={ITEM}>
              <Link to="/admin">
                <LayoutDashboard className="text-primary" aria-hidden />
                {t("Admin")}
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {user ? (
            <DropdownMenuItem className={ITEM} onSelect={handleLogOut}>
              <LogOut className="text-muted-foreground" aria-hidden />
              {ta ? "வெளியேறு" : t("Log out")}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem className={ITEM} onSelect={() => openAuthModal()}>
              <LogIn className="text-muted-foreground" aria-hidden />
              {ta ? "உள்நுழை" : t("Sign in")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={alertsOpen} onOpenChange={setAlertsOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("Travel alerts")}</DialogTitle>
            <DialogDescription className="text-base">
              {t(
                "No alerts right now. ExploreTN does not have a live alert source yet, so check the official forecast before a hill or coast trip.",
              )}
            </DialogDescription>
          </DialogHeader>
          <a
            href="https://mausam.imd.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
          >
            {t("India Meteorological Department (opens in a new tab)")}
          </a>
        </DialogContent>
      </Dialog>
    </>
  );
}
