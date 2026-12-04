import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', padding: theme.spacing.xxl, gap: theme.spacing.sm },
  title: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 18, textAlign: 'center' },
  message: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 13, textAlign: 'center' },
});
