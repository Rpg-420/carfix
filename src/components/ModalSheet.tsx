import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, IconButton, Row } from './ui';
import { colors, radius, spacing } from '../theme';

export function ModalSheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
  footer,
  contentStyle,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="بستن" />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboard}
        >
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.handle} />
            <Row style={styles.header}>
              <View style={styles.headerText}>
                <AppText bold size={20}>{title}</AppText>
                {subtitle ? <AppText muted size={12}>{subtitle}</AppText> : null}
              </View>
              <IconButton name="close" onPress={onClose} background={colors.secondary} accessibilityLabel="بستن فرم" />
            </Row>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[styles.content, contentStyle]}
            >
              {children}
            </ScrollView>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  keyboard: {
    width: '100%',
    maxHeight: '94%',
  },
  sheet: {
    backgroundColor: colors.popover,
    borderTopLeftRadius: radius.overlay,
    borderTopRightRadius: radius.overlay,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '100%',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 4,
    backgroundColor: colors.input,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  header: {
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});