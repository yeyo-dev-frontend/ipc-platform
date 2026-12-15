import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { seoPlugin } from './seo/seoPlugin.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    seoPlugin({ siteUrl: loadEnv(mode, __dirname, 'VITE_').VITE_SITE_URL }),
  ],
  server: {
    proxy: {
      '/api/v1/events': 'http://127.0.0.1:3000',
      '/api/v1/media': 'http://127.0.0.1:3000',
      '/api/v1/inquiries': 'http://127.0.0.1:3000',
      '/api/v1/admissions': 'http://127.0.0.1:3000',
      '/api/v1/content': 'http://127.0.0.1:3000',
      '/api/v1/documents': 'http://127.0.0.1:3000',
      '/api/v1/careers': 'http://127.0.0.1:3000',
    },
    watch: {
      // Espera a que terminen las escrituras desde Windows sobre WSL antes de recargar.
      awaitWriteFinish: {
        stabilityThreshold: 200,
        pollInterval: 100,
      },
    },
  },
  build: {
    // pdf.js (~600 kB) es un único módulo de terceros que no se puede partir; solo se
    // descarga al abrir un PDF (visor con lazy()). El resto de paquetes queda < 500 kB.
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        // Librerías en paquetes propios: se cachean aparte del código del sitio
        // y ningún paquete supera los 500 kB.
        codeSplitting: {
          groups: [
            { name: 'pdfjs', test: /node_modules[\\/]pdfjs-dist/ },
            { name: 'react-pdf', test: /node_modules[\\/]react-pdf/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/ },
            { name: 'icons', test: /node_modules[\\/]react-icons/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@assets': path.resolve(__dirname, './src/assets'),
    }
  }
}))
