import { Text, View } from 'react-native';

import type { HabitDay } from '@/types/models';

export function HabitChart({ data }: { data: HabitDay[] }) {
  return (
    <View className="gap-2">
      {data.map((item) => (
        <View key={item.day} className="flex-row items-center gap-3">
          <Text className="w-10 text-xs text-mist">{item.label}</Text>
          <View className="h-2 flex-1 overflow-hidden rounded-full bg-line">
            <View className="h-2 rounded-full bg-sky" style={{ width: `${item.rate}%` }} />
          </View>
          <Text className="w-10 text-right text-xs text-snow">{item.rate}%</Text>
        </View>
      ))}
    </View>
  );
}
