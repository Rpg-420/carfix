import test from 'node:test';
import assert from 'node:assert/strict';
import { Elm327Base } from './elm327Base';

class FakeElm327 extends Elm327Base {
  readonly sent: string[] = [];

  constructor(private responses: Record<string, string>) {
    super();
    this.connected = true;
  }

  async connect(): Promise<void> {
    this.connected = true;
  }

  protected async writeRaw(data: string): Promise<void> {
    this.sent.push(data);
    const command = data.trim();
    const response = this.responses[command];
    if (response !== undefined) {
      queueMicrotask(() => this.handleData(response));
    }
  }

  protected closeTransport(): void {
    this.connected = false;
  }
}

const responses = {
  ATZ: 'ELM327 v1.5\r\n>',
  ATE0: 'OK\r\n>',
  ATL0: 'OK\r\n>',
  ATS0: 'OK\r\n>',
  ATH0: 'OK\r\n>',
  ATSP0: 'OK\r\n>',
  '0902': '49 02 01 31 47 31 4A 43 35 34 34 34 52 37 32 35 32 33 34 35\r\n>',
  '03': '43 01 33 00 00\r\n>',
  '010C': '41 0C 1A F8\r\n>',
  '010D': '41 0D 3C\r\n>',
};

test('Elm327Base initializes and reads VIN, DTC, RPM and speed over any transport', async () => {
  const client = new FakeElm327(responses);
  await client.initialize();
  assert.deepEqual(client.sent, ['ATZ\r', 'ATE0\r', 'ATL0\r', 'ATS0\r', 'ATH0\r', 'ATSP0\r']);

  assert.equal(await client.readVin(), '1G1JC5444R7252345');
  assert.deepEqual(await client.readDtcs(), ['P0133']);
  assert.equal(await client.readRpm(), 1726);
  assert.equal(await client.readSpeed(), 60);
});
