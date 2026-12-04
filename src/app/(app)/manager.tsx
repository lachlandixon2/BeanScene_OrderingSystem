import { Redirect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../auth/AuthProvider';
import { AppCard } from '../../components/ui/AppCard';
import { colors } from '../../theme/colors';
import { textStyles, theme } from '../../theme/theme';

export default function ManagerScreen() {
  const { staff } = useAuth();
  if (staff?.role !== 'manager') return <Redirect href="/(app)" />;

  return (
    <View style={styles.container}>
      <AppCard>
        <Text style={textStyles.headingLarge}>Manager tools</Text>
        <Text style={textStyles.bodyLarge}>Manager-only functionality can be built here.</Text>
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface, padding: theme.spacing.xl },
});
