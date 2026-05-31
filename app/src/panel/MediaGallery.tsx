import { useRef, useState } from 'react';
import { useTreeStore } from '../store/treeStore';
import { useMediaBlob } from '../lib/useMediaBlob';
import { MediaLightbox } from './MediaLightbox';
import { confirmDialog } from '../ui/dialog';
import type { MediaAsset } from '../types';

export function MediaGallery({ personaId }: { personaId: string }) {
  const persona = useTreeStore((s) => s.tree?.personas[personaId]);
  const mediaMap = useTreeStore((s) => s.tree?.media);
  const addMediaAsset = useTreeStore((s) => s.addMediaAsset);
  const removeMediaAsset = useTreeStore((s) => s.removeMediaAsset);
  const setAvatar = useTreeStore((s) => s.setAvatar);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [lightboxAsset, setLightboxAsset] = useState<MediaAsset | null>(null);

  if (!persona || !mediaMap) return null;

  const assets: MediaAsset[] = persona.mediaIds
    .map((id) => mediaMap[id])
    .filter((a): a is MediaAsset => Boolean(a));

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (!list.length) return;
    setUploading(true);
    try {
      for (const file of list) {
        if (file.size > 100 * 1024 * 1024) {
          if (!(await confirmDialog(`Файл ${file.name} больше 100 МБ. Всё равно загрузить?`))) continue;
        }
        await addMediaAsset(personaId, file);
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files);
        }}
        className={`mb-3 p-4 rounded-card border-2 border-dashed text-center text-sm transition ${
          dragOver
            ? 'border-accent bg-accent-soft text-accent'
            : 'border-line text-muted'
        }`}
      >
        {uploading ? (
          <span>Загрузка…</span>
        ) : (
          <>
            Перетащите файлы сюда или{' '}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-accent underline"
            >
              выберите
            </button>
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,audio/*,application/pdf,.pdf"
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
      </div>

      {assets.length === 0 ? (
        <div className="text-muted text-xs text-center py-6">Пока ничего не загружено</div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {assets.map((a) => (
            <MediaTile
              key={a.id}
              asset={a}
              isAvatar={persona.avatarId === a.id}
              onOpen={() => setLightboxAsset(a)}
              onSetAvatar={() => setAvatar(personaId, persona.avatarId === a.id ? null : a.id)}
              onRemove={async () => {
                if (await confirmDialog({ message: `Удалить ${a.fileName}?`, danger: true, confirmLabel: 'Удалить' }))
                  void removeMediaAsset(a.id);
              }}
            />
          ))}
        </div>
      )}

      {lightboxAsset && (
        <MediaLightbox asset={lightboxAsset} onClose={() => setLightboxAsset(null)} />
      )}
    </div>
  );
}

function MediaTile({
  asset,
  isAvatar,
  onOpen,
  onSetAvatar,
  onRemove,
}: {
  asset: MediaAsset;
  isAvatar: boolean;
  onOpen: () => void;
  onSetAvatar: () => void;
  onRemove: () => void;
}) {
  const url = useMediaBlob(asset.thumbnailBlobKey ?? (asset.kind === 'image' ? asset.blobKey : undefined));
  const hasVisual = (asset.kind === 'image' || asset.kind === 'video') && url;
  const canBeAvatar = asset.kind === 'image' || asset.kind === 'video';

  return (
    <div
      onClick={onOpen}
      title={asset.fileName}
      className={`relative aspect-square rounded-lg overflow-hidden border group cursor-pointer ${
        isAvatar ? 'border-accent ring-2 ring-accent-soft' : 'border-line'
      }`}
    >
      {hasVisual ? (
        <img src={url!} alt={asset.fileName} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-muted text-[10px] bg-bg p-1 text-center">
          <span className="text-2xl">
            {asset.kind === 'video'
              ? '🎬'
              : asset.kind === 'audio'
                ? '🎙'
                : asset.mimeType === 'application/pdf'
                  ? '📕'
                  : '📄'}
          </span>
          <span className="truncate w-full mt-1">{asset.fileName}</span>
        </div>
      )}
      {asset.kind === 'video' && (
        <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="bg-black/50 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm">▶</span>
        </span>
      )}
      {asset.kind === 'audio' && (
        <span className="absolute bottom-1 right-1 bg-black/50 text-white text-[9px] px-1 rounded">audio</span>
      )}
      {canBeAvatar && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onSetAvatar(); }}
          title={isAvatar ? 'Снять как аватар' : 'Сделать аватаром'}
          className={`absolute top-1 left-1 text-[11px] leading-none rounded-full w-6 h-6 flex items-center justify-center transition ${
            isAvatar
              ? 'bg-accent text-white opacity-100'
              : 'bg-white/90 text-ink opacity-0 group-hover:opacity-100 hover:bg-accent hover:text-white'
          }`}
          aria-label={isAvatar ? 'Снять как аватар' : 'Сделать аватаром'}
        >
          ★
        </button>
      )}
      {isAvatar && (
        <span className="absolute bottom-1 left-1 bg-accent text-white text-[9px] px-1 rounded pointer-events-none">
          аватар
        </span>
      )}
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="absolute top-1 right-1 bg-white/90 text-danger w-5 h-5 rounded-full text-xs leading-none opacity-0 group-hover:opacity-100 transition"
        aria-label="Удалить"
      >
        ×
      </button>
    </div>
  );
}
