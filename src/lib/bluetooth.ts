import { Linking, PermissionsAndroid, Platform } from 'react-native';
import RNBluetoothClassic from 'react-native-bluetooth-classic';

export async function ensureBluetoothPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const api = typeof Platform.Version === 'number' ? Platform.Version : Number(Platform.Version);
  const permissions = api >= 31
    ? [
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      ]
    : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
  const result = await PermissionsAndroid.requestMultiple(permissions);
  return permissions.every((permission) => result[permission] === PermissionsAndroid.RESULTS.GRANTED);
}

export async function ensureBluetoothReady(): Promise<void> {
  const available = await RNBluetoothClassic.isBluetoothAvailable();
  if (!available) throw new Error('بلوتوث روی این دستگاه در دسترس نیست.');
  const enabled = await RNBluetoothClassic.isBluetoothEnabled();
  if (enabled) return;
  const accepted = await RNBluetoothClassic.requestBluetoothEnabled();
  if (!accepted) throw new Error('برای اتصال به ELM327، بلوتوث را روشن کن.');
}

export function openBluetoothSettings(): void {
  RNBluetoothClassic.openBluetoothSettings();
}

export function openAppSettings(): void {
  void Linking.openSettings();
}
