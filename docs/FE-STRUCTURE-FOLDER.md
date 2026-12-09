# KenBike E-commerce — Struktur Folder Aplikasi

> **Last Updated:** 2026-12-09
> **App:** `kenbike-baas` — Next.js 16.5 (App Router), **satu aplikasi** fullstack + Supabase (BaaS)
> **Pola:** Feature-based + komponen UI bersama. (Atomic Design **tidak dipakai** — terlalu berat untuk skala ini.)
> Terkait: [PRD.md](PRD.md) · [ERD-ecommerce.dbml](ERD-ecommerce.dbml) · [RLS-POLICIES.md](RLS-POLICIES.md)

---

## 1. Prinsip

```
app/        → Routing, layout, Route Handlers (tipis; hanya merakit)
features/   → Domain bisnis: UI + Server Actions + query + skema (self-contained)
components/ → UI generik tanpa logika domain (shadcn + komponen bersama)
lib/        → Infrastruktur teknis (Supabase client, Midtrans, Biteship, util)
```

Aturan emas:

1. **Server-first.** Baca data di Server Components; mutasi lewat Server Actions. `"use client"` hanya untuk interaksi.
2. **Kode yang memakai secret wajib `server-only`** (`import "server-only"`), agar build gagal bila ter-import ke client.
3. **`app/` tipis.** Halaman hanya memanggil query dari feature dan merender komponen feature.
4. **Feature tidak meng-import internal feature lain** — hanya lewat `index.ts` (public API). Halaman di `app/` boleh mengimpor file feature secara langsung (lihat §7).
5. Validasi input **selalu diulang di server** (Zod) — skema yang sama boleh dipakai di form client.

---

## 2. Struktur Folder

Project memakai `app/` di **root** (tanpa `src/`). Alias `@/*` → root. Semua halaman ada di bawah
`app/[locale]/` (`id` tanpa prefix URL, `en` di `/en/…`) — lihat [I18N.md](I18N.md).

