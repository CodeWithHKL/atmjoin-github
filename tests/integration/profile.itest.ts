import { beforeEach, describe, expect, it } from "vitest";
import { saveApplicantProfile } from "@/app/actions/profile";
import { prisma } from "@/lib/db";
import { getMyProfile } from "@/lib/queries/profile";
import { createApplicant, createRecruiter, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

const profileInput = (overrides: Record<string, unknown> = {}) => ({
  fullName: "Test Person",
  icNumber: "030615-10-1234",
  dateOfBirth: "2003-06-15",
  gender: "FEMALE",
  citizenMalaysian: true,
  education: "DEGREE",
  cgpa: 3.4,
  phone: "012-3456789",
  address: "1 Jalan Contoh",
  ...overrides,
});

async function applicantWithoutProfile(tag: string) {
  return prisma.user.create({
    data: { email: `${tag}@test.local`, passwordHash: "x", role: "applicant" },
  });
}

describe("applicant profile", () => {
  it("creates a profile, reads it back, and audits field names without values", async () => {
    const user = await applicantWithoutProfile("new");
    signInAs(user.id);
    expect(await getMyProfile()).toBeNull();

    expect(await saveApplicantProfile(profileInput())).toEqual({ ok: true });
    expect(await getMyProfile()).toMatchObject({
      fullName: "Test Person",
      icNumber: "030615101234",
      dateOfBirth: "2003-06-15",
      gender: "FEMALE",
      cgpa: 3.4,
    });

    const entry = await prisma.auditLog.findFirstOrThrow({ where: { action: "profile.create" } });
    const visible = { changedFields: entry.changedFields, remark: entry.remark };
    expect(entry.changedFields).toContain("icNumber");
    for (const secret of ["030615", "012-3456789", "Jalan Contoh", "Test Person"]) {
      expect(JSON.stringify(visible)).not.toContain(secret);
    }
  });

  it("updates in place and audits only the changed fields", async () => {
    const user = await applicantWithoutProfile("edit");
    signInAs(user.id);
    await saveApplicantProfile(profileInput());
    expect(await saveApplicantProfile(profileInput({ phone: "019-0000000" }))).toEqual({
      ok: true,
    });
    const entry = await prisma.auditLog.findFirstOrThrow({ where: { action: "profile.update" } });
    expect(entry.changedFields).toEqual(["phone"]);
  });

  it("names the invalid fields, never their values", async () => {
    const user = await applicantWithoutProfile("bad");
    signInAs(user.id);
    const result = await saveApplicantProfile(
      profileInput({ icNumber: "123", education: "DEGREE", cgpa: null }),
    );
    expect(result).toMatchObject({ ok: false, error: "invalid" });
    if (result.ok || result.error !== "invalid") return;
    expect(result.fields.sort()).toEqual(["cgpa", "icNumber"]);
  });

  it("refuses an IC number that another applicant already holds", async () => {
    const first = await applicantWithoutProfile("first");
    signInAs(first.id);
    await saveApplicantProfile(profileInput());
    const second = await applicantWithoutProfile("second");
    signInAs(second.id);
    expect(await saveApplicantProfile(profileInput())).toEqual({ ok: false, error: "ic_taken" });
  });

  it("is only for the signed-in applicant", async () => {
    const recruiter = await createRecruiter("ARMY");
    for (const outsider of [null, recruiter.id]) {
      signInAs(outsider);
      expect(await saveApplicantProfile(profileInput())).toEqual({ ok: false, error: "forbidden" });
    }
  });

  it("only ever returns the caller's own profile", async () => {
    const other = await createApplicant("other");
    const me = await applicantWithoutProfile("me");
    signInAs(me.id);
    expect(await getMyProfile()).toBeNull();
    signInAs(other.id);
    expect(await getMyProfile()).toMatchObject({ fullName: "Applicant other" });
  });
});
