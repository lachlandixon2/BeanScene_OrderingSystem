import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';

export function LoadingIndicator({ label = 'Loading...' }: { label?: string }) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={colors.beanLightBlue} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: theme.spacing.sm, padding: theme.spacing.xl },
  label: { color: colors.beanDarkBlue, fontFamily: theme.fonts.regular, fontSize: 13 },
});
