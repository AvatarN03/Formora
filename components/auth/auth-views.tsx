"use client";

import { Suspense } from "react";

import { SignIn, SignUp } from "@clerk/nextjs";

import { useAuthAppearance } from "@/lib/auth-appearance";

/** Client wrapper for Clerk's SignIn component with app appearance. */
export function SignInView() {
  const appearance = useAuthAppearance();

  return (
    <Suspense>
      <SignIn fallbackRedirectUrl="/console" appearance={appearance} />
    </Suspense>
  );
}

/** Client wrapper for Clerk's SignUp component with app appearance. */
export function SignUpView() {
  const appearance = useAuthAppearance();

  return (
    <Suspense>
      <SignUp fallbackRedirectUrl="/console" appearance={appearance} />
    </Suspense>
  );
}
