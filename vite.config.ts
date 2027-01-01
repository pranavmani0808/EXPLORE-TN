// ExploreTN Vite TanStack Configuration
import { defineConfig, type LovableViteTanstackOptions } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  nitro: ({
    preset: "vercel",
    inlineDynamicImports: true,
    // The AI planner can take 45 seconds to answer.
    vercel: { functions: { maxDuration: 60 } },
    // Deployment is configured here, not in vercel.json: the Nitro "vercel" preset
    // writes .vercel/output (Build Output API), and these rules end up in its config.json.
    routeRules: {
      "/**": {
        headers: {
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "SAMEORIGIN",
          "Referrer-Policy": "strict-origin-when-cross-origin",
          "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
          "Permissions-Policy": "camera=(), microphone=(self), geolocation=(self), payment=()",
        },
      },
    },
  }) as NonNullable<LovableViteTanstackOptions["nitro"]>,
  vite: {
    define: {
      // Lets an error report say which deployment it came from.
      __APP_RELEASE__: JSON.stringify(process.env["VERCEL_GIT_COMMIT_SHA"] ?? ""),
      __APP_ENVIRONMENT__: JSON.stringify(process.env["VERCEL_ENV"] ?? "local"),
    },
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
          // Sentry reads these to show our own code in error reports. The repository is public, so they reveal nothing new.
          sourcemap: true,
          rolldownOptions: {
            output: {
              codeSplitting: {
                groups: [
                  { name: "vendor-react", test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
                  { name: "vendor-tanstack", test: /[\\/]node_modules[\\/]@tanstack[\\/]/, priority: 25 },
                  { name: "vendor-supabase", test: /[\\/]node_modules[\\/]@supabase[\\/]/, priority: 20 },
                  { name: "vendor-motion", test: /[\\/]node_modules[\\/](motion|framer-motion|gsap|lenis)[\\/]/, priority: 15 },
                  { name: "vendor-radix", test: /[\\/]node_modules[\\/](@radix-ui|lucide-react)[\\/]/, priority: 10 },
                ],
              },
            },
          },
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
