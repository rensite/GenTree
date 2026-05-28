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

// ── Duck illustration helpers ──────────────────────────────────────────────
type DuckHat =
  | { kind: 'top-hat'; color: string }
  | { kind: 'sailor'; band: string }
  | { kind: 'cap'; color: string }
  | { kind: 'bow'; color: string }
  | { kind: 'bonnet'; color: string }
  | null;

const TRIPLET_COLORS: Record<string, string> = {
  'p-billy': '#d23a3a',
  'p-willy': '#2c6fd1',
  'p-dilly': '#3aa84e',
};

function hatFor(persona: Persona): DuckHat {
  if (persona.id === 'p-scrooge') return { kind: 'top-hat', color: '#1a1a1a' };
  if (persona.id === 'p-donald') return { kind: 'sailor', band: '#1a3a72' };
  if (persona.id === 'p-della') return { kind: 'cap', color: '#7a4cb8' };
  if (persona.id === 'p-fergus') return { kind: 'top-hat', color: '#3a2a1a' };
  if (persona.id === 'p-quackmore') return { kind: 'cap', color: '#a23c1c' };
  if (TRIPLET_COLORS[persona.id]) return { kind: 'cap', color: TRIPLET_COLORS[persona.id] };
  if (persona.gender === 'female') return { kind: 'bow', color: '#e84f9a' };
  return null;
}

function drawDuck(ctx: CanvasRenderingContext2D, persona: Persona): void {
  const cx = SIZE / 2;
  const cy = SIZE * 0.42;
  const headR = SIZE * 0.2;

  // Body / shoulders are already drawn by main pipeline. Add a white belly oval.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx, SIZE * 0.95, SIZE * 0.18, SIZE * 0.13, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Duck head (white)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Beak (orange, slightly off-center to the right for character)
  const beakColor = '#f6a423';
  const beakX = cx + headR * 0.15;
  const beakY = cy + headR * 0.15;
  const beakW = headR * 0.95;
  const beakH = headR * 0.35;
  ctx.fillStyle = beakColor;
  ctx.beginPath();
  ctx.ellipse(beakX + beakW * 0.25, beakY, beakW * 0.55, beakH * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Beak crease
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(beakX - beakW * 0.25, beakY + 1);
  ctx.lineTo(beakX + beakW * 0.7, beakY + 1);
  ctx.stroke();

  // Eyes
  const eyeY = cy - headR * 0.15;
  const eyeDx = headR * 0.28;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - eyeDx, eyeY, headR * 0.16, 0, Math.PI * 2);
  ctx.arc(cx + eyeDx, eyeY, headR * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#101010';
  ctx.beginPath();
  ctx.arc(cx - eyeDx + 1, eyeY, headR * 0.06, 0, Math.PI * 2);
  ctx.arc(cx + eyeDx + 1, eyeY, headR * 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Hat / accessory
  const hat = hatFor(persona);
  if (!hat) return;
  const topY = cy - headR;
  if (hat.kind === 'top-hat') {
    const brimW = headR * 1.6;
    const brimH = headR * 0.12;
    const crownW = headR * 1.05;
    const crownH = headR * 0.95;
    ctx.fillStyle = hat.color;
    ctx.fillRect(cx - brimW / 2, topY - brimH * 0.4, brimW, brimH);
    ctx.fillRect(cx - crownW / 2, topY - brimH * 0.4 - crownH, crownW, crownH);
    // Band
    ctx.fillStyle = '#b03030';
    ctx.fillRect(cx - crownW / 2, topY - brimH * 0.4 - crownH * 0.28, crownW, crownH * 0.14);
  } else if (hat.kind === 'sailor') {
    const capW = headR * 1.55;
    const capH = headR * 0.55;
    ctx.fillStyle = '#ffffff';
    // Round cap top
    ctx.beginPath();
    ctx.ellipse(cx, topY - capH * 0.2, capW / 2, capH * 0.55, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.stroke();
    // Brim band
    ctx.fillStyle = hat.band;
    ctx.fillRect(cx - capW / 2, topY - capH * 0.2, capW, capH * 0.18);
  } else if (hat.kind === 'cap') {
    const capW = headR * 1.5;
    const capH = headR * 0.6;
    ctx.fillStyle = hat.color;
    // Dome
    ctx.beginPath();
    ctx.ellipse(cx - capW * 0.05, topY - capH * 0.15, capW * 0.5, capH * 0.55, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // Visor
    ctx.beginPath();
    ctx.ellipse(cx + capW * 0.2, topY + capH * 0.12, capW * 0.4, capH * 0.18, 0, 0, Math.PI);
    ctx.fill();
  } else if (hat.kind === 'bow') {
    const bx = cx + headR * 0.7;
    const by = topY + headR * 0.1;
    const bw = headR * 0.45;
    const bh = headR * 0.35;
    ctx.fillStyle = hat.color;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - bw, by - bh / 2);
    ctx.lineTo(bx - bw, by + bh / 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bw, by - bh / 2);
    ctx.lineTo(bx + bw, by + bh / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, bh * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat.kind === 'bonnet') {
    const w = headR * 1.6;
    const h = headR * 0.5;
    ctx.fillStyle = hat.color;
    ctx.beginPath();
    ctx.ellipse(cx, topY + h * 0.1, w / 2, h, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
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

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (isDuck) {
    drawDuck(ctx, persona);
  } else {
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
    ctx.font = 'bold 110px Georgia, "Times New Roman", serif';
    ctx.fillText(monogram, SIZE / 2, SIZE * 0.43);

    // Emblem on top
    const emblem = emblemFor(persona);
    if (emblem) {
      ctx.font = '44px serif';
      ctx.fillStyle = palette.ring;
      ctx.fillText(emblem, SIZE / 2, SIZE * 0.13);
    }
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
