import { type ReactNode } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { hapticLight, hapticSelect } from '@/utils/haptics';

export function Screen({ children }: { children: ReactNode }) {
  return <View className="flex-1 bg-ink px-4 pt-2">{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  return <Text className="text-2xl font-semibold text-snow">{children}</Text>;
}

export function Subtitle({ children }: { children: ReactNode }) {
  return <Text className="mt-1 text-sm text-mist">{children}</Text>;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <View className={`rounded-3xl border border-line bg-card p-4 ${className}`}>{children}</View>;
}

export function KpiCard({
  label,
  value,
  hint,
  accent = 'mint',
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: 'mint' | 'coral' | 'amber' | 'sky';
}) {
  const accentClass =
    accent === 'coral'
      ? 'text-coral'
      : accent === 'amber'
        ? 'text-amber'
        : accent === 'sky'
          ? 'text-sky'
          : 'text-mint';
  return (
    <View className="min-w-[46%] flex-1 rounded-3xl border border-line bg-card p-4">
      <Text className="text-xs uppercase tracking-wide text-mist">{label}</Text>
      <Text className={`mt-2 text-2xl font-semibold ${accentClass}`}>{value}</Text>
      {hint ? <Text className="mt-1 text-xs text-mist">{hint}</Text> : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        void hapticLight();
        onPress();
      }}
      className={`items-center rounded-2xl px-4 py-3 ${disabled ? 'bg-line' : 'bg-mint'}`}
    >
      <Text className={`font-semibold ${disabled ? 'text-mist' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
}

export function GhostButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={() => {
        void hapticSelect();
        onPress();
      }}
      className="items-center rounded-2xl border border-line bg-panel px-4 py-3"
    >
      <Text className="font-medium text-snow">{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  ...props
}: TextInputProps & { label: string }) {
  return (
    <View className="gap-2">
      <Text className="text-sm text-mist">{label}</Text>
      <TextInput
        placeholderTextColor="#64748B"
        className="rounded-2xl border border-line bg-panel px-4 py-3 text-snow"
        {...props}
      />
    </View>
  );
}

export function Chip({
  label,
  selected,
  color,
  onPress,
}: {
  label: string;
  selected?: boolean;
  color?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        void hapticSelect();
        onPress();
      }}
      className={`mr-2 mb-2 rounded-full border px-3 py-2 ${
        selected ? 'border-mint bg-mint/20' : 'border-line bg-panel'
      }`}
    >
      <Text className="text-sm text-snow">
        {color ? '● ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <View className="items-center rounded-3xl border border-dashed border-line px-4 py-8">
      <Text className="text-center text-mist">{text}</Text>
    </View>
  );
}
