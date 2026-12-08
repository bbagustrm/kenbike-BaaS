import { customerInvoice } from "@/features/documents/handlers";

/** Invoice PDF (A4) for the buyer; only their own paid orders. */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/orders/[orderNumber]/invoice">,
) {
  const { orderNumber } = await ctx.params;
  return customerInvoice(decodeURIComponent(orderNumber));
}
