import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    chunkSizeWarningLimit: 600, // kB; three.js alone is about this large
    rolldownOptions: {
      output: {
        // three.js in its own file: after an update of the game, returning players
        // only download the small game file again.
        codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] },
      },
    },
  },
});
