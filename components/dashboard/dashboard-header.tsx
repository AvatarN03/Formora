"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { UserButton } from "@clerk/nextjs";

import { ThemeLogo } from "@/components/custom/theme-logo";
import { ThemeToggle } from "@/components/custom/theme-toggle";

interface DashboardHeaderProps {
  name: string;
  email?: string;
}

export function DashboardHeader({ name, email }: DashboardHeaderProps) {
  const pathname = usePathname();

  // The builder route renders its own unified sticky studio header.
  if (pathname && /^\/builder\/[^/]+$/.test(pathname)) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/88 backdrop-blur-[14px]">
      <div className="mx-auto flex min-h-16 max-w-[96rem] items-center justify-between px-5 py-3 sm:px-6 lg:px-10">
        <div className="flex items-center gap-4">
          <Link href="/console" aria-label="Go to console" className="flex items-center gap-3">
            <span className="relative flex size-8 items-center justify-center">
              <ThemeLogo />
            </span>
            <span className="font-mono text-base font-semibold uppercase tracking-[0.04em] text-foreground">
              FORMORA
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />

          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold leading-tight text-foreground">{name}</p>
            {email && (
              <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-muted-foreground">{email}</p>
            )}
          </div>

          <UserButton
            appearance={{
              elements: {
                avatarBox: "size-8 rounded-full border border-border/60",
              },
            }}
          />
        </div>
      </div>
    </header>
  );
}
