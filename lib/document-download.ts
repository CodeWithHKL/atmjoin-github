import { Readable } from "node:stream";
import { writeAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { dispositionFor } from "@/lib/documents";
import { fileExists, openFile } from "@/lib/storage";

/**
 * Who may open a document: the applicant who owns it, and recruiters of a branch the
 * applicant has applied to. Super admins are deliberately not included: an IC copy is as
 * sensitive as the IC number, which they only get through an audited reveal.
 * Unauthorised and missing documents look identical (404), so ids can't be probed.
 */
export async function serveDocument(documentId: string): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return new Response("Sign in required", { status: 401 });

  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      id: true,
      fileName: true,
      storagePath: true,
      contentType: true,
      sizeBytes: true,
      profile: { select: { id: true, userId: true } },
    },
  });
  if (!document) return notFound();

  let viewedBy: "owner" | "recruiter";
  if (user.role === "applicant" && document.profile.userId === user.id) {
    viewedBy = "owner";
  } else if (user.role === "recruiter" && user.branch) {
    const applied = await prisma.application.findFirst({
      where: { applicantId: document.profile.id, intake: { branch: user.branch } },
      select: { id: true },
    });
    if (!applied) return notFound();
    viewedBy = "recruiter";
  } else {
    return notFound();
  }

  if (!(await fileExists(document.storagePath))) return notFound();

  // Staff views of someone else's document are recorded before any byte is sent.
  if (viewedBy === "recruiter") {
    await prisma.$transaction((tx) =>
      writeAudit(tx, {
        actorId: user.id,
        actorRole: "recruiter",
        action: "document.view",
        entityType: "Document",
        entityId: document.id,
      }),
    );
  }

  const asciiName = document.fileName.replace(/[^\x20-\x7e]/g, "_");
  const body = Readable.toWeb(openFile(document.storagePath)) as ReadableStream;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": document.contentType,
      "Content-Length": String(document.sizeBytes),
      "Content-Disposition": `${dispositionFor(document.contentType)}; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(document.fileName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}

function notFound(): Response {
  return new Response("Not found", { status: 404 });
}
