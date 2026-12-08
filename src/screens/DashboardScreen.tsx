import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card, EmptyState, Icon, Row, SectionHeader } from '../components/ui';
import { AppHeader, PlanCard, RecordCard, Screen, VehicleSelector, currentJalaliMonthRange, formatDueText, statusMeta } from '../components/domain';
import { useApp } from '../state/AppContext';
import { colors, radius, spacing } from '../theme';
import { getPlanDueInfo, getVehicleSummary, sortPlansByUrgency } from '../lib/service';
import { fa, faNumber, formatMileage, formatToman } from '../lib/persian';
import { todayISO } from '../lib/jalali';

export function DashboardScreen({ onOpenSettings, onOpenServices, onOpenHistory }: { onOpenSettings: () => void; onOpenServices: () => void; onOpenHistory: () => void }) {
  const { data, selectedVehicle, openVehicleModal, openPlanModal, openRecordModal, openMileageModal, loadSampleData } = useApp();

  const vehiclePlans = useMemo(
    () => selectedVehicle ? data.plans.filter((plan) => plan.vehicleId === selectedVehicle.id) : [],
    [data.plans, selectedVehicle],
  );
  const sortedPlans = useMemo(
    () => selectedVehicle ? sortPlansByUrgency(vehiclePlans, selectedVehicle) : [],
    [vehiclePlans, selectedVehicle],
  );
  const records = useMemo(
    () => selectedVehicle ? data.records.filter((record) => record.vehicleId === selectedVehicle.id) : [],
    [data.records, selectedVehicle],
  );
  const monthRange = currentJalaliMonthRange();
  const monthCost = records
    .filter((record) => record.date >= monthRange.start && record.date < monthRange.end)
    .reduce((sum, record) => sum + record.cost, 0);

  if (!selectedVehicle) {
    return (
      <Screen>
        <AppHeader onSettings={onOpenSettings} />
        <EmptyState
          icon="car-side"
          title="خودرویت رو اضافه کن"
          description="کیلومتر و برنامهٔ سرویس‌ها را ثبت کن؛ خودرویار خودش موعدها را حساب می‌کند و یادت می‌اندازد."
          action="افزودن اولین خودرو"
          onAction={() => openVehicleModal()}
          secondaryAction="دیدن با دادهٔ نمونه"
          onSecondaryAction={loadSampleData}
        />
        <FeatureHints />
      </Screen>
    );
  }

  const summary = getVehicleSummary(vehiclePlans, selectedVehicle);
  const nextPlan = sortedPlans[0];
  const attentionCount = summary.overdue + summary.soon;

  return (
    <Screen>
      <AppHeader onSettings={onOpenSettings} />
      <VehicleSelector onAdd={() => openVehicleModal()} />

      <Card style={styles.heroCard}>
        <View style={styles.heroGlow} />
        <Row style={styles.heroTop}>
          <Row style={styles.heroTitleWrap}>
            <View style={styles.heroCarIcon}>
              <Icon name="car-sports" size={30} color={colors.brand} />
            </View>
            <View style={styles.heroTitleText}>
              <AppText bold size={22}>{selectedVehicle.name}</AppText>
              <AppText muted size={13}>{[selectedVehicle.model, selectedVehicle.plate].filter(Boolean).join(' • ') || 'خودروی من'}</AppText>
            </View>
          </Row>
          {attentionCount > 0 ? (
            <View style={styles.attentionBadge}>
              <Icon name="bell-ring" size={15} color={colors.warning} />
              <AppText bold color={colors.warning} size={12}>{fa(attentionCount)} مورد</AppText>
            </View>
          ) : (
            <View style={styles.okBadge}>
              <Icon name="check-circle" size={16} color={colors.success} />
              <AppText bold color={colors.success} size={12}>همه‌چیز اوکی</AppText>
            </View>
          )}
        </Row>

        <View style={styles.mileageBlock}>
          <AppText muted size={12}>کیلومتر فعلی</AppText>
          <Row style={styles.mileageRow}>
            <AppText bold size={34} style={styles.mileageNumber}>{faNumber(selectedVehicle.mileage)}</AppText>
            <AppText muted size={14}>کیلومتر</AppText>
          </Row>
        </View>

        <Row style={styles.heroActions}>
          <Button title="به‌روزرسانی کیلومتر" icon="speedometer" variant="brand" onPress={() => openMileageModal(selectedVehicle.id)} style={styles.heroPrimaryAction} />
          <Button title="ثبت سرویس" icon="plus" variant="secondary" onPress={() => openRecordModal({ vehicleId: selectedVehicle.id })} style={styles.heroSecondaryAction} />
        </Row>
      </Card>

      <Row style={styles.statsRow}>
        <StatCard icon="alert-circle-outline" color={colors.destructive} background={colors.destructiveSoft} value={fa(summary.overdue)} label="موعد گذشته" />
        <StatCard icon="clock-alert-outline" color={colors.warning} background={colors.warningSoft} value={fa(summary.soon)} label="نزدیک موعد" />
        <StatCard icon="wallet-outline" color={colors.brand} background={colors.brandSoft} value={faNumber(monthCost)} label="تومان این ماه" smallValue />
      </Row>

      {nextPlan ? (
        <View style={styles.section}>
          <SectionHeader title="سرویس بعدی" action="همهٔ یادآورها" onAction={onOpenServices} />
          <PlanCard
            plan={nextPlan}
            vehicle={selectedVehicle}
            onComplete={() => openRecordModal({ planId: nextPlan.id, vehicleId: selectedVehicle.id })}
            onEdit={() => openPlanModal(nextPlan.id)}
          />
        </View>
      ) : (
        <Card style={styles.noPlanCard}>
          <Row style={styles.noPlanContent}>
            <View style={styles.noPlanIcon}><Icon name="bell-plus-outline" size={26} color={colors.brand} /></View>
            <View style={styles.noPlanText}>
              <AppText bold size={16}>هنوز یادآوری نساختی</AppText>
              <AppText muted size={12}>برای روغن، فیلتر، لاستیک یا هر سرویس دیگری یادآور بساز.</AppText>
            </View>
          </Row>
          <Button title="ساخت یادآور سرویس" icon="plus" variant="brand" onPress={() => openPlanModal(undefined, selectedVehicle.id)} />
        </Card>
      )}

      {sortedPlans.length > 1 ? (
        <View style={styles.section}>
          <SectionHeader title="وضعیت سرویس‌ها" />
          {sortedPlans.slice(1, 4).map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              vehicle={selectedVehicle}
              compact
              onComplete={() => openRecordModal({ planId: plan.id, vehicleId: selectedVehicle.id })}
              onEdit={() => openPlanModal(plan.id)}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeader title="آخرین سوابق" action={records.length ? 'مشاهده همه' : undefined} onAction={onOpenHistory} />
        {records.length > 0 ? (
          [...records].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2).map((record) => (
            <RecordCard
                  key={record.id}
                  record={record}
                  onEdit={() => openRecordModal({ recordId: record.id })}
                />
          ))
        ) : (
          <Card style={styles.emptyRecords}>
            <Icon name="clipboard-text-clock-outline" size={28} color={colors.mutedForeground} />
            <AppText muted size={13} align="center">هنوز سرویسی ثبت نشده. بعد از ثبت، هزینه و تاریخش اینجا می‌ماند.</AppText>
          </Card>
        )}
      </View>
    </Screen>
  );
}

function StatCard({ icon, color, background, value, label, smallValue }: { icon: React.ComponentProps<typeof Icon>['name']; color: string; background: string; value: string; label: string; smallValue?: boolean }) {
  return (
    <Card style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: background }]}>
        <Icon name={icon} size={19} color={color} />
      </View>
      <AppText bold size={smallValue ? 15 : 22} style={styles.statValue} numberOfLines={1}>{value}</AppText>
      <AppText muted size={10} align="center">{label}</AppText>
    </Card>
  );
}

