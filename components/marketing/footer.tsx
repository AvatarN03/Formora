import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ThemeLogo } from "@/components/custom/theme-logo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-primary bg-primary text-neutral-950 pt-14 overflow-hidden">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-10">
        {/* Top Editorial Grid */}
        <div className="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-6 space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="relative flex size-8 items-center justify-center rounded-lg bg-background/95 p-1 shadow-2xs">
                <ThemeLogo className="size-6" />
              </span>
              <span className="font-mono text-sm font-bold uppercase tracking-[0.06em] text-neutral-950">
                FORMORA
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-neutral-950/80">
              Effortless drag-and-drop form composition for modern teams.
              Designed for clarity, speed, and thoughtful data collection.
            </p>
          </div>

          {/* Product Links */}
          <div className="lg:col-span-3 space-y-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-950/65">
              Workspace
            </p>
            <ul className="space-y-2 text-xs font-medium text-neutral-950/80">
              <li>
                <a
                  href="#workbench"
                  className="hover:text-neutral-950 hover:underline underline-offset-4 transition-colors"
                >
                  Interactive Workbench
                </a>
              </li>
              <li>
                <a
                  href="#principles"
                  className="hover:text-neutral-950 hover:underline underline-offset-4 transition-colors"
                >
                  Design Principles
                </a>
              </li>
              <li>
                <Link
                  href="/console"
                  className="hover:text-neutral-950 hover:underline underline-offset-4 transition-colors"
                >
                  Open Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Account & Source Links */}
          <div className="lg:col-span-3 space-y-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-950/65">
              Access &amp; Source
            </p>
            <ul className="space-y-2 text-xs font-medium text-neutral-950/80">
              <li>
                <Link
                  href="/sign-in"
                  className="hover:text-neutral-950 hover:underline underline-offset-4 transition-colors"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-up"
                  className="hover:text-neutral-950 hover:underline underline-offset-4 transition-colors"
                >
                  Create Account
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/AvatarN03/Formora"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-neutral-950 hover:underline underline-offset-4 transition-colors"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="size-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Meta Row */}
        <div className="flex flex-col gap-2 border-t border-neutral-950/15 py-5 font-mono text-[11px] text-neutral-950/75 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Formora. All rights reserved.</span>
          <span className="uppercase tracking-[0.12em]">
            Swiss Editorial Form Studio
          </span>
        </div>

        {/* Oversized Bottom Display Typography */}
        <div aria-hidden="true" className="select-none pt-2">
          <p className="w-full text-center font-sans text-[clamp(4.25rem,18.5vw,15rem)] font-bold uppercase leading-[0.82] tracking-[-0.06em] text-neutral-950/15">
            FORMORA
          </p>
        </div>
      </div>
    </footer>
  );
}
