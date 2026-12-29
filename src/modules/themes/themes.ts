import {
  createDarkTheme,
  createLightTheme,
  webDarkTheme,
  type BrandVariants,
  type Theme,
} from '@fluentui/react-components';

/**
 * The looks a player can choose. A theme colours the page, menus and buttons.
 * Colours that mean something in a fight stay the same in all of them.
 */
export const THEME_IDS = ['classic', 'stronghold', 'starship', 'crystal', 'meadow'] as const;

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

interface Look {
  accent: string;
  light?: boolean;
  /** Page, panels, and the raised or sunken parts, from the lightest use to the deepest. */
  surfaces: [string, string, string];
  stroke: string;
  text: string;
  mutedText: string;
  font: string;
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
    fontFamilyBase: look.font,
    borderRadiusSmall: look.radius,
    borderRadiusMedium: look.radius,
    borderRadiusLarge: look.radius,
    borderRadiusXLarge: look.radius,
  };
}

export const THEMES: Record<ThemeId, { name: string; theme: Theme }> = {
  classic: { name: 'Classic', theme: webDarkTheme },
  stronghold: {
    name: 'Stronghold',
    theme: build({
      accent: '#8c6414',
      surfaces: ['#1d1610', '#2b2118', '#140f0a'],
      stroke: '#7a5c2e',
      text: '#f3e6c8',
      mutedText: '#bfa981',
      font: "'Palatino Linotype', 'Book Antiqua', Palatino, serif",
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
      font: "Bahnschrift, 'Segoe UI', sans-serif",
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
      font: 'Constantia, Cambria, Georgia, serif',
      radius: '8px',
    }),
  },
  meadow: {
    name: 'Meadow',
    theme: build({
      accent: '#b85300',
      light: true,
      surfaces: ['#bfdbe8', '#ecdcb8', '#d9c497'],
      stroke: '#7a5a34',
      text: '#3a2a18',
      mutedText: '#55432a',
      font: "'Trebuchet MS', 'Segoe UI', sans-serif",
      radius: '12px',
    }),
  },
};
