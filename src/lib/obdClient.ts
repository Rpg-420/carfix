import TcpSocket from 'react-native-tcp-socket';
import { parseDtcs, parseRpm, parseSpeed, parseVin } from './obdProtocol';

type TcpSocketClient = ReturnType<typeof TcpSocket.createConnection>;

type Pending = {
  resolve: (value: string) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class Elm327Client {
  private socket?: TcpSocketClient;
  private buffer = '';
  private pending?: Pending;
  private queue: Promise<unknown> = Promise.resolve();
  private connected = false;

  constructor(private host: string, private port = 35000) {}

  get isConnected() {
    return this.connected;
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
      socket.on('data', (chunk) => this.onData(String(chunk)));
      socket.on('error', (error) => {
        if (!settled) {
          settled = true;
          reject(error instanceof Error ? error : new Error('اتصال OBD برقرار نشد.'));
        }
        this.rejectPending(error instanceof Error ? error : new Error('ارتباط OBD قطع شد.'));
      });
      socket.on('close', () => {
        this.connected = false;
        this.rejectPending(new Error('ارتباط OBD بسته شد.'));
      });
    });
  }

  private onData(chunk: string) {
    this.buffer += chunk;
    if (!this.pending || !this.buffer.includes('>')) return;
    const end = this.buffer.indexOf('>');
    const response = this.buffer.slice(0, end);
    this.buffer = this.buffer.slice(end + 1);
    const pending = this.pending;
    this.pending = undefined;
    clearTimeout(pending.timer);
    pending.resolve(response);
  }

  private rejectPending(error: Error) {
    if (!this.pending) return;
    clearTimeout(this.pending.timer);
    this.pending.reject(error);
    this.pending = undefined;
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const run = this.queue.then(operation, operation);
    this.queue = run.then(() => undefined, () => undefined);
    return run;
  }

  private sendRaw(command: string, timeoutMs = 8000): Promise<string> {
    return this.enqueue(() => new Promise<string>((resolve, reject) => {
      if (!this.socket || !this.connected) {
        reject(new Error('اول به ELM327 وصل شو.'));
        return;
      }
      this.buffer = '';
      const timer = setTimeout(() => {
        this.pending = undefined;
        reject(new Error('پاسخ ELM327 دیر رسید.'));
      }, timeoutMs);
      this.pending = { resolve, reject, timer };
      this.socket.write(`${command}\r`);
    }));
  }

  async initialize(): Promise<void> {
    await this.sendRaw('ATZ', 12000);
    await sleep(900);
    for (const command of ['ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATSP0']) {
      await this.sendRaw(command);
    }
  }

  async readVin(): Promise<string | undefined> {
    return parseVin(await this.sendRaw('0902', 12000));
  }

  async readDtcs(): Promise<string[]> {
    return parseDtcs(await this.sendRaw('03', 12000));
  }

  async readRpm(): Promise<number | undefined> {
    return parseRpm(await this.sendRaw('010C'));
  }

  async readSpeed(): Promise<number | undefined> {
    return parseSpeed(await this.sendRaw('010D'));
  }

  disconnect() {
    this.connected = false;
    this.rejectPending(new Error('ارتباط OBD بسته شد.'));
    try {
      this.socket?.destroy();
    } catch {
      // ignore
    }
    this.socket = undefined;
  }
}
