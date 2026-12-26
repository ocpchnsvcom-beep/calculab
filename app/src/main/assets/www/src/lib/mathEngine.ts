import { create, all } from 'mathjs';
import type { AngleUnit, NumberNotation } from '../types';

const math = create(all, {
  number: 'number',
  precision: 14,
});

function toRadians(val: number, unit: AngleUnit): number {
  if (unit === 'DEG') return (val * Math.PI) / 180;
  if (unit === 'GRAD') return (val * Math.PI) / 200;
  return val;
}

function fromRadians(val: number, unit: AngleUnit): number {
  if (unit === 'DEG') return (val * 180) / Math.PI;
  if (unit === 'GRAD') return (val * 200) / Math.PI;
  return val;
}

function buildScope(angleUnit: AngleUnit, ans: number, mem: number) {
  return {
    ANS: ans,
    ans,
    M: mem,
    pi: Math.PI,
    π: Math.PI,
    e: Math.E,
    phi: (1 + Math.sqrt(5)) / 2,
    φ: (1 + Math.sqrt(5)) / 2,
    sin: (x: number) => Math.sin(toRadians(x, angleUnit)),
    cos: (x: number) => Math.cos(toRadians(x, angleUnit)),
    tan: (x: number) => Math.tan(toRadians(x, angleUnit)),
    asin: (x: number) => fromRadians(Math.asin(x), angleUnit),
    acos: (x: number) => fromRadians(Math.acos(x), angleUnit),
    atan: (x: number) => fromRadians(Math.atan(x), angleUnit),
    ln: (x: number) => Math.log(x),
    log10: (x: number) => Math.log10(x),
    log2: (x: number) => Math.log2(x),
    cbrt: (x: number) => Math.cbrt(x),
    nCr: (n: number, r: number) => Number(math.combinations(n, r)),
    nPr: (n: number, r: number) => Number(math.permutations(n, r)),
    fact: (n: number) => Number(math.factorial(n)),
  };
}

export function normalizeExpression(raw: string): string {
  return raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√\(/g, 'sqrt(')
    .replace(/√(\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .replace(/∛\(/g, 'cbrt(')
    .replace(/π/g, 'pi')
    .replace(/φ/g, 'phi')
    .trim();
}

export function formatMathResult(
  value: unknown,
  precision: number,
  notation: NumberNotation
): string {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return Number.isNaN(value) ? 'NaN' : value > 0 ? '∞' : '-∞';
    }
    // Snap near-zero floating point artifacts (e.g. sin(pi))
    const cleaned = Math.abs(value) < 1e-13 ? 0 : value;
    if (notation === 'exponential') {
      return cleaned.toExponential(Math.min(precision, 10));
    }
    if (notation === 'fixed') {
      return cleaned.toFixed(Math.min(precision, 10));
    }
    // Số nguyên hiện đầy đủ, không làm tròn
    if (Number.isSafeInteger(cleaned) && Math.abs(cleaned) < 1e15) {
      return cleaned.toString();
    }
    if (cleaned !== 0 && (Math.abs(cleaned) >= 1e11 || Math.abs(cleaned) < 1e-7)) {
      return cleaned.toExponential(Math.min(precision, 8));
    }
    return Number(cleaned.toPrecision(Math.min(Math.max(precision, 2), 12))).toString();
  }
  if (typeof value === 'string') return value;
  return math.format(value, { precision: Math.min(Math.max(precision, 2), 12) });
}

export function evaluateMathExpression(
  rawExpression: string,
  angleUnit: AngleUnit,
  ans: number,
  mem: number,
  precision: number,
  notation: NumberNotation
): { ok: true; formatted: string; numericValue: number | null } | { ok: false; error: string } {
  const expr = normalizeExpression(rawExpression);
  if (!expr) {
    return { ok: false, error: 'Empty' };
  }
  try {
    // Support symbolic derivative shorthand: d/dx(x^3 + 2*x)
    const derivMatch = expr.match(/^d\/dx\((.+)\)$/i);
    if (derivMatch) {
      const symbolic = math.derivative(derivMatch[1], 'x').toString();
      return { ok: true, formatted: symbolic, numericValue: null };
    }

    const scope = buildScope(angleUnit, ans, mem);
    const evaluated = math.evaluate(expr, scope);
    if (typeof evaluated === 'function') {
      return { ok: false, error: 'Incomplete expression' };
    }
    const formatted = formatMathResult(evaluated, precision, notation);
    const numericValue =
      typeof evaluated === 'number' && Number.isFinite(evaluated) ? evaluated : null;
    return { ok: true, formatted, numericValue };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Syntax error' };
  }
}

export function compileFunctionOfX(
  rawExpression: string,
  angleUnit: AngleUnit = 'RAD'
): ((x: number) => number) | null {
  const expr = normalizeExpression(rawExpression);
  if (!expr) return null;
  try {
    const compiled = math.compile(expr);
    const baseScope = buildScope(angleUnit, 0, 0);
    // Smoke test compilation at x = 1
    compiled.evaluate({ ...baseScope, x: 1 });
    return (x: number) => {
      try {
        const res = compiled.evaluate({ ...baseScope, x });
        if (typeof res === 'number' && Number.isFinite(res)) {
          return res;
        }
        return NaN;
      } catch {
        return NaN;
      }
    };
  } catch {
    return null;
  }
}

export function numericalDerivative(fn: (x: number) => number, x: number): number {
  const h = 1e-5;
  const f1 = fn(x + h);
  const f0 = fn(x - h);
  if (!Number.isFinite(f1) || !Number.isFinite(f0)) return NaN;
  return (f1 - f0) / (2 * h);
}

export function simpsonIntegral(
  fn: (x: number) => number,
  a: number,
  b: number,
  steps = 400
): number | null {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return 0;
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  const fa = fn(a);
  const fb = fn(b);
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return null;

  let sum = fa + fb;
  for (let i = 1; i < n; i++) {
    const y = fn(a + i * h);
    if (!Number.isFinite(y)) return null;
    sum += (i % 2 === 0 ? 2 : 4) * y;
  }
  return (sum * h) / 3;
}

export function findApproximateRoots(
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  samples = 500
): number[] {
  const roots: number[] = [];
  const step = (xMax - xMin) / samples;
  let prevX = xMin;
  let prevY = fn(prevX);

  for (let i = 1; i <= samples; i++) {
    const currX = xMin + i * step;
    const currY = fn(currX);
    if (Number.isFinite(prevY) && Number.isFinite(currY)) {
      if (Math.abs(currY) < 1e-6) {
        roots.push(currX);
      } else if (prevY * currY < 0 && Math.abs(currY - prevY) < 50) {
        // Bisection refinement
        let lo = prevX;
        let hi = currX;
        let fLo = prevY;
        for (let iter = 0; iter < 24; iter++) {
          const mid = (lo + hi) / 2;
          const fMid = fn(mid);
          if (!Number.isFinite(fMid)) break;
          if (fLo * fMid <= 0) {
            hi = mid;
          } else {
            lo = mid;
            fLo = fMid;
          }
        }
        const root = (lo + hi) / 2;
        if (roots.length === 0 || Math.abs(root - roots[roots.length - 1]) > step * 0.5) {
          roots.push(root);
        }
      }
    }
    prevX = currX;
    prevY = currY;
    if (roots.length >= 8) break;
  }

  return roots.map((r) => (Math.abs(r) < 1e-7 ? 0 : Number(r.toFixed(4))));
}

export function playKeyClick(enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.025);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.028);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.03);
    setTimeout(() => ctx.close().catch(() => {}), 80);
  } catch {
    // Ignore audio context restriction errors
  }
}
