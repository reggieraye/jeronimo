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
