import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, EmptyState, Screen, Subtitle, Title } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { formatDay } from '@/utils/dates';
import { hapticWarning } from '@/utils/haptics';
import { formatMoney } from '@/utils/money';

export default function HistoryScreen() {
  const { transactions, categories, habits, settings, removeTransaction, removeHabit } = useApp();
  const [filter, setFilter] = useState<'all' | 'expense' | 'income' | 'habit'>('all');
  const currency = settings.currency ?? 'EUR';
  const categoryName = useMemo(() => {
    return Object.fromEntries(categories.map((category) => [category.id, category.name]));
  }, [categories]);

  const visible = transactions.filter((item) => filter === 'all' || item.type === filter);

  return (
    <SafeAreaView className="flex-1 bg-ink" edges={['top']}>
      <Screen>
        <Title>Historique</Title>
        <Subtitle>Transactions et habitudes enregistrées localement.</Subtitle>

        <View className="mt-4 flex-row flex-wrap">
          <Chip label="Tout" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Dépenses" selected={filter === 'expense'} onPress={() => setFilter('expense')} />
          <Chip label="Revenus" selected={filter === 'income'} onPress={() => setFilter('income')} />
          <Chip label="Habitudes" selected={filter === 'habit'} onPress={() => setFilter('habit')} />
        </View>

        <ScrollView className="mt-2" contentContainerClassName="pb-10">
          {filter === 'habit' ? (
            habits.length === 0 ? (
              <EmptyState text="Aucune habitude pour le moment." />
            ) : (
              habits.map((habit) => (
                <Pressable
                  key={habit.id}
                  onLongPress={() => {
                    void hapticWarning();
                    Alert.alert('Supprimer', `Supprimer « ${habit.name} » ?`, [
                      { text: 'Annuler', style: 'cancel' },
                      { text: 'Supprimer', style: 'destructive', onPress: () => void removeHabit(habit.id) },
                    ]);
                  }}
                  className="mb-2 rounded-2xl border border-line bg-card px-4 py-3"
                >
                  <Text className="text-snow">{habit.name}</Text>
                  <Text className="mt-1 text-xs text-mist">Appui long pour supprimer</Text>
                </Pressable>
              ))
            )
          ) : visible.length === 0 ? (
            <EmptyState text="Aucune transaction. Utilisez l'ajout rapide." />
          ) : (
            visible.map((item) => (
              <Pressable
                key={item.id}
                onLongPress={() => {
                  void hapticWarning();
                  Alert.alert('Supprimer', 'Supprimer cette transaction ?', [
                    { text: 'Annuler', style: 'cancel' },
                    {
                      text: 'Supprimer',
                      style: 'destructive',
                      onPress: () => void removeTransaction(item.id),
                    },
                  ]);
                }}
                className="mb-2 flex-row items-center justify-between rounded-2xl border border-line bg-card px-4 py-3"
              >
                <View>
                  <Text className="text-snow">{categoryName[item.category_id] ?? 'Catégorie'}</Text>
                  <Text className="mt-1 text-xs text-mist">
                    {formatDay(item.occurred_on)}
                    {item.note ? ` · ${item.note}` : ''}
                  </Text>
                </View>
                <Text className={item.type === 'expense' ? 'text-coral' : 'text-mint'}>
                  {item.type === 'expense' ? '-' : '+'}
                  {formatMoney(item.amount_cents, currency)}
                </Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      </Screen>
    </SafeAreaView>
  );
}
