import { useMemo, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip, Field, GhostButton, PrimaryButton, Screen, Subtitle, Title } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import type { TransactionType } from '@/types/models';
import { hapticError } from '@/utils/haptics';
import { eurosToCents } from '@/utils/money';

const HABIT_COLORS = ['#22D3EE', '#F472B6', '#34D399', '#FBBF24', '#A78BFA'];

export default function AddScreen() {
  const { categories, saveTransaction, saveHabit } = useApp();
  const [mode, setMode] = useState<'expense' | 'income' | 'habit'>('expense');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [habitName, setHabitName] = useState('');
  const [habitColor, setHabitColor] = useState(HABIT_COLORS[0] ?? '#22D3EE');
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const visibleCategories = useMemo(
    () => categories.filter((category) => category.kind === (mode === 'habit' ? 'habit' : mode)),
    [categories, mode],
  );

  const selectedCategory = categoryId ?? visibleCategories[0]?.id ?? null;

  async function submit() {
    if (mode === 'habit') {
      if (!habitName.trim()) {
        await hapticError();
        Alert.alert('Habitude', 'Indiquez un nom.');
        return;
      }
      await saveHabit({
        name: habitName,
        color: habitColor,
        category_id: selectedCategory,
      });
      setHabitName('');
      return;
    }

    const cents = eurosToCents(amount);
    if (cents === null || cents <= 0 || !selectedCategory) {
      await hapticError();
      Alert.alert('Transaction', 'Montant et catégorie sont requis.');
      return;
    }

    await saveTransaction({
      type: mode as TransactionType,
      amount_cents: cents,
      category_id: selectedCategory,
      note,
    });
    setAmount('');
    setNote('');
  }

  return (
    <SafeAreaView className="flex-1 bg-ink" edges={['top']}>
      <Screen>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-10">
          <Title>Ajout rapide</Title>
          <Subtitle>Dépense, revenu ou habitude, même hors ligne.</Subtitle>

          <View className="mt-4 flex-row gap-2">
            <View className="flex-1">
              <GhostButton label="Dépense" onPress={() => setMode('expense')} />
            </View>
            <View className="flex-1">
              <GhostButton label="Revenu" onPress={() => setMode('income')} />
            </View>
            <View className="flex-1">
              <GhostButton label="Habitude" onPress={() => setMode('habit')} />
            </View>
          </View>
          <Text className="mt-2 text-xs text-mist">Mode actif : {mode}</Text>

          {mode === 'habit' ? (
            <View className="mt-4 gap-4">
              <Field
                label="Nom de l'habitude"
                value={habitName}
                onChangeText={setHabitName}
                placeholder="Ex. Méditer 10 min"
              />
              <View>
                <Text className="mb-2 text-sm text-mist">Couleur</Text>
                <View className="flex-row flex-wrap">
                  {HABIT_COLORS.map((color) => (
                    <Chip
                      key={color}
                      label={color}
                      selected={habitColor === color}
                      onPress={() => setHabitColor(color)}
                    />
                  ))}
                </View>
              </View>
            </View>
          ) : (
            <View className="mt-4 gap-4">
              <Field
                label="Montant"
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0,00"
              />
              <Field
                label="Note (optionnel)"
                value={note}
                onChangeText={setNote}
                placeholder="Café, courses…"
              />
            </View>
          )}

          <View className="mt-4">
            <Text className="mb-2 text-sm text-mist">Catégorie</Text>
            <View className="flex-row flex-wrap">
              {visibleCategories.map((category) => (
                <Chip
                  key={category.id}
                  label={category.name}
                  selected={selectedCategory === category.id}
                  onPress={() => setCategoryId(category.id)}
                />
              ))}
            </View>
          </View>

          <View className="mt-6">
            <PrimaryButton label="Enregistrer" onPress={() => void submit()} />
          </View>
        </ScrollView>
      </Screen>
    </SafeAreaView>
  );
}
