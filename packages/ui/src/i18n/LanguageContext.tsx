import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Language = 'en' | 'sq';

export const LANGUAGE_STORAGE_KEY = 'local-apps-lang';

export const commonTranslations = {
  en: {
    save: 'Save',
    delete: 'Delete',
    cancel: 'Cancel',
    export: 'Export',
    import: 'Import',
    confirm: 'Confirm',
    close: 'Close',
    add: 'Add',
    edit: 'Edit',
    exportJson: 'Export JSON',
    importJson: 'Import JSON',
    exporting: 'Exporting...',
    importing: 'Importing...',
    support: 'Support',
    donate: 'Donate',
    darkMode: 'Dark mode',
    lightMode: 'Light mode',
    toggleTheme: 'Toggle theme',
    toggleLanguage: 'Switch language',
    backToHub: 'All apps',
    privacyNotice:
      'All data is stored locally on your device. Use Export to create a backup.',
    importWarningTitle: 'Overwrite Local Data?',
    importWarningDescription:
      'Importing a backup file will replace all existing data currently stored for this app on this device. This action cannot be undone.',
    chooseJsonFile: 'Choose JSON File',
    exportSuccess: 'Backup exported successfully.',
    exportError: 'Failed to export backup.',
    importSuccess: 'Backup restored ({count} rows imported).',
    importError: 'Failed to import backup.',
    donateTitle: 'Support This Project',
    donateDescription:
      'These local-first tools are free, private, and run entirely on your device. If you find them useful, consider supporting development.',
    buyMeACoffee: 'Buy Me a Coffee',
    kofi: 'Support on Ko-fi',
    cryptoHeading: 'Crypto Addresses',
    copyAddress: 'Copy address',
    copiedAddress: '{label} address copied to clipboard.',
    copyFailed: 'Could not copy address to clipboard.',
  },
  sq: {
    save: 'Ruaj',
    delete: 'Fshi',
    cancel: 'Anulo',
    export: 'Eksporto',
    import: 'Importo',
    confirm: 'Konfirmo',
    close: 'Mbyll',
    add: 'Shto',
    edit: 'Ndrysho',
    exportJson: 'Eksporto JSON',
    importJson: 'Importo JSON',
    exporting: 'Duke eksportuar...',
    importing: 'Duke importuar...',
    support: 'Mbështet',
    donate: 'Dhuro',
    darkMode: 'Modaliteti i errët',
    lightMode: 'Modaliteti i çelët',
    toggleTheme: 'Ndrysho temën',
    toggleLanguage: 'Ndrysho gjuhën',
    backToHub: 'Të gjitha',
    privacyNotice:
      'Të gjitha të dhënat ruhen lokalisht në pajisjen tuaj. Përdorni Eksporto për të krijuar një kopje rezervë.',
    importWarningTitle: 'Të mbishkruhen të dhënat lokale?',
    importWarningDescription:
      'Importimi i një kopjeje rezervë do të zëvendësojë të gjitha të dhënat ekzistuese të ruajtura për këtë aplikacion në këtë pajisje. Ky veprim nuk mund të zhbëhet.',
    chooseJsonFile: 'Zgjidh skedarin JSON',
    exportSuccess: 'Kopja rezervë u eksportua me sukses.',
    exportError: 'Eksportimi i kopjes rezervë dështoi.',
    importSuccess: 'Kopja rezervë u rikthye ({count} rreshta u importuan).',
    importError: 'Importimi i kopjes rezervë dështoi.',
    donateTitle: 'Mbështet këtë projekt',
    donateDescription:
      'Këto mjete lokale janë falas, private dhe punojnë plotësisht në pajisjen tuaj. Nëse ju duken të dobishme, mund të mbështesni zhvillimin e tyre.',
    buyMeACoffee: 'Më bli një kafe',
    kofi: 'Mbështet në Ko-fi',
    cryptoHeading: 'Adresat Kripto',
    copyAddress: 'Kopjo adresën',
    copiedAddress: 'Adresa {label} u kopjua.',
    copyFailed: 'Kopjimi i adresës dështoi.',
  },
} as const;

export type CommonTranslations = {
  [K in keyof (typeof commonTranslations)['en']]: string;
};

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en';
  }

  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === 'en' || stored === 'sq') {
      return stored;
    }
  } catch {
    // Ignore storage access errors (e.g., private browsing restrictions)
  }

  const browserLang = window.navigator.language?.toLowerCase() ?? '';
  return browserLang.startsWith('sq') ? 'sq' : 'en';
}

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: CommonTranslations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'sq' : 'en'));
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t: commonTranslations[language],
    }),
    [language, setLanguage, toggleLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider.');
  }
  return context;
}

type WidenLiterals<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends boolean
      ? boolean
      : T extends (...args: infer A) => infer R
        ? (...args: A) => R
        : T extends readonly unknown[]
          ? { [K in keyof T]: WidenLiterals<T[K]> }
          : T extends object
            ? { [K in keyof T]: WidenLiterals<T[K]> }
            : T;

export function useAppTranslations<T>(dict: {
  readonly en: T;
  readonly sq: WidenLiterals<T>;
}): WidenLiterals<T> {
  const { language } = useLanguage();
  return (language === 'en' ? dict.en : dict.sq) as WidenLiterals<T>;
}
