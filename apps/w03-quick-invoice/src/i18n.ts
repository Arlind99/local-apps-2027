export const appTranslations = {
  en: {
    appName: 'Quick Invoice',
    // Summary cards
    summaryTotal: 'Total Invoiced',
    summaryPaid: 'Paid',
    summaryPending: 'Pending / Draft',
    invoicesCountSingle: '1 invoice',
    invoicesCountPlural: '{count} invoices',

    // Controls
    searchPlaceholder: 'Search by invoice # or client...',
    statusAll: 'All',
    statusDraft: 'Draft',
    statusSent: 'Sent',
    statusPaid: 'Paid',
    companyProfile: 'Company Profile',
    newInvoice: 'New Invoice',

    // List / cards
    emptyTitle: 'No invoices yet',
    emptyDescription:
      'Set up your company profile once, then create clean, print-ready PDF invoices stored locally on your device.',
    emptyAddCta: 'Create first invoice',
    noMatchesTitle: 'No matching invoices',
    noMatchesDescription: 'Try clearing your search or changing the status filter.',
    resetFilters: 'Reset filters',
    profileMissingBanner:
      'Add your company details to include your name, address, tax ID, and bank info on printed invoices.',
    setupProfileCta: 'Set up profile',
    issueLabel: 'Issued',
    dueLabel: 'Due',
    itemsCountSingle: '1 item',
    itemsCountPlural: '{count} items',
    previewPrint: 'PDF',
    previewPrintTitle: 'Preview & Print PDF',
    duplicate: 'Duplicate',
    changeStatusTitle: 'Click to change status',

    // Company profile modal
    profileModalTitle: 'Company Profile',
    profileModalHint:
      'Saved locally and automatically included on every invoice you preview or print.',
    fieldCompanyName: 'Company / Sender name',
    fieldCompanyNamePlaceholder: 'e.g. Studio Shqip LLC',
    fieldAddress: 'Address',
    fieldAddressPlaceholder: 'Street, City, Country',
    fieldTaxId: 'Tax ID / NUIS (optional)',
    fieldTaxIdPlaceholder: 'e.g. L12345678A',
    fieldEmail: 'Email (optional)',
    fieldEmailPlaceholder: 'billing@company.com',
    fieldPhone: 'Phone (optional)',
    fieldPhonePlaceholder: '+355 ...',
    fieldBankDetails: 'Bank details / IBAN (optional)',
    fieldBankDetailsPlaceholder: 'Bank name, IBAN, SWIFT...',
    fieldDefaultCurrency: 'Default currency',
    fieldDefaultVat: 'Default VAT (%)',

    // Invoice editor modal
    createInvoiceTitle: 'New Invoice',
    editInvoiceTitle: 'Edit Invoice',
    fieldInvoiceNumber: 'Invoice number',
    fieldStatus: 'Status',
    fieldIssueDate: 'Issue date',
    fieldDueDate: 'Due date',
    fieldCurrency: 'Currency',
    fieldVatRate: 'VAT rate (%)',
    sectionClient: 'Client (Bill To)',
    fieldClientName: 'Client name',
    fieldClientNamePlaceholder: 'e.g. Acme Corp',
    fieldClientAddress: 'Client address (optional)',
    fieldClientTaxId: 'Client Tax ID (optional)',
    fieldClientEmail: 'Client email (optional)',
    sectionItems: 'Line Items',
    addItem: 'Add line item',
    itemDescription: 'Description',
    itemDescriptionPlaceholder: 'Service or product description...',
    itemQty: 'Qty',
    itemUnitPrice: 'Unit price',
    itemTotal: 'Amount',
    removeItem: 'Remove line item',
    fieldNotes: 'Notes / Payment terms (optional)',
    fieldNotesPlaceholder: 'Thank you for your business. Payment due within 14 days.',

    // Totals & printed invoice headings
    invoiceHeading: 'INVOICE',
    billToHeading: 'Bill To',
    fromHeading: 'From',
    subtotalHeading: 'Subtotal',
    vatHeading: 'VAT',
    totalHeading: 'Total',
    bankDetailsHeading: 'Bank Details',
    notesHeading: 'Notes',
    taxIdPrefix: 'Tax ID',
    printSavePdf: 'Print / Save as PDF',
    printPreviewTitle: 'Invoice Preview',
    printLanguageNote: 'Switch EN/SQ in the app header to change the printed invoice language.',
    senderNotSet: 'Your company details (set in Company Profile)',

    // Delete confirm modal
    deleteInvoiceTitle: 'Delete Invoice?',
    deleteInvoiceDescription:
      'Are you sure you want to delete invoice "{number}"? This action cannot be undone.',

    // Toasts
    toastProfileSaved: 'Company profile saved.',
    toastInvoiceCreated: 'Invoice {number} created.',
    toastInvoiceUpdated: 'Invoice {number} updated.',
    toastInvoiceDuplicated: 'Duplicated as {number}.',
    toastInvoiceDeleted: 'Invoice deleted.',
    toastStatusChanged: 'Marked as {status}.',
    toastError: 'Something went wrong. Please try again.',

    // Validation
    validationCompanyName: 'Please enter your company name.',
    validationAddress: 'Please enter your company address.',
    validationVat: 'VAT rate must be between 0 and 100.',
    validationInvoiceNumber: 'Please enter an invoice number.',
    validationClientName: 'Please enter the client name.',
    validationIssueDate: 'Please select a valid issue date.',
    validationDueDate: 'Please select a valid due date.',
    validationDueBeforeIssue: 'Due date cannot be before issue date.',
    validationItemsRequired: 'Add at least one valid line item.',
    validationItemFields:
      'Each item needs a description, quantity > 0, and unit price ≥ 0.',
  },
  sq: {
    appName: 'Quick Invoice',
    // Summary cards
    summaryTotal: 'Totali i Faturuar',
    summaryPaid: 'Paguar',
    summaryPending: 'Në Pritje / Draft',
    invoicesCountSingle: '1 faturë',
    invoicesCountPlural: '{count} fatura',

    // Controls
    searchPlaceholder: 'Kërko sipas nr. të faturës ose klientit...',
    statusAll: 'Të gjitha',
    statusDraft: 'Draft',
    statusSent: 'Dërguar',
    statusPaid: 'Paguar',
    companyProfile: 'Profili i Kompanisë',
    newInvoice: 'Faturë e Re',

    // List / cards
    emptyTitle: 'Nuk ka ende fatura',
    emptyDescription:
      'Vendosni detajet e kompanisë suaj një herë, pastaj krijoni fatura të pastra PDF të ruajtura lokalisht në pajisjen tuaj.',
    emptyAddCta: 'Krijo faturën e parë',
    noMatchesTitle: 'Asnjë faturë nuk përputhet',
    noMatchesDescription: 'Provoni të pastroni kërkimin ose të ndryshoni filtrin.',
    resetFilters: 'Pastro filtrat',
    profileMissingBanner:
      'Plotësoni detajet e kompanisë për të shfaqur emrin, adresën, NIPT-in dhe llogarinë bankare në faturat e printuara.',
    setupProfileCta: 'Plotëso profilin',
    issueLabel: 'Lëshuar',
    dueLabel: 'Afati',
    itemsCountSingle: '1 artikull',
    itemsCountPlural: '{count} artikuj',
    previewPrint: 'PDF',
    previewPrintTitle: 'Parapamje & Printo PDF',
    duplicate: 'Dupliko',
    changeStatusTitle: 'Kliko për të ndryshuar statusin',

    // Company profile modal
    profileModalTitle: 'Profili i Kompanisë',
    profileModalHint:
      'Ruhet lokalisht dhe përfshihet automatikisht në çdo faturë që shikoni ose printoni.',
    fieldCompanyName: 'Emri i kompanisë / dërguesit',
    fieldCompanyNamePlaceholder: 'p.sh. Studio Shqip SH.P.K.',
    fieldAddress: 'Adresa',
    fieldAddressPlaceholder: 'Rruga, Qyteti, Shteti',
    fieldTaxId: 'NIPT / Nr. Fiskal (opsionale)',
    fieldTaxIdPlaceholder: 'p.sh. L12345678A',
    fieldEmail: 'Email (opsionale)',
    fieldEmailPlaceholder: 'fatura@kompania.com',
    fieldPhone: 'Telefoni (opsionale)',
    fieldPhonePlaceholder: '+355 ...',
    fieldBankDetails: 'Detajet bankare / IBAN (opsionale)',
    fieldBankDetailsPlaceholder: 'Emri i bankës, IBAN, SWIFT...',
    fieldDefaultCurrency: 'Monedha e parazgjedhur',
    fieldDefaultVat: 'TVSH e parazgjedhur (%)',

    // Invoice editor modal
    createInvoiceTitle: 'Faturë e Re',
    editInvoiceTitle: 'Ndrysho Faturën',
    fieldInvoiceNumber: 'Numri i faturës',
    fieldStatus: 'Statusi',
    fieldIssueDate: 'Data e lëshimit',
    fieldDueDate: 'Afati i pagesës',
    fieldCurrency: 'Monedha',
    fieldVatRate: 'Norma e TVSH (%)',
    sectionClient: 'Klienti (Faturuar për)',
    fieldClientName: 'Emri i klientit',
    fieldClientNamePlaceholder: 'p.sh. Kompania Shembull',
    fieldClientAddress: 'Adresa e klientit (opsionale)',
    fieldClientTaxId: 'NIPT i klientit (opsionale)',
    fieldClientEmail: 'Email i klientit (opsionale)',
    sectionItems: 'Artikujt / Shërbimet',
    addItem: 'Shto artikull',
    itemDescription: 'Përshkrimi',
    itemDescriptionPlaceholder: 'Përshkrimi i shërbimit ose produktit...',
    itemQty: 'Sasia',
    itemUnitPrice: 'Çmimi/njësi',
    itemTotal: 'Shuma',
    removeItem: 'Hiq artikullin',
    fieldNotes: 'Shënime / Kushtet e pagesës (opsionale)',
    fieldNotesPlaceholder:
      'Faleminderit për bashkëpunimin. Pagesa brenda 14 ditëve.',

    // Totals & printed invoice headings
    invoiceHeading: 'FATURË',
    billToHeading: 'Faturuar për',
    fromHeading: 'Nga',
    subtotalHeading: 'Nëntotali',
    vatHeading: 'TVSH',
    totalHeading: 'Totali',
    bankDetailsHeading: 'Detajet bankare',
    notesHeading: 'Shënime',
    taxIdPrefix: 'NIPT',
    printSavePdf: 'Printo / Ruaj si PDF',
    printPreviewTitle: 'Parapamja e Faturës',
    printLanguageNote:
      'Ndryshoni gjuhën EN/SQ në kokën e faqes për të ndryshuar gjuhën e faturës së printuar.',
    senderNotSet: 'Detajet e kompanisë suaj (plotësoni te Profili i Kompanisë)',

    // Delete confirm modal
    deleteInvoiceTitle: 'Të fshihet fatura?',
    deleteInvoiceDescription:
      'A jeni i sigurt që dëshironi të fshini faturën "{number}"? Ky veprim nuk mund të zhbëhet.',

    // Toasts
    toastProfileSaved: 'Profili i kompanisë u ruajt.',
    toastInvoiceCreated: 'Fatura {number} u krijua.',
    toastInvoiceUpdated: 'Fatura {number} u përditësua.',
    toastInvoiceDuplicated: 'U duplikua si {number}.',
    toastInvoiceDeleted: 'Fatura u fshi.',
    toastStatusChanged: 'U shënua si {status}.',
    toastError: 'Diçka shkoi keq. Provoni përsëri.',

    // Validation
    validationCompanyName: 'Ju lutem shkruani emrin e kompanisë.',
    validationAddress: 'Ju lutem shkruani adresën e kompanisë.',
    validationVat: 'TVSH duhet të jetë midis 0 dhe 100.',
    validationInvoiceNumber: 'Ju lutem shkruani numrin e faturës.',
    validationClientName: 'Ju lutem shkruani emrin e klientit.',
    validationIssueDate: 'Ju lutem zgjidhni një datë të vlefshme lëshimi.',
    validationDueDate: 'Ju lutem zgjidhni një datë të vlefshme afati.',
    validationDueBeforeIssue:
      'Afati i pagesës nuk mund të jetë para datës së lëshimit.',
    validationItemsRequired: 'Shtoni të paktën një artikull të vlefshëm.',
    validationItemFields:
      'Çdo artikull duhet të ketë përshkrim, sasi > 0 dhe çmim ≥ 0.',
  },
} as const;
