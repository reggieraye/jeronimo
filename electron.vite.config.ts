import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';

// The built app loads nothing from outside itself. The policy is added only at
// build time, because the development server needs inline scripts for reloading.
const POLICY =
  "default-src 'self'; img-src 'self' pack: data:; media-src 'self' pack: audio:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' audio:";

const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${POLICY}" />`),
};

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    plugins: [react(), contentSecurityPolicy],
  },
});
