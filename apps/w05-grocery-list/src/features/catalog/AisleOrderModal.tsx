import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useLanguage } from '@local-apps/ui';
import { GripVertical, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { db, type CategoryRecord } from '../../db';
import { getCategoryVisual } from '../../shared/utils/categoryVisuals';

interface AisleOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategoryRecord[];
}

function SortableCategoryRow({
  cat,
  isSq,
  onDelete,
}: {
  cat: CategoryRecord;
  isSq: boolean;
  onDelete: (cat: CategoryRecord) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: cat.key });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  const visual = getCategoryVisual(cat.key);
  const Icon = visual.icon;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={isSq ? 'Tërhiq për renditje' : 'Drag handle'}
          className="cursor-grab touch-none rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 active:cursor-grabbing dark:hover:bg-zinc-800"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <span
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-white"
          style={{ backgroundColor: cat.color || visual.color }}
        >
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-sm font-semibold">
          {isSq ? cat.labelSq : cat.labelEn}
        </span>
      </div>
      {cat.isCustom ? (
        <button
          type="button"
          onClick={() => onDelete(cat)}
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-500"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ) : (
        <span className="text-xs text-zinc-400 tabular-nums">#{cat.aisleOrder}</span>
      )}
    </div>
  );
}

export function AisleOrderModal({
  isOpen,
  onClose,
  categories,
}: AisleOrderModalProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#10B981');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
  );

  if (!isOpen) return null;

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = categories.findIndex((c) => c.key === active.id);
    const newIndex = categories.findIndex((c) => c.key === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(categories, oldIndex, newIndex);
    await db.transaction('rw', db.categories, async () => {
      for (let i = 0; i < reordered.length; i++) {
        const c = reordered[i];
        if (c.id) {
          await db.categories.update(c.id, { aisleOrder: i + 1 });
        }
      }
    });
  };

  const handleAddCategory = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const key = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!key) return;
    const exists = categories.some((c) => c.key === key);
    if (exists) {
      toast.error(isSq ? 'Kategoria ekziston' : 'Category already exists');
      return;
    }
    await db.categories.add({
      key,
      labelSq: trimmed,
      labelEn: trimmed,
      icon: 'Tag',
      color: newColor,
      aisleOrder: categories.length + 1,
      isCustom: true,
    });
    setNewName('');
    toast.success(isSq ? 'Kategoria u shtua' : 'Category added');
  };

  const handleDelete = async (cat: CategoryRecord) => {
    if (!cat.id || !cat.isCustom) return;
    await db.categories.delete(cat.id);
    toast.success(isSq ? 'Kategoria u fshi' : 'Category deleted');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">
              {isSq ? 'Radhitja e Rafteve' : 'Aisle Order & Categories'}
            </h2>
            <p className="text-xs text-zinc-500">
              {isSq
                ? 'Tërhiq ikonën majtas për t’i radhitur sipas marketit.'
                : 'Drag the handle to match your supermarket layout.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={categories.map((c) => c.key)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-1.5">
              {categories.map((cat) => (
                <SortableCategoryRow
                  key={cat.key}
                  cat={cat}
                  isSq={isSq}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        <div className="mt-4 border-t border-zinc-200 pt-3 dark:border-zinc-800">
          <p className="mb-2 text-xs font-semibold text-zinc-500">
            {isSq ? 'Shto kategori të re' : 'Add custom category'}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              className="h-9 w-9 cursor-pointer rounded-lg border border-zinc-200 bg-transparent p-0.5 dark:border-zinc-700"
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCategory();
                }
              }}
              placeholder={isSq ? 'p.sh. Bio / Farmaci' : 'e.g. Organic / Pharmacy'}
              className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="btn-accent inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>{isSq ? 'Shto' : 'Add'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
