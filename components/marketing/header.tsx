"use client";

import { useState } from "react";
import Link from "next/link";

import { useUser } from "@clerk/nextjs";
import { ArrowRight, Menu } from "lucide-react";

import { ThemeLogo } from "@/components/custom/theme-logo";
import { ThemeToggle } from "@/components/custom/theme-toggle";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV_LINKS = [
  { href: "#workbench", label: "Interactive Workbench" },
  { href: "#why", label: "Why Formora" },
] as const;

export function MarketingHeader() {
  const { isSignedIn } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-foreground/25 bg-background/88 backdrop-blur-[14px]">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-3.5 sm:px-6 lg:px-10">
        <div className="flex items-center gap-3">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="hidden md:inline-flex"
                  aria-label="Open navigation menu"
                />
              }
            >
              <Menu className="size-4" />
            </SheetTrigger>

            <SheetContent side="left" className="w-72 sm:max-w-xs border-r border-border bg-background text-foreground">
              <SheetHeader className="border-b border-border/60 pb-4">
                <SheetTitle className="flex items-center gap-3">
                  <span className="relative flex size-7 items-center justify-center">
                    <ThemeLogo className="size-7" />
                  </span>
                  <span className="font-mono text-sm font-semibold uppercase tracking-[0.04em] text-foreground">
                    FORMORA
                  </span>
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">
                  Drag-and-drop form builder
                </SheetDescription>
              </SheetHeader>

              <nav aria-label="Primary navigation" className="flex flex-col gap-1 p-4">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>

              <SheetFooter className="border-t border-border/60">
                <Link
                  href={isSignedIn ? "/console" : "/sign-in"}
                  onClick={() => setSidebarOpen(false)}
                  className={buttonVariants({ size: "sm", className: "w-full justify-between" })}
                >
                  <span>{isSignedIn ? "Open Console" : "Start building"}</span>
                  <ArrowRight className="size-3.5 opacity-70" />
                </Link>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Link href="/" className="flex items-center gap-3 text-lg font-semibold sm:text-xl">
            <span className="relative flex size-8 items-center justify-center">
              <ThemeLogo />
            </span>
            <span className="font-mono text-base font-semibold uppercase tracking-[0.04em] leading-none text-foreground sm:text-lg">
              FORMORA
            </span>
          </Link>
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
