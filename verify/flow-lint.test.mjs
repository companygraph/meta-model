// Every flow the layout and the file are held to, written as a BPMN 2.0 file and read by two
// tools from outside the family: bpmn-moddle, the reader under bpmn-js, which reads it with no
// warning, and bpmnlint, the linter under Camunda's modeler, which with its recommended rules
// reports nothing, warnings included. `standard-size` is off: it asks a task to be 100 by 80, and
// the layout's is 128 by 64, to hold a longer name on two lines. Each rule a page can break is
// also one of the pack's own checks, in flow.test.mjs, so `check` holds the pages to it without a
// dependency; this test holds the writer and the layout. Both tools are development dependencies,
// which nothing in lib/ or bin/ imports.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { BpmnModdle } from "bpmn-moddle";
import { Linter } from "bpmnlint";
import { flowFileOf, flowGraphOf, flowLayoutOf } from "../lib/flow.mjs";
import { flowsUnderTest, graphOf, step, tree } from "./flow-fixture.mjs";

const require = createRequire(import.meta.url);
const NodeResolver = require("bpmnlint/lib/resolver/node-resolver.js");
const config = { extends: "bpmnlint:recommended", rules: { "standard-size": "off" } };

for (const [name, g] of flowsUnderTest()) {
  test(`${name} is read with no warning and linted with no report`, async () => {
    const { rootElement, warnings } = await new BpmnModdle().fromXML(flowFileOf(g, flowLayoutOf(g)));
    assert.deepEqual(warnings.map((w) => w.message), [], name);
    // A linter is made for each file, since a rule keeps what it has seen from one file to the next.
    const reports = await new Linter({ config, resolver: new NodeResolver() }).lint(rootElement);
    assert.deepEqual(Object.entries(reports).flatMap(([rule, found]) => found.map((r) => `${rule}: ${r.id} ${r.message}`)), [], name);
  });
}

test("the linter reports a file the pages could once write: two plain starts in one flow", async () => {
  // So that a clean report means something: the restaurant's Seat a party with a second plain
  // start, which the pack's checks now refuse and the writer still writes, is reported by the
  // rule that check stands for, and by no other.
  const { graph } = graphOf(tree((m) => m.set(step("seat-a-party", "walk-in"), [
    "---", "source: Local", "kind: Start", "---", "", "# Walk in", "", "> A party walks in with no booking.", "",
    "## Leads to", "", "| Step | When |", "| --- | --- |", "| Offer a free table | |", "",
  ].join("\n"))));
  const g = flowGraphOf(graph, graph.entities.find((e) => e.type === "flow" && e.name === "Seat a party").id);
  const { rootElement } = await new BpmnModdle().fromXML(flowFileOf(g, flowLayoutOf(g)));
  const reports = await new Linter({ config, resolver: new NodeResolver() }).lint(rootElement);
  assert.deepEqual(Object.keys(reports), ["single-blank-start-event"]);
});
