"use client";

import { useMemo } from "react";
import { qrPath } from "@/lib/qr";

/**
 * A scannable QR code drawn as SVG in the browser (no network). Always dark on white with a
 * quiet zone, so phone cameras read it in any theme. It has a text alternative; callers should
 * also show the link as text.
 */
export function QrCode({ value, label, size = 256 }: { value: string; label: string; size?: number }) {
  const { size: n, d } = useMemo(() => qrPath(value), [value]);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${n} ${n}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      style={{ display: "block", maxWidth: "100%", height: "auto" }}
    >
      <rect width={n} height={n} fill="#FFFFFF" />
      <path d={d} fill="#1F1F1F" />
    </svg>
  );
}
