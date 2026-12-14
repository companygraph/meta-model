// verify/flow-fixture.mjs
// The restaurant the flow pack is tested on, shared by flow.test.mjs, which holds the pack's
// checks to it, and by name-cells.test.mjs and the flow-*.test.mjs files, which read it as a
// parsed instance. The flow pack is read through its real schemas: packs/flow/ is read from
// disk, so a test fails if the schemas and the checks part. The core types a flow, a step and a data object name are bare, as
// landscape.test.mjs has them, but for a process and a phase: a phase is slim and written here,
// since a flow that realizes one is held against its seats and its deliverables.
import fs from "node:fs";
import { checkInstance, vocabularyOf } from "../lib/checks.mjs";
import { flowGraphOf } from "../lib/flow.mjs";
import { parseInstance } from "../lib/instance.mjs";
import { exampleSchemas } from "./example.mjs";

const pack = (n) => fs.readFileSync(new URL(`../packs/flow/${n}-schema.md`, import.meta.url), "utf8");
const head = (type, location) => [`# ${type[0].toUpperCase()}${type.slice(1)} Schema`, "", `> A ${type}.`, "", "## File Location", "", `\`${location}\``, ""];
const bare = (type, location) => [...head(type, location), "## Frontmatter", "", "No YAML frontmatter.", "",
  "## Sections", "", "| Section | Required | Description |", "| --- | --- | --- |", ""].join("\n");
const fields = (rows) => ["| Field | Required | Type | Description |", "| --- | --- | --- | --- |", ...rows.map((r) => `| ${r.join(" | ")} |`)];
const phaseSchema = [
  "# Phase Schema", "", "> A phase.", "", "**Owner:** process", "", "## File Location", "", "`model/processes/<process>/phases/*.md`", "",
  "## Frontmatter", "", ...fields([
    ["`owner`", "Yes", "ref → seat", "The seat accountable for the phase"],
    ["`escalation-authority`", "Yes", "ref → seat", "The seat that decides when the gate cannot be met"],
    ["`executed-by`", "Yes", "array of ref → seat", "The seats that do the work"],
    ["`supported-by`", "No", "array of ref → seat", "The seats consulted"],
    ["`gate-approvers`", "Yes", "array of ref → seat", "The seats that approve passage out of the phase"],
  ]), "",
  "## Sections", "", "| Section | Required | Description |", "| --- | --- | --- |",
  "| `## What it produces` | Yes | Table. What leaves the phase; its columns are declared below. |", "",
  "`## What it produces` is a table with these columns:", "",
  "| Column | Required | Type | Description |", "| --- | --- | --- | --- |",
  "| `Deliverable` | Yes | string | What leaves the phase |", "| `Description` | Yes | string | What it is |", "",
].join("\n");
const PACKS = [{ name: "flow", dir: "meta/flow" }];
const F = "model/flows";
const K = "model/step-kinds";
const step = (flowDir, slug) => `${F}/${flowDir}/steps/${slug}.md`;
const list = (field, names) => `${field}:\n${names.map((n) => `  - ${n}`).join("\n")}`;
const page = (h1, tagline) => `# ${h1}\n\n> ${tagline}\n`;
// A blank cell is one space, as a hand-written table has it, so an edit can find `| |`.
const row = (cells) => `|${cells.map((c) => (c ? ` ${c} ` : " ")).join("|")}|`;
const table = (cols, rows) => `${row(cols)}\n${row(cols.map(() => "---"))}\n${rows.map(row).join("\n")}\n`;
const section = (name, cols, rows) => (rows.length ? ["", `## ${name}`, "", table(cols, rows).trimEnd()] : []);
const kind = (h1, element) => ["---", "source: Local", `element: ${element}`, "---", "", `# ${h1}`, "", `> A kind of step.`, "",
  "## What it means", "", "What a step of this kind is, and which steps are not of it.", ""].join("\n");
const flow = ({ h1, tagline, features = [], realizes = [] }) => [
  "---", "source: Local", ...(features.length ? [list("features", features)] : []), "---", "", `# ${h1}`, "", `> ${tagline}`,
  ...section("Realizes", ["Type", "Entity", "Owner"], realizes), "",
].join("\n");
const stepPage = ({ h1, tagline, kind: k, lane, calls, question, split, join, outcome, messageTo, messageFrom, message, leadsTo = [], data = [], sends = [] }) => [
  "---", "source: Local", `kind: ${k}`,
  ...(lane ? [`lane: ${lane}`] : []), ...(calls ? [`calls: ${calls}`] : []), ...(question ? [`question: ${question}`] : []),
  ...(split ? [`split: ${split}`] : []), ...(join ? [`join: ${join}`] : []), ...(outcome ? [`outcome: ${outcome}`] : []),
  ...(messageTo ? [`message-to: ${messageTo}`] : []), ...(messageFrom ? [`message-from: ${messageFrom}`] : []), ...(message ? [`message: ${message}`] : []),
  "---", "", `# ${h1}`, "", `> ${tagline}`,
  ...section("Leads to", ["Step", "When"], leadsTo.map((r) => (Array.isArray(r) ? r : [r, ""]))),
  ...section("Data", ["Data object", "Access"], data),
  ...section("Sends", ["Type", "Entity", "Owner", "Message"], sends.map((r) => [r[0], r[1], r[2] ?? "", r[3] ?? ""])), "",
].join("\n");
const dataObject = ({ h1, tagline, realizes }) => ["---", "source: Local", ...(realizes ? [`realizes: ${realizes}`] : []), "---", "", page(h1, tagline)].join("\n");
const slug = (h1) => h1.toLowerCase().replace(/ /g, "-");
const steps = (dir, pages) => pages.map((p) => [step(dir, slug(p.h1)), stepPage(p)]);
const nothingYet = (path) => [path, `# ${path.split("/").slice(-2, -1)[0]}\n\n> Nothing yet.\n`];

