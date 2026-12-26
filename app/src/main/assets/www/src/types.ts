export type LanguageCode = 'vi' | 'en' | 'ja' | 'fr' | 'es';
export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentColor = 'cobalt' | 'cyan' | 'emerald' | 'amber' | 'rose';
export type AngleUnit = 'DEG' | 'RAD' | 'GRAD';
export type KeypadMode = 'standard' | 'scientific' | 'programmer';
export type LayoutMode = 'split' | 'focus' | 'studio';
export type DensityMode = 'compact' | 'comfortable' | 'spacious';
export type FontSizeScale = 'sm' | 'md' | 'lg';
export type NumberNotation = 'auto' | 'fixed' | 'exponential';
export type CalcCategory = 'basic' | 'scientific' | 'calculus' | 'programmer';
export type WorkspaceTab = 'calculator' | 'graph' | 'history';

export interface UserPreferences {
  theme: ThemeMode;
  accent: AccentColor;
  language: LanguageCode;
  angleUnit: AngleUnit;
  keypadMode: KeypadMode;
  layoutMode: LayoutMode;
  density: DensityMode;
  fontSize: FontSizeScale;
  precision: number;
  notation: NumberNotation;
  soundEnabled: boolean;
  livePreview: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  accent: 'cobalt',
  language: 'vi',
  angleUnit: 'DEG',
  keypadMode: 'scientific',
  layoutMode: 'split',
  density: 'comfortable',
  fontSize: 'md',
  precision: 8,
  notation: 'auto',
  soundEnabled: false,
  livePreview: true,
};

export interface CalculationEntry {
  id: string;
  expression: string;
  result: string;
  category: CalcCategory;
  angleUnit: AngleUnit;
  note: string;
  pinned: boolean;
  createdAtMs: number;
  synced?: boolean;
}

export interface GraphFunctionItem {
  id: string;
  label: string;
  expression: string;
  color: string;
  visible: boolean;
  showDerivative: boolean;
  createdAtMs: number;
  synced?: boolean;
}
