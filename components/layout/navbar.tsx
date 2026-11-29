"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";
import { can, type Role } from "@/lib/auth/permissions";
import { DevViewButton } from "@/dev-view/header-button";

type NavUser = {
  email: string;
  role: Role;
};

export function Navbar({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const links = [
    { href: "/dashboard", label: "Notes" },
    { href: "/forum", label: "Forum" },
    ...(can(user, "admin.access") ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="bg-background/90 sticky top-0 z-50 border-b backdrop-blur supports-[backdrop-filter]:bg-background/75">
      {/* phones: brand and account on one row, the tabs on a second; wider: one row */}
      <div className="flex flex-wrap items-center gap-x-4 px-4 sm:h-14 sm:flex-nowrap sm:px-6">
        <Link href="/dashboard" className="flex min-h-11 items-center rounded-md">
          <Logo />
        </Link>

        <nav aria-label="Main" className="order-last -mx-1 flex w-full gap-1 pb-2 sm:order-none sm:mx-0 sm:w-auto sm:pb-0">
          {links.map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-md px-3 text-sm font-medium transition-colors",
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-muted-foreground hidden max-w-56 truncate text-sm md:inline" title={user.email}>
            {user.email}
          </span>
          {user.role !== "student" && (
            <span className="bg-secondary text-secondary-foreground rounded-full px-2 py-0.5 text-xs font-semibold capitalize">
              {user.role}
            </span>
          )}
          <DevViewButton />
          <ThemeToggle />
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" size="icon" aria-label="Log out" title="Log out">
              <LogOut aria-hidden />
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
