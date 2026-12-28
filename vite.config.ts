import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
/** Every build gets a number, also written to version.json, so that a running game can notice a newer one. */
const BUILD = new Date().toISOString();
const version = { name: 'version', generateBundle(this: any) { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD }) }); } };
export default defineConfig({ define: { __BUILD__: JSON.stringify(BUILD) }, plugins: [react(), version], base: './', build: { chunkSizeWarningLimit: 2000 } });
