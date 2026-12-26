import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Delete,
  LineChart,
  CornerDownLeft,
} from 'lucide-react';
import type {
  AngleUnit,
  CalcCategory,
  KeypadMode,
  UserPreferences,
} from '../types';
import type { Translations } from '../i18n';
import { evaluateMathExpression, playKeyClick } from '../lib/mathEngine';

interface ScientificCalculatorProps {
  expression: string;
  onExpressionChange: (expr: string) => void;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onCommitCalculation: (
    expression: string,
    result: string,
    category: CalcCategory
  ) => void;
  onSendToGraph: (expression: string) => void;
  t: Translations;
}

export const ScientificCalculator: React.FC<ScientificCalculatorProps> = ({
  expression,
  onExpressionChange,
  preferences,
  onUpdatePreferences,
  onCommitCalculation,
  onSendToGraph,
  t,
}) => {
  const [lastResult, setLastResult] = useState<string>('0');
  const [ansValue, setAnsValue] = useState<number>(0);
  const [memoryValue, setMemoryValue] = useState<number>(0);
  const [isSecond, setIsSecond] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Programmer mode integer state
  const [progInt, setProgInt] = useState<number>(255);
  const [progBase, setProgBase] = useState<'DEC' | 'HEX' | 'BIN' | 'OCT'>('DEC');

  const inputRef = useRef<HTMLInputElement>(null);

  const liveEval = useMemo(() => {
    if (!preferences.livePreview || !expression.trim()) return null;
    const res = evaluateMathExpression(
      expression,
      preferences.angleUnit,
      ansValue,
      memoryValue,
      preferences.precision,
      preferences.notation
    );
    return res.ok ? res.formatted : null;
  }, [
    expression,
    preferences.livePreview,
    preferences.angleUnit,
    ansValue,
    memoryValue,
    preferences.precision,
    preferences.notation,
  ]);

  const densityPadding =
    preferences.density === 'compact'
      ? 'h-10 text-xs'
      : preferences.density === 'spacious'
        ? 'h-14 text-base'
        : 'h-12 text-sm';

  const displayFontSize =
    preferences.fontSize === 'sm'
      ? 'text-2xl'
      : preferences.fontSize === 'lg'
        ? 'text-4xl'
        : 'text-3xl';

  const insertToken = (token: string) => {
    playKeyClick(preferences.soundEnabled);
    setErrorMsg('');
    const el = inputRef.current;
    if (el && document.activeElement === el) {
      const start = el.selectionStart ?? expression.length;
      const end = el.selectionEnd ?? expression.length;
      const next = expression.slice(0, start) + token + expression.slice(end);
      onExpressionChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + token.length, start + token.length);
      });
    } else {
      onExpressionChange(expression + token);
    }
  };

  const handleBackspace = () => {
    playKeyClick(preferences.soundEnabled);
    setErrorMsg('');
    onExpressionChange(expression.slice(0, -1));
  };

  const handleClear = () => {
    playKeyClick(preferences.soundEnabled);
    setErrorMsg('');
    onExpressionChange('');
    setLastResult('0');
  };

  const handleEvaluate = () => {
    playKeyClick(preferences.soundEnabled);
    if (!expression.trim()) return;
    const res = evaluateMathExpression(
      expression,
      preferences.angleUnit,
      ansValue,
      memoryValue,
      preferences.precision,
      preferences.notation
    );
    if (res.ok) {
      setErrorMsg('');
      setLastResult(res.formatted);
      if (res.numericValue !== null) {
        setAnsValue(res.numericValue);
        if (Number.isInteger(res.numericValue)) {
          setProgInt(res.numericValue);
        }
      }
      const lower = expression.toLowerCase();
      let category: CalcCategory = 'basic';
      if (lower.includes('d/dx') || lower.includes('derivative')) {
        category = 'calculus';
      } else if (
        /(sin|cos|tan|log|ln|sqrt|cbrt|pi|π|e\^|!|ncr|npr|abs|sinh|cosh|tanh)/i.test(lower)
      ) {
        category = 'scientific';
      }
      onCommitCalculation(expression.trim(), res.formatted, category);
    } else {
      setErrorMsg(t.calc.syntaxError);
    }
  };

  const handleMemory = (action: 'MC' | 'MR' | 'M+' | 'M-') => {
    playKeyClick(preferences.soundEnabled);
    const currentNum = Number(lastResult);
    const val = Number.isFinite(currentNum) ? currentNum : ansValue;
    if (action === 'MC') setMemoryValue(0);
    if (action === 'MR') insertToken(String(memoryValue));
    if (action === 'M+') setMemoryValue((m) => Number((m + val).toPrecision(12)));
    if (action === 'M-') setMemoryValue((m) => Number((m - val).toPrecision(12)));
  };

  const handleCopy = () => {
    const valueToCopy = liveEval ?? lastResult;
    navigator.clipboard?.writeText(valueToCopy).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) &&
        document.activeElement !== inputRef.current
      ) {
        return;
      }
      if (e.key === 'Enter' && document.activeElement === inputRef.current) {
        e.preventDefault();
        handleEvaluate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleProgrammerInput = (raw: string, base: 'DEC' | 'HEX' | 'BIN' | 'OCT') => {
    const radix = base === 'HEX' ? 16 : base === 'BIN' ? 2 : base === 'OCT' ? 8 : 10;
    const cleaned = raw.replace(/\s+/g, '');
    if (!cleaned || cleaned === '-') {
      setProgInt(0);
      return;
    }
    const parsed = parseInt(cleaned, radix);
    if (Number.isFinite(parsed)) {
      setProgInt(parsed);
    }
  };

  const applyBitwise = (op: 'AND' | 'OR' | 'XOR' | 'NOT' | 'SHL' | 'SHR') => {
    playKeyClick(preferences.soundEnabled);
    let next = progInt;
    let exprLabel = '';
    if (op === 'NOT') {
      next = ~progInt;
      exprLabel = `~${progInt}`;
    } else if (op === 'SHL') {
      next = progInt << 1;
      exprLabel = `${progInt} << 1`;
    } else if (op === 'SHR') {
      next = progInt >> 1;
      exprLabel = `${progInt} >> 1`;
    } else if (op === 'AND') {
      next = progInt & 0xff;
      exprLabel = `${progInt} & 0xFF`;
    } else if (op === 'OR') {
      next = progInt | 0x0f;
      exprLabel = `${progInt} | 0x0F`;
    } else if (op === 'XOR') {
      next = progInt ^ 0xff;
      exprLabel = `${progInt} ^ 0xFF`;
    }
    setProgInt(next);
    setLastResult(String(next));
    onCommitCalculation(exprLabel, `${next} (0x${(next >>> 0).toString(16).toUpperCase()})`, 'programmer');
  };

  const sciButtons: Array<{ label: string; token: string; secondary?: boolean }> = isSecond
    ? [
        { label: 'asin', token: 'asin(' },
        { label: 'acos', token: 'acos(' },
        { label: 'atan', token: 'atan(' },
        { label: 'sinh', token: 'sinh(' },
        { label: 'cosh', token: 'cosh(' },
        { label: 'tanh', token: 'tanh(' },
        { label: 'x³', token: '^3' },
        { label: '∛x', token: 'cbrt(' },
        { label: 'eˣ', token: 'exp(' },
        { label: '10ˣ', token: '10^(' },
        { label: 'log₂', token: 'log2(' },
        { label: 'nPr', token: 'nPr(' },
        { label: 'nCr', token: 'nCr(' },
        { label: 'd/dx', token: 'd/dx(' },
        { label: 'φ', token: 'φ' },
      ]
    : [
        { label: 'sin', token: 'sin(' },
        { label: 'cos', token: 'cos(' },
        { label: 'tan', token: 'tan(' },
        { label: 'ln', token: 'ln(' },
        { label: 'log₁₀', token: 'log10(' },
        { label: 'x²', token: '^2' },
        { label: 'xʸ', token: '^' },
        { label: '√x', token: 'sqrt(' },
        { label: '|x|', token: 'abs(' },
        { label: 'n!', token: '!' },
        { label: 'π', token: 'π' },
        { label: 'e', token: 'e' },
        { label: '(', token: '(' },
        { label: ')', token: ')' },
        { label: 'mod', token: ' mod ' },
      ];

  const keypadModes: KeypadMode[] = ['standard', 'scientific', 'programmer'];
  const angleUnits: AngleUnit[] = ['DEG', 'RAD', 'GRAD'];

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
      {/* Instrument Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg">
          {keypadModes.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onUpdatePreferences({ keypadMode: mode })}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                preferences.keypadMode === mode
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t.calc.modes[mode]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {preferences.keypadMode !== 'programmer' && (
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg">
              {angleUnits.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => onUpdatePreferences({ angleUnit: unit })}
                  className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    preferences.angleUnit === unit
                      ? 'accent-bg'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
          )}

          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
            <span>M: {memoryValue}</span>
            <span aria-hidden="true">·</span>
            <span>ANS: {ansValue}</span>
          </div>
        </div>
      </div>

      {preferences.keypadMode === 'programmer' ? (
        <div className="p-5 space-y-5">
          {/* Base Conversion Readouts */}
          <div className="grid grid-cols-1 gap-2.5">
            {(
              [
                {
                  key: 'DEC' as const,
                  label: t.calc.programmer.decimal,
                  value: String(progInt),
                },
                {
                  key: 'HEX' as const,
                  label: t.calc.programmer.hex,
                  value: (progInt >>> 0).toString(16).toUpperCase(),
                },
                {
                  key: 'OCT' as const,
                  label: t.calc.programmer.octal,
                  value: (progInt >>> 0).toString(8),
                },
                {
                  key: 'BIN' as const,
                  label: t.calc.programmer.binary,
                  value: (progInt >>> 0)
                    .toString(2)
                    .padStart(8, '0')
                    .replace(/(.{4})/g, '$1 ')
                    .trim(),
                },
              ]
            ).map((row) => (
              <div
                key={row.key}
                onClick={() => setProgBase(row.key)}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                  progBase === row.key
                    ? 'accent-border bg-slate-50 dark:bg-slate-900/80'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-900/40'
                }`}
              >
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {row.label}
                </span>
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => handleProgrammerInput(e.target.value, row.key)}
                  aria-label={row.label}
                  className="font-mono text-sm sm:text-base font-semibold text-right bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none w-full sm:w-2/3"
                />
              </div>
            ))}
          </div>

          {/* Bitwise Action Bar */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.calc.programmer.bitOps}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {(['AND', 'OR', 'XOR', 'NOT', 'SHL', 'SHR'] as const).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => applyBitwise(op)}
                  className="h-10 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                >
                  {op === 'SHL' ? '<< 1' : op === 'SHR' ? '>> 1' : op}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Integer Stepping */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {[0, 16, 255, 1024, 65535].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setProgInt(preset)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Display Screen */}
          <div className="calc-display p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0B101C] space-y-3">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={expression}
                onChange={(e) => {
                  setErrorMsg('');
                  onExpressionChange(e.target.value);
                }}
                placeholder={t.calc.placeholder}
                aria-label={t.calc.placeholder}
                spellCheck={false}
                className="w-full bg-transparent font-mono text-base sm:text-lg text-slate-700 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none"
              />
            </div>

            <div className="flex items-end justify-between gap-4 min-h-[3rem]">
              <div className="text-xs font-mono text-rose-600 dark:text-rose-400">
                {errorMsg || (
                  liveEval !== null && expression.trim()
                    ? `= ${liveEval}`
                    : ''
                )}
              </div>
              <div
                className={`font-mono font-bold tracking-tight text-right text-slate-900 dark:text-white truncate ${displayFontSize}`}
                title={lastResult}
              >
                {lastResult}
              </div>
            </div>

            {/* Display Utility Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800/80">
              <div className="flex items-center gap-1.5">
                {(['MC', 'MR', 'M+', 'M-'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleMemory(m)}
                    className="px-2 py-1 text-xs font-mono font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded transition-colors"
                  >
                    {m}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => insertToken('ANS')}
                  className="px-2 py-1 text-xs font-mono font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded transition-colors"
                >
                  ANS
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? t.calc.copied : t.calc.copyResult}
                </button>
                <button
                  type="button"
                  onClick={() => onSendToGraph(expression.trim() || 'sin(x)')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium accent-soft rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <LineChart className="w-3.5 h-3.5" />
                  {t.calc.sendToGraph}
                </button>
              </div>
            </div>
          </div>

          {/* Keypad Grid */}
          <div className="keypad p-4 space-y-2.5">
            {preferences.keypadMode === 'scientific' && (
              <div className="grid grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playKeyClick(preferences.soundEnabled);
                    setIsSecond((v) => !v);
                  }}
                  className={`${densityPadding} rounded-lg font-mono font-semibold border transition-colors ${
                    isSecond
                      ? 'accent-bg border-transparent'
                      : 'border-slate-200 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/70'
                  }`}
                >
                  {t.calc.secondFn}
                </button>
                {sciButtons.slice(0, 14).map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => insertToken(btn.token)}
                    className={`${btn.label === 'log₁₀' ? 'key-log ' : ''}${densityPadding} rounded-lg font-mono font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-all`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            )}

            {/* Core Numeric & Operator Keypad */}
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={handleClear}
                className={`${densityPadding} rounded-lg font-semibold border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 active:scale-[0.98] transition-all`}
              >
                AC
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                className={`${densityPadding} rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-[0.98] transition-all`}
              >
                <Delete className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertToken('%')}
                className={`${densityPadding} rounded-lg font-mono font-semibold border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-[0.98] transition-all`}
              >
                %
              </button>
              <button
                type="button"
                onClick={() => insertToken('÷')}
                className={`${densityPadding} rounded-lg font-mono font-bold text-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 accent-text hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-[0.98] transition-all`}
              >
                ÷
              </button>

              {['7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => insertToken(d)}
                  className={`${densityPadding} rounded-lg font-mono font-semibold text-base border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] transition-all`}
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => insertToken('×')}
                className={`${densityPadding} rounded-lg font-mono font-bold text-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 accent-text hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-[0.98] transition-all`}
              >
                ×
              </button>

              {['4', '5', '6'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => insertToken(d)}
                  className={`${densityPadding} rounded-lg font-mono font-semibold text-base border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] transition-all`}
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => insertToken('−')}
                className={`${densityPadding} rounded-lg font-mono font-bold text-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 accent-text hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-[0.98] transition-all`}
              >
                −
              </button>

              {['1', '2', '3'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => insertToken(d)}
                  className={`${densityPadding} rounded-lg font-mono font-semibold text-base border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] transition-all`}
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => insertToken('+')}
                className={`${densityPadding} rounded-lg font-mono font-bold text-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 accent-text hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-[0.98] transition-all`}
              >
                +
              </button>

              <button
                type="button"
                onClick={() => insertToken('0')}
                className={`${densityPadding} rounded-lg font-mono font-semibold text-base border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] transition-all`}
              >
                0
              </button>
              <button
                type="button"
                onClick={() => insertToken('.')}
                className={`${densityPadding} rounded-lg font-mono font-semibold text-base border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] transition-all`}
              >
                .
              </button>
              <button
                type="button"
                onClick={() => insertToken(preferences.keypadMode === 'scientific' ? 'x' : '00')}
                className={`${densityPadding} rounded-lg font-mono font-semibold text-base border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-all`}
              >
                {preferences.keypadMode === 'scientific' ? 'x' : '00'}
              </button>
              <button
                type="button"
                onClick={handleEvaluate}
                className={`${densityPadding} rounded-lg font-semibold text-base accent-bg inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all`}
              >
                <span>=</span>
                <CornerDownLeft className="w-3.5 h-3.5 opacity-80" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
