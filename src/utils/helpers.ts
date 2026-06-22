import { CURRENCY_SYMBOL } from '../config/constants';

/** Convert a string into a URL-safe slug. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Format a price stored in minor units (pence) as a currency string. */
export function formatMoney(minor: number): string {
  return `${CURRENCY_SYMBOL}${(minor / 100).toFixed(2)}`;
}

/** Parse a pounds string/number into integer pence. */
export function toMinorUnits(value: string | number): number {
  return Math.round(Number(value) * 100);
}

/** Generate a human-friendly, unique-ish order number. */
export function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(Math.random() * 1e6)
    .toString(36)
    .toUpperCase()
    .padStart(4, '0');
  return `BB-${ts}-${rand}`;
}

/** Clamp a number between min and max. */
export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** Safe integer parse with fallback. */
export function toInt(value: unknown, fallback = 0): number {
  const n = parseInt(String(value), 10);
  return Number.isFinite(n) ? n : fallback;
}

/** Build pagination metadata. */
export function buildPagination(total: number, page: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = clamp(page, 1, totalPages);
  return {
    total,
    page: current,
    pageSize,
    totalPages,
    hasPrev: current > 1,
    hasNext: current < totalPages,
    prevPage: Math.max(1, current - 1),
    nextPage: Math.min(totalPages, current + 1),
  };
}

/** Escape a string for safe inclusion in HTML (defence-in-depth). */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
