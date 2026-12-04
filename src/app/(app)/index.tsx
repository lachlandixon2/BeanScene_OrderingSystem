import { StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../auth/AuthProvider';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { colors } from '../../theme/colors';
import { textStyles, theme } from '../../theme/theme';

export default function StaffScreen() {
  const { staff, logout } = useAuth();

  return (
    <View style={styles.container}>
      <AppCard>
        <Text style={textStyles.headingLarge}>Welcome, {staff?.name}</Text>
        <Text style={textStyles.bodyLarge}>{staff?.role === 'manager' ? 'Manager and staff access' : 'Staff access'}</Text>
        <AppButton
          label="Log out"
          variant="secondary"
          onPress={() => {
            void logout();
          }}
        />
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface, padding: theme.spacing.xl },
});
