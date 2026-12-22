import { describe, expect, it } from "vitest";
import { homePathFor } from "./home";

describe("homePathFor", () => {
  it("sends staff to their own area and applicants to the home page", () => {
    expect(homePathFor("applicant")).toBe("/applications");
    expect(homePathFor("recruiter")).toBe("/recruiter/intakes");
    expect(homePathFor("super_admin")).toBe("/admin/metrics");
  });
});
