import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Lock, Plus, Trash2, UserMinus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { CURRENCIES, type Currency, type Group, type Member } from '../db';
import { appTranslations } from '../i18n';

export interface EditableMemberDraft {
  key: string;
  id?: number;
  name: string;
}

export interface GroupSavePayload {
  groupId?: number;
  name: string;
  currency: Currency;
  members: { id?: number; name: string }[];
  removedMemberIds: number[];
}

export interface GroupModalProps {
  initialGroup: Group | null;
  initialMembers: Member[];
  memberIdsWithExpenses: Set<number>;
  onClose: () => void;
  onSave: (payload: GroupSavePayload) => Promise<void>;
  onRequestDelete?: () => void;
}

function makeDraftKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function GroupModal({
  initialGroup,
  initialMembers,
  memberIdsWithExpenses,
  onClose,
  onSave,
  onRequestDelete,
}: GroupModalProps) {
  const { t } = useLanguage();
  const appT = useAppTranslations(appTranslations);
  const isEditing = initialGroup !== null;

  const [groupName, setGroupName] = useState(initialGroup?.name ?? '');
  const [currency, setCurrency] = useState<Currency>(
    initialGroup?.currency ?? 'EUR',
  );
  const [memberDrafts, setMemberDrafts] = useState<EditableMemberDraft[]>(() =>
    initialMembers.map((member) => ({
      key: member.id !== undefined ? `id-${member.id}` : makeDraftKey(),
      id: member.id,
      name: member.name,
    })),
  );
  const [newMemberInput, setNewMemberInput] = useState('');
  const [quickMembersInput, setQuickMembersInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [memberError, setMemberError] = useState<string | null>(null);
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

  const handleAddMemberDraft = () => {
    const rawParts = newMemberInput
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    if (rawParts.length === 0) {
      setMemberError(appT.validationMemberEmpty);
      return;
    }

    const existingNames = new Set(
      memberDrafts.map((m) => m.name.trim().toLowerCase()),
    );
    const additions: EditableMemberDraft[] = [];

    for (const name of rawParts) {
      const lower = name.toLowerCase();
      if (existingNames.has(lower)) {
        if (rawParts.length === 1) {
          setMemberError(appT.validationMemberDuplicate);
          return;
        }
        continue;
      }
      existingNames.add(lower);
      additions.push({ key: makeDraftKey(), name });
    }

    if (additions.length > 0) {
      setMemberDrafts((prev) => [...prev, ...additions]);
      setNewMemberInput('');
      setMemberError(null);
      setError(null);
    }
  };

  const handleRemoveMemberDraft = (key: string) => {
    const target = memberDrafts.find((m) => m.key === key);
    if (!target) return;
    if (target.id !== undefined && memberIdsWithExpenses.has(target.id)) {
      return;
    }
    setMemberDrafts((prev) => prev.filter((m) => m.key !== key));
  };

  const handleRenameMemberDraft = (key: string, nextName: string) => {
    setMemberDrafts((prev) =>
      prev.map((m) => (m.key === key ? { ...m, name: nextName } : m)),
    );
    setMemberError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMemberError(null);

    const trimmedGroupName = groupName.trim();
    if (!trimmedGroupName) {
      setError(appT.validationGroupName);
      return;
    }

    // Merge any quick comma-separated entries (create mode) or pending single input
    const combinedDrafts: EditableMemberDraft[] = [...memberDrafts];
    const extraRaw = isEditing ? newMemberInput : `${quickMembersInput},${newMemberInput}`;
    const extraNames = extraRaw
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    const seenNames = new Set<string>();
    const finalMembers: { id?: number; name: string }[] = [];

    for (const draft of combinedDrafts) {
      const trimmed = draft.name.trim();
      if (!trimmed) {
        setMemberError(appT.validationMemberEmpty);
        return;
      }
      const lower = trimmed.toLowerCase();
      if (seenNames.has(lower)) {
        setMemberError(appT.validationMemberDuplicate);
        return;
      }
      seenNames.add(lower);
      finalMembers.push({ id: draft.id, name: trimmed });
    }

    for (const name of extraNames) {
      const lower = name.toLowerCase();
      if (seenNames.has(lower)) {
        continue;
      }
      seenNames.add(lower);
      finalMembers.push({ name });
    }

    if (finalMembers.length < 2) {
      setMemberError(appT.validationMinMembers);
      return;
    }

    const keptIds = new Set(
      finalMembers
        .map((m) => m.id)
        .filter((id): id is number => id !== undefined),
    );
    const removedMemberIds = initialMembers
      .map((m) => m.id)
      .filter((id): id is number => id !== undefined && !keptIds.has(id));

    setIsSaving(true);
    try {
      await onSave({
        groupId: initialGroup?.id,
        name: trimmedGroupName,
        currency,
        members: finalMembers,
        removedMemberIds,
      });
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
      aria-labelledby="group-modal-title"
      onClick={() => {
        if (!isSaving) {
          onClose();
        }
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2
            id="group-modal-title"
            className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {isEditing ? appT.manageGroupTitle : appT.createGroupTitle}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="group-name"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldGroupName}
              </label>
              <input
                id="group-name"
                type="text"
                value={groupName}
                onChange={(event) => {
                  setGroupName(event.target.value);
                  setError(null);
                }}
                placeholder={appT.fieldGroupNamePlaceholder}
                autoFocus
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
              />
              {error ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="group-currency"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                {appT.fieldCurrency}
              </label>
              <select
                id="group-currency"
                value={currency}
                onChange={(event) =>
                  setCurrency(event.target.value as Currency)
                }
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm font-medium text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500"
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {appT.fieldInitialMembers}
            </label>
            <p className="mb-2 text-xs text-zinc-500 dark:text-zinc-400">
              {appT.fieldInitialMembersHint}
            </p>

            {!isEditing ? (
              <input
                type="text"
                value={quickMembersInput}
                onChange={(event) => {
                  setQuickMembersInput(event.target.value);
                  setMemberError(null);
                }}
                placeholder={appT.quickAddMembersPlaceholder}
                className="mb-3 h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
              />
            ) : null}

            {memberDrafts.length > 0 ? (
              <ul className="mb-3 space-y-2">
                {memberDrafts.map((member) => {
                  const locked =
                    member.id !== undefined &&
                    memberIdsWithExpenses.has(member.id);
                  return (
                    <li
                      key={member.key}
                      className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 dark:border-zinc-800 dark:bg-zinc-950/60"
                    >
                      <input
                        type="text"
                        value={member.name}
                        onChange={(event) =>
                          handleRenameMemberDraft(
                            member.key,
                            event.target.value,
                          )
                        }
                        className="h-8 min-w-0 flex-1 bg-transparent text-sm text-zinc-900 focus:outline-none dark:text-zinc-100"
                      />
                      {locked ? (
                        <span
                          title={appT.memberHasExpensesTooltip}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-zinc-200/80 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                        >
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          <span className="hidden sm:inline">
                            {appT.memberHasExpensesBadge}
                          </span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRemoveMemberDraft(member.key)}
                          aria-label={`${t.delete}: ${member.name}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <UserMinus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}

            <div className="flex gap-2">
              <input
                type="text"
                value={newMemberInput}
                onChange={(event) => {
                  setNewMemberInput(event.target.value);
                  setMemberError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleAddMemberDraft();
                  }
                }}
                placeholder={appT.addMemberPlaceholder}
                className="h-9 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-zinc-500"
              />
              <button
                type="button"
                onClick={handleAddMemberDraft}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {appT.addMember}
              </button>
            </div>

            {memberError ? (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                {memberError}
              </p>
            ) : null}
          </div>

          {isEditing && onRequestDelete ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/20">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {appT.deleteGroupSectionTitle}
                  </p>
                  <p className="text-xs text-rose-600/80 dark:text-rose-400/80">
                    {appT.deleteGroupHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRequestDelete}
                  className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-800 dark:bg-zinc-900 dark:text-rose-300 dark:hover:bg-rose-950/60 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {appT.deleteGroup}
                </button>
              </div>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 cursor-pointer"
            >
              {isEditing ? appT.saveGroupChanges : appT.createGroupButton}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
