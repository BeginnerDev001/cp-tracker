const esbuild = require('esbuild');

const buildOptions = {
  entryPoints: [
    'src/background.ts',
    'src/content.ts',
    'src/popup.ts'
  ],
  bundle: true,
  outdir: 'dist',
  target: ['es2022'],
  format: 'esm', // or 'iife' if we want it isolated, but manifest V3 allows background to be type: module
  sourcemap: process.env.NODE_ENV !== 'production',
  minify: process.env.NODE_ENV === 'production',
};

// If we use esm for background, we must ensure manifest v3 is set to type: module.
// But for content scripts, chrome extensions don't easily support ES modules.
// Thus, it is safer to use IIFE or standard bundle for everything. Let's use format: 'iife'.
buildOptions.format = 'iife';

esbuild.build(buildOptions).catch(() => process.exit(1));
