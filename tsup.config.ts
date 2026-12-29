import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'node22',
  dts: true, // The types, for other plugins that use this one.
  sourcemap: true,
  clean: true,
});
