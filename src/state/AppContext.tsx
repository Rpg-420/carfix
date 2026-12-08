import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { DEFAULT_SETTINGS, EMPTY_DATA, type AppData, type ServicePlan, type ServiceRecord, type Vehicle } from '../types';
import { loadData, saveData } from '../lib/storage';
import { completeServicePlan, type CompleteServiceInput } from '../lib/service';
import { applyRecordAdd, applyRecordDelete, applyRecordUpdate } from '../lib/records';
import { createSampleData } from '../lib/sample';
import { ensureNotificationPermission, notifyMileageThresholds, syncScheduledNotifications } from '../lib/notifications';
import { getWebdavPassword, uploadBackupToWebdav } from '../lib/webdav';
import { todayISO } from '../lib/jalali';

export type ModalState =
  | { type: 'vehicle'; vehicleId?: string }
  | { type: 'plan'; planId?: string; vehicleId?: string }
  | { type: 'record'; planId?: string; vehicleId?: string; recordId?: string }
  | { type: 'mileage'; vehicleId?: string }
  | null;

type AppContextValue = {
  data: AppData;
  hydrated: boolean;
  selectedVehicle?: Vehicle;
  selectedVehicleId?: string;
  setSelectedVehicleId: (id: string) => void;
  modal: ModalState;
  openVehicleModal: (vehicleId?: string) => void;
  openPlanModal: (planId?: string, vehicleId?: string) => void;
  openRecordModal: (options?: { planId?: string; vehicleId?: string; recordId?: string }) => void;
  openMileageModal: (vehicleId?: string) => void;
  closeModal: () => void;
  addVehicle: (vehicle: Omit<Vehicle, 'id' | 'createdAt' | 'mileageUpdatedAt'>) => Vehicle;
  updateVehicle: (id: string, patch: Partial<Vehicle>) => void;
  deleteVehicle: (id: string) => void;
  addPlan: (plan: Omit<ServicePlan, 'id' | 'createdAt'>) => void;
  updatePlan: (id: string, patch: Partial<ServicePlan>) => void;
  deletePlan: (id: string) => void;
  completePlan: (planId: string, input: Omit<CompleteServiceInput, 'recordId'>) => void;
  addRecord: (record: Omit<ServiceRecord, 'id' | 'createdAt'>) => void;
  deleteRecord: (id: string) => void;
  updateRecord: (id: string, patch: Partial<Omit<ServiceRecord, 'id' | 'createdAt'>>) => void;
  updateMileage: (vehicleId: string, mileage: number) => void;
  updateSettings: (patch: Partial<AppData['settings']>) => Promise<void>;
  replaceData: (data: AppData) => void;
  loadSampleData: () => void;
  resetData: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY_DATA);
  const [hydrated, setHydrated] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | undefined>();
  const [modal, setModal] = useState<ModalState>(null);

  useEffect(() => {
    let active = true;
    loadData().then((stored) => {
      if (!active) return;
      setData(stored);
      setSelectedVehicleId(stored.vehicles[0]?.id);
      setHydrated(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (hydrated) void saveData(data);
  }, [data, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      void syncScheduledNotifications(data).catch(() => undefined);
    }, 500);
    return () => clearTimeout(timer);
  }, [data, hydrated]);

  useEffect(() => {
    if (!hydrated || !data.settings.webdavAutoSync || !data.settings.webdavUrl || !data.settings.webdavUsername) return;
    const timer = setTimeout(() => {
      void (async () => {
        const password = await getWebdavPassword();
        if (!password) return;
        await uploadBackupToWebdav({
          url: data.settings.webdavUrl!,
          username: data.settings.webdavUsername!,
          password,
        }, data);
      })().catch(() => undefined);
    }, 5000);
    return () => clearTimeout(timer);
  }, [data, hydrated]);

  const selectedVehicle = useMemo(
    () => data.vehicles.find((vehicle) => vehicle.id === selectedVehicleId) ?? data.vehicles[0],
    [data.vehicles, selectedVehicleId],
  );

  const addVehicle = useCallback((input: Omit<Vehicle, 'id' | 'createdAt' | 'mileageUpdatedAt'>) => {
    const vehicle: Vehicle = {
      ...input,
      id: makeId(),
      createdAt: todayISO(),
      mileageUpdatedAt: todayISO(),
    };
    setData((current) => ({ ...current, vehicles: [...current.vehicles, vehicle] }));
    setSelectedVehicleId(vehicle.id);
    return vehicle;
  }, []);

  const updateVehicle = useCallback((id: string, patch: Partial<Vehicle>) => {
    setData((current) => ({
      ...current,
      vehicles: current.vehicles.map((vehicle) => vehicle.id === id ? { ...vehicle, ...patch } : vehicle),
    }));
  }, []);

  const deleteVehicle = useCallback((id: string) => {
    setData((current) => {
      const vehicles = current.vehicles.filter((vehicle) => vehicle.id !== id);
      setSelectedVehicleId(vehicles[0]?.id);
      return {
        ...current,
        vehicles,
        plans: current.plans.filter((plan) => plan.vehicleId !== id),
        records: current.records.filter((record) => record.vehicleId !== id),
      };
    });
  }, []);

  const addPlan = useCallback((input: Omit<ServicePlan, 'id' | 'createdAt'>) => {
    const plan: ServicePlan = { ...input, id: makeId(), createdAt: todayISO() };
    const next = { ...data, plans: [...data.plans, plan] };
    setData(next);
    if (data.settings.notificationsEnabled) {
      void ensureNotificationPermission().then((granted) => {
        if (granted) void syncScheduledNotifications(next);
      });
    }
  }, [data]);

  const updatePlan = useCallback((id: string, patch: Partial<ServicePlan>) => {
    setData((current) => ({
      ...current,
      plans: current.plans.map((plan) => plan.id === id ? { ...plan, ...patch } : plan),
    }));
  }, []);

  const deletePlan = useCallback((id: string) => {
    setData((current) => ({
      ...current,
      plans: current.plans.filter((plan) => plan.id !== id),
      records: current.records.map((record) => record.planId === id ? { ...record, planId: undefined } : record),
    }));
  }, []);

  const completePlan = useCallback((planId: string, input: Omit<CompleteServiceInput, 'recordId'>) => {
    const recordId = makeId();
    setData((current) => {
      const plan = current.plans.find((item) => item.id === planId);
      const vehicle = current.vehicles.find((item) => item.id === plan?.vehicleId);
      if (!plan || !vehicle) return current;
      const result = completeServicePlan(plan, vehicle, { ...input, recordId, now: todayISO() });
      return {
        ...current,
        plans: current.plans.map((item) => item.id === planId ? result.plan : item),
        vehicles: current.vehicles.map((item) => item.id === vehicle.id ? result.vehicle : item),
        records: [result.record, ...current.records],
      };
    });
  }, []);

  const addRecord = useCallback((input: Omit<ServiceRecord, 'id' | 'createdAt'>) => {
    const record: ServiceRecord = { ...input, id: makeId(), createdAt: todayISO() };
    setData((current) => applyRecordAdd(current, record));
  }, []);

  const updateRecord = useCallback((id: string, patch: Partial<Omit<ServiceRecord, 'id' | 'createdAt'>>) => {
    setData((current) => applyRecordUpdate(current, id, patch));
  }, []);

  const deleteRecord = useCallback((id: string) => {
    setData((current) => applyRecordDelete(current, id));
  }, []);

  const updateMileage = useCallback((vehicleId: string, mileage: number) => {
    const vehicle = data.vehicles.find((item) => item.id === vehicleId);
    if (!vehicle) return;
    const previousMileage = vehicle.mileage;
    const updated = { ...vehicle, mileage, mileageUpdatedAt: todayISO() };
    setData((current) => ({
      ...current,
      vehicles: current.vehicles.map((item) => item.id === vehicleId ? updated : item),
    }));
    if (data.settings.notificationsEnabled) {
      void notifyMileageThresholds(updated, data.plans, previousMileage).catch(() => undefined);
    }
  }, [data]);

  const updateSettings = useCallback(async (patch: Partial<AppData['settings']>) => {
    if (patch.notificationsEnabled) {
      const granted = await ensureNotificationPermission();
      if (!granted) {
        Alert.alert('اجازهٔ اعلان', 'برای یادآوری، دسترسی اعلان را در تنظیمات گوشی فعال کنید.');
        patch = { ...patch, notificationsEnabled: false };
      }
    }
    setData((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
  }, []);

  const replaceData = useCallback((next: AppData) => {
    setData(next);
    setSelectedVehicleId(next.vehicles[0]?.id);
  }, []);

  const loadSampleData = useCallback(() => replaceData(createSampleData()), [replaceData]);
  const resetData = useCallback(() => replaceData({ ...EMPTY_DATA, settings: DEFAULT_SETTINGS }), [replaceData]);

  const value: AppContextValue = {
    data,
    hydrated,
    selectedVehicle,
    selectedVehicleId: selectedVehicle?.id,
    setSelectedVehicleId,
    modal,
    openVehicleModal: (vehicleId) => setModal({ type: 'vehicle', vehicleId }),
    openPlanModal: (planId, vehicleId) => setModal({ type: 'plan', planId, vehicleId }),
    openRecordModal: (options) => setModal({ type: 'record', ...options }),
    openMileageModal: (vehicleId) => setModal({ type: 'mileage', vehicleId }),
    closeModal: () => setModal(null),
    addVehicle,
    updateVehicle,
    deleteVehicle,
    addPlan,
    updatePlan,
    deletePlan,
    completePlan,
    addRecord,
    deleteRecord,
    updateRecord,
    updateMileage,
    updateSettings,
    replaceData,
    loadSampleData,
    resetData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}