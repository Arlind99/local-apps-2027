export const appTranslations = {
  en: {
    appName: 'Habit Tracker',

    // Summary Strip
    summaryDoneToday: 'Done Today',
    summaryBestStreak: 'Best Active Streak',
    summaryConsistency: '30-Day Consistency',
    daysUnit: '{count}d',
    daySingular: '1 day',
    daysPlural: '{count} days',
    ofActive: 'of active habits',

    // Overall Heatmap
    overallHeatmapTitle: 'Overall Consistency',
    overallHeatmapSubtitle: 'Last {weeks} weeks across active habits',
    overallHeatmapShow: 'Show',
    overallHeatmapHide: 'Hide',
    heatmapLess: 'Less',
    heatmapMore: 'More',
    heatmapTooltipOverall: '{date}: {done} / {total} completed',
    heatmapTooltipTapHint: 'Tap a square to inspect day details.',
    heatmapToggleHint: 'Tap any day square to check in or undo.',
    heatmapDayDone: 'Completed',
    heatmapDayMissed: 'Not completed',
    todayLabel: 'Today',

    // Controls & Filters
    filterActive: 'Active',
    filterArchived: 'Archived',
    addHabit: 'Add Habit',

    // Habit Card
    markDoneToday: 'Mark done today',
    doneToday: 'Done today',
    statCurrent: 'Current',
    statBest: 'Best',
    statTotal: 'Total',
    statRate: '30d',
    dailyLabel: 'Daily',
    perWeekLabel: '{count}× / week',
    actionEdit: 'Edit',
    actionArchive: 'Archive',
    actionRestore: 'Restore',
    actionDelete: 'Delete',

    // Empty States
    emptyActiveTitle: 'No habits yet',
    emptyActiveDescription:
      'Add your first daily habit to start building streaks and filling your heatmap grid.',
    emptyArchivedTitle: 'No archived habits',
    emptyArchivedDescription:
      'Habits you pause or archive will appear here with their full history intact.',

    // Add / Edit Modal
    createHabitTitle: 'New Habit',
    editHabitTitle: 'Edit Habit',
    fieldName: 'Habit name',
    fieldNamePlaceholder: 'e.g. Read 20 pages, Drink water, Stretch...',
    fieldColor: 'Color',
    fieldIcon: 'Icon',
    fieldTargetPerWeek: 'Target days per week',
    fieldNotes: 'Notes (optional)',
    fieldNotesPlaceholder: 'Cue, time of day, or quick reminder...',
    validationName: 'Please enter a habit name.',
    validationTarget: 'Target must be between 1 and 7 days per week.',

    // Delete Modal
    deleteHabitTitle: 'Delete Habit?',
    deleteHabitDescription:
      'Permanently delete "{name}" and all of its check-in history? This cannot be undone.',
    deleteHabitConfirm: 'Delete Habit',

    // Toasts
    toastCreated: 'Created "{name}".',
    toastUpdated: 'Updated "{name}".',
    toastArchived: 'Archived "{name}".',
    toastRestored: 'Restored "{name}" to Active.',
    toastDeleted: 'Deleted "{name}".',
    toastError: 'Something went wrong. Please try again.',

    weekdaysShort: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    colors: {
      emerald: 'Emerald',
      sky: 'Sky',
      violet: 'Violet',
      amber: 'Amber',
      rose: 'Rose',
      teal: 'Teal',
    },
  },
  sq: {
    appName: 'Habit Tracker',

    // Summary Strip
    summaryDoneToday: 'Përfunduar Sot',
    summaryBestStreak: 'Seria më e Mirë',
    summaryConsistency: 'Konsistenca 30-Ditore',
    daysUnit: '{count}d',
    daySingular: '1 ditë',
    daysPlural: '{count} ditë',
    ofActive: 'nga zakonet aktive',

    // Overall Heatmap
    overallHeatmapTitle: 'Konsistenca e Përgjithshme',
    overallHeatmapSubtitle: '{weeks} javët e fundit për zakonet aktive',
    overallHeatmapShow: 'Shfaq',
    overallHeatmapHide: 'Fshih',
    heatmapLess: 'Më pak',
    heatmapMore: 'Më shumë',
    heatmapTooltipOverall: '{date}: {done} / {total} të përfunduara',
    heatmapTooltipTapHint: 'Prekni një katror për të parë detajet e ditës.',
    heatmapToggleHint: 'Prekni çdo ditë për ta shënuar ose hequr.',
    heatmapDayDone: 'Përfunduar',
    heatmapDayMissed: 'E papërfunduar',
    todayLabel: 'Sot',

    // Controls & Filters
    filterActive: 'Aktive',
    filterArchived: 'Arkivuara',
    addHabit: 'Shto Zakon',

    // Habit Card
    markDoneToday: 'Shëno sot',
    doneToday: 'E kryer sot',
    statCurrent: 'Tani',
    statBest: 'Më e mira',
    statTotal: 'Gjithsej',
    statRate: '30d',
    dailyLabel: 'Çdo ditë',
    perWeekLabel: '{count}× / javë',
    actionEdit: 'Ndrysho',
    actionArchive: 'Arkivo',
    actionRestore: 'Rikthe',
    actionDelete: 'Fshi',

    // Empty States
    emptyActiveTitle: 'Ende nuk ka zakone',
    emptyActiveDescription:
      'Shtoni zakonin tuaj të parë për të ndërtuar seri dhe për të mbushur grafikun ditor.',
    emptyArchivedTitle: 'Nuk ka zakone të arkivuara',
    emptyArchivedDescription:
      'Zakonet që i pausoni ose arkivoni do të shfaqen këtu me gjithë historikun e tyre.',

    // Add / Edit Modal
    createHabitTitle: 'Zakon i Ri',
    editHabitTitle: 'Ndrysho Zakonin',
    fieldName: 'Emri i zakonit',
    fieldNamePlaceholder: 'p.sh. Lexo 20 faqe, Pi ujë, Ecje...',
    fieldColor: 'Ngjyra',
    fieldIcon: 'Ikona',
    fieldTargetPerWeek: 'Synimi i ditëve në javë',
    fieldNotes: 'Shënime (opsionale)',
    fieldNotesPlaceholder: 'Koha e ditës ose një kujtesë e shkurtër...',
    validationName: 'Ju lutem shkruani emrin e zakonit.',
    validationTarget: 'Synimi duhet të jetë nga 1 deri në 7 ditë në javë.',

    // Delete Modal
    deleteHabitTitle: 'Të fshihet zakoni?',
    deleteHabitDescription:
      'Të fshihet përgjithmonë "{name}" dhe gjithë historiku i shënimeve? Ky veprim nuk mund të kthehet.',
    deleteHabitConfirm: 'Fshi Zakonin',

    // Toasts
    toastCreated: '"{name}" u krijua.',
    toastUpdated: '"{name}" u përditësua.',
    toastArchived: '"{name}" u arkivua.',
    toastRestored: '"{name}" u rikthye te Aktive.',
    toastDeleted: '"{name}" u fshi.',
    toastError: 'Diçka shkoi keq. Provoni përsëri.',

    weekdaysShort: ['H', 'M', 'M', 'E', 'P', 'S', 'D'],
    colors: {
      emerald: 'Smerald',
      sky: 'Qiell',
      violet: 'Vjollcë',
      amber: 'Qelibar',
      rose: 'Trëndafil',
      teal: 'Deti',
    },
  },
} as const;
