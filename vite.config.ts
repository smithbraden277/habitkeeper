import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// Served from https://<user>.github.io/habitkeeper/
// Two apps share this build: habitkeeper at /habitkeeper/ and the 75 Hard tracker at /habitkeeper/75hard/.
export default defineConfig({
  base: "/habitkeeper/",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        hard: resolve(import.meta.dirname, "75hard/index.html"),
      },
    },
  },
});
