import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";

import { AuthLayoutShell } from "@/components/auth/auth-layout-shell";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <AuthLayoutShell>{children}</AuthLayoutShell>
    </ClerkProvider>
  );
}
