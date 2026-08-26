/** Store color theme presets — selected in Admin → Settings, applied on storefront + admin. */

export type StoreThemeId =
  | "sph-red"
  | "ocean-blue"
  | "forest-green"
  | "sunset-orange"
  | "royal-purple"
  | "midnight-slate"
  | "teal-wave"
  | "rose-pink";

export interface StoreThemePreset {
  id: StoreThemeId;
  name: string;
  description: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  /** Header / secondary bar background */
  secondary: string;
  swatch: [string, string, string];
}

export const DEFAULT_STORE_THEME_ID: StoreThemeId = "sph-red";

export const STORE_THEME_PRESETS: StoreThemePreset[] = [
  {
    id: "sph-red",
    name: "SPH Classic Red",
    description: "Default brand — bold automotive red",
    primary: "#d50000",
    primaryDark: "#b71c1c",
    primaryLight: "#ff5252",
    secondary: "#111111",
    swatch: ["#d50000", "#b71c1c", "#ff5252"],
  },
  {
    id: "ocean-blue",
    name: "Ocean Blue",
    description: "Clean, trustworthy blue for modern stores",
    primary: "#2563eb",
    primaryDark: "#1d4ed8",
    primaryLight: "#60a5fa",
    secondary: "#0f172a",
    swatch: ["#2563eb", "#1d4ed8", "#60a5fa"],
  },
  {
    id: "forest-green",
    name: "Forest Green",
    description: "Natural green — eco & outdoor accessories",
    primary: "#059669",
    primaryDark: "#047857",
    primaryLight: "#34d399",
    secondary: "#14532d",
    swatch: ["#059669", "#047857", "#34d399"],
  },
  {
    id: "sunset-orange",
    name: "Sunset Orange",
    description: "Warm orange for energetic promotions",
    primary: "#ea580c",
    primaryDark: "#c2410c",
    primaryLight: "#fb923c",
    secondary: "#1c1917",
    swatch: ["#ea580c", "#c2410c", "#fb923c"],
  },
  {
    id: "royal-purple",
    name: "Royal Purple",
    description: "Premium purple for luxury positioning",
    primary: "#7c3aed",
    primaryDark: "#6d28d9",
    primaryLight: "#a78bfa",
    secondary: "#1e1b4b",
    swatch: ["#7c3aed", "#6d28d9", "#a78bfa"],
  },
  {
    id: "midnight-slate",
    name: "Midnight Slate",
    description: "Professional slate — minimal & corporate",
    primary: "#475569",
    primaryDark: "#334155",
    primaryLight: "#94a3b8",
    secondary: "#0f172a",
    swatch: ["#475569", "#334155", "#94a3b8"],
  },
  {
    id: "teal-wave",
    name: "Teal Wave",
    description: "Fresh teal for service & detailing brands",
    primary: "#0d9488",
    primaryDark: "#0f766e",
    primaryLight: "#2dd4bf",
    secondary: "#134e4a",
    swatch: ["#0d9488", "#0f766e", "#2dd4bf"],
  },
  {
    id: "rose-pink",
    name: "Rose Pink",
    description: "Vibrant rose for fashion & lifestyle",
    primary: "#e11d48",
    primaryDark: "#be123c",
    primaryLight: "#fb7185",
    secondary: "#1f2937",
    swatch: ["#e11d48", "#be123c", "#fb7185"],
  },
];

const PRESET_MAP = new Map(STORE_THEME_PRESETS.map((t) => [t.id, t]));

export function isStoreThemeId(value: string): value is StoreThemeId {
  return PRESET_MAP.has(value as StoreThemeId);
}

export function resolveStoreTheme(themeId?: string | null): StoreThemePreset {
  if (themeId && isStoreThemeId(themeId)) return PRESET_MAP.get(themeId)!;
  return PRESET_MAP.get(DEFAULT_STORE_THEME_ID)!;
}

export function storeThemeCssVariables(theme: StoreThemePreset): Record<string, string> {
  return {
    "--theme-primary": theme.primary,
    "--theme-primary-dark": theme.primaryDark,
    "--theme-primary-light": theme.primaryLight,
    "--theme-secondary": theme.secondary,
    "--ring": theme.primary,
  };
}

export function storeThemeCssBlock(themeId?: string | null): string {
  const theme = resolveStoreTheme(themeId);
  const vars = storeThemeCssVariables(theme);
  const body = Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
  return `:root{${body}}html.dark{${body}}`;
}
