import { serveDocument } from "@/lib/document-download";

// File streaming is one of the two places Route Handlers are allowed (the other is auth).
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await context.params;
  return serveDocument(id);
}
