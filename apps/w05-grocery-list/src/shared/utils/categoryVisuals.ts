import {
  Apple,
  Beef,
  Croissant,
  CupSoda,
  Milk,
  Package,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../../db/defaults';

const ICON_MAP: Record<string, LucideIcon> = {
  Apple,
  Croissant,
  Milk,
  Beef,
  Package,
  CupSoda,
  Snowflake,
  Sparkles,
  ShoppingBag,
  Tag,
};

export function getCategoryIcon(iconName?: string): LucideIcon {
  if (!iconName) return ShoppingBag;
  return ICON_MAP[iconName] ?? Tag;
}

export function getCategoryVisual(key: string): {
  icon: LucideIcon;
  color: string;
} {
  const found = DEFAULT_CATEGORIES.find((c) => c.key === key);
  return {
    icon: getCategoryIcon(found?.icon),
    color: found?.color ?? '#64748B',
  };
}
