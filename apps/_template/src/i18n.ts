export const appTranslations = {
  en: {
    appName: '__APP_NAME__',
    subtitle: 'Local-first starter workspace ready for offline PWA development.',
    demoTitle: 'Local Dexie Database',
    demoDescription:
      'Add or remove sample items below. Use Export and Import in the header to back up or restore this database as JSON.',
    inputPlaceholder: 'Enter a sample item...',
    emptyState: 'No items saved yet. Add one above to test local persistence.',
    itemCount: '{count} stored locally',
    itemAdded: 'Item saved locally.',
    itemDeleted: 'Item deleted.',
    featuresTitle: 'Starter Kit Checks',
    featureI18n: 'EN / SQ language switch (shared across apps)',
    featureTheme: 'Dark / Light mode toggle (persisted)',
    featureDexie: 'IndexedDB persistence with Dexie + live queries',
    featureBackup: 'Atomic JSON Export / Import backup bar',
    featureDonate: 'Centralized Donate modal with one-click copy',
  },
  sq: {
    appName: '__APP_NAME__',
    subtitle: 'Aplikacion fillestar lokal, gati për zhvillim PWA jashtë linje.',
    demoTitle: 'Baza e të Dhënave Lokale (Dexie)',
    demoDescription:
      'Shtoni ose fshini elemente shembull më poshtë. Përdorni Eksporto dhe Importo në kokën e faqes për kopje rezervë ose rikthim si JSON.',
    inputPlaceholder: 'Shkruani një element shembull...',
    emptyState:
      'Nuk ka ende elemente të ruajtura. Shtoni një më sipër për të testuar ruajtjen lokale.',
    itemCount: '{count} të ruajtura lokalisht',
    itemAdded: 'Elementi u ruajt lokalisht.',
    itemDeleted: 'Elementi u fshi.',
    featuresTitle: 'Funksionet e Starter Kit',
    featureI18n: 'Ndryshimi i gjuhës EN / SQ (i përbashkët për aplikacionet)',
    featureTheme: 'Tema e errët / e çelët (e ruajtur)',
    featureDexie: 'Ruajtje në IndexedDB me Dexie + pyetësorë të drejtpërdrejtë',
    featureBackup: 'Eksport / Import atomik JSON i kopjeve rezervë',
    featureDonate: 'Dritare donacionesh e centralizuar me kopjim me një klik',
  },
} as const;
