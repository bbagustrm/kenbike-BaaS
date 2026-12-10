import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { useTranslations } from "next-intl";

import type { Locale } from "@/i18n/routing";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { StoreInfo } from "@/lib/store-info";

import { type DocumentOrder, formatAddress, paymentMethodLabel } from "../data";
import "./setup";

/** Invoice translator; the PDF renders outside React context, so it is passed in. */
export type InvoiceT = ReturnType<typeof useTranslations<"Invoice">>;

const INK = "#111827";
const MUTED = "#6b7280";
const LINE = "#e5e7eb";

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 9.5, color: INK, fontFamily: "Helvetica", lineHeight: 1.4 },
  row: { flexDirection: "row" },
  between: { flexDirection: "row", justifyContent: "space-between" },
  storeName: { fontSize: 18, fontFamily: "Helvetica-Bold", lineHeight: 1.2, marginBottom: 4 },
  title: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
    letterSpacing: 2,
    lineHeight: 1.2,
    marginBottom: 2,
  },
  muted: { color: MUTED },
  bold: { fontFamily: "Helvetica-Bold" },
  label: { color: MUTED, fontSize: 8, textTransform: "uppercase", marginBottom: 2 },
  stamp: {
    marginTop: 6,
    alignSelf: "flex-end",
    borderWidth: 1.5,
    borderRadius: 3,
    paddingVertical: 2,
    paddingHorizontal: 8,
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    letterSpacing: 1,
  },
  section: { marginTop: 24 },
  col: { flex: 1, paddingRight: 16 },
  thead: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderColor: INK,
    paddingBottom: 4,
    fontFamily: "Helvetica-Bold",
  },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: LINE, paddingVertical: 6 },
  cNo: { width: 22 },
  cItem: { flex: 1, paddingRight: 8 },
  cQty: { width: 36, textAlign: "right" },
  cPrice: { width: 80, textAlign: "right" },
  cSum: { width: 88, textAlign: "right" },
  totals: { marginTop: 10, marginLeft: "auto", width: 230 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  grand: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: INK,
    marginTop: 4,
    paddingTop: 6,
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
  },
  footer: {
    position: "absolute",
    bottom: 28,
    left: 40,
    right: 40,
    borderTopWidth: 0.5,
    borderColor: LINE,
    paddingTop: 8,
    fontSize: 8,
    color: MUTED,
    textAlign: "center",
  },
});

export function InvoicePdf({
  order,
  store,
  t,
  locale,
}: {
  order: DocumentOrder;
  store: StoreInfo;
  t: InvoiceT;
  locale: Locale;
}) {
  const stamp =
    order.paymentStatus === "refunded"
      ? { text: t("stamp.refunded"), color: "#b45309" }
      : order.paymentStatus === "refund_pending"
        ? { text: t("stamp.cancelled"), color: "#b91c1c" }
        : { text: t("stamp.paid"), color: "#15803d" };
  const a = order.address;
  const method =
    order.payment &&
    paymentMethodLabel(order.payment.type, order.payment.channel, (type) =>
      t(`paymentTypes.${type}`),
    );
  const contact = [store.email, store.phone].filter(Boolean).join(" / ");

  return (
    <Document
      title={`Invoice ${order.orderNumber}`}
      author={store.name}
      creator={store.name}
      language={locale}
    >
      <Page size="A4" style={s.page}>
        <View style={s.between}>
          <View style={{ maxWidth: 280 }}>
            <Text style={s.storeName}>{store.name}</Text>
            {store.address && <Text style={s.muted}>{store.address}</Text>}
            {(store.phone || store.email) && (
              <Text style={s.muted}>{[store.phone, store.email].filter(Boolean).join(" · ")}</Text>
            )}
          </View>
          <View>
            <Text style={s.title}>INVOICE</Text>
            <Text style={{ textAlign: "right" }}>INV/{order.orderNumber}</Text>
            <Text style={[s.stamp, { color: stamp.color, borderColor: stamp.color }]}>
              {stamp.text}
            </Text>
          </View>
        </View>

        <View style={[s.row, s.section]}>
          <View style={s.col}>
            <Text style={s.label}>{t("billTo")}</Text>
            <Text style={s.bold}>{order.customer.name ?? a.recipient_name}</Text>
            {order.customer.email && <Text>{order.customer.email}</Text>}
          </View>
          <View style={s.col}>
            <Text style={s.label}>{t("shipTo")}</Text>
            <Text style={s.bold}>{a.recipient_name}</Text>
            <Text>{a.phone}</Text>
            <Text>{formatAddress(a)}</Text>
          </View>
          <View style={{ width: 150 }}>
            <Text style={s.label}>{t("details")}</Text>
            <Text>{t("orderNumber", { orderNumber: order.orderNumber })}</Text>
            <Text>{t("date", { date: formatDateTime(order.createdAt, locale) })}</Text>
            {order.paidAt && (
              <Text>{t("paidAt", { date: formatDateTime(order.paidAt, locale) })}</Text>
            )}
            {method && <Text>{t("method", { method })}</Text>}
            <Text>
              {t("courier", {
                courier: `${order.courier.code.toUpperCase()} ${order.courier.service.toUpperCase()}`,
              })}
            </Text>
          </View>
        </View>

        <View style={s.section}>
          <View style={s.thead} fixed>
            <Text style={s.cNo}>{t("table.no")}</Text>
            <Text style={s.cItem}>{t("table.product")}</Text>
            <Text style={s.cQty}>{t("table.qty")}</Text>
            <Text style={s.cPrice}>{t("table.price")}</Text>
            <Text style={s.cSum}>{t("table.subtotal")}</Text>
          </View>
          {order.items.map((item, i) => (
            <View key={i} style={s.tr} wrap={false}>
              <Text style={s.cNo}>{i + 1}</Text>
              <View style={s.cItem}>
                <Text>{item.name}</Text>
                {(item.variantLabel || item.sku) && (
                  <Text style={s.muted}>
                    {[item.variantLabel, item.sku && `SKU ${item.sku}`].filter(Boolean).join(" · ")}
                  </Text>
                )}
              </View>
              <Text style={s.cQty}>{item.quantity}</Text>
              <Text style={s.cPrice}>{formatRupiah(item.price)}</Text>
              <Text style={s.cSum}>{formatRupiah(item.price * item.quantity)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totals} wrap={false}>
          <View style={s.totalRow}>
            <Text style={s.muted}>{t("itemsSubtotal")}</Text>
            <Text>{formatRupiah(order.subtotal)}</Text>
          </View>
          <View style={s.totalRow}>
            <Text style={s.muted}>{t("shipping")}</Text>
            <Text>{formatRupiah(order.shippingCost)}</Text>
          </View>
          <View style={s.grand}>
            <Text>{t("total")}</Text>
            <Text>{formatRupiah(order.total)}</Text>
          </View>
        </View>

        {order.note && (
          <View style={s.section} wrap={false}>
            <Text style={s.label}>{t("buyerNote")}</Text>
            <Text>{order.note}</Text>
          </View>
        )}

        <Text style={s.footer} fixed>
          {t("footer", { store: store.name })}
          {contact ? ` ${t("questions", { contact })}` : ""}
        </Text>
      </Page>
    </Document>
  );
}
