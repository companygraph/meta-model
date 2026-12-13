// The models the pictures are drawn from in diagram.test.mjs and diagram-steps.test.mjs: the
// example, read as the MCP server's snapshot read it before the shapes moved here, and models made
// from it for what it does not hold. Each is a diagram source; a fixture that edits one in place
// clones it first. The tests came from the MCP server with the shapes, and its reference instance,
// which this repository does not hold, is replaced by the example read against a core cut down for
// the test, or against core alone.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PACKS } from "../lib/checks.mjs";
import { IMAGE_FILE, typeOfAddress } from "../lib/instance.mjs";
import { diagramSourceOf } from "../lib/diagram.mjs";
import { EXAMPLE_PACKS } from "./example.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const fixtureRoot = ROOT;

// A made-up commit, which only a schema's link names.
export const COMMIT = "0123456789abcdef0123456789abcdef01234567";

// Every file under a folder but a picture, keyed by its path below it, in order.
const readDir = (root) => {
  const files = new Map();
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (!IMAGE_FILE.test(ent.name)) files.set(path.relative(root, p).split(path.sep).join("/"), fs.readFileSync(p, "utf8"));
    }
  };
  walk(root);
  return new Map([...files.entries()].sort(([a], [b]) => (a < b ? -1 : 1)));
};

// The folders each pack's pages sit in, from the release's own table of them.
const PACK_FOLDERS = Object.fromEntries(Object.entries(PACKS).map(([pack, rows]) => [pack, [...new Set(rows.map((r) => r.folder.split("/")[0]))]]));

/** The example's pages and the schemas it is read against, core's and each pack's under `<pack>/`. */
export function exampleFiles(packs = EXAMPLE_PACKS) {
  const schemas = readDir(path.join(ROOT, "core"));
  for (const pack of packs) for (const [file, text] of readDir(path.join(ROOT, "packs", pack))) schemas.set(`${pack}/${file}`, text);
  return { files: readDir(path.join(ROOT, "example", "model")), schemas };
}
const built = (files, schemas) => diagramSourceOf({ files, schemas, sub: "example/model/" });

export function exampleSource() {
  const { files, schemas } = exampleFiles();
  return built(files, schemas);
}

// The example read against core and every pack, the one it does not take among them: a pack's
// schemas add types and change nothing the parser returns for the example, and together they are
// more types than one picture holds.
export const withEveryPack = () => {
  const { files, schemas } = exampleFiles(Object.keys(PACKS));
  return built(files, schemas);
};

// The example read against core alone, with the pages of its packs left out: a model whose types
// are few enough to be drawn whole, and which declares no type of a pack.
export function coreAlone() {
  const { files, schemas } = exampleFiles([]);
  for (const folders of Object.values(PACK_FOLDERS)) for (const folder of folders) for (const key of [...files.keys()]) if (key.startsWith(`${folder}/`)) files.delete(key);
  return built(files, schemas);
}

// The example with the schemas of some types taken out, for a picture of a type the model does
// not declare.
export const without = (...types) => {
  const s = exampleSource();
  return { ...s, schemas: s.schemas.filter((x) => !types.includes(typeOfAddress(x.address))) };
};

// A schema's file in this repository at a commit, as the MCP server links it: core's under
// `core/`, a pack's under the units folder the core sits in.
export const OPTIONS = { schemaUrl: (schema) => `https://github.com/companygraph/meta-model/blob/${COMMIT}/${schema.address.startsWith("core/") ? "core/" : ""}${schema.path}` };

// An id made up for a page a fixture adds, in the form the example's own ids take.
export const FRESH_ID = "01a0ffff-0000-7000-8000-000000000001";

// The entity at an address, and its id.
export const at = (s, address) => {
  const e = s.entities.find((x) => x.address === address);
  if (!e) throw new Error(`nothing sits at ${address}`);
  return e;
};
export const idAt = (s, address) => at(s, address).id;

