import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { hapticSelect } from '@/utils/haptics';

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return <Text className={`text-base ${focused ? 'text-mint' : 'text-mist'}`}>{label}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#121A2B',
          borderTopColor: '#243049',
          height: 64,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: '#34D399',
        tabBarInactiveTintColor: '#94A3B8',
      }}
      screenListeners={{
        tabPress: () => {
          void hapticSelect();
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ focused }) => <TabIcon label="◉" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: 'Ajouter',
          tabBarIcon: ({ focused }) => <TabIcon label="＋" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Historique',
          tabBarIcon: ({ focused }) => <TabIcon label="☰" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Stats',
          tabBarIcon: ({ focused }) => <TabIcon label="▦" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Réglages',
          tabBarIcon: ({ focused }) => <TabIcon label="⚙" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
