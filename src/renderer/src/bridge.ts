import type { Bridge } from '../../shared/types';

declare global {
  interface Window {
    jeronimo: Bridge;
  }
}

export const bridge = (): Bridge => window.jeronimo;
