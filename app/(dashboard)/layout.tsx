import { ClerkProvider } from "@clerk/nextjs";
import { auth, currentUser } from "@clerk/nextjs/server";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";

import { NO_INDEX_ROBOTS } from "@/lib/metadata";

import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  robots: NO_INDEX_ROBOTS,
};

export default async function DashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { userId, redirectToSignIn } = await auth();
  if (!userId) {
    return redirectToSignIn();
  }

  const user = await currentUser();
  if (!user) {
    return redirectToSignIn();
  }

  const name =
    user.fullName ??
    user.firstName ??
    user.username ??
    user.primaryEmailAddress?.emailAddress ??
    "User";

  return (
    <ClerkProvider>
      <div className="min-h-screen bg-background text-foreground">
        <DashboardHeader name={name} email={user.primaryEmailAddress?.emailAddress} />
        {children}
      </div>
    </ClerkProvider>
  );
}
