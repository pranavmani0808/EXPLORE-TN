// ExploreTN Vite TanStack Configuration
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  nitro: {
    preset: "vercel",
    inlineDynamicImports: true,
    // Deployment is configured here, not in vercel.json: the Nitro "vercel" preset
    // writes .vercel/output (Build Output API), and these rules end up in its config.json.
    routeRules: {
      "/**": {
        headers: {
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "SAMEORIGIN",
          "Referrer-Policy": "strict-origin-when-cross-origin",
          "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
          "Permissions-Policy": "camera=(), microphone=(), geolocation=(self), payment=()",
        },
      },
    },
  },
  vite: {
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: false,
        },
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
    // Only the server needs one file (see codeSplitting above). Visitors download each page's code when they open it.
    environments: {
      client: {
        build: {
          rolldownOptions: { output: { codeSplitting: true } },
          rollupOptions: { output: { inlineDynamicImports: false } },
        },
      },
    },
    ssr: {
      noExternal: ["@tanstack/react-router", "@tanstack/react-start"],
      target: "node",
    },
  },
});
