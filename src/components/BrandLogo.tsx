import { Image } from 'react-native';

type BrandLogoProps = {
  width?: number;
};

export function BrandLogo({ width = 180 }: BrandLogoProps) {
  return (
    <Image
      source={require('../../assets/branding/logo-primary-transparent.png')}
      accessible
      accessibilityLabel="Bean Scene"
      resizeMode="contain"
      style={{ width, height: Math.round(width * 300 / 830) }}
    />
  );
}
