import type { LoteriaId } from '@/core/domain';

export type { LoteriaId };

export type ColorScheme = {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
};

export const lightColors: ColorScheme = {
  primary: '#0F5C7A',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D7ECF4',
  onPrimaryContainer: '#0B3E53',
  secondary: '#A14A04',
  onSecondary: '#FFFFFF',
  background: '#F7F8FA',
  onBackground: '#111827',
  surface: '#FFFFFF',
  onSurface: '#111827',
  onSurfaceVariant: '#4B5563',
  outline: '#D1D5DB',
};

export const darkColors: ColorScheme = {
  primary: '#7CC4E0',
  onPrimary: '#062635',
  primaryContainer: '#1B3A4A',
  onPrimaryContainer: '#D7ECF4',
  secondary: '#F5B65A',
  onSecondary: '#3A2200',
  background: '#0B1218',
  onBackground: '#E6EDF3',
  surface: '#121C24',
  onSurface: '#E6EDF3',
  onSurfaceVariant: '#9AA8B4',
  outline: '#2A3A46',
};

export type CoresDaLoteria = { forte: string; claro: string; escuro: string };

export const coresDasLoterias: Record<LoteriaId, CoresDaLoteria> = {
  MEGA_SENA: { forte: '#1F7A4D', claro: '#DDF1E6', escuro: '#0F3F27' },
  QUINA: { forte: '#3442A8', claro: '#E3E6FA', escuro: '#1C2466' },
  LOTOFACIL: { forte: '#7E2A84', claro: '#F3E3F4', escuro: '#4A154E' },
  LOTOMANIA: { forte: '#B34A08', claro: '#FCE9DA', escuro: '#5E2603' },
};

/** Cores do trevo oficial da Caixa; usadas só no ícone (os temas acima não mudam). */
export const coresDoIconeOficial: Record<LoteriaId, string> = {
  MEGA_SENA: '#209869',
  QUINA: '#260085',
  LOTOFACIL: '#930089',
  LOTOMANIA: '#F78100',
};

/** Fundo do selo do ícone: branco nos dois temas, para o trevo manter as cores oficiais. */
export const fundoDoSeloDoIcone = '#FFFFFF';

/**
 * Variantes de primeiro plano (texto/ícone) para fundos escuros (#121C24):
 * `forte`/`escuro` originais têm contraste < 3:1 ali. Todas >= 4.5:1.
 */
export const primeiroPlanoEscuro: Record<LoteriaId, { forte: string; escuro: string }> = {
  MEGA_SENA: { forte: '#5FD39A', escuro: '#9BE3BF' },
  QUINA: { forte: '#9AA6FF', escuro: '#C3CAFF' },
  LOTOFACIL: { forte: '#DB97E1', escuro: '#EBC3EF' },
  LOTOMANIA: { forte: '#F59A5E', escuro: '#F9C29B' },
};
export const premioGanhoEscuro = '#5FD39A';

/** Cores semânticas fixas (spec 1.4). */
export const acentos = {
  bolaAcertoFundo: '#F5B65A',
  bolaAcertoTexto: '#3A2200',
  bolaApagadaFundo: '#EEF1F4',
  bolaApagadaTexto: '#4B5563',
  trilhaBarra: '#EEF1F4',
  atrasoBarra: '#A14A04',
  heatmapFundo: ['#F3F4F6', '#FCE9DA', '#F6C9A3', '#E38B4C', '#B34A08'],
  heatmapTexto: ['#2B1102', '#2B1102', '#2B1102', '#2B1102', '#FFFFFF'],
  avisoProbabilidadeFundo: '#FFF4E0',
  avisoProbabilidadeTexto: '#5C3300',
  avisoCondicionalFundo: '#FDECEC',
  avisoCondicionalTitulo: '#7A1111',
  avisoCondicionalCorpo: '#5B1010',
  premioGanho: '#1F7A4D',
  abaNaoSelecionada: 'rgba(255,255,255,0.85)',
  iconeFundo: '#0F5C7A',
} as const;

export const typography = {
  headlineMedium: { fontSize: 24, fontWeight: '700' },
  titleLarge: { fontSize: 20, fontWeight: '700' },
  titleMedium: { fontSize: 16, fontWeight: '700' },
  titleSmall: { fontSize: 14, fontWeight: '500' },
  bodyMedium: { fontSize: 14, fontWeight: '400', fontVariant: ['tabular-nums'] },
  bodySmall: { fontSize: 12, fontWeight: '400' },
  labelLarge: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  labelMedium: { fontSize: 12, fontWeight: '500' },
} as const;
export type TypographyVariant = keyof typeof typography;

export const radii = { small: 10, medium: 16, large: 20, icone: 14, celulaHeatmap: 6, pill: 999 } as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, bola: 5 } as const;
