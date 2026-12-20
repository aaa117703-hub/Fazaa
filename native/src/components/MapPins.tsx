import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { isDarkTheme } from '@/lib/theme';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

export type MapPinType = 'crane' | 'broken' | 'fuel' | 'repair' | 'oil';
export type CraneStatus = 'available' | 'busy' | 'en_route';

export const PIN_COLORS: Record<
  MapPinType,
  { bg: string; icon: string }
> = {
  crane: { bg: '#10B981', icon: '#FFFFFF' },
  broken: { bg: '#EF4444', icon: '#FFFFFF' },
  fuel: { bg: '#0EA5E9', icon: '#FFFFFF' },
  repair: { bg: '#FFC93C', icon: '#14171A' },
  oil: { bg: '#F97316', icon: '#FFFFFF' },
};

export function getCranePinColors(status: CraneStatus = 'available'): {
  bg: string;
  icon: string;
} {
  if (status === 'busy') return { bg: '#F59E0B', icon: '#14171A' };
  if (status === 'en_route') return { bg: '#FFC93C', icon: '#14171A' };
  return { bg: '#10B981', icon: '#FFFFFF' };
}

function PinGlyph({ type, color }: { type: MapPinType; color: string }) {
  switch (type) {
    case 'crane':
      return (
        <G>
          <Path
            d="M3 16.5h11V11H9l-1.5 2H3v3.5z"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
            fill="none"
          />
          <Path
            d="M14 16.5h6l-1.2-4.2A2 2 0 0 0 16.9 11H14v5.5z"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
            fill="none"
          />
          <Path
            d="M5.5 11.5 L11.5 6.5 L11.5 9.2"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <Circle cx={6.5} cy={17.5} r={1.8} fill={color} />
          <Circle cx={17} cy={17.5} r={1.8} fill={color} />
        </G>
      );

    case 'broken':
      return (
        <G>
          <Path
            d="M4.5 14.5l1.4-4A2 2 0 0 1 7.8 9.2h8.4a2 2 0 0 1 1.9 1.3l1.4 4"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
            fill="none"
          />
          <Rect
            x={3.5}
            y={13.8}
            width={17}
            height={4.2}
            rx={1.5}
            stroke={color}
            strokeWidth={1.8}
            fill="none"
          />
          <Circle cx={7} cy={18.5} r={1.5} fill={color} />
          <Circle cx={17} cy={18.5} r={1.5} fill={color} />
          <Path d="M12 4.3l2.6 4.4H9.4L12 4.3z" fill={color} />
        </G>
      );

    case 'fuel':
      return (
        <G>
          <Path
            d="M6 19V6.5A1.5 1.5 0 0 1 7.5 5h6A1.5 1.5 0 0 1 15 6.5V19"
            stroke={color}
            strokeWidth={1.8}
            fill="none"
          />
          <Rect x={8.2} y={7.5} width={4.6} height={3.6} rx={0.8} fill={color} />
          <Path
            d="M4.8 19h11.4"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Path
            d="M15 9.5h1.8a1.6 1.6 0 0 1 1.6 1.6v4.6a1.4 1.4 0 0 0 2.8 0v-5l-2.4-2.4"
            stroke={color}
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </G>
      );

    case 'repair':
      return (
        <Path
          d="M14.7 6.3a4 4 0 0 0-5.1 5.1L5 16l3 3 4.6-4.6a4 4 0 0 0 5.1-5.1l-2.3 2.3-2.5-.5-.5-2.5 2.3-2.3z"
          stroke={color}
          strokeWidth={1.8}
          strokeLinejoin="round"
          fill="none"
        />
      );

    case 'oil':
      return (
        <G>
          <Path
            d="M3.5 13.5l2.5-1.2h5.2l1.6 1.4 5.5-2.2 1.2 1.6-6.2 4.9H6l-2.5-4.5z"
            stroke={color}
            strokeWidth={1.75}
            strokeLinejoin="round"
            fill="none"
          />
          <Path
            d="M8.5 9.5v2.8M6.8 9.5h3.4"
            stroke={color}
            strokeWidth={1.75}
            strokeLinecap="round"
          />
          <Path
            d="M19.6 14.8c0 0 1.7 2 1.7 3.1a1.7 1.7 0 1 1-3.4 0c0-1.1 1.7-3.1 1.7-3.1z"
            fill={color}
          />
        </G>
      );
  }
}

interface MapPinProps {
  type: MapPinType;
  craneStatus?: CraneStatus;
  size?: number;
  selected?: boolean;
  showPulse?: boolean;
}

export function MapPin({
  type,
  craneStatus = 'available',
  size = 40,
  selected = false,
  showPulse = type === 'broken',
}: MapPinProps) {
  const palette =
    type === 'crane' ? getCranePinColors(craneStatus) : PIN_COLORS[type];
  const height = Math.round(size * 1.18);

  return (
    <View
      style={[
        styles.pinWrap,
        selected && { transform: [{ scale: 1.14 }, { translateY: -4 }] },
      ]}
    >
      {showPulse && <View style={styles.pulseRing} />}
      <Svg width={size} height={height} viewBox="0 0 44 52" fill="none">
        <Path
          d="M22 2C11.5 2 3 10.5 3 21c0 12.6 15.1 26.2 17.7 28.4a2 2 0 0 0 2.6 0C25.9 47.2 41 33.6 41 21 41 10.5 32.5 2 22 2z"
          fill={palette.bg}
          stroke="#FFFFFF"
          strokeWidth={2.4}
        />
        <G transform="translate(10, 9)">
          <PinGlyph type={type} color={palette.icon} />
        </G>
      </Svg>
    </View>
  );
}

// heading: اتجاه الجهاز بالدرجات (0 = الشمال)، السهم الأبيض يدور معه
export function UserLocationMarker({ size = 28, heading = 0 }: { size?: number; heading?: number }) {
  return (
    <View style={[styles.userWrap, { transform: [{ rotate: `${heading}deg` }] }]}>
      <Svg width={size} height={size} viewBox="0 0 28 28">
        <Circle
          cx={14}
          cy={14}
          r={12}
          fill="#2563EB"
          stroke="#FFFFFF"
          strokeWidth={2.5}
        />
        <Path
          d="M14 7.5 L19 18.5 L14 15.8 L9 18.5 Z"
          fill="#FFFFFF"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  pinWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 6,
  },
  pulseRing: {
    position: 'absolute',
    bottom: -4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.65)',
  },
  userWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 5,
  },
});

/** إسناد الخريطة: نص صغير شفاف بالزاوية بدل أيقونة i الكبيرة (الإسناد مطلوب قانونياً) */
export function MapCredit() {
  const dark = isDarkTheme();
  return (
    <Text
      pointerEvents="none"
      style={{
        position: 'absolute',
        alignSelf: 'center',
        bottom: 4,
        left: 0,
        right: 0,
        textAlign: 'center',
        fontSize: 8,
        opacity: 0.5,
        color: dark ? '#AEBBCA' : '#3C4753',
      }}>
      © OpenFreeMap · © OpenMapTiles · © OpenStreetMap
    </Text>
  );
}
