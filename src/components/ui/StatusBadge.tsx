import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';

type StatusBadgeProps = {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return (
    <View style={[styles.badge, styles[tone]]}>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  neutral: { backgroundColor: colors.beanPaleGold },
  success: { backgroundColor: '#D8F3DF' },
  warning: { backgroundColor: '#FFF0C2' },
  danger: { backgroundColor: '#FEE4E2' },
  text: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 13 },
});
