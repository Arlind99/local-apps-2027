import { useLanguage } from '@local-apps/ui';
import {
  BarChart3,
  BookOpen,
  ChefHat,
  History,
  Package,
  ShoppingBasket,
  Wrench,
} from 'lucide-react';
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

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 sm:hidden"
    >
      <div className="mx-auto flex max-w-5xl items-center justify-around px-1 py-1.5">
        {tabs.slice(0, 5).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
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
      </div>
    </nav>
  );
}
