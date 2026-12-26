import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  LineChart,
  MessageSquarePlus,
  Search,
  Trash2,
} from 'lucide-react';
import type { CalculationEntry } from '../types';
import type { Translations } from '../i18n';

interface HistoryPanelProps {
  calculations: CalculationEntry[];
  onLoadExpression: (expr: string) => void;
  onPlotExpression: (expr: string) => void;
  onTogglePinCalc: (id: string, pinned: boolean) => void;
  onUpdateNoteCalc: (id: string, note: string) => void;
  onDeleteCalc: (id: string) => void;
  onClearAllCalcs: () => void;
  t: Translations;
  compact?: boolean;
}

type FilterMode = 'all' | 'pinned' | 'scientific';

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  calculations,
  onLoadExpression,
  onPlotExpression,
  onTogglePinCalc,
  onUpdateNoteCalc,
  onDeleteCalc,
  onClearAllCalcs,
  t,
  compact = false,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredCalcs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return calculations.filter((item) => {
      if (filter === 'pinned' && !item.pinned) return false;
      if (filter === 'scientific' && item.category !== 'scientific' && item.category !== 'calculus') {
        return false;
      }
      if (!q) return true;
      return (
        item.expression.toLowerCase().includes(q) ||
        item.result.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q)
      );
    });
  }, [calculations, filter, search]);

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {t.history.title}
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {calculations.length} {t.history.itemsCount}
          </span>
        </div>

        {calculations.length > 0 && (
          <div className="flex items-center gap-1.5 shrink-0">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllCalcs();
                    setConfirmClear(false);
                  }}
                  className="px-2 py-1 text-xs font-medium rounded bg-rose-600 text-white hover:bg-rose-700 whitespace-nowrap"
                >
                  {t.history.confirmClear}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 whitespace-nowrap"
                >
                  {t.history.cancel}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 whitespace-nowrap"
              >
                {t.history.clearAll}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Search & Filter Controls */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.history.searchPlaceholder}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none accent-ring"
          />
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto">
          {(['all', 'pinned', 'scientific'] as FilterMode[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`flex-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === f
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.history.filters[f]}
            </button>
          ))}
        </div>
      </div>

      {/* Entries List */}
      <div className={`divide-y divide-slate-200 dark:divide-slate-800 overflow-y-auto ${compact ? 'max-h-[28rem]' : 'max-h-[42rem]'}`}>
        {filteredCalcs.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.history.empty}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.history.emptyDesc}
            </p>
          </div>
        ) : (
          filteredCalcs.map((entry) => (
            <div
              key={entry.id}
              className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors space-y-2 group"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  <span>{entry.angleUnit}</span>
                  <span aria-hidden="true"> · </span>
                  <span>
                    {new Date(entry.createdAtMs).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {entry.synced && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>Cloud</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onTogglePinCalc(entry.id, !entry.pinned)}
                    title={entry.pinned ? t.history.unpin : t.history.pin}
                    className={`p-1 rounded transition-colors ${
                      entry.pinned
                        ? 'accent-text'
                        : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" fill={entry.pinned ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteId(entry.id);
                      setNoteDraft(entry.note);
                    }}
                    title={t.history.addNote}
                    className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlotExpression(entry.expression)}
                    title={t.calc.sendToGraph}
                    className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <LineChart className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCalc(entry.id)}
                    title={t.history.delete}
                    className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onLoadExpression(entry.expression)}
                title={t.history.loadExpr}
                className="w-full text-left space-y-0.5"
              >
                <div className="font-mono text-xs text-slate-600 dark:text-slate-300 break-all">
                  {entry.expression}
                </div>
                <div className="font-mono text-base font-semibold text-slate-900 dark:text-white break-all">
                  = {entry.result}
                </div>
              </button>

              {editingNoteId === entry.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateNoteCalc(entry.id, noteDraft);
                    setEditingNoteId(null);
                  }}
                  className="flex gap-1.5 pt-1"
                >
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    maxLength={300}
                    placeholder={t.history.addNote}
                    autoFocus
                    className="flex-1 px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none accent-ring"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 text-xs font-medium rounded accent-bg"
                  >
                    {t.history.saveNote}
                  </button>
                </form>
              ) : (
                entry.note && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                    {entry.note}
                  </p>
                )
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
