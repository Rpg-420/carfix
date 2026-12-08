import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, EmptyState, Icon, Input, Row, SectionHeader, type IconName } from '../components/ui';
import { AppHeader, RecordCard, Screen, VehicleSelector, currentJalaliMonthRange, currentJalaliYearRange } from '../components/domain';
import { useApp } from '../state/AppContext';
import { colors, spacing } from '../theme';
import { fa, faNumber, formatToman } from '../lib/persian';
import { exportHistoryCsv, exportHistoryPdf } from '../lib/export';

export function HistoryScreen() {
  const { data, selectedVehicle, openVehicleModal, openRecordModal, deleteRecord } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'month' | 'year' | 'attachments'>('all');
  const [busy, setBusy] = useState(false);
  const records = useMemo(
    () => (selectedVehicle ? data.records.filter((record) => record.vehicleId === selectedVehicle.id) : [])
      .sort((a, b) => b.date.localeCompare(a.date)),
    [data.records, selectedVehicle],
  );
  const monthRange = currentJalaliMonthRange();
  const yearRange = currentJalaliYearRange();
  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((record) => {
      const matchesQuery = !q
        || record.title.toLowerCase().includes(q)
        || (record.notes ?? '').toLowerCase().includes(q)
        || (record.shopName ?? '').toLowerCase().includes(q);
      const matchesFilter = filter === 'all'
        ? true
        : filter === 'attachments'
          ? (record.attachments?.length ?? 0) > 0
          : filter === 'month'
            ? record.date >= monthRange.start && record.date < monthRange.end
            : record.date >= yearRange.start && record.date < yearRange.end;
      return matchesQuery && matchesFilter;
    });
  }, [records, query, filter, monthRange.start, monthRange.end, yearRange.start, yearRange.end]);
  const totalCost = records.reduce((sum, record) => sum + record.cost, 0);
  const monthCost = records
    .filter((record) => record.date >= monthRange.start && record.date < monthRange.end)
    .reduce((sum, record) => sum + record.cost, 0);

  const confirmDelete = (id: string, title: string) => {
    Alert.alert('حذف سابقه', `«${title}» از سوابق حذف شود؟`, [
      { text: 'انصراف', style: 'cancel' },
      { text: 'حذف', style: 'destructive', onPress: () => deleteRecord(id) },
    ]);
  };

  const exportPdf = async () => {
    if (!selectedVehicle) return;
    try {
      setBusy(true);
      await exportHistoryPdf(selectedVehicle, filteredRecords);
    } catch {
      Alert.alert('خطا', 'ساخت PDF ممکن نشد.');
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async () => {
    if (!selectedVehicle) return;
    try {
      setBusy(true);
      await exportHistoryCsv(selectedVehicle, filteredRecords);
    } catch {
      Alert.alert('خطا', 'ساخت CSV ممکن نشد.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <AppHeader title="سوابق سرویس" subtitle="تاریخچهٔ نگهداری و هزینه‌ها" />
      <VehicleSelector onAdd={() => openVehicleModal()} />

      {selectedVehicle ? (
        <>
          <Input value={query} onChangeText={setQuery} placeholder="جست‌وجو در عنوان، یادداشت یا تعمیرگاه" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
            <FilterChip label="همه" active={filter === 'all'} onPress={() => setFilter('all')} />
            <FilterChip label="این ماه" active={filter === 'month'} onPress={() => setFilter('month')} />
            <FilterChip label="امسال" active={filter === 'year'} onPress={() => setFilter('year')} />
            <FilterChip label="دارای فاکتور" active={filter === 'attachments'} onPress={() => setFilter('attachments')} icon="paperclip" />
          </ScrollView>
          <Row style={styles.summaryRow}>
            <Card style={styles.summaryCard}>
              <View style={[styles.summaryIcon, { backgroundColor: colors.brandSoft }]}>
                <Icon name="wallet-outline" size={21} color={colors.brand} />
              </View>
              <AppText muted size={11}>هزینهٔ این ماه</AppText>
              <AppText bold size={16}>{formatToman(monthCost)}</AppText>
            </Card>
            <Card style={styles.summaryCard}>
              <View style={[styles.summaryIcon, { backgroundColor: colors.infoSoft }]}>
                <Icon name="chart-box-outline" size={21} color={colors.info} />
              </View>
              <AppText muted size={11}>مجموع هزینه‌ها</AppText>
              <AppText bold size={16}>{formatToman(totalCost)}</AppText>
            </Card>
          </Row>

          <Row style={styles.exportRow}>
            <Button title="خروجی PDF" icon="file-pdf-box" variant="secondary" onPress={() => void exportPdf()} disabled={busy} style={styles.exportButton} />
            <Button title="خروجی CSV" icon="file-delimited-outline" variant="secondary" onPress={() => void exportCsv()} disabled={busy} style={styles.exportButton} />
          </Row>

          <SectionHeader
            title={`همهٔ سوابق (${fa(filteredRecords.length)})`}
            action="ثبت سرویس"
            onAction={() => openRecordModal({ vehicleId: selectedVehicle.id })}
          />

          {filteredRecords.length > 0 ? (
            <View style={styles.list}>
              {filteredRecords.map((record) => (
                <RecordCard
                  key={record.id}
                  record={record}
                  onDelete={() => confirmDelete(record.id, record.title)}
                  onEdit={() => openRecordModal({ recordId: record.id })}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              icon="clipboard-text-clock-outline"
              title={records.length > 0 ? 'موردی پیدا نشد' : 'هنوز سابقه‌ای ثبت نشده'}
              description={records.length > 0 ? 'عبارت جست‌وجو یا فیلتر را تغییر بده.' : 'هر سرویس را که انجام می‌دهی ثبت کن تا هزینه و تاریخش برای بعد بماند.'}
              action={records.length > 0 ? 'نمایش همه' : 'ثبت اولین سرویس'}
              onAction={records.length > 0 ? () => { setQuery(''); setFilter('all'); } : () => openRecordModal({ vehicleId: selectedVehicle.id })}
            />
          )}
        </>
      ) : (
        <EmptyState
          icon="car-side"
          title="اول یک خودرو اضافه کن"
          description="سوابق و هزینه‌های هر خودرو جداگانه نگه داشته می‌شوند."
          action="افزودن خودرو"
          onAction={() => openVehicleModal()}
        />
      )}
    </Screen>
  );
}

function FilterChip({ label, active, onPress, icon }: { label: string; active: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} style={[styles.filterChip, active && styles.filterChipActive]}>
      {icon ? <Icon name={icon} size={15} color={active ? colors.brandForeground : colors.mutedForeground} /> : null}
      <AppText bold={active} color={active ? colors.brandForeground : colors.foreground} size={12}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  filtersRow: {
    gap: 8,
    paddingLeft: 4,
  },
  filterChip: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.secondary,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  summaryRow: {
    gap: 10,
    alignItems: 'stretch',
  },
  summaryCard: {
    flex: 1,
    padding: 15,
    gap: 7,
    alignItems: 'flex-end',
  },
  summaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  exportRow: {
    gap: 9,
  },
  exportButton: {
    flex: 1,
  },
  list: {
    gap: 11,
  },
});