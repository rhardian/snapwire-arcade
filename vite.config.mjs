// Studio Vite development and preview config pointing directly at the self-contained game/ directory.

export default {
  root: 'game',
  base: './',
  server: {
    host: '127.0.0.1',
    port: 8080,
    strictPort: false,
  },
  preview: {
    host: '127.0.0.1',
    port: 8080,
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
  },
};
