import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';

type AppButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  busy?: boolean;
  style?: ViewStyle;
};

export function AppButton({ label, onPress, variant = 'primary', disabled = false, busy = false, style }: AppButtonProps) {
  const isPrimary = variant === 'primary';
  const unavailable = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: unavailable, busy }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.primary : styles.secondary,
        pressed && styles.pressed,
        unavailable && styles.disabled,
        style,
      ]}
    >
      <Text style={[styles.label, isPrimary ? styles.primaryLabel : styles.secondaryLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: theme.touchTargets.minHeight,
    borderRadius: theme.radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  primary: { backgroundColor: colors.beanMidBlue, borderColor: colors.beanMidBlue },
  secondary: { backgroundColor: colors.white, borderColor: colors.beanLightBlue },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.45 },
  label: { fontFamily: theme.fonts.bold, fontSize: 16 },
  primaryLabel: { color: colors.white },
  secondaryLabel: { color: colors.beanDarkBlue },
});
