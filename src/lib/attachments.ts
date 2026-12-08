import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { makeId } from '../state/AppContext';

const attachmentDirectory = new Directory(Paths.document, 'attachments');

function ensureDirectory() {
  if (!attachmentDirectory.exists) attachmentDirectory.create({ intermediates: true });
}

export async function pickInvoiceImages(): Promise<string[]> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error('برای پیوست فاکتور، دسترسی گالری لازم است.');

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 6,
    quality: 0.85,
  });
  if (result.canceled) return [];

  ensureDirectory();
  const saved: string[] = [];
  for (const asset of result.assets) {
    const extension = asset.fileName?.split('.').pop()?.toLowerCase() || 'jpg';
    const destination = new File(attachmentDirectory, `${makeId()}.${extension}`);
    await new File(asset.uri).copy(destination);
    saved.push(destination.uri);
  }
  return saved;
}

export function deleteAttachment(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // The record is already removed; a missing file is harmless.
  }
}

export function attachmentDataUri(uri: string): string | undefined {
  try {
    const file = new File(uri);
    if (!file.exists) return undefined;
    const extension = file.extension.toLowerCase();
    const mime = extension === '.png' ? 'image/png' : extension === '.webp' ? 'image/webp' : 'image/jpeg';
    return `data:${mime};base64,${file.base64Sync()}`;
  } catch {
    return undefined;
  }
}
