import { createNavigation } from "next-intl/navigation";

import { routing } from "./routing";

/**
 * Locale-aware replacements for next/link and next/navigation: hrefs stay unprefixed
 * ("/products") and get "/en" added on English pages. ESLint blocks the plain versions.
 */
const navigation = createNavigation(routing);

export const { Link, usePathname, useRouter, getPathname } = navigation;

// Explicit types: TypeScript only treats code after a `never` call as unreachable when the
// callee is declared with a type annotation (destructured bindings don't count).
export const redirect: typeof navigation.redirect = navigation.redirect;
export const permanentRedirect: typeof navigation.permanentRedirect = navigation.permanentRedirect;
