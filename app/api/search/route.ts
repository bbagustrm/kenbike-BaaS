import { searchSuggestions } from "@/features/catalog/queries";

/** GET /api/search?q=… → product and category suggestions for the search box. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.slice(0, 100) ?? "";
  return Response.json(await searchSuggestions(q));
}
