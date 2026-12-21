export const appTranslations = {
  en: {
    appName: 'Smart Grocery List',
    // Tabs
    tabList: 'Active List',
    tabHistory: 'History',
    tabCatalog: 'Price Memory',

    // Quick Add
    quickAddPlaceholder: 'Add item (e.g. Milk, Apples, Bread)...',
    addButton: 'Add',
    addDetailsButton: 'Details',
    addDetailsTitle: 'Add with full details',
    suggestionsLabel: 'Remembered items',
    usedTimes: 'used {count}×',
    frequentLabel: 'Frequent items',

    // Checkout Summary
    summaryEstimated: 'Estimated Total',
    summaryInCart: 'In Cart',
    summaryRemaining: 'Remaining',
    itemsCountSingle: '1 item',
    itemsCountPlural: '{count} items',
    leftCount: '{count} left',
    currencyLabel: 'Currency',
    groupByCategory: 'Group by category',

    // List Actions
    clearChecked: 'Clear Checked',
    uncheckAll: 'Uncheck All',
    finishAndSaveCart: 'Finish & Save Cart',
    inCartHeading: 'In Cart / Completed',
    tapToSetPrice: 'Tap to add price',
    perUnitSuffix: '/{unit}',
    allCategories: 'All',
    filterByCategory: 'Filter by category',

    // Finish & Save Cart Modal
    finishCartTitle: 'Finish & Save Cart',
    finishCartSubtitle:
      'Save a permanent snapshot of this trip so it never mixes with your next list.',
    fieldCartName: 'Cart name',
    fieldCartNamePlaceholder: 'e.g. 2026-12-21 18:30',
    fieldStoreName: 'Store / Market (optional)',
    fieldStoreNamePlaceholder: 'e.g. Viva Fresh, Albi, Lidl...',
    fieldCartNote: 'Quick note (optional)',
    fieldCartNotePlaceholder: 'e.g. Weekly basics, good olive oil deal...',
    fieldEstimatedTotal: 'Estimated total',
    fieldActualTotal: 'Actual total paid ({currency}, optional)',
    fieldActualTotalPlaceholder: 'Receipt total at checkout',
    fieldActualTotalHint: 'Leave empty to use the estimated total.',
    archiveScopeCheckedOnly: 'Archive only checked items ({count})',
    archiveScopeEntireList: 'Archive entire list & mark all paid ({count})',
    archiveScopeHintChecked:
      'Unchecked items remain in your Active List for later.',
    archiveScopeHintEntire:
      'Moves all current items into History and clears your Active List.',
    finishCartConfirm: 'Save to History',
    archiveItemCountSingle: '1 item will be archived',
    archiveItemCountPlural: '{count} items will be archived',

    // History Tab
    spentThisMonth: 'Spent This Month',
    tripsThisMonth: 'Trips This Month',
    vsEstimated: 'vs est.',
    estimatedLabel: 'Est.',
    actualLabel: 'Paid',
    tripsCountSingle: '1 trip',
    tripsCountPlural: '{count} trips',
    emptyHistoryTitle: 'No past shopping trips yet',
    emptyHistoryDescription:
      'When you finish shopping, tap "Finish & Save Cart" on your Active List to save a receipt snapshot here.',
    cartExpand: 'View items',
    cartCollapse: 'Hide items',
    shopAgain: 'Shop Again',
    editCartTitle: 'Edit Trip Details',
    editCartAction: 'Edit details',
    deleteCartTitle: 'Delete Past Cart?',
    deleteCartDescription:
      'Permanently remove "{name}" from your History? Your Price Memory catalog will not be affected.',
    validationCartName: 'Please enter a cart name.',
    validationActualTotal: 'Actual total must be 0 or greater.',
    validationNoItemsToArchive: 'There are no items selected to archive.',
    storeFilterAll: 'All stores',

    // Empty States
    emptyListTitle: 'Your shopping list is empty',
    emptyListDescription:
      'Add groceries above. The app automatically remembers your prices, units, and categories for faster trips next time.',
    emptyCatalogTitle: 'No remembered items yet',
    emptyCatalogDescription:
      'Items you add to your shopping list will automatically appear here with their last known prices.',
    catalogSearchPlaceholder: 'Search remembered items...',
    noCatalogMatches: 'No items match your search.',
    addToListShort: 'Add',
    addCatalogItem: 'New Item',

    // Edit / Add Item Modal
    addItemTitle: 'Add Grocery Item',
    editItemTitle: 'Edit Grocery Item',
    fieldName: 'Item name',
    fieldQuantity: 'Quantity',
    fieldUnit: 'Unit',
    fieldUnitPrice: 'Unit price ({currency})',
    fieldUnitPriceHint: 'Saved to Price Memory for future lists.',
    fieldCategory: 'Category',
    fieldNotes: 'Notes (optional)',
    fieldNotesPlaceholder: 'Brand, ripeness, store aisle...',
    lineTotalLabel: 'Line total',

    // Catalog Modal
    newCatalogTitle: 'Add to Price Memory',
    editCatalogTitle: 'Edit Remembered Item',
    fieldLastPrice: 'Last known price ({currency})',
    fieldDefaultUnit: 'Default unit',

    // Confirm Modals
    clearCheckedTitle: 'Clear Checked Items?',
    clearCheckedDescription:
      'Remove {count} checked item(s) from your current shopping list? Their prices stay saved in Price Memory.',
    clearCheckedConfirm: 'Clear Checked',
    deleteCatalogTitle: 'Remove from Price Memory?',
    deleteCatalogDescription:
      'Delete "{name}" from your remembered catalog? This will not affect items already on your shopping list.',

    // Toasts
    toastAdded: 'Added "{name}".',
    toastAddedWithPrice: 'Added "{name}" ({price}).',
    toastItemUpdated: 'Item updated & price remembered.',
    toastItemDeleted: 'Item deleted.',
    toastClearedChecked: 'Cleared {count} checked item(s).',
    toastUncheckedAll: 'All items unchecked.',
    toastCatalogAdded: 'Saved "{name}" to Price Memory.',
    toastCatalogUpdated: 'Updated "{name}" in Price Memory.',
    toastCatalogDeleted: 'Removed "{name}" from Price Memory.',
    toastCartSaved: 'Saved "{name}" ({count} items) to History.',
    toastCartUpdated: 'Trip details updated.',
    toastCartDeleted: 'Deleted "{name}" from History.',
    toastShopAgain: 'Copied {count} item(s) to Active List.',
    toastError: 'Something went wrong. Please try again.',

    // Validation
    validationName: 'Please enter an item name.',
    validationQuantity: 'Quantity must be greater than 0.',
    validationPrice: 'Price must be 0 or greater.',

    units: {
      pcs: 'pcs',
      kg: 'kg',
      g: 'g',
      L: 'L',
      pack: 'pack',
    },
    categories: {
      produce: 'Produce',
      dairy: 'Dairy & Eggs',
      meat: 'Meat & Fish',
      bakery: 'Bakery',
      pantry: 'Pantry',
      drinks: 'Drinks',
      frozen: 'Frozen',
      household: 'Household',
      other: 'Other',
    },
  },
  sq: {
    appName: 'Smart Grocery List',
    // Tabs
    tabList: 'Lista Aktive',
    tabHistory: 'Historia',
    tabCatalog: 'Memoria e Çmimeve',

    // Quick Add
    quickAddPlaceholder: 'Shto artikull (p.sh. Qumësht, Mollë, Bukë)...',
    addButton: 'Shto',
    addDetailsButton: 'Detaje',
    addDetailsTitle: 'Shto me detaje',
    suggestionsLabel: 'Artikuj të mbajtur mend',
    usedTimes: 'përdorur {count}×',
    frequentLabel: 'Të shpeshta',

    // Checkout Summary
    summaryEstimated: 'Totali i Pritshëm',
    summaryInCart: 'Në Shportë',
    summaryRemaining: 'Mbetet',
    itemsCountSingle: '1 artikull',
    itemsCountPlural: '{count} artikuj',
    leftCount: '{count} të mbetur',
    currencyLabel: 'Monedha',
    groupByCategory: 'Grupo sipas kategorisë',

    // List Actions
    clearChecked: 'Fshi të Blerat',
    uncheckAll: 'Çshenjo të Gjitha',
    finishAndSaveCart: 'Përfundo & Ruaj Shportën',
    inCartHeading: 'Në Shportë / Përfunduar',
    tapToSetPrice: 'Kliko për çmim',
    perUnitSuffix: '/{unit}',
    allCategories: 'Të gjitha',
    filterByCategory: 'Filtro sipas kategorisë',

    // Finish & Save Cart Modal
    finishCartTitle: 'Përfundo & Ruaj Shportën',
    finishCartSubtitle:
      'Ruaj një pamje fikse të kësaj blerjeje që të mos përzihet me listën e radhës.',
    fieldCartName: 'Emri i shportës',
    fieldCartNamePlaceholder: 'p.sh. 2026-12-21 18:30',
    fieldStoreName: 'Marketi / Dyqani (opsionale)',
    fieldStoreNamePlaceholder: 'p.sh. Viva Fresh, Albi, Meridian...',
    fieldCartNote: 'Shënim i shkurtër (opsionale)',
    fieldCartNotePlaceholder: 'p.sh. Blerjet javore, ofertë për vaj ulliri...',
    fieldEstimatedTotal: 'Totali i pritshëm',
    fieldActualTotal: 'Totali real i paguar ({currency}, opsionale)',
    fieldActualTotalPlaceholder: 'Shuma në kuponin fiskal',
    fieldActualTotalHint: 'Lëre bosh për të përdorur totalin e pritshëm.',
    archiveScopeCheckedOnly: 'Arkivo vetëm artikujt e shënuar ({count})',
    archiveScopeEntireList:
      'Arkivo gjithë listën & shënoje si të paguar ({count})',
    archiveScopeHintChecked:
      'Artikujt e pashënuar mbeten në Listën Aktive për më vonë.',
    archiveScopeHintEntire:
      'Kalon të gjithë artikujt në Histori dhe pastron Listën Aktive.',
    finishCartConfirm: 'Ruaj në Histori',
    archiveItemCountSingle: '1 artikull do të arkivohet',
    archiveItemCountPlural: '{count} artikuj do të arkivohen',

    // History Tab
    spentThisMonth: 'Shpenzuar këtë muaj',
    tripsThisMonth: 'Numri i blerjeve',
    vsEstimated: 'vs prit.',
    estimatedLabel: 'Prit.',
    actualLabel: 'Paguar',
    tripsCountSingle: '1 blerje',
    tripsCountPlural: '{count} blerje',
    emptyHistoryTitle: 'Ende nuk ka blerje të ruajtura',
    emptyHistoryDescription:
      'Kur të mbaroni blerjen, klikoni "Përfundo & Ruaj Shportën" te Lista Aktive për ta ruajtur faturën këtu.',
    cartExpand: 'Shiko artikujt',
    cartCollapse: 'Fshih artikujt',
    shopAgain: 'Bli Përsëri',
    editCartTitle: 'Ndrysho Detajet e Blerjes',
    editCartAction: 'Ndrysho detajet',
    deleteCartTitle: 'Të fshihet kjo shportë?',
    deleteCartDescription:
      'Të hiqet përgjithmonë "{name}" nga Historia? Memoria e Çmimeve nuk do të preket.',
    validationCartName: 'Ju lutem shkruani emrin e shportës.',
    validationActualTotal: 'Totali real duhet të jetë 0 ose më shumë.',
    validationNoItemsToArchive: 'Nuk ka artikuj të përzgjedhur për arkivim.',
    storeFilterAll: 'Të gjitha marketet',

    // Empty States
    emptyListTitle: 'Lista e blerjeve është bosh',
    emptyListDescription:
      'Shtoni produktet më sipër. Aplikacioni mban mend automatikisht çmimet, njësitë dhe kategoritë për herën tjetër.',
    emptyCatalogTitle: 'Nuk ka ende artikuj të mbajtur mend',
    emptyCatalogDescription:
      'Artikujt që shtoni në listë do të ruhen automatikisht këtu me çmimin e fundit.',
    catalogSearchPlaceholder: 'Kërko artikujt e ruajtur...',
    noCatalogMatches: 'Asnjë artikull nuk përputhet me kërkimin.',
    addToListShort: 'Shto',
    addCatalogItem: 'Artikull i Ri',

    // Edit / Add Item Modal
    addItemTitle: 'Shto Artikull',
    editItemTitle: 'Ndrysho Artikullin',
    fieldName: 'Emri i artikullit',
    fieldQuantity: 'Sasia',
    fieldUnit: 'Njësia',
    fieldUnitPrice: 'Çmimi për njësi ({currency})',
    fieldUnitPriceHint: 'Ruhet në Memorien e Çmimeve për listat e ardhshme.',
    fieldCategory: 'Kategoria',
    fieldNotes: 'Shënime (opsionale)',
    fieldNotesPlaceholder: 'Marka, detaje, korridori në market...',
    lineTotalLabel: 'Totali',

    // Catalog Modal
    newCatalogTitle: 'Shto në Memorien e Çmimeve',
    editCatalogTitle: 'Ndrysho Artikullin e Ruajtur',
    fieldLastPrice: 'Çmimi i fundit ({currency})',
    fieldDefaultUnit: 'Njësia e parazgjedhur',

    // Confirm Modals
    clearCheckedTitle: 'Të fshihen artikujt në shportë?',
    clearCheckedDescription:
      'Të hiqen {count} artikuj të shënuar nga lista aktuale? Çmimet e tyre mbeten të ruajtura në Memorien e Çmimeve.',
    clearCheckedConfirm: 'Fshi të Blerat',
    deleteCatalogTitle: 'Të hiqet nga Memoria e Çmimeve?',
    deleteCatalogDescription:
      'Të fshihet "{name}" nga katalogu i ruajtur? Kjo nuk prek artikujt që janë aktualisht në listë.',

    // Toasts
    toastAdded: '"{name}" u shtua.',
    toastAddedWithPrice: '"{name}" u shtua ({price}).',
    toastItemUpdated: 'Artikulli u përditësua & çmimi u ruajt.',
    toastItemDeleted: 'Artikulli u fshi.',
    toastClearedChecked: 'U fshinë {count} artikuj të blerë.',
    toastUncheckedAll: 'Të gjithë artikujt u çshenjuan.',
    toastCatalogAdded: '"{name}" u ruajt në Memorien e Çmimeve.',
    toastCatalogUpdated: '"{name}" u përditësua në Memorien e Çmimeve.',
    toastCatalogDeleted: '"{name}" u hoq nga Memoria e Çmimeve.',
    toastCartSaved: '"{name}" ({count} artikuj) u ruajt në Histori.',
    toastCartUpdated: 'Detajet e blerjes u përditësuan.',
    toastCartDeleted: '"{name}" u fshi nga Historia.',
    toastShopAgain: 'U kopjuan {count} artikuj në Listën Aktive.',
    toastError: 'Diçka shkoi keq. Provoni përsëri.',

    // Validation
    validationName: 'Ju lutem shkruani emrin e artikullit.',
    validationQuantity: 'Sasia duhet të jetë mbi 0.',
    validationPrice: 'Çmimi duhet të jetë 0 ose më shumë.',

    units: {
      pcs: 'copë',
      kg: 'kg',
      g: 'g',
      L: 'L',
      pack: 'pako',
    },
    categories: {
      produce: 'Fruta & Perime',
      dairy: 'Bulmet & Vezë',
      meat: 'Mish & Peshk',
      bakery: 'Furrë Buke',
      pantry: 'Bazike & Konserva',
      drinks: 'Pije',
      frozen: 'Të Ngrira',
      household: 'Shtëpiake',
      other: 'Tjetër',
    },
  },
} as const;
