import "server-only";

import { getTranslations } from "next-intl/server";

import { getAdminOrder } from "@/features/admin/orders/queries";
import { getMyOrder } from "@/features/orders/queries";
import { isLocale, type Locale, routing } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth/session";
import { errorMessage, log } from "@/lib/log";
import { rateLimit } from "@/lib/rate-limit";
import { serverError } from "@/lib/server-error";

import {
  canDownloadInvoice,
  canDownloadLabel,
  documentFileName,
  type DocumentOrder,
  fromAdminOrder,
  fromCustomerOrder,
} from "./data";
import { parseLabelSize } from "./label-size";
import { pdfResponse, renderInvoicePdf, renderLabelPdf } from "./render";

const notFound = () => Response.json({ error: "Tidak ditemukan" }, { status: 404 });

/** Sign-in and rate limit; `admin` requires admin (else 404, like admin pages). */
async function authorize(admin: boolean) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  if (admin && user.role !== "admin") return notFound();
  if (!(await rateLimit("documents", user.id))) {
    return Response.json({ error: await serverError("rateLimited") }, { status: 429 });
  }
  return user;
}

async function render(kind: "Invoice" | "Resi", orderNumber: string, make: () => Promise<Buffer>) {
  try {
    return pdfResponse(await make(), documentFileName(kind, orderNumber));
  } catch (error) {
    log("error", "documents.render_failed", { kind, orderNumber, message: errorMessage(error) });
    return Response.json({ error: "Gagal membuat PDF. Coba lagi." }, { status: 500 });
  }
}

/** Route Handlers have no page language, so the button sends it: `?locale=en`. */
function invoiceLocale(params: URLSearchParams): Locale {
  const value = params.get("locale");
  return isLocale(value) ? value : routing.defaultLocale;
}

async function invoice(doc: DocumentOrder, params: URLSearchParams) {
  const locale = invoiceLocale(params);
  const t = await getTranslations({ locale, namespace: "Invoice" });
  return render("Invoice", doc.orderNumber, () => renderInvoicePdf(doc, t, locale));
}

/** The signed-in buyer's invoice (RLS enforces ownership). */
export async function customerInvoice(
  orderNumber: string,
  params: URLSearchParams,
): Promise<Response> {
  const user = await authorize(false);
  if (user instanceof Response) return user;
  const order = await getMyOrder(orderNumber);
  if (!order || !canDownloadInvoice(order.paymentStatus)) return notFound();
  return invoice(fromCustomerOrder(order, { name: user.fullName, email: user.email }), params);
}

export async function adminInvoice(
  orderNumber: string,
  params: URLSearchParams,
): Promise<Response> {
  const user = await authorize(true);
  if (user instanceof Response) return user;
  const order = await getAdminOrder(orderNumber);
  if (!order || !canDownloadInvoice(order.paymentStatus)) return notFound();
  return invoice(fromAdminOrder(order), params);
}

export async function adminLabel(orderNumber: string, params: URLSearchParams): Promise<Response> {
  const user = await authorize(true);
  if (user instanceof Response) return user;
  const order = await getAdminOrder(orderNumber);
  if (!order || !canDownloadLabel(order.paymentStatus, order.shippingStatus)) return notFound();
  const doc = fromAdminOrder(order);
  return render("Resi", doc.orderNumber, () => renderLabelPdf(doc, parseLabelSize(params)));
}
