import React, { useState } from 'react';
import { Alert, Image, Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { AppText, Button, Card, Icon, Input, Row, SectionHeader, type IconName } from '../components/ui';
import { AppHeader, Screen } from '../components/domain';
import { ShopCard } from '../components/ShopCard';
import { ObdCard } from '../components/ObdCard';
import { useApp } from '../state/AppContext';
import { colors, radius, spacing } from '../theme';
import { fa, faNumber } from '../lib/persian';
import { createBackupPayload, parseBackupPayload } from '../lib/backup';
import { todayISO } from '../lib/jalali';
import { downloadBackupFromWebdav, getWebdavPassword, saveWebdavPassword, testWebdavConnection, uploadBackupToWebdav } from '../lib/webdav';

export function SettingsScreen() {
  const {
    data,
    openVehicleModal,
    updateSettings,
    replaceData,
    loadSampleData,
    resetData,
  } = useApp();
  const [busy, setBusy] = useState(false);
  const [webdavUrl, setWebdavUrl] = useState(data.settings.webdavUrl ?? '');
  const [webdavUsername, setWebdavUsername] = useState(data.settings.webdavUsername ?? '');
  const [webdavPassword, setWebdavPassword] = useState('');

  const exportBackup = async () => {
    try {
      setBusy(true);
      const payload = createBackupPayload(data);
      const file = new File(Paths.cache, `khodroyar-backup-${todayISO()}.json`);
      file.create({ overwrite: true });
      await file.write(JSON.stringify(payload, null, 2));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'پشتیبان خودرویار',
          UTI: 'public.json',
        });
      } else {
        Alert.alert('پشتیبان آماده است', file.uri);
      }
    } catch {
      Alert.alert('خطا', 'ساخت فایل پشتیبان ممکن نشد.');
    } finally {
      setBusy(false);
    }
  };

  const importBackup = async () => {
    try {
      setBusy(true);
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets[0]) return;
      const file = new File(result.assets[0].uri);
      const imported = parseBackupPayload(await file.text());
      Alert.alert(
        'بازیابی پشتیبان',
        `این فایل شامل ${fa(imported.vehicles.length)} خودرو، ${fa(imported.plans.length)} یادآور و ${fa(imported.records.length)} سابقه است. اطلاعات فعلی جایگزین شود؟`,
        [
          { text: 'انصراف', style: 'cancel' },
          { text: 'بازیابی', style: 'destructive', onPress: () => replaceData(imported) },
        ],
      );
    } catch (error) {
      Alert.alert('فایل نامعتبر', error instanceof Error ? error.message : 'خواندن فایل پشتیبان ممکن نشد.');
    } finally {
      setBusy(false);
    }
  };

  const webdavConfig = async () => {
    const url = webdavUrl.trim() || data.settings.webdavUrl || '';
    const username = webdavUsername.trim() || data.settings.webdavUsername || '';
    const password = webdavPassword || await getWebdavPassword();
    if (!url || !username || !password) throw new Error('نشانی، نام کاربری و رمز WebDAV را وارد کنید.');
    return { url, username, password };
  };

  const saveWebdav = async () => {
    try {
      setBusy(true);
      if (webdavPassword) await saveWebdavPassword(webdavPassword);
      const config = await webdavConfig();
      await testWebdavConnection(config);
      await updateSettings({ webdavUrl: config.url, webdavUsername: config.username });
      setWebdavPassword('');
      Alert.alert('WebDAV', 'اتصال برقرار شد و تنظیمات ذخیره شد.');
    } catch (error) {
      Alert.alert('WebDAV', error instanceof Error ? error.message : 'اتصال برقرار نشد.');
    } finally {
      setBusy(false);
    }
  };

  const uploadCloud = async () => {
    try {
      setBusy(true);
      await uploadBackupToWebdav(await webdavConfig(), data);
      Alert.alert('WebDAV', 'نسخهٔ پشتیبان روی ابر ذخیره شد.');
    } catch (error) {
      Alert.alert('WebDAV', error instanceof Error ? error.message : 'ارسال ممکن نشد.');
    } finally {
      setBusy(false);
    }
  };

  const downloadCloud = async () => {
    try {
      setBusy(true);
      const imported = await downloadBackupFromWebdav(await webdavConfig());
      Alert.alert(
        'دریافت از WebDAV',
        `این نسخه شامل ${fa(imported.vehicles.length)} خودرو، ${fa(imported.plans.length)} یادآور و ${fa(imported.records.length)} سابقه است. اطلاعات فعلی جایگزین شود؟`,
        [
          { text: 'انصراف', style: 'cancel' },
          { text: 'بازیابی', style: 'destructive', onPress: () => replaceData(imported) },
        ],
      );
    } catch (error) {
      Alert.alert('WebDAV', error instanceof Error ? error.message : 'دریافت ممکن نشد.');
    } finally {
      setBusy(false);
    }
  };

  const confirmSample = () => {
    if (data.vehicles.length === 0) {
      loadSampleData();
      return;
    }
    Alert.alert('بارگذاری دادهٔ نمونه', 'داده‌های فعلی با دادهٔ نمونه جایگزین شوند؟ اول می‌توانی از اطلاعات فعلی خروجی بگیری.', [
      { text: 'انصراف', style: 'cancel' },
      { text: 'جایگزین شود', style: 'destructive', onPress: loadSampleData },
    ]);
  };

  const confirmReset = () => {
    Alert.alert('پاک‌کردن همهٔ اطلاعات', 'همهٔ خودروها، یادآورها و سوابق برای همیشه حذف شوند؟', [
      { text: 'انصراف', style: 'cancel' },
      { text: 'پاک شود', style: 'destructive', onPress: resetData },
    ]);
  };

  return (
    <Screen>
      <AppHeader title="تنظیمات" subtitle="خودروها، اعلان‌ها و پشتیبان‌گیری" />

      <View style={styles.section}>
        <SectionHeader title="خودروهای من" action="افزودن" onAction={() => openVehicleModal()} />
        <Card style={styles.listCard}>
          {data.vehicles.length > 0 ? data.vehicles.map((vehicle, index) => (
            <React.Fragment key={vehicle.id}>
              {index > 0 ? <View style={styles.separator} /> : null}
              <Pressable onPress={() => openVehicleModal(vehicle.id)} style={styles.vehicleRow}>
                <Row style={styles.vehicleRowMain}>
                  <View style={styles.vehicleIcon}><Icon name="car-side" size={22} color={colors.brand} /></View>
                  <View style={styles.vehicleText}>
                    <AppText bold size={15}>{vehicle.name}</AppText>
                    <AppText muted size={12}>{faNumber(vehicle.mileage)} کیلومتر{vehicle.model ? ` • ${vehicle.model}` : ''}</AppText>
                  </View>
                </Row>
                <Icon name="chevron-left" size={21} color={colors.mutedForeground} />
              </Pressable>
            </React.Fragment>
          )) : (
            <Pressable onPress={() => openVehicleModal()} style={styles.emptyVehicleRow}>
              <Icon name="plus-circle-outline" size={23} color={colors.brand} />
              <AppText bold color={colors.brand} size={14}>افزودن اولین خودرو</AppText>
            </Pressable>
          )}
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title="اعلان و یادآوری" />
        <Card style={styles.listCard}>
          <Row style={styles.settingRow}>
            <Row style={styles.settingMain}>
              <View style={[styles.settingIcon, { backgroundColor: colors.brandSoft }]}>
                <Icon name="bell-ring-outline" size={21} color={colors.brand} />
              </View>
              <View style={styles.settingText}>
                <AppText bold size={14}>اعلان‌های خودرویار</AppText>
                <AppText muted size={11}>یادآوری موعد سرویس‌ها</AppText>
              </View>
            </Row>
            <Switch
              value={data.settings.notificationsEnabled}
              onValueChange={(value) => void updateSettings({ notificationsEnabled: value })}
              trackColor={{ false: colors.input, true: colors.brand }}
              thumbColor={data.settings.notificationsEnabled ? colors.brandForeground : '#DDD'}
            />
          </Row>
          <View style={styles.separator} />
          <View style={styles.defaultsBox}>
            <AppText muted size={12} style={styles.defaultsTitle}>پیش‌فرض یادآورهای جدید</AppText>
            <Row style={styles.defaultsRow}>
              <Stepper
                label="روز قبل"
                value={data.settings.defaultReminderDays}
                onChange={(value) => void updateSettings({ defaultReminderDays: value })}
                step={1}
                min={0}
                max={90}
              />
              <Stepper
                label="کیلومتر قبل"
                value={data.settings.defaultReminderKm}
                onChange={(value) => void updateSettings({ defaultReminderKm: value })}
                step={500}
                min={0}
                max={10000}
              />
            </Row>
          </View>
        </Card>
        <View style={styles.noteBox}>
          <Icon name="information-outline" size={18} color={colors.info} />
          <AppText muted size={11} style={styles.noteText}>
            یادآور زمانی به‌صورت محلی زمان‌بندی می‌شود. یادآور کیلومتری با هر به‌روزرسانی کیلومترشمار بررسی می‌شود؛ اپ به کیلومتر واقعی خودرو دسترسی ندارد.
          </AppText>
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="پشتیبان‌گیری" />
        <Card style={styles.backupCard}>
          <Row style={styles.backupInfo}>
            <View style={[styles.settingIcon, { backgroundColor: colors.successSoft }]}>
              <Icon name="database-lock-outline" size={22} color={colors.success} />
            </View>
            <View style={styles.settingText}>
              <AppText bold size={14}>اطلاعات فقط روی گوشی توست</AppText>
              <AppText muted size={11}>خروجی JSON بگیر تا با تعویض گوشی چیزی از دست نرود.</AppText>
            </View>
          </Row>
          <Row style={styles.backupActions}>
            <Button title="خروجی پشتیبان" icon="export-variant" variant="brand" onPress={() => void exportBackup()} disabled={busy} style={styles.backupButton} />
            <Button title="بازیابی" icon="import" variant="secondary" onPress={() => void importBackup()} disabled={busy} style={styles.backupButton} />
          </Row>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title="همگام‌سازی ابری (WebDAV)" />
        <Card style={styles.cloudCard}>
          <Row style={styles.backupInfo}>
            <View style={[styles.settingIcon, { backgroundColor: colors.infoSoft }]}>
              <Icon name="cloud-lock-outline" size={22} color={colors.info} />
            </View>
            <View style={styles.settingText}>
              <AppText bold size={14}>پشتیبان روی سرور خودت</AppText>
              <AppText muted size={11}>با Nextcloud، ownCloud یا هر WebDAV دیگر؛ رمز در حافظهٔ امن گوشی می‌ماند.</AppText>
            </View>
          </Row>
          <Input value={webdavUrl} onChangeText={setWebdavUrl} placeholder="https://cloud.example.com/remote.php/dav/files/user/" autoCapitalize="none" autoCorrect={false} />
          <Input value={webdavUsername} onChangeText={setWebdavUsername} placeholder="نام کاربری" autoCapitalize="none" autoCorrect={false} />
          <Input value={webdavPassword} onChangeText={setWebdavPassword} placeholder={data.settings.webdavUrl ? 'رمز ذخیره شده؛ برای تغییر وارد کن' : 'رمز عبور'} secureTextEntry autoCapitalize="none" autoCorrect={false} />
          <Button title="ذخیره و تست اتصال" icon="cloud-check-outline" variant="brand" onPress={() => void saveWebdav()} disabled={busy} />
          <Row style={styles.backupActions}>
            <Button title="ارسال به ابر" icon="cloud-upload-outline" variant="secondary" onPress={() => void uploadCloud()} disabled={busy} style={styles.backupButton} />
            <Button title="دریافت از ابر" icon="cloud-download-outline" variant="secondary" onPress={() => void downloadCloud()} disabled={busy} style={styles.backupButton} />
          </Row>
          <Row style={styles.settingRow}>
            <Row style={styles.settingMain}>
              <View style={[styles.settingIcon, { backgroundColor: colors.brandSoft }]}>
                <Icon name="cloud-sync-outline" size={21} color={colors.brand} />
              </View>
              <View style={styles.settingText}>
                <AppText bold size={14}>همگام‌سازی خودکار</AppText>
                <AppText muted size={11}>ارسال نسخه بعد از هر تغییر، با ۵ ثانیه تأخیر</AppText>
              </View>
            </Row>
            <Switch
              value={Boolean(data.settings.webdavAutoSync)}
              onValueChange={(value) => {
                if (value && !data.settings.webdavUrl) {
                  Alert.alert('WebDAV', 'اول نشانی و نام کاربری را ذخیره و تست کن.');
                  return;
                }
                void updateSettings({ webdavAutoSync: value });
              }}
              trackColor={{ false: colors.input, true: colors.brand }}
              thumbColor={data.settings.webdavAutoSync ? colors.brandForeground : '#DDD'}
            />
          </Row>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title="تعمیرگاه و OBD-II" />
        <ShopCard />
        <ObdCard />
      </View>

      <View style={styles.section}>
        <SectionHeader title="ابزارها" />
        <Card style={styles.listCard}>
          <ToolRow icon="flask-outline" title="دادهٔ نمونه" subtitle="دیدن اپ با یک خودرو و چند سرویس" onPress={confirmSample} />
          <View style={styles.separator} />
          <ToolRow icon="trash-can-outline" title="پاک‌کردن همهٔ اطلاعات" subtitle="حذف کامل داده‌های این گوشی" onPress={confirmReset} destructive />
        </Card>
      </View>

      <Card style={styles.aboutCard}>
        <View style={styles.aboutLogo}><Image source={require('../../assets/logo.png')} style={styles.aboutLogoImage} /></View>
        <AppText bold size={18}>خودرویار</AppText>
        <AppText muted size={12}>نسخهٔ ۱.۱.۰ • آفلاین و فارسی</AppText>
        <AppText muted size={11} align="center" style={styles.aboutText}>
          رابط و تجربهٔ فارسی با الهام از VibeFarsi؛ تقویم شمسی، اعداد فارسی و چیدمان راست‌چین.
        </AppText>
        <Pressable onPress={() => void Linking.openURL('https://github.com/TronIsHere/vibefarsiui')}>
          <AppText color={colors.brand} size={12}>منبع الهام UI: VibeFarsi ↗</AppText>
        </Pressable>
      </Card>
    </Screen>
  );
}

