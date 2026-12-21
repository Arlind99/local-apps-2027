import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { AlertCircle, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  BOOKMARK_CATEGORIES,
  type Bookmark,
  type BookmarkCategory,
} from '../db';
import { appTranslations } from '../i18n';
import {
  buildFallbackTitle,
  normalizeUrl,
  parseTags,
  type TagCount,
} from '../utils/links';

export interface BookmarkPayload {
  id?: number;
  url: string;
  title: string;
  note?: string;
  category: BookmarkCategory;
  tags: string[];
  favorite: boolean;
}

export interface BookmarkModalProps {
  bookmark: Bookmark | null;
  initialUrl?: string;
  existingUrls: Set<string>;
  tagSuggestions: TagCount[];
  onClose: () => void;
  onSave: (payload: BookmarkPayload, isDuplicate: boolean) => Promise<void>;
}

export function BookmarkModal({
  bookmark,
  initialUrl,
  existingUrls,
  tagSuggestions,
  onClose,
  onSave,
}: BookmarkModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const isEditing = bookmark !== null;

  const [urlInput, setUrlInput] = useState(bookmark?.url ?? initialUrl ?? '');
  const [title, setTitle] = useState(bookmark?.title ?? '');
  const [category, setCategory] = useState<BookmarkCategory>(
    bookmark?.category ?? 'article',
  );
  const [tagsInput, setTagsInput] = useState(
    bookmark ? bookmark.tags.join(', ') : '',
  );
  const [note, setNote] = useState(bookmark?.note ?? '');
  const [favorite, setFavorite] = useState(bookmark?.favorite ?? false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSaving, onClose]);

  const parsedCurrentTags = useMemo(() => parseTags(tagsInput), [tagsInput]);

  const normalizedCandidate = useMemo(
    () => normalizeUrl(urlInput),
    [urlInput],
  );

  const isDuplicate = useMemo(() => {
    if (!normalizedCandidate) return false;
    if (isEditing && bookmark?.url === normalizedCandidate) return false;
    return existingUrls.has(normalizedCandidate);
  }, [normalizedCandidate, isEditing, bookmark, existingUrls]);

  const handleToggleTagSuggestion = (tag: string) => {
    const current = new Set(parsedCurrentTags);
    if (current.has(tag)) {
      current.delete(tag);
    } else {
      current.add(tag);
    }
    setTagsInput(Array.from(current).join(', '));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = normalizeUrl(urlInput);
    if (!normalized) {
      setUrlError(appT.validationUrl);
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          id: bookmark?.id,
          url: normalized,
          title: title.trim() || buildFallbackTitle(normalized),
          note: note.trim() || undefined,
          category,
          tags: parsedCurrentTags,
          favorite,
        },
        isDuplicate,
      );
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookmark-modal-title"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id="bookmark-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.editModalTitle : appT.addModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label={t.close}
            className="rounded-lg p-1 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* URL */}
          <div>
            <label
              htmlFor="bookmark-url"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldUrl}
            </label>
            <input
              id="bookmark-url"
              type="url"
              value={urlInput}
              onChange={(event) => {
                setUrlInput(event.target.value);
                if (urlError) setUrlError(null);
              }}
              placeholder={appT.fieldUrlPlaceholder}
              autoFocus={!isEditing && !initialUrl}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 dark:focus:bg-zinc-950"
            />
            {urlError ? (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {urlError}
              </p>
            ) : null}
            {isDuplicate ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{appT.duplicateWarning}</span>
              </p>
            ) : null}
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="bookmark-title"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldTitle}
            </label>
            <input
              id="bookmark-title"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={appT.fieldTitlePlaceholder}
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 dark:focus:bg-zinc-950"
            />
          </div>

          {/* Category */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {appT.fieldCategory}
            </span>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label={appT.fieldCategory}
            >
              {BOOKMARK_CATEGORIES.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setCategory(cat)}
                    className={`h-9 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {appT.categories[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tags + Existing Autocomplete Chips */}
          <div>
            <label
              htmlFor="bookmark-tags"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldTags}
            </label>
            <input
              id="bookmark-tags"
              type="text"
              value={tagsInput}
              onChange={(event) => setTagsInput(event.target.value)}
              placeholder={appT.fieldTagsPlaceholder}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              className="h-11 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 dark:focus:bg-zinc-950"
            />
            {tagSuggestions.length > 0 ? (
              <div className="mt-2">
                <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {appT.suggestedTags}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {tagSuggestions.slice(0, 12).map(({ tag }) => {
                    const active = parsedCurrentTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleTagSuggestion(tag)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        #{tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Note */}
          <div>
            <label
              htmlFor="bookmark-note"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              {appT.fieldNote}
            </label>
            <textarea
              id="bookmark-note"
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={appT.fieldNotePlaceholder}
              className="w-full resize-none rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500 dark:focus:bg-zinc-950"
            />
          </div>

          {/* Favorite Toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950/50">
            <span className="inline-flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-200">
              <Star
                className={`h-4 w-4 ${favorite ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'}`}
                aria-hidden="true"
              />
              {appT.fieldFavorite}
            </span>
            <input
              type="checkbox"
              checked={favorite}
              onChange={(event) => setFavorite(event.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
          </label>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex h-11 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
