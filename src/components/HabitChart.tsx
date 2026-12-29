import { View } from 'react-native';
import { CartesianChart, Line } from 'victory-native';

import type { HabitDay } from '@/types/models';

/** Courbe du taux de complétion des habitudes. */
export function HabitChart({ data }: { data: HabitDay[] }) {
  const chartData = data.map((item) => ({ label: item.label, rate: item.rate }));
  return (
    <View style={{ height: 200 }}>
      <CartesianChart
        data={chartData}
        xKey="label"
        yKeys={['rate']}
        domain={{ y: [0, 100] }}
        domainPadding={{ left: 16, right: 16, top: 16 }}
      >
        {({ points }) => <Line points={points.rate} color="#38BDF8" strokeWidth={3} />}
      </CartesianChart>
    </View>
  );
}
