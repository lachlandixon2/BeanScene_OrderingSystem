import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../auth/AuthProvider';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { useConnectivity } from '../../connectivity/ConnectivityProvider';
import { useMenu } from '../../menu/MenuProvider';
import { colors } from '../../theme/colors';
import { textStyles, theme } from '../../theme/theme';

export default function StaffScreen() {
  const { staff, logout } = useAuth();
  const { snapshot, retrievalState, retrievalError, revalidate } = useMenu();
  const { state: connectivityState } = useConnectivity();

  const availableItems = snapshot?.menuItems.filter((item) => item.availability) ?? [];
  const dataLabel = retrievalState === 'live'
    ? 'Live menu'
    : retrievalState === 'not-modified'
      ? 'Live menu - unchanged'
      : snapshot
        ? 'Cached menu'
        : 'No cached menu';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {snapshot ? (
        <Text style={styles.dataLabel}>{dataLabel}</Text>
      ) : (
        <EmptyState
          title="No cached menu"
          message={connectivityState === 'disconnected'
            ? 'Connect to the network to retrieve the menu for the first time.'
            : 'Retrieving the menu from the Bean Scene service...'}
        />
      )}
      {snapshot ? (
        <AppCard>
          {snapshot.categories.map((category) => {
            const items = availableItems.filter((item) => item.category === category.id);
            if (items.length === 0) return null;
            return (
              <View key={category.id} style={styles.category}>
                <Text style={textStyles.subHeading}>{category.name}</Text>
                {items.map((item) => (
                  <Text key={item.id} style={textStyles.bodyLarge}>
                    {item.name} - ${item.price.toFixed(2)}
                  </Text>
                ))}
              </View>
            );
          })}
          {availableItems.length === 0 ? (
            <Text style={textStyles.bodyLarge}>No menu items are currently available.</Text>
          ) : null}
        </AppCard>
      ) : null}
      {retrievalError ? <Text style={styles.errorText}>{retrievalError}</Text> : null}
      {snapshot ? (
        <AppButton
          label={retrievalState === 'loading' ? 'Refreshing menu...' : 'Refresh menu'}
          onPress={() => void revalidate()}
          variant="secondary"
          disabled={connectivityState !== 'connected' || retrievalState === 'loading'}
        />
      ) : null}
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { gap: theme.spacing.md, padding: theme.spacing.xl },
  category: { gap: theme.spacing.xs, marginBottom: theme.spacing.md },
  dataLabel: { color: colors.textMuted, fontFamily: theme.fonts.bold, fontSize: 13 },
  errorText: { color: colors.danger, fontFamily: theme.fonts.regular, fontSize: 13 },
});
