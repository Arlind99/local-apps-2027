export const appTranslations = {
  en: {
    appName: 'Time Tracker',

    // Tabs
    tabLog: 'Time Log',
    tabProjects: 'Projects',

    // Live Timer Bar
    timerPlaceholder: 'What are you working on?',
    noProject: 'No project',
    billableToggleTitle: 'Billable',
    nonBillable: 'Non-billable',
    startTimer: 'Start',
    stopTimer: 'Stop',
    manualEntry: 'Manual Entry',
    untitledEntry: 'Untitled work',

    // Summary Cards
    summaryTotalTime: 'Total Time',
    summaryBillableAmount: 'Billable Amount',
    summaryEntries: 'Entries',
    avgPerDay: 'avg {time}/day',

    // Filters & Actions
    rangeToday: 'Today',
    rangeWeek: 'This Week',
    rangeMonth: 'This Month',
    rangeAll: 'All Time',
    allProjects: 'All projects',
    searchPlaceholder: 'Search descriptions or projects...',
    exportCsv: 'Export CSV',
    currencyLabel: 'Currency',

    // Day headings
    today: 'Today',
    yesterday: 'Yesterday',

    // Entry actions
    continueTimer: 'Continue',
    editEntry: 'Edit entry',
    deleteEntry: 'Delete entry',
    emptyEntriesTitle: 'No time entries yet',
    emptyEntriesDescription:
      'Start the live timer above or add a manual entry to track your hours and earnings.',
    noFilteredEntries: 'No entries match your current filters.',

    // Projects tab
    newProject: 'New Project',
    filterActive: 'Active',
    filterArchived: 'Archived',
    perHourSuffix: '/h',
    billableDefault: 'Billable',
    nonBillableDefault: 'Non-billable',
    projectTrackedLabel: 'Tracked',
    projectEarnedLabel: 'Earned',
    projectEntriesCount: '{count} entries',
    projectEntriesSingle: '1 entry',
    archiveProject: 'Archive',
    restoreProject: 'Restore',
    emptyProjectsTitle: 'No projects yet',
    emptyProjectsDescription:
      'Create projects with clients and hourly rates to organize your time logs and calculate earnings automatically.',
    emptyArchivedProjectsTitle: 'No archived projects',
    emptyArchivedProjectsDescription:
      'Archived projects stay out of the quick timer dropdown while keeping all historical earnings intact.',

    // Project Modal
    createProjectTitle: 'New Project',
    editProjectTitle: 'Edit Project',
    fieldProjectName: 'Project name',
    fieldProjectNamePlaceholder: 'e.g. Website Redesign, Mobile App...',
    fieldClient: 'Client (optional)',
    fieldClientPlaceholder: 'e.g. Acme Corp',
    fieldColor: 'Color',
    fieldHourlyRate: 'Hourly rate ({currency})',
    fieldBillableDefault: 'Billable by default',
    validationProjectName: 'Please enter a project name.',
    validationRate: 'Hourly rate must be 0 or greater.',

    // Entry Modal
    createEntryTitle: 'Add Manual Entry',
    editEntryTitle: 'Edit Time Entry',
    fieldProject: 'Project',
    fieldDescription: 'Description',
    fieldDescriptionPlaceholder: 'What did you work on?',
    fieldDate: 'Date',
    fieldStartTime: 'Start time',
    fieldEndTime: 'End time',
    fieldBillable: 'Billable entry',
    fieldRateSnapshot: 'Hourly rate ({currency})',
    previewDuration: 'Duration',
    previewEarnings: 'Earnings',
    validationDate: 'Please select a valid date.',
    validationEndAfterStart: 'End time must be after start time.',

    // Delete Confirmations
    deleteEntryTitle: 'Delete Time Entry?',
    deleteEntryDescription:
      'Permanently delete "{name}" ({duration})? This cannot be undone.',
    deleteProjectTitle: 'Delete Project?',
    deleteProjectDescription:
      'Permanently delete project "{name}"? It currently has no time entries.',
    cannotDeleteProjectTitle: 'Project Has Entries',
    cannotDeleteProjectDescription:
      '"{name}" has {count} logged time entries. Archive it instead to keep your earnings history accurate, or delete those entries first.',

    // Toasts
    toastTimerStarted: 'Timer started.',
    toastTimerStopped: 'Logged {duration}.',
    toastTimerStoppedEarned: 'Logged {duration} ({amount}).',
    toastEntryAdded: 'Manual entry saved.',
    toastEntryUpdated: 'Entry updated.',
    toastEntryDeleted: 'Entry deleted.',
    toastProjectCreated: 'Created project "{name}".',
    toastProjectUpdated: 'Updated project "{name}".',
    toastProjectArchived: 'Archived "{name}".',
    toastProjectRestored: 'Restored "{name}".',
    toastProjectDeleted: 'Deleted "{name}".',
    toastCsvExported: 'Exported {count} entries to CSV.',
    toastCsvEmpty: 'No entries to export.',
    toastError: 'Something went wrong. Please try again.',

    colors: {
      emerald: 'Emerald',
      sky: 'Sky',
      violet: 'Violet',
      amber: 'Amber',
      rose: 'Rose',
      teal: 'Teal',
    },

    csv: {
      date: 'Date',
      project: 'Project',
      client: 'Client',
      description: 'Description',
      startTime: 'Start Time',
      endTime: 'End Time',
      durationHms: 'Duration (HH:MM:SS)',
      durationHours: 'Duration (Hours)',
      billable: 'Billable',
      hourlyRate: 'Hourly Rate',
      currency: 'Currency',
      earnings: 'Earnings',
      yes: 'Yes',
      no: 'No',
      noProject: 'No project',
    },
  },
  sq: {
    appName: 'Time Tracker',

    // Tabs
    tabLog: 'Regjistri i Kohës',
    tabProjects: 'Projektet',

    // Live Timer Bar
    timerPlaceholder: 'Mbi çfarë po punoni?',
    noProject: 'Pa projekt',
    billableToggleTitle: 'E faturueshme',
    nonBillable: 'Jo e faturueshme',
    startTimer: 'Fillo',
    stopTimer: 'Ndalo',
    manualEntry: 'Shtim Manual',
    untitledEntry: 'Punë pa titull',

    // Summary Cards
    summaryTotalTime: 'Koha Totale',
    summaryBillableAmount: 'Shuma e Faturueshme',
    summaryEntries: 'Regjistrime',
    avgPerDay: 'mes. {time}/ditë',

    // Filters & Actions
    rangeToday: 'Sot',
    rangeWeek: 'Këtë Javë',
    rangeMonth: 'Këtë Muaj',
    rangeAll: 'Gjithë Kohën',
    allProjects: 'Të gjitha projektet',
    searchPlaceholder: 'Kërko përshkrime ose projekte...',
    exportCsv: 'Eksporto CSV',
    currencyLabel: 'Monedha',

    // Day headings
    today: 'Sot',
    yesterday: 'Dje',

    // Entry actions
    continueTimer: 'Vazhdo',
    editEntry: 'Ndrysho regjistrimin',
    deleteEntry: 'Fshi regjistrimin',
    emptyEntriesTitle: 'Ende nuk ka regjistrime kohe',
    emptyEntriesDescription:
      'Nisni kohëmatësin më sipër ose shtoni një regjistrim manual për të ndjekur orët dhe fitimet.',
    noFilteredEntries: 'Asnjë regjistrim nuk përputhet me filtrat aktualë.',

    // Projects tab
    newProject: 'Projekt i Ri',
    filterActive: 'Aktive',
    filterArchived: 'Arkivuara',
    perHourSuffix: '/orë',
    billableDefault: 'E faturueshme',
    nonBillableDefault: 'Jo e faturueshme',
    projectTrackedLabel: 'Orë',
    projectEarnedLabel: 'Fituar',
    projectEntriesCount: '{count} regjistrime',
    projectEntriesSingle: '1 regjistrim',
    archiveProject: 'Arkivo',
    restoreProject: 'Rikthe',
    emptyProjectsTitle: 'Ende nuk ka projekte',
    emptyProjectsDescription:
      'Krijoni projekte me klientë dhe tarifa orare për të organizuar kohën dhe llogaritur fitimet automatikisht.',
    emptyArchivedProjectsTitle: 'Nuk ka projekte të arkivuara',
    emptyArchivedProjectsDescription:
      'Projektet e arkivuara hiqen nga lista e shpejtë duke ruajtur gjithë historikun e fitimeve.',

    // Project Modal
    createProjectTitle: 'Projekt i Ri',
    editProjectTitle: 'Ndrysho Projektin',
    fieldProjectName: 'Emri i projektit',
    fieldProjectNamePlaceholder: 'p.sh. Dizajni i uebsajtit, Aplikacion...',
    fieldClient: 'Klienti (opsionale)',
    fieldClientPlaceholder: 'p.sh. Kompania X',
    fieldColor: 'Ngjyra',
    fieldHourlyRate: 'Tarifa për orë ({currency})',
    fieldBillableDefault: 'E faturueshme si parazgjedhje',
    validationProjectName: 'Ju lutem shkruani emrin e projektit.',
    validationRate: 'Tarifa për orë duhet të jetë 0 ose më shumë.',

    // Entry Modal
    createEntryTitle: 'Shto Regjistrim Manual',
    editEntryTitle: 'Ndrysho Regjistrimin',
    fieldProject: 'Projekti',
    fieldDescription: 'Përshkrimi',
    fieldDescriptionPlaceholder: 'Mbi çfarë punuat?',
    fieldDate: 'Data',
    fieldStartTime: 'Ora e fillimit',
    fieldEndTime: 'Ora e mbarimit',
    fieldBillable: 'Regjistrim i faturueshëm',
    fieldRateSnapshot: 'Tarifa për orë ({currency})',
    previewDuration: 'Kohëzgjatja',
    previewEarnings: 'Fitimi',
    validationDate: 'Ju lutem zgjidhni një datë të vlefshme.',
    validationEndAfterStart: 'Ora e mbarimit duhet të jetë pas fillimit.',

    // Delete Confirmations
    deleteEntryTitle: 'Të fshihet regjistrimi?',
    deleteEntryDescription:
      'Të fshihet përgjithmonë "{name}" ({duration})? Ky veprim nuk mund të kthehet.',
    deleteProjectTitle: 'Të fshihet projekti?',
    deleteProjectDescription:
      'Të fshihet përgjithmonë projekti "{name}"? Aktualisht nuk ka regjistrime kohe.',
    cannotDeleteProjectTitle: 'Projekti ka Regjistrime',
    cannotDeleteProjectDescription:
      '"{name}" ka {count} regjistrime kohe. Arkivojeni për të ruajtur historikun e fitimeve, ose fshini fillimisht regjistrimet e tij.',

    // Toasts
    toastTimerStarted: 'Kohëmatësi u nis.',
    toastTimerStopped: 'U regjistrua {duration}.',
    toastTimerStoppedEarned: 'U regjistrua {duration} ({amount}).',
    toastEntryAdded: 'Regjistrimi manual u ruajt.',
    toastEntryUpdated: 'Regjistrimi u përditësua.',
    toastEntryDeleted: 'Regjistrimi u fshi.',
    toastProjectCreated: 'U krijua projekti "{name}".',
    toastProjectUpdated: 'U përditësua projekti "{name}".',
    toastProjectArchived: '"{name}" u arkivua.',
    toastProjectRestored: '"{name}" u rikthye.',
    toastProjectDeleted: '"{name}" u fshi.',
    toastCsvExported: 'U eksportuan {count} regjistrime në CSV.',
    toastCsvEmpty: 'Nuk ka regjistrime për eksport.',
    toastError: 'Diçka shkoi keq. Provoni përsëri.',

    colors: {
      emerald: 'Smerald',
      sky: 'Qiell',
      violet: 'Vjollcë',
      amber: 'Qelibar',
      rose: 'Trëndafil',
      teal: 'Deti',
    },

    csv: {
      date: 'Data',
      project: 'Projekti',
      client: 'Klienti',
      description: 'Përshkrimi',
      startTime: 'Fillimi',
      endTime: 'Mbarimi',
      durationHms: 'Kohëzgjatja (HH:MM:SS)',
      durationHours: 'Kohëzgjatja (Orë)',
      billable: 'E faturueshme',
      hourlyRate: 'Tarifa Orare',
      currency: 'Monedha',
      earnings: 'Fitimi',
      yes: 'Po',
      no: 'Jo',
      noProject: 'Pa projekt',
    },
  },
} as const;