// Concepts made for the diagram tests, in the example's own form: a page, a tagline, and a
// Relations table naming other concepts by title. A row of `related` is a name, or a `[name, as]`
// pair when the row's own As cell matters to the test, and is empty otherwise. The example holds
// no concept with more than a handful of edges, none that names itself, and no title with
// Mermaid's own syntax in it.
const concept = (name, related) => `---\nsource: Local\n---\n\n# ${name}\n\n> A concept made for a test.\n`
  + (related.length ? `\n## Relations\n\n| Concept | Cardinality | As |\n| --- | --- | --- |\n${related
      .map((r) => (Array.isArray(r) ? r : [r, ""])).map(([rel, as]) => `| ${rel} | one | ${as} |`).join("\n")}\n` : "");

// A concept, Hub, that names `out` leaves and is named by `into` feeders: past the cap when
// `out` is large, and exactly at it when the leaves, the feeders and its source make fifty.
export function withHub({ out = 60, into = 5 } = {}) {
  const { files, schemas } = exampleFiles();
  const leaves = Array.from({ length: out }, (_, i) => `Leaf ${String(i).padStart(2, "0")}`);
  files.set("concepts/hub.md", concept("Hub", leaves));
  leaves.forEach((name, i) => files.set(`concepts/leaf-${String(i).padStart(2, "0")}.md`, concept(name, [])));
  for (let i = 0; i < into; i++) files.set(`concepts/feeder-${i}.md`, concept(`Feeder ${i}`, ["Hub"]));
  return built(files, schemas);
}

// Loop names itself and Partner; Partner names Loop back, under a title full of Mermaid syntax.
export const ODD = 'Partner "A" <B> #1 --> C';
export function withLoops() {
  const { files, schemas } = exampleFiles();
  files.set("concepts/loop.md", concept("Loop", ["Loop", ODD]));
  files.set("concepts/partner.md", concept(ODD, ["Loop"]));
  return built(files, schemas);
}

// The example's Delivery, with Build's table rewritten to two rows leading back to Specify, one
// of them with Mermaid's own characters in its outcome, and Release's stop row made a stay, so
// Delivery holds merged back arrows and, with Specify's stop removed too, no stop at all.
export function withBackFlows() {
  const s = structuredClone(exampleSource());
  const id = (p) => idAt(s, `processes/delivery/phases/${p}`);
  const table = (e) => e.sections.find((x) => x.heading === "If not met").tables[0];
  const byId = new Map(s.entities.map((e) => [e.id, e]));
  table(byId.get(id("specify"))).rows = [["reshaped", "Specify"]];
  table(byId.get(id("build"))).rows = [["respecified", "Specify"], ['held "for now" <#1>', "Specify"]];
  table(byId.get(id("release"))).rows = [["held", "Release"]];
  s.edges = s.edges.filter((x) => x.via !== "If not met.Leads to");
  s.edges.push(
    { from: id("specify"), via: "If not met.Leads to", to: id("specify"), attrs: { Outcome: "reshaped" } },
    { from: id("build"), via: "If not met.Leads to", to: id("specify"), attrs: { Outcome: "respecified" } },
    { from: id("build"), via: "If not met.Leads to", to: id("specify"), attrs: { Outcome: 'held "for now" <#1>' } },
    { from: id("release"), via: "If not met.Leads to", to: id("release"), attrs: { Outcome: "held" } },
  );
  return s;
}

// Bond names Glue with an As cell holding both a colon and a semicolon, the two characters an
// association's unquoted text must escape that a quoted label does not. Quoted names Glue with an
// As holding a quote and a semicolon, which must be mapped in one pass, since mapping after
// `label()` would break its `#quot;`.
export function withPunctuation() {
  const { files, schemas } = exampleFiles();
  files.set("concepts/bond.md", concept("Bond", [["Glue", "a: b; c"]]));
  files.set("concepts/glue.md", concept("Glue", []));
  files.set("concepts/quoted.md", concept("Quoted", [["Glue", 'the "glue"; a']]));
  return built(files, schemas);
}

// A domain no concept names, a process with no phases yet, and a concept in Pricing that names
// a concept of no domain at all.
export function withNothingToDraw() {
  const { files, schemas } = exampleFiles();
  files.set("domains/support.md", "---\nsource: Local\n---\n\n# Support\n\n> A domain made for a test, which no concept names.\n");
  files.set("processes/intake/intake.md", "---\nsource: Local\n---\n\n# Intake\n\n> A process made for a test, which has no phases yet.\n");
  files.set("concepts/stray.md", concept("Stray", []));
  files.set("concepts/priced.md", concept("Priced", ["Stray"]).replace("source: Local\n", "source: Local\ndomain: Pricing\n"));
  return built(files, schemas);
}

