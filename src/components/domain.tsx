import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Badge, Card, Icon, IconButton, Progress, Row, type IconName } from './ui';
import { colors, radius, spacing } from '../theme';
import { useApp } from '../state/AppContext';
import type { ServicePlan, ServiceRecord, Vehicle } from '../types';
import { getPlanDueInfo } from '../lib/service';
import { predictMileageDue } from '../lib/prediction';
import { fa, faNumber, formatMileage, formatToman } from '../lib/persian';
import { formatJalali, parseISODate, todayISO, toGregorian, toISODate, toJalali } from '../lib/jalali';

export function Screen({
  children,
  scroll = true,
  contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const content = (
    <View style={[styles.screenContent, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 110 }, contentStyle]}>
      {children}
    </View>
  );
  return (
    <View style={styles.screen}>
      {scroll ? (
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {content}
        </ScrollView>
      ) : content}
    </View>
  );
}

export function AppHeader({ title = 'خودرویار', subtitle = 'سرویس‌ها، سر وقت', onSettings }: { title?: string; subtitle?: string; onSettings?: () => void }) {
  return (
    <Row style={styles.appHeader}>
      <Row style={styles.brandWrap}>
        <View style={styles.logo}>
          <Image source={require('../../assets/logo.png')} style={styles.logoImage} />
        </View>
        <View style={styles.brandText}>
          <AppText bold size={21}>{title}</AppText>
          <AppText muted size={12}>{subtitle}</AppText>
        </View>
      </Row>
      {onSettings ? <IconButton name="cog-outline" onPress={onSettings} accessibilityLabel="تنظیمات" /> : null}
    </Row>
  );
}

