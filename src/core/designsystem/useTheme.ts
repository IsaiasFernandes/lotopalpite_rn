import { useColorScheme } from 'react-native';

import { coresDasLoterias, darkColors, lightColors, radii, spacing, typography } from './tokens';

export function useTheme() {
  const dark = useColorScheme() === 'dark';
  return {
    dark,
    colors: dark ? darkColors : lightColors,
    loterias: coresDasLoterias,
    typography,
    radii,
    spacing,
  };
}
export type Theme = ReturnType<typeof useTheme>;
