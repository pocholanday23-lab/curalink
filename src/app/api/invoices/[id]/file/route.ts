import { canViewInvoicesOf } from "@/lib/client-account";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const invoice = await prisma.uploadedInvoice.findUnique({
    where: { id },
    select: { clientId: true, fileData: true, fileName: true },
  });
  // Same answer for "missing" and "not yours", so ids can't be probed.
  if (!invoice || !(await canViewInvoicesOf(invoice.clientId))) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(invoice.fileData), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(invoice.fileName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
