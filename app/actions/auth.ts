"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { homePathFor } from "@/lib/auth/home";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validation/auth";

export type LoginResult = { ok: false; error: "invalid" | "credentials" };

// A wrong password, an unknown email, a deactivated account and a rate-limited email all give the same answer,
// so the form never reveals which accounts exist.
export async function logIn(formData: FormData): Promise<LoginResult> {
  return signInAndRedirect(formData, false);
}

/** Logs in a new account and opens the profile page, which must be completed before applying. */
export async function logInAfterSignup(formData: FormData): Promise<LoginResult> {
  return signInAndRedirect(formData, true);
}

async function signInAndRedirect(formData: FormData, newAccount: boolean): Promise<LoginResult> {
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
  if (newAccount) redirect("/profile");
  // Staff land in their own area, applicants on their applications
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { role: true } });
  redirect(user ? homePathFor(user.role) : "/");
}

export async function logOut(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
