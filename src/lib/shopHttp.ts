import type { AppData, ServiceRecord } from '../types';
import { escapeHtml } from './report';
import { todayISO } from './jalali';
import { parseLocalizedNumber } from './persian';

export function utf8Length(value: string): number {
  let length = 0;
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    length += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
  }
  return length;
}

export function httpResponse(status: string, body: string): string {
  return [
    `HTTP/1.1 ${status}`,
    'Content-Type: text/html; charset=utf-8',
    `Content-Length: ${utf8Length(body)}`,
    'Connection: close',
    '',
    body,
  ].join('\r\n');
}

export function shopPage(title: string, content: string): string {
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${escapeHtml(title)}</title>
<style>body{font-family:Tahoma,Arial,sans-serif;background:#0f0f11;color:#f5f5f5;margin:0;padding:22px}main{max-width:560px;margin:auto}h1{color:#f4a62a;font-size:23px}label{display:block;margin:13px 0 6px;color:#bbb}input,select,textarea{width:100%;box-sizing:border-box;padding:13px;border-radius:12px;border:1px solid #333;background:#1b1b1f;color:#fff;font-size:15px}button{width:100%;margin-top:18px;padding:15px;border:0;border-radius:14px;background:#f4a62a;color:#171717;font-weight:bold;font-size:16px}.card{background:#17171a;border:1px solid #2b2b30;border-radius:16px;padding:16px;margin-top:14px}.muted{color:#999;font-size:12px}.ok{color:#70d69a}</style></head><body><main>${content}</main></body></html>`;
}

export function shopFormPage(token: string, data: AppData): string {
  const options = data.vehicles.map((vehicle) => `<option value="${vehicle.id}">${escapeHtml(vehicle.name)} — ${vehicle.mileage} km</option>`).join('');
  const recent = data.records.slice(0, 5).map((record) => `<div class="card"><b>${escapeHtml(record.title)}</b><div class="muted">${record.date} • ${record.mileage} km • ${record.cost} تومان</div></div>`).join('');
  return shopPage('پنل تعمیرگاه خودرویار', `
    <h1>پنل تعمیرگاه</h1>
    <div class="muted">ثبت سرویس روی همان گوشی خودرویار؛ بدون نیاز به اینترنت</div>
    <form method="post" action="/${token}/record">
      <label>خودرو</label>
      <select name="vehicleId">${options || '<option value="">خودرویی ثبت نشده</option>'}</select>
      <label>عنوان سرویس</label>
      <input name="title" required placeholder="مثلاً تعویض روغن و فیلتر" />
      <label>تاریخ (میلادی)</label>
      <input name="date" value="${todayISO()}" required />
      <label>کیلومتر</label>
      <input name="mileage" inputmode="numeric" value="${data.vehicles[0]?.mileage ?? 0}" />
      <label>هزینه (تومان)</label>
      <input name="cost" inputmode="numeric" value="0" />
      <label>نام تعمیرگاه</label>
      <input name="shopName" placeholder="نام تعمیرگاه" />
      <label>یادداشت</label>
      <textarea name="notes" rows="3"></textarea>
      <button type="submit">ثبت در سوابق خودرویار</button>
    </form>
    <h2 style="font-size:16px;margin-top:24px">آخرین سوابق</h2>
    ${recent || '<div class="muted">سابقه‌ای ثبت نشده است.</div>'}
  `);
}

export function parseShopForm(body: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const pair of body.split('&')) {
    if (!pair) continue;
    const index = pair.indexOf('=');
    const key = index === -1 ? pair : pair.slice(0, index);
    const value = index === -1 ? '' : pair.slice(index + 1);
    values[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, ' '));
  }
  return values;
}

export function handleShopRequest(
  raw: string,
  token: string,
  data: AppData,
  onAddRecord: (record: Omit<ServiceRecord, 'id' | 'createdAt'>) => void,
): string | undefined {
  const headerEnd = raw.indexOf('\r\n\r\n');
  if (headerEnd === -1) return undefined;
  const header = raw.slice(0, headerEnd);
  const [requestLine, ...headerLines] = header.split('\r\n');
  const [method, path] = requestLine.split(' ');
  const lengthLine = headerLines.find((line) => line.toLowerCase().startsWith('content-length:'));
  const contentLength = lengthLine ? Number(lengthLine.split(':')[1]?.trim() ?? 0) : 0;
  const body = raw.slice(headerEnd + 4);
  if (utf8Length(body) < contentLength) return undefined;

  if (method === 'GET' && path === `/${token}`) {
    return httpResponse('200 OK', shopFormPage(token, data));
  }

  if (method === 'POST' && path === `/${token}/record`) {
    const form = parseShopForm(body);
    const vehicle = data.vehicles.find((item) => item.id === form.vehicleId);
    if (!vehicle || !form.title?.trim()) {
      return httpResponse('400 Bad Request', shopPage('خطا', '<h1>اطلاعات ناقص است</h1><p>خودرو و عنوان سرویس لازم است.</p>'));
    }
    onAddRecord({
      vehicleId: vehicle.id,
      title: form.title.trim(),
      date: /^\d{4}-\d{2}-\d{2}$/.test(form.date) ? form.date : todayISO(),
      mileage: Math.max(0, Math.round(parseLocalizedNumber(form.mileage || '0'))),
      cost: Math.max(0, Math.round(parseLocalizedNumber(form.cost || '0'))),
      notes: form.notes?.trim() || undefined,
      shopName: form.shopName?.trim() || undefined,
      source: 'shop',
    });
    return httpResponse('200 OK', shopPage('ثبت شد', `<h1 class="ok">سرویس ثبت شد</h1><p>به خودرویار اضافه شد.</p><a href="/${token}" style="color:#f4a62a">ثبت سرویس دیگر</a>`));
  }

  return httpResponse('404 Not Found', shopPage('پیدا نشد', '<h1>نشانی معتبر نیست</h1>'));
}
