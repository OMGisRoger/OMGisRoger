import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useUserStore } from '../src/stores/userStore';
import { StatusBar } from 'expo-status-bar';
import { THEMES } from '../src/constants/themes';

export default function RootLayout() {
  const { user, loadUser } = useUserStore();

  useEffect(() => {
    loadUser();
  }, []);

  const theme = THEMES[user?.theme as keyof typeof THEMES] || THEMES.ocean;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="feed" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="video/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}