// An instance that takes the software pack: the example's model with one bounded context added,
// read against core and the pack's schemas, with the pages of the packs it does not take left out.
export const CONTEXT_ID = "01a0ffff-0000-7000-8000-0000000000bc";
const softwareFiles = () => {
  const { files, schemas } = exampleFiles(["software"]);
  for (const [pack, folders] of Object.entries(PACK_FOLDERS)) if (pack !== "software") for (const folder of folders) for (const key of [...files.keys()]) if (key.startsWith(`${folder}/`)) files.delete(key);
  files.set("bounded-contexts/quoting/quoting.md",
    `---\nid: ${CONTEXT_ID}\nsource: Local\nclassification: core\nrealizes:\n  - Pricing\n---\n\n# Quoting\n\n> Prices an order. Invoicing it is left to another context.\n\n## Responsibilities\n\n- Price an order before it is placed\n`);
  return { files, schemas };
};

// Bounded contexts drawn as the software pack draws them: the pack instance with four contexts
// beside Quoting and two aggregates inside it. Quoting conforms to Catalog and shares a kernel
// with Invoicing, which names the kernel back, so the two rows draw one arrow; Ordering is
// Quoting's customer; Archive relates to nothing. `disagree` has Catalog name Quoting as a
// partner as well, which Quoting's own row contradicts. Quote holds a line, Money and a Discount
// its root names no cardinality for, reaches a Customer it does not hold, and emits two events;
// Price list holds Money too, so a context's aggregates share one Money. `crowd` adds that many
// contexts conforming to Quoting and as many value objects Quote holds, to reach the cap.
export const CONTEXT_IDS = {
  catalog: "01a0ffff-0000-7000-8000-000000000101", invoicing: "01a0ffff-0000-7000-8000-000000000102",
  ordering: "01a0ffff-0000-7000-8000-000000000103", archive: "01a0ffff-0000-7000-8000-000000000104",
  quote: "01a0ffff-0000-7000-8000-000000000111", priceList: "01a0ffff-0000-7000-8000-000000000112",
  quoteDesign: "01a0ffff-0000-7000-8000-000000000121", lineDesign: "01a0ffff-0000-7000-8000-000000000122",
  money: "01a0ffff-0000-7000-8000-000000000123", discount: "01a0ffff-0000-7000-8000-000000000124",
  customer: "01a0ffff-0000-7000-8000-000000000125", priceListDesign: "01a0ffff-0000-7000-8000-000000000126",
  sent: "01a0ffff-0000-7000-8000-000000000131", accepted: "01a0ffff-0000-7000-8000-000000000132",
};
export const ODD_ATTRIBUTE = 'Note "a" #1: {x}';
const C = CONTEXT_IDS;
const table = (head, rows) => `| ${head.join(" | ")} |\n| ${head.map(() => "---").join(" | ")} |\n${rows.map((r) => `| ${r.join(" | ")} |`).join("\n")}\n`;
const context = (id, name, classification, relationships) =>
  `---\nid: ${id}\nsource: Local\nclassification: ${classification}\n---\n\n# ${name}\n\n> A context made for a test. What it leaves to another is not its point.\n\n## Responsibilities\n\n- Stand in a test\n${relationships.length ? `\n## Relationships\n\n${table(["Context", "Pattern"], relationships)}` : ""}`;
const design = (id, name, kind, attributes, relations) =>
  `---\nid: ${id}\nsource: Local\nkind: ${kind}\n---\n\n# ${name}\n\n> A term made for a test.\n${attributes.length ? `\n## Attributes\n\n${table(["Attribute", "Type"], attributes)}` : ""}${relations.length ? `\n## Relations\n\n${table(["Concept", "Cardinality"], relations)}` : ""}`;
