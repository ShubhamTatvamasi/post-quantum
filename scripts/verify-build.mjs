import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = path.join(root, "dist");
const repo = process.env.GITHUB_REPOSITORY?.split("/")[1];
const inferredBase = repo && !repo.endsWith(".github.io") ? `/${repo}` : "/";
const configuredBase = process.env.BASE_PATH ?? (repo ? inferredBase : "/post-quantum");
const base = configuredBase === "/" ? "" : configuredBase.replace(/\/$/, "");
const origin = "https://build.local";
const siteUrl = process.env.SITE_URL ?? "https://shubhamtatvamasi.com";
const expectedSitemap = new URL(`${base}/sitemap-index.xml`, siteUrl).href;

async function listFiles(directory, extension) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const target = path.join(directory, entry.name);
      return entry.isDirectory() ? listFiles(target, extension) : [target];
    }),
  );
  return files.flat().filter((file) => file.endsWith(extension));
}

function routeForFile(file) {
  const relative = path.relative(dist, file).split(path.sep).join("/");
  if (relative === "404.html") return `${base}/404.html`;
  return `${base}/${relative.replace(/index\.html$/, "")}`;
}

async function exists(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

function outputFile(pathname) {
  let relative = pathname;
  if (base) {
    if (pathname !== base && !pathname.startsWith(`${base}/`)) return null;
    relative = pathname.slice(base.length);
  }
  relative = relative.replace(/^\//, "");
  const target = path.resolve(dist, relative);
  if (target !== dist && !target.startsWith(`${dist}${path.sep}`)) return null;
  return path.extname(target) ? target : path.join(target, "index.html");
}

const htmlFiles = await listFiles(dist, ".html");
const documents = new Map();
const errors = [];
let referenceCount = 0;
let fragmentCount = 0;

for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  for (const id of new Set(duplicates)) {
    errors.push(`${path.relative(root, file)}: duplicate id "${id}"`);
  }
  documents.set(file, { html, ids: new Set(ids), route: routeForFile(file) });
}

for (const [file, document] of documents) {
  const attributes = document.html.matchAll(/\s(?:href|src)=["']([^"']+)["']/g);
  for (const match of attributes) {
    const raw = match[1].replaceAll("&amp;", "&");
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(raw) && !raw.startsWith(origin)) continue;

    referenceCount += 1;
    let url;
    try {
      url = new URL(raw, `${origin}${document.route}`);
    } catch {
      errors.push(`${path.relative(root, file)}: invalid URL "${raw}"`);
      continue;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      errors.push(`${path.relative(root, file)}: invalid encoded path "${raw}"`);
      continue;
    }
    const target = outputFile(pathname);
    if (!target) {
      errors.push(`${path.relative(root, file)}: URL escapes the configured base "${raw}"`);
      continue;
    }
    if (!(await exists(target))) {
      errors.push(`${path.relative(root, file)}: missing target "${raw}"`);
      continue;
    }
    if (!url.hash || !target.endsWith(".html")) continue;

    fragmentCount += 1;
    const fragment = decodeURIComponent(url.hash.slice(1));
    const targetDocument = documents.get(target) ?? {
      ids: new Set(
        [...(await readFile(target, "utf8")).matchAll(/\bid=["']([^"']+)["']/g)].map(
          (idMatch) => idMatch[1],
        ),
      ),
    };
    if (!targetDocument.ids.has(fragment)) {
      errors.push(`${path.relative(root, file)}: missing fragment target "${raw}"`);
    }
  }
}

for (const required of ["404.html", "robots.txt", "sitemap-index.xml"]) {
  if (!(await exists(path.join(dist, required)))) errors.push(`dist/${required} is missing`);
}

if (await exists(path.join(dist, "robots.txt"))) {
  const robots = await readFile(path.join(dist, "robots.txt"), "utf8");
  if (!robots.includes(`Sitemap: ${expectedSitemap}`)) {
    errors.push(`dist/robots.txt: expected sitemap "${expectedSitemap}"`);
  }
}
if (await exists(path.join(dist, "sitemap-index.xml"))) {
  const sitemap = await readFile(path.join(dist, "sitemap-index.xml"), "utf8");
  const expectedChild = expectedSitemap.replace(/sitemap-index\.xml$/, "sitemap-0.xml");
  if (!sitemap.includes(`<loc>${expectedChild}</loc>`)) {
    errors.push(`dist/sitemap-index.xml: expected child sitemap "${expectedChild}"`);
  }
}

if (errors.length) {
  console.error(`Build verification failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Verified ${htmlFiles.length} HTML pages, ${referenceCount} local references, and ${fragmentCount} fragments.`,
  );
}
