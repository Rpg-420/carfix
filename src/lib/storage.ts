import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, EMPTY_DATA, type AppData } from '../types';

const STORAGE_KEY = '@khodroyar/data/v1';

export async function loadData(): Promise<AppData> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DATA;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : [],
      plans: Array.isArray(parsed.plans) ? parsed.plans : [],
      records: Array.isArray(parsed.records) ? parsed.records : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch {
    return EMPTY_DATA;
  }
}

export async function saveData(data: AppData): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export async function clearData(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}