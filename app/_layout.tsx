import { Stack } from "expo-router";

import { FinanceProvider } from "@/lib/lpdms-store";

export default function RootLayout() {
  return (
    <FinanceProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </FinanceProvider>
  );
}
