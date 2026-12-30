import { useLanguage } from '@local-apps/ui';
import {
  BarChart3,
  BookOpen,
  ChefHat,
  History,
  MoreHorizontal,
  Package,
  ShoppingBasket,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import type { FeatureFlags } from '../../db';

export type AppTab =
  | 'list'
  | 'catalog'
  | 'history'
  | 'analytics'
  | 'recipes'
  | 'pantry'
  | 'tools';

interface DynamicBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  flags: FeatureFlags;
}

export function DynamicBottomNav({
  activeTab,
  onSelectTab,
  flags,
}: DynamicBottomNavProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';
  const [moreOpen, setMoreOpen] = useState(false);

  const tabs: { id: AppTab; label: string; icon: typeof ShoppingBasket }[] = [
    { id: 'list', label: isSq ? 'Lista' : 'List', icon: ShoppingBasket },
    { id: 'catalog', label: isSq ? 'Katalogu' : 'Catalog', icon: BookOpen },
    { id: 'history', label: isSq ? 'Historiku' : 'History', icon: History },
  ];

  if (flags.enableAnalytics) {
    tabs.push({
      id: 'analytics',
      label: isSq ? 'Analitika' : 'Analytics',
      icon: BarChart3,
    });
  }
  if (flags.enableRecipes) {
    tabs.push({
      id: 'recipes',
      label: isSq ? 'Receta' : 'Recipes',
      icon: ChefHat,
    });
  }
  if (flags.enablePantry || flags.enableLoyaltyCards) {
    tabs.push({
      id: 'pantry',
      label: isSq ? 'Qilari' : 'Pantry',
      icon: Package,
    });
  }
  if (flags.preset === 'pro' || flags.enableDiscountsAndTax || flags.enableQuickSplit) {
    tabs.push({
      id: 'tools',
      label: isSq ? 'Vegla' : 'Tools',
      icon: Wrench,
    });
  }

  const hasOverflow = tabs.length > 5;
  const primaryTabs = hasOverflow ? tabs.slice(0, 4) : tabs;
  const overflowTabs = hasOverflow ? tabs.slice(4) : [];
  const isOverflowActive = overflowTabs.some((t) => t.id === activeTab);

  return (
    <>
      {moreOpen && hasOverflow ? (
        <div
          className="fixed inset-0 z-40 sm:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="fixed right-3 bottom-16 z-50 min-w-[180px] rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            {overflowTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(tab.id);
                    setMoreOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <nav
        aria-label={isSq ? 'Navigimi kryesor' : 'Primary Navigation'}
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 sm:hidden"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-around px-1 py-1.5">
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onSelectTab(tab.id);
                  setMoreOpen(false);
                }}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
          {hasOverflow ? (
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold transition ${
                isOverflowActive || moreOpen
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <MoreHorizontal className="h-5 w-5" />
              <span className="truncate">{isSq ? 'Më shumë' : 'More'}</span>
            </button>
          ) : null}
        </div>
      </nav>
    </>
  );
}
