import TcpSocket from 'react-native-tcp-socket';
import * as Network from 'expo-network';
import * as Crypto from 'expo-crypto';
import type { AppData, ServiceRecord } from '../types';
import { handleShopRequest, httpResponse, shopPage } from './shopHttp';

export type ShopServerOptions = {
  getData: () => AppData;
  onAddRecord: (record: Omit<ServiceRecord, 'id' | 'createdAt'>) => void;
};

export type ShopServerHandle = {
  url: string;
  port: number;
  token: string;
  stop: () => void;
};

export async function startShopServer(options: ShopServerOptions): Promise<ShopServerHandle> {
  const token = Crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  const server = TcpSocket.createServer((socket) => {
    let buffer = '';
    socket.on('data', (chunk) => {
      buffer += String(chunk);
      let result: string | undefined;
      try {
        result = handleShopRequest(buffer, token, options.getData(), options.onAddRecord);
      } catch {
        result = httpResponse('500 Internal Server Error', shopPage('خطا', '<h1>خطای داخلی</h1>'));
      }
      if (result) {
        socket.write(result, undefined, () => socket.end());
        buffer = '';
      }
    });
    socket.on('error', () => undefined);
  });

  const port = await new Promise<number>((resolve, reject) => {
    server.on('error', (error) => reject(error));
    server.listen({ port: 8765, host: '0.0.0.0' }, () => {
      const address = server.address();
      resolve(address && typeof address === 'object' && address.port ? address.port : 8765);
    });
  });

  const ip = await Network.getIpAddressAsync().catch(() => '127.0.0.1');
  return {
    url: `http://${ip}:${port}/${token}`,
    port,
    token,
    stop: () => {
      try {
        server.close();
      } catch {
        // ignore
      }
    },
  };
}
