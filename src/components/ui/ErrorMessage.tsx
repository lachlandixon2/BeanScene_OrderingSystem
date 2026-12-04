import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';

export function ErrorMessage({ message }: { message: string }) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FEE4E2',
    borderLeftColor: colors.danger,
    borderLeftWidth: 4,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
  },
  text: { color: colors.danger, fontFamily: theme.fonts.regular, fontSize: 13 },
});
