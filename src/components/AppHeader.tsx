import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { useAuth } from '../auth/AuthProvider';
import { BrandLogo } from './BrandLogo';
import { AppButton } from './ui/AppButton';
import { colors } from '../theme/colors';
import { theme } from '../theme/theme';

export function AppHeaderLeft({ canGoBack = false }: { canGoBack?: boolean }) {
  return (
    <View style={[styles.left, canGoBack ? null : styles.leftInset]}>
      {canGoBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.back}>‹</Text>
        </Pressable>
      ) : null}
      <BrandLogo width={120} />
    </View>
  );
}

export function AppHeaderLogoutButton({ canGoBack = false }: { canGoBack?: boolean }) {
  const { logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      Alert.alert(
        'Logout failed',
        error instanceof Error ? error.message : 'Unable to log out.',
      );
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <AppButton
      label={loggingOut ? 'Logging out...' : 'Log out'}
      variant="secondary"
      busy={loggingOut}
      onPress={() => void handleLogout()}
      style={{
        ...styles.logout,
        marginRight: canGoBack ? 0 : theme.spacing.lg,
      }}
    />
  );
}

const styles = StyleSheet.create({
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  leftInset: { marginLeft: theme.spacing.lg },
  backButton: {
    minHeight: theme.touchTargets.minHeight,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: {
    color: colors.beanMidBlue,
    fontSize: 32,
    lineHeight: 36,
  },
  logout: {
    minHeight: 36,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderWidth: 1,
    marginRight: theme.spacing.lg,
  },
});