```
kenbike-baas/
├── app/
│   ├── [locale]/                   # Root param bahasa (next/root-params)
│   │   ├── layout.tsx              # Root layout (Server Component): <html lang>, NextIntlClientProvider
│   │   ├── providers.tsx           # Provider client (theme, toaster, dst)
│   │   ├── not-found.tsx  error.tsx
│   │   ├── [...rest]/page.tsx      # Path tak dikenal → notFound() (404 dalam bahasa URL)
│   │   ├── (shop)/                 # Route group publik/customer
│   │   │   ├── layout.tsx          # Navbar + footer
│   │   │   ├── page.tsx            # Beranda
│   │   │   ├── products/
│   │   │   │   ├── page.tsx        # Daftar + filter + pencarian
│   │   │   │   └── [slug]/page.tsx # Detail produk
│   │   │   ├── checkout/page.tsx   # Wajib login: tinjau keranjang → alamat & ongkir → bayar
│   │   │   ├── checkout/finish/page.tsx
│   │   │   ├── about/ contact/ privacy/ terms/ returns/
│   │   │   └── account/            # Wajib login (menu kiri, konten kanan)
│   │   │       ├── page.tsx        # Profil
│   │   │       ├── orders/page.tsx
│   │   │       ├── orders/[orderNumber]/page.tsx
│   │   │       ├── addresses/page.tsx
│   │   │       └── messages/…      # Chat dengan admin
│   │   ├── (auth)/                 # Route group auth
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   └── reset-password/page.tsx
│   │   └── (admin)/
│   │       └── admin/
│   │           ├── layout.tsx      # Cek role admin di server (requireAdmin)
│   │           ├── page.tsx        # Dashboard
│   │           ├── products/…
│   │           ├── categories/…
│   │           └── orders/…        # incl. filter "perlu tindakan" (attention_reason)
│   ├── auth/                       # Di luar [locale]: URL-nya terdaftar di Supabase
│   │   ├── callback/route.ts       # exchangeCodeForSession (Google OAuth & tautan email PKCE)
│   │   └── confirm/route.ts        # verifyOtp(token_hash) untuk tautan dari supabase/templates
│   ├── api/
│   │   ├── search/route.ts         # Saran pencarian (dropdown SearchBox)
│   │   ├── orders/[orderNumber]/invoice/route.ts
│   │   ├── admin/orders/[orderNumber]/{invoice,label}/route.ts
│   │   └── webhooks/
│   │       ├── midtrans/route.ts
│   │       └── biteship/route.ts
│   ├── global-error.tsx            # Fallback terakhir (punya <html> sendiri)
│   └── globals.css  robots.ts  sitemap.ts  favicon.ico
│
├── i18n/                           # next-intl: routing, navigation (Link/redirect), request, proxy
├── messages/                       # Teks UI: id.json & en.json
├── proxy.ts                        # (ex-middleware) refresh session + redirect optimistik + routing bahasa
│
├── features/
│   ├── auth/                       # login, daftar, lupa/reset password, UserMenu
│   ├── account/                    # profil & navigasi /account
│   ├── address/                    # buku alamat + AreaPicker (cari area Biteship)
│   ├── catalog/                    # daftar & detail produk, filter, sorting, pencarian (SearchBox)
│   ├── cart/                       # Zustand (guest) + Server Actions (login)
│   ├── checkout/                   # ongkir, create order, Snap (payment.ts, shipping.ts server-only)
│   ├── orders/                     # riwayat & detail pesanan customer (OrderTotals, timeline)
│   ├── refunds/                    # batal pesanan lunas & refund manual
│   ├── reviews/                    # ulasan pesanan (PhotoPicker, upload foto)
│   ├── comments/                   # tanya-jawab produk
│   ├── chat/                       # chat pembeli ↔ admin
│   ├── documents/                  # invoice A4 & label thermal (PDF)
│   ├── rich-text/                  # editor (tiptap) & render deskripsi produk
│   ├── fulfillment/                # server-only: Midtrans → order, Biteship → shipment
│   ├── notifications/              # server-only: email notifikasi
│   └── admin/                      # UI/aksi admin, dipisah per sub-domain
│       ├── components/             # sidebar, header, MasterDetail (daftar kiri + detail kanan)
│       ├── dashboard/  orders/  products/  categories/
│       ├── reviews/  comments/  users/  settings/
│       └── guard.ts                # assertAdminAction() untuk Server Action admin
│
│   Isi umum satu feature: components/, actions.ts ("use server"), queries.ts (server-only),
│   schemas.ts (Zod, dipakai client & server), types.ts, index.ts (API publik client-safe).
│
├── components/
│   ├── ui/                         # shadcn/ui (di-generate CLI; jangan diubah sembarangan)
│   ├── layout/                     # Navbar (+ nav-links dari kategori), Footer, MobileNav, Container, slot sesi
│   └── shared/                     # Price, ProductImage, ConfirmDialog, ThemeToggle, ScrollbarWidth
│
├── lib/
│   ├── auth/                       # session.ts (getCurrentUser, requireUser, requireAdmin), redirect.ts (safeNextPath)
│   ├── supabase/                   # client.ts, server.ts, public.ts, admin.ts (server-only), proxy.ts
│   ├── midtrans/  biteship/        # klien API (server-only), mapping murni + test, tipe
│   ├── email/                      # kirim email (Resend) & template
│   ├── env/                        # public.ts (NEXT_PUBLIC_*) & server.ts (server-only, divalidasi per integrasi)
│   ├── sentry/                     # opsi Sentry bersama (client, server, edge)
│   ├── action-state.ts             # tipe ActionState untuk useActionState
│   ├── validation.ts               # helper Zod untuk Server Action
│   ├── uploads.ts                  # tipe & ukuran file yang diterima bucket Storage
│   ├── compress-image.ts           # kompres foto di browser sebelum upload
│   ├── product-images.ts           # URL Storage & pemilihan foto utama
│   ├── variant-options.ts          # label & urutan varian
│   ├── order-status.ts             # label status & timeline pesanan
│   ├── log.ts  ops-alert.ts        # log JSON terstruktur (data sensitif disamarkan), alert Discord
│   ├── rate-limit.ts  db-errors.ts # batas request per aksi, pesan error RPC untuk UI
│   ├── format.ts  search.ts  slug.ts  phone.ts  store-info.ts
│   └── utils.ts                    # cn() (shadcn)
│
├── hooks/                          # hook client lintas-feature (use-mobile, use-scroll-lock)
├── types/
│   └── database.types.ts           # hasil `supabase gen types typescript`
│
├── supabase/                       # (dibuat via `supabase init`)
│   ├── migrations/                 # SQL: enum, tabel, trigger, RLS, RPC
│   ├── tests/                      # tes SQL (bun run db:test)
│   ├── templates/                  # template email auth
│   ├── seed.sql
│   └── config.toml
│
├── docs/                           # PRD, ERD, RLS, struktur folder, roadmap
├── components.json                 # config shadcn
├── .env.example
└── AGENTS.md
```

