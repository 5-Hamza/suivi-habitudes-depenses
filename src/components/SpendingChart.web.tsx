import { Text, View } from 'react-native';

import type { DaySpend } from '@/types/models';

/** Repli web : barres en vues natives, Skia n'étant pas requis pour le bundling web. */
export function SpendingChart({ data }: { data: DaySpend[] }) {
  const max = Math.max(1, ...data.map((item) => item.amount));
  return (
    <View className="h-52 flex-row items-end justify-between gap-2 px-1">
      {data.map((item) => (
        <View key={item.day} className="flex-1 items-center">
          <View
            className="w-full rounded-t-lg bg-mint"
            style={{ height: Math.max(8, (item.amount / max) * 160) }}
          />
          <Text className="mt-2 text-[10px] text-mist">{item.label}</Text>
        </View>
      ))}
    </View>
  );
}
