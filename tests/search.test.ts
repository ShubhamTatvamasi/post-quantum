import assert from "node:assert/strict";
import { test } from "node:test";

import { algorithms } from "../src/data/algorithms";
import { domains } from "../src/data/domains";
import { glossary } from "../src/data/glossary";
import { timeline, timelineEventId } from "../src/data/timeline";
import { search, searchIndex } from "../src/lib/searchIndex";
import { slugify } from "../src/lib/slug";

const staticRoutes = new Set([
  "/atlas/",
  "/algorithms/",
  "/lab/",
  "/planner/",
  "/timeline/",
  "/threat/",
  "/sizes/",
  "/glossary/",
  "/paths/",
  "/review/",
  "/cheatsheet/",
]);

test("every search destination resolves to generated content", () => {
  const domainRoutes = new Set(domains.map((domain) => `/atlas/${domain.slug}/`));
  const algorithmRoutes = new Set(algorithms.map((algorithm) => `/algorithms/${algorithm.id}/`));
  const glossaryFragments = new Set(glossary.map((term) => slugify(term.term)));
  const timelineFragments = new Set(timeline.map(timelineEventId));
  const keys = new Set<string>();

  for (const item of searchIndex) {
    const key = `${item.href}\0${item.title}`;
    assert.ok(!keys.has(key), `duplicate search item: ${item.title}`);
    keys.add(key);

    const [path, fragment] = item.href.split("#");
    if (fragment) {
      if (path === "/glossary/") assert.ok(glossaryFragments.has(fragment), item.href);
      else if (path === "/timeline/") assert.ok(timelineFragments.has(fragment), item.href);
      else assert.fail(`unexpected fragment destination: ${item.href}`);
      continue;
    }
    assert.ok(
      staticRoutes.has(path) || domainRoutes.has(path) || algorithmRoutes.has(path),
      `unknown search destination: ${item.href}`,
    );
  }
});

test("empty queries return no matches", () => {
  assert.deepEqual(search(""), { items: [], total: 0 });
  assert.deepEqual(search("   "), { items: [], total: 0 });
});

test("exact algorithm matches rank first", () => {
  const result = search("ML-KEM");
  assert.equal(result.items[0]?.title, "ML-KEM");
  assert.ok(result.total >= result.items.length);
  assert.ok(result.items.length > 0);
});

test("limits do not misreport the total", () => {
  const result = search("ML-KEM", 1);
  assert.equal(result.items.length, 1);
  assert.ok(result.total > 1);
});

test("multi-token queries require every token", () => {
  assert.equal(search("quantum banana").total, 0);
  const result = search("SP 800-208");
  assert.ok(result.items.some((item) => item.title === "LMS & XMSS"));
  assert.ok(result.items.every((item) => {
    const haystack = `${item.title} ${item.text} ${item.tag ?? ""}`.toLowerCase();
    return haystack.includes("sp") && haystack.includes("800-208");
  }));
});

test("search indexes visible domain detail text", () => {
  assert.ok(search("WarnWeakCrypto").items.some((item) => item.title === "SSH"));
  assert.ok(search("quorum").items.some((item) => item.title === "TPMs, HSMs & roots of trust"));
});

test("search includes historical timeline events", () => {
  assert.ok(search("1994").items.some((item) => item.title.includes("Shor's algorithm")));
  assert.ok(search("2016").items.some((item) => item.title.includes("NIST calls")));
  assert.ok(search("2017").items.some((item) => item.title.includes("69 submissions")));
  assert.ok(search("2020").items.some((item) => item.title.includes("SP 800-208")));
});
