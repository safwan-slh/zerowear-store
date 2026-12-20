import { CheckCircle2, Clock, Truck, XCircle } from "lucide-react";
import { OrderStatus } from "@/lib/generated/prisma/client";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const ORDER_STATUS_CONFIG: Record<
  OrderStatus,
  {
    label: string;
    shortLabel: string;
    description: string;
    className: string;
    icon: typeof Clock;
  }
> = {
  [OrderStatus.PENDING]: {
    label: "รอชำระเงิน (PENDING)",
    shortLabel: "รอชำระเงิน",
    description:
      "คำสั่งซื้อถูกสร้างแล้ว กรุณาชำระเงินภายใน 24 ชั่วโมง มิฉะนั้นระบบจะยกเลิกอัตโนมัติ",
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    icon: Clock,
  },
  [OrderStatus.PAID]: {
    label: "ชำระเงินแล้ว (PAID)",
    shortLabel: "ชำระเงินแล้ว",
    description: "ชำระเงินและตัดสต็อกเรียบร้อยแล้ว กำลังเตรียมจัดส่งสินค้า",
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    icon: CheckCircle2,
  },
  [OrderStatus.SHIPPED]: {
    label: "จัดส่งแล้ว (SHIPPED)",
    shortLabel: "จัดส่งแล้ว",
    description: "ร้านค้าได้จัดส่งสินค้าตามที่อยู่ที่ระบุเรียบร้อยแล้ว",
    className:
      "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
    icon: Truck,
  },
  [OrderStatus.CANCELLED]: {
    label: "ยกเลิก (CANCELLED)",
    shortLabel: "ยกเลิก",
    description: "คำสั่งซื้อนี้ถูกยกเลิกแล้ว",
    className:
      "border-destructive/30 bg-destructive/10 text-destructive",
    icon: XCircle,
  },
};

interface OrderStatusBadgeProps {
  status: OrderStatus;
  compact?: boolean;
  className?: string;
}

export function OrderStatusBadge({
  status,
  compact = false,
  className,
}: OrderStatusBadgeProps) {
  const config = ORDER_STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn("gap-1 font-medium", config.className, className)}
    >
      <Icon className="size-3" />
      <span>{compact ? config.shortLabel : config.label}</span>
    </Badge>
  );
}
