import RNBluetoothClassic, {
  type BluetoothDevice,
  type BluetoothDeviceReadEvent,
  type BluetoothEventSubscription,
} from 'react-native-bluetooth-classic';
import { Elm327Base } from './elm327Base';

export class BluetoothElm327Client extends Elm327Base {
  private device?: BluetoothDevice;
  private subscription?: BluetoothEventSubscription;
  private disconnectSubscription?: BluetoothEventSubscription;

  constructor(private address: string) {
    super();
  }

  static bondedDevices(): Promise<BluetoothDevice[]> {
    return RNBluetoothClassic.getBondedDevices();
  }

  async connect(): Promise<void> {
    if (this.connected) return;
    try {
      let device: BluetoothDevice;
      try {
        device = await RNBluetoothClassic.connectToDevice(this.address, {
          delimiter: '>',
          charset: 'ascii',
          secureSocket: true,
        });
      } catch {
        device = await RNBluetoothClassic.connectToDevice(this.address, {
          delimiter: '>',
          charset: 'ascii',
          secureSocket: false,
        });
      }
      this.device = device;
      this.subscription = device.onDataReceived((event: BluetoothDeviceReadEvent) => {
        const data = String(event.data ?? '');
        this.handleData(data.includes('>') ? data : `${data}>`);
      });
      this.disconnectSubscription = RNBluetoothClassic.onDeviceDisconnected((event) => {
        if (event.device?.address === this.address) {
          this.setConnected(false, new Error('ارتباط بلوتوث قطع شد.'));
        }
      });
      this.connected = true;
    } catch (error) {
      this.closeTransport();
      this.connected = false;
      throw error;
    }
  }

  protected async writeRaw(data: string): Promise<void> {
    if (!this.device || !this.connected) throw new Error('اول به ELM327 وصل شو.');
    await this.device.write(data, 'ascii');
  }

  protected closeTransport(): void {
    try {
      this.subscription?.remove();
    } catch {
      // ignore
    }
    this.subscription = undefined;
    try {
      this.disconnectSubscription?.remove();
    } catch {
      // ignore
    }
    this.disconnectSubscription = undefined;
    const device = this.device;
    this.device = undefined;
    if (device) {
      void device.disconnect().catch(() => undefined);
    }
  }
}
