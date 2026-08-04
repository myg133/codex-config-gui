import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [svelte()],
  server: {
    port: 1420,
    strictPort: true,
  },
  resolve: {
    alias: {
      $app: "/src/app",
      $lib: "/src/lib",
      $components: "/src/components",
      $pages: "/src/pages",
      $types: "/src/types",
      $stores: "/src/stores",
    },
  },
  build: {
    // Suppress a11y warnings in production build
    rollupOptions: {
      output: {
        minifyacss: true,
      },
    },
  },
});
