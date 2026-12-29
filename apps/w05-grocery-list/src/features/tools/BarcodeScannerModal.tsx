import { useLanguage } from '@local-apps/ui';
import { Html5Qrcode } from 'html5-qrcode';
import { ScanBarcode, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { toast } from 'sonner';
import { db } from '../../db';
import { addOrMergeListItem } from '../../utils/grocery';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeListId: number;
}

export default function BarcodeScannerModal({
  isOpen,
  onClose,
  activeListId,
}: BarcodeScannerModalProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';
  const regionId = `barcode-reader-${useId().replace(/:/g, '')}`;

  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || scannedCode) return;

    let scanner: Html5Qrcode | null = null;
    let stopped = false;

    const start = async () => {
      try {
        scanner = new Html5Qrcode(regionId);
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 140 } },
          async (decodedText) => {
            if (stopped) return;
            stopped = true;
            await scanner?.stop().catch(() => {});

            const existing = await db.catalog
              .where('barcode')
              .equals(decodedText)
              .first();

            if (existing) {
              await addOrMergeListItem({
                listId: activeListId,
                name: existing.displayName,
                quantity: 1,
                unit: existing.defaultUnit,
                estimatedPrice: existing.lastPrice,
                category: existing.category,
              });
              toast.success(`+ ${existing.displayName} (${decodedText})`);
              onClose();
            } else {
              setScannedCode(decodedText);
            }
          },
          () => {},
        );
      } catch (err) {
        setCameraError(
          err instanceof Error
            ? err.message
            : isSq
              ? 'Kamera nuk mund të hapet'
              : 'Camera unavailable',
        );
      }
    };

    start();

    return () => {
      stopped = true;
      scanner?.stop().catch(() => {});
    };
  }, [isOpen, scannedCode, regionId, activeListId, onClose, isSq]);

  if (!isOpen) return null;

  const handleBindAndAdd = async () => {
    if (!scannedCode || !newName.trim()) return;
    const price = Number(newPrice.replace(',', '.')) || 0;
    const trimmed = newName.trim();
    const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ');

    const existingByName = await db.catalog
      .where('normalizedName')
      .equals(normalized)
      .first();

    if (existingByName?.id) {
      await db.catalog.update(existingByName.id, {
        barcode: scannedCode,
        lastPrice: price > 0 ? price : existingByName.lastPrice,
        lastUsedAt: new Date().toISOString(),
      });
    } else {
      await db.catalog.add({
        normalizedName: normalized,
        displayName: trimmed,
        lastPrice: price,
        defaultUnit: 'pcs',
        category: 'other',
        useCount: 1,
        lastUsedAt: new Date().toISOString(),
        barcode: scannedCode,
        priceHistory: price > 0 ? [{ price, date: new Date().toISOString() }] : [],
      });
    }

    await addOrMergeListItem({
      listId: activeListId,
      name: trimmed,
      quantity: 1,
      unit: 'pcs',
      estimatedPrice: price,
    });

    toast.success(
      isSq
        ? `"${trimmed}" u lidh me barkodin dhe u shtua!`
        : `"${trimmed}" bound to barcode and added!`,
    );
    setScannedCode(null);
    setNewName('');
    setNewPrice('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-950 p-5 text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <ScanBarcode className="h-5 w-5 text-emerald-400" />
            {isSq ? 'Skaneri i Barkodeve Offline' : 'Offline Barcode Scanner'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-zinc-400 hover:bg-zinc-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!scannedCode ? (
          <div>
            {cameraError ? (
              <p className="rounded-xl bg-rose-500/15 p-3 text-xs text-rose-300">
                {cameraError}
              </p>
            ) : (
              <div
                id={regionId}
                className="overflow-hidden rounded-2xl border border-zinc-800"
              />
            )}
            <p className="mt-2 text-center text-xs text-zinc-400">
              {isSq
                ? 'Drejto kamerën te barkodi i produktit.'
                : 'Point the camera at a product barcode.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="rounded-xl bg-emerald-500/15 px-3 py-2 font-mono text-xs text-emerald-300">
              {isSq ? 'Barkodi i skanuar:' : 'Scanned barcode:'} {scannedCode}
            </p>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={isSq ? 'Emri i produktit...' : 'Product name...'}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"
            />
            <input
              type="number"
              step="0.01"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder={isSq ? 'Çmimi (opsional)' : 'Price (optional)'}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm tabular-nums"
            />
            <button
              type="button"
              onClick={handleBindAndAdd}
              className="btn-accent w-full rounded-xl py-2.5 text-sm font-bold"
            >
              {isSq ? 'Lidhe me Katalogun & Shto' : 'Save to Catalog & Add'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