const tree = (change = (m) => m) => change(new Map([
  ["meta/flow/flow-schema.md", pack("flow")],
  ["meta/flow/step-schema.md", pack("step")],
  ["meta/flow/flow-data-object-schema.md", pack("flow-data-object")],
  ["meta/flow/step-kind-schema.md", pack("step-kind")],
  ["meta/core/source-schema.md", bare("source", "model/sources/*.md")],
  ["meta/core/seat-schema.md", bare("seat", "model/seats/*.md")],
  ["meta/core/feature-schema.md", bare("feature", "model/features/*.md")],
  ["meta/core/concept-schema.md", bare("concept", "model/concepts/*.md")],
  ["meta/core/process-schema.md", bare("process", "model/processes/<process>/<process>.md")],
  ["meta/core/phase-schema.md", phaseSchema],
  ["model/sources/local.md", page("Local", "Here.")],
  ["model/seats/host.md", page("Host", "Seats the guests.")],
  ["model/seats/cook.md", page("Cook", "Cooks what is ordered.")],
  ["model/seats/dishwasher.md", page("Dishwasher", "Washes up.")],
  ["model/features/table-booking.md", page("Table booking", "A guest books a table for a time.")],
  ["model/concepts/booking.md", page("Booking", "A table held for a guest at a time.")],
  ["model/processes/service/service.md", page("Service", "An evening of guests, from the doors opening to their closing.")],
  ["model/processes/service/phases/seating.md", [
    "---", "owner: Host", "escalation-authority: Host", list("executed-by", ["Host"]), list("supported-by", ["Cook"]), list("gate-approvers", ["Host"]), "---", "",
    "# Seating", "", "> Every party that arrives sits at a table.", "", "## What it produces", "",
    table(["Deliverable", "Description"], [["Seated party", "A party at its table, which the kitchen knows of"]]),
  ].join("\n")],
  nothingYet("model/processes/service/tracks/README.md"),
  [`${K}/task.md`, kind("Task", "task")],
  [`${K}/call.md`, kind("Call", "call-activity")],
  [`${K}/start.md`, kind("Start", "start-event")],
  [`${K}/message-start.md`, kind("Message start", "message-start-event")],
  [`${K}/message-throw.md`, kind("Message throw", "message-throw-event")],
  [`${K}/end.md`, kind("End", "end-event")],
  [`${K}/message-end.md`, kind("Message end", "message-end-event")],
  [`${F}/seat-a-party/seat-a-party.md`, flow({
    h1: "Seat a party", tagline: "A party arrives at the door, and the flow ends when it sits at a table the kitchen knows of.",
    features: ["Table booking"], realizes: [["phase", "Seating", "Service"]],
  })],
  [`${F}/seat-a-party/flow-data-objects/booking-list.md`, dataObject({ h1: "Booking list", tagline: "The evening's bookings, by time and name.", realizes: "Booking" })],
  [`${F}/seat-a-party/flow-data-objects/seated-party.md`, dataObject({ h1: "Seated party", tagline: "A party at its table, with the time it sat down." })],
  ...steps("seat-a-party", [
    { h1: "Party arrived", tagline: "A party stands at the door.", kind: "Start", leadsTo: ["Check the booking"] },
    { h1: "Check the booking", tagline: "The host looks the party up in the evening's bookings.", kind: "Task", lane: "Host", question: "Booking found?",
      leadsTo: [["Show the party to the table", "yes"], ["Offer a free table", "no"]], data: [["Booking list", "reads"]] },
    { h1: "Offer a free table", tagline: "The host offers a party with no booking a table that is free.", kind: "Task", lane: "Host", leadsTo: ["Show the party to the table"] },
    { h1: "Show the party to the table", tagline: "The host takes the party to its table.", kind: "Task", lane: "Host", split: "parallel",
      leadsTo: ["Hand out the menus", "Tell the kitchen"], data: [["Seated party", "writes"]] },
    { h1: "Hand out the menus", tagline: "Each guest at the table gets a menu.", kind: "Task", lane: "Host", leadsTo: ["Party seated"] },
    { h1: "Tell the kitchen", tagline: "The table tablet tells the kitchen a party has sat down.", kind: "Message throw", lane: "Table tablet",
      leadsTo: ["Party seated"], sends: [["step", "Order announced", "Cook an order"]] },
    { h1: "Party seated", tagline: "The party sits with its menus, and the kitchen knows.", kind: "End", join: "parallel" },
  ]),
  [`${F}/cook-an-order/cook-an-order.md`, flow({ h1: "Cook an order", tagline: "An order reaches the kitchen, and the flow ends when its dishes are served." })],
  nothingYet(`${F}/cook-an-order/flow-data-objects/README.md`),
  ...steps("cook-an-order", [
    { h1: "Order announced", tagline: "The kitchen hears of an order.", kind: "Message start", leadsTo: ["Cook the dishes"] },
    { h1: "Cook the dishes", tagline: "The cook cooks what was ordered.", kind: "Task", lane: "Cook", leadsTo: ["Dishes served"] },
    { h1: "Dishes served", tagline: "The dishes reach the guest.", kind: "Message end", messageTo: "Guest" },
  ]),
  [`${F}/run-an-evening/run-an-evening.md`, flow({
    h1: "Run an evening", tagline: "The doors open, and the flow ends when they close.", realizes: [["process", "Service", ""]],
  })],
  nothingYet(`${F}/run-an-evening/flow-data-objects/README.md`),
  ...steps("run-an-evening", [
    { h1: "Doors opened", tagline: "The restaurant is open for the evening.", kind: "Start", leadsTo: ["Seating"] },
    { h1: "Seating", tagline: "Every party that arrives is seated.", kind: "Call", calls: "Seat a party", leadsTo: ["Doors closed"] },
    { h1: "Doors closed", tagline: "The restaurant is closed for the evening.", kind: "End" },
  ]),
  [`${F}/supplier/supplier.md`, flow({ h1: "Supplier", tagline: "Whoever delivers what the kitchen orders; nobody has written its inside." })],
  nothingYet(`${F}/supplier/steps/README.md`),
  nothingYet(`${F}/supplier/flow-data-objects/README.md`),
]));
const failures = (files) => checkInstance(files, { core: "meta/core", model: "model", packs: PACKS }).failures;
const edit = (path, from, to) => (m) => m.set(path, m.get(path).replace(from, to));
const only = (f, ...words) => f.filter((x) => words.every((w) => x.includes(w)));

