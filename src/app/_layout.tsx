import '../global.css';

import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppProvider } from '@/context/AppContext';
import { migrateDbIfNeeded } from '@/db/migrate';

SplashScreen.preventAutoHideAsync();

const suiviTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0B1220',
    card: '#121A2B',
    primary: '#34D399',
    text: '#F8FAFC',
    border: '#243049',
  },
};

export default function RootLayout() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#0B1220' }}>
      <ThemeProvider value={suiviTheme}>
        {/* SQLite est la source de vérité : l'app démarre même sans réseau. */}
        <SQLiteProvider databaseName="suivi.db" onInit={migrateDbIfNeeded}>
          <AppProvider>
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0B1220' } }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen
                name="categories"
                options={{ headerShown: true, title: 'Catégories', presentation: 'modal' }}
              />
            </Stack>
          </AppProvider>
        </SQLiteProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
