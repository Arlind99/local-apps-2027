import { useLanguage } from '@local-apps/ui';
import {
  Check,
  Database,
  Download,
  HardDrive,
  Palette,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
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

const ACCENT_OPTIONS: { id: AccentColor; label: string; hex: string }[] = [
  { id: 'emerald', label: 'Emerald', hex: '#059669' },
  { id: 'blue', label: 'Ocean', hex: '#0284C7' },
  { id: 'indigo', label: 'Indigo', hex: '#4F46E5' },
  { id: 'amber', label: 'Amber', hex: '#D97706' },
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = validateBackupPayload(JSON.parse(text));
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-bold">
              {isSq ? 'Qendra e Personalizimit & Moduleve' : 'Modular Settings Center'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isSq ? 'Mbyll' : 'Close'}
            className="rounded-xl p-2 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Presets (REQ-12) */}
          <section>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-200">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              {isSq ? 'Profilet e Gatshme (1-Klikim)' : 'Quick Presets (1-Click)'}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'minimalist',
                    title: isSq ? 'Minimalist' : 'Minimalist',
                    desc: isSq ? 'Pa çmime, ultra e thjeshtë' : 'No prices, ultra clean',
                  },
                  {
                    id: 'standard',
                    title: isSq ? 'Standard' : 'Standard',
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
                    className={`rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500'
                        : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{preset.title}</span>
                      {active && <Check className="h-4 w-4 text-emerald-500" />}
                    </div>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {preset.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Module Toggles (REQ-11) */}
          <section>
            <h3 className="mb-2 text-sm font-semibold text-zinc-700 dark:text-zinc-200">
              {isSq ? 'Modulet Individuale (On / Off)' : 'Individual Modules (On / Off)'}
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MODULE_LIST.map((mod) => {
                const enabled = flags[mod.key];
                return (
                  <button
                    key={mod.key}
                    type="button"
                    onClick={() => toggleFlag(mod.key)}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 px-3 py-2.5 text-left text-sm transition hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                  >
                    <span className="pr-2 font-medium">
                      {isSq ? mod.sq : mod.en}
                    </span>
                    <span
                      className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                        enabled
                          ? 'bg-emerald-600 justify-end'
                          : 'bg-zinc-300 dark:bg-zinc-700 justify-start'
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full bg-white shadow" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Appearance: Theme, Accent, Font Scale (REQ-34, REQ-55) */}
          <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <Palette className="h-4 w-4 text-emerald-500" />
              {isSq ? 'Pamja, Tema AMOLED & Aksesueshmëria' : 'Appearance, AMOLED & Accessibility'}
            </h3>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { id: 'light', label: 'Light' },
                  { id: 'dark', label: 'Dark' },
                  { id: 'amoled', label: 'AMOLED' },
                  { id: 'system', label: isSq ? 'Sistemi' : 'System' },
                ] as { id: ThemeMode; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateSettings({ theme: t.id })}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                    (settings.theme ?? 'system') === t.id
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-zinc-500">
                  {isSq ? 'Akcenti:' : 'Accent:'}
                </span>
                {ACCENT_OPTIONS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => updateSettings({ accentColor: a.id })}
                    title={a.label}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      (settings.accentColor ?? 'emerald') === a.id
                        ? 'scale-110 border-zinc-900 dark:border-white'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: a.hex }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Type className="h-4 w-4 text-zinc-500" />
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      fontScale:
                        settings.fontScale === 'large' ? 'normal' : 'large',
                    })
                  }
                  className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-semibold dark:border-zinc-800"
                >
                  {settings.fontScale === 'large'
                    ? isSq
                      ? 'Teksti: I madh'
                      : 'Text: Large'
                    : isSq
                      ? 'Teksti: Normal'
                      : 'Text: Normal'}
                </button>
              </div>
            </div>
          </section>

          {/* Regional, Currency, Tax & Custom Units (REQ-13, REQ-28, REQ-30) */}
          <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <h3 className="text-sm font-semibold">
              {isSq ? 'Monedha, Data, TVSH & Njësitë' : 'Currency, Date, Tax & Units'}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-500">
                  {isSq ? 'Monedha' : 'Currency'}
                </label>
                <select
                  value={settings.currency}
                  onChange={(e) =>
                    updateSettings({ currency: e.target.value as Currency })
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-800"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c} className="dark:bg-zinc-900">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-500">
                  {isSq ? 'Formati i Datës' : 'Date Format'}
                </label>
                <select
                  value={settings.dateFormat ?? 'DD/MM/YYYY'}
                  onChange={(e) =>
                    updateSettings({
                      dateFormat: e.target.value as DateFormatMode,
                    })
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-800"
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
                  <label className="mb-1 block text-xs text-zinc-500">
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
                        updateSettings({ taxRate: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded-xl border border-zinc-200 bg-transparent px-2.5 py-1.5 text-sm tabular-nums dark:border-zinc-800"
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {/* Custom Units */}
            <div className="pt-2">
              <label className="mb-1.5 block text-xs text-zinc-500">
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
                  className="flex-1 rounded-xl border border-zinc-200 bg-transparent px-3 py-1.5 text-sm dark:border-zinc-800"
                />
                <button
                  type="button"
                  onClick={handleAddUnit}
                  className="btn-accent inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isSq ? 'Shto' : 'Add'}</span>
                </button>
              </div>
              {(settings.customUnits ?? []).length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(settings.customUnits ?? []).map((u) => (
                    <span
                      key={u}
                      className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium dark:bg-zinc-800"
                    >
                      {u}
                      <button
                        type="button"
                        onClick={() => handleRemoveUnit(u)}
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </section>

          {/* Backup & Restore (REQ-10) */}
          <section className="space-y-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <Database className="h-4 w-4 text-emerald-500" />
              {isSq ? 'Backup & Restore Lokal (JSON)' : 'Local Backup & Restore (JSON)'}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await downloadBackupJson();
                  toast.success(
                    isSq ? 'Backup JSON u shkarkua' : 'JSON backup downloaded',
                  );
                }}
                className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                <Download className="h-4 w-4" />
                <span>{isSq ? 'Eksporto Backup (.json)' : 'Export Backup (.json)'}</span>
              </button>

              <select
                value={restoreMode}
                onChange={(e) =>
                  setRestoreMode(e.target.value as 'replace' | 'merge')
                }
                className="rounded-xl border border-zinc-200 bg-transparent px-2.5 py-2 text-xs dark:border-zinc-800"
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 px-3.5 py-2 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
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
          </section>

          {/* Trust Badge & Storage Transparency (REQ-52, REQ-53) */}
          <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs">
            <div className="mb-1.5 flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              <span>
                {isSq
                  ? '100% Privatësi Lokale • Zero Tracking • Zero Reklama'
                  : '100% Local Privacy • Zero Tracking • Zero Ads'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-zinc-600 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1 tabular-nums">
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
          </section>
        </div>
      </div>
    </div>
  );
}