export function VehicleSelector({ onAdd }: { onAdd?: () => void }) {
  const { data, selectedVehicle, setSelectedVehicleId } = useApp();
  if (data.vehicles.length === 0) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.vehicleSelector}>
      {data.vehicles.map((vehicle) => {
        const active = vehicle.id === selectedVehicle?.id;
        return (
          <Pressable key={vehicle.id} onPress={() => setSelectedVehicleId(vehicle.id)} style={[styles.vehicleChip, active && styles.vehicleChipActive]}>
            <Icon name="car-side" size={18} color={active ? colors.brandForeground : colors.mutedForeground} />
            <AppText bold={active} color={active ? colors.brandForeground : colors.foreground} size={13}>{vehicle.name}</AppText>
          </Pressable>
        );
      })}
      {onAdd ? (
        <Pressable onPress={onAdd} style={styles.addVehicleChip}>
          <Icon name="plus" size={18} color={colors.brand} />
          <AppText bold color={colors.brand} size={13}>خودرو</AppText>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

export function statusMeta(status: 'overdue' | 'soon' | 'ok') {
  return {
    overdue: { label: 'موعد گذشته', tone: 'destructive' as const, color: colors.destructive, icon: 'alert-circle' as IconName },
    soon: { label: 'نزدیک موعد', tone: 'warning' as const, color: colors.warning, icon: 'clock-alert-outline' as IconName },
    ok: { label: 'سر وقت', tone: 'success' as const, color: colors.success, icon: 'check-circle-outline' as IconName },
  }[status];
}

export function serviceIcon(icon?: string): IconName {
  const icons: Record<string, IconName> = {
    oil: 'oil',
    filter: 'filter-variant',
    air: 'air-filter',
    spark: 'flash',
    brake: 'car-brake-alert',
    coolant: 'coolant-temperature',
    gearbox: 'car-shift-pattern',
    belt: 'engine-outline',
    tire: 'car-tire-alert',
    battery: 'car-battery',
    alignment: 'car-traction-control',
  };
  return icons[icon ?? ''] ?? 'wrench-outline';
}

export function formatInterval(plan: ServicePlan): string {
  const parts: string[] = [];
  if (plan.intervalKm) parts.push(`هر ${faNumber(plan.intervalKm)} کیلومتر`);
  if (plan.intervalMonths) parts.push(`هر ${fa(plan.intervalMonths)} ماه`);
  return parts.join(' یا ');
}

export function formatDueText(plan: ServicePlan, vehicle: Vehicle): string {
  const info = getPlanDueInfo(plan, vehicle);
  const parts: string[] = [];
  if (info.daysLeft !== undefined) {
    if (info.daysLeft < 0) parts.push(`${fa(Math.abs(info.daysLeft))} روز گذشته`);
    else if (info.daysLeft === 0) parts.push('موعد امروز');
    else parts.push(`${fa(info.daysLeft)} روز مانده`);
  }
  if (info.kmLeft !== undefined) {
    if (info.kmLeft < 0) parts.push(`${faNumber(Math.abs(info.kmLeft))} کیلومتر گذشته`);
    else parts.push(`${faNumber(info.kmLeft)} کیلومتر مانده`);
  }
  return parts.join(' • ');
}

export function PlanCard({ plan, vehicle, onComplete, onEdit, compact = false }: {
  plan: ServicePlan;
  vehicle: Vehicle;
  onComplete?: () => void;
  onEdit?: () => void;
  compact?: boolean;
}) {
  const info = getPlanDueInfo(plan, vehicle);
  const meta = statusMeta(info.status);
  const { data } = useApp();
  const prediction = predictMileageDue(plan, vehicle, data.records);
  return (
    <Card style={[styles.planCard, compact && styles.planCardCompact]}>
      <Row style={styles.planHeader}>
        <Row style={styles.planTitleWrap}>
          <View style={[styles.planIcon, { backgroundColor: info.status === 'overdue' ? colors.destructiveSoft : info.status === 'soon' ? colors.warningSoft : colors.brandSoft }]}>
            <Icon name={serviceIcon(plan.icon)} size={23} color={meta.color} />
          </View>
          <View style={styles.planTitleText}>
            <AppText bold size={16}>{plan.title}</AppText>
            <AppText muted size={12}>{formatInterval(plan)}</AppText>
          </View>
        </Row>
        <Badge label={meta.label} tone={meta.tone} icon={meta.icon} />
      </Row>

      <View style={styles.planProgress}>
        <Row style={styles.progressLabels}>
          <AppText muted size={12}>{formatDueText(plan, vehicle)}</AppText>
          <AppText bold color={meta.color} size={12}>{fa(Math.round(info.progress * 100))}٪</AppText>
        </Row>
        <Progress value={info.progress} color={meta.color} />
      </View>

      {!compact ? (
        <Row style={styles.planDates}>
          {info.nextDueDate ? (
            <Row style={styles.planDateItem}>
              <Icon name="calendar-month-outline" size={16} color={colors.mutedForeground} />
              <AppText muted size={12}>{formatJalali(parseISODate(info.nextDueDate), { year: false })}</AppText>
            </Row>
          ) : null}
          {info.nextDueMileage !== undefined ? (
            <Row style={styles.planDateItem}>
              <Icon name="speedometer" size={16} color={colors.mutedForeground} />
              <AppText muted size={12}>{formatMileage(info.nextDueMileage)}</AppText>
            </Row>
          ) : null}
        </Row>
      ) : null}

      {!compact && prediction && info.kmLeft !== undefined && info.kmLeft > 0 ? (
        <Row style={styles.predictionBox}>
          <Icon name="chart-timeline-variant" size={16} color={colors.info} />
          <AppText muted size={11}>
            با رانندگی فعلی: حدود {fa(prediction.daysLeft)} روز دیگر ({formatJalali(parseISODate(prediction.date), { year: false })})
          </AppText>
        </Row>
      ) : null}

      {(onComplete || onEdit) ? (
        <Row style={styles.planActions}>
          {onComplete ? <ButtonLike title="ثبت سرویس" icon="check" onPress={onComplete} primary /> : null}
          {onEdit ? <IconButton name="pencil-outline" onPress={onEdit} size={42} iconSize={19} accessibilityLabel="ویرایش یادآور" /> : null}
        </Row>
      ) : null}
    </Card>
  );
}

function ButtonLike({ title, icon, onPress, primary }: { title: string; icon: IconName; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.planAction, primary && styles.planActionPrimary]}>
      <Icon name={icon} size={18} color={primary ? colors.brandForeground : colors.foreground} />
      <AppText bold color={primary ? colors.brandForeground : colors.foreground} size={13}>{title}</AppText>
    </Pressable>
  );
}

