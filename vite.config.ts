import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * @imgly/background-removal points onnxruntime at WASM files on its own CDN,
 * so the 24 MB copies Vite emits from onnxruntime-web are never requested.
 */
function dropUnusedOnnxWasm(): Plugin {
  return {
    name: 'drop-unused-onnx-wasm',
    apply: 'build',
    generateBundle(_, bundle) {
      for (const name of Object.keys(bundle)) {
        if (/ort-wasm[^/]*\.wasm$/.test(name)) delete bundle[name];
      }
    },
  };
}

export default defineConfig({
  // The CSP allows fonts from 'self' only, so small ones must not be inlined as data: URLs
  build: { assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined) },
  // The compression worker lazy-loads the AVIF encoder, which needs code splitting
  worker: { format: 'es' },
  // jsquash resolves its .wasm via import.meta.url; pre-bundling would break that path
  // and finding one mid-session makes the dev server reload the page. List every codec.
  optimizeDeps: {
    exclude: ['@jsquash/avif', '@jsquash/jpeg', '@jsquash/oxipng', '@jsquash/webp'],
  },
  plugins: [
    react(),
    dropUnusedOnnxWasm(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'ZipPix - Image Compression',
        short_name: 'ZipPix',
        description:
          'Privacy-first, client-side image compression. Compress images without uploading to any server.',
        theme_color: '#0a6f93',
        background_color: '#eaf7f9',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        categories: ['utilities', 'productivity', 'photos'],
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
          },
        ],
      },
      workbox: {
        // MozJPEG and OxiPNG (~650 KB of WASM) are precached so JPEG/PNG stay small offline
        globPatterns: [
          '**/*.{js,css,html,svg,webp,png}',
          '**/fredoka-latin-wght*.woff2',
          '**/{mozjpeg_enc,squoosh_oxipng_bg}-*.wasm',
        ],
        // ONNX runtime (~800 KB), the AVIF encoder and the HEIC decoder (~3 MB) load on demand
        globIgnores: ['**/ort*.{js,mjs}', '**/avif_enc*', '**/heic-to*.js', '**/icon-*512.png'],
      },
      devOptions: {
        enabled: false, // Disable in dev mode
      },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
});