const aggregate = (id, name, root, members, commands = [], transitions = []) =>
  `---\nid: ${id}\nsource: Local\nroot: ${root}\nmembers:\n${members.map((m) => `  - ${m}\n`).join("")}---\n\n# ${name}\n\n> What the test needs kept consistent.\n\n## Invariants\n\n${table(["Label", "Invariant"], [["INV-T1", "It holds after every change."]])}`
  + (commands.length ? `\n## Handled commands\n\n${table(["Command", "Emits", "When", "Description"], commands)}` : "")
  + (transitions.length ? `\n## State transitions\n\n${table(["From", "Command", "To"], transitions)}` : "");
const event = (id, name, by) => `---\nid: ${id}\nsource: Local\nemitted-by: ${by}\n---\n\n# ${name}\n\n> Something happened in a test.\n`;

export function withContexts({ disagree = false, crowd = 0 } = {}) {
  const { files, schemas } = softwareFiles();
  const dir = (...p) => ["bounded-contexts", ...p].join("/");
  const write = (file, text) => files.set(file, text);
  write(dir("quoting", "quoting.md"), context(CONTEXT_ID, "Quoting", "core", [["Catalog", "conformist"], ["Invoicing", "shared kernel"]]));
  write(dir("catalog", "catalog.md"), context(C.catalog, "Catalog", "supporting", disagree ? [["Quoting", "partnership"]] : []));
  write(dir("invoicing", "invoicing.md"), context(C.invoicing, "Invoicing", "core", [["Quoting", "shared kernel"]]));
  write(dir("ordering", "ordering.md"), context(C.ordering, "Ordering", "generic", [["Quoting", "customer/supplier"]]));
  write(dir("archive", "archive.md"), context(C.archive, "Archive", "generic", []));
  const crowded = Array.from({ length: crowd }, (_, i) => String(i).padStart(2, "0"));
  for (const n of crowded) {
    write(dir(`crowd-${n}`, `crowd-${n}.md`), context(`01a0ffff-0000-7000-8000-0000000002${n}`, `Crowd ${n}`, "generic", [["Quoting", "conformist"]]));
    write(dir("quoting", "concept-designs", `part-${n}.md`), design(`01a0ffff-0000-7000-8000-0000000003${n}`, `Part ${n}`, "value object", [], []));
  }
  write(dir("quoting", "aggregates", "quote.md"), aggregate(C.quote, "Quote", "Quote", ["Quote line", "Money", "Discount", ...crowded.map((n) => `Part ${n}`)],
    [["Send quote", "Quote sent", "", "Sends it to the customer"], ["Accept quote", "Quote accepted", "the customer signs before it expires", ""], ["Accept quote", "", "it has expired (INV-T1)", ""]],
    [["", "Send quote", "Sent"], ["Sent", "Accept quote", "Accepted"], ["Sent", "", "Expired"]]));
  write(dir("quoting", "aggregates", "price-list.md"), aggregate(C.priceList, "Price list", "Price list", ["Money"], [["Publish price list", "", "", ""]]));
  write(dir("quoting", "concept-designs", "quote.md"), design(C.quoteDesign, "Quote", "entity",
    [["Number", "string"], ["Total", "Money"], [ODD_ATTRIBUTE, "string"]], [["Quote line", "one to many"], ["Money", "one"], ["Customer", "maybe one"]]));
  write(dir("quoting", "concept-designs", "quote-line.md"), design(C.lineDesign, "Quote line", "entity", [["Quantity", "number"]], [["Money", "one"]]));
  write(dir("quoting", "concept-designs", "money.md"), design(C.money, "Money", "value object", [["Amount", "decimal"], ["Currency", "ISO 4217 code"]], []));
  write(dir("quoting", "concept-designs", "discount.md"), design(C.discount, "Discount", "value object", [], []));
  write(dir("quoting", "concept-designs", "customer.md"), design(C.customer, "Customer", "value object", [], []));
  write(dir("quoting", "concept-designs", "price-list.md"), design(C.priceListDesign, "Price list", "entity", [], [["Money", "many"]]));
  write(dir("quoting", "domain-events", "quote-sent.md"), event(C.sent, "Quote sent", "Quote"));
  write(dir("quoting", "domain-events", "quote-accepted.md"), event(C.accepted, "Quote accepted", "Quote"));
  return diagramSourceOf({ files, schemas, sub: "model/" });
}
