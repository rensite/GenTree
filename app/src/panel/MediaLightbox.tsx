import { useEffect } from 'react';
import { useMediaBlob } from '../lib/useMediaBlob';
import type { MediaAsset } from '../types';

type Props = {
  asset: MediaAsset;
  onClose: () => void;
};

export function MediaLightbox({ asset, onClose }: Props) {
  const url = useMediaBlob(asset.blobKey);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-ink/70 p-8"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-card max-w-[90vw] max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex justify-between items-center px-4 py-2 border-b border-line">
          <div className="text-sm truncate" title={asset.fileName}>
            {asset.fileName}
          </div>
          <button
            onClick={onClose}
            className="text-muted hover:text-ink px-2 text-xl leading-none"
            aria-label="Закрыть"
          >
            ×
          </button>
        </header>
        <div className="p-3 flex items-center justify-center bg-bg">
          {!url ? (
            <div className="text-muted text-sm py-10">Загрузка…</div>
          ) : asset.kind === 'image' ? (
            <img src={url} alt={asset.fileName} className="max-w-[80vw] max-h-[75vh] object-contain" />
          ) : asset.kind === 'video' ? (
            <video src={url} controls className="max-w-[80vw] max-h-[75vh]" />
          ) : asset.kind === 'audio' ? (
            <audio src={url} controls className="w-[60vw] min-w-[300px]" />
          ) : asset.mimeType === 'application/pdf' ? (
            <div className="flex flex-col items-center gap-2 w-full">
              <iframe
                src={url}
                title={asset.fileName}
                className="w-[80vw] h-[75vh] bg-white border border-line rounded"
              />
              <a href={url} download={asset.fileName} className="text-accent text-xs underline">
                Скачать {asset.fileName}
              </a>
            </div>
          ) : (
            <a href={url} download={asset.fileName} className="text-accent underline py-10">
              Скачать {asset.fileName}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
