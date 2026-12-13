// flowFileOf, one flow written as a BPMN 2.0 file with its diagram: the collaboration, the process
// and the diagram interchange, from the flow graph and its layout. The repository's code takes no
// dependency, so the file's structure is read here with regular expressions; that a real reader
// opens it and a linter passes it is flow-lint.test.mjs's, with two development dependencies. The
// example's three flows and the restaurant's Seat a party are kept whole beside the tests, and
// UPDATE_FLOW_FILES=1 writes them anew.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { flowFileOf, flowGraphOf, flowLayoutOf } from "../lib/flow.mjs";
import { K, edit, exampleGraph, flowsUnderTest, graphOf, kind, step, tree } from "./flow-fixture.mjs";

const graph = exampleGraph();
const idOf = (type, name) => graph.entities.find((e) => e.type === type && e.name === name).id;
const fileOf = (g) => flowFileOf(g, flowLayoutOf(g));
const flowOf = (instance, name) => flowGraphOf(instance, instance.entities.find((e) => e.type === "flow" && e.name === name).id);
const tags = (xml) => [...xml.matchAll(/<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>/g)];
// The element whose id is `id`, as its tag, its attributes and what it holds.
const elementOf = (xml, id) => {
  const m = xml.match(new RegExp(`<([\\w:]+) id="${id}"([^>]*?)(?:/>|>([\\s\\S]*?)</\\1>)`));
  assert.ok(m, id);
  return { tag: m[1], attrs: m[2], body: m[3] ?? "" };
};
const balanced = (xml, name) => {
  const open = [];
  for (const [, close, tag, , self] of tags(xml)) { if (self) continue; if (close) assert.equal(open.pop(), tag, name); else open.push(tag); }
  assert.deepEqual(open, [], name);
};

test("the file's tags balance, its ids are unique and valid, and every reference names an id in it", () => {
  for (const [name, g] of flowsUnderTest()) {
    const xml = flowFileOf(g, flowLayoutOf(g));
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n') && xml.endsWith("\n") && !xml.includes("\r"), name);
    balanced(xml, name);
    const ids = [...xml.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, name);
    for (const id of ids) assert.match(id, /^[A-Za-z_][\w.-]*$/, name);
    const refs = [...xml.matchAll(/\s(?:sourceRef|targetRef|processRef|bpmnElement|dataObjectRef)="([^"]+)"/g)].map((m) => m[1]);
    const inner = [...xml.matchAll(/<(?:flowNodeRef|sourceRef|targetRef)>([^<]+)</g)].map((m) => m[1]);
    for (const r of [...refs, ...inner]) assert.ok(ids.includes(r), `${name}: ${r}`);
  }
});

test("a call names the called flow's process, which is in the called flow's own file under the same id", () => {
  const { graph: restaurant } = graphOf(tree());
  const caller = fileOf(flowOf(restaurant, "Run an evening")), called = fileOf(flowOf(restaurant, "Seat a party"));
  const calledElement = caller.match(/<callActivity [^>]*calledElement="([^"]+)"/)?.[1];
  const process = called.match(/<process id="([^"]+)"/)?.[1];
  assert.ok(calledElement && process);
  assert.equal(calledElement, process);
  // The caller's own process is another one.
  assert.notEqual(caller.match(/<process id="([^"]+)"/)?.[1], calledElement);
});

test("every node, line and label of the layout is in the diagram, at its place", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), l = flowLayoutOf(g), xml = flowFileOf(g, l);
  for (const n of l.nodes) assert.ok(xml.includes(`bpmnElement="${n.key}"`), n.key);
  const first = l.nodes[0];
  assert.ok(xml.includes(`<dc:Bounds x="${first.x}" y="${first.y}" width="${first.w}" height="${first.h}"`));
  assert.equal((xml.match(/<bpmndi:BPMNEdge /g) ?? []).length, l.lines.length);
  // Each line's waypoints are its points, and each label's bounds stand under what it names.
  for (const line of l.lines) {
    const edge = xml.match(new RegExp(`<bpmndi:BPMNEdge [^>]*bpmnElement="${line.key}">([\\s\\S]*?)</bpmndi:BPMNEdge>`))?.[1] ?? "";
    assert.deepEqual([...edge.matchAll(/<di:waypoint x="([^"]+)" y="([^"]+)"/g)].map((m) => [Number(m[1]), Number(m[2])]), line.points, line.key);
  }
  for (const b of l.labels) {
    const shape = xml.match(new RegExp(`<bpmndi:BPMN(?:Shape|Edge) [^>]*bpmnElement="${b.of}"[^>]*>([\\s\\S]*?)</bpmndi:BPMN(?:Shape|Edge)>`))?.[1] ?? "";
    assert.match(shape, new RegExp(`<bpmndi:BPMNLabel>\\s*<dc:Bounds x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" />`), b.of);
  }
});

