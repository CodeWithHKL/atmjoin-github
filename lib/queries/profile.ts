import type { EducationLevel, Gender } from "@/generated/prisma/enums";
import { requireApplicant } from "@/lib/auth/authz";
import { dateOnlyToString } from "@/lib/clock";
import { prisma } from "@/lib/db";

export interface MyProfile {
  fullName: string;
  icNumber: string;
  dateOfBirth: string;
  gender: Gender;
  citizenMalaysian: boolean;
  education: EducationLevel;
  cgpa: number | null;
  phone: string | null;
  address: string | null;
}

/** The signed-in applicant's own profile, or null before they have saved one. Never another person's. */
export async function getMyProfile(): Promise<MyProfile | null> {
  const applicant = await requireApplicant();
  const row = await prisma.applicantProfile.findUnique({
    where: { id: applicant.profileId ?? "" },
  });
  if (!row) return null;
  return {
    fullName: row.fullName,
    icNumber: row.icNumber,
    dateOfBirth: dateOnlyToString(row.dateOfBirth),
    gender: row.gender,
    citizenMalaysian: row.citizenMalaysian,
    education: row.education,
    cgpa: row.cgpa ? row.cgpa.toNumber() : null,
    phone: row.phone,
    address: row.address,
  };
}
