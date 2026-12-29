import { View } from 'react-native';
import { Bar, CartesianChart } from 'victory-native';

export function MonthlyChart({ data }: { data: Array<{ label: string; amount: number }> }) {
  return (
    <View style={{ height: 220 }}>
      <CartesianChart
        data={data}
        xKey="label"
        yKeys={['amount']}
        domainPadding={{ left: 24, right: 24, top: 16 }}
      >
        {({ points, chartBounds }) => (
          <Bar
            points={points.amount}
            chartBounds={chartBounds}
            color="#A78BFA"
            roundedCorners={{ topLeft: 8, topRight: 8 }}
          />
        )}
      </CartesianChart>
    </View>
  );
}
