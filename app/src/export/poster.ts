import { getNodesBounds, getViewportForBounds, type Node } from '@xyflow/react';

/** Longest allowed poster side, px. Keeps canvas memory within browser limits. */
const MAX_SIDE = 4096;
/** Upscale factor over canvas coordinates for print-quality output. */
const SCALE = 2;
/** Fraction of padding added around the tree. */
const PADDING = 0.08;
/** Canvas background — matches the app's `bg` token. */
const BACKGROUND = '#faf7f2';
/** Abort if the SVG image never fires load/error (defensive; should not happen). */
const RASTER_TIMEOUT_MS = 30_000;

/**
 * Render the current React Flow canvas into a high-resolution PNG blob.
 * `nodes` must be the live nodes from `useReactFlow().getNodes()` — hidden
 * (filtered-out) nodes are excluded from the poster bounds since React Flow
 * does not render them into the DOM.
 *
 * Uses html-to-image (lazy-loaded — only fetched when the user exports) to
 * serialize the `.react-flow__viewport` element to SVG, then rasterizes that
 * SVG ourselves via Image + canvas. We deliberately avoid the library's own
 * `toPng`/`toBlob`: their internal rasterization can hang forever on large
 * SVG data URLs, while a plain `Image.onload` round-trip is reliable.
 */
export async function renderPosterPng(nodes: Node[]): Promise<Blob> {
  const visible = nodes.filter((n) => !n.hidden);
  if (visible.length === 0) {
    throw new Error('Нечего экспортировать: на канвасе нет видимых персон');
  }

  const viewportEl = document.querySelector<HTMLElement>('.react-flow__viewport');
  if (!viewportEl) {
    throw new Error('Канвас не найден');
  }

  const bounds = getNodesBounds(visible);
  // Target size: 2× the canvas-coordinate size, capped to MAX_SIDE per side
  // while preserving aspect ratio.
  const cap = Math.min(
    1,
    MAX_SIDE / (bounds.width * SCALE),
    MAX_SIDE / (bounds.height * SCALE)
  );
  const imageWidth = Math.max(1, Math.round(bounds.width * SCALE * cap));
  const imageHeight = Math.max(1, Math.round(bounds.height * SCALE * cap));

  const viewport = getViewportForBounds(
    bounds,
    imageWidth,
    imageHeight,
    /* minZoom */ 0.05,
    /* maxZoom */ 8,
    PADDING
  );

  const { toSvg } = await import('html-to-image');
  const svgDataUrl = await toSvg(viewportEl, {
    width: imageWidth,
    height: imageHeight,
    style: {
      width: `${imageWidth}px`,
      height: `${imageHeight}px`,
      transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
    },
  });

  const img = await loadImage(svgDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = imageWidth;
  canvas.height = imageHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Не удалось создать canvas');
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, imageWidth, imageHeight);
  ctx.drawImage(img, 0, 0, imageWidth, imageHeight);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );
  if (!blob) throw new Error('Не удалось сгенерировать изображение');
  return blob;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = setTimeout(
      () => reject(new Error('Тайм-аут при подготовке изображения')),
      RASTER_TIMEOUT_MS
    );
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('Не удалось загрузить изображение древа'));
    };
    img.src = src;
  });
}
