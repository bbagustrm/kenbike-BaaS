import { adminInvoice } from "@/features/documents/handlers";

/** Invoice PDF (A4), admin. `?locale=en` for English. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/admin/orders/[orderNumber]/invoice">,
) {
  const { orderNumber } = await ctx.params;
  return adminInvoice(decodeURIComponent(orderNumber), new URL(request.url).searchParams);
}
