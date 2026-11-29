import { describe, expect, it } from "vitest";
import { groupConfirmNumber, matchesConfirmCode, matchesConfirmNumber, newConfirmNumber } from "@/lib/confirmation";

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

describe("confirm numbers", () => {
  it("makes six digits, keeping leading zeros", () => {
    expect(newConfirmNumber(() => 0.004821)).toBe("004821");
    expect(newConfirmNumber(() => 0.9999999)).toBe("999999");
    expect(newConfirmNumber()).toMatch(/^\d{6}$/);
  });

  it("shows them in two groups and accepts them typed with or without spaces", () => {
    expect(groupConfirmNumber("482913")).toBe("482 913");
    expect(matchesConfirmNumber("482913", "482913")).toBe(true);
    expect(matchesConfirmNumber(" 482 913 ", "482913")).toBe(true);
    expect(matchesConfirmNumber("482 91", "482913")).toBe(false);
    expect(matchesConfirmNumber("482914", "482913")).toBe(false);
  });
});
