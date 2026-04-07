import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  // Load all env vars without prefix filter (loads EntropyAI too)
  const env = loadEnv(mode, '.', '');
  const apiKey = env.EntropyAI || '';

  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
      watch: {
        ignored: ['**/shared_projects.json']
      }
    },
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.EntropyAI': JSON.stringify(apiKey),
      'import.meta.env.EntropyAI': JSON.stringify(apiKey),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    }
  };
});
