// Money formatting helpers — MKD is the single source of truth.

// All prices are stored and calculated in MKD MINOR units (deni; 1 MKD = 100 deni).
// EUR is derived for DISPLAY ONLY, at a fixed peg. Update the peg periodically.
export const EUR_TO_MKD = 61.5;

/** Primary money formatter — MKD minor units (deni). */
export function formatMoney(minor: number, locale = 'mk-MK'): string {
  const value = minor / 100;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'MKD',
      minimumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} MKD`;
  }
}

/** Secondary display only: MKD minor units converted to EUR at the fixed peg. */
export function formatMoneyEur(minor: number, locale = 'mk-MK'): string {
  const eurMinor = Math.round(minor / EUR_TO_MKD);
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
    }).format(eurMinor / 100);
  } catch {
    return `€${(eurMinor / 100).toFixed(2)}`;
  }
}

/** Order rows carry MAIN-unit decimals (from the DB). Use for order totals. */
export function formatMoneyMain(main: number, locale = 'mk-MK'): string {
  return formatMoney(Math.round(main * 100), locale);
}

export function formatDate(iso: string | undefined, locale = 'mk-MK'): string {
  if (!iso) return '';
  const d = new Date(iso.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function clampQty(qty: number, max: number): number {
  return Math.max(1, Math.min(qty, Math.max(1, max)));
}
