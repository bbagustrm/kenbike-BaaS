import { z } from "zod";

const email = z.email({ error: "Format email tidak valid" }).trim().toLowerCase();

/** New-password rules; shown as a live checklist under the field and enforced by Zod. */
export const PASSWORD_RULES = [
  { label: "Minimal 8 karakter", test: (v: string) => v.length >= 8 },
  { label: "Mengandung huruf", test: (v: string) => /\p{L}/u.test(v) },
  { label: "Mengandung angka", test: (v: string) => /\d/.test(v) },
] as const;

// Supabase caps passwords at 72 bytes (bcrypt).
const newPassword = z
  .string()
  .min(8, { error: "Password minimal 8 karakter" })
  .max(72, { error: "Password maksimal 72 karakter" })
  .regex(/\p{L}/u, { error: "Password harus mengandung huruf" })
  .regex(/\d/, { error: "Password harus mengandung angka" });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Password wajib diisi" }),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, { error: "Nama minimal 2 karakter" })
      .max(120, { error: "Nama maksimal 120 karakter" }),
    email,
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    error: "Konfirmasi password tidak sama",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    error: "Konfirmasi password tidak sama",
    path: ["confirmPassword"],
  });
