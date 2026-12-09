@AGENTS.md

# KenBike — aturan untuk Claude Code

- Gunakan **Bahasa Indonesia** saat berkomunikasi dengan pemilik repo.
- Package manager **bun**. Pemilik yang menjalankan `bun add`/`bun remove`, `shadcn add`, dan
  `supabase login`; berikan perintahnya, jangan jalankan sendiri.
- Konteks produk & struktur: [README.md](README.md), [docs/](docs/).
- **Komentar kode dalam bahasa Inggris, singkat**: jelaskan _kenapa_, bukan _apa_. Teks UI
  bahasa Indonesia (default) + Inggris lewat `messages/{id,en}.json` — lihat
  [docs/I18N.md](docs/I18N.md).

## Git & PR

- Branch dari `dev`: `<type>/<issue>-<slug>`. Conventional Commits dengan `(#N)`.
- Sebelum push: `bun run lint`, `bun run format:check`, `bun run typecheck`, `bun run test`,
  `bun run build` harus lulus.
- Buka PR ke `dev`. **Jangan pernah merge PR dan jangan deploy langsung ke Vercel** — pemilik
  me-review diff, mengecek CI + Vercel Preview, lalu merge sendiri.

## Bug produksi (Sentry)

Ikuti [docs/ERROR-MONITORING.md](docs/ERROR-MONITORING.md): baca issue lewat Sentry MCP
(org `kenbike`, project `kenbike-baas`) dan, bila perlu, log lewat Vercel MCP → perbaiki dengan
test regresi → PR ke `dev`. Jangan Resolve/Archive issue Sentry tanpa diminta.

## Hal yang mudah salah

- Next.js 16 + Cache Components; baca `node_modules/next/dist/docs/` sebelum memakai API Next.
- `@sentry/nextjs` v11 — jangan jalankan `@sentry/wizard`.
- Migrasi Supabase butuh `GRANT` eksplisit (termasuk `service_role`); RLS otomatis aktif.
