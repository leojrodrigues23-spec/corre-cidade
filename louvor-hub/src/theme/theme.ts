/**
 * Design tokens do Louvor Hub.
 * Todos os componentes devem ler cores, espaçamentos, raios, sombras e
 * tipografia a partir deste arquivo (via `useTheme()` / `createStyles()`).
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

// ---------------------------------------------------------------------------
// Paleta base
// ---------------------------------------------------------------------------
export const palette = {
  navy900: '#0F172A',
  navy800: '#1E293B',
  navy700: '#334155',
  indigoDeep: '#2A1B5E',
  purple600: '#7C3AED',
  purple700: '#6D28D9',
  purple400: '#A78BFA',
  purple100: '#F3EEFF',
  purple50: '#F8F5FF',
  white: '#FFFFFF',
  gray50: '#F4F5FA',
  gray100: '#EEF0F6',
  gray200: '#E2E5EE',
  gray300: '#CBD2DD',
  gray400: '#94A3B8',
  gray500: '#64748B',
  gray600: '#475569',
  green100: '#DCFCE7',
  green700: '#15803D',
  amber100: '#FEF3C7',
  amber400: '#FBBF24',
  amber700: '#B45309',
  red100: '#FEE2E2',
  red500: '#EF4444',
  red600: '#DC2626',
  orange50: '#FFF3E6',
  orange700: '#C2410C',
  youtube: '#FF0033',
} as const;

/** Cores de identidade (avatares, ícones de categoria, nomes no chat). */
export const accents = {
  purple: { bg: '#F3EEFF', fg: '#7C3AED' },
  blue: { bg: '#E6EEFF', fg: '#2563EB' },
  pink: { bg: '#FDE8F1', fg: '#DB2777' },
  cyan: { bg: '#E0F5FB', fg: '#0891B2' },
  amber: { bg: '#FEF3E2', fg: '#D97706' },
  green: { bg: '#E3F7EC', fg: '#059669' },
  orange: { bg: '#FFEDE0', fg: '#EA580C' },
  slate: { bg: '#EEF0F6', fg: '#475569' },
} as const;
export type AccentName = keyof typeof accents;

/** Gradientes sólidos usados nos avatares com iniciais. */
export const avatarGradients: Record<string, readonly [string, string]> = {
  pink: ['#F472B6', '#EC4899'],
  purple: ['#C084FC', '#A855F7'],
  blue: ['#60A5FA', '#3B82F6'],
  green: ['#34D399', '#10B981'],
  orange: ['#FB923C', '#F97316'],
  amber: ['#FCD34D', '#F59E0B'],
  cyan: ['#22D3EE', '#0EA5E9'],
  brand: ['#A855F7', '#DB2777'],
};

// ---------------------------------------------------------------------------
// Cores semânticas (claro / escuro)
// ---------------------------------------------------------------------------
const light = {
  background: palette.gray50,
  surface: palette.white,
  surfaceMuted: palette.gray100,
  surfaceSunken: '#ECEEF5',
  border: palette.gray200,
  divider: '#EEF0F5',
  text: palette.navy900,
  textSecondary: palette.gray500,
  textMuted: palette.gray400,
  textInverse: palette.white,
  primary: palette.purple600,
  primaryPressed: palette.purple700,
  primarySoft: palette.purple100,
  primaryMuted: palette.purple400,
  onPrimary: palette.white,
  dark: palette.navy900,
  onDark: palette.white,
  heroFrom: palette.navy900,
  heroTo: palette.indigoDeep,
  heroGlow: '#7C3AED',
  success: palette.green700,
  successSoft: palette.green100,
  warning: palette.amber700,
  warningSoft: palette.amber100,
  warningBar: palette.amber400,
  danger: palette.red600,
  dangerSoft: palette.red100,
  online: '#16A34A',
  cifraClubSoft: palette.orange50,
  cifraClub: palette.orange700,
  tabBar: palette.white,
  bubbleOther: palette.white,
  bubbleMine: palette.purple600,
  chatBackground: '#ECEEF6',
  overlay: 'rgba(15,23,42,0.45)',
  skeleton: '#E6E8F0',
  shadow: '#0F172A',
};

export type ColorTokens = Record<keyof typeof light, string>;

