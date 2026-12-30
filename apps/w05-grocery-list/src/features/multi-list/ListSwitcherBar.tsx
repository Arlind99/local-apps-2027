import { useLanguage } from '@local-apps/ui';
import {
  BookmarkPlus,
  Check,
  Edit3,
  FolderPlus,
  ListChecks,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { db, type Currency, type ShoppingList } from '../../db';
import { formatCurrency } from '../../utils/grocery';

interface ListSwitcherBarProps {
  lists: ShoppingList[];
  activeListId: number;
  onSelectList: (id: number) => void;
  totalEstimated: number;
  currency: Currency;
  showMultiList: boolean;
  showBudget: boolean;
  showPrices: boolean;
  onRefillFromTemplate?: (templateListId: number) => Promise<void>;
}

export function ListSwitcherBar({
  lists,
  activeListId,
  onSelectList,
  totalEstimated,
  currency,
  showMultiList,
  showBudget,
  showPrices,
  onRefillFromTemplate,
}: ListSwitcherBarProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';

  const [creating, setCreating] = useState(false);
  const [editingList, setEditingList] = useState<ShoppingList | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [isTemplateInput, setIsTemplateInput] = useState(false);

  const activeList = lists.find((l) => l.id === activeListId) ?? lists[0];
  const regularLists = lists.filter((l) => !l.isTemplate);
  const templateLists = lists.filter((l) => l.isTemplate);

  const openCreate = () => {
    setEditingList(null);
    setNameInput('');
    setBudgetInput('');
    setIsTemplateInput(false);
    setCreating(true);
  };

  const displayListName = (list: ShoppingList) => {
    if (!list.isTemplate && (list.name === 'Lista Kryesore' || list.name === 'Main List')) {
      return isSq ? 'Lista Kryesore' : 'Main List';
    }
    return list.name;
  };

  const openEdit = (list: ShoppingList) => {
    setEditingList(list);
    setNameInput(displayListName(list));
    setBudgetInput(list.budgetLimit != null ? String(list.budgetLimit) : '');
    setIsTemplateInput(Boolean(list.isTemplate));
    setCreating(true);
  };

  const handleSave = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    const parsedBudget = budgetInput.trim()
      ? Number(budgetInput.replace(',', '.'))
      : null;
    const budgetLimit =
      parsedBudget !== null && Number.isFinite(parsedBudget) && parsedBudget > 0
        ? parsedBudget
        : null;

    if (editingList?.id) {
      if (
        !editingList.isTemplate &&
        isTemplateInput &&
        regularLists.length <= 1
      ) {
        toast.error(
          isSq
            ? 'Duhet të mbetet të paktën 1 listë aktive'
            : 'Keep at least 1 active list',
        );
        return;
      }
      await db.lists.update(editingList.id, {
        name: trimmed,
        budgetLimit,
        isTemplate: isTemplateInput,
      });
      toast.success(isSq ? 'Lista u përditësua' : 'List updated');
    } else {
      const newId = await db.lists.add({
        name: trimmed,
        budgetLimit,
        isTemplate: isTemplateInput,
        sortOrder: lists.length,
        createdAt: new Date().toISOString(),
      });
      if (!isTemplateInput) {
        onSelectList(newId);
      }
      toast.success(isSq ? 'Lista u krijua' : 'List created');
    }
    setCreating(false);
    setEditingList(null);
  };

  const handleDelete = async (list: ShoppingList) => {
    if (!list.id) return;
    if (!list.isTemplate && regularLists.length <= 1) {
      toast.error(
        isSq ? 'Duhet të mbetet të paktën 1 listë' : 'Keep at least 1 list',
      );
      return;
    }
    await db.transaction('rw', db.lists, db.items, async () => {
      await db.items.where('listId').equals(list.id!).delete();
      await db.lists.delete(list.id!);
    });
    if (list.id === activeListId) {
      const fallback = regularLists.find((l) => l.id !== list.id);
      if (fallback?.id) onSelectList(fallback.id);
    }
    toast.success(isSq ? 'Lista u fshi' : 'List deleted');
  };

  const budgetLimit = activeList?.budgetLimit ?? null;
  const budgetPct =
    budgetLimit && budgetLimit > 0
      ? Math.round((totalEstimated / budgetLimit) * 100)
      : 0;
  const barColor =
    budgetPct >= 100
      ? 'bg-rose-500'
      : budgetPct >= 75
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  return (
    <div className="space-y-2.5">
      {showMultiList ? (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {regularLists.map((list) => {
            const isActive = list.id === activeList?.id;
            return (
              <div
                key={list.id}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => list.id && onSelectList(list.id)}
                  className="inline-flex items-center gap-1.5"
                >
                  <ListChecks className="h-3.5 w-3.5" />
                  <span>{displayListName(list)}</span>
                </button>
                {isActive ? (
                  <button
                    type="button"
                    onClick={() => openEdit(list)}
                    title={isSq ? 'Edito listën / buxhetin' : 'Edit list / budget'}
                    className="ml-0.5 rounded-full p-0.5 opacity-70 hover:opacity-100"
                  >
                    <Edit3 className="h-3 w-3" />
                  </button>
                ) : null}
              </div>
            );
          })}

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:border-emerald-500 hover:text-emerald-600 dark:border-zinc-700 dark:text-zinc-300"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>{isSq ? 'Listë e re' : 'New list'}</span>
          </button>

          {templateLists.length > 0 && onRefillFromTemplate ? (
            <div className="ml-auto flex shrink-0 items-center gap-1">
              {templateLists.map((tpl) => (
                <div
                  key={tpl.id}
                  className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300"
                >
                  <button
                    type="button"
                    onClick={() => tpl.id && onRefillFromTemplate(tpl.id)}
                    title={isSq ? 'Mbush nga shablloni' : 'Refill from template'}
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    <BookmarkPlus className="h-3 w-3" />
                    <span>{tpl.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(tpl)}
                    title={isSq ? 'Edito / Fshi shabllonin' : 'Edit / Delete template'}
                    className="rounded-full p-0.5 opacity-70 hover:opacity-100"
                  >
                    <Edit3 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Inline Create / Edit List Form */}
      {creating ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-zinc-500">
              {editingList
                ? isSq
                  ? 'Edito Listën'
                  : 'Edit List'
                : isSq
                  ? 'Krijo Listë / Shabllon të Ri'
                  : 'New List / Template'}
            </span>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-lg p-1 text-zinc-400 hover:text-zinc-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={isSq ? 'Emri (p.sh. Marketi Javor)' : 'List name'}
              className="rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
            />
            {showBudget && showPrices ? (
              <input
                type="number"
                min={0}
                step="0.5"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder={isSq ? `Buxheti (${currency})` : `Budget (${currency})`}
                className="rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm tabular-nums dark:border-zinc-700"
              />
            ) : null}
            <label className="inline-flex items-center gap-2 px-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={isTemplateInput}
                onChange={(e) => setIsTemplateInput(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>{isSq ? 'Ruaj si Shabllon' : 'Save as Template'}</span>
            </label>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            {editingList ? (
              <button
                type="button"
                onClick={() => {
                  handleDelete(editingList);
                  setCreating(false);
                }}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isSq ? 'Fshi Listën' : 'Delete List'}</span>
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={handleSave}
              className="btn-accent inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-semibold"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{isSq ? 'Ruaj' : 'Save'}</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Budget Progress Bar (REQ-02) */}
      {showBudget && showPrices && budgetLimit ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-700 dark:text-zinc-200">
              <Wallet className="h-3.5 w-3.5 text-emerald-500" />
              {isSq ? 'Buxheti i Shportës' : 'Cart Budget'}
            </span>
            <span
              className={`font-bold tabular-nums ${
                budgetPct >= 100
                  ? 'text-rose-600 dark:text-rose-400'
                  : budgetPct >= 75
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatCurrency(totalEstimated, currency, language)} /{' '}
              {formatCurrency(budgetLimit, currency, language)} ({budgetPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${Math.min(budgetPct, 100)}%` }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
