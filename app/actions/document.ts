"use server";

import { z } from "zod";
import { DocumentKind } from "@/generated/prisma/enums";
import { writeAudit } from "@/lib/audit";
import { AuthorizationError, requireApplicant } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import {
  MAX_DOCUMENT_BYTES,
  checkUpload,
  replacesExisting,
  sanitizeFileName,
  sniffContentType,
  type UploadError,
} from "@/lib/documents";
import { newStorageKey, removeFile, saveFile } from "@/lib/storage";

export type DocumentActionResult =
  | { ok: true; documentId: string }
  | { ok: false; error: "invalid" | "forbidden" | "profile_required" | "not_found" }
  | { ok: false; error: "empty" | "too_large" | "unsupported_type" | "too_many" };

const UPLOAD_ERRORS: Record<UploadError, DocumentActionResult> = {
  EMPTY: { ok: false, error: "empty" },
  TOO_LARGE: { ok: false, error: "too_large" },
  UNSUPPORTED_TYPE: { ok: false, error: "unsupported_type" },
  TOO_MANY: { ok: false, error: "too_many" },
};

const kindSchema = z.enum(DocumentKind);
const idSchema = z.string().min(1).max(64);

/**
 * Takes documents out of the applicant's library. A file a submitted application refers to is
 * superseded, not deleted: it stays the record of what was submitted. Returns the rows actually
 * deleted, whose files the caller removes after commit.
 */
async function retireDocuments<T extends { id: string; storagePath: string; _count: { applications: number } }>(
  tx: Pick<typeof prisma, "document">,
  documents: readonly T[],
): Promise<T[]> {
  const kept = documents.filter((document) => document._count.applications > 0);
  const removable = documents.filter((document) => document._count.applications === 0);
  if (kept.length > 0) {
    await tx.document.updateMany({ where: { id: { in: kept.map((document) => document.id) } }, data: { supersededAt: new Date() } });
  }
  if (removable.length > 0) {
    await tx.document.deleteMany({ where: { id: { in: removable.map((document) => document.id) } } });
  }
  return removable;
}

/** Uploads one document from a multipart form: fields `kind` and `file`. */
export async function uploadDocument(formData: FormData): Promise<DocumentActionResult> {
  try {
    const applicant = await requireApplicant();
    const kind = kindSchema.safeParse(formData.get("kind"));
    const file = formData.get("file");
    if (!kind.success || !(file instanceof File)) return { ok: false, error: "invalid" };
    if (!applicant.profileId) return { ok: false, error: "profile_required" };
    const profileId = applicant.profileId;

    // Cheap size check first, so an oversized body is never read into memory.
    if (file.size > MAX_DOCUMENT_BYTES) return UPLOAD_ERRORS.TOO_LARGE;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = sniffContentType(bytes);

    const key = newStorageKey();
    let savedKey: string | null = null;
    let replacedKeys: string[] = [];

    try {
      const documentId = await prisma.$transaction(async (tx): Promise<string | DocumentActionResult> => {
        // Serialises this applicant's uploads so the file cap and replacement can't be raced.
        await tx.$queryRaw`SELECT id FROM "ApplicantProfile" WHERE id = ${profileId} FOR UPDATE`;

        const existing = await tx.document.findMany({
          where: { profileId, supersededAt: null },
          select: { id: true, kind: true, storagePath: true, _count: { select: { applications: true } } },
        });
        const replaced = replacesExisting(kind.data) ? existing.filter((document) => document.kind === kind.data) : [];
        const problem = checkUpload({
          sizeBytes: bytes.length,
          contentType,
          otherDocumentCount: existing.length - replaced.length,
        });
        if (problem) return UPLOAD_ERRORS[problem];

        await saveFile(key, bytes);
        savedKey = key;
        const created = await tx.document.create({
          data: {
            profileId,
            kind: kind.data,
            fileName: sanitizeFileName(file.name),
            storagePath: key,
            contentType: contentType as string,
            sizeBytes: bytes.length,
          },
          select: { id: true },
        });
        const removable = await retireDocuments(tx, replaced);
        replacedKeys = removable.map((document) => document.storagePath);

        await writeAudit(tx, {
          actorId: applicant.id,
          actorRole: "applicant",
          action: replaced.length > 0 ? "document.replace" : "document.upload",
          entityType: "Document",
          entityId: created.id,
          // Names only: the file name, content and path never reach the audit log.
          changedFields: ["kind", "fileName", "contentType", "sizeBytes"],
        });
        return created.id;
      });

      if (typeof documentId !== "string") {
        return documentId;
      }
      // After commit; a failure here only leaves an unreferenced file behind.
      await Promise.all(replacedKeys.map((oldKey) => removeFile(oldKey).catch(() => undefined)));
      return { ok: true, documentId };
    } catch (error) {
      if (savedKey) await removeFile(savedKey).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
    throw error;
  }
}

/** Takes one document out of the applicant's library; applications that were sent with it keep it. */
export async function deleteDocument(documentId: unknown): Promise<DocumentActionResult> {
  try {
    const applicant = await requireApplicant();
    const parsed = idSchema.safeParse(documentId);
    if (!parsed.success) return { ok: false, error: "invalid" };
    if (!applicant.profileId) return { ok: false, error: "not_found" };
    const profileId = applicant.profileId;

    const removedKey = await prisma.$transaction(async (tx): Promise<string | DocumentActionResult> => {
      await tx.$queryRaw`SELECT id FROM "ApplicantProfile" WHERE id = ${profileId} FOR UPDATE`;
      const document = await tx.document.findFirst({
        where: { id: parsed.data, profileId, supersededAt: null },
        select: { id: true, kind: true, storagePath: true, _count: { select: { applications: true } } },
      });
      if (!document) return { ok: false, error: "not_found" };

      const removable = await retireDocuments(tx, [document]);
      await writeAudit(tx, {
        actorId: applicant.id,
        actorRole: "applicant",
        action: "document.delete",
        entityType: "Document",
        entityId: document.id,
      });
      return removable.length > 0 ? document.storagePath : "";
    });

    if (typeof removedKey !== "string") return removedKey;
    if (removedKey !== "") await removeFile(removedKey).catch(() => undefined);
    return { ok: true, documentId: parsed.data };
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
    throw error;
  }
}
