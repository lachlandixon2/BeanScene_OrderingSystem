import { StyleSheet, View } from 'react-native';
import { Circle, Svg, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme/colors';

type BrandLogoProps = {
  variant?: 'light' | 'dark';
  width?: number;
};

export function BrandLogo({ variant = 'light', width = 180 }: BrandLogoProps) {
  const textColor = variant === 'light' ? colors.beanDarkBlue : colors.white;
  const beanColor = variant === 'light' ? colors.beanMidBlue : colors.beanLightBlue;
  return (
    <View accessibilityLabel="Bean Scene">
      <Svg width={width} height={Math.round(width * 0.34)} viewBox="0 0 180 62">
        <Circle cx="25" cy="31" r="20" fill={beanColor} />
        <SvgText x="25" y="38" fill={colors.white} fontSize="20" fontWeight="700" textAnchor="middle">B</SvgText>
        <SvgText x="58" y="40" fill={textColor} fontSize="28" fontWeight="300">BEAN</SvgText>
        <SvgText x="58" y="56" fill={textColor} fontSize="14" fontWeight="700" letterSpacing="4">SCENE</SvgText>
      </Svg>
    </View>
  );
}
