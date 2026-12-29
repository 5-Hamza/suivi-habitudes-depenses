import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HabitChart } from '@/components/HabitChart';
import { MonthlyChart } from '@/components/MonthlyChart';
import { Card, EmptyState, KpiCard, Screen, Subtitle, Title } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { formatMoney } from '@/utils/money';

export default function StatsScreen() {
  const { kpis, monthly, categorySpend, habitWeek, settings } = useApp();
  const currency = settings.currency ?? 'EUR';
  const maxCategory = Math.max(1, ...categorySpend.map((item) => item.amount));

  return (
    <SafeAreaView className="flex-1 bg-ink" edges={['top']}>
      <Screen>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-10">
          <Title>Statistiques</Title>
          <Subtitle>Vue mensuelle des dépenses et de la régularité.</Subtitle>

          <View className="mt-4 flex-row flex-wrap gap-3">
            <KpiCard
              label="Solde du mois"
              value={formatMoney((kpis?.incomeCents ?? 0) - (kpis?.spentCents ?? 0), currency)}
              accent="mint"
            />
            <KpiCard
              label="Série d'habitudes"
              value={`${kpis?.streakDays ?? 0} j`}
              accent="sky"
            />
          </View>

          <Card className="mt-4">
            <Text className="mb-3 text-base font-semibold text-snow">Dépenses sur 6 mois</Text>
            <MonthlyChart data={monthly} />
          </Card>

          <Card className="mt-4">
            <Text className="mb-3 text-base font-semibold text-snow">Par catégorie</Text>
            {categorySpend.length === 0 ? (
              <EmptyState text="Pas encore de dépenses ce mois-ci." />
            ) : (
              categorySpend.map((item) => (
                <View key={item.name} className="mb-3">
                  <View className="mb-1 flex-row justify-between">
                    <Text className="text-snow">{item.name}</Text>
                    <Text className="text-mist">{formatMoney(Math.round(item.amount * 100), currency)}</Text>
                  </View>
                  <View className="h-2 overflow-hidden rounded-full bg-line">
                    <View
                      className="h-2 rounded-full"
                      style={{
                        width: `${(item.amount / maxCategory) * 100}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </View>
                </View>
              ))
            )}
          </Card>

          <Card className="mt-4">
            <Text className="mb-3 text-base font-semibold text-snow">Régularité des habitudes</Text>
            <HabitChart data={habitWeek} />
          </Card>
        </ScrollView>
      </Screen>
    </SafeAreaView>
  );
}
