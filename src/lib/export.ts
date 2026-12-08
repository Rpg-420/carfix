import type { ServiceRecord, Vehicle } from '../types';
import { buildHistoryCsv, buildHistoryHtml } from './report';

function safeName(value: string): string {
  return value.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'vehicle';
}

export async function exportHistoryCsv(vehicle: Vehicle, records: ServiceRecord[]): Promise<void> {
  const { File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');
  const file = new File(Paths.cache, `khodroyar-${safeName(vehicle.name)}-${Date.now()}.csv`);
  file.create({ overwrite: true });
  await file.write(buildHistoryCsv(vehicle, records));
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'خروجی CSV سوابق',
      UTI: 'public.comma-separated-values-text',
    });
  }
}

export async function exportHistoryPdf(vehicle: Vehicle, records: ServiceRecord[]): Promise<void> {
  const Print = await import('expo-print');
  const Sharing = await import('expo-sharing');
  const { attachmentDataUri } = await import('./attachments');

  const attachments: Record<string, string[]> = {};
  for (const record of records) {
    const uris = (record.attachments ?? []).slice(0, 2)
      .map((uri) => attachmentDataUri(uri))
      .filter((uri): uri is string => Boolean(uri));
    if (uris.length > 0) attachments[record.id] = uris;
  }

  const html = buildHistoryHtml(vehicle, records, attachments);
  const result = await Print.printToFileAsync({ html, base64: false });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(result.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'خروجی PDF سوابق',
      UTI: 'com.adobe.pdf',
    });
  }
}
