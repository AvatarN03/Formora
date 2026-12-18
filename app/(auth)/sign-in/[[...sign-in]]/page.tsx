import { SignInView } from "@/components/auth/auth-views";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function SignInPage() {
  return <SignInView />;
}
