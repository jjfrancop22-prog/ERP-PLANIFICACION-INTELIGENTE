import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({build:{rollupOptions:{input:{main:resolve('index.html'),chemical:resolve('sgc-chemical.html'),chemical392:resolve('sgc-chemical-392.html')}}}});
