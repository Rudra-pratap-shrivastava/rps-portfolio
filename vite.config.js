import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Set base: './' so the build works out-of-the-box on GitHub Pages (subpaths), Vercel, and Netlify
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-three': ['three'],
          'vendor-gsap': ['gsap'],
          'vendor-motion': ['motion'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
});
