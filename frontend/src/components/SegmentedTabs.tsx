import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { T } from './Typography';
import { Colors } from '../theme/tokens';

type TabItem = {
  key: string;
  label: string;
  tone?: 'primary' | 'secondary' | 'neutral';
};

export function SegmentedTabs({
  items,
  value,
  onChange,
}: {
  items: TabItem[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <View
      className="flex-row bg-stone-50 p-2 rounded-[24px] shadow-sm shadow-slate-200"
      style={{
        borderWidth: 1,
        borderColor: Colors.stone100,
      }}
    >
      {items.map((item) => {
        const selected = item.key === value;
        const tone = item.tone ?? 'neutral';

        const selectedClass =
          tone === 'primary'
            ? 'bg-primary'
            : tone === 'secondary'
              ? 'bg-secondary'
              : 'bg-ink';

        return (
          <TouchableOpacity
            key={item.key}
            onPress={() => onChange(item.key)}
            activeOpacity={0.9}
            className={`flex-1 py-4 rounded-[18px] items-center justify-center ${selected ? selectedClass : ''}`}
          >
            <T.Label
              className={`text-[10px] tracking-widest ${selected ? 'text-white' : 'text-stone-500'}`}
              lang="en"
            >
              {item.label}
            </T.Label>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
