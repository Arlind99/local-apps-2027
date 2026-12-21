export const appTranslations = {
  en: {
    appName: 'Read-It-Later',

    // Summary Strip
    statUnread: 'Unread',
    statRead: 'Read',
    statTags: 'Total Tags',

    // Quick Add Bar
    quickUrlPlaceholder: 'Paste a link to save for later (e.g. example.com/article)...',
    saveUrl: 'Save',
    addDetails: 'Details',
    duplicateWarning: 'This URL is already saved in your library.',

    // Tabs
    tabUnread: 'Unread',
    tabRead: 'Read',
    tabFavorites: 'Favorites',
    tabAll: 'All',

    // Search & Filters
    searchPlaceholder: 'Search titles, URLs, notes, or tags...',
    allCategories: 'All types',
    allTags: 'All tags',
    clearFilters: 'Clear filters',

    // Bookmark Card Actions
    markRead: 'Mark Read',
    markUnread: 'Mark Unread',
    favoriteAdd: 'Add to favorites',
    favoriteRemove: 'Remove from favorites',
    copyUrl: 'Copy URL',
    editBookmark: 'Edit',
    deleteBookmark: 'Delete',
    openLinkTitle: 'Open link in new tab',
    savedOn: 'Saved {date}',
    readOn: 'Read {date}',

    // Empty States
    emptyLibraryTitle: 'Your reading list is empty',
    emptyLibraryDescription:
      'Paste any link above to save it offline-first with categories, tags, and personal notes.',
    emptyUnreadTitle: 'All caught up!',
    emptyUnreadDescription: 'No unread links right now. Paste a URL above to save something new.',
    emptyReadTitle: 'Nothing finished yet',
    emptyReadDescription: 'Items you mark as Read will appear here for easy reference.',
    emptyFavoritesTitle: 'No favorites yet',
    emptyFavoritesDescription: 'Star important articles, tools, or docs to keep them handy here.',
    emptyFilteredTitle: 'No matching links',
    emptyFilteredDescription: 'Try clearing your search query or selected category/tag filters.',

    // Add / Edit Modal
    addModalTitle: 'Save Link',
    editModalTitle: 'Edit Link',
    fieldUrl: 'URL',
    fieldUrlPlaceholder: 'https://example.com/article',
    fieldTitle: 'Title (optional)',
    fieldTitlePlaceholder: 'Auto-filled from domain if left blank',
    fieldCategory: 'Category',
    fieldTags: 'Tags (comma or space separated)',
    fieldTagsPlaceholder: 'e.g. dev, linux, design',
    suggestedTags: 'Existing tags',
    fieldNote: 'Note (optional)',
    fieldNotePlaceholder: 'Why you saved it or key takeaway...',
    fieldFavorite: 'Mark as favorite',
    validationUrl: 'Please enter a valid http:// or https:// URL.',

    // Delete Modal
    deleteModalTitle: 'Delete Saved Link?',
    deleteModalDescription:
      'Permanently remove "{title}" from your reading list?',
    deleteConfirm: 'Delete Link',

    // Toasts
    toastSaved: 'Saved to Unread.',
    toastDuplicateSaved: 'Added again (URL already existed).',
    toastUpdated: 'Link updated.',
    toastDeleted: 'Link deleted.',
    toastMarkedRead: 'Marked as read.',
    toastMarkedUnread: 'Moved back to Unread.',
    toastCopied: 'URL copied to clipboard.',
    toastError: 'Something went wrong. Please try again.',

    categories: {
      article: 'Article',
      video: 'Video',
      tool: 'Tool',
      docs: 'Docs',
      podcast: 'Podcast',
      other: 'Other',
    },
  },
  sq: {
    appName: 'Read-It-Later',

    // Summary Strip
    statUnread: 'Pa Lexuar',
    statRead: 'Të Lexuara',
    statTags: 'Etiketa',

    // Quick Add Bar
    quickUrlPlaceholder: 'Ngjitni një link për ta ruajtur (p.sh. example.com/artikull)...',
    saveUrl: 'Ruaj',
    addDetails: 'Detaje',
    duplicateWarning: 'Ky link ekziston tashmë në listën tuaj.',

    // Tabs
    tabUnread: 'Pa Lexuar',
    tabRead: 'Të Lexuara',
    tabFavorites: 'Të Preferuara',
    tabAll: 'Të Gjitha',

    // Search & Filters
    searchPlaceholder: 'Kërko tituj, URL, shënime ose etiketa...',
    allCategories: 'Të gjitha llojet',
    allTags: 'Të gjitha etiketat',
    clearFilters: 'Pastro filtrat',

    // Bookmark Card Actions
    markRead: 'Shëno të Lexuar',
    markUnread: 'Shëno Pa Lexuar',
    favoriteAdd: 'Shto te të preferuarat',
    favoriteRemove: 'Hiq nga të preferuarat',
    copyUrl: 'Kopjo URL',
    editBookmark: 'Ndrysho',
    deleteBookmark: 'Fshi',
    openLinkTitle: 'Hap linkun në skedë të re',
    savedOn: 'Ruajtur {date}',
    readOn: 'Lexuar {date}',

    // Empty States
    emptyLibraryTitle: 'Lista e leximit është bosh',
    emptyLibraryDescription:
      'Ngjitni një link më sipër për ta ruajtur lokalisht me kategori, etiketa dhe shënime personale.',
    emptyUnreadTitle: 'I keni lexuar të gjitha!',
    emptyUnreadDescription: 'Nuk ka linke të palexuara tani. Ngjitni një URL më sipër për të ruajtur diçka të re.',
    emptyReadTitle: 'Ende asgjë e përfunduar',
    emptyReadDescription: 'Linket që i shënoni si të Lexuara do të shfaqen këtu.',
    emptyFavoritesTitle: 'Ende nuk ka të preferuara',
    emptyFavoritesDescription: 'Shënoni me yll artikujt ose mjetet e rëndësishme për t’i gjetur lehtë.',
    emptyFilteredTitle: 'Asnjë link nuk përputhet',
    emptyFilteredDescription: 'Provoni të pastroni kërkimin ose filtrat e kategorisë/etiketës.',

    // Add / Edit Modal
    addModalTitle: 'Ruaj Link',
    editModalTitle: 'Ndrysho Linkun',
    fieldUrl: 'URL',
    fieldUrlPlaceholder: 'https://example.com/artikull',
    fieldTitle: 'Titulli (opsionale)',
    fieldTitlePlaceholder: 'Plotësohet nga domeni nëse lihet bosh',
    fieldCategory: 'Kategoria',
    fieldTags: 'Etiketa (ndarë me presje ose hapësirë)',
    fieldTagsPlaceholder: 'p.sh. dev, linux, dizajn',
    suggestedTags: 'Etiketa ekzistuese',
    fieldNote: 'Shënim (opsionale)',
    fieldNotePlaceholder: 'Pse e ruajtët ose ideja kryesore...',
    fieldFavorite: 'Shëno si të preferuar',
    validationUrl: 'Ju lutem shkruani një URL të vlefshme http:// ose https://.',

    // Delete Modal
    deleteModalTitle: 'Të fshihet linku i ruajtur?',
    deleteModalDescription:
      'Të hiqet përgjithmonë "{title}" nga lista e leximit?',
    deleteConfirm: 'Fshi Linkun',

    // Toasts
    toastSaved: 'U ruajt te Pa Lexuar.',
    toastDuplicateSaved: 'U shtua përsëri (URL ekzistonte).',
    toastUpdated: 'Linku u përditësua.',
    toastDeleted: 'Linku u fshi.',
    toastMarkedRead: 'U shënua si i lexuar.',
    toastMarkedUnread: 'U rikthye te Pa Lexuar.',
    toastCopied: 'URL u kopjua.',
    toastError: 'Diçka shkoi keq. Provoni përsëri.',

    categories: {
      article: 'Artikull',
      video: 'Video',
      tool: 'Mjet',
      docs: 'Dokumentim',
      podcast: 'Podkast',
      other: 'Tjetër',
    },
  },
} as const;
