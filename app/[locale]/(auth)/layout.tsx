import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { ClientMessages } from "@/i18n/client-messages";
import { Link } from "@/i18n/navigation";

export default function AuthLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center gap-6 bg-muted/30 px-4 py-12">
      <div className="absolute top-3 right-3">
        <LocaleSwitcher />
      </div>
      <Link href="/" className="text-2xl font-bold tracking-tight">
        KenBike
      </Link>
      <div className="w-full max-w-sm rounded-xl border bg-background p-6 shadow-sm sm:p-8">
        <ClientMessages namespaces={["Auth", "Validation"]}>{children}</ClientMessages>
      </div>
    </main>
  );
}
