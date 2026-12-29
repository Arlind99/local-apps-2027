import { useLiveQuery } from 'dexie-react-hooks';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_SETTINGS,
  DEFAULT_STANDARD_FLAGS,
  PRESET_FLAGS,
  SETTINGS_ID,
  db,
  ensureDatabaseSeeded,
  type AccentColor,
  type FeatureFlags,
  type FeaturePreset,
  type FontScale,
  type GrocerySettings,
  type ThemeMode,
} from '../../db';
import {
  requestPersistentStorage,
  type StorageStatus,
} from '../../shared/utils/storagePersistence';

interface FeatureContextValue {
  settings: GrocerySettings;
  flags: FeatureFlags;
  storageStatus: StorageStatus;
  ready: boolean;
  updateSettings: (patch: Partial<GrocerySettings>) => Promise<void>;
  toggleFlag: (key: keyof Omit<FeatureFlags, 'preset'>) => Promise<void>;
  applyPreset: (preset: Exclude<FeaturePreset, 'custom'>) => Promise<void>;
  refreshStorageStatus: () => Promise<void>;
}

const FeatureContext = createContext<FeatureContextValue | null>(null);

function applyAppearanceToDom(
  theme: ThemeMode | 'amoled',
  accent: AccentColor,
  fontScale: FontScale,
) {
  const root = document.documentElement;
  const normalizedTheme: ThemeMode = theme === 'amoled' ? 'dark' : theme;
  root.dataset.accent = accent;
  root.dataset.fontScale = fontScale;

  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  const resolvedDark =
    normalizedTheme === 'dark' ||
    (normalizedTheme === 'system' && prefersDark);

  root.classList.toggle('dark', resolvedDark);
  root.classList.remove('amoled');
}

export function FeatureProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>({
    persisted: false,
    supported: false,
    usageBytes: 0,
    quotaBytes: 0,
  });

  const refreshStorageStatus = useCallback(async () => {
    const status = await requestPersistentStorage();
    setStorageStatus(status);
  }, []);

  useEffect(() => {
    let active = true;
    ensureDatabaseSeeded().then(() => {
      if (active) setReady(true);
    });
    requestPersistentStorage().then((status) => {
      if (active) setStorageStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const rawSettings = useLiveQuery(() => db.settings.get(SETTINGS_ID), []);

  const settings = useMemo<GrocerySettings>(
    () => ({
      ...DEFAULT_SETTINGS,
      ...rawSettings,
      featureFlags: {
        ...DEFAULT_STANDARD_FLAGS,
        ...rawSettings?.featureFlags,
      },
      visibleFields: {
        ...DEFAULT_SETTINGS.visibleFields!,
        ...rawSettings?.visibleFields,
      },
    }),
    [rawSettings],
  );

  const flags = settings.featureFlags ?? DEFAULT_STANDARD_FLAGS;

  useEffect(() => {
    const rawTheme = settings.theme as ThemeMode | 'amoled' | undefined;
    const activeTheme: ThemeMode =
      rawTheme === 'amoled' ? 'dark' : (rawTheme ?? 'system');
    const activeAccent = settings.accentColor ?? 'emerald';
    const activeFontScale = settings.fontScale ?? 'normal';

    applyAppearanceToDom(activeTheme, activeAccent, activeFontScale);

    if (activeTheme !== 'system' || typeof window === 'undefined') {
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      applyAppearanceToDom('system', activeAccent, activeFontScale);
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [settings.theme, settings.accentColor, settings.fontScale]);

  const updateSettings = useCallback(async (patch: Partial<GrocerySettings>) => {
    const existing = await db.settings.get(SETTINGS_ID);
    await db.settings.put({
      ...DEFAULT_SETTINGS,
      ...existing,
      ...patch,
      id: SETTINGS_ID,
    });
  }, []);

  const toggleFlag = useCallback(
    async (key: keyof Omit<FeatureFlags, 'preset'>) => {
      const next: FeatureFlags = {
        ...flags,
        [key]: !flags[key],
        preset: 'custom',
      };
      await updateSettings({ featureFlags: next });
    },
    [flags, updateSettings],
  );

  const applyPreset = useCallback(
    async (preset: Exclude<FeaturePreset, 'custom'>) => {
      await updateSettings({ featureFlags: { ...PRESET_FLAGS[preset] } });
    },
    [updateSettings],
  );

  const value = useMemo<FeatureContextValue>(
    () => ({
      settings,
      flags,
      storageStatus,
      ready,
      updateSettings,
      toggleFlag,
      applyPreset,
      refreshStorageStatus,
    }),
    [
      settings,
      flags,
      storageStatus,
      ready,
      updateSettings,
      toggleFlag,
      applyPreset,
      refreshStorageStatus,
    ],
  );

  return (
    <FeatureContext.Provider value={value}>{children}</FeatureContext.Provider>
  );
}

export function useFeatures(): FeatureContextValue {
  const ctx = useContext(FeatureContext);
  if (!ctx) {
    throw new Error('useFeatures must be used inside FeatureProvider');
  }
  return ctx;
}
