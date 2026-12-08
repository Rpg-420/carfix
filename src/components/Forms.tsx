import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Badge, Button, Field, Icon, Input, Row } from './ui';
import { ModalSheet } from './ModalSheet';
import { JalaliDateField } from './JalaliDatePicker';
import { useApp } from '../state/AppContext';
import { colors, radius, spacing } from '../theme';
import { fa, faNumber, parseLocalizedNumber } from '../lib/persian';
import { todayISO } from '../lib/jalali';
import { SERVICE_PRESETS } from '../lib/service';
import { pickInvoiceImages } from '../lib/attachments';

function Choice({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress: () => void; icon?: React.ComponentProps<typeof Icon>['name'] }) {
  return (
    <Pressable onPress={onPress} style={[styles.choice, selected && styles.choiceSelected]}>
      {icon ? <Icon name={icon} size={16} color={selected ? colors.brandForeground : colors.mutedForeground} /> : null}
      <AppText bold={selected} color={selected ? colors.brandForeground : colors.foreground} size={12} align="center">
        {label}
      </AppText>
    </Pressable>
  );
}

function VehicleChoices({ value, onChange }: { value?: string; onChange: (id: string) => void }) {
  const { data } = useApp();
  if (data.vehicles.length <= 1) return null;
  return (
    <Field label="خودرو">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choicesRow}>
        {data.vehicles.map((vehicle) => (
          <Choice key={vehicle.id} label={vehicle.name} selected={value === vehicle.id} onPress={() => onChange(vehicle.id)} icon="car-side" />
        ))}
      </ScrollView>
    </Field>
  );
}

export function VehicleForm() {
  const { modal, data, closeModal, addVehicle, updateVehicle, deleteVehicle } = useApp();
  const visible = modal?.type === 'vehicle';
  const vehicle = visible && modal.vehicleId ? data.vehicles.find((item) => item.id === modal.vehicleId) : undefined;
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [plate, setPlate] = useState('');
  const [mileage, setMileage] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName(vehicle?.name ?? '');
    setModel(vehicle?.model ?? '');
    setPlate(vehicle?.plate ?? '');
    setMileage(vehicle ? String(vehicle.mileage) : '');
  }, [visible, vehicle]);

  const save = () => {
    if (!name.trim()) {
      Alert.alert('نام خودرو', 'یک نام برای خودرو وارد کنید؛ مثلاً «پژو ۲۰۶ من».');
      return;
    }
    const parsedMileage = Math.max(0, Math.round(parseLocalizedNumber(mileage)));
    if (vehicle) {
      updateVehicle(vehicle.id, {
        name: name.trim(),
        model: model.trim() || undefined,
        plate: plate.trim() || undefined,
        mileage: parsedMileage,
        mileageUpdatedAt: todayISO(),
      });
    } else {
      addVehicle({
        name: name.trim(),
        model: model.trim() || undefined,
        plate: plate.trim() || undefined,
        mileage: parsedMileage,
        color: colors.brand,
      });
    }
    closeModal();
  };

  const remove = () => {
    if (!vehicle) return;
    Alert.alert('حذف خودرو', `«${vehicle.name}» با همهٔ سرویس‌ها و سوابقش حذف شود؟`, [
      { text: 'انصراف', style: 'cancel' },
      { text: 'حذف', style: 'destructive', onPress: () => { deleteVehicle(vehicle.id); closeModal(); } },
    ]);
  };

  return (
    <ModalSheet
      visible={visible}
      title={vehicle ? 'ویرایش خودرو' : 'افزودن خودرو'}
      subtitle="مشخصات پایه و کیلومتر فعلی"
      onClose={closeModal}
      footer={<Button title={vehicle ? 'ذخیره تغییرات' : 'افزودن خودرو'} icon="check" variant="brand" size="lg" onPress={save} />}
    >
      <Field label="نام خودرو">
        <Input value={name} onChangeText={setName} placeholder="مثلاً پژو ۲۰۶ من" maxLength={40} />
      </Field>
      <Field label="مدل / تیپ" hint="اختیاری">
        <Input value={model} onChangeText={setModel} placeholder="مثلاً تیپ ۲" maxLength={40} />
      </Field>
      <Field label="پلاک" hint="اختیاری؛ برای نمایش در داشبورد">
        <Input value={plate} onChangeText={setPlate} placeholder="12ب345-11" maxLength={20} />
      </Field>
      <Field label="کیلومتر فعلی" hint="اعداد فارسی و انگلیسی هر دو پذیرفته می‌شوند">
        <Input value={mileage} onChangeText={setMileage} placeholder="۸۴٬۵۰۰" keyboardType="number-pad" unit="کیلومتر" />
      </Field>
      {vehicle ? <Button title="حذف خودرو" icon="trash-can-outline" variant="destructive" onPress={remove} style={styles.deleteButton} /> : null}
    </ModalSheet>
  );
}