function Stepper({ label, value, onChange, step, min, max }: { label: string; value: number; onChange: (value: number) => void; step: number; min: number; max: number }) {
  const update = (delta: number) => onChange(Math.min(max, Math.max(min, value + delta)));
  return (
    <View style={styles.stepper}>
      <AppText muted size={11}>{label}</AppText>
      <Row style={styles.stepperControls}>
        <Pressable onPress={() => update(-step)} style={styles.stepperButton}><Icon name="minus" size={17} color={colors.foreground} /></Pressable>
        <AppText bold size={14} style={styles.stepperValue}>{faNumber(value)}</AppText>
        <Pressable onPress={() => update(step)} style={styles.stepperButton}><Icon name="plus" size={17} color={colors.foreground} /></Pressable>
      </Row>
    </View>
  );
}

function ToolRow({ icon, title, subtitle, onPress, destructive }: { icon: IconName; title: string; subtitle: string; onPress: () => void; destructive?: boolean }) {
  return (
    <Pressable onPress={onPress} style={styles.toolRow}>
      <Row style={styles.settingMain}>
        <View style={[styles.settingIcon, { backgroundColor: destructive ? colors.destructiveSoft : colors.secondary }]}>
          <Icon name={icon} size={21} color={destructive ? colors.destructive : colors.foreground} />
        </View>
        <View style={styles.settingText}>
          <AppText bold size={14} color={destructive ? colors.destructive : colors.foreground}>{title}</AppText>
          <AppText muted size={11}>{subtitle}</AppText>
        </View>
      </Row>
      <Icon name="chevron-left" size={20} color={colors.mutedForeground} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  listCard: {
    padding: 0,
    overflow: 'hidden',
  },
  vehicleRow: {
    minHeight: 72,
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  vehicleRowMain: {
    flex: 1,
    gap: 11,
  },
  vehicleIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleText: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 1,
  },
  emptyVehicleRow: {
    minHeight: 80,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: 15,
  },
  settingRow: {
    minHeight: 72,
    paddingHorizontal: 15,
    justifyContent: 'space-between',
    gap: 10,
  },
  settingMain: {
    flex: 1,
    gap: 11,
  },
  settingIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingText: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 1,
  },
  defaultsBox: {
    padding: 15,
    gap: 12,
  },
  defaultsTitle: {
    textAlign: 'right',
  },
  defaultsRow: {
    gap: 10,
  },
  stepper: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.secondary,
    borderRadius: radius.field,
    padding: 11,
  },
  stepperControls: {
    gap: 12,
  },
  stepperButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    minWidth: 48,
    textAlign: 'center',
  },
  noteBox: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 5,
  },
  noteText: {
    flex: 1,
    lineHeight: 22,
  },
  cloudCard: {
    gap: 12,
  },
  backupCard: {
    gap: 16,
  },
  backupInfo: {
    gap: 11,
  },
  backupActions: {
    gap: 9,
  },
  backupButton: {
    flex: 1,
  },
  toolRow: {
    minHeight: 70,
    paddingHorizontal: 15,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  aboutCard: {
    alignItems: 'center',
    gap: 7,
    marginTop: 4,
  },
  aboutLogo: {
    width: 56,
    height: 56,
    borderRadius: 19,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
    overflow: 'hidden',
  },
  aboutLogoImage: {
    width: 54,
    height: 54,
  },
  aboutText: {
    maxWidth: 290,
    lineHeight: 23,
    marginVertical: 3,
  },
});