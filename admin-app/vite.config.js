import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Built into ../public/app and served by the Node service at /app/.
// On Vercel (VERCEL=1) it builds into dist/app instead (see vercel.json).
const outDir = process.env.VERCEL ? "dist/app" : "../public/app";
// Vercel preview: talk to the Render service through vercel.json unless told otherwise.
if (process.env.VERCEL) {
  process.env.VITE_API_URL = process.env.VITE_API_URL || "https://nicky-platform-preview.onrender.com";
  process.env.VITE_API_PROXY = process.env.VITE_API_PROXY || "1";
}
export default defineConfig({
  base: "/app/",
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: { outDir, emptyOutDir: true, sourcemap: false, assetsInlineLimit: 0 }, // no data: URIs (CSP font-src self)
  server: { port: 5173, proxy: { "/platform": "http://127.0.0.1:3000" } },
});
