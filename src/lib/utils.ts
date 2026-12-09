import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMrr(amount: number): string {
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    const val = amount / 1_000;
    return `$${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)}k`;
  }
  return `$${amount.toLocaleString("en-US")}`;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toString();
}

export function slugifyUsername(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]/g, "")
    .slice(0, 32);
}

/** Deterministic 84-day (12 weeks) GitHub-style heatmap generator */
export function generateHeatmap(seed: number, density = 0.65): number[] {
  const out: number[] = [];
  let s = seed;
  for (let i = 0; i < 84; i++) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const r = s / 4294967296;
    if (r > density) {
      out.push(0);
    } else if (r > density * 0.65) {
      out.push(1);
    } else if (r > density * 0.35) {
      out.push(2);
    } else if (r > density * 0.14) {
      out.push(3);
    } else {
      out.push(4);
    }
  }
  return out;
}
