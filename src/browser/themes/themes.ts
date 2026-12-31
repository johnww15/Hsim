import {
  createDarkTheme,
  createLightTheme,
  type BrandVariants,
  type Theme,
} from '@fluentui/react-components';

/**
 * The looks a player can choose. A theme colours the page, menus and buttons.
 * Colours that mean something in a fight stay the same in all of them.
 */
/** In the order offered: the default, the plain one, then the fantasy looks from light to dark. */
export const THEME_IDS = ['starship', 'minimal', 'crystal', 'stronghold', 'catacomb'] as const;

export const DEFAULT_THEME: ThemeId = 'starship';

export type ThemeId = (typeof THEME_IDS)[number];

const SHADES = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160] as const;

/** Shades of one accent colour, from near black through it to near white. */
function ramp(accent: string): BrandVariants {
  const channels = [1, 3, 5].map((start) => parseInt(accent.slice(start, start + 2), 16));
  const mixed = (towards: number, amount: number) =>
    `#${channels
      .map((value) =>
        Math.round(value + (towards - value) * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  return Object.fromEntries(
    SHADES.map((shade) => [
      shade,
      shade <= 80 ? mixed(0, (80 - shade) / 90) : mixed(255, (shade - 80) / 90),
    ]),
  ) as BrandVariants;
}

/**
 * One face for every theme, so text takes the same room in all of them. Windows
 * has Bahnschrift; elsewhere the next one that is installed stands in.
 */
const FONT = "Bahnschrift, 'Segoe UI', sans-serif";

interface Look {
  accent: string;
  light?: boolean;
  /** Page, panels, and the raised or sunken parts, from the lightest use to the deepest. */
  surfaces: [string, string, string];
  stroke: string;
  text: string;
  mutedText: string;
  radius: string;
}

function build(look: Look): Theme {
  const base = (look.light ? createLightTheme : createDarkTheme)(ramp(look.accent));
  const [page, panel, inset] = look.surfaces;
  return {
    ...base,
    colorNeutralBackground1: page,
    colorNeutralBackground2: panel,
    colorNeutralBackground3: panel,
    colorNeutralBackground4: inset,
    colorNeutralBackground5: inset,
    colorNeutralBackground6: inset,
    colorNeutralStroke1: look.stroke,
    colorNeutralStroke2: look.stroke,
    colorNeutralStroke3: look.stroke,
    colorNeutralForeground1: look.text,
    colorNeutralForeground2: look.text,
    colorNeutralForeground3: look.mutedText,
    fontFamilyBase: FONT,
    borderRadiusSmall: look.radius,
    borderRadiusMedium: look.radius,
    borderRadiusLarge: look.radius,
    borderRadiusXLarge: look.radius,
  };
}

export const THEMES: Record<ThemeId, { name: string; theme: Theme }> = {
  minimal: {
    name: 'Minimal',
    theme: build({
      accent: '#5b6472',
      surfaces: ['#111113', '#17171a', '#0b0b0c'],
      stroke: '#2f2f35',
      text: '#ececee',
      mutedText: '#92929b',
      radius: '6px',
    }),
  },
  stronghold: {
    name: 'Stronghold',
    theme: build({
      accent: '#8c6414',
      surfaces: ['#1d1610', '#2b2118', '#140f0a'],
      stroke: '#7a5c2e',
      text: '#f3e6c8',
      mutedText: '#bfa981',
      radius: '3px',
    }),
  },
  starship: {
    name: 'Starship',
    theme: build({
      accent: '#1668c7',
      surfaces: ['#07090d', '#10151d', '#000000'],
      stroke: '#3a4a60',
      text: '#e4edf7',
      mutedText: '#8a9bb0',
      radius: '0px',
    }),
  },
  crystal: {
    name: 'Crystal',
    theme: build({
      accent: '#4056b8',
      surfaces: ['#0d1440', '#1b2766', '#080d2b'],
      stroke: '#9fb0e8',
      text: '#f2f4ff',
      mutedText: '#b3bce6',
      radius: '8px',
    }),
  },
  catacomb: {
    name: 'Catacomb',
    theme: build({
      accent: '#96201a',
      surfaces: ['#120e0d', '#1d1614', '#080606'],
      stroke: '#6d352a',
      text: '#e8ddc2',
      mutedText: '#ac9c7e',
      radius: '2px',
    }),
  },
};
