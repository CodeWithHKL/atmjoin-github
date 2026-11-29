import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { messages } from "@/lib/messages/en";

export const metadata: Metadata = { title: "Sign up | ATM Join" };

export default function SignupPage() {
  return (
    <AuthShell title={messages.auth.signupTitle} intro={messages.auth.signupIntro}>
      <SignupForm />
    </AuthShell>
  );
}