test("the elements are the standard's: a message end, a service task, two exclusive gateways, a call and a timer", () => {
  const g = flowGraphOf(graph, idOf("flow", "Build a change")), xml = fileOf(g);
  const keyOf = (fg, name) => fg.nodes.find((n) => n.name === name).key;
  const end = elementOf(xml, keyOf(g, "Change handed to release"));
  assert.equal(end.tag, "endEvent");
  assert.match(end.body, /<messageEventDefinition \/>/);
  assert.equal(elementOf(xml, keyOf(g, "Run the suite")).tag, "serviceTask");
  assert.equal(elementOf(xml, keyOf(g, "Write the change")).tag, "task");
  assert.equal(elementOf(xml, keyOf(g, "Specification approved")).body.includes("EventDefinition"), false);
  const gateways = g.nodes.filter((n) => n.kind === "gateway");
  assert.equal(gateways.length, 2);
  for (const n of gateways) assert.equal(elementOf(xml, n.key).tag, "exclusiveGateway");
  assert.equal((xml.match(/<exclusiveGateway /g) ?? []).length, 2);
  assert.match(elementOf(xml, gateways.find((n) => n.name).key).attrs, /name="Change accepted\?"/);

  // Run an evening, its start made a timer by an edit.
  const { graph: restaurant } = graphOf(tree((m) => {
    m.set(`${K}/timer-start.md`, kind("Timer start", "timer-start-event"));
    return edit(step("run-an-evening", "doors-opened"), "kind: Start", "kind: Timer start")(m);
  }));
  const evening = flowOf(restaurant, "Run an evening"), file = fileOf(evening);
  const start = elementOf(file, keyOf(evening, "Doors opened"));
  assert.equal(start.tag, "startEvent");
  assert.match(start.body, /<timerEventDefinition \/>/);
  const call = elementOf(file, keyOf(evening, "Seating"));
  assert.equal(call.tag, "callActivity");
  assert.match(call.attrs, /calledElement="[^"]+"/);
  // A sub-process and a call are drawn collapsed, a pool and its lanes horizontal.
  assert.match(file, new RegExp(`<bpmndi:BPMNShape [^>]*bpmnElement="${keyOf(evening, "Seating")}" isExpanded="false">`));
  assert.match(file, new RegExp(`<bpmndi:BPMNShape [^>]*bpmnElement="${evening.flow.key}" isHorizontal="true">`));
});

test("a plain intermediate event is a throw event with no definition, and keeps a read", () => {
  // Tell the kitchen made a plain intermediate event that reads the booking list and writes the
  // seated party: the read stays, the write has no association on an event that throws.
  const { graph: restaurant } = graphOf(tree((m) => {
    m.set(`${K}/intermediate.md`, kind("Intermediate", "intermediate-event"));
    edit(step("seat-a-party", "tell-the-kitchen"), "kind: Message throw", "kind: Intermediate")(m);
    return edit(step("seat-a-party", "tell-the-kitchen"), "\n## Sends", "\n## Data\n\n| Data object | Access |\n| --- | --- |\n| Booking list | reads |\n| Seated party | writes |\n\n## Sends")(m);
  }));
  const g = flowOf(restaurant, "Seat a party"), xml = fileOf(g);
  const key = g.nodes.find((n) => n.name === "Tell the kitchen").key;
  const event = elementOf(xml, key);
  assert.equal(event.tag, "intermediateThrowEvent");
  assert.doesNotMatch(event.body, /EventDefinition/);
  assert.equal((event.body.match(/<dataInputAssociation /g) ?? []).length, 1);
  assert.doesNotMatch(event.body, /<dataOutputAssociation /);
  balanced(xml, "Seat a party");
});

test("a name with &, <, >, a double and a single quote is escaped and the tags still balance", () => {
  const instance = exampleGraph(), flow = instance.entities.find((e) => e.type === "flow" && e.name === "Credit a charge");
  const steps = instance.entities.filter((e) => e.type === "step" && e.owner === flow.id);
  const odd = (what) => `${what} & <it> "said" it's`;
  // A start's name, which no row names, a question, a lane and an outside party, all words on pages.
  const start = steps.find((s) => s.name === "Credit requested");
  start.name = odd("Start");
  start.fields["message-from"] = odd("Customer");
  steps.find((s) => s.name === "Check the charge").fields.question = odd("Wrong");
  for (const s of steps) if (s.fields.lane) s.fields.lane = odd("Desk");
  const g = flowGraphOf(instance, flow.id), xml = fileOf(g);
  const escaped = (what) => `${what} &amp; &lt;it&gt; &quot;said&quot; it&apos;s`;
  for (const what of ["Start", "Customer", "Wrong", "Desk"]) assert.ok(xml.includes(`name="${escaped(what)}"`), what);
  assert.ok(!xml.includes("<it>") && !xml.includes('"said"'));
  balanced(xml, "Credit a charge");
});

