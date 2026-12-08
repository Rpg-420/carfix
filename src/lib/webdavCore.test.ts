import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AppData } from '../types';
import { basicAuth, backupUrl, downloadBackupFromWebdav, testWebdavConnection, uploadBackupToWebdav } from './webdavCore';

const data: AppData = {
  vehicles: [{ id: 'v1', name: 'پژو ۲۰۶', mileage: 84500, mileageUpdatedAt: '2026-03-01', createdAt: '2026-01-01' }],
  plans: [],
  records: [],
  settings: { notificationsEnabled: true, defaultReminderDays: 14, defaultReminderKm: 1000 },
};

test('basicAuth encodes UTF-8 credentials and backupUrl normalizes slashes', () => {
  assert.equal(basicAuth('user', 'pass'), `Basic ${Buffer.from('user:pass').toString('base64')}`);
  assert.equal(basicAuth('کاربر', 'رمز'), `Basic ${Buffer.from('کاربر:رمز').toString('base64')}`);
  assert.equal(backupUrl('https://example.test/dav/'), 'https://example.test/dav/khodroyar-backup.json');
});

test('WebDAV test, upload and download round trip', async () => {
  let stored = '';
  const server = http.createServer((req, res) => {
    if (req.method === 'PROPFIND') {
      res.writeHead(207, { 'Content-Type': 'application/xml' });
      res.end('<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"/>');
      return;
    }
    if (req.method === 'PUT') {
      const chunks: Buffer[] = [];
      req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      req.on('end', () => {
        stored = Buffer.concat(chunks).toString('utf8');
        res.writeHead(201);
        res.end();
      });
      return;
    }
    if (req.method === 'GET') {
      if (!stored) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(stored);
      return;
    }
    res.writeHead(405);
    res.end();
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const port = (server.address() as AddressInfo).port;
    const config = { url: `http://127.0.0.1:${port}/dav`, username: 'user', password: 'pass' };
    await testWebdavConnection(config);
    await uploadBackupToWebdav(config, data);
    const restored = await downloadBackupFromWebdav(config);
    assert.equal(restored.vehicles[0].name, 'پژو ۲۰۶');
    assert.equal(restored.vehicles[0].mileage, 84500);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
