import { jsPDF } from 'jspdf';
import type {
  AngleUnit,
  CalculationEntry,
  GraphFunctionItem,
} from '../types';
import type { Translations } from '../i18n';
import { compileFunctionOfX, numericalDerivative } from './mathEngine';

export interface PdfExportOptions {
  reportTitle: string;
  includeHistory: boolean;
  includeGraph: boolean;
  calculations: CalculationEntry[];
  graphs: GraphFunctionItem[];
  angleUnit: AngleUnit;
  t: Translations;
}

const PAGE_W = 1240;
const PAGE_H = 1754;
const MARGIN_X = 76;
const MARGIN_TOP = 76;
const MARGIN_BOTTOM = 84;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth) {
              if (chunk) lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function renderOffscreenGraphImage(
  graphs: GraphFunctionItem[],
  angleUnit: AngleUnit
): HTMLCanvasElement {
  const w = 1088;
  const h = 520;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const xMin = -10;
  const xMax = 10;
  const yRange = ((xMax - xMin) * h) / w;
  const yMin = -yRange / 2;
  const yMax = yRange / 2;

  const toPx = (x: number) => ((x - xMin) / (xMax - xMin)) * w;
  const toPy = (y: number) => ((yMax - y) / (yMax - yMin)) * h;

  // Grid
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
    const px = toPx(gx);
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
  }
  for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
    const py = toPy(gy);
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
    ctx.stroke();
  }

  // Axes
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  const axisX = toPy(0);
  const axisY = toPx(0);
  ctx.beginPath();
  ctx.moveTo(0, axisX);
  ctx.lineTo(w, axisX);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(axisY, 0);
  ctx.lineTo(axisY, h);
  ctx.stroke();

  // Axis ticks
  ctx.fillStyle = '#64748b';
  ctx.font = '15px "JetBrains Mono", monospace';
  for (let gx = -8; gx <= 8; gx += 2) {
    if (gx === 0) continue;
    ctx.fillText(String(gx), toPx(gx) - 6, axisX + 20);
  }
  for (let gy = -4; gy <= 4; gy += 2) {
    if (gy === 0) continue;
    ctx.fillText(String(gy), axisY + 8, toPy(gy) + 5);
  }

  // Plot curves
  const visible = graphs.filter((g) => g.visible && g.expression.trim());
  for (const item of visible) {
    const fn = compileFunctionOfX(item.expression, angleUnit);
    if (!fn) continue;
    ctx.strokeStyle = item.color || '#2563eb';
    ctx.lineWidth = 3;
    ctx.setLineDash([]);
    ctx.beginPath();
    let started = false;
    let prevPy = 0;
    for (let px = 0; px <= w; px += 2) {
      const x = xMin + (px / w) * (xMax - xMin);
      const y = fn(x);
      if (!Number.isFinite(y) || Math.abs(y) > 1000) {
        started = false;
        continue;
      }
      const py = toPy(y);
      if (!started || Math.abs(py - prevPy) > h * 0.65) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
      prevPy = py;
    }
    ctx.stroke();

    if (item.showDerivative) {
      ctx.save();
      ctx.strokeStyle = item.color || '#2563eb';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      started = false;
      prevPy = 0;
      for (let px = 0; px <= w; px += 3) {
        const x = xMin + (px / w) * (xMax - xMin);
        const dy = numericalDerivative(fn, x);
        if (!Number.isFinite(dy) || Math.abs(dy) > 1000) {
          started = false;
          continue;
        }
        const py = toPy(dy);
        if (!started || Math.abs(py - prevPy) > h * 0.65) {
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

  // Border frame
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  return canvas;
}

export async function exportWorkspacePdf(options: PdfExportOptions): Promise<void> {
  const {
    reportTitle,
    includeHistory,
    includeGraph,
    calculations,
    graphs,
    angleUnit,
    t,
  } = options;

  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const pages: HTMLCanvasElement[] = [];
  let canvas!: HTMLCanvasElement;
  let ctx!: CanvasRenderingContext2D;
  let y = MARGIN_TOP;

  const startNewPage = () => {
    canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    pages.push(canvas);
    y = MARGIN_TOP;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > PAGE_H - MARGIN_BOTTOM) {
      startNewPage();
    }
  };

  startNewPage();

  // Header Banner
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  const titleLines = wrapLines(ctx, reportTitle || t.pdf.defaultReportTitle, CONTENT_W);
  for (const line of titleLines) {
    ctx.fillText(line, MARGIN_X, y + 32);
    y += 42;
  }

  ctx.fillStyle = '#64748b';
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  const dateStr = new Date().toLocaleString();
  ctx.fillText(`${t.pdf.generatedBy}  ·  ${dateStr}`, MARGIN_X, y + 14);
  y += 32;

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, y);
  ctx.lineTo(PAGE_W - MARGIN_X, y);
  ctx.stroke();
  y += 34;

  const drawSectionHeading = (heading: string) => {
    ensureSpace(64);
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(heading, MARGIN_X, y + 24);
    y += 38;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, y);
    ctx.lineTo(PAGE_W - MARGIN_X, y);
    ctx.stroke();
    y += 22;
  };

  // Section 1: Calculation History
  if (includeHistory) {
    drawSectionHeading(t.pdf.sectionHistory);
    if (calculations.length === 0) {
      ensureSpace(40);
      ctx.fillStyle = '#64748b';
      ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(t.history.empty, MARGIN_X, y + 20);
      y += 44;
    } else {
      ensureSpace(46);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(MARGIN_X, y, CONTENT_W, 40);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(MARGIN_X, y, CONTENT_W, 40);
      ctx.fillStyle = '#475569';
      ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('#', MARGIN_X + 14, y + 26);
      ctx.fillText('Expression', MARGIN_X + 64, y + 26);
      ctx.fillText('Result', MARGIN_X + 680, y + 26);
      ctx.fillText('Unit', MARGIN_X + 995, y + 26);
      y += 40;

      calculations.slice(0, 60).forEach((entry, idx) => {
        ctx.font = '500 17px "JetBrains Mono", monospace';
        const exprLines = wrapLines(ctx, entry.expression, 590);
        const resLines = wrapLines(ctx, `= ${entry.result}`, 290);
        const noteLines = entry.note ? wrapLines(ctx, entry.note, 590) : [];
        const lineCount = Math.max(exprLines.length + noteLines.length, resLines.length, 1);
        const rowH = Math.max(44, lineCount * 24 + 18);

        ensureSpace(rowH + 6);
        if (idx % 2 === 1) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(MARGIN_X, y, CONTENT_W, rowH);
        }
        ctx.strokeStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(MARGIN_X, y + rowH);
        ctx.lineTo(PAGE_W - MARGIN_X, y + rowH);
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.font = '500 16px "JetBrains Mono", monospace';
        ctx.fillText(String(idx + 1).padStart(2, '0'), MARGIN_X + 14, y + 28);

        ctx.fillStyle = '#0f172a';
        ctx.font = '500 17px "JetBrains Mono", monospace';
        exprLines.forEach((l, li) => {
          ctx.fillText(l, MARGIN_X + 64, y + 28 + li * 24);
        });
        if (noteLines.length > 0) {
          ctx.fillStyle = '#64748b';
          ctx.font = '400 15px "Plus Jakarta Sans", sans-serif';
          noteLines.forEach((nl, ni) => {
            ctx.fillText(nl, MARGIN_X + 64, y + 28 + (exprLines.length + ni) * 24);
          });
        }

        ctx.fillStyle = '#1d4ed8';
        ctx.font = '600 17px "JetBrains Mono", monospace';
        resLines.forEach((rl, ri) => {
          ctx.fillText(rl, MARGIN_X + 680, y + 28 + ri * 24);
        });

        ctx.fillStyle = '#64748b';
        ctx.font = '500 15px "JetBrains Mono", monospace';
        ctx.fillText(entry.angleUnit, MARGIN_X + 995, y + 28);

        y += rowH;
      });
      y += 28;
    }
  }

  // Section 2: Visual Graph
  if (includeGraph) {
    drawSectionHeading(t.pdf.sectionGraph);
    const activeGraphs = graphs.filter((g) => g.expression.trim());
    if (activeGraphs.length === 0) {
      ensureSpace(40);
      ctx.fillStyle = '#64748b';
      ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(t.graph.emptyState, MARGIN_X, y + 20);
      y += 44;
    } else {
      ensureSpace(550);
      const graphCanvas = renderOffscreenGraphImage(activeGraphs, angleUnit);
      ctx.drawImage(graphCanvas, MARGIN_X, y, CONTENT_W, 520);
      y += 540;

      for (const fnItem of activeGraphs) {
        ensureSpace(34);
        ctx.fillStyle = fnItem.color || '#2563eb';
        ctx.fillRect(MARGIN_X, y + 7, 16, 16);
        ctx.fillStyle = '#0f172a';
        ctx.font = '600 17px "JetBrains Mono", monospace';
        ctx.fillText(`${fnItem.label} = ${fnItem.expression}`, MARGIN_X + 28, y + 21);
        y += 32;
      }
      y += 24;
    }
  }

  // Page numbers on all pages
  const total = pages.length;
  pages.forEach((pCanvas, idx) => {
    const pCtx = pCanvas.getContext('2d')!;
    pCtx.fillStyle = '#94a3b8';
    pCtx.font = '500 15px "JetBrains Mono", monospace';
    pCtx.fillText('CalcuLab', MARGIN_X, PAGE_H - 36);
    const pageLabel = `${idx + 1} / ${total}`;
    const labelW = pCtx.measureText(pageLabel).width;
    pCtx.fillText(pageLabel, PAGE_W - MARGIN_X - labelW, PAGE_H - 36);
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
    compress: true,
  });

  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();

  pages.forEach((pCanvas, idx) => {
    if (idx > 0) pdf.addPage();
    const imgData = pCanvas.toDataURL('image/jpeg', 0.94);
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH);
  });

  const safeFileName = (reportTitle || 'calculab-report')
    .toLowerCase()
    .replace(/[^a-z0-9\u00C0-\u024F\u1E00-\u1EFF]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  pdf.save(`${safeFileName || 'calculab-report'}.pdf`);
}
