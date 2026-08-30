import { Dimensions, PixelRatio, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Standard mobile baseline width (iPhone / Modern Android standard: ~390px)
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

/**
 * Scale value proportionally to screen width
 */
export const scale = (size: number): number => {
  return (SCREEN_WIDTH / BASE_WIDTH) * size;
};

/**
 * Scale value proportionally to screen height
 */
export const verticalScale = (size: number): number => {
  return (SCREEN_HEIGHT / BASE_HEIGHT) * size;
};

/**
 * Moderate scale with customizable factor to prevent too extreme shrinking on small screens or stretching on tablets
 */
export const moderateScale = (size: number, factor = 0.5): number => {
  const scaled = size + (scale(size) - size) * factor;
  return Math.round(PixelRatio.roundToNearestPixel(scaled));
};

/**
 * Proportional font scaler for crisp, readable typography across all screen sizes
 * Scales down gracefully on small devices (<375px) and caps sensibly on tablets/desktop web
 */
export const responsiveFontSize = (fontSize: number): number => {
  if (Platform.OS === 'web') {
    // On web, maintain readable base size
    return fontSize;
  }
  const ratio = SCREEN_WIDTH / BASE_WIDTH;
  // Bounded between 0.85x (small phone) and 1.2x (large phone/tablet)
  const boundedRatio = Math.min(Math.max(ratio, 0.86), 1.2);
  return Math.round(PixelRatio.roundToNearestPixel(fontSize * boundedRatio));
};

export const isSmallScreen = SCREEN_WIDTH < 375;
export const isMediumScreen = SCREEN_WIDTH >= 375 && SCREEN_WIDTH < 768;
export const isTablet = SCREEN_WIDTH >= 768;
export const isWebDesktop = Platform.OS === 'web' && SCREEN_WIDTH >= 1024;
export const screenWidth = SCREEN_WIDTH;
export const screenHeight = SCREEN_HEIGHT;