export function PlanForm() {
  const { modal, data, selectedVehicle, closeModal, addPlan, updatePlan, deletePlan } = useApp();
  const visible = modal?.type === 'plan';
  const plan = visible && modal.planId ? data.plans.find((item) => item.id === modal.planId) : undefined;
  const [vehicleId, setVehicleId] = useState('');
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('wrench');
  const [intervalKm, setIntervalKm] = useState('');
  const [intervalMonths, setIntervalMonths] = useState('');
  const [lastServiceDate, setLastServiceDate] = useState(todayISO());
  const [lastServiceMileage, setLastServiceMileage] = useState('');
  const [reminderDays, setReminderDays] = useState('');
  const [reminderKm, setReminderKm] = useState('');
  const [notes, setNotes] = useState('');

  const vehicle = data.vehicles.find((item) => item.id === vehicleId);

  useEffect(() => {
    if (!visible) return;
    const initialVehicle = data.vehicles.find((item) => item.id === (plan?.vehicleId ?? modal.vehicleId)) ?? selectedVehicle ?? data.vehicles[0];
    setVehicleId(initialVehicle?.id ?? '');
    setTitle(plan?.title ?? '');
    setIcon(plan?.icon ?? 'wrench');
    setIntervalKm(plan?.intervalKm ? String(plan.intervalKm) : '');
    setIntervalMonths(plan?.intervalMonths ? String(plan.intervalMonths) : '');
    setLastServiceDate(plan?.lastServiceDate ?? todayISO());
    setLastServiceMileage(plan?.lastServiceMileage !== undefined ? String(plan.lastServiceMileage) : String(initialVehicle?.mileage ?? 0));
    setReminderDays(String(plan?.reminderDaysBefore ?? data.settings.defaultReminderDays));
    setReminderKm(String(plan?.reminderKmBefore ?? data.settings.defaultReminderKm));
    setNotes(plan?.notes ?? '');
  }, [visible, plan, modal, selectedVehicle, data.vehicles, data.settings]);

  const applyPreset = (preset: typeof SERVICE_PRESETS[number]) => {
    setTitle(preset.title);
    setIcon(preset.icon);
    setIntervalKm(preset.intervalKm ? String(preset.intervalKm) : '');
    setIntervalMonths(preset.intervalMonths ? String(preset.intervalMonths) : '');
  };

  const save = () => {
    const km = Math.round(parseLocalizedNumber(intervalKm));
    const months = Math.round(parseLocalizedNumber(intervalMonths));
    const mileage = Math.round(parseLocalizedNumber(lastServiceMileage));
    if (!vehicleId) {
      Alert.alert('خودرو', 'اول یک خودرو اضافه کنید.');
      return;
    }
    if (!title.trim()) {
      Alert.alert('عنوان سرویس', 'نام سرویس را وارد کنید یا یکی از پیشنهادها را انتخاب کنید.');
      return;
    }
    if (km <= 0 && months <= 0) {
      Alert.alert('بازهٔ سرویس', 'حداقل بازهٔ کیلومتری یا زمانی را مشخص کنید.');
      return;
    }
    if (months > 0 && !lastServiceDate) {
      Alert.alert('آخرین سرویس', 'تاریخ آخرین سرویس را مشخص کنید.');
      return;
    }
    if (km > 0 && mileage < 0) {
      Alert.alert('آخرین سرویس', 'کیلومتر آخرین سرویس را مشخص کنید.');
      return;
    }

    const payload = {
      vehicleId,
      title: title.trim(),
      icon,
      intervalKm: km > 0 ? km : undefined,
      intervalMonths: months > 0 ? months : undefined,
      lastServiceDate: months > 0 ? lastServiceDate : undefined,
      lastServiceMileage: km > 0 ? mileage : undefined,
      baselineLastServiceDate: months > 0 ? lastServiceDate : undefined,
      baselineLastServiceMileage: km > 0 ? mileage : undefined,
      reminderDaysBefore: Math.max(0, Math.round(parseLocalizedNumber(reminderDays))),
      reminderKmBefore: Math.max(0, Math.round(parseLocalizedNumber(reminderKm))),
      notes: notes.trim() || undefined,
    };

    if (plan) updatePlan(plan.id, payload);
    else addPlan(payload);
    closeModal();
  };

  const remove = () => {
    if (!plan) return;
    Alert.alert('حذف یادآور', `«${plan.title}» حذف شود؟ سوابق ثبت‌شده باقی می‌مانند.`, [
      { text: 'انصراف', style: 'cancel' },
      { text: 'حذف', style: 'destructive', onPress: () => { deletePlan(plan.id); closeModal(); } },
    ]);
  };

  return (
    <ModalSheet
      visible={visible}
      title={plan ? 'ویرایش یادآور سرویس' : 'یادآور سرویس جدید'}
      subtitle="هر کدام از زمان یا کیلومتر زودتر برسد، ملاک است"
      onClose={closeModal}
      footer={<Button title={plan ? 'ذخیره تغییرات' : 'ساخت یادآور'} icon="bell-plus-outline" variant="brand" size="lg" onPress={save} />}
    >
      <VehicleChoices value={vehicleId} onChange={setVehicleId} />

      {!plan ? (
        <Field label="پیشنهاد سریع" hint="بازه‌ها را بعداً می‌توانید تغییر دهید">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choicesRow}>
            {SERVICE_PRESETS.map((preset) => (
              <Choice key={preset.title} label={preset.title} selected={title === preset.title} onPress={() => applyPreset(preset)} />
            ))}
          </ScrollView>
        </Field>
      ) : null}

      <Field label="عنوان سرویس">
        <Input value={title} onChangeText={setTitle} placeholder="مثلاً تعویض روغن موتور" maxLength={60} />
      </Field>

      <Row style={styles.twoColumns}>
        <Field label="هر چند کیلومتر" style={styles.column}>
          <Input value={intervalKm} onChangeText={setIntervalKm} placeholder="۵٬۰۰۰" keyboardType="number-pad" unit="کیلومتر" />
        </Field>
        <Field label="هر چند ماه" style={styles.column}>
          <Input value={intervalMonths} onChangeText={setIntervalMonths} placeholder="۶" keyboardType="number-pad" unit="ماه" />
        </Field>
      </Row>

      <Field label="تاریخ آخرین سرویس" hint="مبدأ محاسبهٔ موعد زمانی">
        <JalaliDateField value={lastServiceDate} onChange={setLastServiceDate} />
      </Field>
      <Field label="کیلومتر آخرین سرویس" hint="مبدأ محاسبهٔ موعد کیلومتری">
        <Input value={lastServiceMileage} onChangeText={setLastServiceMileage} placeholder="۸۰٬۰۰۰" keyboardType="number-pad" unit="کیلومتر" />
      </Field>

      <Row style={styles.twoColumns}>
        <Field label="یادآوری زمانی" style={styles.column}>
          <Input value={reminderDays} onChangeText={setReminderDays} placeholder="۱۴" keyboardType="number-pad" unit="روز قبل" />
        </Field>
        <Field label="یادآوری کیلومتری" style={styles.column}>
          <Input value={reminderKm} onChangeText={setReminderKm} placeholder="۱٬۰۰۰" keyboardType="number-pad" unit="km قبل" />
        </Field>
      </Row>

      <Field label="یادداشت" hint="اختیاری؛ نوع روغن، برند قطعه یا هر نکته‌ای">
        <Input value={notes} onChangeText={setNotes} placeholder="مثلاً روغن ۵W-40 synthetic" multiline maxLength={240} style={styles.multiline} />
      </Field>

      <View style={styles.infoBox}>
        <Icon name="information-outline" size={19} color={colors.info} />
        <AppText muted size={12} style={styles.infoText}>
          یادآور زمانی اعلان محلی می‌گیرد. یادآور کیلومتری هر بار که کیلومترشمار را به‌روز کنید بررسی می‌شود.
        </AppText>
      </View>

      {plan ? <Button title="حذف یادآور" icon="trash-can-outline" variant="destructive" onPress={remove} style={styles.deleteButton} /> : null}
    </ModalSheet>
  );
}

