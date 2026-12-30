export const appTranslations = {
  en: {
    appName: 'Focus Timer',

    // Modes
    modes: {
      focus: 'Focus',
      shortBreak: 'Short Break',
      longBreak: 'Long Break',
    },

    // Timer Card
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    reset: 'Reset',
    skip: 'Skip',
    settings: 'Settings',
    focusingOn: 'Focusing on',
    noActiveTask: 'No task selected — pick one below',
    cycleProgress: 'Session {current} of {total} before long break',
    clearActiveTask: 'Clear active task',

    // Daily Tasks
    tasksTitle: 'Daily Tasks',
    taskPlaceholder: 'What are you focusing on?',
    estShort: 'est.',
    addTask: 'Add',
    decreaseEstimate: 'Decrease estimate',
    increaseEstimate: 'Increase estimate',
    decreaseCompleted: 'Decrease completed',
    increaseCompleted: 'Increase completed',
    hideCompleted: 'Hide completed',
    showCompleted: 'Show completed',
    clearCompleted: 'Clear completed',
    activeBadge: 'Active',
    emptyTasksTitle: 'No focus tasks yet',
    emptyTasksDescription:
      'Add tasks above, tap one to pair it with the timer, and track your Pomodoro progress.',
    editTaskTitle: 'Edit Task',
    fieldTaskTitle: 'Task title',
    fieldEstimatedPomodoros: 'Estimated Pomodoros',
    fieldCompletedPomodoros: 'Completed Pomodoros',
    deleteTaskTitle: 'Delete Task?',
    deleteTaskDescription:
      'Remove "{title}" from your task list? Completed focus sessions stay in your history.',
    validationTaskTitle: 'Please enter a task title.',
    validationPomodoros: 'Must be at least 1.',

    // Weekly Stats & Chart
    statsFocusedToday: 'Focused Today',
    statsSessionsToday: 'Sessions Today',
    statsThisWeek: 'This Week',
    chartTitle: 'Weekly Focus',
    chartSubtitle: 'Last 7 days (focus time)',
    chartTotalLabel: '{time} total',
    chartTooltip: '{day} ({date}): {time} · {sessions} session(s)',
    todayLabel: 'Today',
    sessionSingular: '1 session',
    sessionPlural: '{count} sessions',
    weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],

    // History
    historyTitle: 'Recent Sessions',
    historyShow: 'Show',
    historyHide: 'Hide',
    historyEmpty: 'Completed focus sessions will appear here.',
    historyUnlinked: 'General focus',
    historyDurationMin: '{min} min',
    deleteSessionTitle: 'Delete Session?',
    deleteSessionDescription:
      'Remove this {min}-minute focus session from your history?',

    // Settings Modal
    settingsTitle: 'Timer Settings',
    fieldFocusMinutes: 'Focus (minutes)',
    fieldShortBreakMinutes: 'Short break (minutes)',
    fieldLongBreakMinutes: 'Long break (minutes)',
    fieldLongBreakInterval: 'Long break every (sessions)',
    fieldAutoStartBreaks: 'Auto-start breaks',
    fieldAutoStartBreaksHint: 'Start the break timer automatically after focus.',
    fieldAutoStartFocus: 'Auto-start focus',
    fieldAutoStartFocusHint: 'Start the next focus session after a break ends.',
    fieldSoundEnabled: 'Sound chime',
    fieldSoundEnabledHint: 'Play a gentle chime when a session finishes.',
    testSound: 'Test sound',
    validationDuration: 'Enter a whole number between 1 and 180.',
    validationInterval: 'Enter a whole number between 2 and 12.',

    // Toasts
    toastFocusComplete: 'Focus session complete! Great work.',
    toastBreakComplete: 'Break is over — ready to focus?',
    toastTaskAdded: 'Added "{title}".',
    toastTaskUpdated: 'Task updated.',
    toastTaskDeleted: 'Task deleted.',
    toastClearedCompleted: 'Cleared {count} completed task(s).',
    toastSessionDeleted: 'Session removed from history.',
    toastSettingsSaved: 'Timer settings saved.',
    toastError: 'Something went wrong. Please try again.',
  },
  sq: {
    appName: 'Focus Timer',

    // Modes
    modes: {
      focus: 'Fokus',
      shortBreak: 'Pushim i Shkurtër',
      longBreak: 'Pushim i Gjatë',
    },

    // Timer Card
    start: 'Fillo',
    pause: 'Pauzë',
    resume: 'Vazhdo',
    reset: 'Rivendos',
    skip: 'Kalo',
    settings: 'Cilësimet',
    focusingOn: 'Duke u fokusuar te',
    noActiveTask: 'Asnjë detyrë e zgjedhur — zgjidhni një më poshtë',
    cycleProgress: 'Sesioni {current} nga {total} para pushimit të gjatë',
    clearActiveTask: 'Hiq detyrën aktive',

    // Daily Tasks
    tasksTitle: 'Detyrat e Ditës',
    taskPlaceholder: 'Për çfarë po fokusoheni?',
    estShort: 'parash.',
    addTask: 'Shto',
    decreaseEstimate: 'Zbrit parashikimin',
    increaseEstimate: 'Rrit parashikimin',
    decreaseCompleted: 'Zbrit të përfunduarat',
    increaseCompleted: 'Rrit të përfunduarat',
    hideCompleted: 'Fshih të kryerat',
    showCompleted: 'Shfaq të kryerat',
    clearCompleted: 'Fshi të kryerat',
    activeBadge: 'Aktive',
    emptyTasksTitle: 'Ende nuk ka detyra fokusi',
    emptyTasksDescription:
      'Shtoni detyra më sipër, prekni njërën për ta lidhur me kohëmatësin dhe ndiqni përparimin tuaj.',
    editTaskTitle: 'Ndrysho Detyrën',
    fieldTaskTitle: 'Titulli i detyrës',
    fieldEstimatedPomodoros: 'Pomodoro të parashikuara',
    fieldCompletedPomodoros: 'Pomodoro të përfunduara',
    deleteTaskTitle: 'Të fshihet detyra?',
    deleteTaskDescription:
      'Të hiqet "{title}" nga lista? Sesionet e përfunduara mbeten në historik.',
    validationTaskTitle: 'Ju lutem shkruani titullin e detyrës.',
    validationPomodoros: 'Duhet të jetë të paktën 1.',

    // Weekly Stats & Chart
    statsFocusedToday: 'Fokusuar Sot',
    statsSessionsToday: 'Sesione Sot',
    statsThisWeek: 'Këtë Javë',
    chartTitle: 'Fokusi Javor',
    chartSubtitle: '7 ditët e fundit (koha e fokusit)',
    chartTotalLabel: '{time} gjithsej',
    chartTooltip: '{day} ({date}): {time} · {sessions} sesion(e)',
    todayLabel: 'Sot',
    sessionSingular: '1 sesion',
    sessionPlural: '{count} sesione',
    weekdaysShort: ['Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht', 'Die'],

    // History
    historyTitle: 'Sesionet e Fundit',
    historyShow: 'Shfaq',
    historyHide: 'Fshih',
    historyEmpty: 'Sesionet e përfunduara të fokusit do të shfaqen këtu.',
    historyUnlinked: 'Fokus i përgjithshëm',
    historyDurationMin: '{min} min',
    deleteSessionTitle: 'Të fshihet sesioni?',
    deleteSessionDescription:
      'Të hiqet ky sesion fokusi prej {min} minutash nga historiku?',

    // Settings Modal
    settingsTitle: 'Cilësimet e Kohëmatësit',
    fieldFocusMinutes: 'Fokusi (minuta)',
    fieldShortBreakMinutes: 'Pushimi i shkurtër (minuta)',
    fieldLongBreakMinutes: 'Pushimi i gjatë (minuta)',
    fieldLongBreakInterval: 'Pushim i gjatë çdo (sesione)',
    fieldAutoStartBreaks: 'Fillo automatikisht pushimet',
    fieldAutoStartBreaksHint:
      'Nis automatikisht pushimin pas përfundimit të fokusit.',
    fieldAutoStartFocus: 'Fillo automatikisht fokusin',
    fieldAutoStartFocusHint: 'Nis sesionin e radhës pas përfundimit të pushimit.',
    fieldSoundEnabled: 'Sinjali zanor',
    fieldSoundEnabledHint: 'Luan një tingull të butë kur mbaron sesioni.',
    testSound: 'Provo tingullin',
    validationDuration: 'Shkruani një numër të plotë nga 1 deri në 180.',
    validationInterval: 'Shkruani një numër të plotë nga 2 deri në 12.',

    // Toasts
    toastFocusComplete: 'Sesioni i fokusit përfundoi! Punë e shkëlqyer.',
    toastBreakComplete: 'Pushimi mbaroi — gati për fokus?',
    toastTaskAdded: '"{title}" u shtua.',
    toastTaskUpdated: 'Detyra u përditësua.',
    toastTaskDeleted: 'Detyra u fshi.',
    toastClearedCompleted: 'U fshinë {count} detyra të kryera.',
    toastSessionDeleted: 'Sesioni u hoq nga historiku.',
    toastSettingsSaved: 'Cilësimet u ruajtën.',
    toastError: 'Diçka shkoi keq. Provoni përsëri.',
  },
} as const;
