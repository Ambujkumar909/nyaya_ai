import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Hot-path memoized DI → color resolver. ~200 ns after first call. */
const _colorCache = new Map<number, string>();
export function colorForDI(di: number): string {
  const key = Math.round(di * 100);
  const hit = _colorCache.get(key);
  if (hit !== undefined) return hit;
  let color: string;
  if (di >= 0.95) color = "hsl(var(--accent))";
  else if (di >= 0.8) color = "hsl(var(--warning))";
  else color = "hsl(var(--danger))";
  _colorCache.set(key, color);
  return color;
}

export function formatPct(n: number, digits = 1) {
  return `${(n * 100).toFixed(digits)}%`;
}

export function formatDI(n: number) {
  return n.toFixed(2);
}
