import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// Copies the decoder and font files PDF.js loads at runtime into dist/pdfjs/.
function pdfjsAssets(): Plugin {
  return {
    name: 'pdfjs-assets',
    apply: 'build',
    generateBundle() {
      for (const dir of ['wasm', 'cmaps', 'standard_fonts', 'iccs']) {
        const from = new URL(`./node_modules/pdfjs-dist/${dir}/`, import.meta.url);
        for (const file of readdirSync(from)) {
          this.emitFile({
            type: 'asset',
            fileName: `pdfjs/${dir}/${file}`,
            source: readFileSync(new URL(file, from)),
          });
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pdfjsAssets()],
});
