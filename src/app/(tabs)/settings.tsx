import { Link } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Field, GhostButton, PrimaryButton, Screen, Subtitle, Title } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { exportJson, exportTransactionsCsv } from '@/export/exportData';
import { centsToInput, eurosToCents } from '@/utils/money';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const {
    budget,
    settings,
    pendingSync,
    lastSyncMessage,
    supabaseReady,
    userEmail,
    saveBudget,
    updateSetting,
    runSync,
    signIn,
    signUp,
    signOut,
  } = useApp();

  const [budgetInput, setBudgetInput] = useState(
    budget ? centsToInput(budget.amount_cents) : '',
  );
  const [threshold, setThreshold] = useState(
    String(Math.round((budget?.alert_threshold ?? 0.8) * 100)),
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function persistBudget() {
    const cents = eurosToCents(budgetInput);
    const ratio = Number(threshold) / 100;
    if (cents === null || !Number.isFinite(ratio) || ratio <= 0 || ratio > 1) {
      Alert.alert('Budget', 'Montant et seuil (1-100) sont requis.');
      return;
    }
    await saveBudget(cents, ratio);
  }

  return (
    <SafeAreaView className="flex-1 bg-ink" edges={['top']}>
      <Screen>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-12">
          <Title>Réglages</Title>
          <Subtitle>Budget, rappels, export et synchronisation.</Subtitle>

          <View className="mt-5 gap-3 rounded-3xl border border-line bg-card p-4">
            <Text className="text-base font-semibold text-snow">Budget mensuel</Text>
            <Field
              label="Montant"
              value={budgetInput}
              onChangeText={setBudgetInput}
              keyboardType="decimal-pad"
              placeholder="800,00"
            />
            <Field
              label="Seuil d'alerte (%)"
              value={threshold}
              onChangeText={setThreshold}
              keyboardType="number-pad"
            />
            <PrimaryButton label="Enregistrer le budget" onPress={() => void persistBudget()} />
          </View>

          <View className="mt-4 gap-3 rounded-3xl border border-line bg-card p-4">
            <Text className="text-base font-semibold text-snow">Rappels</Text>
            <View className="flex-row items-center justify-between">
              <Text className="text-snow">Rappel quotidien</Text>
              <Switch
                value={(settings.reminder_enabled ?? '1') === '1'}
                onValueChange={(value) => void updateSetting('reminder_enabled', value ? '1' : '0')}
              />
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-snow">Alertes budget</Text>
              <Switch
                value={(settings.budget_alerts_enabled ?? '1') === '1'}
                onValueChange={(value) =>
                  void updateSetting('budget_alerts_enabled', value ? '1' : '0')
                }
              />
            </View>
            <Field
              label="Heure du rappel (0-23)"
              value={settings.reminder_hour ?? '20'}
              onChangeText={(value) => void updateSetting('reminder_hour', value)}
              keyboardType="number-pad"
            />
          </View>

          <View className="mt-4 gap-3 rounded-3xl border border-line bg-card p-4">
            <Text className="text-base font-semibold text-snow">Catégories</Text>
            <Link href="/categories" asChild>
              <GhostButton label="Personnaliser les catégories" onPress={() => undefined} />
            </Link>
          </View>

          <View className="mt-4 gap-3 rounded-3xl border border-line bg-card p-4">
            <Text className="text-base font-semibold text-snow">Export</Text>
            <GhostButton
              label="Exporter en JSON"
              onPress={() => {
                void exportJson(db).catch((error: unknown) => {
                  Alert.alert('Export', error instanceof Error ? error.message : 'Échec');
                });
              }}
            />
            <GhostButton
              label="Exporter les transactions (CSV)"
              onPress={() => {
                void exportTransactionsCsv(db).catch((error: unknown) => {
                  Alert.alert('Export', error instanceof Error ? error.message : 'Échec');
                });
              }}
            />
          </View>

          <View className="mt-4 gap-3 rounded-3xl border border-line bg-card p-4">
            <Text className="text-base font-semibold text-snow">Synchronisation</Text>
            <Text className="text-sm text-mist">
              {supabaseReady
                ? 'Supabase configuré. Les écritures restent d’abord locales.'
                : 'Aucun identifiant Supabase : l’application fonctionne uniquement en local.'}
            </Text>
            <Text className="text-sm text-mist">File d'attente : {pendingSync}</Text>
            <Text className="text-sm text-mist">{lastSyncMessage}</Text>
            {userEmail ? <Text className="text-sm text-mint">Connecté : {userEmail}</Text> : null}

            {supabaseReady ? (
              <>
                <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" />
                <Field
                  label="Mot de passe"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
                <PrimaryButton
                  label="Connexion"
                  onPress={() => {
                    void signIn(email, password).then((error) => {
                      if (error) Alert.alert('Connexion', error);
                    });
                  }}
                />
                <GhostButton
                  label="Créer un compte"
                  onPress={() => {
                    void signUp(email, password).then((error) => {
                      if (error) Alert.alert('Inscription', error);
                    });
                  }}
                />
                <GhostButton label="Synchroniser maintenant" onPress={() => void runSync()} />
                {userEmail ? <GhostButton label="Déconnexion" onPress={() => void signOut()} /> : null}
              </>
            ) : null}
          </View>
        </ScrollView>
      </Screen>
    </SafeAreaView>
  );
}
