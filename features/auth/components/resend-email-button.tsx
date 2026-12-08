"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { ActionState } from "@/lib/action-state";

const MAX_RESENDS = 3;
const COOLDOWN_SECONDS = 60;

/**
 * "Resend email" with a 1-minute cooldown (starting now, since an email was just sent)
 * and at most 3 resends. Supabase and the server rate limit still apply.
 */
export function ResendEmailButton({ onResend }: { onResend: () => Promise<ActionState> }) {
  const [left, setLeft] = useState(MAX_RESENDS);
  const [cooldown, setCooldown] = useState(COOLDOWN_SECONDS);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (left === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Batas kirim ulang tercapai. Coba lagi nanti atau hubungi kami.
      </p>
    );
  }

  const resend = () =>
    startTransition(async () => {
      const result = await onResend();
      if (result.status === "success") {
        toast.success(result.message);
        setLeft((n) => n - 1);
        setCooldown(COOLDOWN_SECONDS);
      } else {
        toast.error(result.message ?? "Gagal mengirim ulang email.");
      }
    });

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending || cooldown > 0}
        onClick={resend}
      >
        {pending && <Spinner />}
        {cooldown > 0 ? `Kirim ulang email (${cooldown} dtk)` : "Kirim ulang email"}
      </Button>
      <p className="text-xs text-muted-foreground">Sisa {left}x kirim ulang.</p>
    </div>
  );
}
