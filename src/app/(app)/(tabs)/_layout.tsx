import { Tabs } from 'expo-router';

import { AppHeaderLeft, AppHeaderLogoutButton } from '../../../components/AppHeader';
import { useAuth } from '../../../auth/AuthProvider';

export default function AppTabsLayout() {
  const { staff } = useAuth();

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: '#005F9E',
        headerTitle: () => null,
        headerLeft: ({ canGoBack }) => <AppHeaderLeft canGoBack={canGoBack} />,
        headerRight: ({ canGoBack }) => <AppHeaderLogoutButton canGoBack={canGoBack} />,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Staff', tabBarLabel: 'Staff' }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarLabel: 'Orders' }} />
      <Tabs.Screen name="tables" options={{ title: 'Tables', tabBarLabel: 'Tables' }} />
      <Tabs.Screen
        name="manager"
        options={{
          title: 'Manager',
          tabBarLabel: 'Manager',
          href: staff?.role === 'manager' ? '/(app)/manager' : null,
        }}
      />
    </Tabs>
  );
}