export function RecordForm() {
  const { modal, data, selectedVehicle, closeModal, completePlan, addRecord, updateRecord } = useApp();
  const visible = modal?.type === 'record';
  const initialPlan = visible && modal.planId ? data.plans.find((item) => item.id === modal.planId) : undefined;
  const editingRecord = visible && modal.recordId ? data.records.find((item) => item.id === modal.recordId) : undefined;
  const [planId, setPlanId] = useState<string | undefined>();
  const [vehicleId, setVehicleId] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO());
  const [mileage, setMileage] = useState('');
  const [cost, setCost] = useState('');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [shopName, setShopName] = useState('');

  const vehicle = data.vehicles.find((item) => item.id === vehicleId);
  const vehiclePlans = useMemo(() => data.plans.filter((item) => item.vehicleId === vehicleId), [data.plans, vehicleId]);
  const plan = data.plans.find((item) => item.id === planId);

  useEffect(() => {
    if (!visible) return;
    if (editingRecord) {
      setVehicleId(editingRecord.vehicleId);
      setPlanId(editingRecord.planId);
      setTitle(editingRecord.title);
      setDate(editingRecord.date);
      setMileage(String(editingRecord.mileage));
      setCost(editingRecord.cost > 0 ? String(editingRecord.cost) : '');
      setNotes(editingRecord.notes ?? '');
      setAttachments(editingRecord.attachments ?? []);
      setShopName(editingRecord.shopName ?? '');
      return;
    }
    const initialVehicle = data.vehicles.find((item) => item.id === (initialPlan?.vehicleId ?? modal.vehicleId)) ?? selectedVehicle ?? data.vehicles[0];
    setVehicleId(initialVehicle?.id ?? '');
    setPlanId(initialPlan?.id);
    setTitle(initialPlan?.title ?? '');
    setDate(todayISO());
    setMileage(String(initialVehicle?.mileage ?? 0));
    setCost('');
    setNotes(initialPlan?.notes ?? '');
    setAttachments([]);
    setShopName('');
  }, [visible, editingRecord, initialPlan, modal, selectedVehicle, data.vehicles]);

  const choosePlan = (id?: string) => {
    setPlanId(id);
    const chosen = data.plans.find((item) => item.id === id);
    if (chosen) setTitle(chosen.title);
    else setTitle('');
  };

  const addAttachments = async () => {
    try {
      const uris = await pickInvoiceImages();
      if (uris.length > 0) setAttachments((current) => [...current, ...uris].slice(0, 6));
    } catch (error) {
      Alert.alert('پیوست فاکتور', error instanceof Error ? error.message : 'انتخاب عکس ممکن نشد.');
    }
  };

  const save = () => {
    const parsedMileage = Math.max(0, Math.round(parseLocalizedNumber(mileage)));
    const parsedCost = Math.max(0, Math.round(parseLocalizedNumber(cost)));
    if (!vehicleId) {
      Alert.alert('خودرو', 'اول یک خودرو اضافه کنید.');
      return;
    }
    if (!title.trim()) {
      Alert.alert('عنوان سرویس', 'عنوان کاری که انجام شده را وارد کنید.');
      return;
    }

    if (editingRecord) {
      updateRecord(editingRecord.id, {
        vehicleId,
        planId,
        title: title.trim(),
        date,
        mileage: parsedMileage,
        cost: parsedCost,
        notes: notes.trim() || undefined,
        attachments,
        shopName: shopName.trim() || undefined,
      });
    } else if (planId && plan) {
      completePlan(planId, { date, mileage: parsedMileage, cost: parsedCost, notes: notes.trim() || undefined });
    } else {
      addRecord({
        vehicleId,
        title: title.trim(),
        date,
        mileage: parsedMileage,
        cost: parsedCost,
        notes: notes.trim() || undefined,
        attachments,
        shopName: shopName.trim() || undefined,
      });
    }
    closeModal();
  };

  return (
    <ModalSheet
      visible={visible}
      title={editingRecord ? 'ویرایش سابقه' : 'ثبت سرویس انجام‌شده'}
      subtitle={editingRecord ? 'با ذخیره، موعد یادآور از روی جدیدترین سابقه تنظیم می‌شود' : 'با ثبت سرویس، موعد بعدی به‌صورت خودکار جلو می‌رود'}
      onClose={closeModal}
      footer={<Button title={editingRecord ? 'ذخیره تغییرات' : 'ثبت در سوابق'} icon={editingRecord ? 'content-save-outline' : 'check-circle-outline'} variant="brand" size="lg" onPress={save} />}
    >
      <VehicleChoices value={vehicleId} onChange={(id) => { setVehicleId(id); setPlanId(undefined); setTitle(''); }} />

      {vehiclePlans.length > 0 ? (
        <Field label="کدام سرویس؟" hint="یا «سایر» را برای یک سرویس بدون یادآور انتخاب کنید">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choicesRow}>
            <Choice label="سایر" selected={!planId} onPress={() => choosePlan(undefined)} icon="dots-horizontal" />
            {vehiclePlans.map((item) => (
              <Choice key={item.id} label={item.title} selected={planId === item.id} onPress={() => choosePlan(item.id)} icon="wrench-outline" />
            ))}
          </ScrollView>
        </Field>
      ) : null}

      {!plan ? (
        <Field label="عنوان سرویس">
          <Input value={title} onChangeText={setTitle} placeholder="مثلاً تعویض لنت عقب" maxLength={60} />
        </Field>
      ) : (
        <View style={styles.selectedPlan}>
          <Icon name="check-circle" size={20} color={colors.success} />
          <AppText bold size={14}>{plan.title}</AppText>
        </View>
      )}

      <Field label="تعمیرگاه" hint="اختیاری">
        <Input value={shopName} onChangeText={setShopName} placeholder="نام تعمیرگاه" maxLength={60} />
      </Field>

      <Field label="تاریخ انجام">
        <JalaliDateField value={date} onChange={setDate} />
      </Field>
      <Row style={styles.twoColumns}>
        <Field label="کیلومتر" style={styles.column}>
          <Input value={mileage} onChangeText={setMileage} placeholder="۸۴٬۵۰۰" keyboardType="number-pad" unit="کیلومتر" />
        </Field>
        <Field label="هزینه" style={styles.column}>
          <Input value={cost} onChangeText={setCost} placeholder="۰" keyboardType="number-pad" unit="تومان" />
        </Field>
      </Row>
      <Field label="یادداشت" hint="اختیاری">
        <Input value={notes} onChangeText={setNotes} placeholder="قطعه، تعمیرگاه یا توضیحات" multiline maxLength={240} style={styles.multiline} />
      </Field>
      <Field label="پیوست فاکتور" hint="تا ۶ عکس؛ برای سابقه و خروجی PDF">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.attachmentsRow}>
          {attachments.map((uri) => (
            <View key={uri} style={styles.attachmentThumb}>
              <Image source={{ uri }} style={styles.attachmentImage} />
              <Pressable onPress={() => setAttachments((current) => current.filter((item) => item !== uri))} style={styles.attachmentRemove}>
                <Icon name="close" size={13} color="#fff" />
              </Pressable>
            </View>
          ))}
          {attachments.length < 6 ? (
            <Pressable onPress={() => void addAttachments()} style={styles.attachmentAdd}>
              <Icon name="camera-plus-outline" size={22} color={colors.brand} />
              <AppText bold color={colors.brand} size={11}>افزودن</AppText>
            </Pressable>
          ) : null}
        </ScrollView>
      </Field>
      {vehicle && parseLocalizedNumber(mileage) > vehicle.mileage ? (
        <View style={styles.infoBox}>
          <Icon name="speedometer" size={19} color={colors.info} />
          <AppText muted size={12} style={styles.infoText}>کیلومتر خودرو هم به {faNumber(Math.round(parseLocalizedNumber(mileage)))} به‌روز می‌شود.</AppText>
        </View>
      ) : null}
    </ModalSheet>
  );
}

