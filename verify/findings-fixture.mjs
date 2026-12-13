// verify/findings-fixture.mjs
// The tree the findings tests break one thing at a time: the example company, read with core and
// the packs it takes as the instance checks read them. The example raises nothing, so a case that
// edits one page and expects one failure proves which check raised it and nothing else. Shared by
// every findings test, as flow-fixture.mjs is shared by the flow tests, so each case runs through
// one wrapper and none is left asserting less than the rest.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkInstance } from "../lib/checks.mjs";
import { IMAGE_FILE } from "../lib/instance.mjs";
import { examplePacks } from "./example.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** @type {Map<string, string | Uint8Array> | undefined} */
let cached;

// Every file under core, each pack the example takes and the example's model, keyed as the checks
// read an instance: `core/…`, `packs/<pack>/…` and `model/…`. A picture arrives as bytes.
const read = () => {
  const files = new Map();
  const walk = (dir, prefix) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)))
      if (e.isDirectory()) walk(path.join(dir, e.name), `${prefix}${e.name}/`);
      else files.set(prefix + e.name, fs.readFileSync(path.join(dir, e.name), IMAGE_FILE.test(e.name) ? undefined : "utf8"));
  };
  walk(path.join(ROOT, "core"), "core/");
  for (const { dir } of examplePacks) walk(path.join(ROOT, dir), `${dir}/`);
  walk(path.join(ROOT, "example", "model"), "model/");
  return files;
};

/** A fresh copy of the example tree, changed by each of `changes` in turn. */
const tree = (...changes) => changes.reduce((m, change) => change(m) ?? m, new Map((cached ??= read())));

// The example takes no software pack, so its checks are broken on the graph beacon writes, read
// with core and the software pack as the consumer test reads it.
const SOFTWARE = [{ name: "software", dir: "packs/software" }];
/** @type {Map<string, string | Uint8Array> | undefined} */
let graphCached;
const readGraph = () => {
  const files = new Map();
  const walk = (dir, prefix) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)))
      if (e.isDirectory()) walk(path.join(dir, e.name), `${prefix}${e.name}/`);
      else files.set(prefix + e.name, fs.readFileSync(path.join(dir, e.name), "utf8"));
  };
  walk(path.join(ROOT, "core"), "core/");
  walk(path.join(ROOT, "packs", "software"), "packs/software/");
  walk(path.join(ROOT, "verify", "fixtures", "beacon-graph", "model"), "model/");
  return files;
};
/** A fresh copy of the beacon graph with core and the software pack, changed by each of `changes`. */
const graphTree = (...changes) => changes.reduce((m, change) => change(m) ?? m, new Map((graphCached ??= readGraph())));

/** Replace `from` by `to` in one file; fails loudly when `from` is not there, so a stale edit is never silent. */
const edit = (file, from, to) => (m) => {
  const text = m.get(file);
  if (typeof text !== "string" || !text.includes(from)) throw new Error(`${file} holds no ${JSON.stringify(from)}`);
  return m.set(file, text.replace(from, to));
};
const put = (file, text) => (m) => m.set(file, text);
const drop = (...files) => (m) => {
  for (const f of files) if (!m.delete(f)) throw new Error(`${f} is not in the tree`);
  return m;
};
const dropUnder = (prefix) => (m) => {
  for (const f of [...m.keys()]) if (f.startsWith(prefix)) m.delete(f);
  return m;
};

const TODAY = "2026-10-15";
/** The checks run over a tree as the example is run: core, the example's packs, a fixed date. */
const run = (files) => checkInstance(files, { core: "core", model: "model", packs: examplePacks, today: TODAY });
/** The checks run over the beacon graph: core, the software pack, the same fixed date. */
const runGraph = (files) => checkInstance(files, { core: "core", model: "model", packs: SOFTWARE, today: TODAY });

export { tree, graphTree, edit, put, drop, dropUnder, run, runGraph, TODAY };
