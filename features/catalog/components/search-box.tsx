"use client";

import { FolderIcon, ImageIcon, SearchIcon } from "lucide-react";
import Image from "next/image";
import Form from "next/form";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { getPathname, useRouter } from "@/i18n/navigation";
import { formatRupiah } from "@/lib/format";
import { productImageUrl } from "@/lib/product-images";
import { cn } from "@/lib/utils";

import type { SearchSuggestions } from "../types";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

type Option = { href: string; key: string };

/**
 * Navbar search with a suggestions dropdown (ARIA combobox). Submitting still goes
 * to /products?q=… (in the current language) via a GET form, so it also works without JS.
 */
export function SearchBox({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Search");
  const locale = useLocale();
  const router = useRouter();
  const listId = useId();
  const rootRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  // Last response, tagged with the term it answers.
  const [fetched, setFetched] = useState<{ term: string; data: SearchSuggestions } | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const term = query.trim();
  const results = term.length >= MIN_CHARS ? (fetched?.data ?? null) : null;
  const loading = term.length >= MIN_CHARS && fetched?.term !== term;

  useEffect(() => {
    if (term.length < MIN_CHARS) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const qs = new URLSearchParams({ q: term, locale });
        const res = await fetch(`/api/search?${qs}`, {
          signal: controller.signal,
        });
        if (res.ok) setFetched({ term, data: (await res.json()) as SearchSuggestions });
      } catch {
        // Aborted or offline: keep the previous suggestions.
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, locale]);

  // Close when clicking outside.
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const searchAllHref = `/products?q=${encodeURIComponent(term)}`;
  const options: Option[] = [
    ...(results?.categories ?? []).map((c) => ({
      key: `c:${c.slug}`,
      href: `/products?category=${encodeURIComponent(c.slug)}`,
    })),
    ...(results?.products ?? []).map((p) => ({ key: `p:${p.slug}`, href: `/products/${p.slug}` })),
    { key: "all", href: searchAllHref },
  ];
  const showList = open && term.length >= MIN_CHARS;
  const optionId = (i: number) => `${listId}-${i}`;

  const go = (href: string) => {
    setOpen(false);
    setActive(-1);
    onNavigate?.();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
      return;
    }
    if (!showList) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = options.length;
      setActive((i) => (e.key === "ArrowDown" ? (i >= n - 1 ? 0 : i + 1) : i <= 0 ? n - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0 && options[active]) {
      e.preventDefault();
      go(options[active].href);
    }
  };

  let index = -1;
  const itemProps = (href: string) => {
    index++;
    const i = index;
    return {
      id: optionId(i),
      role: "option" as const,
      "aria-selected": active === i,
      onPointerEnter: () => setActive(i),
      onClick: () => go(href),
      className: cn(
        "flex w-full cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm",
        active === i && "bg-muted",
      ),
    };
  };

  return (
    <Form
      ref={rootRef}
      action={getPathname({ href: "/products", locale })}
      role="search"
      className={cn("relative", className)}
      onSubmit={() => {
        setOpen(false);
        onNavigate?.();
      }}
    >
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        name="q"
        type="search"
        placeholder={t("placeholder")}
        aria-label={t("label")}
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
        className="pl-8"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <div
          id={listId}
          role="listbox"
          aria-label={t("suggestions")}
          className="absolute top-full right-0 left-0 z-50 mt-1 max-h-[70vh] overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {loading && !results && (
            <div className="flex items-center gap-2 px-2 py-2 text-sm text-muted-foreground">
              <Spinner /> {t("searching")}
            </div>
          )}
          {results && results.categories.length > 0 && (
            <div role="group" aria-label={t("categories")}>
              <p className="px-2 pt-1 pb-0.5 text-xs font-medium text-muted-foreground">
                {t("categories")}
              </p>
              {results.categories.map((c) => (
                <div
                  key={c.slug}
                  {...itemProps(`/products?category=${encodeURIComponent(c.slug)}`)}
                >
                  <FolderIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                  {c.name}
                </div>
              ))}
            </div>
          )}
          {results && results.products.length > 0 && (
            <div role="group" aria-label={t("products")}>
              <p className="px-2 pt-1 pb-0.5 text-xs font-medium text-muted-foreground">
                {t("products")}
              </p>
              {results.products.map((p) => (
                <div key={p.slug} {...itemProps(`/products/${p.slug}`)}>
                  <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                    {p.imagePath ? (
                      <Image
                        src={productImageUrl(p.imagePath)}
                        alt=""
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    ) : (
                      <ImageIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{p.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatRupiah(p.priceMin)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}
          {results && results.products.length === 0 && results.categories.length === 0 && (
            <p className="px-2 py-2 text-sm text-muted-foreground">{t("noResults", { term })}</p>
          )}
          <div className="mt-1 border-t pt-1">
            <div {...itemProps(searchAllHref)}>
              <SearchIcon className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">
                {t.rich("seeAll", {
                  term,
                  b: (chunks) => <span className="font-medium">{chunks}</span>,
                })}
              </span>
            </div>
          </div>
        </div>
      )}
    </Form>
  );
}
