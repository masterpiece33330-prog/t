import { defineConfig, type UserConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// Conditional imports for build optimization
const isAnalyze = process.env.npm_lifecycle_event === 'build:analyze';

export default defineConfig(async (): Promise<UserConfig> => {
  const plugins: any[] = [
    react({
      babel: {
        plugins: [
          ['@babel/plugin-proposal-decorators', { legacy: true }],
        ],
      },
    }),
  ];

  // Bundle analyzer (only in analyze mode)
  if (isAnalyze) {
    const { visualizer } = await import('rollup-plugin-visualizer');
    plugins.push(
      visualizer({
        filename: 'dist/stats.html',
        open: true,
        gzipSize: true,
        brotliSize: true,
      })
    );
  }

  // Compression plugin for production
  if (process.env.NODE_ENV === 'production') {
    try {
      const viteCompression = (await import('vite-plugin-compression')).default;
      plugins.push(
        viteCompression({
          algorithm: 'gzip',
          ext: '.gz',
        }),
        viteCompression({
          algorithm: 'brotliCompress',
          ext: '.br',
        })
      );
    } catch {
      // Compression plugin not available
    }
  }

  return {
    plugins,

    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },

    // Build optimization
    build: {
      target: 'es2020',
      minify: 'terser',
      sourcemap: false,

      // Terser options
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
          pure_funcs: ['console.log', 'console.info'],
        },
        mangle: {
          safari10: true,
        },
      },

      // Rollup options
      rollupOptions: {
        output: {
          // Manual chunks for better caching
          manualChunks: {
            // React core
            'vendor-react': ['react', 'react-dom'],

            // Three.js and related
            'vendor-three': ['three'],
            'vendor-r3f': ['@react-three/fiber', '@react-three/drei'],

            // State management
            'vendor-state': ['zustand', 'zod'],

            // Utilities
            'vendor-utils': ['lodash', 'uuid'],

            // Database
            'vendor-db': ['@nozbe/watermelondb', '@nozbe/with-observables'],
          },

          // Asset file naming
          chunkFileNames: 'assets/js/[name]-[hash].js',
          entryFileNames: 'assets/js/[name]-[hash].js',
          assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
        },
      },

      // Chunk size warnings
      chunkSizeWarningLimit: 500,

      // CSS code splitting
      cssCodeSplit: true,

      // Asset inlining threshold
      assetsInlineLimit: 4096,
    },

    // Optimize deps
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'three',
        '@react-three/fiber',
        '@react-three/drei',
        'zustand',
        'zod',
        'lodash',
        'uuid',
      ],
      exclude: ['@nozbe/watermelondb'],
    },

    // Preview server
    preview: {
      port: 4173,
      strictPort: true,
    },

    // Dev server
    server: {
      port: 5173,
      strictPort: true,
      host: true,
    },

    // Esbuild options
    esbuild: {
      legalComments: 'none',
      treeShaking: true,
    },
  };
});
