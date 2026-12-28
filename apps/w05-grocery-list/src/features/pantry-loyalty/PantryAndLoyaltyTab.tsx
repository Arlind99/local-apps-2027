import { useLanguage } from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  CreditCard,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  db,
  type LoyaltyCard,
  type PantryItem,
  type ShoppingCart as ShoppingCartRecord,
} from '../../db';
import { addOrMergeListItem, normalizeItemName } from '../../utils/grocery';

interface PantryAndLoyaltyTabProps {
  activeListId: number;
  carts: ShoppingCartRecord[];
  showPantry: boolean;
  showLoyalty: boolean;
}

export default function PantryAndLoyaltyTab({
  activeListId,
  carts,
  showPantry,
  showLoyalty,
}: PantryAndLoyaltyTabProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';

  const pantry = useLiveQuery(() => db.pantry.toArray(), []) ?? [];
  const loyaltyCards = useLiveQuery(() => db.loyaltyCards.toArray(), []) ?? [];

  const [pantryName, setPantryName] = useState('');
  const [pantryExpiry, setPantryExpiry] = useState('');
  const [cardStore, setCardStore] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardColor, setCardColor] = useState('#059669');
  const [activeCard, setActiveCard] = useState<LoyaltyCard | null>(null);

  // REQ-20: Smart Restock Suggestions (bought 2+ times, last bought >= 7 days ago)
  const restockSuggestions = useMemo(() => {
    const tracker = new Map<
      string,
      { name: string; count: number; lastDate: number; unit: string; category: string; price: number }
    >();
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    for (const cart of carts) {
      const ts = Date.parse(cart.completedAt) || 0;
      for (const item of cart.items) {
        const key = normalizeItemName(item.name);
        const cur = tracker.get(key);
        if (!cur) {
          tracker.set(key, {
            name: item.name,
            count: 1,
            lastDate: ts,
            unit: item.unit,
            category: item.category,
            price: item.estimatedPrice,
          });
        } else {
          cur.count += 1;
          if (ts > cur.lastDate) cur.lastDate = ts;
        }
      }
    }

    return Array.from(tracker.values())
      .filter((entry) => entry.count >= 2 && now - entry.lastDate >= sevenDaysMs)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [carts]);

  const handleAddPantry = async () => {
    const trimmed = pantryName.trim();
    if (!trimmed) return;
    await db.pantry.add({
      name: trimmed,
      category: 'pantry',
      quantity: 1,
      unit: 'pcs',
      expiryDate: pantryExpiry || undefined,
      status: 'ok',
      updatedAt: new Date().toISOString(),
    });
    setPantryName('');
    setPantryExpiry('');
    toast.success(isSq ? 'U shtua në qilar' : 'Added to pantry');
  };

  const handleCyclePantryStatus = async (item: PantryItem) => {
    if (!item.id) return;
    const next: PantryItem['status'] =
      item.status === 'ok' ? 'low' : item.status === 'low' ? 'out' : 'ok';
    await db.pantry.update(item.id, {
      status: next,
      updatedAt: new Date().toISOString(),
    });
    if (next === 'out') {
      await addOrMergeListItem({
        listId: activeListId,
        name: item.name,
        quantity: 1,
        unit: item.unit,
        category: item.category,
      });
      toast.success(
        isSq
          ? `"${item.name}" mbaroi — u shtua automatikisht në listë!`
          : `"${item.name}" is out — auto-added to shopping list!`,
      );
    }
  };

  const handleAddCard = async () => {
    if (!cardStore.trim() || !cardNumber.trim()) return;
    await db.loyaltyCards.add({
      storeName: cardStore.trim(),
      cardNumber: cardNumber.trim(),
      color: cardColor,
      barcodeFormat: 'QR',
      createdAt: new Date().toISOString(),
    });
    setCardStore('');
    setCardNumber('');
    toast.success(isSq ? 'Kartela u ruajt lokalisht' : 'Loyalty card saved');
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Smart Restock Suggestions (REQ-20) */}
      {restockSuggestions.length > 0 ? (
        <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
            <RefreshCw className="h-4 w-4" />
            {isSq
              ? 'Sugjerime Smart Restock (blihen çdo 7–14 ditë)'
              : 'Smart Restock Suggestions (regularly bought)'}
          </h2>
          <div className="flex flex-wrap gap-2">
            {restockSuggestions.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={async () => {
                  await addOrMergeListItem({
                    listId: activeListId,
                    name: s.name,
                    quantity: 1,
                    unit: 'pcs',
                    estimatedPrice: s.price,
                  });
                  toast.success(`+ ${s.name}`);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-500/10 dark:bg-zinc-900"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-500" />
                <span>{s.name}</span>
                <span className="text-[10px] text-zinc-400">({s.count}x)</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* Pantry Tracker (REQ-18) */}
      {showPantry ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
            <Package className="h-5 w-5 text-emerald-500" />
            {isSq ? 'Qilari & Afatet e Skadencës (Pantry)' : 'Pantry & Expiry Tracker'}
          </h2>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={pantryName}
              onChange={(e) => setPantryName(e.target.value)}
              placeholder={isSq ? 'Produkt në shtëpi (p.sh. Qumësht)' : 'Home item (e.g. Milk)'}
              className="min-w-[160px] flex-1 rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
            />
            <input
              type="date"
              value={pantryExpiry}
              onChange={(e) => setPantryExpiry(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
            />
            <button
              type="button"
              onClick={handleAddPantry}
              className="btn-accent inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>{isSq ? 'Shto' : 'Add'}</span>
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {pantry.map((item) => {
              const expired = Boolean(item.expiryDate && item.expiryDate < todayIso);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-zinc-800"
                >
                  <div>
                    <p className="text-sm font-semibold">{item.name}</p>
                    {item.expiryDate ? (
                      <p
                        className={`inline-flex items-center gap-1 text-xs tabular-nums ${
                          expired ? 'font-bold text-rose-500' : 'text-zinc-500'
                        }`}
                      >
                        {expired ? <AlertTriangle className="h-3 w-3" /> : null}
                        {isSq ? 'Skadon:' : 'Expires:'} {item.expiryDate}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCyclePantryStatus(item)}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        item.status === 'ok'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : item.status === 'low'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {item.status === 'ok'
                        ? 'OK'
                        : item.status === 'low'
                          ? isSq
                            ? 'Pak'
                            : 'Low'
                          : isSq
                            ? 'Mbaroi'
                            : 'Out'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await addOrMergeListItem({
                          listId: activeListId,
                          name: item.name,
                          quantity: 1,
                          unit: item.unit,
                          category: item.category,
                        });
                        toast.success(`+ ${item.name}`);
                      }}
                      title={isSq ? 'Shto në listë' : 'Add to list'}
                      className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-500/10"
                    >
                      <ShoppingCart className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => item.id && db.pantry.delete(item.id)}
                      className="rounded-lg p-1.5 text-zinc-400 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Loyalty Cards Wallet (REQ-19) */}
      {showLoyalty ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
            <CreditCard className="h-5 w-5 text-emerald-500" />
            {isSq ? 'Portofoli i Kartelave të Besnikërisë' : 'Loyalty Cards Wallet'}
          </h2>
          <div className="flex flex-wrap gap-2">
            <input
              type="color"
              value={cardColor}
              onChange={(e) => setCardColor(e.target.value)}
              className="h-9 w-9 cursor-pointer rounded-lg border border-zinc-200 bg-transparent p-0.5 dark:border-zinc-700"
            />
            <input
              type="text"
              value={cardStore}
              onChange={(e) => setCardStore(e.target.value)}
              placeholder={isSq ? 'Emri i marketit (p.sh. Viva / Interex)' : 'Store name'}
              className="min-w-[140px] flex-1 rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
            />
            <input
              type="text"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder={isSq ? 'Numri i kartelës / barkodi' : 'Card number / barcode'}
              className="min-w-[160px] flex-1 rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm tabular-nums dark:border-zinc-700"
            />
            <button
              type="button"
              onClick={handleAddCard}
              className="btn-accent inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>{isSq ? 'Ruaj' : 'Save'}</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {loyaltyCards.map((card) => (
              <div
                key={card.id}
                onClick={() => setActiveCard(card)}
                style={{ backgroundColor: card.color }}
                className="cursor-pointer rounded-2xl p-4 text-white shadow-md transition hover:scale-[1.01]"
              >
                <div className="flex items-start justify-between">
                  <p className="text-base font-bold">{card.storeName}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (card.id) db.loyaltyCards.delete(card.id);
                    }}
                    className="rounded-lg bg-black/20 p-1 hover:bg-black/35"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-3 font-mono text-sm tracking-wider opacity-90">
                  {card.cardNumber}
                </p>
                <p className="mt-2 text-[11px] opacity-80">
                  {isSq ? 'Kliko për ta shfaqur te arka' : 'Tap to show at checkout'}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Fullscreen Loyalty Card Checkout Modal */}
      {activeCard ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveCard(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-center text-zinc-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">{activeCard.storeName}</h3>
              <button
                type="button"
                onClick={() => setActiveCard(null)}
                className="rounded-xl p-1 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex justify-center py-4">
              <QRCodeSVG value={activeCard.cardNumber} size={220} level="H" />
            </div>
            <p className="mt-2 font-mono text-lg font-bold tracking-widest">
              {activeCard.cardNumber}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
