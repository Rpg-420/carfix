import TcpSocket from 'react-native-tcp-socket';
import { Elm327Base } from './elm327Base';

type TcpSocketClient = ReturnType<typeof TcpSocket.createConnection>;

export class Elm327Client extends Elm327Base {
  private socket?: TcpSocketClient;

  constructor(private host: string, private port = 35000) {
    super();
  }

  async connect(): Promise<void> {
    if (this.connected) return;
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const socket = TcpSocket.createConnection(
        { host: this.host, port: this.port, connectTimeout: 10000 },
        () => {
          settled = true;
          this.connected = true;
          resolve();
        },
      );
      this.socket = socket;
      socket.setEncoding('utf8');
      socket.on('data', (chunk) => this.handleData(String(chunk)));
      socket.on('error', (error) => {
        const err = error instanceof Error ? error : new Error('اتصال OBD برقرار نشد.');
        if (!settled) {
          settled = true;
          reject(err);
        }
        this.setConnected(false, err);
      });
      socket.on('close', () => {
        this.setConnected(false, new Error('ارتباط OBD بسته شد.'));
      });
    });
  }

  protected async writeRaw(data: string): Promise<void> {
    if (!this.socket || !this.connected) throw new Error('اول به ELM327 وصل شو.');
    this.socket.write(data);
  }

  protected closeTransport(): void {
    try {
      this.socket?.destroy();
    } catch {
      // ignore
    }
    this.socket = undefined;
  }
}
