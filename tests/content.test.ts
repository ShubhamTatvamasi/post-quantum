import assert from "node:assert/strict";
import { test } from "node:test";

import { algorithms, baselines, fmtBytes } from "../src/data/algorithms";
import { domains } from "../src/data/domains";
import { glossary } from "../src/data/glossary";
import { timeline, timelineEventId } from "../src/data/timeline";
import { icons } from "../src/lib/icons";
import { slugify } from "../src/lib/slug";
import { layers, statusMeta } from "../src/lib/types";

const algorithmIds = new Set(algorithms.map((algorithm) => algorithm.id));
const domainSlugs = new Set(domains.map((domain) => domain.slug));
const layerIds = new Set(layers.map((layer) => layer.id));

function assertHttpsSource(source: { label: string; href: string }) {
  assert.ok(source.label.trim().length > 0, "source labels must not be empty");
  const url = new URL(source.href);
  assert.equal(url.protocol, "https:", `source must use HTTPS: ${source.href}`);
}

test("domain IDs, layers, icons, statuses and relationships are valid", () => {
  assert.equal(domainSlugs.size, domains.length, "domain slugs must be unique");
  for (const domain of domains) {
    assert.match(domain.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(domain.name.trim() && domain.short.trim() && domain.headline.trim());
    assert.ok(layerIds.has(domain.layer), `${domain.slug}: unknown layer ${domain.layer}`);
    assert.ok(domain.glyph in icons, `${domain.slug}: unknown icon ${domain.glyph}`);
    assert.ok(domain.status in statusMeta, `${domain.slug}: unknown status ${domain.status}`);
    assert.ok(domain.steps.length > 0, `${domain.slug}: migration steps are required`);
    assert.ok(domain.standards.length > 0, `${domain.slug}: standards are required`);
    for (const related of domain.related) {
      assert.ok(domainSlugs.has(related), `${domain.slug}: unknown related domain ${related}`);
      assert.notEqual(related, domain.slug, `${domain.slug}: cannot be related to itself`);
    }
    for (const tool of domain.tools) {
      assert.ok(tool === "sym" || algorithmIds.has(tool), `${domain.slug}: unknown tool ${tool}`);
    }
  }
});

test("algorithm IDs, parameters and sources are valid", () => {
  assert.equal(algorithmIds.size, algorithms.length, "algorithm IDs must be unique");
  for (const algorithm of algorithms) {
    assert.match(algorithm.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(algorithm.params.length > 0, `${algorithm.id}: parameter sets are required`);
    assert.ok(algorithm.sources.length > 0, `${algorithm.id}: sources are required`);
    const labels = new Set<string>();
    for (const param of algorithm.params) {
      assert.ok(!labels.has(param.label), `${algorithm.id}: duplicate parameter ${param.label}`);
      labels.add(param.label);
      assert.ok(param.level === null || (param.level >= 1 && param.level <= 5));
      for (const size of [param.publicKey, param.secretKey, param.artifact]) {
        assert.ok(size === null || size > 0, `${param.label}: sizes must be positive or null`);
      }
    }
    for (const source of algorithm.sources) assertHttpsSource(source);
  }
});

test("HQC uses the current v5.1 names and default sizes", () => {
  const hqc = algorithms.find((algorithm) => algorithm.id === "hqc");
  assert.ok(hqc);
  assert.deepEqual(
    hqc.params.map(({ label, publicKey, secretKey, artifact }) => ({
      label,
      publicKey,
      secretKey,
      artifact,
    })),
    [
      { label: "HQC-1", publicKey: 2241, secretKey: 32, artifact: 4433 },
      { label: "HQC-3", publicKey: 4514, secretKey: 32, artifact: 8978 },
      { label: "HQC-5", publicKey: 7237, secretKey: 32, artifact: 14421 },
    ],
  );
  assert.ok(hqc.sources.some((source) => source.href.endsWith("hqc_specifications_v5.1.pdf")));
});

test("SLH-DSA includes all twelve FIPS 205 parameter sets", () => {
  const slh = algorithms.find((algorithm) => algorithm.id === "slh-dsa");
  assert.ok(slh);
  assert.equal(slh.params.length, 12);
  assert.equal(slh.params.filter((param) => param.label.includes("-SHA2-")).length, 6);
  assert.equal(slh.params.filter((param) => param.label.includes("-SHAKE-")).length, 6);
});

test("classical baselines tolerate unavailable encodings", () => {
  for (const baseline of baselines) {
    assert.ok(baseline.publicKey > 0 && baseline.artifact > 0);
    assert.ok(baseline.secretKey === null || baseline.secretKey > 0);
  }
  assert.equal(fmtBytes(null), "—");
  assert.equal(fmtBytes(999), "999 B");
  assert.equal(fmtBytes(1000), "1 kB");
  assert.equal(fmtBytes(1088), "1.1 kB");
});

test("glossary fragment IDs are unique and nonempty", () => {
  const ids = glossary.map((term) => slugify(term.term));
  assert.equal(new Set(ids).size, ids.length, "glossary fragment IDs must be unique");
  for (const id of ids) assert.ok(id.length > 0);
});

test("timeline IDs are unique, chronological and fully cited", () => {
  const ids = timeline.map(timelineEventId);
  assert.equal(new Set(ids).size, ids.length, "timeline fragment IDs must be unique");
  for (let index = 0; index < timeline.length; index += 1) {
    const event = timeline[index];
    assert.match(event.date, /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/);
    assert.ok(event.date.startsWith(String(event.year)));
    assert.ok(event.sources.length > 0, `${event.title}: at least one source is required`);
    for (const source of event.sources) assertHttpsSource(source);
    if (index > 0) {
      const previous = timeline[index - 1];
      const sortableDate = (date: string) => (date.length === 4 ? `${date}-12-31` : date);
      const previousDate = sortableDate(previous.date);
      const eventDate = sortableDate(event.date);
      assert.ok(
        previousDate < eventDate || (previousDate === eventDate && previous.title <= event.title),
        `timeline is not sorted at ${event.title}`,
      );
    }
  }
});

test("year-only timeline events follow exact dates in that year", () => {
  const procurement = timeline.findIndex((event) => event.date === "2027-01-01");
  const hqc = timeline.findIndex((event) => event.title === "FIPS 207 expected; FIPS 206 still pending");
  assert.ok(procurement >= 0 && hqc >= 0);
  assert.ok(procurement < hqc, "January 2027 procurement must precede the year-only FIPS expectation");
});
