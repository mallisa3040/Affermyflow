import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // Required for Docker/Cloud Run to map the port
    port: 8080,      // Matches the PORT=8080 environment variable
  },
  preview: {
    host: '0.0.0.0',
    port: 8080,
  },
});