function FeatureHints() {
  const features = [
    { icon: 'calendar-clock', title: 'دو نوع یادآور', text: 'هم‌زمان بر اساس تاریخ و کیلومتر' },
    { icon: 'database-lock-outline', title: 'خصوصی و آفلاین', text: 'اطلاعات فقط روی همین گوشی' },
    { icon: 'chart-timeline-variant', title: 'هزینه‌ها یک‌جا', text: 'تاریخچه و هزینهٔ هر سرویس' },
  ] as const;
  return (
    <View style={styles.featureList}>
      {features.map((feature) => (
        <Row key={feature.title} style={styles.featureItem}>
          <View style={styles.featureIcon}><Icon name={feature.icon} size={21} color={colors.brand} /></View>
          <View style={styles.featureText}>
            <AppText bold size={14}>{feature.title}</AppText>
            <AppText muted size={12}>{feature.text}</AppText>
          </View>
        </Row>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    overflow: 'hidden',
    padding: 20,
    gap: 20,
    borderColor: 'rgba(244,166,42,0.20)',
  },
  heroGlow: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(244,166,42,0.07)',
    top: -100,
    left: -60,
  },
  heroTop: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  heroTitleWrap: {
    flex: 1,
    gap: 12,
  },
  heroTitleText: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 1,
  },
  heroCarIcon: {
    width: 56,
    height: 56,
    borderRadius: 19,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attentionBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  okBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  mileageBlock: {
    alignItems: 'flex-end',
    gap: 2,
  },
  mileageRow: {
    gap: 8,
    alignItems: 'baseline',
  },
  mileageNumber: {
    lineHeight: 48,
  },
  heroActions: {
    gap: 10,
  },
  heroPrimaryAction: {
    flex: 1.25,
  },
  heroSecondaryAction: {
    flex: 1,
  },
  statsRow: {
    gap: 9,
    alignItems: 'stretch',
  },
  statCard: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 6,
    borderRadius: 18,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  statValue: {
    maxWidth: '100%',
  },
  section: {
    gap: 11,
  },
  noPlanCard: {
    gap: 16,
  },
  noPlanContent: {
    gap: 12,
  },
  noPlanIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noPlanText: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  emptyRecords: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 26,
  },
  featureList: {
    gap: 10,
  },
  featureItem: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.surface,
    padding: 15,
    gap: 12,
  },
  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 1,
  },
});