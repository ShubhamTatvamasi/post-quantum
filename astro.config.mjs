import { defineConfig } from "astro/config";
import svelte from "@astrojs/svelte";
import sitemap from "@astrojs/sitemap";
import { fileURLToPath } from "node:url";

/**
 * Deployment target: GitHub Pages project site.
 * Live: https://shubhamtatvamasi.com/post-quantum/
 *
 * The base path is derived from the repository name during CI, so renaming
 * the repository is enough. Override locally with BASE_PATH if needed.
 */
const repo = process.env.GITHUB_REPOSITORY?.split("/")[1];
const inferred = repo && !repo.endsWith(".github.io") ? `/${repo}` : "/";
const base = process.env.BASE_PATH ?? (repo ? inferred : "/post-quantum");

export default defineConfig({
  site: process.env.SITE_URL ?? "https://shubhamtatvamasi.com",
  base,
  trailingSlash: "always",
  // Preserve HTML-aware whitespace handling from Astro 5/6.
  compressHTML: true,
  integrations: [svelte(), sitemap()],
  build: {
    format: "directory",
    inlineStylesheets: "auto",
  },
  vite: {
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    build: {
      cssMinify: "lightningcss",
    },
  },
});