export function MileageForm() {
  const { modal, data, selectedVehicle, closeModal, updateMileage } = useApp();
  const visible = modal?.type === 'mileage';
  const vehicle = (visible && modal.vehicleId ? data.vehicles.find((item) => item.id === modal.vehicleId) : undefined) ?? selectedVehicle;
  const [mileage, setMileage] = useState('');

  useEffect(() => {
    if (visible && vehicle) setMileage(String(vehicle.mileage));
  }, [visible, vehicle]);

  const save = () => {
    if (!vehicle) return;
    const next = Math.max(0, Math.round(parseLocalizedNumber(mileage)));
    updateMileage(vehicle.id, next);
    closeModal();
  };

  return (
    <ModalSheet
      visible={visible}
      title="به‌روزرسانی کیلومتر"
      subtitle={vehicle?.name}
      onClose={closeModal}
      footer={<Button title="ثبت کیلومتر" icon="speedometer" variant="brand" size="lg" onPress={save} />}
    >
      <View style={styles.currentMileage}>
        <AppText muted size={13}>کیلومتر ثبت‌شده</AppText>
        <AppText bold size={26}>{faNumber(vehicle?.mileage ?? 0)} <AppText muted size={13}>کیلومتر</AppText></AppText>
      </View>
      <Field label="کیلومتر فعلی" hint="با هر به‌روزرسانی، یادآورهای کیلومتری بررسی می‌شوند">
        <Input value={mileage} onChangeText={setMileage} placeholder="۸۵٬۰۰۰" keyboardType="number-pad" unit="کیلومتر" autoFocus />
      </Field>
      <View style={styles.infoBox}>
        <Icon name="bell-ring-outline" size={19} color={colors.brand} />
        <AppText muted size={12} style={styles.infoText}>اگر سرویس به محدودهٔ یادآوری یا موعد برسد، اعلان همان لحظه روی گوشی می‌آید.</AppText>
      </View>
    </ModalSheet>
  );
}

