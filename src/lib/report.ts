import type { ServiceRecord, Vehicle } from '../types';
import { faNumber, formatToman } from './persian';
import { formatJalali, parseISODate } from './jalali';

export function csvEscape(value: string | number | undefined): string {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

export function buildHistoryCsv(vehicle: Vehicle, records: ServiceRecord[]): string {
  const rows = [
    ['عنوان', 'خودرو', 'تاریخ', 'کیلومتر', 'هزینه (تومان)', 'تعمیرگاه', 'یادداشت'],
    ...records.map((record) => [
      record.title,
      vehicle.name,
      record.date,
      String(record.mileage),
      String(record.cost),
      record.shopName ?? '',
      record.notes ?? '',
    ]),
  ];
  return `\uFEFF${rows.map((row) => row.map(csvEscape).join(',')).join('\r\n')}`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildHistoryHtml(
  vehicle: Vehicle,
  records: ServiceRecord[],
  attachments: Record<string, string[]> = {},
): string {
  const total = records.reduce((sum, record) => sum + record.cost, 0);
  const rows = records.map((record) => {
    const images = (attachments[record.id] ?? [])
      .map((uri) => `<img src="${uri}" alt="پیوست" />`)
      .join('');
    return `<tr>
      <td>${escapeHtml(record.title)}${record.shopName ? `<small>${escapeHtml(record.shopName)}</small>` : ''}</td>
      <td>${escapeHtml(formatJalali(parseISODate(record.date)))}</td>
      <td>${faNumber(record.mileage)}</td>
      <td>${record.cost > 0 ? escapeHtml(formatToman(record.cost)) : '—'}</td>
      <td>${record.notes ? escapeHtml(record.notes) : '—'}${images ? `<div class="images">${images}</div>` : ''}</td>
    </tr>`;
  }).join('');

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { font-family: Tahoma, Arial, sans-serif; color: #191919; padding: 24px; direction: rtl; }
    h1 { margin: 0 0 4px; font-size: 24px; }
    .meta { color: #666; margin-bottom: 18px; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #ddd; padding: 9px; text-align: right; vertical-align: top; }
    th { background: #f4a62a; color: #171717; }
    tr:nth-child(even) td { background: #fafafa; }
    small { display: block; color: #666; margin-top: 4px; }
    .images { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
    .images img { width: 86px; height: 86px; object-fit: cover; border-radius: 8px; border: 1px solid #ddd; }
    .total { margin-top: 16px; font-weight: bold; font-size: 15px; }
  </style>
</head>
<body>
  <h1>سوابق سرویس ${escapeHtml(vehicle.name)}</h1>
  <div class="meta">${vehicle.model ? `${escapeHtml(vehicle.model)} • ` : ''}${faNumber(vehicle.mileage)} کیلومتر • ${faNumber(records.length)} سابقه</div>
  <table>
    <thead><tr><th>سرویس</th><th>تاریخ</th><th>کیلومتر</th><th>هزینه</th><th>یادداشت و پیوست</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5">سابقه‌ای ثبت نشده است.</td></tr>'}</tbody>
  </table>
  <div class="total">مجموع هزینه: ${escapeHtml(formatToman(total))}</div>
</body>
</html>`;
}
