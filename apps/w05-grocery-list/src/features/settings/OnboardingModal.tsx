import { useLanguage } from '@local-apps/ui';
import { Check, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { CURRENCIES, type Currency, type FeaturePreset } from '../../db';
import { useFeatures } from './FeatureContext';

export function OnboardingModal() {
  const { language, toggleLanguage } = useLanguage();
  const isSq = language === 'sq';
  const { settings, ready, updateSettings, applyPreset } = useFeatures();
  const [selectedPreset, setSelectedPreset] =
    useState<Exclude<FeaturePreset, 'custom'>>('standard');
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>(
    settings.currency ?? 'EUR',
  );

  if (!ready || settings.onboardingCompleted) return null;

  const handleFinish = async () => {
    await applyPreset(selectedPreset);
    await updateSettings({
      currency: selectedCurrency,
      onboardingCompleted: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mb-4 flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <Sparkles className="h-6 w-6" />
          <h2 className="text-lg font-bold">
            {isSq ? 'Mirë se vini në Smart Grocery List' : 'Welcome to Smart Grocery List'}
          </h2>
        </div>
        <p className="mb-4 text-xs text-zinc-500">
          {isSq
            ? '100% lokal, pa llogari, pa reklama. Zgjidh stilin tënd në 3 sekonda:'
            : '100% local, zero account, zero ads. Choose your style in 3 seconds:'}
        </p>

        {/* Step 1: Language & Currency */}
        <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-zinc-200 p-3 dark:border-zinc-800">
          <button
            type="button"
            onClick={toggleLanguage}
            className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-semibold dark:border-zinc-700"
          >
            {isSq ? 'Gjuha: Shqip (SQ)' : 'Language: English (EN)'}
          </button>
          <div className="flex items-center gap-1">
            {CURRENCIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCurrency(c)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  selectedCurrency === c
                    ? 'bg-emerald-600 text-white'
                    : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Preset */}
        <div className="space-y-2">
          {(
            [
              {
                id: 'minimalist',
                title: 'Minimalist',
                desc: isSq
                  ? 'Vetëm lista e pastër pa çmime e pa grafikë.'
                  : 'Clean checklist without prices or charts.',
              },
              {
                id: 'standard',
                title: isSq ? 'Standard (Rekomanduar)' : 'Standard (Recommended)',
                desc: isSq
                  ? 'Çmime, buxhet, lista të shumta & analitikë.'
                  : 'Prices, budget bar, multi-lists & analytics.',
              },
              {
                id: 'pro',
                title: 'Pro',
                desc: isSq
                  ? 'Receta, qilari, skaner barkodesh, kartela & krahasim çmimesh.'
                  : 'Recipes, pantry, barcode scanner, loyalty cards & price tracking.',
              },
            ] as { id: Exclude<FeaturePreset, 'custom'>; title: string; desc: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedPreset(opt.id)}
              className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                selectedPreset === opt.id
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-zinc-200 dark:border-zinc-800'
              }`}
            >
              <div>
                <p className="text-sm font-bold">{opt.title}</p>
                <p className="text-xs text-zinc-500">{opt.desc}</p>
              </div>
              {selectedPreset === opt.id ? (
                <Check className="h-5 w-5 shrink-0 text-emerald-500" />
              ) : null}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleFinish}
          className="btn-accent mt-5 w-full rounded-2xl py-3 text-sm font-bold"
        >
          {isSq ? 'Fillo Përdorimin' : 'Get Started'}
        </button>
      </div>
    </div>
  );
}
