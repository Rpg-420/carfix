import type { AppData } from '../types';
import { DEFAULT_SETTINGS } from '../types';

export type BackupPayload = {
  app: 'khodroyar';
  version: 1;
  exportedAt: string;
  data: AppData;
};

export function createBackupPayload(data: AppData, exportedAt = new Date().toISOString()): BackupPayload {
  return { app: 'khodroyar', version: 1, exportedAt, data };
}

export function parseBackupPayload(raw: string): AppData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('فایل JSON معتبر نیست.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('فایل پشتیبان معتبر نیست.');
  }

  const candidate = parsed as Partial<BackupPayload> & Partial<AppData>;
  const data = candidate.app === 'khodroyar' && candidate.data ? candidate.data : candidate;

  if (!Array.isArray(data.vehicles) || !Array.isArray(data.plans) || !Array.isArray(data.records)) {
    throw new Error('ساختار فایل پشتیبان خودرویار معتبر نیست.');
  }

  return {
    vehicles: data.vehicles,
    plans: data.plans,
    records: data.records,
    settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) },
  };
}