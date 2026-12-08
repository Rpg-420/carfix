const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

/** Adapted from VibeFarsi (MIT): Latin digits -> Persian digits. */
export function fa(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)]);
}

/** Adapted from VibeFarsi (MIT): Persian/Arabic digits -> Latin digits. */
export function en(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(FA_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

export function faNumber(value: number): string {
  return fa(Math.round(value).toLocaleString('en-US')).replace(/,/g, '٬');
}

export function formatToman(value: number): string {
  return `${faNumber(value)} تومان`;
}

export function parseLocalizedNumber(value: string): number {
  const normalized = en(value).replace(/[٬,\s]/g, '').replace(/[^0-9.-]/g, '');
  if (!normalized) return 0;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatMileage(value: number): string {
  return `${faNumber(value)} کیلومتر`;
}