import { ClerkProvider } from "@clerk/nextjs";
import { auth, currentUser } from "@clerk/nextjs/server";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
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
