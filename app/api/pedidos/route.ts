import { withApi } from "@/lib/api";
import { requireRole } from "@/lib/auth-guard";
import { getPedidos } from "@/lib/data";

export async function GET() {
  return withApi(async () => {
    await requireRole();
    return getPedidos();
  });
}
