function responseBytes(raw: string): string[] {
  const withoutPrefixes = raw.replace(/^[0-9A-Fa-f]:/gm, ' ');
  return (withoutPrefixes.match(/\b[0-9A-Fa-f]{2}\b/g) ?? []).map((byte) => byte.toUpperCase());
}

function printable(byte: string): string {
  const code = parseInt(byte, 16);
  return code >= 0x20 && code <= 0x7a ? String.fromCharCode(code) : '';
}

export function parseVin(raw: string): string | undefined {
  const bytes = responseBytes(raw);
  const start = bytes.findIndex((byte, index) => byte === '49' && bytes[index + 1] === '02');
  if (start === -1) return undefined;
  let cursor = start + 2;
  if (bytes[cursor] === '01') cursor += 1;
  let vin = '';
  for (; cursor < bytes.length && vin.length < 17; cursor += 1) {
    vin += printable(bytes[cursor]);
  }
  return vin.length >= 11 ? vin : undefined;
}

function decodeDtc(high: string, low: string): string | undefined {
  const a = parseInt(high, 16);
  const b = parseInt(low, 16);
  if (Number.isNaN(a) || Number.isNaN(b) || (a === 0 && b === 0)) return undefined;
  const type = ['P', 'C', 'B', 'U'][(a >> 6) & 0x03];
  const first = (a >> 4) & 0x03;
  const second = (a & 0x0f).toString(16);
  const third = ((b >> 4) & 0x0f).toString(16);
  const fourth = (b & 0x0f).toString(16);
  return `${type}${first}${second}${third}${fourth}`.toUpperCase();
}

export function parseDtcs(raw: string): string[] {
  const bytes = responseBytes(raw);
  const start = bytes.indexOf('43');
  if (start === -1) return [];
  const codes: string[] = [];
  for (let i = start + 1; i + 1 < bytes.length; i += 2) {
    const code = decodeDtc(bytes[i], bytes[i + 1]);
    if (code && !codes.includes(code)) codes.push(code);
  }
  return codes;
}

export function parseRpm(raw: string): number | undefined {
  const bytes = responseBytes(raw);
  const index = bytes.findIndex((byte, i) => byte === '41' && bytes[i + 1] === '0C');
  if (index === -1 || index + 3 >= bytes.length) return undefined;
  const a = parseInt(bytes[index + 2], 16);
  const b = parseInt(bytes[index + 3], 16);
  if (Number.isNaN(a) || Number.isNaN(b)) return undefined;
  return Math.round(((a * 256) + b) / 4);
}

export function parseSpeed(raw: string): number | undefined {
  const bytes = responseBytes(raw);
  const index = bytes.findIndex((byte, i) => byte === '41' && bytes[i + 1] === '0D');
  if (index === -1 || index + 2 >= bytes.length) return undefined;
  const value = parseInt(bytes[index + 2], 16);
  return Number.isNaN(value) ? undefined : value;
}
