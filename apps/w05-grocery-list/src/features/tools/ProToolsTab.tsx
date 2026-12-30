import { useLanguage } from '@local-apps/ui';
import {
  Download,
  FileSpreadsheet,
  Printer,
  Scale,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { Currency, GroceryItem, ShoppingCart } from '../../db';
import { formatCurrency, getLineTotal, roundMoney } from '../../utils/grocery';

interface ProToolsTabProps {
  listName: string;
  items: GroceryItem[];
  carts: ShoppingCart[];
  currency: Currency;
  showSplit: boolean;
}

export default function ProToolsTab({
  listName,
  items,
  carts,
  currency,
  showSplit,
}: ProToolsTabProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';

  // REQ-16: Unit Price Comparator
  const [aSize, setASize] = useState('400');
  const [aPrice, setAPrice] = useState('2.20');
  const [bSize, setBSize] = useState('750');
  const [bPrice, setBPrice] = useState('3.90');

  // REQ-25: Quick Split people count
  const [peopleCount, setPeopleCount] = useState(2);

  const comparison = useMemo(() => {
    const sA = Number(aSize.replace(',', '.')) || 0;
    const pA = Number(aPrice.replace(',', '.')) || 0;
    const sB = Number(bSize.replace(',', '.')) || 0;
    const pB = Number(bPrice.replace(',', '.')) || 0;
    if (sA <= 0 || pA <= 0 || sB <= 0 || pB <= 0) return null;

    const perUnitA = (pA / sA) * 1000;
    const perUnitB = (pB / sB) * 1000;
    const winner = perUnitA < perUnitB ? 'A' : perUnitB < perUnitA ? 'B' : 'tie';
    const diffPct =
      winner === 'A'
        ? Math.round(((perUnitB - perUnitA) / perUnitB) * 100)
        : winner === 'B'
          ? Math.round(((perUnitA - perUnitB) / perUnitA) * 100)
          : 0;

    return {
      perUnitA: roundMoney(perUnitA),
      perUnitB: roundMoney(perUnitB),
      winner,
      diffPct,
    };
  }, [aSize, aPrice, bSize, bPrice]);

  const splitStats = useMemo(() => {
    let shared = 0;
    let personal = 0;
    for (const item of items) {
      const total = getLineTotal(item);
      if (item.splitTag === 'personal') personal += total;
      else shared += total;
    }
    const perPerson = peopleCount > 0 ? roundMoney(shared / peopleCount) : shared;
    return {
      shared: roundMoney(shared),
      personal: roundMoney(personal),
      perPerson,
    };
  }, [items, peopleCount]);

  // REQ-27: Export Carts History as CSV
  const handleExportCsv = () => {
    const headers = isSq
      ? [
          'Data',
          'Emri i shportës',
          'Marketi',
          'Monedha',
          'Numri i artikujve',
          'Totali i vlerësuar',
          'Totali real',
        ]
      : [
          'Date',
          'Cart Name',
          'Store',
          'Currency',
          'Item Count',
          'Estimated Total',
          'Actual Total',
        ];
    const rows = carts.map((c) => [
      c.completedAt.slice(0, 10),
      `"${(c.name || '').replace(/"/g, '""')}"`,
      `"${(c.storeName || '').replace(/"/g, '""')}"`,
      c.currency,
      String(c.itemCount),
      String(c.estimatedTotal),
      String(c.actualTotal ?? c.estimatedTotal),
    ]);
    // Include UTF-8 BOM so Excel / LibreOffice open Albanian diacritics cleanly
    const csv = `\uFEFF${[headers.join(','), ...rows.map((r) => r.join(','))].join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grocery-history-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success(isSq ? 'CSV u shkarkua!' : 'CSV exported!');
  };

  // REQ-27: Export / Print Active List as PDF
  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=800,height=600');
    if (!win) {
      window.print();
      return;
    }
    const safeTitle = escapeHtml(listName);
    const rowsHtml = items
      .map(
        (i) =>
          `<tr><td style="padding:6px;border-bottom:1px solid #ddd">${i.checked ? '✓' : '☐'} ${escapeHtml(i.name)}</td><td style="padding:6px;border-bottom:1px solid #ddd">${i.quantity} ${escapeHtml(i.unit)}</td><td style="padding:6px;border-bottom:1px solid #ddd;text-align:right">${formatCurrency(getLineTotal(i), currency, language)}</td></tr>`,
      )
      .join('');
    win.document.write(`
      <html><head><title>${safeTitle}</title></head>
      <body style="font-family:sans-serif;padding:24px">
        <h2>${safeTitle}</h2>
        <table style="width:100%;border-collapse:collapse">${rowsHtml}</table>
      </body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="space-y-5">
      {/* Unit Price Comparator (REQ-16) */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <Scale className="h-5 w-5 text-emerald-500" />
          {isSq
            ? 'Llogaritësi i Çmimit për Njësi (p.sh. 400g vs 750g)'
            : 'Unit Price Comparator (e.g. 400g vs 750g)'}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <p className="text-xs font-bold text-zinc-500">
              {isSq ? 'Paketimi A' : 'Package A'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={aSize}
                onChange={(e) => setASize(e.target.value)}
                placeholder="g / ml"
                className="rounded-lg border border-zinc-200 bg-transparent px-2.5 py-1.5 text-sm tabular-nums dark:border-zinc-700"
              />
              <input
                type="number"
                step="0.01"
                value={aPrice}
                onChange={(e) => setAPrice(e.target.value)}
                placeholder={currency}
                className="rounded-lg border border-zinc-200 bg-transparent px-2.5 py-1.5 text-sm tabular-nums dark:border-zinc-700"
              />
            </div>
          </div>
          <div className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <p className="text-xs font-bold text-zinc-500">
              {isSq ? 'Paketimi B' : 'Package B'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={bSize}
                onChange={(e) => setBSize(e.target.value)}
                placeholder="g / ml"
                className="rounded-lg border border-zinc-200 bg-transparent px-2.5 py-1.5 text-sm tabular-nums dark:border-zinc-700"
              />
              <input
                type="number"
                step="0.01"
                value={bPrice}
                onChange={(e) => setBPrice(e.target.value)}
                placeholder={currency}
                className="rounded-lg border border-zinc-200 bg-transparent px-2.5 py-1.5 text-sm tabular-nums dark:border-zinc-700"
              />
            </div>
          </div>
        </div>

        {comparison ? (
          <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
              <span>
                A: <strong>{formatCurrency(comparison.perUnitA, currency, language)}</strong> / 1000
              </span>
              <span>
                B: <strong>{formatCurrency(comparison.perUnitB, currency, language)}</strong> / 1000
              </span>
            </div>
            <p className="mt-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              {comparison.winner === 'tie'
                ? isSq
                  ? 'Të dy paketimet kanë të njëjtin çmim për njësi.'
                  : 'Both packages have the exact same unit price.'
                : isSq
                  ? `Fituesi: Paketimi ${comparison.winner} (kursen ${comparison.diffPct}%!)`
                  : `Best Value: Package ${comparison.winner} (saves ${comparison.diffPct}%!)`}
            </p>
          </div>
        ) : null}
      </section>

      {/* Quick Split Summary (REQ-25) */}
      {showSplit ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Users className="h-5 w-5 text-emerald-500" />
              {isSq ? 'Ndarja e Shpenzimeve (Quick Split)' : 'Quick Expense Split'}
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-zinc-500">{isSq ? 'Persona:' : 'People:'}</span>
              <input
                type="number"
                min={1}
                max={20}
                value={peopleCount}
                onChange={(e) => setPeopleCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-14 rounded-lg border border-zinc-200 bg-transparent px-2 py-1 text-center font-bold tabular-nums dark:border-zinc-700"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">{isSq ? 'Përbashkët' : 'Shared'}</p>
              <p className="mt-1 text-sm font-bold tabular-nums">
                {formatCurrency(splitStats.shared, currency, language)}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">{isSq ? 'Personale' : 'Personal'}</p>
              <p className="mt-1 text-sm font-bold tabular-nums">
                {formatCurrency(splitStats.personal, currency, language)}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                {isSq ? 'Për person' : 'Per person'}
              </p>
              <p className="mt-1 text-sm font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                {formatCurrency(splitStats.perPerson, currency, language)}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* CSV & PDF Export (REQ-27) */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <FileSpreadsheet className="h-5 w-5 text-emerald-500" />
          {isSq ? 'Eksportimi në CSV & PDF' : 'Export to CSV & PDF'}
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={carts.length === 0}
            className="btn-accent inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            <span>
              {isSq ? 'Eksporto Historikun (.CSV)' : 'Export History (.CSV)'}
            </span>
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            disabled={items.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 px-4 py-2.5 text-xs font-semibold hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            <Printer className="h-4 w-4" />
            <span>
              {isSq ? 'Printo / Ruaj Listën si PDF' : 'Print / Save List as PDF'}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
