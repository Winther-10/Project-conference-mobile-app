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
  logoSource, // Kept in props for compatibility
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
    <View className="bg-white pt-3.5 pb-4 px-4 sm:px-6 border-b border-slate-100 flex-row items-center z-30 shadow-xs">
      <TouchableOpacity
        onPress={leftAction.onPress}
        activeOpacity={0.7}
        className="w-10 h-10 sm:w-11 sm:h-11 items-center justify-center rounded-full bg-slate-50 border border-slate-200/80 shrink-0"
        accessibilityLabel={leftAction.accessibilityLabel}
      >
        <LeftIcon size={20} color="#475569" />
      </TouchableOpacity>

      <View className="mx-3.5 flex-1 min-w-0">
        <T.Headline className="text-slate-800 text-[16px] sm:text-[17px] font-bold" numberOfLines={1}>
          {title}
        </T.Headline>
        {subtitle ? (
          <T.Label className="text-slate-400 text-[11px] sm:text-xs uppercase tracking-wider mt-0.5" numberOfLines={1}>
            {subtitle}
          </T.Label>
        ) : null}
      </View>

      {rightAction && (
        <TouchableOpacity
          onPress={rightAction.onPress}
          activeOpacity={0.7}
          className={
            RightIcon 
              ? "w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-slate-50 border border-slate-200/80 items-center justify-center shrink-0" 
              : "px-3 py-1.5 bg-emerald-50 rounded-xl border border-emerald-200 shrink-0"
          }
          accessibilityLabel={rightAction.accessibilityLabel}
        >
          {RightIcon ? (
            <RightIcon size={20} color="#475569" />
          ) : (
            <T.Label className="text-emerald-700 font-bold text-xs">
              {rightAction.label || 'Action'}
            </T.Label>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}
