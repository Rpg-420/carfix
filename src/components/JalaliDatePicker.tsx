import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, IconButton, Row } from './ui';
import { ModalSheet } from './ModalSheet';
import { colors, radius, spacing } from '../theme';
import {
  JALALI_MONTHS,
  JALALI_WEEKDAYS_SHORT,
  formatJalali,
  jalaliMonthLength,
  jalaliWeekday,
  parseISODate,
  toGregorian,
  toISODate,
  toJalali,
  todayISO,
} from '../lib/jalali';
import { fa } from '../lib/persian';

export function JalaliDateField({
  value,
  onChange,
  label = 'تاریخ',
}: {
  value: string;
  onChange: (iso: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={styles.dateField}>
        <AppText size={15}>{value ? formatJalali(parseISODate(value)) : label}</AppText>
        <AppText muted size={12}>{value ? 'تاریخ شمسی' : 'انتخاب'}</AppText>
      </Pressable>
      <JalaliDatePicker
        visible={open}
        value={value}
        onClose={() => setOpen(false)}
        onSelect={(iso) => {
          onChange(iso);
          setOpen(false);
        }}
      />
    </>
  );
}

export function JalaliDatePicker({
  visible,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  value?: string;
  onSelect: (iso: string) => void;
  onClose: () => void;
}) {
  const initial = toJalali(parseISODate(value || todayISO()));
  const [year, setYear] = useState(initial.jy);
  const [month, setMonth] = useState(initial.jm);

  useEffect(() => {
    if (visible) {
      const next = toJalali(parseISODate(value || todayISO()));
      setYear(next.jy);
      setMonth(next.jm);
    }
  }, [visible, value]);

  const selected = value ? toJalali(parseISODate(value)) : undefined;
  const today = toJalali(parseISODate(todayISO()));
  const days = useMemo(() => {
    const count = jalaliMonthLength(year, month);
    const firstWeekday = jalaliWeekday(toGregorian(year, month, 1));
    return {
      blanks: Array.from({ length: firstWeekday }, (_, index) => `blank-${index}`),
      values: Array.from({ length: count }, (_, index) => index + 1),
    };
  }, [year, month]);

  const moveMonth = (delta: number) => {
    const index = year * 12 + month - 1 + delta;
    setYear(Math.floor(index / 12));
    setMonth((index % 12) + 1);
  };

  return (
    <ModalSheet visible={visible} title="انتخاب تاریخ" subtitle="تقویم شمسی" onClose={onClose}>
      <Row style={styles.calendarHeader}>
        <IconButton name="chevron-right" onPress={() => moveMonth(-1)} size={38} iconSize={20} accessibilityLabel="ماه قبل" />
        <AppText bold size={17}>{JALALI_MONTHS[month - 1]} {fa(year)}</AppText>
        <IconButton name="chevron-left" onPress={() => moveMonth(1)} size={38} iconSize={20} accessibilityLabel="ماه بعد" />
      </Row>

      <View style={styles.weekRow}>
        {JALALI_WEEKDAYS_SHORT.map((weekday) => (
          <View key={weekday} style={styles.dayCell}>
            <AppText muted size={12} align="center">{weekday}</AppText>
          </View>
        ))}
      </View>

      <View style={styles.daysGrid}>
        {days.blanks.map((key) => <View key={key} style={styles.dayCell} />)}
        {days.values.map((day) => {
          const isSelected = selected?.jy === year && selected.jm === month && selected.jd === day;
          const isToday = today.jy === year && today.jm === month && today.jd === day;
          return (
            <View key={day} style={styles.dayCell}>
              <Pressable
                onPress={() => onSelect(toISODate(toGregorian(year, month, day)))}
                style={[styles.dayButton, isSelected && styles.daySelected, isToday && !isSelected && styles.dayToday]}
              >
                <AppText
                  bold={isSelected || isToday}
                  color={isSelected ? colors.brandForeground : isToday ? colors.brand : colors.foreground}
                  size={14}
                  align="center"
                >
                  {fa(day)}
                </AppText>
              </Pressable>
            </View>
          );
        })}
      </View>

      <Pressable
        onPress={() => onSelect(todayISO())}
        style={styles.todayButton}
      >
        <AppText bold color={colors.brand} size={13} align="center">امروز</AppText>
      </Pressable>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  dateField: {
    minHeight: 50,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.input,
    backgroundColor: 'rgba(255,255,255,0.025)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  calendarHeader: {
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  weekRow: {
    flexDirection: 'row-reverse',
    marginBottom: 4,
  },
  daysGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  dayButton: {
    width: '100%',
    height: '100%',
    maxHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daySelected: {
    backgroundColor: colors.brand,
  },
  dayToday: {
    borderWidth: 1,
    borderColor: colors.brand,
  },
  todayButton: {
    marginTop: spacing.lg,
    paddingVertical: 12,
    borderRadius: radius.control,
    backgroundColor: colors.brandSoft,
  },
});