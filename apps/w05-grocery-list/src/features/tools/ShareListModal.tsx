import { useAppTranslations, useLanguage } from '@local-apps/ui';
import { Check, Copy, Link2, MessageSquare, QrCode, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type { GroceryItem } from '../../db';
import { appTranslations } from '../../i18n';
import {
  encodeListToShareUrl,
  formatListAsWhatsAppText,
} from '../../shared/utils/shareCodec';

interface ShareListModalProps {
  isOpen: boolean;
  onClose: () => void;
  listName: string;
  items: GroceryItem[];
}

export function ShareListModal({
  isOpen,
  onClose,
  listName,
  items,
}: ShareListModalProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';
  const appT = useAppTranslations(appTranslations);
  const [copiedType, setCopiedType] = useState<'text' | 'link' | null>(null);

  const shareUrl = useMemo(
    () => (isOpen ? encodeListToShareUrl(listName, items) : ''),
    [isOpen, listName, items],
  );
  const whatsappText = useMemo(
    () =>
      isOpen
        ? formatListAsWhatsAppText(
            listName,
            items,
            (cat) => (appT.categories as Record<string, string>)[cat] ?? cat,
            (unit) => (appT.units as Record<string, string>)[unit] ?? unit,
          )
        : '',
    [isOpen, listName, items, appT.categories, appT.units],
  );

  if (!isOpen) return null;

  const copyText = async (value: string, type: 'text' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      toast.success(isSq ? 'U kopjua!' : 'Copied!');
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      toast.error(isSq ? 'Kopjimi dështoi' : 'Copy failed');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <QrCode className="h-5 w-5 text-emerald-500" />
            {isSq ? 'Ndaj Listën (Pa Server)' : 'Share List (Serverless)'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-center rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800">
          {shareUrl.length <= 2200 ? (
            <QRCodeSVG value={shareUrl} size={180} level="M" />
          ) : (
            <p className="py-6 text-center text-xs text-zinc-500">
              {isSq
                ? 'Lista është shumë e madhe për QR; përdor linkun ose tekstin.'
                : 'List too large for QR; use the compressed link or text.'}
            </p>
          )}
          <p className="mt-2 text-center text-xs text-zinc-500">
            {isSq
              ? 'Skanoje me telefonin e familjarit për ta importuar direkt.'
              : 'Scan with another phone to import directly into IndexedDB.'}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => copyText(whatsappText, 'text')}
            className="btn-accent inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          >
            {copiedType === 'text' ? (
              <Check className="h-4 w-4" />
            ) : (
              <MessageSquare className="h-4 w-4" />
            )}
            <span>
              {isSq
                ? 'Kopjo si tekst (WhatsApp / Viber)'
                : 'Copy formatted text (WhatsApp)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => copyText(shareUrl, 'link')}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {copiedType === 'link' ? (
              <Check className="h-4 w-4 text-emerald-500" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
            <span>
              {isSq
                ? 'Kopjo Linkun e Kompresuar'
                : 'Copy Compressed Import Link'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const waUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;
              window.open(waUrl, '_blank', 'noopener,noreferrer');
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{isSq ? 'Hap direkt në WhatsApp' : 'Open directly in WhatsApp'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
