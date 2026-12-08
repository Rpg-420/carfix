import { fromByteArray } from 'base64-js';
import type { AppData } from '../types';
import { createBackupPayload, parseBackupPayload } from './backup';

const BACKUP_NAME = 'khodroyar-backup.json';

export type WebdavConfig = {
  url: string;
  username: string;
  password: string;
};

function utf8Bytes(value: string): Uint8Array {
  const encoded = encodeURIComponent(value);
  const bytes: number[] = [];
  for (let i = 0; i < encoded.length; i += 1) {
    if (encoded[i] === '%') {
      bytes.push(parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(encoded.charCodeAt(i));
    }
  }
  return new Uint8Array(bytes);
}

export function basicAuth(username: string, password: string): string {
  return `Basic ${fromByteArray(utf8Bytes(`${username}:${password}`))}`;
}

export function normalizeBaseUrl(url: string): string {
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) throw new Error('نشانی WebDAV باید با http یا https شروع شود.');
  return trimmed.replace(/\/+$/, '');
}

export function backupUrl(baseUrl: string): string {
  return `${normalizeBaseUrl(baseUrl)}/${BACKUP_NAME}`;
}

async function request(url: string, init: RequestInit, timeoutMs = 30000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function testWebdavConnection(config: WebdavConfig): Promise<void> {
  const response = await request(normalizeBaseUrl(config.url), {
    method: 'PROPFIND',
    headers: {
      Authorization: basicAuth(config.username, config.password),
      Depth: '0',
    },
  });
  if (response.status === 401 || response.status === 403) throw new Error('نام کاربری یا رمز WebDAV درست نیست.');
  if (!response.ok && response.status !== 207) throw new Error(`اتصال WebDAV برقرار نشد (HTTP ${response.status}).`);
}

export async function uploadBackupToWebdav(config: WebdavConfig, data: AppData): Promise<void> {
  const payload = JSON.stringify(createBackupPayload(data), null, 2);
  const response = await request(backupUrl(config.url), {
    method: 'PUT',
    headers: {
      Authorization: basicAuth(config.username, config.password),
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: payload,
  }, 60000);
  if (response.status === 401 || response.status === 403) throw new Error('نام کاربری یا رمز WebDAV درست نیست.');
  if (!response.ok && response.status !== 201 && response.status !== 204) {
    throw new Error(`ارسال به WebDAV ممکن نشد (HTTP ${response.status}).`);
  }
}

export async function downloadBackupFromWebdav(config: WebdavConfig): Promise<AppData> {
  const response = await request(backupUrl(config.url), {
    method: 'GET',
    headers: { Authorization: basicAuth(config.username, config.password) },
  }, 60000);
  if (response.status === 404) throw new Error('فایل پشتیبان روی WebDAV پیدا نشد.');
  if (response.status === 401 || response.status === 403) throw new Error('نام کاربری یا رمز WebDAV درست نیست.');
  if (!response.ok) throw new Error(`دریافت از WebDAV ممکن نشد (HTTP ${response.status}).`);
  return parseBackupPayload(await response.text());
}
