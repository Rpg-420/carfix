import React, { useMemo } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText, Card, EmptyState, Icon, Row, SectionHeader } from '../components/ui';
import { AppHeader, RecordCard, Screen, VehicleSelector, currentJalaliMonthRange } from '../components/domain';
import { useApp } from '../state/AppContext';
import { colors, spacing } from '../theme';
import { fa, faNumber, formatToman } from '../lib/persian';

export function HistoryScreen() {
  const { data, selectedVehicle, openVehicleModal, openRecordModal, deleteRecord } = useApp();
  const records = useMemo(
    () => (selectedVehicle ? data.records.filter((record) => record.vehicleId === selectedVehicle.id) : [])
      .sort((a, b) => b.date.localeCompare(a.date)),
    [data.records, selectedVehicle],
  );
  const monthRange = currentJalaliMonthRange();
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

  return (
    <Screen>
      <AppHeader title="سوابق سرویس" subtitle="تاریخچهٔ نگهداری و هزینه‌ها" />
      <VehicleSelector onAdd={() => openVehicleModal()} />

      {selectedVehicle ? (
        <>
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

          <SectionHeader
            title={`همهٔ سوابق (${fa(records.length)})`}
            action="ثبت سرویس"
            onAction={() => openRecordModal({ vehicleId: selectedVehicle.id })}
          />

          {records.length > 0 ? (
            <View style={styles.list}>
              {records.map((record) => (
                <RecordCard
                  key={record.id}
                  record={record}
                  onDelete={() => confirmDelete(record.id, record.title)}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              icon="clipboard-text-clock-outline"
              title="هنوز سابقه‌ای ثبت نشده"
              description="هر سرویس را که انجام می‌دهی ثبت کن تا هزینه و تاریخش برای بعد بماند."
              action="ثبت اولین سرویس"
              onAction={() => openRecordModal({ vehicleId: selectedVehicle.id })}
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

const styles = StyleSheet.create({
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
  list: {
    gap: 11,
  },
});