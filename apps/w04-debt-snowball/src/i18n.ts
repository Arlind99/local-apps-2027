export const appTranslations = {
  en: {
    appName: 'Debt Snowball',
    // Summary cards
    summaryTotalDebt: 'Total Debt',
    summaryDebtFreeDate: 'Debt-Free Date',
    summaryTotalInterest: 'Total Interest',
    summaryMonthlyPayment: 'Monthly Payment',
    debtsCountSingle: '1 active debt',
    debtsCountPlural: '{count} active debts',
    monthsCountSingle: '1 month',
    monthsCountPlural: '{count} months',
    monthsSaved: '{count} mo saved',
    interestSaved: '{amount} saved',
    minPlusExtra: '{min} min + {extra} extra',
    noDebtsShort: '—',
    cappedMonths: '600+ months',

    // Warnings
    unpayableTitle: 'Payments do not cover monthly interest',
    unpayableDescription:
      'At the current minimum and extra payment amount, one or more balances will not be paid off within 50 years. Increase your monthly payment to see a realistic debt-free date.',

    // Controls
    strategyLabel: 'Strategy',
    strategySnowball: 'Snowball',
    strategyAvalanche: 'Avalanche',
    strategyHintSnowball: 'Smallest balance first for faster momentum and quick wins.',
    strategyHintAvalanche: 'Highest interest rate (APR) first to minimize total interest paid.',
    extraPaymentLabel: 'Extra monthly payment',
    currencyLabel: 'Currency',
    addDebt: 'Add Debt',

    // Comparison
    comparisonTitle: 'Snowball vs Avalanche',
    comparisonActiveBadge: 'Active',
    comparisonInterest: 'interest',
    comparisonSameOutcome: 'Both strategies produce the same total interest and payoff time for your current debts.',
    comparisonAvalancheSaves: 'Avalanche saves {amount} in interest vs Snowball.',
    comparisonSnowballFaster: 'Snowball pays off your first debt faster while Avalanche saves {amount}.',
    comparisonTie: 'Same interest',

    // Debts List
    debtsSectionTitle: 'Your Debts & Payoff Order',
    orderBadge: '#{order}',
    aprLabel: '{rate}% APR',
    interestFree: '0% APR',
    minPaymentLabel: 'Min {amount}/mo',
    payoffLabel: 'Paid off {date}',
    payoffInterestLabel: 'Est. interest {amount}',
    emptyTitle: 'No debts added yet',
    emptyDescription:
      'Add your loans, credit cards, or interest-free installments to compare Snowball vs Avalanche and view your month-by-month payoff schedule.',
    emptyAddCta: 'Add your first debt',

    // Schedule Table
    scheduleTitle: 'Month-by-Month Payoff Schedule',
    scheduleSubtitle: 'Tap any month to expand the per-debt payment breakdown.',
    showAllMonths: 'Show all {count} months',
    showFirstMonths: 'Show first 12 months',
    colMonth: 'Month',
    colStart: 'Start Balance',
    colPayment: 'Payment',
    colPrincipal: 'Principal',
    colInterest: 'Interest',
    colEnd: 'End Balance',
    paidOffBadge: 'Paid off!',
    breakdownDebt: 'Debt',
    breakdownPaidOff: 'Paid off this month',

    // Debt Modal
    addDebtTitle: 'Add Debt',
    editDebtTitle: 'Edit Debt',
    fieldName: 'Debt name',
    fieldNamePlaceholder: 'e.g. Car Loan, Credit Card, Phone Installment',
    fieldCategory: 'Category',
    fieldBalance: 'Current balance',
    fieldAnnualRate: 'Annual interest rate (APR %)',
    fieldAnnualRateHint: 'Enter 0 for interest-free installments.',
    fieldMinPayment: 'Minimum monthly payment',

    // Delete modal
    deleteDebtTitle: 'Delete Debt?',
    deleteDebtDescription:
      'Are you sure you want to delete "{name}" from your payoff plan?',

    // Toasts
    toastDebtAdded: 'Debt added.',
    toastDebtUpdated: 'Debt updated.',
    toastDebtDeleted: 'Debt deleted.',
    toastError: 'Something went wrong. Please try again.',

    // Validation
    validationName: 'Please enter a debt name.',
    validationBalance: 'Please enter a balance greater than 0.',
    validationRate: 'APR must be between 0 and 100.',
    validationMinPayment: 'Minimum payment must be greater than 0.',

    categories: {
      loan: 'Loan',
      'credit-card': 'Credit Card',
      car: 'Car Loan',
      mortgage: 'Mortgage',
      personal: 'Personal / Installment',
      other: 'Other',
    },
  },
  sq: {
    appName: 'Debt Snowball',
    // Summary cards
    summaryTotalDebt: 'Borxhi Total',
    summaryDebtFreeDate: 'Pa Borxh Më',
    summaryTotalInterest: 'Interesi Total',
    summaryMonthlyPayment: 'Pagesa Mujore',
    debtsCountSingle: '1 borxh aktiv',
    debtsCountPlural: '{count} borxhe aktive',
    monthsCountSingle: '1 muaj',
    monthsCountPlural: '{count} muaj',
    monthsSaved: '{count} muaj kursyer',
    interestSaved: '{amount} kursyer',
    minPlusExtra: '{min} min + {extra} shtesë',
    noDebtsShort: '—',
    cappedMonths: '600+ muaj',

    // Warnings
    unpayableTitle: 'Pagesat nuk mbulojnë interesin mujor',
    unpayableDescription:
      'Me shumën aktuale minimale dhe shtesë, një ose më shumë borxhe nuk shlyhen brenda 50 viteve. Rritni pagesën mujore për një plan real shlyerjeje.',

    // Controls
    strategyLabel: 'Strategjia',
    strategySnowball: 'Snowball',
    strategyAvalanche: 'Avalanche',
    strategyHintSnowball: 'Balanca më e vogël e para për motivim dhe fitore të shpejta.',
    strategyHintAvalanche: 'Interesi (APR) më i lartë i pari për të minimizuar interesin total.',
    extraPaymentLabel: 'Pagesë shtesë mujore',
    currencyLabel: 'Monedha',
    addDebt: 'Shto Borxh',

    // Comparison
    comparisonTitle: 'Snowball vs Avalanche',
    comparisonActiveBadge: 'Aktive',
    comparisonInterest: 'interes',
    comparisonSameOutcome:
      'Të dyja strategjitë japin të njëjtin interes total dhe afat shlyerjeje për borxhet tuaja aktuale.',
    comparisonAvalancheSaves:
      'Avalanche kursen {amount} në interes krahasuar me Snowball.',
    comparisonSnowballFaster:
      'Snowball shlyen borxhin e parë më shpejt ndërsa Avalanche kursen {amount}.',
    comparisonTie: 'I njëjti interes',

    // Debts List
    debtsSectionTitle: 'Borxhet & Rendi i Shlyerjes',
    orderBadge: '#{order}',
    aprLabel: '{rate}% APR',
    interestFree: '0% APR',
    minPaymentLabel: 'Min {amount}/muaj',
    payoffLabel: 'Shlyhet {date}',
    payoffInterestLabel: 'Interes i pritshëm {amount}',
    emptyTitle: 'Nuk ka ende borxhe',
    emptyDescription:
      'Shtoni kreditë, kartat ose këstet pa interes për të krahasuar Snowball vs Avalanche dhe për të parë planin mujor.',
    emptyAddCta: 'Shtoni borxhin e parë',

    // Schedule Table
    scheduleTitle: 'Plani Mujor i Shlyerjes',
    scheduleSubtitle:
      'Klikoni çdo muaj për të parë ndarjen e pagesës për secilin borxh.',
    showAllMonths: 'Shfaq të gjithë {count} muajt',
    showFirstMonths: 'Shfaq 12 muajt e parë',
    colMonth: 'Muaji',
    colStart: 'Balanca Fill.',
    colPayment: 'Pagesa',
    colPrincipal: 'Principali',
    colInterest: 'Interesi',
    colEnd: 'Balanca Fund.',
    paidOffBadge: 'Shlyer!',
    breakdownDebt: 'Borxhi',
    breakdownPaidOff: 'U shlye këtë muaj',

    // Debt Modal
    addDebtTitle: 'Shto Borxh',
    editDebtTitle: 'Ndrysho Borxhin',
    fieldName: 'Emri i borxhit',
    fieldNamePlaceholder: 'p.sh. Kredi Makine, Kartë Krediti, Këste Telefoni',
    fieldCategory: 'Kategoria',
    fieldBalance: 'Balanca aktuale',
    fieldAnnualRate: 'Norma vjetore e interesit (APR %)',
    fieldAnnualRateHint: 'Shkruani 0 për këste pa interes.',
    fieldMinPayment: 'Pagesa minimale mujore',

    // Delete modal
    deleteDebtTitle: 'Të fshihet borxhi?',
    deleteDebtDescription:
      'A jeni i sigurt që dëshironi të fshini "{name}" nga plani i shlyerjes?',

    // Toasts
    toastDebtAdded: 'Borxhi u shtua.',
    toastDebtUpdated: 'Borxhi u përditësua.',
    toastDebtDeleted: 'Borxhi u fshi.',
    toastError: 'Diçka shkoi keq. Provoni përsëri.',

    // Validation
    validationName: 'Ju lutem shkruani emrin e borxhit.',
    validationBalance: 'Ju lutem shkruani një balancë mbi 0.',
    validationRate: 'APR duhet të jetë midis 0 dhe 100.',
    validationMinPayment: 'Pagesa minimale duhet të jetë mbi 0.',

    categories: {
      loan: 'Kredi',
      'credit-card': 'Kartë Krediti',
      car: 'Kredi Makine',
      mortgage: 'Hipotekë',
      personal: 'Personal / Këste',
      other: 'Tjetër',
    },
  },
} as const;
