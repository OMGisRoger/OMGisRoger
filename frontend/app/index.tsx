import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { useUserStore } from '../src/stores/userStore';
import { THEMES } from '../src/constants/themes';

export default function Index() {
  const { user, isLoading, loadUser } = useUserStore();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const init = async () => {
      await loadUser();
      setIsReady(true);
    };
    init();
  }, []);

  if (!isReady || isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={THEMES.ocean.primary} />
      </View>
    );
  }

  if (user) {
    // Go directly to video feed
    return <Redirect href="/feed" />;
  }

  return <Redirect href="/onboarding" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0FDFF',
  },
});
