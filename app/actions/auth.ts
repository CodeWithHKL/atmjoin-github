"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { loginSchema } from "@/lib/validation/auth";

export type LoginResult = { ok: false; error: "invalid" | "credentials" };

// A wrong password, an unknown email, a deactivated account and a rate-limited email all give the same answer,
// so the form never reveals which accounts exist.
export async function logIn(formData: FormData): Promise<LoginResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { ok: false, error: "invalid" };

  try {
    await signIn("credentials", { ...parsed.data, redirect: false });
  } catch (error) {
    if (error instanceof AuthError) return { ok: false, error: "credentials" };
    throw error;
  }
  // Role dashboards do not exist yet, so everyone lands on the home page.
  redirect("/");
}

export async function logOut(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
