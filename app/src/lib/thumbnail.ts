const THUMB_SIZE = 200;

export async function generateThumbnail(file: File): Promise<Blob | null> {
  if (file.type.startsWith('image/')) return generateImageThumbnail(file);
  if (file.type.startsWith('video/')) return generateVideoThumbnail(file);
  return null;
}

export async function generateVideoThumbnail(file: File): Promise<Blob | null> {
  if (!file.type.startsWith('video/')) return null;
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error('video load failed'));
    });

    // seek to ~10% into the video, fall back to 0
    const t = Math.min(0.5, Math.max(0, (video.duration || 0) * 0.1));
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
      try { video.currentTime = t; } catch { resolve(); }
    });

    const w = video.videoWidth || THUMB_SIZE;
    const h = video.videoHeight || THUMB_SIZE;
    const canvas = document.createElement('canvas');
    canvas.width = THUMB_SIZE;
    canvas.height = THUMB_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const scale = Math.max(THUMB_SIZE / w, THUMB_SIZE / h);
    const dw = w * scale;
    const dh = h * scale;
    const dx = (THUMB_SIZE - dw) / 2;
    const dy = (THUMB_SIZE - dh) / 2;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, dx, dy, dw, dh);

    return new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.85)
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function generateImageThumbnail(file: File): Promise<Blob | null> {
  if (!file.type.startsWith('image/')) return null;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('image decode failed'));
    im.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = THUMB_SIZE;
  canvas.height = THUMB_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // cover-fit crop
  const scale = Math.max(THUMB_SIZE / img.width, THUMB_SIZE / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = (THUMB_SIZE - dw) / 2;
  const dy = (THUMB_SIZE - dh) / 2;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, dw, dh);

  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/webp', 0.85)
  );
}
