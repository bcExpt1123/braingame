import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Third-party code changes rarely, so it gets its own long-cached chunk:
        // an app-only deploy does not make returning visitors re-download React.
        codeSplitting: {
          groups: [
            // PeerJS (online room codes) is only needed when a room is hosted or joined, so it
            // stays out of the vendor chunk that every page loads.
            { name: 'peerjs', test: /[\\/]node_modules[\\/](peerjs|peerjs-js-binarypack|@msgpack|eventemitter3|webrtc-adapter|sdp)[\\/]/, priority: 2 },
            { name: 'vendor', test: /[\\/]node_modules[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
