"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { orderNowFromAlertAction } from "@/actions/low-stock-alerts";
import { Button } from "@/components/ui/button";

interface OrderNowButtonProps {
  productId: string;
  labels: {
    orderNow: string;
    success: string;
    error: string;
  };
  size?: "sm" | "default";
  variant?: "default" | "outline";
}

export function OrderNowButton({
  productId,
  labels,
  size = "sm",
  variant = "outline",
}: OrderNowButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleClick = () => {
    startTransition(async () => {
      const result = await orderNowFromAlertAction(productId);
      if (!result.success) {
        toast.error(result.error ?? labels.error);
        return;
      }
      if (!result.data) {
        toast.error(labels.error);
        return;
      }
      toast.success(labels.success);
      router.push(
        `/dashboard/inventory/purchase-orders/${result.data.id}`,
      );
    });
  };

  return (
    <Button
      size={size}
      variant={variant}
      onClick={handleClick}
      disabled={isPending}
    >
      <ShoppingCart className="size-4" />
      {labels.orderNow}
    </Button>
  );
}
