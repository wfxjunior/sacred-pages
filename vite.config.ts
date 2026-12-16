// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import path from "node:path";
import { loadEnv } from "vite";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

// Public, read-only content tables the reader needs offline. Private tables are
// deliberately absent so nothing personal is kept in the device cache.
const OFFLINE_CONTENT =
  /^https:\/\/[a-z0-9]+\.supabase\.co\/rest\/v1\/(collections|collection_translations|journeys|journey_words|journey_word_translations|daily_journeys|languages)(\?|$)/;

// Load all env vars (including non-VITE_ server secrets) into process.env for
// server routes. These are NOT injected into the client bundle.
Object.assign(process.env, loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), ""));

export default defineConfig({
  vite: {
    plugins: [
      VitePWA({
        strategies: "generateSW",
        registerType: "autoUpdate",
        injectRegister: null,
        filename: "sw.js",
        outDir: "dist/client",
        manifest: false,
        devOptions: { enabled: false },
        workbox: {
          navigateFallback: null,
          cleanupOutdatedCaches: true,
          // The app's code and icons are stored up front; photographs are
          // large, so each one is stored the first time it is seen instead.
          globPatterns: ["**/*.{js,css,woff2,webmanifest}", "*.png"],
          globIgnores: ["og-image.png"],
          runtimeCaching: [
            {
              // Pages: always the network first, the stored copy only offline.
              urlPattern: ({ request, url }) =>
                request.mode === "navigate" &&
                !url.pathname.startsWith("/~oauth") &&
                !url.pathname.startsWith("/api/"),
              handler: "NetworkFirst",
              options: { networkTimeoutSeconds: 5 },
            },
            {
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin && /^\/assets\/.+\.(png|jpe?g|webp|avif|svg)$/.test(url.pathname),
              handler: "CacheFirst",
              options: {
                cacheName: "lumena-images",
                expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 60 },
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              urlPattern: OFFLINE_CONTENT,
              handler: "NetworkFirst",
              options: {
                cacheName: "lumena-content",
                plugins: [
                  {
                    // Queries carry "published before <this instant>", which
                    // would make every request unique; store them under one key.
                    cacheKeyWillBeUsed: async ({ request }) =>
                      request.url.replace(
                        /\d{4}-\d{2}-\d{2}T\d{2}(%3A|:)\d{2}(%3A|:)\d{2}(\.\d+)?Z/gi,
                        "now",
                      ),
                  },
                ],
                networkTimeoutSeconds: 5,
                expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
              handler: "StaleWhileRevalidate",
              options: {
                cacheName: "lumena-fonts",
                expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ],
    resolve: {
      alias: {
        "entities/lib/decode.js": path.resolve(import.meta.dirname, "node_modules/entities/lib/decode.js"),
        "entities/lib/encode.js": path.resolve(import.meta.dirname, "node_modules/entities/lib/encode.js"),
        entities: path.resolve(import.meta.dirname, "node_modules/entities"),
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
