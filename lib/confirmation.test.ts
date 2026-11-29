import { describe, expect, it } from "vitest";
import { matchesConfirmCode } from "@/lib/confirmation";

describe("matchesConfirmCode", () => {
  it("accepts the code in any case, with surrounding spaces", () => {
    expect(matchesConfirmCode("INT-ARMY-2027-0002", "INT-ARMY-2027-0002")).toBe(true);
    expect(matchesConfirmCode("  int-army-2027-0002 ", "INT-ARMY-2027-0002")).toBe(true);
  });

  it("refuses another intake's code, a partial code and anything that is not text", () => {
    expect(matchesConfirmCode("INT-ARMY-2027-0003", "INT-ARMY-2027-0002")).toBe(false);
    expect(matchesConfirmCode("INT-ARMY-2027", "INT-ARMY-2027-0002")).toBe(false);
    expect(matchesConfirmCode("INTARMY20270002", "INT-ARMY-2027-0002")).toBe(false);
    expect(matchesConfirmCode(undefined, "INT-ARMY-2027-0002")).toBe(false);
    expect(matchesConfirmCode(20270002, "INT-ARMY-2027-0002")).toBe(false);
  });
});
