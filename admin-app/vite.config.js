import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Built into ../public/app and served by the Node service at /app/.
export default defineConfig({
  base: "/app/",
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: { outDir: "../public/app", emptyOutDir: true, sourcemap: false, assetsInlineLimit: 0 }, // no data: URIs (CSP font-src self)
  server: { port: 5173, proxy: { "/platform": "http://127.0.0.1:3000" } },
});
