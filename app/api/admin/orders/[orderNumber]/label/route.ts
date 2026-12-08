import { adminLabel } from "@/features/documents/handlers";

/** Thermal shipping label PDF, admin. Size: `?size=100x150|100x100|80|58` or `?w=&h=` (mm). */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/admin/orders/[orderNumber]/label">,
) {
  const { orderNumber } = await ctx.params;
  return adminLabel(decodeURIComponent(orderNumber), new URL(request.url).searchParams);
}
