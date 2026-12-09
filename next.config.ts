import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

/**
 * Security headers for every route.
 * Defined here (not in lib/) because `next start` on Node can't require other
 * TypeScript modules from next.config.ts.
 *
 * CSP without nonces: nonces force dynamic rendering and break Partial Prerendering
 * (see the Next "content-security-policy" docs), so inline scripts are allowed but
 * every external SOURCE is limited to this list.
 */
type HeaderOptions = {
  supabaseUrl: string;
  isDev: boolean;
  /** Site served over HTTPS → enforce HTTPS (HSTS, upgrade-insecure-requests). */
  https: boolean;
};

export function contentSecurityPolicy({ supabaseUrl, isDev, https }: HeaderOptions): string {
  const supabase = new URL(supabaseUrl);
  const supabaseWs = `wss://${supabase.host}`;
  // Snap.js + payment popup (sandbox and production).
  const midtrans = "https://*.midtrans.com";

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : []), midtrans],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      supabase.origin,
      "https://lh3.googleusercontent.com",
      midtrans,
    ],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", supabase.origin, supabaseWs, midtrans],
    // YouTube videos in product descriptions (privacy mode, no tracking cookies).
    "frame-src": [midtrans, "https://www.youtube-nocookie.com"],
    // Google sign-in and Supabase auth redirects may happen via form posts (no JS).
    "form-action": ["'self'", supabase.origin, "https://accounts.google.com"],
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
  };

  const policy = Object.entries(directives).map(([key, values]) => `${key} ${values.join(" ")}`);
  // HTTPS only: on http://localhost (next start, E2E) the upgrade breaks redirects.
  if (https) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

export function securityHeaders(options: HeaderOptions) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        'camera=(), microphone=(), geolocation=(), payment=(self "https://app.midtrans.com" "https://app.sandbox.midtrans.com")',
    },
    ...(!options.https
      ? []
      : [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ]),
  ];
}

/**
 * Public (browser-visible) values may be stored in Vercel without the NEXT_PUBLIC_
 * prefix, e.g. SUPABASE_URL/SUPABASE_ANON_KEY from the Supabase integration. They are
 * mapped here to the NEXT_PUBLIC_* names read by lib/env/public.ts.
 */
const PUBLIC_ALIASES = {
  NEXT_PUBLIC_SUPABASE_URL: "SUPABASE_URL",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "SUPABASE_ANON_KEY",
  NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: "MIDTRANS_CLIENT_KEY",
  NEXT_PUBLIC_SENTRY_DSN: "SENTRY_DSN",
} as const;

for (const [name, alias] of Object.entries(PUBLIC_ALIASES)) {
  if (!process.env[name] && process.env[alias]) process.env[name] = process.env[alias];
}

const publicEnv = Object.fromEntries(
  Object.keys(PUBLIC_ALIASES).flatMap((name) =>
    process.env[name] ? [[name, process.env[name]!]] : [],
  ),
);

const nextConfig: NextConfig = {
  /* config options here */
  env: publicEnv,
  cacheComponents: true,
  experimental: {
    agentUpgrade: "security",
  },
  images: {
    remotePatterns: [
      // Product images from Supabase Storage (public bucket) and Google avatars.
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://invalid.supabase.co",
          isDev: process.env.NODE_ENV === "development",
          https: process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false,
        }),
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Points next-intl at i18n/request.ts (locale + messages per request).
const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withSentryConfig(withNextIntl(nextConfig), {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // Upload source maps only when a token is present (Vercel); skipped locally/in CI.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  silent: !process.env.CI,
  telemetry: false,
});
