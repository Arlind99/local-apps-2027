export const appTranslations = {
  en: {
    appName: 'Bill Splitter',
    // Empty / Home View
    emptyGroupsTitle: 'No groups yet',
    emptyGroupsDescription:
      'Create a group for a trip, dinner, or shared apartment to track expenses and see the simplest way to settle up.',
    newGroup: 'New Group',
    manageGroup: 'Manage',
    deleteGroup: 'Delete Group',
    selectGroup: 'Select group',
    membersCountSingle: '1 member',
    membersCountPlural: '{count} members',

    // Summary Cards
    summaryTotalSpent: 'Total Spent',
    summaryExpensesCount: 'Expenses',
    summaryUnsettled: 'Unsettled Transfers',
    allSettled: 'All settled!',
    transfersLeftSingle: '1 transfer left',
    transfersLeftPlural: '{count} transfers left',

    // Tabs
    tabExpenses: 'Expenses',
    tabBalances: 'Balances & Settle Up',

    // Expenses Tab
    addExpense: 'Add Expense',
    noExpensesTitle: 'No expenses yet',
    noExpensesDescription:
      'Add the first shared expense to start tracking balances in this group.',
    paidBy: 'Paid by {name}',
    splitEquallyAmong: 'Split equally among {count}',
    splitExactAmong: 'Exact split ({count})',
    settlementBadge: 'Settlement',
    settlementSummary: '{from} paid {to}',

    // Balances Tab
    memberBalancesTitle: 'Member Balances',
    getsBack: 'gets back',
    owes: 'owes',
    settledLabel: 'settled',
    paidLabel: 'Paid {amount}',
    owedLabel: 'Share {amount}',
    suggestedSettlementsTitle: 'Suggested Settlements',
    allSettledDescription:
      'Everyone is even — no transfers needed right now.',
    settleButton: 'Settle',
    copySummary: 'Copy Summary',
    summaryCopied: 'Summary copied to clipboard.',
    summaryCopyFailed: 'Could not copy summary.',
    summaryHeading: 'Bill Splitter',

    // Group Modal
    createGroupTitle: 'Create New Group',
    manageGroupTitle: 'Manage Group',
    fieldGroupName: 'Group name',
    fieldGroupNamePlaceholder: 'e.g. Saranda Trip, Apartment 4B',
    fieldCurrency: 'Currency',
    fieldInitialMembers: 'Members',
    fieldInitialMembersHint:
      'Add at least 2 members (comma-separated or one at a time).',
    quickAddMembersPlaceholder: 'e.g. Arlind, Andi, Era',
    addMemberPlaceholder: 'Add member name...',
    addMember: 'Add Member',
    memberHasExpensesTooltip:
      'Cannot remove a member who already has expenses.',
    memberHasExpensesBadge: 'has expenses',
    saveGroupChanges: 'Save Changes',
    createGroupButton: 'Create Group',
    deleteGroupSectionTitle: 'Danger Zone',
    deleteGroupHint: 'Deletes this group along with all its members and expenses.',

    // Expense Modal
    addExpenseTitle: 'Add Expense',
    editExpenseTitle: 'Edit Expense',
    fieldTitle: 'Description',
    fieldTitlePlaceholder: 'e.g. Dinner, Fuel, Groceries',
    fieldAmount: 'Amount',
    fieldPaidBy: 'Paid by',
    fieldDate: 'Date',
    fieldSplitType: 'Split method',
    splitEqual: 'Equal',
    splitExact: 'Exact amounts',
    selectAll: 'Select all',
    exactRemaining: 'Remaining: {amount}',
    exactOver: 'Over by: {amount}',
    exactBalanced: 'Balanced!',
    fieldNotes: 'Notes (optional)',
    fieldNotesPlaceholder: 'Receipt info, details...',

    // Confirm Modals
    deleteGroupConfirmTitle: 'Delete Group?',
    deleteGroupConfirmDescription:
      'Are you sure you want to delete "{name}" and all its members and expenses? This cannot be undone.',
    deleteExpenseConfirmTitle: 'Delete Expense?',
    deleteExpenseConfirmDescription:
      'Are you sure you want to delete "{name}"?',

    // Toasts
    toastGroupCreated: 'Group "{name}" created.',
    toastGroupUpdated: 'Group updated.',
    toastGroupDeleted: 'Group deleted.',
    toastExpenseAdded: 'Expense added.',
    toastExpenseUpdated: 'Expense updated.',
    toastExpenseDeleted: 'Expense deleted.',
    toastSettlementRecorded: 'Recorded settlement: {from} → {to} ({amount}).',
    toastError: 'Something went wrong. Please try again.',

    // Validation
    validationGroupName: 'Please enter a group name.',
    validationMinMembers: 'Please add at least 2 members.',
    validationMemberEmpty: 'Member name cannot be empty.',
    validationMemberDuplicate: 'A member with this name already exists.',
    validationExpenseTitle: 'Please enter an expense description.',
    validationExpenseAmount: 'Please enter an amount greater than 0.',
    validationExpensePayer: 'Please select who paid.',
    validationExpenseDate: 'Please select a valid date.',
    validationEqualMembers: 'Select at least 1 member to split with.',
    validationExactSum: 'Exact split amounts must add up to the total amount.',
  },
  sq: {
    appName: 'Bill Splitter',
    // Empty / Home View
    emptyGroupsTitle: 'Nuk ka ende grupe',
    emptyGroupsDescription:
      'Krijoni një grup për një udhëtim, darkë ose apartament të përbashkët për të ndjekur shpenzimet dhe për të parë mënyrën më të thjeshtë për t’u barazuar.',
    newGroup: 'Grup i Ri',
    manageGroup: 'Menaxho',
    deleteGroup: 'Fshi Grupin',
    selectGroup: 'Zgjidh grupin',
    membersCountSingle: '1 anëtar',
    membersCountPlural: '{count} anëtarë',

    // Summary Cards
    summaryTotalSpent: 'Totali i Shpenzuar',
    summaryExpensesCount: 'Shpenzime',
    summaryUnsettled: 'Pagesa të Mbetura',
    allSettled: 'Të gjitha të barazuara!',
    transfersLeftSingle: '1 pagesë e mbetur',
    transfersLeftPlural: '{count} pagesa të mbetura',

    // Tabs
    tabExpenses: 'Shpenzimet',
    tabBalances: 'Bilancet & Barazimi',

    // Expenses Tab
    addExpense: 'Shto Shpenzim',
    noExpensesTitle: 'Nuk ka ende shpenzime',
    noExpensesDescription:
      'Shtoni shpenzimin e parë të përbashkët për të filluar llogaritjen e bilanceve.',
    paidBy: 'Paguar nga {name}',
    splitEquallyAmong: 'Ndarë barabartë mes {count}',
    splitExactAmong: 'Ndarje e saktë ({count})',
    settlementBadge: 'Barazim',
    settlementSummary: '{from} pagoi {to}',

    // Balances Tab
    memberBalancesTitle: 'Bilancet e Anëtarëve',
    getsBack: 'duhet të marrë',
    owes: 'ka borxh',
    settledLabel: 'i barazuar',
    paidLabel: 'Pagoi {amount}',
    owedLabel: 'Pjesa {amount}',
    suggestedSettlementsTitle: 'Pagesat e Sugjeruara',
    allSettledDescription:
      'Të gjithë janë barazuar — nuk ka nevojë për transferime.',
    settleButton: 'Barazo',
    copySummary: 'Kopjo Përmbledhjen',
    summaryCopied: 'Përmbledhja u kopjua.',
    summaryCopyFailed: 'Kopjimi i përmbledhjes dështoi.',
    summaryHeading: 'Bill Splitter',

    // Group Modal
    createGroupTitle: 'Krijo Grup të Ri',
    manageGroupTitle: 'Menaxho Grupin',
    fieldGroupName: 'Emri i grupit',
    fieldGroupNamePlaceholder: 'p.sh. Udhëtim në Sarandë, Apartamenti 4B',
    fieldCurrency: 'Monedha',
    fieldInitialMembers: 'Anëtarët',
    fieldInitialMembersHint:
      'Shtoni të paktën 2 anëtarë (të ndarë me presje ose një nga një).',
    quickAddMembersPlaceholder: 'p.sh. Arlind, Andi, Era',
    addMemberPlaceholder: 'Shto emrin e anëtarit...',
    addMember: 'Shto Anëtar',
    memberHasExpensesTooltip:
      'Nuk mund të hiqet një anëtar që ka shpenzime ekzistuese.',
    memberHasExpensesBadge: 'ka shpenzime',
    saveGroupChanges: 'Ruaj Ndryshimet',
    createGroupButton: 'Krijo Grupin',
    deleteGroupSectionTitle: 'Fshirja e Grupit',
    deleteGroupHint: 'Fshin këtë grup së bashku me anëtarët dhe shpenzimet.',

    // Expense Modal
    addExpenseTitle: 'Shto Shpenzim',
    editExpenseTitle: 'Ndrysho Shpenzimin',
    fieldTitle: 'Përshkrimi',
    fieldTitlePlaceholder: 'p.sh. Darkë, Karburant, Ushqime',
    fieldAmount: 'Shuma',
    fieldPaidBy: 'Paguar nga',
    fieldDate: 'Data',
    fieldSplitType: 'Mënyra e ndarjes',
    splitEqual: 'Barabartë',
    splitExact: 'Shuma të sakta',
    selectAll: 'Zgjidh të gjithë',
    exactRemaining: 'Mbetet: {amount}',
    exactOver: 'Tejkaluar me: {amount}',
    exactBalanced: 'E balancuar!',
    fieldNotes: 'Shënime (opsionale)',
    fieldNotesPlaceholder: 'Detaje të faturës, shënime...',

    // Confirm Modals
    deleteGroupConfirmTitle: 'Të fshihet grupi?',
    deleteGroupConfirmDescription:
      'A jeni i sigurt që dëshironi të fshini "{name}" dhe të gjithë anëtarët e shpenzimet e tij? Ky veprim nuk mund të zhbëhet.',
    deleteExpenseConfirmTitle: 'Të fshihet shpenzimi?',
    deleteExpenseConfirmDescription:
      'A jeni i sigurt që dëshironi të fshini "{name}"?',

    // Toasts
    toastGroupCreated: 'Grupi "{name}" u krijua.',
    toastGroupUpdated: 'Grupi u përditësua.',
    toastGroupDeleted: 'Grupi u fshi.',
    toastExpenseAdded: 'Shpenzimi u shtua.',
    toastExpenseUpdated: 'Shpenzimi u përditësua.',
    toastExpenseDeleted: 'Shpenzimi u fshi.',
    toastSettlementRecorded: 'U regjistrua barazimi: {from} → {to} ({amount}).',
    toastError: 'Diçka shkoi keq. Provoni përsëri.',

    // Validation
    validationGroupName: 'Ju lutem shkruani emrin e grupit.',
    validationMinMembers: 'Ju lutem shtoni të paktën 2 anëtarë.',
    validationMemberEmpty: 'Emri i anëtarit nuk mund të jetë bosh.',
    validationMemberDuplicate: 'Ekziston tashmë një anëtar me këtë emër.',
    validationExpenseTitle: 'Ju lutem shkruani përshkrimin e shpenzimit.',
    validationExpenseAmount: 'Ju lutem shkruani një shumë mbi 0.',
    validationExpensePayer: 'Ju lutem zgjidhni kush ka paguar.',
    validationExpenseDate: 'Ju lutem zgjidhni një datë të vlefshme.',
    validationEqualMembers: 'Zgjidhni të paktën 1 anëtar për ndarje.',
    validationExactSum:
      'Shumat e ndarjes së saktë duhet të përputhen me totalin.',
  },
} as const;
