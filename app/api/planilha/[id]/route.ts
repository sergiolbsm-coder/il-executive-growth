import { exportProgramSheet } from "@/domains/offers/sheet-service";
import { getCurrentUser, toContext } from "@/lib/auth/session";
import { ForbiddenError } from "@/lib/authorization";
import { ValidationError } from "@/lib/errors";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return new Response("Entre no sistema para baixar.", { status: 401 });
  const { id } = await params;
  try {
    const { filename, data } = await exportProgramSheet(toContext(user), id);
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof ForbiddenError) return new Response("Acesso negado.", { status: 403 });
    if (e instanceof ValidationError) return new Response(e.message, { status: 400 });
    throw e;
  }
}
