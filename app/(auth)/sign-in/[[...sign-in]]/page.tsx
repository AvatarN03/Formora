"use client";

import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";
import { useAuthAppearance } from "@/lib/auth-appearance";

export default function SignInPage() {
  const appearance = useAuthAppearance();

  return (
    <Suspense>
      <SignIn
        fallbackRedirectUrl="/console"
        forceRedirectUrl="/console"
        appearance={appearance}
      />
    </Suspense>
  );
}
