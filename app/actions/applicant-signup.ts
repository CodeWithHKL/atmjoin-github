"use server";

import bcrypt from "bcryptjs";
import { BCRYPT_ROUNDS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { applicantSignupSchema } from "@/lib/validation/auth";

export type SignupResult = { ok: true } | { ok: false; error: "invalid" | "mismatch" | "email_taken" };

export async function signUpApplicant(formData: FormData): Promise<SignupResult> {
  const parsed = applicantSignupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    // A mismatch is the one failure the form can explain to the person without revealing anything
    const mismatch = parsed.error.issues.every((issue) => issue.path[0] === "confirmPassword");
    return { ok: false, error: mismatch ? "mismatch" : "invalid" };
  }

  const { email, password } = parsed.data;
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { email, passwordHash, role: "applicant" } });
      await writeAudit(tx, {
        actorId: user.id,
        actorRole: "applicant",
        action: "applicant.signup",
        entityType: "User",
        entityId: user.id,
        changedFields: ["email", "passwordHash", "role"],
      });
    });
  } catch (error) {
    // P2002 = unique constraint violation on email.
    if (isUniqueViolation(error)) {
      return { ok: false, error: "email_taken" };
    }
    throw error;
  }
  return { ok: true };
}
