import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { Chip, Field, PrimaryButton } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import type { CategoryKind } from '@/types/models';
import { hapticWarning } from '@/utils/haptics';

const COLORS = ['#34D399', '#38BDF8', '#A78BFA', '#FBBF24', '#FB7185', '#F472B6'];

export default function CategoriesScreen() {
  const { categories, saveCategory, removeCategory } = useApp();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<CategoryKind>('expense');
  const [color, setColor] = useState(COLORS[0] ?? '#34D399');

  return (
    <View className="flex-1 bg-ink px-4 pt-4">
      <ScrollView contentContainerClassName="pb-10">
        <Text className="text-sm text-mist">Ajoutez, renommez ou retirez vos catégories.</Text>
        <View className="mt-4 gap-3">
          <Field label="Nom" value={name} onChangeText={setName} placeholder="Nouvelle catégorie" />
          <View className="flex-row flex-wrap">
            <Chip label="Dépense" selected={kind === 'expense'} onPress={() => setKind('expense')} />
            <Chip label="Revenu" selected={kind === 'income'} onPress={() => setKind('income')} />
            <Chip label="Habitude" selected={kind === 'habit'} onPress={() => setKind('habit')} />
          </View>
          <View className="flex-row flex-wrap">
            {COLORS.map((item) => (
              <Chip key={item} label={item} selected={color === item} onPress={() => setColor(item)} />
            ))}
          </View>
          <PrimaryButton
            label="Ajouter"
            onPress={() => {
              if (!name.trim()) {
                Alert.alert('Catégorie', 'Le nom est requis.');
                return;
              }
              void saveCategory({ name: name.trim(), kind, color, icon: 'pricetag' }).then(() =>
                setName(''),
              );
            }}
          />
        </View>

        <View className="mt-6">
          {categories.map((category) => (
            <Pressable
              key={category.id}
              onLongPress={() => {
                void hapticWarning();
                Alert.alert('Supprimer', `Supprimer « ${category.name} » ?`, [
                  { text: 'Annuler', style: 'cancel' },
                  {
                    text: 'Supprimer',
                    style: 'destructive',
                    onPress: () => void removeCategory(category.id),
                  },
                ]);
              }}
              className="mb-2 flex-row items-center justify-between rounded-2xl border border-line bg-card px-4 py-3"
            >
              <View className="flex-row items-center gap-3">
                <View className="h-3 w-3 rounded-full" style={{ backgroundColor: category.color }} />
                <Text className="text-snow">{category.name}</Text>
              </View>
              <Text className="text-xs text-mist">{category.kind}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
