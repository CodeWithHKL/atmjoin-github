import { DocumentKind, type Track } from "@/generated/prisma/enums";
import { DOCUMENT_ITEM_KIND } from "@/lib/requirements";

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
/** Total files one applicant may hold in their library (superseded files don't count). Core 3 + catalogue 6 + room for others. */
export const MAX_DOCUMENTS_PER_APPLICANT = 15;

/** Kinds asked for only by intakes that list them as a requirement, in catalogue order. */
export const CATALOGUE_DOCUMENT_KINDS: readonly DocumentKind[] = Object.values(DOCUMENT_ITEM_KIND);

/**
 * The verified-evidence lock covers the documents recruiters read live from the profile (core kinds
 * and "other"). Catalogue documents are copied onto each application when it is submitted, so
 * replacing one never changes what a recruiter has already seen.
 */
export function lockCovers(kind: DocumentKind): boolean {
  return !CATALOGUE_DOCUMENT_KINDS.includes(kind);
}

export type AllowedContentType = "application/pdf" | "image/jpeg" | "image/png";

/**
 * The type is decided from the file's own first bytes, never from the browser's claim or
 * the file name, so a renamed executable or HTML file is refused.
 */
export function sniffContentType(bytes: Uint8Array): AllowedContentType | null {
  const startsWith = (signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // %PDF-
  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  return null;
}

/** Strips any path, control characters and quotes; limits length. For display and download names only. */
export function sanitizeFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f"<>:|?*]/g, "").trim();
  const trimmed = cleaned.length > 120 ? cleaned.slice(-120) : cleaned;
  return trimmed.length > 0 ? trimmed : "document";
}

function assertNever(value: never): never {
  throw new Error(`Unhandled track: ${String(value)}`);
}

/** PROPOSED: every track needs an IC copy, the qualifying certificate and a photo. Checked at Verification, not at apply. */
export function requiredDocumentKinds(track: Track): readonly DocumentKind[] {
  switch (track) {
    case "OFFICER":
    case "ENLISTMENT":
    case "SPECIALIST":
      return [DocumentKind.IC_COPY, DocumentKind.ACADEMIC_CERTIFICATE, DocumentKind.PHOTO];
    default:
      return assertNever(track);
  }
}

export function missingDocumentKinds(track: Track, uploaded: readonly DocumentKind[]): DocumentKind[] {
  return requiredDocumentKinds(track).filter((kind) => !uploaded.includes(kind));
}

/** One file per required kind (a new upload replaces it); OTHER may repeat. */
export function replacesExisting(kind: DocumentKind): boolean {
  return kind !== DocumentKind.OTHER;
}

export type UploadError = "EMPTY" | "TOO_LARGE" | "UNSUPPORTED_TYPE" | "TOO_MANY" | "LOCKED";

export function checkUpload(input: {
  sizeBytes: number;
  contentType: AllowedContentType | null;
  /** Documents the applicant holds now, not counting the one this upload would replace. */
  otherDocumentCount: number;
  replacingExisting: boolean;
  locked: boolean;
}): UploadError | null {
  if (input.sizeBytes <= 0) return "EMPTY";
  if (input.sizeBytes > MAX_DOCUMENT_BYTES) return "TOO_LARGE";
  if (input.contentType === null) return "UNSUPPORTED_TYPE";
  // Replacing evidence that was already verified is locked; adding something new is not.
  if (input.locked && input.replacingExisting) return "LOCKED";
  if (input.otherDocumentCount >= MAX_DOCUMENTS_PER_APPLICANT) return "TOO_MANY";
  return null;
}

/**
 * Existing documents are evidence once any live application has passed Verification:
 * they can then no longer be replaced or deleted.
 */
export function documentsLocked(
  applications: readonly { status: "IN_PROGRESS" | "SELECTED" | "WAITLISTED" | "REJECTED" | "WITHDRAWN"; verificationFinalized: boolean }[],
): boolean {
  return applications.some(
    (application) =>
      application.verificationFinalized &&
      (application.status === "IN_PROGRESS" || application.status === "WAITLISTED" || application.status === "SELECTED"),
  );
}

/** Opens inline only for images; PDFs download, so a PDF's scripts never run in our origin. */
export function dispositionFor(contentType: string): "inline" | "attachment" {
  return contentType === "application/pdf" ? "attachment" : "inline";
}
