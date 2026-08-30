import React from 'react';
import { Text, TextProps, TextStyle, StyleSheet, Platform } from 'react-native';
import { responsiveFontSize } from '../utils/responsive';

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
  // Proportional Sarabun configuration with responsive scaling and generous line heights for Thai tone marks
  const getFontStyle = (v: Variant): TextStyle => {
    switch (v) {
      case 'display':
        const displaySize = responsiveFontSize(23);
        return { fontFamily: 'Sarabun_700Bold', fontSize: displaySize, lineHeight: Math.round(displaySize * 1.38) };
      case 'headline':
        const headlineSize = responsiveFontSize(17);
        return { fontFamily: 'Sarabun_600SemiBold', fontSize: headlineSize, lineHeight: Math.round(headlineSize * 1.44) };
      case 'title':
      case 'thaiTitle':
        const titleSize = responsiveFontSize(15);
        return { fontFamily: 'Sarabun_700Bold', fontSize: titleSize, lineHeight: Math.round(titleSize * 1.46) };
      case 'label':
        const labelSize = responsiveFontSize(12);
        return { fontFamily: 'Sarabun_600SemiBold', fontSize: labelSize, lineHeight: Math.round(labelSize * 1.45), letterSpacing: 0.2 };
      case 'body':
      case 'thaiBody':
      default:
        const bodySize = responsiveFontSize(13.5);
        return { fontFamily: 'Sarabun_400Regular', fontSize: bodySize, lineHeight: Math.round(bodySize * 1.52) };
    }
  };

  const fontStyle = getFontStyle(variant);
  const flattened = StyleSheet.flatten(style) || {};

  // Intelligent mapping of weight to Sarabun font variants
  let chosenFontFamily = fontStyle.fontFamily;
  if (flattened.fontFamily && flattened.fontFamily.includes('Sarabun')) {
    chosenFontFamily = flattened.fontFamily;
  } else if (
    flattened.fontWeight === 'bold' ||
    flattened.fontWeight === '700' ||
    flattened.fontWeight === '800' ||
    flattened.fontWeight === '900'
  ) {
    chosenFontFamily = 'Sarabun_700Bold';
  } else if (flattened.fontWeight === '600') {
    chosenFontFamily = 'Sarabun_600SemiBold';
  } else if (flattened.fontWeight === '500') {
    chosenFontFamily = 'Sarabun_500Medium';
  }

  const finalStyle: TextStyle = {
    ...fontStyle,
    ...flattened,
    fontFamily: chosenFontFamily,
    // On Android, remove numeric/string fontWeight when custom font is set to prevent Roboto fallback
    ...(Platform.OS === 'android' ? { fontWeight: undefined } : {}),
    ...(color ? { color } : {}),
  };

  return (
    <Text {...rest} style={finalStyle}>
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
