import React, { useEffect, useRef, useState } from 'react';
import { Alert, Share, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Icon, Row } from './ui';
import { useApp } from '../state/AppContext';
import { startShopServer, type ShopServerHandle } from '../lib/shopServer';
import { colors, radius, spacing } from '../theme';

export function ShopCard() {
  const { data, addRecord } = useApp();
  const dataRef = useRef(data);
  const addRecordRef = useRef(addRecord);
  const [server, setServer] = useState<ShopServerHandle | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { dataRef.current = data; }, [data]);
  useEffect(() => { addRecordRef.current = addRecord; }, [addRecord]);
  useEffect(() => () => server?.stop(), [server]);

  const start = async () => {
    try {
      setBusy(true);
      const handle = await startShopServer({
        getData: () => dataRef.current,
        onAddRecord: (record) => addRecordRef.current(record),
      });
      setServer(handle);
    } catch {
      Alert.alert('پنل تعمیرگاه', 'راه‌اندازی سرور محلی ممکن نشد. به وای‌فای وصل باش و دوباره تلاش کن.');
    } finally {
      setBusy(false);
    }
  };

  const stop = () => {
    server?.stop();
    setServer(null);
  };

  return (
    <Card style={styles.card}>
      <Row style={styles.header}>
        <View style={styles.icon}><Icon name="store-outline" size={23} color={colors.brand} /></View>
        <View style={styles.headerText}>
          <AppText bold size={15}>پنل تعمیرگاه</AppText>
          <AppText muted size={11}>تعمیرکار روی همان وای‌فای، سرویس را مستقیم در گوشی تو ثبت می‌کند.</AppText>
        </View>
      </Row>
      {server ? (
        <>
          <AppText selectable size={12} style={styles.url}>{server.url}</AppText>
          <Row style={styles.actions}>
            <Button title="اشتراک نشانی" icon="share-variant" variant="secondary" onPress={() => void Share.share({ message: server.url })} style={styles.action} />
            <Button title="توقف" icon="stop-circle-outline" variant="destructive" onPress={stop} style={styles.action} />
          </Row>
        </>
      ) : (
        <Button title="شروع پنل تعمیرگاه" icon="store-outline" variant="brand" onPress={() => void start()} disabled={busy} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 13,
  },
  header: {
    gap: 11,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  url: {
    backgroundColor: colors.secondary,
    borderRadius: radius.field,
    padding: 12,
    lineHeight: 22,
    textAlign: 'left',
  },
  actions: {
    gap: 9,
  },
  action: {
    flex: 1,
  },
});
