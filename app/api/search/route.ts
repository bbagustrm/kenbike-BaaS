import { searchSuggestions } from "@/features/catalog/queries";
import { isLocale, routing } from "@/i18n/routing";

/** GET /api/search?q=…&locale=en → product and category suggestions for the search box. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = params.get("q")?.slice(0, 100) ?? "";
  // Route Handlers sit outside [locale], so the search box names the language.
  const locale = params.get("locale");
  return Response.json(
    await searchSuggestions(q, isLocale(locale) ? locale : routing.defaultLocale),
  );
}