export function AppModals() {
  return (
    <>
      <VehicleForm />
      <PlanForm />
      <RecordForm />
      <MileageForm />
    </>
  );
}

const styles = StyleSheet.create({
  choicesRow: {
    gap: 8,
    paddingVertical: 2,
    paddingLeft: 4,
  },
  choice: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.input,
    backgroundColor: colors.secondary,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  choiceSelected: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  twoColumns: {
    gap: 12,
    alignItems: 'flex-start',
  },
  column: {
    flex: 1,
    width: '100%',
  },
  multiline: {
    minHeight: 86,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  attachmentsRow: {
    gap: 9,
    paddingVertical: 2,
    paddingLeft: 4,
  },
  attachmentThumb: {
    width: 72,
    height: 72,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.secondary,
  },
  attachmentImage: {
    width: '100%',
    height: '100%',
  },
  attachmentRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentAdd: {
    width: 72,
    height: 72,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.brand,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  infoBox: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.infoSoft,
    borderRadius: radius.field,
    padding: 13,
    marginBottom: spacing.lg,
  },
  infoText: {
    flex: 1,
    lineHeight: 23,
  },
  deleteButton: {
    marginTop: 4,
  },
  selectedPlan: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.successSoft,
    borderRadius: radius.field,
    padding: 14,
    marginBottom: spacing.lg,
  },
  currentMileage: {
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.secondary,
    borderRadius: radius.surface,
    padding: 22,
    marginBottom: spacing.xl,
  },
});