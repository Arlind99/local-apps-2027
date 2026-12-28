import { useLanguage } from '@local-apps/ui';
import { Filter, Search, X } from 'lucide-react';

export type QuickFilterMode = 'all' | 'unchecked' | 'unpriced' | 'withNotes';

interface AdvancedFilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filterMode: QuickFilterMode;
  onFilterModeChange: (m: QuickFilterMode) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

export function AdvancedFilterBar({
  searchQuery,
  onSearchChange,
  filterMode,
  onFilterModeChange,
  searchInputRef,
}: AdvancedFilterBarProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';

  const chips: { id: QuickFilterMode; label: string }[] = [
    { id: 'all', label: isSq ? 'Të gjitha' : 'All' },
    { id: 'unchecked', label: isSq ? 'Të pa-blera' : 'Unchecked' },
    { id: 'unpriced', label: isSq ? 'Pa çmim' : 'No price' },
    { id: 'withNotes', label: isSq ? 'Me shënime' : 'With notes' },
  ];

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={isSq ? 'Kërko në listë... (shtyp /)' : 'Search list... (press /)'}
          className="w-full rounded-xl border border-zinc-200 bg-white py-2 pr-8 pl-9 text-sm focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        <Filter className="mr-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onFilterModeChange(c.id)}
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
              filterMode === c.id
                ? 'bg-emerald-600 text-white'
                : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}
