import { useLanguage } from '@local-apps/ui';
import {
  Check,
  ChevronDown,
  Database,
  Download,
  Globe2,
  HardDrive,
  Laptop,
  Layers,
  Moon,
  Palette,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import {
  CURRENCIES,
  type AccentColor,
  type Currency,
  type DateFormatMode,
  type FeatureFlags,
  type FeaturePreset,
  type ThemeMode,
} from '../../db';
import {
  downloadBackupJson,
  restoreBackupJson,
  validateBackupPayload,
} from '../../shared/utils/backupService';
import { formatStorageBytes } from '../../shared/utils/storagePersistence';
import { useFeatures } from './FeatureContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SectionKey =
  | 'presets'
  | 'modules'
  | 'appearance'
  | 'regional'
  | 'backup'
  | 'privacy';

interface ThemePalettePreview {
  id: AccentColor;
  nameSq: string;
  nameEn: string;
  accent: string;
  lightBg: string;
  lightCard: string;
  lightBorder: string;
  darkBg: string;
  darkCard: string;
  darkBorder: string;
}

const THEME_PALETTES: ThemePalettePreview[] = [
  {
    id: 'emerald',
    nameSq: 'Smerald',
    nameEn: 'Emerald',
    accent: '#059669',
    lightBg: '#f2f8f5',
    lightCard: '#ffffff',
    lightBorder: '#d2e4db',
    darkBg: '#08120f',
    darkCard: '#0f1f1a',
    darkBorder: '#1e3a31',
  },
  {
    id: 'blue',
    nameSq: 'Oqean',
    nameEn: 'Ocean',
    accent: '#0284c7',
    lightBg: '#f0f6fc',
    lightCard: '#ffffff',
    lightBorder: '#c9dcef',
    darkBg: '#07101c',
    darkCard: '#0e1c2f',
    darkBorder: '#1f3657',
  },
  {
    id: 'indigo',
    nameSq: 'Lavandë',
    nameEn: 'Lavender',
    accent: '#4f46e5',
    lightBg: '#f4f3fc',
    lightCard: '#ffffff',
    lightBorder: '#d5d1ef',
    darkBg: '#0c0b1a',
    darkCard: '#15142b',
    darkBorder: '#2c2952',
  },
  {
    id: 'amber',
    nameSq: 'Perëndim',
    nameEn: 'Sunset',
    accent: '#d97706',
    lightBg: '#fcf6ee',
    lightCard: '#fffdf9',
    lightBorder: '#e7d5be',
    darkBg: '#151009',
    darkCard: '#20180e',
    darkBorder: '#3d2e1b',
  },
  {
    id: 'rose',
    nameSq: 'Trëndafil',
    nameEn: 'Rose',
    accent: '#e11d48',
    lightBg: '#fcf2f4',
    lightCard: '#fffafb',
    lightBorder: '#e9cdd4',
    darkBg: '#170a10',
    darkCard: '#231119',
    darkBorder: '#442231',
  },
  {
    id: 'sand',
    nameSq: 'Rërë',
    nameEn: 'Sand',
    accent: '#92400e',
    lightBg: '#f6f3ed',
    lightCard: '#fdfbf7',
    lightBorder: '#dcd3c4',
    darkBg: '#13110e',
    darkCard: '#1e1b16',
    darkBorder: '#383229',
  },
];

const MODULE_LIST: {
  key: keyof Omit<FeatureFlags, 'preset'>;
  sq: string;
  en: string;
}[] = [
  { key: 'enablePrices', sq: 'Çmimet & Totali i Shportës', en: 'Prices & Cart Totals' },
  { key: 'enableBudget', sq: 'Buxheti & Shiriti i Progresit', en: 'Budget & Progress Bar' },
  { key: 'enableMultiList', sq: 'Lista të Shumta (Multi-List)', en: 'Multiple Lists' },
  { key: 'enablePriceHistory', sq: 'Historiku i Çmimeve & Krahasimi', en: 'Price History & Store Comparison' },
  { key: 'enableAnalytics', sq: 'Analitika e Shpenzimeve (Dashboard)', en: 'Spending Analytics Dashboard' },
  { key: 'enableRecipes', sq: 'Recetat & Planifikuesi Javor', en: 'Recipes & Meal Planner' },
  { key: 'enablePantry', sq: 'Qilari (Pantry) & Skadencat', en: 'Pantry & Expiry Tracker' },
  { key: 'enableLoyaltyCards', sq: 'Kartelat e Besnikërisë', en: 'Loyalty Cards Wallet' },
  { key: 'enableBarcodeScanner', sq: 'Skaneri i Barkodeve Offline', en: 'Offline Barcode Scanner' },
  { key: 'enableVoiceInput', sq: 'Shtimi me Zë (Mikrofoni)', en: 'Voice Input (Speech)' },
  { key: 'enableItemPhotos', sq: 'Foto Lokale të Produktit', en: 'Local Item Photos' },
  { key: 'enableDiscountsAndTax', sq: 'Zbritjet, Ofertat & TVSH', en: 'Discounts, Promos & Tax' },
  { key: 'enableQuickSplit', sq: 'Ndarja e Shpenzimeve (Quick Split)', en: 'Quick Expense Split' },
  { key: 'enableNotesField', sq: 'Fusha e Shënimeve në Produkt', en: 'Item Notes Field' },
];

interface AccordionSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  icon: ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
  children: ReactNode;
}

