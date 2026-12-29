import { Text, View } from 'react-native';

export function MonthlyChart({ data }: { data: Array<{ label: string; amount: number }> }) {
  const max = Math.max(1, ...data.map((item) => item.amount));
  return (
    <View className="h-52 flex-row items-end justify-between gap-2">
      {data.map((item) => (
        <View key={item.label} className="flex-1 items-center">
          <View
            className="w-full rounded-t-lg bg-violet-400"
            style={{ height: Math.max(8, (item.amount / max) * 160) }}
          />
          <Text className="mt-2 text-[10px] text-mist">{item.label}</Text>
        </View>
      ))}
    </View>
  );
}
