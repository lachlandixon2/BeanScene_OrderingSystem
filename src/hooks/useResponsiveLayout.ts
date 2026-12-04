import { useWindowDimensions } from 'react-native';
import { theme } from '../theme/theme';

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 768;
  const isLandscape = width > height;
  const contentPadding = width >= 1024 ? theme.spacing.xxl : theme.spacing.xl;

  return {
    width,
    height,
    isTablet,
    isLandscape,
    contentPadding,
    maxContentWidth: isTablet ? 960 : 520,
  };
}
