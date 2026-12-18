import { ClerkProvider } from "@clerk/nextjs";

import { AuthLayoutShell } from "@/components/auth/auth-layout-shell";

import { NO_INDEX_ROBOTS } from "@/lib/metadata";

import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  robots: NO_INDEX_ROBOTS,
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <AuthLayoutShell>{children}</AuthLayoutShell>
    </ClerkProvider>
  );
}
