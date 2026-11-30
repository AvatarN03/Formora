"use client";

import Link from "next/link";

import { useUser } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";

import { ThemeLogo } from "@/components/custom/theme-logo";
import { ThemeToggle } from "@/components/custom/theme-toggle";
import { buttonVariants } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "#workbench", label: "Interactive Workbench" },
  { href: "#why", label: "Why Formora" },
] as const;

export function MarketingHeader() {
  const { isSignedIn } = useUser();

  return (
    <header className="sticky top-0 z-40 border-b border-foreground/25 bg-background/88 backdrop-blur-[14px]">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-3.5 sm:px-6 lg:px-10">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            aria-label="Formora"
            className="flex items-center gap-3 text-lg font-semibold sm:text-xl"
          >
            <span className="relative flex size-8 items-center justify-center">
              <ThemeLogo />
            </span>
            <span className="hidden font-mono text-base font-semibold uppercase tracking-[0.04em] leading-none text-foreground sm:inline sm:text-lg">
              FORMORA
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-foreground"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link
            href={isSignedIn ? "/console" : "/sign-in"}
            className={buttonVariants({ size: "sm" })}
          >
            <span>{isSignedIn ? "Open Console" : "Start building"}</span>
            <ArrowRight className="size-3.5 opacity-70" />
          </Link>
        </div>
      </div>
    </header>
  );
}
