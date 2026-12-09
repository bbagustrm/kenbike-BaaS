# Error monitoring & alur perbaikan bug

Runbook saat ada error di produksi/preview. Berlaku untuk manusia maupun Claude Code
(lihat [CLAUDE.md](../CLAUDE.md)).

## Komponen

| Komponen                  | Peran                                                                                  | Di mana                                                     |
| ------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| **Sentry**                | Menangkap error browser + server (stack trace, breadcrumbs, browser, jumlah user kena) | org `kenbike`, project `kenbike-baas` (region DE)           |
| **Discord**               | "Bel" saja: alert issue baru dari Sentry + alert operasional (`opsAlert`)              | Integrasi Sentry → Discord; `OPS_DISCORD_WEBHOOK_URL`       |
| **Vercel Logs**           | Log mentah per request — baris JSON dari `lib/log.ts` (data sensitif disamarkan)       | Vercel → Logs, cari `"level":"error"` / `"event":"webhook.` |
| **Supabase Logs/Reports** | Error DB/Auth/API, query lambat                                                        | Dashboard Supabase → Logs Explorer, Query Performance       |

## Setup (sudah ada di kode)

- `instrumentation.ts` (`onRequestError`) + `sentry.server.config.ts` / `sentry.edge.config.ts`:
  error Server Components, Route Handlers, Server Actions, proxy.
- `instrumentation-client.ts`: error browser + trace navigasi. `app/[locale]/error.tsx` dan
  `app/global-error.tsx` ikut mengirim ke Sentry.
- `lib/sentry/options.ts`: opsi bersama. **Tanpa DSN Sentry nonaktif.** DSN disimpan sebagai `SENTRY_DSN`; `next.config.ts` memetakannya ke `NEXT_PUBLIC_SENTRY_DSN` (nama lama juga tetap diterima).
  `sendDefaultPii: false`; `extra`/`contexts` disamarkan dengan `redact()` dari `lib/log.ts`;
  trace sampling 10% di produksi.
- Tunnel `/monitoring` (same-origin, dilayani `serveTunnelIntegration`): CSP tidak perlu diubah dan
  tidak diblokir ad-blocker. Path ini dikecualikan dari matcher `proxy.ts`.
- `@sentry/nextjs` **v11**: `withSentryConfig` diimpor dari `@sentry/nextjs/config`; opsi
  `tunnelRoute` sudah deprecated. **Jangan jalankan `@sentry/wizard`** — ia menimpa konfigurasi ini.

### Env

| Variabel            | Lokal (`.env.local`) | Vercel Preview/Production | Catatan                                                          |
| ------------------- | -------------------- | ------------------------- | ---------------------------------------------------------------- |
| `SENTRY_DSN`        | ✅                   | ✅                        | Publik (ikut ke browser)                                         |
| `SENTRY_ORG`        | opsional             | ✅ `kenbike`              | Upload source map                                                |
| `SENTRY_PROJECT`    | opsional             | ✅ `kenbike-baas`         | Upload source map                                                |
| `SENTRY_AUTH_TOKEN` | ❌ kosongkan         | ✅ **secret**             | Sentry → Settings → Auth Tokens. Jangan dibagikan di chat/commit |

Environment di Sentry otomatis: `development` (lokal), `preview`, `production` (dari
`NEXT_PUBLIC_VERCEL_ENV`).

## Alur saat ada error

```
Error terjadi → Sentry menangkap → alert ke Discord
  → buka Claude Code: "fix KENBIKE-BAAS-<n>"
  → baca issue via Sentry MCP (stack trace, breadcrumbs, route, user terdampak)
    + bila perlu log Vercel via Vercel MCP (payload webhook, dsb.)
  → reproduksi & perbaiki di branch fix/<issue>-<slug>, tambah test regresi
  → lint / format:check / typecheck / test / build lulus lokal
  → push + buka PR ke dev                      ← Claude berhenti di sini
  → PEMILIK: review diff, cek CI + Vercel Preview, lalu merge sendiri
  → rilis: dev → main → Vercel deploy Production
  → Resolve issue di Sentry (manual, atau via MCP setelah diminta)
```

Aturan:

1. **Merge hanya oleh pemilik repo.** Claude boleh commit, push, dan membuka PR, tapi tidak
   pernah merge dan tidak pernah deploy langsung (tidak `vercel deploy --prod`). Deploy selalu
   dipicu Git (PR → Preview, `main` → Production).
2. Satu bug = satu branch = satu PR. Body PR menyebut ID Sentry (mis. `Sentry: KENBIKE-BAAS-12`)
   dan `Closes #N` bila ada GitHub issue.
3. Jangan me-Resolve issue Sentry sebelum perbaikan ter-deploy, kecuali issue uji/noise.

### Arti tombol di Sentry/Discord

- **Resolve**: sudah diperbaiki. Muncul lagi → dibuka ulang sebagai _regression_.
- **Archive**: abaikan (sampai N kejadian / X jam / selamanya). Untuk noise, mis. error ekstensi
  browser atau bot.
- **Assign**: tunjuk penanggung jawab.

## Menguji bahwa Sentry hidup

1. Isi `SENTRY_DSN` di `.env.local`, jalankan `bun run dev`.
2. Error browser: di DevTools console jalankan
   `setTimeout(() => { throw new Error("Sentry test: client") })`.
3. Error server: buat sementara `app/api/sentry-test/route.ts` yang `throw new Error(...)`, buka
   `/api/sentry-test`, **lalu hapus filenya**.
4. Kedua issue muncul di Sentry (environment `development`) dan Discord → Resolve keduanya.
