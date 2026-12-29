import { useLanguage } from '@local-apps/ui';
import { ListPlus, Mic, MicOff, Plus, ScanBarcode } from 'lucide-react';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import type { Currency } from '../../db';
import { triggerHaptic } from '../../shared/hooks/useHaptics';
import { parseSmartGroceryInput, type SmartParseResult } from '../../shared/utils/smartParser';
import { formatCurrency } from '../../utils/grocery';

interface ThumbQuickAddBarProps {
  currency: Currency;
  showPrices: boolean;
  enableVoice: boolean;
  enableBarcode: boolean;
  inStoreMode?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onAddParsed: (parsed: SmartParseResult) => Promise<void>;
  onOpenAddModal?: (initialName?: string) => void;
  onOpenBarcodeScanner?: () => void;
}

export function ThumbQuickAddBar({
  currency,
  showPrices,
  enableVoice,
  enableBarcode,
  inStoreMode = false,
  inputRef,
  onAddParsed,
  onOpenAddModal,
  onOpenBarcodeScanner,
}: ThumbQuickAddBarProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const parsed = useMemo(() => parseSmartGroceryInput(text), [text]);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition,
    );

  const handleToggleVoice = () => {
    if (!speechSupported) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      (window as unknown as Record<string, new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      }>).SpeechRecognition ||
      (window as unknown as Record<string, new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      }>).webkitSpeechRecognition;

    const rec = new SpeechRecognitionCtor();
    rec.lang = isSq ? 'sq-AL' : 'en-US';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setText(transcript);
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!parsed.name.trim()) return;
    triggerHaptic(10);
    await onAddParsed(parsed);
    setText('');
  };

  return (
    <div
      className={`fixed right-0 left-0 z-30 border-t border-zinc-200 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 sm:bottom-0 ${
        inStoreMode ? 'bottom-0' : 'bottom-16'
      }`}
    >
      <div className="mx-auto max-w-5xl">
        {/* Live Smart Parse Chips (REQ-39) */}
        {text.trim().length > 0 ? (
          <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-300 tabular-nums">
              {parsed.quantity} {parsed.unit}
            </span>
            <span className="rounded-full bg-zinc-200 px-2.5 py-0.5 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
              {parsed.name}
            </span>
            {showPrices && parsed.estimatedPrice !== null ? (
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-700 dark:text-amber-300 tabular-nums">
                {formatCurrency(parsed.estimatedPrice, currency, language)}
              </span>
            ) : null}
            <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-indigo-700 dark:text-indigo-300">
              {parsed.suggestedCategory}
            </span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              isSq
                ? 'Shto shpejt: p.sh. "2 kg banane 1.40"...'
                : 'Quick add: e.g. "2 kg bananas 1.40"...'
            }
            className="min-w-0 flex-1 rounded-2xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
          />

          {enableVoice && speechSupported ? (
            <button
              type="button"
              onClick={handleToggleVoice}
              title={isSq ? 'Dikto me zë' : 'Voice input'}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition ${
                listening
                  ? 'animate-pulse border-rose-500 bg-rose-500 text-white'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              {listening ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>
          ) : null}

          {enableBarcode && onOpenBarcodeScanner ? (
            <button
              type="button"
              onClick={onOpenBarcodeScanner}
              title={isSq ? 'Skano barkod' : 'Scan barcode'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            >
              <ScanBarcode className="h-4 w-4" />
            </button>
          ) : null}

          {onOpenAddModal ? (
            <button
              type="button"
              onClick={() => {
                const draft = text.trim();
                setText('');
                onOpenAddModal(draft || undefined);
              }}
              title={isSq ? 'Shto produkt me formë' : 'Add item with form'}
              aria-label={isSq ? 'Shto produkt me formë' : 'Add item with form'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
            >
              <ListPlus className="h-4 w-4" />
            </button>
          ) : null}

          <button
            type="submit"
            disabled={!text.trim()}
            className="btn-accent inline-flex h-10 shrink-0 items-center gap-1 rounded-2xl px-4 text-sm font-semibold disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{isSq ? 'Shto' : 'Add'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
