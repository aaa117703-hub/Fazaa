// خرائط مجانية 100% (OpenFreeMap + MapLibre) بدون أي API key
export type MapThemeMode = 'auto' | 'light' | 'dark';

export const OPENFREEMAP_STYLES = {
  // فاتح هادئ ومفصّل للشوارع والمباني والحدائق والأنهار
  liberty: 'https://tiles.openfreemap.org/styles/liberty',
  // داكن كحلي/رمادي مطفي ومريح للعين بالليل
  fiord: 'https://tiles.openfreemap.org/styles/fiord',
} as const;

// الذهبي محصور بالمسار الفعّال والدبوس الرئيسي والزر الرئيسي فقط
export const ROUTE_COLORS = {
  line: '#FFC93C',
  casingLight: 'rgba(20, 23, 26, 0.45)',
  casingDark: 'rgba(10, 14, 20, 0.72)',
} as const;

export function resolveMapStyleUrl(appIsDark: boolean, mapTheme: MapThemeMode = 'auto'): string {
  const useDark = mapTheme === 'auto' ? appIsDark : mapTheme === 'dark';
  return useDark ? OPENFREEMAP_STYLES.fiord : OPENFREEMAP_STYLES.liberty;
}

export function getRoutePaint(appIsDark: boolean, mapTheme: MapThemeMode = 'auto') {
  const useDark = mapTheme === 'auto' ? appIsDark : mapTheme === 'dark';
  return {
    casing: {
      lineColor: useDark ? ROUTE_COLORS.casingDark : ROUTE_COLORS.casingLight,
      lineWidth: 7.5,
      lineCap: 'round' as const,
      lineJoin: 'round' as const,
    },
    core: {
      lineColor: ROUTE_COLORS.line,
      lineWidth: 4.5,
      lineCap: 'round' as const,
      lineJoin: 'round' as const,
    },
  };
}
