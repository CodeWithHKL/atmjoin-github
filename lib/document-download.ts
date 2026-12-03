import { Readable } from "node:stream";
import { writeAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { dispositionFor } from "@/lib/documents";
import { fileExists, openFile } from "@/lib/storage";

/**
 * Who may open a document: the applicant who owns it, and recruiters of a branch whose intake
 * received it with an application (including a file the applicant has since replaced). A file
 * uploaded after applying is not part of any application, so recruiters cannot open it. Super
 * admins may open any file sent with an application in any branch (owner's decision 2026-12-03),
 * under the same rule. Every staff view is audited.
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
      profile: { select: { userId: true } },
    },
  });
  if (!document) return notFound();

  let viewedBy: "owner" | "recruiter" | "super_admin";
  if (user.role === "applicant" && document.profile.userId === user.id) {
    viewedBy = "owner";
  } else if (user.role === "recruiter" && user.branch) {
    const submitted = await prisma.applicationDocument.findFirst({
      where: { documentId: document.id, application: { intake: { branch: user.branch } } },
      select: { id: true },
    });
    if (!submitted) return notFound();
    viewedBy = "recruiter";
  } else if (user.role === "super_admin") {
    const submitted = await prisma.applicationDocument.findFirst({
      where: { documentId: document.id },
      select: { id: true },
    });
    if (!submitted) return notFound();
    viewedBy = "super_admin";
  } else {
    return notFound();
  }

  if (!(await fileExists(document.storagePath))) return notFound();

  // Staff views of someone else's document are recorded before any byte is sent.
  if (viewedBy !== "owner") {
    // A const keeps the narrowed role inside the callback
    const actorRole = viewedBy;
    await prisma.$transaction((tx) =>
      writeAudit(tx, {
        actorId: user.id,
        actorRole,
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
