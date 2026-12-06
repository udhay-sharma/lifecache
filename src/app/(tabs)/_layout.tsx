import { Tabs } from 'expo-router';

import { LifeCacheTabBar } from '@/components/lifecache-tab-bar';

export default function TabLayout() {
  return (
    <Tabs backBehavior="history" screenOptions={{ headerShown: false }}
      tabBar={(props) => <LifeCacheTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="timeline" options={{ title: 'Timeline' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
