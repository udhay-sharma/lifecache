import { Tabs } from 'expo-router';

import { useAppTheme } from '@/theme-context';

import { LifeCacheTabBar } from '@/components/lifecache-tab-bar';

export default function TabLayout() {
  const { colors } = useAppTheme();
  return (
    <Tabs backBehavior="history" screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
      tabBar={(props) => <LifeCacheTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="timeline" options={{ title: 'Timeline' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
