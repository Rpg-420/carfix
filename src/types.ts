export type Vehicle = {
  id: string;
  name: string;
  model?: string;
  plate?: string;
  mileage: number;
  mileageUpdatedAt: string;
  createdAt: string;
  color?: string;
};

export type ServicePlan = {
  id: string;
  vehicleId: string;
  title: string;
  icon?: string;
  intervalKm?: number;
  intervalMonths?: number;
  lastServiceDate?: string;
  lastServiceMileage?: number;
  reminderDaysBefore: number;
  reminderKmBefore: number;
  notes?: string;
  createdAt: string;
};

export type ServiceRecord = {
  id: string;
  vehicleId: string;
  planId?: string;
  title: string;
  date: string;
  mileage: number;
  cost: number;
  notes?: string;
  createdAt: string;
};

export type AppSettings = {
  notificationsEnabled: boolean;
  defaultReminderDays: number;
  defaultReminderKm: number;
};

export type AppData = {
  vehicles: Vehicle[];
  plans: ServicePlan[];
  records: ServiceRecord[];
  settings: AppSettings;
};

export const DEFAULT_SETTINGS: AppSettings = {
  notificationsEnabled: true,
  defaultReminderDays: 14,
  defaultReminderKm: 1000,
};

export const EMPTY_DATA: AppData = {
  vehicles: [],
  plans: [],
  records: [],
  settings: DEFAULT_SETTINGS,
};