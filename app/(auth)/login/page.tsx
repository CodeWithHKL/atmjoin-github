import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { messages } from "@/lib/messages/en";

export const metadata: Metadata = { title: "Log in | ATM Join" };

export default function LoginPage() {
  return (
    <AuthShell title={messages.auth.loginTitle} intro={messages.auth.loginIntro}>
      <LoginForm />
    </AuthShell>
  );
}
