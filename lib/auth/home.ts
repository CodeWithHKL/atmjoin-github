import type { Role } from "@/generated/prisma/enums";

/** Where each role lands after logging in: staff go straight to their own area, applicants to the home page. */
export function homePathFor(role: Role): string {
  switch (role) {
    case "applicant":
      return "/";
    case "recruiter":
      return "/recruiter/intakes";
    case "super_admin":
      return "/admin/metrics";
    default: {
      const unhandled: never = role;
      throw new Error(`No home page for role ${String(unhandled)}`);
    }
  }
}
