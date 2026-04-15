import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173
  },
  build: {
    target: 'esnext',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
             if (id.includes('react')) return 'react-vendor';
             if (id.includes('leaflet')) return 'leaflet-vendor';
             if (id.includes('recharts')) return 'recharts-vendor';
             return 'vendor';
          }
        }
      }
    }
  }
});
