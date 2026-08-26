import React from 'react';
import { View, TouchableOpacity, ImageSourcePropType } from 'react-native';
import { T } from './Typography';
import { Colors } from '../theme/tokens';

type HeaderAction = {
  icon: React.ComponentType<any>;
  onPress: () => void;
  accessibilityLabel?: string;
};

export function AppHeader({
  title,
  subtitle,
  logoSource, // Kept in props for compatibility but ignored in UI
  leftAction,
  rightAction,
}: {
  title: string;
  subtitle?: string;
  logoSource?: ImageSourcePropType;
  leftAction: HeaderAction;
  rightAction?: HeaderAction & { label?: string; icon?: React.ComponentType<any> };
}) {
  const LeftIcon = leftAction.icon;
  const RightIcon = rightAction?.icon;

  return (
    <View className="bg-white pt-4 pb-6 px-8 border-b border-slate-50 flex-row items-center z-30 shadow-sm shadow-slate-50">
      <TouchableOpacity
        onPress={leftAction.onPress}
        activeOpacity={0.7}
        className="w-12 h-12 items-center justify-center rounded-full bg-white shadow-md shadow-slate-200 border border-slate-50"
        accessibilityLabel={leftAction.accessibilityLabel}
      >
        <LeftIcon size={24} color="#64748B" />
      </TouchableOpacity>

      <View className="ml-6 flex-1">
        <T.Display className="text-lg text-slate-800">
          {title}
        </T.Display>
        {subtitle ? (
          <T.Label className="text-[#94A3B8] uppercase tracking-wider" style={{ textTransform: 'uppercase', marginTop: 2 }}>
            {subtitle}
          </T.Label>
        ) : null}
      </View>

      {rightAction && (
        <TouchableOpacity
          onPress={rightAction.onPress}
          activeOpacity={0.7}
          className={RightIcon ? "w-12 h-12 rounded-full bg-white items-center justify-center shadow-md shadow-slate-200 border border-slate-50" : "px-4 py-2 bg-green-50 rounded-2xl border border-green-100"}
          accessibilityLabel={rightAction.accessibilityLabel}
        >
          {RightIcon ? (
            <RightIcon size={24} color="#64748B" />
          ) : (
            <T.Label className="text-green-600 font-bold text-[12px]">
              {rightAction.label || 'Action'}
            </T.Label>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}
