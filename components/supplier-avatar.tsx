import Image from "next/image";

import { cn } from "@/lib/utils";
import { buildSupplierLogoPlaceholder } from "@/types/suppliers";

interface SupplierAvatarProps {
  companyName: string;
  logoUrl?: string | null;
  logoThumbnailUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: { box: "size-8", pixels: 32 },
  md: { box: "size-10", pixels: 40 },
  lg: { box: "size-16", pixels: 64 },
};

export function SupplierAvatar({
  companyName,
  logoUrl,
  logoThumbnailUrl,
  size = "md",
  className,
}: SupplierAvatarProps) {
  const src =
    logoThumbnailUrl ?? logoUrl ?? buildSupplierLogoPlaceholder(companyName);
  const { box, pixels } = sizeMap[size];

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-lg border bg-muted",
        box,
        className,
      )}
    >
      <Image
        src={src}
        alt={companyName}
        width={pixels}
        height={pixels}
        className="size-full object-cover"
        unoptimized={src.startsWith("https://ui-avatars.com")}
      />
    </div>
  );
}
