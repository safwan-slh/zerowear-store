"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Clock,
  CreditCard,
  Loader2,
  XCircle,
} from "lucide-react";
import {
  cancelPendingOrderAction,
  resumeOrderPaymentAction,
} from "@/app/orders/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PendingOrderActionsProps {
  orderId: string;
  paymentDeadlineFormatted: string;
  layout?: "compact" | "banner";
}

export function PendingOrderActions({
  orderId,
  paymentDeadlineFormatted,
  layout = "banner",
}: PendingOrderActionsProps) {
  const router = useRouter();
  const [isPaying, startPayTransition] = useTransition();
  const [isCancelling, startCancelTransition] = useTransition();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBusy = isPaying || isCancelling;

  function handleResumePayment() {
    setError(null);
    setConfirmCancel(false);

    startPayTransition(async () => {
      const result = await resumeOrderPaymentAction(orderId);
      if (!result.ok) {
        setError(result.error);
        router.refresh();
        return;
      }

      window.location.assign(result.url);
    });
  }

  function handleCancelOrder() {
    setError(null);

    startCancelTransition(async () => {
      const result = await cancelPendingOrderAction(orderId);
      if (!result.ok) {
        setError(result.error);
        setConfirmCancel(false);
        router.refresh();
        return;
      }

      setConfirmCancel(false);
      router.refresh();
    });
  }

  return (
    <div
      className={cn(
        "space-y-3",
        layout === "banner"
          ? "rounded-xl border border-amber-500/30 bg-amber-500/5 p-4"
          : "w-full"
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300">
          <Clock className="mt-0.5 size-3.5 shrink-0" />
          <span>
            กรุณาชำระเงินภายใน{" "}
            <strong className="font-semibold">
              {paymentDeadlineFormatted}
            </strong>{" "}
            (กำหนดชำระ 24 ชม. หลังสั่งซื้อ)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmCancel ? (
            <>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isBusy}
                onClick={handleCancelOrder}
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>กำลังยกเลิก...</span>
                  </>
                ) : (
                  <>
                    <XCircle className="size-3.5" />
                    <span>ยืนยันยกเลิกออเดอร์</span>
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={() => setConfirmCancel(false)}
              >
                เก็บไว้ก่อน
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={isBusy}
                onClick={handleResumePayment}
              >
                {isPaying ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>กำลังไปหน้า Stripe...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="size-3.5" />
                    <span>ชำระเงินต่อ</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy}
                onClick={() => {
                  setError(null);
                  setConfirmCancel(true);
                }}
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <XCircle className="size-3.5" />
                <span>ยกเลิกคำสั่งซื้อ</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