---

## 3. Komponen UI

Tanpa hierarki atoms/molecules/organisms. Tiga lokasi saja:

| Lokasi                     | Isi                                  | Contoh                                            |
| -------------------------- | ------------------------------------ | ------------------------------------------------- |
| `components/ui/`           | Primitif shadcn hasil CLI            | Button, Input, Dialog, Sheet, Select, Table       |
| `components/shared/`       | Gabungan generik tanpa logika domain | PriceTag, QuantitySelector, EmptyState, DataTable |
| `components/layout/`       | Kerangka halaman                     | Navbar, Footer, Container                         |
| `features/<x>/components/` | Apa pun yang tahu soal domain        | ProductCard, CartDrawer, AddressForm              |

**Pohon keputusan:**

```
Apakah komponen tahu soal domain (produk, cart, order, alamat)?
├─ YA  → features/<domain>/components/
└─ TIDAK
   ├─ Primitif shadcn → components/ui/
   ├─ Kerangka halaman → components/layout/
   └─ Gabungan generik → components/shared/
```

Komponen dari CommerCN (cart, checkout, product-card, dst) diperlakukan sebagai **titik awal**: salin ke `features/<domain>/components/` lalu sesuaikan dengan data Supabase. Jangan simpan di folder terpisah.

---

## 4. Supabase Client — 4 Jenis

| File                     | Dipakai di                                              | Key                    | Catatan                                                                                                                             |
| ------------------------ | ------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `lib/supabase/client.ts` | Client Components                                       | anon                   | Hanya untuk interaksi yang memang perlu di browser (mis. realtime). Default-kan ke Server Actions.                                  |
| `lib/supabase/server.ts` | RSC, Server Actions, Route Handler                      | anon + cookie user     | Menghormati RLS. Dibuat **per request** (jangan simpan global). Membaca `cookies()` → **tidak boleh** dipakai di dalam `use cache`. |
| `lib/supabase/public.ts` | Query publik yang di-cache (katalog)                    | anon, **tanpa cookie** | Aman dipakai di dalam `use cache`. Hanya untuk data yang sama bagi semua pengunjung.                                                |
| `lib/supabase/admin.ts`  | Webhook, job, checkout (`create_order`), operasi sistem | **service role**       | `import "server-only"`. Bypass RLS — pakai seminimal mungkin dan hanya setelah verifikasi user/input.                               |

### Cache Components (aktif di `next.config.ts`)

`cacheComponents: true` + `partialPrefetching: true` sudah aktif. Aturannya:

- **Data publik** (produk, kategori): fungsi query diberi `"use cache"` + `cacheTag(...)` + `cacheLife(...)`, memakai `lib/supabase/public.ts`.
- **Data per-user** (cart, akun, order): memakai `lib/supabase/server.ts` di komponen yang dibungkus `<Suspense>`. Membaca `cookies()` di luar `<Suspense>` = **build error**. Alternatif: `"use cache: private"`.
- **Invalidasi:** Server Action → `updateTag(tag)`; Route Handler/webhook → `revalidateTag(tag, { expire: 0 })`.
- **Tag:** `products`, `product:<slug>`, `categories`.
- Rujukan: `node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md` dan `02-guides/authentication-with-cache-components.md`.

`proxy.ts` hanya me-refresh session, melakukan redirect optimistik (belum login → `/login`, dengan prefix bahasa), lalu routing bahasa (next-intl). **Bukan** sarana otorisasi.

---

## 5. Pola Data

- **Baca:** fungsi di `features/<x>/queries.ts` (server) → dipanggil dari `page.tsx`. Gunakan tipe dari `types/database.types.ts`.
- **Tulis:** Server Action di `features/<x>/actions.ts`:
  1. `getCurrentUser()` / `requireAdmin()` → tolak jika belum login / bukan role yang sesuai,
  2. validasi Zod,
  3. panggil RPC/insert (RLS aktif),
  4. invalidasi cache: **`updateTag(tag)`** (Next 16, khusus Server Action — user langsung melihat datanya) atau `revalidatePath`,
  5. kembalikan hasil terstruktur `{ ok, data | error }`.
