import type { Role } from "@/generated/prisma/enums";

/** Landing page for each role after login. */
export function homePathFor(role: Role): string {
  switch (role) {
    case "applicant":
      return "/applications";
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
