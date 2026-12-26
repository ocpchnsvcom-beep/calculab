import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import type {
  AccentColor,
  DensityMode,
  FontSizeScale,
  LanguageCode,
  LayoutMode,
  NumberNotation,
  ThemeMode,
  UserPreferences,
} from '../types';
import { DEFAULT_PREFERENCES } from '../types';
import { LANGUAGE_LABELS, type Translations } from '../i18n';

interface CustomizeDrawerProps {
  open: boolean;
  onClose: () => void;
  preferences: UserPreferences;
  onUpdate: (patch: Partial<UserPreferences>) => void;
  t: Translations;
}

const ACCENT_SWATCHES: Array<{ id: AccentColor; hex: string; label: string }> = [
  { id: 'cobalt', hex: '#2563eb', label: 'Cobalt' },
  { id: 'cyan', hex: '#0891b2', label: 'Cyan' },
  { id: 'emerald', hex: '#059669', label: 'Emerald' },
  { id: 'amber', hex: '#d97706', label: 'Amber' },
  { id: 'rose', hex: '#e11d48', label: 'Crimson' },
];

export const CustomizeDrawer: React.FC<CustomizeDrawerProps> = ({
  open,
  onClose,
  preferences,
  onUpdate,
  t,
}) => {
  if (!open) return null;

  const themes: ThemeMode[] = ['light', 'dark', 'system'];
  const layouts: LayoutMode[] = ['split', 'focus', 'studio'];
  const densities: DensityMode[] = ['compact', 'comfortable', 'spacious'];
  const fontSizes: FontSizeScale[] = ['sm', 'md', 'lg'];
  const notations: NumberNotation[] = ['auto', 'fixed', 'exponential'];
  const languages: LanguageCode[] = ['vi', 'en', 'ja', 'fr', 'es'];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-slate-800 h-full flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.customize.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.customize.close}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Theme */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.customize.theme}
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              {themes.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdate({ theme: mode })}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    preferences.theme === mode
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {t.customize.themes[mode]}
                </button>
              ))}
            </div>
          </div>

          {/* Accent Color */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.customize.accent}
            </label>
            <div className="grid grid-cols-5 gap-2">
              {ACCENT_SWATCHES.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => onUpdate({ accent: swatch.id })}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-colors ${
                    preferences.accent === swatch.id
                      ? 'border-slate-900 dark:border-slate-100 bg-slate-50 dark:bg-slate-800'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {swatch.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.customize.language}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {languages.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onUpdate({ language: code })}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                    preferences.language === code
                      ? 'accent-bg border-transparent'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {LANGUAGE_LABELS[code]}
                </button>
              ))}
            </div>
          </div>

          {/* Workspace Layout */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.customize.layout}
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              {layouts.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => onUpdate({ layoutMode: l })}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    preferences.layoutMode === l
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {t.customize.layouts[l]}
                </button>
              ))}
            </div>
          </div>

          {/* Density & Font Size */}
          <div className="grid grid-cols-1 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.customize.density}
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
                {densities.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onUpdate({ density: d })}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                      preferences.density === d
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {t.customize.densities[d]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.customize.fontSize}
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
                {fontSizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onUpdate({ fontSize: sz })}
                    className={`py-1.5 text-xs font-mono font-semibold uppercase rounded-md transition-colors ${
                      preferences.fontSize === sz
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Decimal Precision & Notation */}
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {t.customize.precision}
                </span>
                <span className="font-mono font-semibold accent-text">
                  {preferences.precision}
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                value={preferences.precision}
                onChange={(e) => onUpdate({ precision: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.customize.notation}
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
                {notations.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onUpdate({ notation: n })}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                      preferences.notation === n
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {t.customize.notations[n]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {t.customize.livePreview}
              </span>
              <input
                type="checkbox"
                checked={preferences.livePreview}
                onChange={(e) => onUpdate({ livePreview: e.target.checked })}
                className="w-4 h-4 rounded"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {t.customize.soundFeedback}
              </span>
              <input
                type="checkbox"
                checked={preferences.soundEnabled}
                onChange={(e) => onUpdate({ soundEnabled: e.target.checked })}
                className="w-4 h-4 rounded"
              />
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onUpdate(DEFAULT_PREFERENCES)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t.customize.resetDefaults}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg accent-bg"
          >
            {t.customize.close}
          </button>
        </div>
      </aside>
    </div>
  );
};
