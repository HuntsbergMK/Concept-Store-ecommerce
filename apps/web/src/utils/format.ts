// Money formatting helpers. Prices arrive from the API in MINOR units (cents);
// order rows carry MAIN-unit decimals — use formatMoneyMain for those.

// EUR → MKD conversion rate (fixed, as of 2026-12). Update periodically.
const EUR_TO_MKD = 61.5;

export function formatMoney(minor: number, currency = 'EUR', locale = 'mk-MK'): string {
  const value = minor / 100;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

export function formatMoneyFromEur(eurMinor: number, locale = 'mk-MK'): string {
  // Convert EUR minor units to MKD minor units, then format as MKD
  const mkdMinor = Math.round(eurMinor * EUR_TO_MKD);
  return formatMoney(mkdMinor, 'MKD', locale);
}

export function formatMoneyMain(main: number, currency = 'EUR', locale = 'mk-MK'): string {
  return formatMoney(Math.round(main * 100), currency, locale);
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