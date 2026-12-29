import { Link } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HabitChart } from '@/components/HabitChart';
import { SpendingChart } from '@/components/SpendingChart';
import { Card, EmptyState, KpiCard, Screen, Subtitle, Title } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { monthLabel } from '@/utils/dates';
import { hapticLight } from '@/utils/haptics';
import { formatMoney } from '@/utils/money';

export default function DashboardScreen() {
  const { kpis, weekSpend, habitWeek, habits, completedHabitIds, toggleHabit, budget, settings } =
    useApp();
  const currency = settings.currency ?? 'EUR';

  return (
    <SafeAreaView className="flex-1 bg-ink" edges={['top']}>
      <Screen>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-10">
          <Title>Tableau de bord</Title>
          <Subtitle>{monthLabel()}</Subtitle>

          <View className="mt-4 flex-row flex-wrap gap-3">
            <KpiCard
              label="Dépensé"
              value={formatMoney(kpis?.spentCents ?? 0, currency)}
              hint="Ce mois"
              accent="coral"
            />
            <KpiCard
              label="Revenus"
              value={formatMoney(kpis?.incomeCents ?? 0, currency)}
              accent="mint"
            />
            <KpiCard
              label="Budget restant"
              value={formatMoney(kpis?.remainingCents ?? 0, currency)}
              hint={
                budget
                  ? `${Math.round((kpis?.budgetRatio ?? 0) * 100)} % utilisé`
                  : 'Aucun budget défini'
              }
              accent={(kpis?.budgetRatio ?? 0) >= (budget?.alert_threshold ?? 1) ? 'amber' : 'sky'}
            />
            <KpiCard
              label="Habitudes"
              value={`${kpis?.habitsDoneToday ?? 0}/${kpis?.habitsTotal ?? 0}`}
              hint={`Série : ${kpis?.streakDays ?? 0} j`}
              accent="sky"
            />
          </View>

          {budget && (kpis?.budgetRatio ?? 0) >= budget.alert_threshold ? (
            <Card className="mt-4 border-amber/40">
              <Text className="font-semibold text-amber">Alerte budget</Text>
              <Text className="mt-1 text-sm text-mist">
                Vous avez atteint {Math.round((kpis?.budgetRatio ?? 0) * 100)} % du budget mensuel.
              </Text>
            </Card>
          ) : null}

          <Card className="mt-4">
            <Text className="mb-3 text-base font-semibold text-snow">Dépenses sur 7 jours</Text>
            <SpendingChart data={weekSpend} />
          </Card>

          <Card className="mt-4">
            <Text className="mb-3 text-base font-semibold text-snow">Habitudes de la semaine</Text>
            <HabitChart data={habitWeek} />
          </Card>

          <Card className="mt-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-semibold text-snow">Aujourd'hui</Text>
              <Link href="/add" className="text-sm text-mint">
                Ajout rapide
              </Link>
            </View>
            {habits.length === 0 ? (
              <EmptyState text="Aucune habitude. Créez-en une depuis Ajouter." />
            ) : (
              habits.map((habit) => {
                const done = completedHabitIds.has(habit.id);
                return (
                  <Pressable
                    key={habit.id}
                    onPress={() => {
                      void hapticLight();
                      void toggleHabit(habit.id);
                    }}
                    className="mb-2 flex-row items-center justify-between rounded-2xl bg-panel px-3 py-3"
                  >
                    <View className="flex-row items-center gap-3">
                      <View className="h-3 w-3 rounded-full" style={{ backgroundColor: habit.color }} />
                      <Text className="text-snow">{habit.name}</Text>
                    </View>
                    <Text className={done ? 'text-mint' : 'text-mist'}>{done ? 'Fait' : 'À faire'}</Text>
                  </Pressable>
                );
              })
            )}
          </Card>
        </ScrollView>
      </Screen>
    </SafeAreaView>
  );
}
