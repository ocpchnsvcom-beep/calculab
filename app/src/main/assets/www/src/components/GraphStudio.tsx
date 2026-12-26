import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AngleUnit, GraphFunctionItem } from '../types';
import type { Translations } from '../i18n';
import {
  compileFunctionOfX,
  findApproximateRoots,
  numericalDerivative,
  simpsonIntegral,
} from '../lib/mathEngine';

interface GraphStudioProps {
  functions: GraphFunctionItem[];
  onAddFunction: (expr: string) => void;
  onUpdateFunction: (
    id: string,
    patch: Partial<Pick<GraphFunctionItem, 'label' | 'expression' | 'color' | 'visible' | 'showDerivative'>>
  ) => void;
  onDeleteFunction: (id: string) => void;
  angleUnit: AngleUnit;
  isDark: boolean;
  t: Translations;
  compact?: boolean;
}

const PRESET_EXPRESSIONS = [
  { label: 'sin(x)', expr: 'sin(x)' },
  { label: 'x³ − 3x', expr: 'x^3 - 3*x' },
  { label: 'e^(-x²/2)', expr: 'exp(-x^2 / 2)' },
  { label: 'sin(x)/x', expr: 'sin(x) / x' },
  { label: 'ln(x+3)', expr: 'ln(x + 3)' },
];

