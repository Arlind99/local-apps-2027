import { useLanguage } from '@local-apps/ui';
import { useLiveQuery } from 'dexie-react-hooks';
import { Calendar, ChefHat, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  db,
  type GroceryCategory,
  type ItemUnit,
  type RecipeIngredient,
  type RecipeRecord,
} from '../../db';
import { parseSmartGroceryInput } from '../../shared/utils/smartParser';
import { addOrMergeListItem } from '../../utils/grocery';

interface RecipesAndMealPlannerTabProps {
  activeListId: number;
}

const DAYS = [
  { key: 'mon', sq: 'Hën', en: 'Mon' },
  { key: 'tue', sq: 'Mar', en: 'Tue' },
  { key: 'wed', sq: 'Mër', en: 'Wed' },
  { key: 'thu', sq: 'Enj', en: 'Thu' },
  { key: 'fri', sq: 'Pre', en: 'Fri' },
  { key: 'sat', sq: 'Sht', en: 'Sat' },
  { key: 'sun', sq: 'Die', en: 'Sun' },
];

export default function RecipesAndMealPlannerTab({
  activeListId,
}: RecipesAndMealPlannerTabProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';

  const recipes = useLiveQuery(() => db.recipes.toArray(), []) ?? [];
  const mealPlans = useLiveQuery(() => db.mealPlans.toArray(), []) ?? [];

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');

  const handleAddRecipe = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    const lines = ingredientsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const ingredients: RecipeIngredient[] = lines.map((line) => {
      const parsed = parseSmartGroceryInput(line);
      return {
        name: parsed.name,
        quantity: parsed.quantity,
        unit: parsed.unit as ItemUnit,
        category: parsed.suggestedCategory as GroceryCategory,
      };
    });

    await db.recipes.add({
      name: trimmed,
      category: category.trim() || (isSq ? 'Të përgjithshme' : 'General'),
      ingredients,
      createdAt: new Date().toISOString(),
    });

    setName('');
    setIngredientsText('');
    toast.success(isSq ? 'Receta u ruajt' : 'Recipe saved');
  };

  const handleAddIngredientsToList = async (recipe: RecipeRecord) => {
    for (const ing of recipe.ingredients) {
      await addOrMergeListItem({
        listId: activeListId,
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        category: ing.category,
      });
    }
    toast.success(
      isSq
        ? `U shtuan ${recipe.ingredients.length} përbërës nga "${recipe.name}"`
        : `Added ${recipe.ingredients.length} ingredients from "${recipe.name}"`,
    );
  };

  const handleAssignMeal = async (
    dayKey: string,
    mealSlot: 'lunch' | 'dinner',
    recipeId: number,
  ) => {
    const existing = mealPlans.find(
      (m) => m.dayKey === dayKey && m.mealSlot === mealSlot,
    );
    if (recipeId === 0) {
      if (existing?.id) await db.mealPlans.delete(existing.id);
      return;
    }
    if (existing?.id) {
      await db.mealPlans.update(existing.id, { recipeId });
    } else {
      await db.mealPlans.add({ dayKey, mealSlot, recipeId });
    }
  };

  const handleGenerateWeeklyList = async () => {
    let addedCount = 0;
    for (const entry of mealPlans) {
      const recipe = recipes.find((r) => r.id === entry.recipeId);
      if (!recipe) continue;
      for (const ing of recipe.ingredients) {
        await addOrMergeListItem({
          listId: activeListId,
          name: ing.name,
          quantity: ing.quantity,
          unit: ing.unit,
          category: ing.category,
        });
        addedCount += 1;
      }
    }
    toast.success(
      isSq
        ? `Lista javore u gjenerua (${addedCount} përbërës)`
        : `Weekly list generated (${addedCount} ingredients)`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Mini Recipe Keeper (REQ-08) */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
          <ChefHat className="h-5 w-5 text-emerald-500" />
          {isSq ? 'Ruajtës Recetash' : 'Mini Recipe Keeper'}
        </h2>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isSq ? 'Emri i recetës (p.sh. Pasta Pesto)' : 'Recipe name'}
            className="rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm sm:col-span-2 dark:border-zinc-700"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder={isSq ? 'Kategoria (p.sh. Dreka)' : 'Category (e.g. Lunch)'}
            className="rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
          />
        </div>
        <textarea
          rows={3}
          value={ingredientsText}
          onChange={(e) => setIngredientsText(e.target.value)}
          placeholder={
            isSq
              ? 'Përbërësit (nga 1 në rresht, p.sh.):\n500g makarona\n200g djathë\n1 pako pesto'
              : 'Ingredients (1 per line, e.g.):\n500g pasta\n200g cheese\n1 pack pesto'
          }
          className="mt-2 w-full rounded-xl border border-zinc-200 bg-transparent p-3 text-sm dark:border-zinc-700"
        />
        <button
          type="button"
          onClick={handleAddRecipe}
          className="btn-accent mt-2 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          <span>{isSq ? 'Ruaj Recetën' : 'Save Recipe'}</span>
        </button>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {recipes.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-zinc-200 p-3.5 dark:border-zinc-800"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold">{r.name}</h3>
                  <p className="text-xs text-zinc-500">
                    {r.category} • {r.ingredients.length}{' '}
                    {isSq ? 'përbërës' : 'ingredients'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!r.id) return;
                    await db.transaction('rw', db.recipes, db.mealPlans, async () => {
                      await db.mealPlans.where('recipeId').equals(r.id!).delete();
                      await db.recipes.delete(r.id!);
                    });
                    toast.success(isSq ? 'Receta u fshi' : 'Recipe deleted');
                  }}
                  className="rounded-lg p-1 text-zinc-400 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <ul className="mt-2 space-y-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                {r.ingredients.map((ing, i) => (
                  <li key={i}>
                    • {ing.quantity} {ing.unit} {ing.name}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => handleAddIngredientsToList(r)}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>
                  {isSq
                    ? 'Shto përbërësit në listë (1 klikim)'
                    : 'Add ingredients to list (1-click)'}
                </span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Weekly Meal Planner (REQ-24) */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Calendar className="h-5 w-5 text-emerald-500" />
            {isSq ? 'Planifikuesi Javor (Meal Planner)' : 'Weekly Meal Planner'}
          </h2>
          <button
            type="button"
            onClick={handleGenerateWeeklyList}
            disabled={mealPlans.length === 0}
            className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-40"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>
              {isSq ? 'Gjenero Listën Javore' : 'Generate Weekly List'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {DAYS.map((day) => {
            const lunch = mealPlans.find(
              (m) => m.dayKey === day.key && m.mealSlot === 'lunch',
            );
            const dinner = mealPlans.find(
              (m) => m.dayKey === day.key && m.mealSlot === 'dinner',
            );
            return (
              <div
                key={day.key}
                className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
              >
                <p className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400">
                  {isSq ? day.sq : day.en}
                </p>
                {(['lunch', 'dinner'] as const).map((slot) => {
                  const val = slot === 'lunch' ? lunch?.recipeId ?? 0 : dinner?.recipeId ?? 0;
                  return (
                    <div key={slot}>
                      <label className="block text-[11px] text-zinc-500">
                        {slot === 'lunch'
                          ? isSq
                            ? 'Dreka'
                            : 'Lunch'
                          : isSq
                            ? 'Darka'
                            : 'Dinner'}
                      </label>
                      <select
                        value={val}
                        onChange={(e) =>
                          handleAssignMeal(day.key, slot, Number(e.target.value))
                        }
                        className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-transparent px-2 py-1 text-xs dark:border-zinc-700"
                      >
                        <option value={0} className="dark:bg-zinc-900">
                          —
                        </option>
                        {recipes.map((r) => (
                          <option
                            key={r.id}
                            value={r.id}
                            className="dark:bg-zinc-900"
                          >
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
