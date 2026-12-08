import React, { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/state/AppContext';
import { AppModals } from './src/components/Forms';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { ServicesScreen } from './src/screens/ServicesScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { AppText, Icon, type IconName } from './src/components/ui';
import { colors, radius } from './src/theme';
import { configureNotifications } from './src/lib/notifications';
import { getVehicleSummary } from './src/lib/service';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

type Tab = 'home' | 'services' | 'history' | 'settings';

const tabs: { key: Tab; label: string; icon: IconName; activeIcon: IconName }[] = [
  { key: 'home', label: 'خانه', icon: 'home-outline', activeIcon: 'home' },
  { key: 'services', label: 'سرویس‌ها', icon: 'bell-outline', activeIcon: 'bell' },
  { key: 'history', label: 'سوابق', icon: 'clipboard-text-clock-outline', activeIcon: 'clipboard-text-clock' },
  { key: 'settings', label: 'تنظیمات', icon: 'cog-outline', activeIcon: 'cog' },
];

const faDigit = (value: number) => String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

function BottomNav({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  const insets = useSafeAreaInsets();
  const { data, selectedVehicle } = useApp();
  const summary = selectedVehicle
    ? getVehicleSummary(data.plans.filter((plan) => plan.vehicleId === selectedVehicle.id), selectedVehicle)
    : { overdue: 0, soon: 0, ok: 0, total: 0 };
  const badge = summary.overdue + summary.soon;

  return (
    <View style={[styles.navWrap, { paddingBottom: Math.max(insets.bottom, 32) }]}>
      <View style={styles.nav}>
        {tabs.map((item) => {
          const active = tab === item.key;
          const showBadge = item.key === 'services' && badge > 0;
          return (
            <Pressable
              key={item.key}
              onPress={() => onChange(item.key)}
              style={styles.navItem}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={item.label}
            >
              <View style={[styles.navIconWrap, active && styles.navIconActive]}>
                <Icon name={active ? item.activeIcon : item.icon} size={22} color={active ? colors.brand : colors.mutedForeground} />
                {showBadge ? (
                  <View style={styles.badge}>
                    <AppText bold color="#fff" size={9} align="center">{badge > 9 ? '۹+' : faDigit(badge)}</AppText>
                  </View>
                ) : null}
              </View>
              <AppText bold={active} color={active ? colors.foreground : colors.mutedForeground} size={10} align="center" style={styles.navLabel}>
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function AppShell() {
  const [tab, setTab] = useState<Tab>('home');
  const { modal, closeModal } = useApp();

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (modal) {
        closeModal();
        return true;
      }
      if (tab !== 'home') {
        setTab('home');
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [modal, tab, closeModal]);

  return (
    <View style={styles.app}>
      {tab === 'home' ? <DashboardScreen onOpenSettings={() => setTab('settings')} onOpenServices={() => setTab('services')} onOpenHistory={() => setTab('history')} /> : null}
      {tab === 'services' ? <ServicesScreen /> : null}
      {tab === 'history' ? <HistoryScreen /> : null}
      {tab === 'settings' ? <SettingsScreen /> : null}
      <BottomNav tab={tab} onChange={setTab} />
      <AppModals />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    'IRANSans-Regular': require('./assets/fonts/IRANSans-Regular.ttf'),
    'IRANSans-Bold': require('./assets/fonts/IRANSans-Bold.ttf'),
  });

  useEffect(() => {
    void configureNotifications().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <AppShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: colors.background,
  },
  navWrap: {
    position: 'absolute',
    right: 0,
    left: 0,
    bottom: 0,
    backgroundColor: 'rgba(15,15,17,0.98)',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  nav: {
    flexDirection: 'row-reverse',
    height: 54,
  },
  navItem: {
    width: '25%',
    height: 54,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 2,
    paddingTop: 2,
  },
  navIconWrap: {
    width: 54,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    width: '100%',
    height: 18,
    lineHeight: 18,
  },
  navIconActive: {
    backgroundColor: colors.brandSoft,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: 3,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.destructive,
    borderWidth: 2,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
