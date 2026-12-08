import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type TextInputProps,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, fonts, radius, shadow, spacing } from '../theme';

export type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export function AppText({
  style,
  bold,
  muted,
  color,
  size = 15,
  align = 'right',
  ...props
}: TextProps & {
  bold?: boolean;
  muted?: boolean;
  color?: string;
  size?: number;
  align?: TextStyle['textAlign'];
}) {
  return (
    <RNText
      {...props}
      style={[
        styles.text,
        {
          fontFamily: bold ? fonts.bold : fonts.regular,
          color: color ?? (muted ? colors.mutedForeground : colors.foreground),
          fontSize: size,
          lineHeight: Math.round(size * 1.65),
          textAlign: align,
        },
        style,
      ]}
    />
  );
}

export function Card({ style, ...props }: ViewProps & { style?: StyleProp<ViewStyle> }) {
  return <View {...props} style={[styles.card, style]} />;
}

export function Row({ style, ...props }: ViewProps & { style?: StyleProp<ViewStyle> }) {
  return <View {...props} style={[styles.row, style]} />;
}

export function Icon({ name, size = 22, color = colors.foreground, style }: { name: IconName; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} style={style} />;
}

type ButtonVariant = 'primary' | 'brand' | 'secondary' | 'outline' | 'ghost' | 'destructive';
type ButtonSize = 'sm' | 'md' | 'lg';

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const variantStyle = buttonVariants[variant];
  const textColor = variant === 'primary' || variant === 'brand'
    ? variant === 'brand' ? colors.brandForeground : colors.primaryForeground
    : variant === 'destructive' ? '#fff' : colors.foreground;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        buttonSizes[size],
        variantStyle,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 17 : 20} color={textColor} /> : null}
      <AppText bold color={textColor} size={size === 'sm' ? 13 : 15} align="center">
        {title}
      </AppText>
    </Pressable>
  );
}

export function IconButton({
  name,
  onPress,
  color = colors.foreground,
  background = colors.secondary,
  size = 42,
  iconSize = 21,
  accessibilityLabel,
}: {
  name: IconName;
  onPress?: () => void;
  color?: string;
  background?: string;
  size?: number;
  iconSize?: number;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
        pressed && styles.pressed,
      ]}
    >
      <Icon name={name} size={iconSize} color={color} />
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  style,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.field, style]}>
      <AppText bold size={13} style={styles.fieldLabel}>{label}</AppText>
      {children}
      {error ? <AppText color={colors.destructive} size={12}>{error}</AppText> : null}
      {!error && hint ? <AppText muted size={12}>{hint}</AppText> : null}
    </View>
  );
}

export function Input({
  style,
  unit,
  ...props
}: TextInputProps & { unit?: string }) {
  return (
    <View style={styles.inputWrap}>
      <TextInput
        placeholderTextColor="rgba(157,157,166,0.65)"
        selectionColor={colors.brand}
        {...props}
        style={[styles.input, unit ? styles.inputWithUnit : null, style]}
      />
      {unit ? <AppText muted size={13} style={styles.inputUnit}>{unit}</AppText> : null}
    </View>
  );
}

export function Badge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'destructive' | 'info';
  icon?: IconName;
}) {
  const toneColor = {
    neutral: colors.mutedForeground,
    brand: colors.brand,
    success: colors.success,
    warning: colors.warning,
    destructive: colors.destructive,
    info: colors.info,
  }[tone];
  const toneBackground = {
    neutral: colors.secondary,
    brand: colors.brandSoft,
    success: colors.successSoft,
    warning: colors.warningSoft,
    destructive: colors.destructiveSoft,
    info: colors.infoSoft,
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: toneBackground }]}>
      {icon ? <Icon name={icon} size={13} color={toneColor} /> : <View style={[styles.badgeDot, { backgroundColor: toneColor }]} />}
      <AppText bold color={toneColor} size={11}>{label}</AppText>
    </View>
  );
}

export function Progress({ value, color = colors.brand, style }: { value: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const pct = Math.min(100, Math.max(0, value * 100));
  return (
    <View style={[styles.progressTrack, style]}>
      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: color }]} />
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={styles.sectionHeader}>
      <AppText bold size={18}>{title}</AppText>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <AppText bold color={colors.brand} size={13}>{action}</AppText>
        </Pressable>
      ) : null}
    </Row>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  onAction,
  secondaryAction,
  onSecondaryAction,
}: {
  icon: IconName;
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
  secondaryAction?: string;
  onSecondaryAction?: () => void;
}) {
  return (
    <Card style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={34} color={colors.brand} />
      </View>
      <AppText bold size={20} align="center">{title}</AppText>
      <AppText muted size={14} align="center" style={styles.emptyDescription}>{description}</AppText>
      {action ? <Button title={action} icon="plus" onPress={onAction} variant="brand" style={styles.emptyButton} /> : null}
      {secondaryAction ? <Button title={secondaryAction} onPress={onSecondaryAction} variant="ghost" size="sm" /> : null}
    </Card>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

const buttonVariants: Record<ButtonVariant, ViewStyle> = {
  primary: { backgroundColor: colors.primary },
  brand: { backgroundColor: colors.brand },
  secondary: { backgroundColor: colors.secondary, borderWidth: 1, borderColor: colors.border },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.input },
  ghost: { backgroundColor: 'transparent' },
  destructive: { backgroundColor: colors.destructive },
};

const buttonSizes: Record<ButtonSize, ViewStyle> = {
  sm: { minHeight: 38, paddingHorizontal: 14, gap: 6 },
  md: { minHeight: 48, paddingHorizontal: 18, gap: 8 },
  lg: { minHeight: 56, paddingHorizontal: 22, gap: 10 },
};

const styles = StyleSheet.create({
  text: {
    writingDirection: 'rtl',
    lineHeight: 27,
    letterSpacing: 0,
  },
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...shadow,
  },
  button: {
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row-reverse',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.985 }],
  },
  disabled: {
    opacity: 0.45,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    gap: 7,
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    marginBottom: 1,
  },
  inputWrap: {
    justifyContent: 'center',
  },
  input: {
    minHeight: 50,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.input,
    backgroundColor: 'rgba(255,255,255,0.025)',
    color: colors.foreground,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'right',
    writingDirection: 'rtl',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  inputWithUnit: {
    paddingLeft: 74,
  },
  inputUnit: {
    position: 'absolute',
    left: 14,
  },
  badge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  progressTrack: {
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.input,
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: radius.pill,
  },
  sectionHeader: {
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 34,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyDescription: {
    marginTop: 6,
    maxWidth: 290,
    lineHeight: 26,
  },
  emptyButton: {
    marginTop: 20,
    alignSelf: 'stretch',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
});