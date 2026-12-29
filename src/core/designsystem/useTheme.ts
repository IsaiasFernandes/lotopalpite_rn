import { useColorScheme } from 'react-native';

import {
  coresDasLoterias,
  darkColors,
  lightColors,
  premioGanhoEscuro,
  primeiroPlanoEscuro,
  radii,
  spacing,
  typography,
  type LoteriaId,
} from './tokens';

export function useTheme() {
  const dark = useColorScheme() === 'dark';
  return {
    dark,
    colors: dark ? darkColors : lightColors,
    loterias: coresDasLoterias,
    /** Cores de texto/ícone sobre `surface`/`background` (legíveis nos dois temas). */
    fg: {
      forte: (l: LoteriaId) => (dark ? primeiroPlanoEscuro[l].forte : coresDasLoterias[l].forte),
      escuro: (l: LoteriaId) => (dark ? primeiroPlanoEscuro[l].escuro : coresDasLoterias[l].escuro),
      premio: dark ? premioGanhoEscuro : '#1F7A4D',
    },
    typography,
    radii,
    spacing,
  };
}
export type Theme = ReturnType<typeof useTheme>;