export const GraphStudio: React.FC<GraphStudioProps> = ({
  functions,
  onAddFunction,
  onUpdateFunction,
  onDeleteFunction,
  angleUnit,
  isDark,
  t,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [newExpr, setNewExpr] = useState('');
  const [center, setCenter] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(52); // pixels per mathematical unit
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, cx: 0, cy: 0 });
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [canvasSize, setCanvasSize] = useState({ w: 720, h: compact ? 340 : 480 });

  // Definite integral controls
  const [showIntegral, setShowIntegral] = useState(false);
  const [integralA, setIntegralA] = useState(-2);
  const [integralB, setIntegralB] = useState(2);

  // Primary active function for integral & roots analysis
  const primaryFnItem = useMemo(
    () => functions.find((f) => f.visible && f.expression.trim()) ?? null,
    [functions]
  );

  const compiledMap = useMemo(() => {
    const map = new Map<string, (x: number) => number>();
    for (const f of functions) {
      if (f.visible && f.expression.trim()) {
        const compiled = compileFunctionOfX(f.expression, angleUnit);
        if (compiled) map.set(f.id, compiled);
      }
    }
    return map;
  }, [functions, angleUnit]);

  const integralResult = useMemo(() => {
    if (!showIntegral || !primaryFnItem) return null;
    const fn = compiledMap.get(primaryFnItem.id);
    if (!fn) return null;
    return simpsonIntegral(fn, integralA, integralB);
  }, [showIntegral, primaryFnItem, compiledMap, integralA, integralB]);

  const roots = useMemo(() => {
    if (!primaryFnItem) return [];
    const fn = compiledMap.get(primaryFnItem.id);
    if (!fn) return [];
    const halfUnits = canvasSize.w / (2 * scale);
    return findApproximateRoots(fn, center.x - halfUnits, center.x + halfUnits);
  }, [primaryFnItem, compiledMap, canvasSize.w, scale, center.x]);

  // Responsive canvas sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = Math.max(280, Math.floor(entry.contentRect.width));
        const height = compact ? 340 : Math.max(380, Math.min(540, Math.floor(width * 0.56)));
        setCanvasSize({ w: width, h: height });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact]);

  const drawGraph = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const { w, h } = canvasSize;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = isDark ? '#0B101C' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const toPx = (x: number) => w / 2 + (x - center.x) * scale;
    const toPy = (y: number) => h / 2 - (y - center.y) * scale;
    const toMathX = (px: number) => center.x + (px - w / 2) / scale;

    // Choose clean adaptive grid spacing (1, 2, 5 * 10^k)
    const rawStep = 72 / scale;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / pow10;
    const majorStep = norm < 1.5 ? pow10 : norm < 3.5 ? 2 * pow10 : norm < 7.5 ? 5 * pow10 : 10 * pow10;
    const minorStep = majorStep / 4;

    const xMin = center.x - w / (2 * scale);
    const xMax = center.x + w / (2 * scale);
    const yMin = center.y - h / (2 * scale);
    const yMax = center.y + h / (2 * scale);

    // Minor Grid
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.07)' : 'rgba(15,23,42,0.05)';
    ctx.lineWidth = 1;
    for (let x = Math.floor(xMin / minorStep) * minorStep; x <= xMax; x += minorStep) {
      const px = toPx(x);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }
    for (let y = Math.floor(yMin / minorStep) * minorStep; y <= yMax; y += minorStep) {
      const py = toPy(y);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }

    // Major Grid
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 1;
    for (let x = Math.floor(xMin / majorStep) * majorStep; x <= xMax; x += majorStep) {
      const px = toPx(x);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }
    for (let y = Math.floor(yMin / majorStep) * majorStep; y <= yMax; y += majorStep) {
      const py = toPy(y);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }

    // Main Axes
    ctx.strokeStyle = isDark ? '#64748B' : '#475569';
    ctx.lineWidth = 1.5;
    const axisY = toPy(0);
    const axisX = toPx(0);
    if (axisY >= 0 && axisY <= h) {
      ctx.beginPath();
      ctx.moveTo(0, axisY);
      ctx.lineTo(w, axisY);
      ctx.stroke();
    }
    if (axisX >= 0 && axisX <= w) {
      ctx.beginPath();
      ctx.moveTo(axisX, 0);
      ctx.lineTo(axisX, h);
      ctx.stroke();
    }

    // Tick Labels
    ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
    ctx.font = '11px "JetBrains Mono", monospace';
    const clampedAxisY = Math.min(Math.max(axisY + 14, 16), h - 8);
    const clampedAxisX = Math.min(Math.max(axisX + 6, 8), w - 38);

    const fmtTick = (v: number) => {
      const cleaned = Math.abs(v) < 1e-10 ? 0 : v;
      return Number(cleaned.toPrecision(4)).toString();
    };

    for (let x = Math.floor(xMin / majorStep) * majorStep; x <= xMax; x += majorStep) {
      if (Math.abs(x) < majorStep * 0.01) continue;
      const px = toPx(x);
      if (px > 12 && px < w - 24) {
        ctx.fillText(fmtTick(x), px + 3, clampedAxisY);
      }
    }
    for (let y = Math.floor(yMin / majorStep) * majorStep; y <= yMax; y += majorStep) {
      if (Math.abs(y) < majorStep * 0.01) continue;
      const py = toPy(y);
      if (py > 14 && py < h - 10) {
        ctx.fillText(fmtTick(y), clampedAxisX, py - 4);
      }
    }

    // Integral Shaded Region for primary function
    if (showIntegral && primaryFnItem) {
      const fn = compiledMap.get(primaryFnItem.id);
      if (fn) {
        const lo = Math.min(integralA, integralB);
        const hi = Math.max(integralA, integralB);
        const startPx = Math.max(0, Math.floor(toPx(lo)));
        const endPx = Math.min(w, Math.ceil(toPx(hi)));
        if (endPx > startPx) {
          ctx.save();
          ctx.fillStyle = primaryFnItem.color || '#2563EB';
          ctx.globalAlpha = isDark ? 0.22 : 0.16;
          ctx.beginPath();
          ctx.moveTo(startPx, toPy(0));
          for (let px = startPx; px <= endPx; px += 2) {
            const x = toMathX(px);
            const y = fn(x);
            if (Number.isFinite(y)) {
              ctx.lineTo(px, Math.max(-200, Math.min(h + 200, toPy(y))));
            }
          }
          ctx.lineTo(endPx, toPy(0));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Function Curves
    for (const item of functions) {
      if (!item.visible) continue;
      const fn = compiledMap.get(item.id);
      if (!fn) continue;

      ctx.strokeStyle = item.color || '#2563EB';
      ctx.lineWidth = 2.25;
      ctx.setLineDash([]);
      ctx.beginPath();
      let started = false;
      let prevPy = 0;

      for (let px = 0; px <= w; px += 1.5) {
        const x = toMathX(px);
        const y = fn(x);
        if (!Number.isFinite(y) || Math.abs(y) > 1e5) {
          started = false;
          continue;
        }
        const py = toPy(y);
        if (!started || Math.abs(py - prevPy) > h * 0.7) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
        prevPy = py;
      }
      ctx.stroke();

      // Derivative curve overlay
      if (item.showDerivative) {
        ctx.save();
        ctx.strokeStyle = item.color || '#2563EB';
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        started = false;
        prevPy = 0;
        for (let px = 0; px <= w; px += 2) {
          const x = toMathX(px);
          const dy = numericalDerivative(fn, x);
          if (!Number.isFinite(dy) || Math.abs(dy) > 1e5) {
            started = false;
            continue;
          }
          const py = toPy(dy);
          if (!started || Math.abs(py - prevPy) > h * 0.7) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
          prevPy = py;
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // Root Markers on Primary Curve
    if (primaryFnItem && roots.length > 0) {
      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.strokeStyle = primaryFnItem.color || '#2563EB';
      ctx.lineWidth = 2;
      for (const r of roots) {
        const px = toPx(r);
        const py = toPy(0);
        if (px >= 4 && px <= w - 4 && py >= 4 && py <= h - 4) {
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // Crosshair Probe
    if (cursorCoords) {
      const cpx = toPx(cursorCoords.x);
      const cpy = toPy(cursorCoords.y);
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.35)' : 'rgba(15,23,42,0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cpx, 0);
      ctx.lineTo(cpx, h);
      ctx.moveTo(0, cpy);
      ctx.lineTo(w, cpy);
      ctx.stroke();
      ctx.restore();

      // Snap dot on primary curve
      if (primaryFnItem) {
        const fn = compiledMap.get(primaryFnItem.id);
        if (fn) {
          const fy = fn(cursorCoords.x);
          if (Number.isFinite(fy)) {
            const fpy = toPy(fy);
            if (fpy >= -10 && fpy <= h + 10) {
              ctx.fillStyle = primaryFnItem.color || '#2563EB';
              ctx.beginPath();
              ctx.arc(cpx, fpy, 4.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }

    ctx.restore();
  }, [
    canvasSize,
    isDark,
    center,
    scale,
    functions,
    compiledMap,
    showIntegral,
    primaryFnItem,
    integralA,
    integralB,
    roots,
    cursorCoords,
  ]);

  useEffect(() => {
    drawGraph();
  }, [drawGraph]);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    setScale((s) => Math.min(280, Math.max(12, s * factor)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setDragging(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      cx: center.x,
      cy: center.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const mathX = center.x + (px - canvasSize.w / 2) / scale;
    const mathY = center.y - (py - canvasSize.h / 2) / scale;
    setCursorCoords({ x: mathX, y: mathY });

    if (dragging) {
      const dx = (e.clientX - dragStart.current.x) / scale;
      const dy = (e.clientY - dragStart.current.y) / scale;
      setCenter({
        x: dragStart.current.cx - dx,
        y: dragStart.current.cy + dy,
      });
    }
  };

  const handlePointerUp = () => setDragging(false);

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'calculab-graph.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpr.trim()) return;
    onAddFunction(newExpr.trim());
    setNewExpr('');
  };

  const primaryEvalAtCursor = useMemo(() => {
    if (!cursorCoords || !primaryFnItem) return null;
    const fn = compiledMap.get(primaryFnItem.id);
    if (!fn) return null;
    const y = fn(cursorCoords.x);
    return Number.isFinite(y) ? y : null;
  }, [cursorCoords, primaryFnItem, compiledMap]);

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {t.graph.title}
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {angleUnit}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(280, s * 1.25))}
            title={t.graph.zoomIn}
            aria-label={t.graph.zoomIn}
            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(12, s * 0.8))}
            title={t.graph.zoomOut}
            aria-label={t.graph.zoomOut}
            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCenter({ x: 0, y: 0 });
              setScale(52);
            }}
            title={t.graph.resetView}
            aria-label={t.graph.resetView}
            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {t.graph.exportPng}
          </button>
        </div>
      </div>

      {/* Main Split: Function Controls + Interactive Canvas */}
      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'}`}>
        {/* Canvas Viewport */}
        <div
          ref={containerRef}
          className={`${compact ? '' : 'lg:col-span-8'} relative border-b ${
            compact ? '' : 'lg:border-b-0 lg:border-r'
          } border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B101C]`}
        >
          <canvas
            ref={canvasRef}
            style={{ width: canvasSize.w, height: canvasSize.h }}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              setDragging(false);
              setCursorCoords(null);
            }}
            className={`block w-full select-none touch-none ${dragging ? 'cursor-grabbing' : 'cursor-crosshair'}`}
          />

          {/* Compact Monospace Coordinate HUD */}
          <div className="absolute bottom-3 left-3 px-2.5 py-1.5 rounded-md bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-slate-200 pointer-events-none flex items-center gap-3">
            {cursorCoords ? (
              <>
                <span>x = {cursorCoords.x.toFixed(2)}</span>
                <span>y = {cursorCoords.y.toFixed(2)}</span>
                {primaryFnItem && primaryEvalAtCursor !== null && (
                  <span style={{ color: primaryFnItem.color }}>
                    {primaryFnItem.label} = {primaryEvalAtCursor.toFixed(3)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-slate-400">
                {t.graph.coordinates}: (0.00, 0.00)
              </span>
            )}
          </div>
        </div>

        {/* Side Function Inspector */}
        <div className={`${compact ? '' : 'lg:col-span-4'} p-4 flex flex-col gap-4`}>
          {/* Add New Function Input */}
          <form onSubmit={handleAddSubmit} className="flex gap-2">
            <input
              type="text"
              value={newExpr}
              onChange={(e) => setNewExpr(e.target.value)}
              placeholder={t.graph.expressionPlaceholder}
              className="flex-1 min-w-0 px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none accent-ring"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg accent-bg text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.graph.addFunction}
            </button>
          </form>

          {/* Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
              {t.graph.presets}:
            </span>
            {PRESET_EXPRESSIONS.map((p) => (
              <button
                key={p.expr}
                type="button"
                onClick={() => onAddFunction(p.expr)}
                className="px-2 py-1 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Active Functions List */}
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {functions.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                {t.graph.emptyState}
              </p>
            ) : (
              functions.map((fnItem) => {
                const isValid = compiledMap.has(fnItem.id) || !fnItem.visible;
                return (
                  <div
                    key={fnItem.id}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={fnItem.color}
                        onChange={(e) => onUpdateFunction(fnItem.id, { color: e.target.value })}
                        aria-label="Curve color"
                        className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                      />
                      <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                        {fnItem.label} =
                      </span>
                      <input
                        type="text"
                        value={fnItem.expression}
                        onChange={(e) =>
                          onUpdateFunction(fnItem.id, { expression: e.target.value })
                        }
                        className={`flex-1 min-w-0 bg-transparent font-mono text-xs focus:outline-none ${
                          isValid
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => onUpdateFunction(fnItem.id, { visible: !fnItem.visible })}
                        title={fnItem.visible ? t.graph.visible : t.graph.hidden}
                        className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                      >
                        {fnItem.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFunction(fnItem.id)}
                        title={t.history.delete}
                        className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <label className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={fnItem.showDerivative}
                          onChange={(e) =>
                            onUpdateFunction(fnItem.id, { showDerivative: e.target.checked })
                          }
                          className="rounded border-slate-300 dark:border-slate-700"
                        />
                        {t.graph.derivative}
                      </label>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Calculus Analysis Panel (Integral + Roots) */}
          {!compact && primaryFnItem && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showIntegral}
                    onChange={(e) => setShowIntegral(e.target.checked)}
                    className="rounded"
                  />
                  {t.graph.integral} ({primaryFnItem.label})
                </label>
                {showIntegral && integralResult !== null && (
                  <span className="text-xs font-mono font-semibold accent-text">
                    {integralResult.toFixed(5)}
                  </span>
                )}
              </div>

              {showIntegral && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs text-slate-500 dark:text-slate-400 flex flex-col gap-1">
                    {t.graph.lowerBound}
                    <input
                      type="number"
                      step="0.5"
                      value={integralA}
                      onChange={(e) => setIntegralA(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-slate-100"
                    />
                  </label>
                  <label className="text-xs text-slate-500 dark:text-slate-400 flex flex-col gap-1">
                    {t.graph.upperBound}
                    <input
                      type="number"
                      step="0.5"
                      value={integralB}
                      onChange={(e) => setIntegralB(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-slate-100"
                    />
                  </label>
                </div>
              )}

              <div className="space-y-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.graph.roots} ({primaryFnItem.label} = 0)
                </div>
                <div className="text-xs font-mono text-slate-800 dark:text-slate-200">
                  {roots.length > 0
                    ? roots.map((r) => `x ≈ ${r}`).join('  ·  ')
                    : t.graph.noRoots}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
