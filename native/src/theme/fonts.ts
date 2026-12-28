import { Platform, TextStyle } from 'react-native';

export const FONTS = {
  regular: 'Tajawal_400Regular',
  medium: 'Tajawal_500Medium',
  bold: 'Tajawal_700Bold',
  extraBold: 'Tajawal_800ExtraBold',
} as const;

type WeightKey = keyof typeof FONTS;

/**
 * Android-safe Arabic text style generator:
 * - Never pairs `fontWeight` with `fontFamily` on Android
 * - Avoids `letterSpacing` on Arabic glyphs
 * - Uses comfortable `lineHeight` (~1.5x) & `paddingHorizontal` on <Text>
 * - Never uses `includeFontPadding`
 */
export function arabicText(
  size: number,
  weight: WeightKey = 'regular',
  extra?: TextStyle
): TextStyle {
  return {
    fontFamily: FONTS[weight],
    fontSize: size,
    lineHeight: Math.round(size * 1.52),
    paddingHorizontal: Platform.OS === 'android' ? 4 : 0,
    ...extra,
  };
}
