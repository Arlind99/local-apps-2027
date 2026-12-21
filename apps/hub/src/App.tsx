import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { ArrowUpRight, MessageSquarePlus, Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { publishedApps, type AppTier } from './apps';
import { appTranslations } from './i18n';

type TierFilter = 'all' | AppTier;

const TIER_STYLES: Record<AppTier, string> = {
  low: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  high: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300',
};

function HubContent() {
  const { language } = useLanguage();
  const appT = useAppTranslations(appTranslations);

  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');

  const getTierLabel = (tier: AppTier): string => {
    if (tier === 'low') return appT.tierLow;
    if (tier === 'medium') return appT.tierMedium;
    return appT.tierHigh;
  };

  const filteredApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return publishedApps.filter((app) => {
      if (tierFilter !== 'all' && app.tier !== tierFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      const haystacks = [
        app.title.en,
        app.title.sq,
        app.description.en,
        app.description.sq,
        app.category.en,
        app.category.sq,
        app.slug,
      ];

      return haystacks.some((value) => value.toLowerCase().includes(query));
    });
  }, [searchQuery, tierFilter]);

  const hasFilters = searchQuery.trim() !== '' || tierFilter !== 'all';

  const countLabel =
    publishedApps.length === 1
      ? appT.appsCountSingle
      : appT.appsCountPlural.replace('{count}', String(publishedApps.length));

  const tierFilters: { id: TierFilter; label: string }[] = [
    { id: 'all', label: appT.tierAll },
    { id: 'low', label: appT.tierLow },
    { id: 'medium', label: appT.tierMedium },
    { id: 'high', label: appT.tierHigh },
  ];

  return (
    <AppLayout appTitle={appT.appName} appId="hub">
      <div className="space-y-8">
        {/* Hero */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {appT.heroBadge}
            </span>
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {countLabel}
            </span>
          </div>

          <h2 className="mt-4 max-w-2xl text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl">
            {appT.heroTitle}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base">
            {appT.heroDescription}
          </p>
        </section>

        {/* Search & Tier Filters */}
        <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={appT.searchPlaceholder}
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {tierFilters.map((filter) => {
              const selected = tierFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setTierFilter(filter.id)}
                  className={`inline-flex h-9 items-center rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Apps Grid */}
        <section>
          {filteredApps.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
              <h3 className="text-base font-semibold">
                {appT.noMatchesTitle}
              </h3>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                {appT.noMatchesDescription}
              </p>
              {hasFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setTierFilter('all');
                  }}
                  className="mt-4 inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {appT.resetFilters}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredApps.map((app) => (
                <a
                  key={app.slug}
                  href={app.href}
                  className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition-all hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {appT.weekLabel.replace('{week}', String(app.week))}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TIER_STYLES[app.tier]}`}
                        >
                          {getTierLabel(app.tier)}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        {app.category[language]}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-semibold text-zinc-900 transition-colors group-hover:text-zinc-700 dark:text-zinc-100 dark:group-hover:text-white">
                      {app.title[language]}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {app.description[language]}
                    </p>
                  </div>

                  <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    <span>{appT.openApp}</span>
                    <ArrowUpRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>

        {/* Request an App Placeholder */}
        <section className="rounded-2xl border border-dashed border-zinc-300 bg-white/80 p-6 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <MessageSquarePlus className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {appT.requestTitle}
                </h3>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {appT.requestDescription}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => toast.info(appT.requestToast)}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span>{appT.requestButton}</span>
            </button>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <HubContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}
