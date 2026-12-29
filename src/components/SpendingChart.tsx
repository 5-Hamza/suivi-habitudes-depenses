import { View } from 'react-native';
import { Bar, CartesianChart } from 'victory-native';

import type { DaySpend } from '@/types/models';

/** Graphique en barres des dépenses (victory-native + Skia). */
export function SpendingChart({ data }: { data: DaySpend[] }) {
  const chartData = data.map((item) => ({ label: item.label, amount: item.amount }));
  return (
    <View style={{ height: 220 }}>
      <CartesianChart
        data={chartData}
        xKey="label"
        yKeys={['amount']}
        domainPadding={{ left: 24, right: 24, top: 16 }}
      >
        {({ points, chartBounds }) => (
          <Bar
            points={points.amount}
            chartBounds={chartBounds}
            color="#34D399"
            roundedCorners={{ topLeft: 8, topRight: 8 }}
          />
        )}
      </CartesianChart>
    </View>
  );
}
