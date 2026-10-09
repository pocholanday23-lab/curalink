import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getIssuedContractData } from "@/lib/contract";
import { renderContractPdf } from "@/components/contract-pdf";

/** The issued contract as the exact PDF that gets emailed. Admin only. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const { id } = await params;
  const [data, contract] = await Promise.all([
    getIssuedContractData(id),
    prisma.employeeContract.findUnique({ where: { id }, select: { fileName: true } }),
  ]);
  if (!data || !contract) {
    return new Response("Not found", { status: 404 });
  }

  const pdf = await renderContractPdf(data);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${contract.fileName.replace(/"/g, "")}"`,
      "Cache-Control": "private, max-age=0, no-cache",
    },
  });
}
