/**
 * Serializes structured data for a `<script type="application/ld+json">` tag.
 *
 * JSON.stringify leaves "<" as is, so database text such as "</script>" could close the tag
 * and inject HTML. Its JSON unicode escape reads back as the same character, so parsers see
 * identical data. The double backslash below is required: with a single one the JS string
 * is already "<" and the replace changes nothing.
 */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
