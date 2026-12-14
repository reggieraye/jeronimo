import type { CSSProperties } from 'react';
import type { Palette } from '../../shared/types';

/** Pages outside a language run from wheat to goldenrod. */
export const OCHRE: Palette = {
  ink: '#8A5F00',
  paper: '#F5ECD3',
  rule: '#D9BF73',
  tint: '#EBDDB4',
  track: '#D9BF73',
  text: '#2A2110',
  muted: '#5A4A2E',
  onInk: '#FBF5E4',
  contrast: '#2C4A68',
};

export const OCHRE_SCALE = [
  { name: 'Wheat', hex: '#F5ECD3' },
  { name: 'Straw', hex: '#EBDDB4' },
  { name: 'Ochre', hex: '#D9BF73' },
  { name: 'Gold', hex: '#C79A2E' },
  { name: 'Goldenrod', hex: '#8A5F00' },
];

export function paletteVars(p: Palette): CSSProperties {
  return {
    '--ink': p.ink,
    '--paper': p.paper,
    '--rule': p.rule,
    '--tint': p.tint,
    '--track': p.track,
    '--text': p.text,
    '--muted': p.muted,
    '--on-ink': p.onInk,
    '--contrast': p.contrast,
  } as CSSProperties;
}

export type TypeChoice = 'serif' | 'plex-gloss' | 'plex-small';

export const TYPE_CHOICES: { id: TypeChoice; label: string }[] = [
  { id: 'serif', label: 'Source Serif 4 for everything' },
  { id: 'plex-gloss', label: 'IBM Plex Sans for glosses' },
  { id: 'plex-small', label: 'IBM Plex Sans for glosses and the rail' },
];

export function readTypeChoice(): TypeChoice {
  const saved = globalThis.localStorage?.getItem('typeChoice');
  return saved === 'plex-gloss' || saved === 'plex-small' ? saved : 'serif';
}

export function applyTypeChoice(choice: TypeChoice): void {
  document.documentElement.dataset['type'] = choice;
  localStorage.setItem('typeChoice', choice);
}
