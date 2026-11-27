"use client";

import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { useAuthAppearance } from "@/lib/auth-appearance";

export default function SignUpPage() {
  const appearance = useAuthAppearance();

  return (
    <Suspense>
      <SignUp
        fallbackRedirectUrl="/console"
        forceRedirectUrl="/console"
        appearance={appearance}
      />
    </Suspense>
  );
}
