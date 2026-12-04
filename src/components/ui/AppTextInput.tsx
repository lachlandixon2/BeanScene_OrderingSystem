import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';

type AppTextInputProps = TextInputProps & {
  label: string;
  error?: string;
};

export function AppTextInput({ label, error, style, ...props }: AppTextInputProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        style={[styles.input, error ? styles.inputError : null, style]}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={label}
        accessibilityHint={error}
        accessibilityState={{ disabled: props.editable === false }}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: theme.spacing.sm },
  label: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 13 },
  input: {
    minHeight: theme.touchTargets.minHeight,
    borderWidth: 1,
    borderColor: colors.beanMidBlue,
    borderRadius: theme.radii.md,
    backgroundColor: colors.white,
    color: colors.beanDarkBlue,
    fontFamily: theme.fonts.regular,
    fontSize: 16,
    paddingHorizontal: theme.spacing.lg,
  },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger, fontFamily: theme.fonts.regular, fontSize: 13 },
});