test("the file names no version and holds no color, and the same pages give the same file", () => {
  const standard = ["http://www.omg.org/spec/BPMN/20100524/MODEL", "http://www.omg.org/spec/BPMN/20100524/DI",
    "http://www.omg.org/spec/DD/20100524/DC", "http://www.omg.org/spec/DD/20100524/DI"];
  for (const [name, g] of flowsUnderTest()) {
    const xml = fileOf(g);
    assert.doesNotMatch(xml, /exporter|version="(?!1\.0" encoding)|color/i, name);
    assert.deepEqual([...xml.matchAll(/\sxmlns(?::\w+)?="([^"]+)"/g)].map((m) => m[1]).sort(), [...standard].sort(), name);
    assert.equal(fileOf(g), xml, name);
  }
  const reversed = { ...graph, entities: [...graph.entities].reverse(), edges: [...graph.edges].reverse() };
  for (const name of ["Build a change", "Publish a release", "Credit a charge"])
    assert.equal(fileOf(flowGraphOf(reversed, idOf("flow", name))), fileOf(flowGraphOf(graph, idOf("flow", name))), name);
});

for (const slug of ["build-a-change", "publish-a-release", "credit-a-charge"])
  test(`the example's ${slug} is the file kept beside the tests`, () => {
    const name = slug[0].toUpperCase() + slug.slice(1).replace(/-/g, " ");
    const xml = fileOf(flowGraphOf(graph, idOf("flow", name)));
    const kept = new URL(`./fixtures/flows/${slug}.bpmn`, import.meta.url);
    if (process.env.UPDATE_FLOW_FILES === "1") {
      fs.mkdirSync(new URL("./", kept), { recursive: true });
      fs.writeFileSync(kept, xml);
    }
    assert.equal(xml, fs.readFileSync(kept, "utf8"));
  });

test("the restaurant's seat-a-party is the file kept beside the tests", () => {
  // A flow in which no two lines would pass for one: kept as the layout wrote it before it left
  // any track free, and held to that by the layout's tests.
  const xml = fileOf(flowsUnderTest().find(([name]) => name === "Seat a party")[1]);
  const kept = new URL("./fixtures/flows/seat-a-party.bpmn", import.meta.url);
  if (process.env.UPDATE_FLOW_FILES === "1") fs.writeFileSync(kept, xml);
  assert.equal(xml, fs.readFileSync(kept, "utf8"));
});

test("a step that names a flow it calls is written with the called element only where it is a call", () => {
  // Seating made a plain task that still names Seat a party in `calls`, which the checks refuse.
  const { graph: restaurant } = graphOf(tree(edit(step("run-an-evening", "seating"), "kind: Call", "kind: Task")));
  const evening = flowOf(restaurant, "Run an evening"), file = fileOf(evening);
  assert.equal(evening.nodes.find((n) => n.name === "Seating").calls !== null, true);
  assert.equal(elementOf(file, evening.nodes.find((n) => n.name === "Seating").key).tag, "task");
  assert.doesNotMatch(file, /calledElement/);
});

test("characters XML 1.0 forbids are left out of names and documentation", () => {
  const instance = exampleGraph(), flow = instance.entities.find((e) => e.type === "flow" && e.name === "Credit a charge");
  const start = instance.entities.find((e) => e.type === "step" && e.owner === flow.id && e.name === "Credit requested");
  start.name = "Credit\u0008 requested\u000C";
  start.tagline = "A customer\u0000 asks.";
  const xml = fileOf(flowGraphOf(instance, flow.id));
  assert.ok(xml.includes('name="Credit requested"'));
  assert.ok(xml.includes("<documentation>A customer asks.</documentation>"));
  assert.doesNotMatch(xml, /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
});

test("a tagline with markup, quotes and the end of a section of character data comes back as written", () => {
  const instance = exampleGraph(), flow = instance.entities.find((e) => e.type === "flow" && e.name === "Credit a charge");
  flow.tagline = 'It is <b>&amp;</b> "quoted", it\'s ]]> and <!-- not a comment -->.';
  const xml = fileOf(flowGraphOf(instance, flow.id));
  const written = xml.match(/<process [^>]*>\s*<documentation>([^<]*)<\/documentation>/)?.[1] ?? "";
  const read = written.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  assert.equal(read, flow.tagline);
  balanced(xml, "Credit a charge");
});
