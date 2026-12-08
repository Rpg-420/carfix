import * as SecureStore from 'expo-secure-store';

const PASSWORD_KEY = 'khodroyar.webdav.password';

export type { WebdavConfig } from './webdavCore';
export {
  basicAuth,
  backupUrl,
  normalizeBaseUrl,
  testWebdavConnection,
  uploadBackupToWebdav,
  downloadBackupFromWebdav,
} from './webdavCore';

export async function saveWebdavPassword(password: string): Promise<void> {
  if (password) await SecureStore.setItemAsync(PASSWORD_KEY, password);
}

export async function getWebdavPassword(): Promise<string> {
  return (await SecureStore.getItemAsync(PASSWORD_KEY)) ?? '';
}

export async function clearWebdavPassword(): Promise<void> {
  await SecureStore.deleteItemAsync(PASSWORD_KEY);
}

