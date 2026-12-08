import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, EmptyState, Icon, Row } from '../components/ui';
import { AppHeader, PlanCard, Screen, VehicleSelector } from '../components/domain';
import { useApp } from '../state/AppContext';
import { colors, radius, spacing } from '../theme';
import { getPlanDueInfo, sortPlansByUrgency } from '../lib/service';
import { fa } from '../lib/persian';

type Filter = 'all' | 'attention' | 'ok';

export function ServicesScreen() {
  const { data, selectedVehicle, openVehicleModal, openPlanModal, openRecordModal } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const plans = useMemo(
    () => selectedVehicle ? sortPlansByUrgency(data.plans.filter((plan) => plan.vehicleId === selectedVehicle.id), selectedVehicle) : [],
    [data.plans, selectedVehicle],
  );
  const filtered = plans.filter((plan) => {
    if (!selectedVehicle || filter === 'all') return true;
    const status = getPlanDueInfo(plan, selectedVehicle).status;
    return filter === 'attention' ? status !== 'ok' : status === 'ok';
  });

  return (
    <Screen>
      <AppHeader title="یادآورهای سرویس" subtitle="هر سرویس، دو موعد: زمان و کیلومتر" />
      <VehicleSelector onAdd={() => openVehicleModal()} />

      {selectedVehicle ? (
        <>
          <Row style={styles.topRow}>
            <Row style={styles.filters}>
              <FilterChip label="همه" count={plans.length} selected={filter === 'all'} onPress={() => setFilter('all')} />
              <FilterChip label="نیازمند توجه" selected={filter === 'attention'} onPress={() => setFilter('attention')} />
              <FilterChip label="سر وقت" selected={filter === 'ok'} onPress={() => setFilter('ok')} />
            </Row>
            <Pressable onPress={() => openPlanModal(undefined, selectedVehicle.id)} style={styles.addButton}>
              <Icon name="plus" size={22} color={colors.brandForeground} />
            </Pressable>
          </Row>

          {filtered.length > 0 ? (
            <View style={styles.list}>
              {filtered.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  vehicle={selectedVehicle}
                  onComplete={() => openRecordModal({ planId: plan.id, vehicleId: selectedVehicle.id })}
                  onEdit={() => openPlanModal(plan.id)}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              icon={plans.length ? 'filter-off-outline' : 'bell-plus-outline'}
              title={plans.length ? 'موردی در این فیلتر نیست' : 'اولین یادآور را بساز'}
              description={plans.length ? 'فیلتر دیگری را انتخاب کن.' : 'بازهٔ زمانی یا کیلومتری را مشخص کن؛ خودرویار موعد بعدی را حساب می‌کند.'}
              action={plans.length ? undefined : 'ساخت یادآور'}
              onAction={() => openPlanModal(undefined, selectedVehicle.id)}
            />
          )}
        </>
      ) : (
        <EmptyState
          icon="car-side"
          title="اول یک خودرو اضافه کن"
          description="یادآورهای سرویس به خودرو و کیلومترشمار وصل می‌شوند."
          action="افزودن خودرو"
          onAction={() => openVehicleModal()}
        />
      )}
    </Screen>
  );
}

function FilterChip({ label, count, selected, onPress }: { label: string; count?: number; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.filterChip, selected && styles.filterChipSelected]}>
      <AppText bold={selected} color={selected ? colors.brandForeground : colors.mutedForeground} size={12}>
        {label}{count !== undefined ? ` ${fa(count)}` : ''}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topRow: {
    justifyContent: 'space-between',
    gap: 10,
  },
  filters: {
    flex: 1,
    gap: 6,
    flexWrap: 'wrap',
  },
  filterChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipSelected: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  addButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: 12,
  },
});