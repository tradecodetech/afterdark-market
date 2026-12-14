"use client";

import Image from "next/image";
import { useState } from "react";
import { isProductImageUrl, PRODUCT_PLACEHOLDER } from "@/lib/product-input";

type Props = { src: string; alt: string; sizes: string; className?: string; priority?: boolean };

export default function ProductImage({ src, alt, sizes, className = "", priority = false }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const image = failedSrc === src || !isProductImageUrl(src) ? PRODUCT_PLACEHOLDER : src;
  return (
    <Image
      src={image}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized={!image.startsWith("/") || image.endsWith(".svg")}
      referrerPolicy="no-referrer"
      className={className}
      preload={priority}
      onError={() => { if (image !== PRODUCT_PLACEHOLDER) setFailedSrc(src); }}
    />
  );
}
