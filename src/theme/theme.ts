import { StyleSheet } from 'react-native';
import { colors } from './colors';

export const theme = {
  colors,
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  radii: {
    sm: 6,
    md: 10,
    lg: 16,
  },
  touchTargets: {
    minHeight: 48,
  },
  typography: {
    body: 13,
    bodyLarge: 16,
    heading: 22,
    headingLarge: 28,
  },
  fonts: {
    regular: 'OpenSans_400Regular',
    bold: 'OpenSans_700Bold',
    lightHeading: 'OpenSans_300Light',
    fallback: 'Arial',
  },
} as const;

export const textStyles = StyleSheet.create({
  body: {
    color: colors.beanDarkBlue,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
  },
  bodyLarge: {
    color: colors.beanDarkBlue,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.bodyLarge,
  },
  heading: {
    color: colors.beanLightBlue,
    fontFamily: theme.fonts.lightHeading,
    fontSize: theme.typography.heading,
  },
  headingLarge: {
    color: colors.beanLightBlue,
    fontFamily: theme.fonts.lightHeading,
    fontSize: theme.typography.headingLarge,
  },
  subHeading: {
    color: colors.beanMidBlue,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.bodyLarge,
  },
});
