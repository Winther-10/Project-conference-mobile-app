import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { Colors, Typography as Font } from '../theme/tokens';

type Variant =
  | 'display'
  | 'headline'
  | 'title'
  | 'body'
  | 'label'
  | 'thaiTitle'
  | 'thaiBody';

type Props = TextProps & {
  variant?: Variant;
  color?: string;
  lang?: string;
};

export function T({ variant = 'body', color, style, children, ...rest }: Props) {
  
  // Force Sarabun based on variant
  const getFontStyle = (v: Variant): TextStyle => {
    switch (v) {
      case 'display':
        return { fontFamily: 'Sarabun_700Bold', fontSize: 24, lineHeight: 30 };
      case 'headline':
        return { fontFamily: 'Sarabun_600SemiBold', fontSize: 18, lineHeight: 24 };
      case 'title':
      case 'thaiTitle':
        return { fontFamily: 'Sarabun_700Bold', fontSize: 16, lineHeight: 22 };
      case 'label':
        return { fontFamily: 'Sarabun_500Medium', fontSize: 12, lineHeight: 16, letterSpacing: 0.5 };
      case 'body':
      case 'thaiBody':
      default:
        return { fontFamily: 'Sarabun_400Regular', fontSize: 14, lineHeight: 20 };
    }
  };

  const fontStyle = getFontStyle(variant);
  
  // Final combined style: 
  // 1. Variant defaults
  // 2. Color (if provided as prop)
  // 3. Style (from props/className)
  const finalStyle: TextStyle = {
    ...fontStyle,
    ...(color ? { color } : {}),
  };

  return (
    <Text {...rest} style={[finalStyle, style]}>
      {children}
    </Text>
  );
}

T.Display = (p: Omit<Props, 'variant'>) => <T {...p} variant="display" />;
T.Headline = (p: Omit<Props, 'variant'>) => <T {...p} variant="headline" />;
T.Title = (p: Omit<Props, 'variant'>) => <T {...p} variant="title" />;
T.Body = (p: Omit<Props, 'variant'>) => <T {...p} variant="body" />;
T.Label = (p: Omit<Props, 'variant'>) => <T {...p} variant="label" />;
T.ThaiTitle = (p: Omit<Props, 'variant'>) => <T {...p} variant="thaiTitle" />;
T.ThaiHeadline = (p: Omit<Props, 'variant'>) => <T {...p} variant="headline" />;
T.ThaiBody = (p: Omit<Props, 'variant'>) => <T {...p} variant="thaiBody" />;
