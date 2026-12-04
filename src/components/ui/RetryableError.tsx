import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';
import { AppButton } from './AppButton';

type RetryableErrorProps = {
  message: string;
  onRetry: () => void;
  disabled?: boolean;
};

export function RetryableError({ message, onRetry, disabled = false }: RetryableErrorProps) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={styles.message}>{message}</Text>
      <AppButton
        label="Try again"
        variant="secondary"
        onPress={onRetry}
        disabled={disabled}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.sm,
    borderLeftColor: colors.danger,
    borderLeftWidth: 4,
    borderRadius: theme.radii.sm,
    backgroundColor: '#FEE4E2',
    padding: theme.spacing.md,
  },
  message: { color: colors.danger, fontFamily: theme.fonts.bold, fontSize: 13 },
  button: { alignSelf: 'flex-start', minWidth: 140 },
});
