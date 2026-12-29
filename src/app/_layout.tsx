import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useTheme } from '@/core/designsystem';
import { DataProvider } from '@/core/data';

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());
  const { dark } = useTheme();
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <DataProvider>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <Slot />
        </DataProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
