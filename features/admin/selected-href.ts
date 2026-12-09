/** Adds the selected item id (?id=) to an admin list URL. */
export function withSelected(href: string, id: string): string {
  return `${href}${href.includes("?") ? "&" : "?"}id=${encodeURIComponent(id)}`;
}
