import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/navigation/TabBar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="agenda" />
      <Tabs.Screen name="repertorio" />
      <Tabs.Screen name="chat" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}
