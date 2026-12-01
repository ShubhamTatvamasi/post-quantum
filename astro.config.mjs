import { defineConfig } from "astro/config";
import svelte from "@astrojs/svelte";
import sitemap from "@astrojs/sitemap";
import { fileURLToPath } from "node:url";

/**
 * Deployment target: GitHub Pages project site.
 * https://<user>.github.io/<repo>/  or  https://example.com/<repo>/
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
