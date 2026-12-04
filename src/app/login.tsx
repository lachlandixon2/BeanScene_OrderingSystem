import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../auth/AuthProvider';
import { BrandLogo } from '../components/BrandLogo';
import { AppButton } from '../components/ui/AppButton';
import { AppTextInput } from '../components/ui/AppTextInput';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import { ApiError } from '../services/api/errors';
import { colors } from '../theme/colors';
import { textStyles, theme } from '../theme/theme';

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const submissionInProgress = useRef(false);

  const submit = async () => {
    if (submissionInProgress.current) return;
    setError(undefined);
    setEmailError(undefined);
    setPasswordError(undefined);

    const nextEmailError = !email.trim() ? 'Enter your email address.' : undefined;
    const nextPasswordError = !password ? 'Enter your password.' : undefined;
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError || nextPasswordError) return;

    submissionInProgress.current = true;
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      router.replace('/(app)');
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
        const fieldErrors = caught.fields;
        setEmailError(fieldErrors.find((item) => item.field === 'email')?.message);
        setPasswordError(fieldErrors.find((item) => item.field === 'password')?.message);
      } else {
        setError('Unable to log in. Please try again.');
      }
    } finally {
      submissionInProgress.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <BrandLogo width={220} />
            <Text style={textStyles.headingLarge}>Staff sign in</Text>
            {error ? <ErrorMessage message={error} /> : null}
            <View style={styles.form}>
              <AppTextInput
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="name@beanscene.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
                error={emailError}
                editable={!submitting}
              />
              <AppTextInput
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                secureTextEntry
                textContentType="password"
                error={passwordError}
                editable={!submitting}
              />
              <AppButton label={submitting ? 'Signing in...' : 'Sign in'} onPress={submit} disabled={submitting} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.surface },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: theme.spacing.xl },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', gap: theme.spacing.lg },
  form: { gap: theme.spacing.lg },
});
