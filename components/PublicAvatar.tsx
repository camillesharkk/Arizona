"use client";

import { useState } from "react";
import styles from "./PublicAvatar.module.css";

export function PublicAvatar({ name, src, size = 40, className, loading = "lazy" }: {
  name?: string | null;
  src?: string | null;
  size?: number;
  className?: string;
  loading?: "eager" | "lazy";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initial = name?.match(/\p{L}|\p{N}/u)?.[0].toUpperCase() ?? "?";
  return <span className={`${styles.avatar}${className ? ` ${className}` : ""}`} style={{ width: size, height: size }} aria-hidden="true">
    <span>{initial}</span>
    {src && src !== failedSrc && <img key={src} src={src} width={size} height={size} loading={loading} decoding="async" alt=""
      onError={() => setFailedSrc(src)} ref={(image) => {
        if (image?.complete && !image.naturalWidth) setFailedSrc(src);
      }} />}
  </span>;
}