const dark: ColorTokens = {
  background: '#0B1020',
  surface: '#151B2E',
  surfaceMuted: '#1E2539',
  surfaceSunken: '#11172A',
  border: '#263049',
  divider: '#1F2740',
  text: '#F1F5F9',
  textSecondary: '#9AA6BC',
  textMuted: '#6B7891',
  textInverse: palette.navy900,
  primary: '#8B5CF6',
  primaryPressed: palette.purple600,
  primarySoft: '#2A2150',
  primaryMuted: palette.purple400,
  onPrimary: palette.white,
  dark: '#F1F5F9',
  onDark: palette.navy900,
  heroFrom: '#121933',
  heroTo: '#2E1E68',
  heroGlow: '#8B5CF6',
  success: '#4ADE80',
  successSoft: 'rgba(34,197,94,0.16)',
  warning: '#FBBF24',
  warningSoft: 'rgba(245,158,11,0.16)',
  warningBar: palette.amber400,
  danger: '#F87171',
  dangerSoft: 'rgba(239,68,68,0.16)',
  online: '#4ADE80',
  cifraClubSoft: 'rgba(234,88,12,0.16)',
  cifraClub: '#FB923C',
  tabBar: '#121829',
  bubbleOther: '#1B2236',
  bubbleMine: '#7C3AED',
  chatBackground: '#0B1020',
  overlay: 'rgba(0,0,0,0.6)',
  skeleton: '#1E2539',
  shadow: '#000000',
};

export const colorSchemes = { light, dark };

// ---------------------------------------------------------------------------
// Espaçamentos, raios, tamanhos
// ---------------------------------------------------------------------------
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  screen: 20, // padding lateral das telas
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

export const sizes = {
  touch: 44, // alvo de toque mínimo
  iconButton: 44,
  icon: 20,
  iconSm: 16,
  iconLg: 24,
  tabBar: 64,
  avatar: 40,
} as const;

// ---------------------------------------------------------------------------
// Sombras
// ---------------------------------------------------------------------------
const makeShadow = (y: number, blur: number, opacity: number, color = '#0F172A'): ViewStyle =>
  Platform.select<ViewStyle>({
    web: { boxShadow: `0px ${y}px ${blur}px rgba(15,23,42,${opacity})` } as ViewStyle,
    default: {
      shadowColor: color,
      shadowOffset: { width: 0, height: y },
      shadowOpacity: opacity,
      shadowRadius: blur / 2,
      elevation: Math.round(blur / 6),
    },
  })!;

export const shadows = {
  none: {} as ViewStyle,
  card: makeShadow(8, 24, 0.06),
  soft: makeShadow(4, 12, 0.05),
  raised: makeShadow(12, 32, 0.14),
  fab: Platform.select<ViewStyle>({
    web: { boxShadow: '0px 10px 24px rgba(124,58,237,0.38)' } as ViewStyle,
    default: {
      shadowColor: palette.purple600,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.38,
      shadowRadius: 12,
      elevation: 8,
    },
  })!,
};

// ---------------------------------------------------------------------------
// Tipografia (Inter)
// ---------------------------------------------------------------------------
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

export const typography = {
  display: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  h1: { fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 32, letterSpacing: -0.6 },
  h2: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  h3: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  title: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21 },
  bodySemibold: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 14, letterSpacing: 1 },
  button: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  tab: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 },
  chord: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  lyric: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

/** Remove o contorno de foco padrão do navegador nos TextInputs (só web). */
export const webInputReset = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle;

// ---------------------------------------------------------------------------
// Tema completo
// ---------------------------------------------------------------------------
export type Theme = {
  scheme: 'light' | 'dark';
  colors: ColorTokens;
  spacing: typeof spacing;
  radii: typeof radii;
  sizes: typeof sizes;
  shadows: typeof shadows;
  typography: typeof typography;
  fonts: typeof fonts;
};

export const buildTheme = (scheme: 'light' | 'dark'): Theme => ({
  scheme,
  colors: colorSchemes[scheme],
  spacing,
  radii,
  sizes,
  shadows: scheme === 'dark' ? { ...shadows, card: shadows.none, soft: shadows.none } : shadows,
  typography,
  fonts,
});

export const lightTheme = buildTheme('light');
export const darkTheme = buildTheme('dark');
