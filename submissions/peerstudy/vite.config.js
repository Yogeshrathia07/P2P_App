import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  // GitHub Pages deployment uses /P2P_App/submissions/peerstudy/ by default
  // Can be overridden with VITE_BASE_PATH environment variable
  const base = process.env.VITE_BASE_PATH || (mode === 'production' ? '/P2P_App/submissions/peerstudy/' : '/');

  return {
    plugins: [react()],
    base,
    build: {
      outDir: 'dist',
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            icons: ['lucide-react'],
            qr: ['qrcode.react', 'html5-qrcode'],
            db: ['idb']
          }
        }
      }
    },
    server: {
      port: 5173,
      host: true
    }
  };
});