// A tree read as an instance is: the pages under `model/` keyed without it, the schemas keyed as
// the parser reads them, core's bare and the pack's under its name. The parser reads an instance
// from its identity, its root, and refuses one without; the restaurant is a fixture for the
// checks, which need none, so an identity is added here where the tree holds none.
const graphOf = (files) => {
  const pages = new Map(), schemas = new Map();
  for (const [path, text] of files) {
    if (path.startsWith("model/")) pages.set(path.slice("model/".length), text);
    else if (path.startsWith("meta/core/")) schemas.set(path.slice("meta/core/".length), text);
    else if (path.startsWith("meta/flow/")) schemas.set(`flow/${path.slice("meta/flow/".length)}`, text);
  }
  if (!schemas.has("identity-schema.md")) schemas.set("identity-schema.md", bare("identity", "model/identity.md"));
  if (!pages.has("identity.md")) pages.set("identity.md", page("Restaurant", "A restaurant."));
  return { graph: parseInstance(pages, { schemas }), schemas, types: vocabularyOf({ core: "meta/core", packs: PACKS }).types };
};

// The meta-model's own example as a parsed instance: every page under example/model, keyed
// relative to it, read against the schemas the example takes, as check.mjs parses it.
const exampleGraph = () => {
  const root = new URL("../example/model/", import.meta.url);
  const pages = new Map();
  for (const path of fs.readdirSync(root, { recursive: true, encoding: "utf8" }).map((p) => p.split("\\").join("/")).sort())
    if (path.endsWith(".md")) pages.set(path, fs.readFileSync(new URL(path, root), "utf8"));
  return parseInstance(pages, { schemas: exampleSchemas() });
};

// The flows the layout and the file are held to, one set for every test that reads them: the
// example's three, and the restaurant's three with steps, which hold a parallel split and its
// join, a call and a flow with no lanes.
const flowsUnderTest = () => {
  const example = exampleGraph(), restaurant = graphOf(tree()).graph;
  const read = (graph, name) => [name, flowGraphOf(graph, graph.entities.find((e) => e.type === "flow" && e.name === name).id)];
  return [
    ...["Build a change", "Publish a release", "Credit a charge"].map((name) => read(example, name)),
    ...["Seat a party", "Cook an order", "Run an evening"].map((name) => read(restaurant, name)),
  ];
};

export { tree, edit, F, K, step, kind, flow, steps, dataObject, nothingYet, PACKS, failures, only, graphOf, exampleGraph, flowsUnderTest };
