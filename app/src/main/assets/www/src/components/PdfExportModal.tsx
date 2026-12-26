import React, { useEffect, useState } from 'react';
import { FileDown, Loader2, X } from 'lucide-react';
import type {
  AngleUnit,
  CalculationEntry,
  GraphFunctionItem,
} from '../types';
import type { Translations } from '../i18n';
import { exportWorkspacePdf } from '../lib/pdfExport';

interface PdfExportModalProps {
  open: boolean;
  onClose: () => void;
  calculations: CalculationEntry[];
  graphs: GraphFunctionItem[];
  angleUnit: AngleUnit;
  t: Translations;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  open,
  onClose,
  calculations,
  graphs,
  angleUnit,
  t,
}) => {
  const [reportTitle, setReportTitle] = useState(t.pdf.defaultReportTitle);
  const [includeHistory, setIncludeHistory] = useState(true);
  const [includeGraph, setIncludeGraph] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setReportTitle(t.pdf.defaultReportTitle);
  }, [t.pdf.defaultReportTitle]);

  if (!open) return null;

  const handleGenerate = async () => {
    if (!includeHistory && !includeGraph) {
      setError(t.pdf.noContentSelected);
      return;
    }
    setError('');
    setGenerating(true);
    try {
      await exportWorkspacePdf({
        reportTitle,
        includeHistory,
        includeGraph,
        calculations,
        graphs,
        angleUnit,
        t,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF generation error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.pdf.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.pdf.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.pdf.reportTitleLabel}
            </label>
            <input
              type="text"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none accent-ring"
            />
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.pdf.summaryMeta}
            </div>

            <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={includeHistory}
                  onChange={(e) => setIncludeHistory(e.target.checked)}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm text-slate-800 dark:text-slate-200">
                  {t.pdf.includeHistory}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {calculations.length}
              </span>
            </label>

            <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={includeGraph}
                  onChange={(e) => setIncludeGraph(e.target.checked)}
                  className="w-4 h-4 rounded"
                />
                <span className="text-sm text-slate-800 dark:text-slate-200">
                  {t.pdf.includeGraph}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {graphs.length}
              </span>
            </label>
          </div>

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {t.pdf.cancel}
          </button>
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg accent-bg disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {t.pdf.generating}
              </>
            ) : (
              <>
                <FileDown className="w-3.5 h-3.5" />
                {t.pdf.generateBtn}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
