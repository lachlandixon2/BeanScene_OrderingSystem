import { Stack } from 'expo-router';

import { AppHeaderLeft, AppHeaderLogoutButton } from '../../../components/AppHeader';

export default function MenuStackLayout() {
  return (
    <Stack
      screenOptions={{
        title: '',
        headerTitle: '',
        headerLeft: ({ canGoBack }) => <AppHeaderLeft canGoBack={canGoBack} />,
        headerRight: ({ canGoBack }) => <AppHeaderLogoutButton canGoBack={canGoBack} />,
      }}
    />
  );
}
