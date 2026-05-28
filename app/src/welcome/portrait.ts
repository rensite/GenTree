import type { Persona } from '../types';

const SIZE = 400;

type Palette = {
  bgFrom: string;
  bgTo: string;
  ink: string;
  ring: string;
  shoulder: string;
  head: string;
};

const ROMANOV_PALETTES: Palette[] = [
  { bgFrom: '#2b3a52', bgTo: '#14182a', ink: '#f0d8a4', ring: '#d4b06a', shoulder: 'rgba(255,255,255,0.10)', head: 'rgba(255,255,255,0.14)' },
  { bgFrom: '#5a1c20', bgTo: '#2a0c10', ink: '#f0d8a4', ring: '#d4b06a', shoulder: 'rgba(255,255,255,0.08)', head: 'rgba(255,255,255,0.12)' },
  { bgFrom: '#3d3528', bgTo: '#1f1a14', ink: '#f5e3b6', ring: '#c9a55e', shoulder: 'rgba(255,255,255,0.10)', head: 'rgba(255,255,255,0.14)' },
  { bgFrom: '#1f3a32', bgTo: '#0f1f1b', ink: '#e8d5a8', ring: '#c79b5c', shoulder: 'rgba(255,255,255,0.10)', head: 'rgba(255,255,255,0.14)' },
];

const DUCK_PALETTES: Palette[] = [
  { bgFrom: '#3aaad8', bgTo: '#1d6fae', ink: '#fff', ring: '#ffe066', shoulder: 'rgba(255,255,255,0.22)', head: 'rgba(255,255,255,0.28)' },
  { bgFrom: '#f6c750', bgTo: '#d18b1a', ink: '#fff', ring: '#fff8c4', shoulder: 'rgba(255,255,255,0.22)', head: 'rgba(255,255,255,0.28)' },
  { bgFrom: '#e6743f', bgTo: '#a23c1c', ink: '#fff', ring: '#ffeac0', shoulder: 'rgba(255,255,255,0.22)', head: 'rgba(255,255,255,0.28)' },
  { bgFrom: '#7bbf5a', bgTo: '#3a7e2b', ink: '#fff', ring: '#fff8c4', shoulder: 'rgba(255,255,255,0.22)', head: 'rgba(255,255,255,0.28)' },
  { bgFrom: '#c060c0', bgTo: '#7a2a7a', ink: '#fff', ring: '#ffd9f4', shoulder: 'rgba(255,255,255,0.22)', head: 'rgba(255,255,255,0.28)' },
];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

function pickPalette(persona: Persona): { palette: Palette; isDuck: boolean } {
  const tags = persona.tags ?? [];
  const isDuck = tags.some((t) => t.toLowerCase() === 'утки');
  const pool = isDuck ? DUCK_PALETTES : ROMANOV_PALETTES;
  const idx = hashString(persona.id) % pool.length;
  return { palette: pool[idx], isDuck };
}

function emblemFor(persona: Persona): string | null {
  const tags = persona.tags ?? [];
  if (tags.includes('императоры')) return '♛';
  if (tags.includes('Даксбург')) return '$';
  if (tags.includes('племянники')) return '★';
  if (tags.includes('клан Маккряк')) return '⚜';
  if (tags.includes('клан Дак')) return '🦆';
  return null;
}

export async function generateDemoPortrait(persona: Persona): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const { palette, isDuck } = pickPalette(persona);

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  bg.addColorStop(0, palette.bgFrom);
  bg.addColorStop(1, palette.bgTo);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Subtle vignette
  const vignette = ctx.createRadialGradient(SIZE / 2, SIZE * 0.4, SIZE * 0.2, SIZE / 2, SIZE / 2, SIZE * 0.7);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Shoulders (half-circle at bottom)
  ctx.fillStyle = palette.shoulder;
  ctx.beginPath();
  ctx.arc(SIZE / 2, SIZE * 0.95, SIZE * 0.36, Math.PI, Math.PI * 2);
  ctx.fill();

  // Head circle
  ctx.fillStyle = palette.head;
  ctx.beginPath();
  ctx.arc(SIZE / 2, SIZE * 0.42, SIZE * 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Ring around head
  ctx.strokeStyle = palette.ring;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(SIZE / 2, SIZE * 0.42, SIZE * 0.225, 0, Math.PI * 2);
  ctx.stroke();

  // Monogram
  const monogram = ((persona.firstName[0] ?? '?') + (persona.lastName?.[0] ?? '')).toUpperCase();
  ctx.fillStyle = palette.ink;
  ctx.font = isDuck
    ? 'bold 120px "Helvetica Neue", system-ui, sans-serif'
    : 'bold 110px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(monogram, SIZE / 2, SIZE * 0.43);

  // Emblem on top
  const emblem = emblemFor(persona);
  if (emblem) {
    ctx.font = '44px serif';
    ctx.fillStyle = palette.ring;
    ctx.fillText(emblem, SIZE / 2, SIZE * 0.13);
  }

  // Bottom name plate
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, SIZE * 0.82, SIZE, SIZE * 0.18);
  const fullName = `${persona.firstName} ${persona.lastName ?? ''}`.trim();
  const years =
    persona.birthDate?.year || persona.deathDate?.year
      ? `${persona.birthDate?.year ?? '?'}–${persona.deathDate?.year ?? ''}`
      : '';
  ctx.fillStyle = '#fff';
  ctx.font = '24px "Helvetica Neue", system-ui, sans-serif';
  ctx.fillText(fullName.length > 22 ? fullName.slice(0, 21) + '…' : fullName, SIZE / 2, SIZE * 0.87);
  if (years) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '16px "Helvetica Neue", system-ui, sans-serif';
    ctx.fillText(years, SIZE / 2, SIZE * 0.94);
  }

  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88)
  );
}
