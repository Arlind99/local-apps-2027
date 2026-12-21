import { useAppTranslations, useLanguage } from '@local-apps/ui';
import {
  Archive,
  ArchiveRestore,
  Briefcase,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  PROJECT_COLOR_STYLES,
  type Currency,
  type Project,
  type TimeEntry,
} from '../db';
import { appTranslations } from '../i18n';
import {
  calculateAmount,
  formatCurrency,
  formatDurationShort,
} from '../utils/time';

export interface ProjectsTabProps {
  projects: Project[];
  entries: TimeEntry[];
  currency: Currency;
  onNewProject: () => void;
  onEditProject: (project: Project) => void;
  onToggleArchive: (project: Project) => Promise<void>;
  onDeleteProject: (project: Project, entryCount: number) => void;
}

export function ProjectsTab({
  projects,
  entries,
  currency,
  onNewProject,
  onEditProject,
  onToggleArchive,
  onDeleteProject,
}: ProjectsTabProps) {
  const { language, t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const [filter, setFilter] = useState<'active' | 'archived'>('active');

  const statsByProject = useMemo(() => {
    const map = new Map<
      number,
      { seconds: number; earned: number; count: number }
    >();
    for (const entry of entries) {
      const current = map.get(entry.projectId) ?? {
        seconds: 0,
        earned: 0,
        count: 0,
      };
      current.seconds += entry.durationSeconds;
      current.earned += calculateAmount(
        entry.durationSeconds,
        entry.hourlyRateSnapshot,
        entry.billable,
      );
      current.count += 1;
      map.set(entry.projectId, current);
    }
    return map;
  }, [entries]);

  const activeProjects = useMemo(
    () => projects.filter((p) => !p.archived),
    [projects],
  );
  const archivedProjects = useMemo(
    () => projects.filter((p) => p.archived),
    [projects],
  );

  const visibleProjects =
    filter === 'active' ? activeProjects : archivedProjects;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setFilter('active')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
              filter === 'active'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            <span>{appT.filterActive}</span>
            <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
              {activeProjects.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('archived')}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors sm:text-sm cursor-pointer ${
              filter === 'archived'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            <span>{appT.filterArchived}</span>
            {archivedProjects.length > 0 ? (
              <span className="rounded-full bg-zinc-200/80 px-1.5 py-0.5 text-[11px] font-bold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                {archivedProjects.length}
              </span>
            ) : null}
          </button>
        </div>

        <button
          type="button"
          onClick={onNewProject}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{appT.newProject}</span>
        </button>
      </div>

      {visibleProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            {filter === 'active' ? (
              <Briefcase className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Archive className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <h2 className="mt-4 text-base font-semibold">
            {filter === 'active'
              ? appT.emptyProjectsTitle
              : appT.emptyArchivedProjectsTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
            {filter === 'active'
              ? appT.emptyProjectsDescription
              : appT.emptyArchivedProjectsDescription}
          </p>
          {filter === 'active' ? (
            <button
              type="button"
              onClick={onNewProject}
              className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{appT.newProject}</span>
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visibleProjects.map((project) => {
            const style =
              PROJECT_COLOR_STYLES[project.color] ??
              PROJECT_COLOR_STYLES.emerald;
            const projStats =
              project.id !== undefined
                ? (statsByProject.get(project.id) ?? {
                    seconds: 0,
                    earned: 0,
                    count: 0,
                  })
                : { seconds: 0, earned: 0, count: 0 };

            const entryCountLabel =
              projStats.count === 1
                ? appT.projectEntriesSingle
                : appT.projectEntriesCount.replace(
                    '{count}',
                    String(projStats.count),
                  );

            return (
              <article
                key={project.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`h-3.5 w-3.5 shrink-0 rounded-full ${style.dot}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                          {project.name}
                        </h3>
                        {project.client ? (
                          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                            {project.client}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                      {formatCurrency(project.hourlyRate, currency, language)}
                      {appT.perHourSuffix}
                    </span>
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-zinc-50 px-3 py-2 dark:bg-zinc-950/60">
                      <span className="block text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        {appT.projectTrackedLabel}
                      </span>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                        {formatDurationShort(projStats.seconds)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-50 px-3 py-2 dark:bg-zinc-950/60">
                      <span className="block text-[10px] font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        {appT.projectEarnedLabel}
                      </span>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                        {formatCurrency(projStats.earned, currency, language)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span
                      className={`rounded-full px-2 py-0.5 font-medium ${
                        project.billable
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {project.billable
                        ? appT.billableDefault
                        : appT.nonBillableDefault}
                    </span>
                    <span className="text-zinc-400 dark:text-zinc-500">
                      · {entryCountLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditProject(project)}
                      aria-label={`${t.edit}: ${project.name}`}
                      title={t.edit}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onToggleArchive(project)}
                      aria-label={`${
                        project.archived
                          ? appT.restoreProject
                          : appT.archiveProject
                      }: ${project.name}`}
                      title={
                        project.archived
                          ? appT.restoreProject
                          : appT.archiveProject
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      {project.archived ? (
                        <ArchiveRestore
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(project, projStats.count)}
                      aria-label={`${t.delete}: ${project.name}`}
                      title={t.delete}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
