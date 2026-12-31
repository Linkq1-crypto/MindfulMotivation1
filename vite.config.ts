import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
export default defineConfig({
  root: resolve(import.meta.dirname, "client"),
  plugins: [react()],
  build: {
    outDir: resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: { proxy: { "/api": "http://127.0.0.1:5000" } },
});
