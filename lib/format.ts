import type { Locale } from "@/i18n/routing";

const TIME_ZONE = "Asia/Jakarta";

/**
 * Intl locale per language. English uses British conventions ("9 Dec 2026, 15:05"): day
 * before month and a 24-hour clock, as in Indonesian.
 */
const INTL_LOCALE: Record<Locale, string> = { id: "id-ID", en: "en-GB" };

export function intlLocale(locale: Locale): string {
  return INTL_LOCALE[locale];
}

// Prices keep Indonesian notation in every language ("Rp 450.000"), like the receipts.
const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** Prices are whole rupiah (bigint in the DB). */
export function formatRupiah(amount: number): string {
  return rupiah.format(amount);
}

// Building Intl formatters is slow; keep one per locale and options.
const dateFormats = new Map<string, Intl.DateTimeFormat>();
const numberFormats = new Map<string, Intl.NumberFormat>();

function dateFormat(locale: Locale, withTime: boolean) {
  const key = `${locale}:${withTime}`;
  let format = dateFormats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(INTL_LOCALE[locale], {
      dateStyle: "medium",
      ...(withTime && { timeStyle: "short" }),
      timeZone: TIME_ZONE,
    });
    dateFormats.set(key, format);
  }
  return format;
}

// `locale` defaults to Indonesian until every caller is translated (docs/I18N.md).
export function formatDate(value: string | Date, locale: Locale = "id"): string {
  return dateFormat(locale, false).format(new Date(value));
}

export function formatDateTime(value: string | Date, locale: Locale = "id"): string {
  return dateFormat(locale, true).format(new Date(value));
}

/** Plain numbers (weights, ratings): "1,5" in Indonesian, "1.5" in English. */
export function formatNumber(
  value: number,
  locale: Locale = "id",
  options?: Intl.NumberFormatOptions,
): string {
  const key = `${locale}:${JSON.stringify(options ?? {})}`;
  let format = numberFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(INTL_LOCALE[locale], options);
    numberFormats.set(key, format);
  }
  return format.format(value);
}