function AccordionSection({
  isOpen,
  onToggle,
  icon,
  title,
  subtitle,
  badge,
  children,
}: AccordionSectionProps) {
  return (
    <section
      className={`theme-surface overflow-hidden rounded-2xl border transition-all duration-200 ${
        isOpen ? 'shadow-sm' : 'hover:shadow-xs'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03] sm:px-5 sm:py-4.5"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="accent-soft-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200">
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-base">
                {title}
              </h3>
              {badge ? (
                <span className="accent-soft-bg shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                  {badge}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
              {subtitle}
            </p>
          </div>
        </div>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-zinc-500 transition-transform duration-300 dark:bg-white/[0.06] dark:text-zinc-300 ${
            isOpen ? 'rotate-180' : 'rotate-0'
          }`}
        >
          <ChevronDown className="h-4.5 w-4.5" />
        </span>
      </button>

      <div className="settings-accordion-content" data-open={isOpen}>
        <div className="settings-accordion-inner">
          <div className="border-t border-zinc-200/70 px-4 pt-4 pb-5 dark:border-zinc-800/70 sm:px-5">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';
  const {
    settings,
    flags,
    storageStatus,
    updateSettings,
    toggleFlag,
    applyPreset,
    refreshStorageStatus,
  } = useFeatures();

  const [restoreMode, setRestoreMode] = useState<'replace' | 'merge'>('merge');
  const [newUnit, setNewUnit] = useState('');
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    presets: false,
    modules: false,
    appearance: true,
    regional: false,
    backup: false,
    privacy: false,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const activeThemeMode: ThemeMode =
    (settings.theme as ThemeMode | 'amoled') === 'amoled'
      ? 'dark'
      : (settings.theme ?? 'system');

  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const previewIsDark =
    activeThemeMode === 'dark' ||
    (activeThemeMode === 'system' && prefersDark);

  const activePalette =
    THEME_PALETTES.find((p) => p.id === (settings.accentColor ?? 'emerald')) ??
    THEME_PALETTES[0];

  const enabledModulesCount = MODULE_LIST.filter((m) => flags[m.key]).length;

  const handleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = validateBackupPayload(JSON.parse(text), language);
      const res = await restoreBackupJson(parsed, restoreMode);
      await refreshStorageStatus();
      toast.success(
        isSq
          ? `Backup u rikthye (${res.totalRows} rreshta)`
          : `Backup restored (${res.totalRows} rows)`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isSq
            ? 'Skedari JSON nuk është valid'
            : 'Invalid JSON backup file',
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleAddUnit = async () => {
    const cleaned = newUnit.trim();
    if (!cleaned) return;
    const existing = settings.customUnits ?? [];
    if (existing.includes(cleaned)) return;
    await updateSettings({ customUnits: [...existing, cleaned] });
    setNewUnit('');
  };

  const handleRemoveUnit = async (unit: string) => {
    const existing = settings.customUnits ?? [];
    await updateSettings({
      customUnits: existing.filter((u) => u !== unit),
    });
  };

  const themeModeLabel =
    activeThemeMode === 'light'
      ? isSq
        ? 'E çelët'
        : 'Light'
      : activeThemeMode === 'dark'
        ? isSq
          ? 'E errët'
          : 'Dark'
        : isSq
          ? 'Sistemi'
          : 'System';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-modal-rise theme-surface flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-200/80 px-5 py-4 dark:border-zinc-800/80">
          <div className="flex items-center gap-3">
            <div className="accent-soft-bg flex h-10 w-10 items-center justify-center rounded-2xl">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                {isSq ? 'Cilësimet & Personalizimi' : 'Settings & Personalization'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {isSq
                  ? 'Prek çdo seksion për ta hapur ose mbyllur'
                  : 'Tap any section to expand or collapse'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isSq ? 'Mbyll' : 'Close'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-zinc-500 transition hover:bg-black/[0.06] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Accordion Content */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
          {/* 1. Appearance & Themes */}
          <AccordionSection
            isOpen={openSections.appearance}
            onToggle={() => toggleSection('appearance')}
            icon={<Palette className="h-5 w-5" />}
            title={isSq ? 'Pamja, Temat & Aksesueshmëria' : 'Appearance, Themes & Accessibility'}
            subtitle={`${themeModeLabel} • ${isSq ? activePalette.nameSq : activePalette.nameEn}`}
            badge={isSq ? activePalette.nameSq : activePalette.nameEn}
          >
            <div className="space-y-5">
              {/* Mode selector: Light / Dark / System */}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {isSq ? 'Modaliteti' : 'Mode'}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'light', label: isSq ? 'E çelët' : 'Light', icon: Sun },
                      { id: 'dark', label: isSq ? 'E errët' : 'Dark', icon: Moon },
                      { id: 'system', label: isSq ? 'Sistemi' : 'System', icon: Laptop },
                    ] as { id: ThemeMode; label: string; icon: typeof Sun }[]
                  ).map((mode) => {
                    const Icon = mode.icon;
                    const isSelected = activeThemeMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => updateSettings({ theme: mode.id })}
                        className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-xs font-bold transition-all duration-200 ${
                          isSelected
                            ? 'accent-ring accent-soft-bg'
                            : 'theme-surface text-zinc-600 hover:bg-black/[0.02] dark:text-zinc-300 dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{mode.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme Palettes Gallery (changes background + surface + border + accent) */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {isSq ? 'Temat me ngjyra' : 'Color Themes'}
                  </p>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isSq
                      ? 'Ndryshon sfondin, kartat dhe akcentin'
                      : 'Updates background, cards & accent'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {THEME_PALETTES.map((palette) => {
                    const isSelected =
                      (settings.accentColor ?? 'emerald') === palette.id;
                    const bg = previewIsDark ? palette.darkBg : palette.lightBg;
                    const card = previewIsDark
                      ? palette.darkCard
                      : palette.lightCard;
                    const border = previewIsDark
                      ? palette.darkBorder
                      : palette.lightBorder;

                    return (
                      <button
                        key={palette.id}
                        type="button"
                        onClick={() =>
                          updateSettings({ accentColor: palette.id })
                        }
                        className={`group relative cursor-pointer overflow-hidden rounded-2xl border p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                          isSelected
                            ? 'accent-ring shadow-md'
                            : 'border-zinc-200 hover:shadow-sm dark:border-zinc-800'
                        }`}
                        style={{ backgroundColor: bg, borderColor: isSelected ? palette.accent : border }}
                      >
                        {/* Mini Live UI Preview */}
                        <div
                          className="mb-2.5 space-y-1.5 rounded-xl border p-2"
                          style={{ backgroundColor: card, borderColor: border }}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="h-2 w-10 rounded-full"
                              style={{ backgroundColor: palette.accent }}
                            />
                            <span
                              className="h-3.5 w-3.5 rounded-full"
                              style={{ backgroundColor: palette.accent, opacity: 0.25 }}
                            />
                          </div>
                          <div
                            className="h-1.5 w-full rounded-full"
                            style={{ backgroundColor: border }}
                          />
                          <div
                            className="h-1.5 w-2/3 rounded-full"
                            style={{ backgroundColor: border, opacity: 0.7 }}
                          />
                        </div>

                        <div className="flex items-center justify-between px-0.5">
                          <span
                            className="text-xs font-bold"
                            style={{
                              color: previewIsDark ? '#f4f4f5' : '#18181b',
                            }}
                          >
                            {isSq ? palette.nameSq : palette.nameEn}
                          </span>
                          <span
                            className="flex h-5 w-5 items-center justify-center rounded-full text-white transition-transform duration-200"
                            style={{
                              backgroundColor: palette.accent,
                              transform: isSelected ? 'scale(1)' : 'scale(0.8)',
                              opacity: isSelected ? 1 : 0.75,
                            }}
                          >
                            {isSelected ? (
                              <Check className="h-3 w-3 stroke-[3]" />
                            ) : null}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Font Scale Accessibility */}
              <div className="theme-surface-muted flex items-center justify-between rounded-2xl border px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Type className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
                  <div>
                    <p className="text-sm font-semibold">
                      {isSq ? 'Madhësia e tekstit' : 'Text Size'}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {isSq
                        ? 'Rrit shkrimin për lexim më të lehtë'
                        : 'Larger text for easier reading'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      fontScale:
                        settings.fontScale === 'large' ? 'normal' : 'large',
                    })
                  }
                  className="btn-accent cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold"
                >
                  {settings.fontScale === 'large'
                    ? isSq
                      ? 'I madh'
                      : 'Large'
                    : isSq
                      ? 'Normal'
                      : 'Normal'}
                </button>
              </div>
            </div>
          </AccordionSection>

          {/* 2. Quick Presets */}
          <AccordionSection
            isOpen={openSections.presets}
            onToggle={() => toggleSection('presets')}
            icon={<Sparkles className="h-5 w-5" />}
            title={isSq ? 'Profilet e Gatshme (1-Klikim)' : 'Quick Presets (1-Click)'}
            subtitle={
              isSq
                ? 'Aktivizo Minimalist, Standard ose Pro'
                : 'Switch between Minimalist, Standard or Pro'
            }
            badge={flags.preset}
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {(
                [
                  {
                    id: 'minimalist',
                    title: 'Minimalist',
                    desc: isSq ? 'Pa çmime, ultra e thjeshtë' : 'No prices, ultra clean',
                  },
                  {
                    id: 'standard',
                    title: 'Standard',
                    desc: isSq ? 'Buxhet, lista & analitikë' : 'Budget, lists & analytics',
                  },
                  {
                    id: 'pro',
                    title: 'Pro',
                    desc: isSq ? 'Të gjitha 60 funksionet' : 'All 60 Pro features',
                  },
                ] as { id: Exclude<FeaturePreset, 'custom'>; title: string; desc: string }[]
              ).map((preset) => {
                const active = flags.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all duration-200 ${
                      active
                        ? 'accent-ring accent-soft-bg'
                        : 'theme-surface hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{preset.title}</span>
                      {active ? <Check className="h-4 w-4" /> : null}
                    </div>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {preset.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </AccordionSection>

          {/* 3. Individual Modules */}
          <AccordionSection
            isOpen={openSections.modules}
            onToggle={() => toggleSection('modules')}
            icon={<Layers className="h-5 w-5" />}
            title={isSq ? 'Modulet Individuale' : 'Individual Modules'}
            subtitle={
              isSq
                ? 'Aktivizo ose çaktivizo funksionet një nga një'
                : 'Turn features on or off individually'
            }
            badge={`${enabledModulesCount}/${MODULE_LIST.length}`}
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MODULE_LIST.map((mod) => {
                const enabled = flags[mod.key];
                return (
                  <button
                    key={mod.key}
                    type="button"
                    onClick={() => toggleFlag(mod.key)}
                    className="theme-surface flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm transition hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                  >
                    <span className="pr-2 font-medium">
                      {isSq ? mod.sq : mod.en}
                    </span>
                    <span
                      className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                        enabled ? 'justify-end' : 'justify-start bg-zinc-300 dark:bg-zinc-700'
                      }`}
                      style={
                        enabled ? { backgroundColor: 'var(--accent-600)' } : undefined
                      }
                    >
                      <span className="h-5 w-5 rounded-full bg-white shadow transition-transform" />
                    </span>
                  </button>
                );
              })}
            </div>
          </AccordionSection>

          {/* 4. Regional, Currency, Tax & Custom Units */}
          <AccordionSection
            isOpen={openSections.regional}
            onToggle={() => toggleSection('regional')}
            icon={<Globe2 className="h-5 w-5" />}
            title={isSq ? 'Monedha, Data, TVSH & Njësitë' : 'Currency, Date, Tax & Units'}
            subtitle={`${settings.currency} • ${settings.dateFormat ?? 'DD/MM/YYYY'}`}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">
                    {isSq ? 'Monedha' : 'Currency'}
                  </label>
                  <select
                    value={settings.currency}
                    onChange={(e) =>
                      updateSettings({ currency: e.target.value as Currency })
                    }
                    className="theme-surface w-full rounded-xl border px-3 py-2 text-sm"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c} className="dark:bg-zinc-900">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-500">
                    {isSq ? 'Formati i Datës' : 'Date Format'}
                  </label>
                  <select
                    value={settings.dateFormat ?? 'DD/MM/YYYY'}
                    onChange={(e) =>
                      updateSettings({
                        dateFormat: e.target.value as DateFormatMode,
                      })
                    }
                    className="theme-surface w-full rounded-xl border px-3 py-2 text-sm"
                  >
                    <option value="DD/MM/YYYY" className="dark:bg-zinc-900">
                      DD/MM/YYYY
                    </option>
                    <option value="MM/DD/YYYY" className="dark:bg-zinc-900">
                      MM/DD/YYYY
                    </option>
                  </select>
                </div>
                {flags.enableDiscountsAndTax ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-500">
                      {isSq ? 'TVSH / Taksa (%)' : 'Tax Rate (%)'}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(settings.taxEnabled)}
                        onChange={(e) =>
                          updateSettings({ taxEnabled: e.target.checked })
                        }
                        className="h-4 w-4 accent-emerald-600"
                      />
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step={0.5}
                        value={settings.taxRate ?? 18}
                        onChange={(e) =>
                          updateSettings({
                            taxRate: Number(e.target.value) || 0,
                          })
                        }
                        className="theme-surface w-full rounded-xl border px-2.5 py-1.5 text-sm tabular-nums"
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Custom Units */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-500">
                  {isSq
                    ? 'Njësi të personalizuara (p.sh. shishe, kuti, tufë)'
                    : 'Custom Units (e.g. bottle, box, bunch)'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddUnit();
                      }
                    }}
                    placeholder={isSq ? 'Shto njësi...' : 'Add unit...'}
                    className="theme-surface flex-1 rounded-xl border px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddUnit}
                    className="btn-accent inline-flex cursor-pointer items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isSq ? 'Shto' : 'Add'}</span>
                  </button>
                </div>
                {(settings.customUnits ?? []).length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {(settings.customUnits ?? []).map((u) => (
                      <span
                        key={u}
                        className="theme-surface-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                      >
                        {u}
                        <button
                          type="button"
                          onClick={() => handleRemoveUnit(u)}
                          className="cursor-pointer text-zinc-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </AccordionSection>

          {/* 5. Backup & Restore */}
          <AccordionSection
            isOpen={openSections.backup}
            onToggle={() => toggleSection('backup')}
            icon={<Database className="h-5 w-5" />}
            title={isSq ? 'Backup & Restore Lokal' : 'Local Backup & Restore'}
            subtitle={
              isSq
                ? 'Eksporto ose rikthe të dhënat në JSON'
                : 'Export or restore your data in JSON'
            }
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  await downloadBackupJson();
                  toast.success(
                    isSq ? 'Backup JSON u shkarkua' : 'JSON backup downloaded',
                  );
                }}
                className="btn-accent inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                <Download className="h-4 w-4" />
                <span>{isSq ? 'Eksporto Backup (.json)' : 'Export Backup (.json)'}</span>
              </button>

              <select
                value={restoreMode}
                onChange={(e) =>
                  setRestoreMode(e.target.value as 'replace' | 'merge')
                }
                className="theme-surface rounded-xl border px-3 py-2.5 text-xs font-medium"
              >
                <option value="merge" className="dark:bg-zinc-900">
                  {isSq ? 'Bashko me ekzistueset' : 'Merge with existing'}
                </option>
                <option value="replace" className="dark:bg-zinc-900">
                  {isSq ? 'Zëvendëso gjithçka' : 'Replace everything'}
                </option>
              </select>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="theme-surface inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
              >
                <Upload className="h-4 w-4" />
                <span>{isSq ? 'Importo (.json)' : 'Import (.json)'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileImport}
                className="hidden"
              />
            </div>
          </AccordionSection>

          {/* 6. Privacy & Storage */}
          <AccordionSection
            isOpen={openSections.privacy}
            onToggle={() => toggleSection('privacy')}
            icon={<ShieldCheck className="h-5 w-5" />}
            title={isSq ? 'Privatësia & Hapësira Lokale' : 'Privacy & Local Storage'}
            subtitle={formatStorageBytes(storageStatus.usageBytes)}
          >
            <div className="space-y-2.5 text-xs">
              <div className="accent-soft-bg flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-semibold">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  {isSq
                    ? '100% Privatësi Lokale • Zero Tracking • Zero Reklama'
                    : '100% Local Privacy • Zero Tracking • Zero Ads'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 px-1 text-zinc-600 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <HardDrive className="h-3.5 w-3.5" />
                  {isSq ? 'Hapësira e përdorur:' : 'Storage used:'}{' '}
                  <strong>{formatStorageBytes(storageStatus.usageBytes)}</strong>
                </span>
                <span>
                  {isSq ? 'Mbrojtja e OS (Persist):' : 'Persistent Storage:'}{' '}
                  <strong>
                    {storageStatus.persisted
                      ? isSq
                        ? 'Aktive ✓'
                        : 'Active ✓'
                      : isSq
                        ? 'Standarde'
                        : 'Standard'}
                  </strong>
                </span>
              </div>
            </div>
          </AccordionSection>
        </div>
      </div>
    </div>
  );
}