export function RecordCard({ record, vehicleName, onDelete, onEdit }: { record: ServiceRecord; vehicleName?: string; onDelete?: () => void; onEdit?: () => void }) {
  return (
    <Card style={styles.recordCard}>
      <Row style={styles.recordHeader}>
        <Row style={styles.recordTitleWrap}>
          <View style={styles.recordIcon}>
            <Icon name="clipboard-check-outline" size={21} color={colors.success} />
          </View>
          <View style={styles.recordTitleText}>
            <AppText bold size={15}>{record.title}</AppText>
            <AppText muted size={12}>{vehicleName ? `${vehicleName} • ` : ''}{formatJalali(parseISODate(record.date))}</AppText>
          </View>
        </Row>
        <Row style={styles.recordActions}>
          {onEdit ? <IconButton name="pencil-outline" onPress={onEdit} size={36} iconSize={18} color={colors.mutedForeground} background="transparent" accessibilityLabel="ویرایش سابقه" /> : null}
          {onDelete ? <IconButton name="trash-can-outline" onPress={onDelete} size={36} iconSize={18} color={colors.mutedForeground} background="transparent" accessibilityLabel="حذف سابقه" /> : null}
        </Row>
      </Row>
      <Row style={styles.recordMeta}>
        <Row style={styles.recordMetaItem}>
          <Icon name="speedometer" size={16} color={colors.mutedForeground} />
          <AppText muted size={12}>{formatMileage(record.mileage)}</AppText>
        </Row>
        <AppText bold color={record.cost > 0 ? colors.brand : colors.mutedForeground} size={13}>
          {record.cost > 0 ? formatToman(record.cost) : 'بدون هزینه'}
        </AppText>
      </Row>
      {record.notes ? <AppText muted size={12} style={styles.recordNotes}>{record.notes}</AppText> : null}
      {record.attachments && record.attachments.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recordAttachments}>
          {record.attachments.map((uri) => (
            <Image key={uri} source={{ uri }} style={styles.recordAttachmentImage} />
          ))}
        </ScrollView>
      ) : null}
    </Card>
  );
}

export function currentJalaliMonthRange(now = new Date()) {
  const j = toJalali(now);
  const start = toISODate(toGregorian(j.jy, j.jm, 1));
  const nextMonth = j.jm === 12 ? toGregorian(j.jy + 1, 1, 1) : toGregorian(j.jy, j.jm + 1, 1);
  return { start, end: toISODate(nextMonth) };
}

export function currentJalaliYearRange(now = new Date()) {
  const j = toJalali(now);
  const start = toISODate(toGregorian(j.jy, 1, 1));
  const end = toISODate(toGregorian(j.jy + 1, 1, 1));
  return { start, end };
}

export function isToday(iso: string) {
  return iso === todayISO();
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  appHeader: {
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  brandWrap: {
    gap: 11,
  },
  brandText: {
    alignItems: 'flex-end',
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: 46,
    height: 46,
  },
  vehicleSelector: {
    gap: 8,
    paddingLeft: 4,
  },
  vehicleChip: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 7,
  },
  vehicleChipActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  addVehicleChip: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.brand,
    borderStyle: 'dashed',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
  },
  planCard: {
    gap: 15,
  },
  planCardCompact: {
    padding: 16,
  },
  planHeader: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  planTitleWrap: {
    flex: 1,
    gap: 11,
  },
  planTitleText: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 1,
  },
  planIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planProgress: {
    gap: 8,
  },
  progressLabels: {
    justifyContent: 'space-between',
    gap: 8,
  },
  planDates: {
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
    gap: 14,
  },
  planDateItem: {
    gap: 5,
  },
  predictionBox: {
    gap: 7,
    backgroundColor: colors.infoSoft,
    borderRadius: radius.field,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  planActions: {
    gap: 9,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 13,
  },
  planAction: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.control,
    backgroundColor: colors.secondary,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  planActionPrimary: {
    backgroundColor: colors.brand,
  },
  recordCard: {
    padding: 16,
    gap: 12,
  },
  recordHeader: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  recordTitleWrap: {
    flex: 1,
    gap: 10,
  },
  recordTitleText: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 1,
  },
  recordIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordMeta: {
    justifyContent: 'space-between',
    gap: 8,
    paddingRight: 52,
  },
  recordMetaItem: {
    gap: 5,
  },
  recordNotes: {
    paddingRight: 52,
    lineHeight: 23,
  },
  recordAttachments: {
    gap: 8,
    paddingRight: 52,
  },
  recordAttachmentImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: colors.secondary,
  },
  recordActions: {
    flexDirection: 'row-reverse',
    gap: 2,
  },
});