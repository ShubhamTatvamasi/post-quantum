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
const configuredOrigin = new URL(siteUrl).origin;
const expectedSitemap = new URL(`${base}/sitemap-index.xml`, siteUrl).href;
const expectedOgImage = new URL(`${base}/og.png`, siteUrl).href;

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
  const route = routeForFile(file);
  documents.set(file, { html, ids: new Set(ids), route });

  const relative = path.relative(root, file);
  const is404 = route.endsWith("/404.html");
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  const ogUrl = [...html.matchAll(/<meta property="og:url" content="([^"]+)"/g)];
  const ogImage = [...html.matchAll(/<meta property="og:image" content="([^"]+)"/g)];
  const noindex = /<meta name="robots" content="noindex"/.test(html);
  if (is404) {
    if (!noindex) errors.push(`${relative}: 404 page must be noindex`);
    if (canonical.length || ogUrl.length) errors.push(`${relative}: 404 page must not have canonical social URLs`);
  } else {
    const expectedCanonical = new URL(route, siteUrl).href;
    if (canonical.length !== 1 || canonical[0]?.[1] !== expectedCanonical) {
      errors.push(`${relative}: expected one canonical "${expectedCanonical}"`);
    }
    if (ogUrl.length !== 1 || ogUrl[0]?.[1] !== expectedCanonical) {
      errors.push(`${relative}: expected one og:url "${expectedCanonical}"`);
    }
  }
  if (ogImage.length !== 1 || ogImage[0]?.[1] !== expectedOgImage) {
    errors.push(`${relative}: expected og:image "${expectedOgImage}"`);
  }
  if (!html.includes('<meta property="og:image:alt"') || !html.includes('<meta name="twitter:image:alt"')) {
    errors.push(`${relative}: social image alternative text is missing`);
  }
}

for (const [file, document] of documents) {
  const attributes = document.html.matchAll(
    /\s(?:href|src|component-url|renderer-url|poster)=["']([^"']+)["']/g,
  );
  for (const match of attributes) {
    const raw = match[1].replaceAll("&amp;", "&");
    referenceCount += 1;
    let url;
    try {
      url = new URL(raw, `${origin}${document.route}`);
    } catch {
      errors.push(`${path.relative(root, file)}: invalid URL "${raw}"`);
      continue;
    }
    if (url.origin !== origin && url.origin !== configuredOrigin) continue;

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
    let fragment;
    try {
      fragment = decodeURIComponent(url.hash.slice(1));
    } catch {
      errors.push(`${path.relative(root, file)}: invalid encoded fragment "${raw}"`);
      continue;
    }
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

for (const required of [
  "404.html",
  "robots.txt",
  "sitemap-index.xml",
  "sitemap-0.xml",
  ".nojekyll",
  "favicon.svg",
  "og.png",
]) {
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
if (await exists(path.join(dist, "sitemap-0.xml"))) {
  const sitemap = await readFile(path.join(dist, "sitemap-0.xml"), "utf8");
  const actualUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const expectedUrls = [...documents.values()]
    .filter((document) => !document.route.endsWith("/404.html"))
    .map((document) => new URL(document.route, siteUrl).href)
    .sort();
  if (new Set(actualUrls).size !== actualUrls.length) {
    errors.push("dist/sitemap-0.xml: duplicate sitemap URLs");
  }
  const actual = new Set(actualUrls);
  const expected = new Set(expectedUrls);
  for (const url of expectedUrls.filter((item) => !actual.has(item))) {
    errors.push(`dist/sitemap-0.xml: missing route "${url}"`);
  }
  for (const url of actualUrls.filter((item) => !expected.has(item))) {
    errors.push(`dist/sitemap-0.xml: unexpected route "${url}"`);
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
