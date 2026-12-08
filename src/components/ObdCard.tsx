import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Icon, Input, Row } from './ui';
import { useApp } from '../state/AppContext';
import { Elm327Client } from '../lib/obdClient';
import { colors, radius } from '../theme';
import { fa, faNumber } from '../lib/persian';

export function ObdCard() {
  const { selectedVehicle, updateVehicle } = useApp();
  const [host, setHost] = useState('192.168.0.10');
  const [port, setPort] = useState('35000');
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [vin, setVin] = useState<string>();
  const [dtcs, setDtcs] = useState<string[]>([]);
  const [rpm, setRpm] = useState<number>();
  const [speed, setSpeed] = useState<number>();
  const clientRef = useRef<Elm327Client | null>(null);

  useEffect(() => () => clientRef.current?.disconnect(), []);

  const disconnect = () => {
    clientRef.current?.disconnect();
    clientRef.current = null;
    setConnected(false);
    setRpm(undefined);
    setSpeed(undefined);
  };

  const connect = async () => {
    const client = new Elm327Client(host.trim(), Number(port) || 35000);
    try {
      setBusy(true);
      await client.connect();
      await client.initialize();
      clientRef.current = client;
      setConnected(true);
      setVin(await client.readVin().catch(() => undefined));
      setDtcs(await client.readDtcs().catch(() => []));
      setRpm(await client.readRpm().catch(() => undefined));
      setSpeed(await client.readSpeed().catch(() => undefined));
    } catch {
      client.disconnect();
      Alert.alert('OBD-II', 'اتصال برقرار نشد. به وای‌فای ELM327 وصل باش و نشانی/پورت را بررسی کن.');
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    const client = clientRef.current;
    if (!client) return;
    setBusy(true);
    setRpm(await client.readRpm().catch(() => undefined));
    setSpeed(await client.readSpeed().catch(() => undefined));
    setDtcs(await client.readDtcs().catch(() => []));
    setBusy(false);
  };

  const saveVin = () => {
    if (!selectedVehicle || !vin) return;
    updateVehicle(selectedVehicle.id, { vin });
    Alert.alert('OBD-II', `شمارهٔ شاسی روی ${selectedVehicle.name} ذخیره شد.`);
  };

  return (
    <Card style={styles.card}>
      <Row style={styles.header}>
        <View style={styles.icon}><Icon name="car-connected" size={23} color={colors.info} /></View>
        <View style={styles.headerText}>
          <AppText bold size={15}>اتصال OBD-II</AppText>
          <AppText muted size={11}>ELM327 وای‌فای؛ خواندن VIN، خطاها و دادهٔ زنده</AppText>
        </View>
      </Row>
      <Row style={styles.connectionRow}>
        <Input value={host} onChangeText={setHost} placeholder="192.168.0.10" autoCapitalize="none" autoCorrect={false} style={styles.hostInput} />
        <Input value={port} onChangeText={setPort} placeholder="35000" keyboardType="number-pad" style={styles.portInput} />
      </Row>
      {connected ? (
        <>
          <Row style={styles.statsRow}>
            <View style={styles.stat}><AppText muted size={11}>دور موتور</AppText><AppText bold size={16}>{rpm !== undefined ? faNumber(rpm) : '—'}</AppText></View>
            <View style={styles.stat}><AppText muted size={11}>سرعت</AppText><AppText bold size={16}>{speed !== undefined ? `${faNumber(speed)} km/h` : '—'}</AppText></View>
            <View style={styles.stat}><AppText muted size={11}>خطاها</AppText><AppText bold size={16}>{fa(dtcs.length)}</AppText></View>
          </Row>
          {vin ? <AppText muted size={12}>VIN: {vin}</AppText> : null}
          {dtcs.length > 0 ? <AppText color={colors.warning} size={12}>{dtcs.join('، ')}</AppText> : <AppText color={colors.success} size={12}>خطای ذخیره‌شده‌ای خوانده نشد.</AppText>}
          <Row style={styles.actions}>
            <Button title="به‌روزرسانی" icon="refresh" variant="secondary" onPress={() => void refresh()} disabled={busy} style={styles.action} />
            {vin ? <Button title="ذخیره VIN" icon="content-save-outline" variant="secondary" onPress={saveVin} style={styles.action} /> : null}
            <Button title="قطع" icon="lan-disconnect" variant="destructive" onPress={disconnect} style={styles.action} />
          </Row>
        </>
      ) : (
        <Button title="اتصال به ELM327" icon="lan-connect" variant="brand" onPress={() => void connect()} disabled={busy} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
  },
  header: {
    gap: 11,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.infoSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  connectionRow: {
    gap: 8,
  },
  hostInput: {
    flex: 1,
  },
  portInput: {
    width: 100,
  },
  statsRow: {
    gap: 8,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.secondary,
    borderRadius: radius.field,
    padding: 11,
    alignItems: 'center',
    gap: 3,
  },
  actions: {
    gap: 8,
  },
  action: {
    flex: 1,
  },
});
