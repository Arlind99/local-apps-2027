import {
  AppLayout,
  LanguageProvider,
  useAppTranslations,
  useLanguage,
} from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Database, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Toaster, toast } from 'sonner';
import { APP_ID, db } from './db';
import { appTranslations } from './i18n';

function StarterContent() {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const [title, setTitle] = useState('');

  const items = useLiveQuery(
    () => db.items.orderBy('id').reverse().toArray(),
    [],
  );

  const handleAddItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      return;
    }

    await db.items.add({
      title: trimmed,
      createdAt: new Date().toISOString(),
    });
    setTitle('');
    toast.success(appT.itemAdded);
  };

  const handleDeleteItem = async (id: number | undefined) => {
    if (id === undefined) {
      return;
    }
    await db.items.delete(id);
    toast.success(appT.itemDeleted);
  };

  const features = [
    appT.featureI18n,
    appT.featureTheme,
    appT.featureDexie,
    appT.featureBackup,
    appT.featureDonate,
  ];

  const count = items?.length ?? 0;

  return (
    <AppLayout appTitle={appT.appName} appId={APP_ID} db={db}>
      <div className="space-y-6">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                <Database className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-semibold">{appT.demoTitle}</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {appT.subtitle}
                </p>
              </div>
            </div>
            <span className="mt-2 inline-flex w-fit items-center rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 sm:mt-0">
              {appT.itemCount.replace('{count}', String(count))}
            </span>
          </div>

          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
            {appT.demoDescription}
          </p>

          <form onSubmit={handleAddItem} className="mt-4 flex gap-2">
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={appT.inputPlaceholder}
              className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
            />
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t.add}</span>
            </button>
          </form>

          <div className="mt-4">
            {count === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-200 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                {appT.emptyState}
              </div>
            ) : (
              <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                {items?.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {item.title}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      aria-label={`${t.delete}: ${item.title}`}
                      title={t.delete}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            {appT.featuresTitle}
          </h2>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {features.map((feature) => (
              <li
                key={feature}
                className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300"
              >
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppLayout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <StarterContent />
      <Toaster position="bottom-center" richColors />
    </LanguageProvider>
  );
}
