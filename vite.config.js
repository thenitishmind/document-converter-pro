import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: 5173,
    hmr: {
      port: 5174, // Use a different port for HMR
      host: 'localhost',
      overlay: false // Disable error overlay that can cause WebSocket issues
    }
  },
  optimizeDeps: {
    include: ['react-pdf', 'pdfjs-dist']
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'pdf-vendor': ['react-pdf']
        }
      }
    },
    commonjsOptions: {
      transformMixedEsModules: true
    }
  }
})
