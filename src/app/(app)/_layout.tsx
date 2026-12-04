import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="menu" options={{ headerShown: false }} />
      <Stack.Screen name="order" options={{ title: 'New Order' }} />
      <Stack.Screen name="orders/[id]" options={{ title: 'Order Details' }} />
    </Stack>
  );
}