- **Mutasi sensitif** (order, stok): selalu lewat RPC (lihat RLS-POLICIES §6), bukan insert langsung dari app. RPC yang menerima angka uang/`profile_id` (mis. `create_order`) **hanya bisa dieksekusi service role** dan dipanggil lewat `lib/supabase/admin.ts` setelah validasi di Server Action.
- **Webhook:** Route Handler tipis → logika di `lib/midtrans` / `lib/biteship` + RPC. Invalidasi cache memakai `revalidateTag(tag, { expire: 0 })` (`updateTag` tidak tersedia di Route Handler). Pekerjaan lambat (create order Biteship) dijalankan dengan **`after()`** setelah respons 200 dikirim.

> **Next 16:** `revalidateTag(tag)` tanpa argumen kedua sudah deprecated. Cek `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/` sebelum memakai API cache.

---

## 6. Providers (`app/[locale]/providers.tsx`)

Hanya provider **client** yang benar-benar dibutuhkan:

```tsx
"use client";
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      {children}
      <Toaster /> {/* Sonner */}
    </ThemeProvider>
  );
}
```

`QueryClientProvider` ditambahkan **hanya jika** TanStack Query akhirnya dipakai (lihat PRD §2). Tidak ada `AuthProvider` — session dibaca di server.

---

## 7. Konvensi

- **Penamaan file:** `kebab-case` untuk komponen/file (`product-card.tsx`), komponen React `PascalCase`.
- **Import antar-feature:** lewat `index.ts` (`@/features/cart`), bukan ke file internal feature lain. `index.ts` hanya berisi API publik yang aman untuk client; modul `server-only` (mis. `@/features/catalog/queries`) diimpor langsung dan **tidak** diekspor dari `index.ts`.
- **Import dari `app/`:** boleh langsung ke file yang dibutuhkan (mis. `@/features/admin/products/components/product-form`) agar halaman tidak menarik komponen lain lewat barrel. Sub-feature admin tidak punya `index.ts`.
- **Satu komponen client dari feature lain** (mis. `UnreadBadge`, `StarInput`, `SearchBox`) juga boleh diimpor langsung dari file-nya, dengan alasan yang sama: barrel menarik semua komponen feature itu ke bundle.
- **Tanpa `index.ts`:** `fulfillment` dan `notifications` (isinya server-only) serta `rich-text` (editor tiptap berat; halaman produk hanya butuh view-nya) — diimpor langsung per file.
- **Export seperlunya:** simbol yang hanya dipakai di filenya sendiri tidak di-`export`. Pengecualian: `types.ts` (kosakata tipe feature).
- **Upload ke Storage:** tipe & batas ukuran dari `lib/uploads.ts`, kompresi foto dari `lib/compress-image.ts` — jangan menulis ulang per feature.
- **Logika lintas-feature** yang murni (tanpa UI/domain state) taruh di `lib/` (mis. `product-images.ts`, `variant-options.ts`), bukan diduplikasi per feature.
- **Bahasa:** kode, identifier, dan komentar Inggris. Teks UI ditulis di `messages/id.json` + `messages/en.json` (Indonesia = bahasa default); bagian yang belum dimigrasi masih hardcode Indonesia — lihat [I18N.md](I18N.md).
- **Link & redirect:** `Link`, `redirect`, `useRouter`, `usePathname`, `getPathname` dari `@/i18n/navigation` agar prefix bahasa ikut terpasang. ESLint memblokir `next/link` dan versi `next/navigation`-nya.
- **Jangan** buat folder kosong / abstraksi "just in case". Tambah folder saat ada kode pertama yang membutuhkannya.
- **Env:** akses lewat `lib/env/public.ts` (`publicEnv`) dan `lib/env/server.ts` (`supabaseServerEnv()`, `midtransEnv()`, `biteshipEnv()`, `emailEnv()`, `opsEnv()`), bukan `process.env` tersebar. Pengecualian: konfigurasi Sentry & `instrumentation.ts` (berjalan saat inisialisasi di semua runtime; DSN opsional).
- **Log server:** pakai `log()` dari `lib/log.ts`, bukan `console.error`, agar formatnya seragam dan data sensitif disamarkan.

---

## 8. Setup

Langkah setup lokal ada di [README.md](../README.md#setup-lokal); urutan fitur di [ROADMAP.md](ROADMAP.md).

---

## 9. Bacaan

- Next.js docs lokal: `node_modules/next/dist/docs/` (versi ini punya breaking changes — baca sebelum menulis kode)
- [Supabase + Next.js SSR](https://supabase.com/docs/guides/auth/server-side/nextjs)
- [shadcn/ui](https://ui.shadcn.com/)
