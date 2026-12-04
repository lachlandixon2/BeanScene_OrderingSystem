import { Tabs } from 'expo-router';

import { useAuth } from '../../auth/AuthProvider';

export default function AppTabsLayout() {
  const { staff } = useAuth();

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: '#005F9E',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Staff', tabBarLabel: 'Staff' }} />
      <Tabs.Screen name="menu/[id]" options={{ title: 'Menu Item', href: null }} />
      <Tabs.Screen name="order" options={{ title: 'New Order', href: null }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarLabel: 'Orders' }} />
      <Tabs.Screen name="orders/[id]" options={{ title: 'Order Details', href: null }} />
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
