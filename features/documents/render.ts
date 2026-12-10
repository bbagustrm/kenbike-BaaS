import "server-only";

import { type DocumentProps, renderToBuffer } from "@react-pdf/renderer";
import { toBuffer as barcodePng } from "bwip-js/node";
import { createElement, type ReactElement } from "react";

import type { Locale } from "@/i18n/routing";
import { getStoreInfo } from "@/lib/store-info";

import type { DocumentOrder } from "./data";
import type { LabelSize } from "./label-size";
import { InvoicePdf, type InvoiceT } from "./pdf/invoice-pdf";
import { LabelPdf } from "./pdf/label-pdf";

/** Our components wrap <Document>, but renderToBuffer's type expects a Document element. */
const asDocument = (element: ReactElement) => element as ReactElement<DocumentProps>;

export async function renderInvoicePdf(
  order: DocumentOrder,
  t: InvoiceT,
  locale: Locale,
): Promise<Buffer> {
  const store = await getStoreInfo();
  return renderToBuffer(asDocument(createElement(InvoicePdf, { order, store, t, locale })));
}

export async function renderLabelPdf(order: DocumentOrder, size: LabelSize): Promise<Buffer> {
  const [store, barcode] = await Promise.all([
    getStoreInfo(),
    barcodePng({
      bcid: "code128",
      text: order.waybillId ?? order.orderNumber,
      scale: 3,
      height: 12,
      includetext: false,
    }),
  ]);
  return renderToBuffer(asDocument(createElement(LabelPdf, { order, store, size, barcode })));
}

/** PDF download response; not cached (contains personal data). */
export function pdfResponse(pdf: Buffer, fileName: string): Response {
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${fileName}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
