import { Stack } from 'expo-router';

import { AppHeaderLeft, AppHeaderLogoutButton } from '../../components/AppHeader';

export default function AppLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="menu" options={{ headerShown: false }} />
      <Stack.Screen
        name="order"
        options={{
          title: '',
          headerTitle: '',
          headerLeft: ({ canGoBack }) => <AppHeaderLeft canGoBack={canGoBack} />,
          headerRight: ({ canGoBack }) => <AppHeaderLogoutButton canGoBack={canGoBack} />,
        }}
      />
      <Stack.Screen
        name="orders/[id]"
        options={{
          title: '',
          headerTitle: '',
          headerLeft: ({ canGoBack }) => <AppHeaderLeft canGoBack={canGoBack} />,
          headerRight: ({ canGoBack }) => <AppHeaderLogoutButton canGoBack={canGoBack} />,
        }}
      />
    </Stack>
  );
}
