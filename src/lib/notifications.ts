import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppData, ServicePlan, Vehicle } from '../types';
import { getPlanDueInfo } from './service';
import { daysBetween, parseISODate, todayISO } from './jalali';
import { fa, faNumber } from './persian';

const CHANNEL_ID = 'service-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function configureNotifications(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'یادآور سرویس',
      description: 'یادآوری موعد سرویس‌های دوره‌ای خودرو',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 220, 120, 220],
      lightColor: '#F4A62A',
    });
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  await configureNotifications();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

function atNineAM(iso: string): Date {
  const date = parseISODate(iso);
  date.setHours(9, 0, 0, 0);
  return date;
}

function reminderDate(dueISO: string, daysBefore: number): string {
  const date = parseISODate(dueISO);
  date.setDate(date.getDate() - daysBefore);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function scheduleAt(date: Date, title: string, body: string, data: Record<string, string>) {
  if (date.getTime() <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: 'default',
      ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
    },
  });
}

/** Date-based reminders are scheduled locally. Mileage reminders are checked on odometer updates. */
export async function syncScheduledNotifications(data: AppData): Promise<void> {
  await configureNotifications();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!data.settings.notificationsEnabled) return;

  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return;

  for (const plan of data.plans) {
    const vehicle = data.vehicles.find((item) => item.id === plan.vehicleId);
    if (!vehicle) continue;
    const info = getPlanDueInfo(plan, vehicle);
    if (!info.nextDueDate) continue;

    const before = Math.max(0, plan.reminderDaysBefore);
    const beforeISO = reminderDate(info.nextDueDate, before);

    if (before > 0) {
      await scheduleAt(
        atNineAM(beforeISO),
        `یادآور سرویس ${vehicle.name}`,
        `${plan.title} — ${fa(before)} روز تا موعد`,
        { planId: plan.id, vehicleId: vehicle.id, kind: 'before-due' },
      );
    }

    await scheduleAt(
      atNineAM(info.nextDueDate),
      `موعد سرویس ${vehicle.name}`,
      `${plan.title} امروز موعدش است.`,
      { planId: plan.id, vehicleId: vehicle.id, kind: 'due-date' },
    );
  }
}

export async function notifyMileageThresholds(
  vehicle: Vehicle,
  plans: ServicePlan[],
  previousMileage: number,
): Promise<void> {
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return;

  for (const plan of plans) {
    if (plan.vehicleId !== vehicle.id || !plan.intervalKm || plan.lastServiceMileage === undefined) continue;
    const nextDueMileage = plan.lastServiceMileage + plan.intervalKm;
    const soonAt = nextDueMileage - Math.max(0, plan.reminderKmBefore);
    const previous = previousMileage;
    const current = vehicle.mileage;

    let title: string | undefined;
    let body: string | undefined;
    if (previous < nextDueMileage && current >= nextDueMileage) {
      title = `کیلومتر سرویس ${vehicle.name} رسید`;
      body = `${plan.title} — کیلومترشمار از ${faNumber(nextDueMileage)} کیلومتر گذشت.`;
    } else if (previous < soonAt && current >= soonAt) {
      title = `سرویس ${vehicle.name} نزدیک است`;
      body = `${plan.title} — کمتر از ${faNumber(plan.reminderKmBefore)} کیلومتر تا موعد مانده.`;
    }

    if (title && body) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: 'default',
          data: { planId: plan.id, vehicleId: vehicle.id, kind: 'mileage' },
          ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
        },
        trigger: null,
      });
    }
  }
}

export function describeNextDue(plan: ServicePlan, vehicle: Vehicle): string {
  const info = getPlanDueInfo(plan, vehicle);
  const parts: string[] = [];
  if (info.daysLeft !== undefined) {
    if (info.daysLeft < 0) parts.push(`${fa(Math.abs(info.daysLeft))} روز گذشته`);
    else if (info.daysLeft === 0) parts.push('امروز');
    else parts.push(`${fa(info.daysLeft)} روز مانده`);
  }
  if (info.kmLeft !== undefined) {
    if (info.kmLeft < 0) parts.push(`${faNumber(Math.abs(info.kmLeft))} کیلومتر گذشته`);
    else parts.push(`${faNumber(info.kmLeft)} کیلومتر مانده`);
  }
  return parts.join(' • ');
}