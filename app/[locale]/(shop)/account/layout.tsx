import { Container } from "@/components/layout/container";
import { AccountNav } from "@/features/account";

export default function AccountLayout({ children }: LayoutProps<"/[locale]/account">) {
  return (
    <Container className="space-y-6 py-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Akun saya</h1>
        <p className="text-muted-foreground">Kelola data diri dan alamat pengirimanmu.</p>
      </div>
      {/* Menu on the left from md up; horizontal tabs above the content on phones. */}
      <div className="grid gap-6 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-8">
        <aside className="md:sticky md:top-20 md:self-start">
          <AccountNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}
