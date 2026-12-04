import {
  OpenSans_300Light,
  OpenSans_400Regular,
  OpenSans_700Bold,
  useFonts,
} from '@expo-google-fonts/open-sans';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { BrandLogo } from './components/BrandLogo';
import { AppButton } from './components/ui/AppButton';
import { AppCard } from './components/ui/AppCard';
import { AppTextInput } from './components/ui/AppTextInput';
import { EmptyState } from './components/ui/EmptyState';
import { ErrorMessage } from './components/ui/ErrorMessage';
import { LoadingIndicator } from './components/ui/LoadingIndicator';
import { StatusBadge } from './components/ui/StatusBadge';
import { getApiConfigurationError } from './config/env';
import { colors } from './theme/colors';
import { textStyles, theme } from './theme/theme';

export default function App() {
  const [fontsLoaded] = useFonts({
    OpenSans_300Light,
    OpenSans_400Regular,
    OpenSans_700Bold,
  });
  const { width } = useWindowDimensions();
  const configurationError = getApiConfigurationError();

  if (!fontsLoaded) {
    return <LoadingIndicator label="Loading Bean Scene..." />;
  }

  const isWide = width >= 900;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.content, isWide && styles.wideContent]}>
          <BrandLogo width={isWide ? 220 : 180} />
          <Text style={textStyles.headingLarge}>Bean Scene Ordering</Text>
          <Text style={textStyles.bodyLarge}>Project setup is ready for API and workflow implementation.</Text>

          {configurationError ? (
            <ErrorMessage message={configurationError} />
          ) : (
            <StatusBadge label="API configuration loaded" tone="success" />
          )}

          <AppCard style={styles.card}>
            <Text style={textStyles.subHeading}>UI primitive preview</Text>
            <AppTextInput label="Example field" placeholder="Tablet-friendly input" />
            <View style={styles.actions}>
              <AppButton label="Primary action" onPress={() => undefined} style={styles.actionButton} />
              <AppButton label="Secondary action" variant="secondary" onPress={() => undefined} style={styles.actionButton} />
            </View>
          </AppCard>

          <EmptyState title="Nothing to show yet" message="Feature screens will appear as later phases are implemented." />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.surface },
  scrollContent: { flexGrow: 1, padding: theme.spacing.xl },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: theme.spacing.lg },
  wideContent: { maxWidth: 1000 },
  card: { gap: theme.spacing.lg },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
  actionButton: { flexGrow: 1, minWidth: 180 },
});
