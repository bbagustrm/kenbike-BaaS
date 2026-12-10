import { customerInvoice } from "@/features/documents/handlers";

/** Invoice PDF (A4) for the buyer; only their own paid orders. `?locale=en` for English. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/orders/[orderNumber]/invoice">,
) {
  const { orderNumber } = await ctx.params;
  return customerInvoice(decodeURIComponent(orderNumber), new URL(request.url).searchParams);
}
