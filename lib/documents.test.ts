import { describe, expect, it } from "vitest";
import {
  MAX_DOCUMENTS_PER_APPLICANT,
  MAX_DOCUMENT_BYTES,
  checkUpload,
  dispositionFor,
  documentsLocked,
  lockCovers,
  missingDocumentKinds,
  replacesExisting,
  sanitizeFileName,
  sniffContentType,
} from "@/lib/documents";

const bytes = (...values: number[]) => Uint8Array.from(values);

describe("sniffContentType", () => {
  it("recognises PDF, JPEG and PNG by their first bytes", () => {
    expect(sniffContentType(bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31))).toBe("application/pdf");
    expect(sniffContentType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffContentType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00))).toBe("image/png");
  });
  it("refuses everything else, however the file is named", () => {
    expect(sniffContentType(new TextEncoder().encode("<html><script>alert(1)</script>"))).toBeNull();
    expect(sniffContentType(bytes(0x4d, 0x5a, 0x90, 0x00))).toBeNull(); // Windows executable
    expect(sniffContentType(bytes(0x47, 0x49, 0x46, 0x38))).toBeNull(); // GIF
    expect(sniffContentType(bytes())).toBeNull();
    expect(sniffContentType(bytes(0x25, 0x50, 0x44))).toBeNull(); // truncated PDF signature
  });
});

describe("sanitizeFileName", () => {
  it("drops paths, control characters and quotes", () => {
    expect(sanitizeFileName("..\\..\\windows\\evil.pdf")).toBe("evil.pdf");
    expect(sanitizeFileName("/etc/passwd")).toBe("passwd");
    expect(sanitizeFileName('a"b\r\nc<d>.png')).toBe("abcd.png");
  });
  it("falls back to a default and limits length", () => {
    expect(sanitizeFileName("")).toBe("document");
    expect(sanitizeFileName("///")).toBe("document");
    expect(sanitizeFileName(`${"x".repeat(300)}.pdf`).length).toBeLessThanOrEqual(120);
  });
});

describe("required documents", () => {
  it("lists what is missing for every track", () => {
    for (const track of ["OFFICER", "ENLISTMENT", "SPECIALIST"] as const) {
      expect(missingDocumentKinds(track, [])).toEqual(["IC_COPY", "ACADEMIC_CERTIFICATE", "PHOTO"]);
      expect(missingDocumentKinds(track, ["IC_COPY", "PHOTO", "OTHER"])).toEqual(["ACADEMIC_CERTIFICATE"]);
      expect(missingDocumentKinds(track, ["IC_COPY", "ACADEMIC_CERTIFICATE", "PHOTO"])).toEqual([]);
    }
  });
  it("replaces required kinds but lets OTHER repeat", () => {
    expect(replacesExisting("IC_COPY")).toBe(true);
    expect(replacesExisting("OTHER")).toBe(false);
  });
});

describe("checkUpload", () => {
  const ok = { sizeBytes: 1000, contentType: "image/png" as const, otherDocumentCount: 0, replacingExisting: false, locked: false };

  it("accepts a normal file", () => {
    expect(checkUpload(ok)).toBeNull();
    expect(checkUpload({ ...ok, sizeBytes: MAX_DOCUMENT_BYTES })).toBeNull();
  });
  it("rejects empty, oversized and unsupported files", () => {
    expect(checkUpload({ ...ok, sizeBytes: 0 })).toBe("EMPTY");
    expect(checkUpload({ ...ok, sizeBytes: MAX_DOCUMENT_BYTES + 1 })).toBe("TOO_LARGE");
    expect(checkUpload({ ...ok, contentType: null })).toBe("UNSUPPORTED_TYPE");
  });
  it("caps the number of files", () => {
    expect(checkUpload({ ...ok, otherDocumentCount: MAX_DOCUMENTS_PER_APPLICANT })).toBe("TOO_MANY");
    expect(checkUpload({ ...ok, otherDocumentCount: MAX_DOCUMENTS_PER_APPLICANT - 1 })).toBeNull();
  });
  it("blocks replacing verified evidence but still allows adding new documents", () => {
    expect(checkUpload({ ...ok, locked: true, replacingExisting: true })).toBe("LOCKED");
    expect(checkUpload({ ...ok, locked: true, replacingExisting: false })).toBeNull();
  });
});

describe("documentsLocked", () => {
  it("locks once a live application has passed Verification", () => {
    expect(documentsLocked([])).toBe(false);
    expect(documentsLocked([{ status: "IN_PROGRESS", verificationFinalized: false }])).toBe(false);
    expect(documentsLocked([{ status: "IN_PROGRESS", verificationFinalized: true }])).toBe(true);
    expect(documentsLocked([{ status: "SELECTED", verificationFinalized: true }])).toBe(true);
  });
  it("ignores rejected and withdrawn applications", () => {
    expect(documentsLocked([{ status: "REJECTED", verificationFinalized: true }])).toBe(false);
    expect(documentsLocked([{ status: "WITHDRAWN", verificationFinalized: true }])).toBe(false);
  });
});

describe("dispositionFor", () => {
  it("shows images inline and downloads PDFs", () => {
    expect(dispositionFor("image/png")).toBe("inline");
    expect(dispositionFor("application/pdf")).toBe("attachment");
  });
});

describe("lockCovers", () => {
  it("covers the core and other documents but not catalogue documents", () => {
    expect(lockCovers("IC_COPY")).toBe(true);
    expect(lockCovers("OTHER")).toBe(true);
    expect(lockCovers("SPM_CERTIFICATE")).toBe(false);
    expect(lockCovers("BIRTH_CERTIFICATE")).toBe(false);
  });
});
