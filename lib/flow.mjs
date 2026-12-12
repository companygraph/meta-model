// One flow of an instance, read out of the parsed graph as what a BPMN 2.0 file draws: its nodes,
// lanes, sequence flows, data, the other parties and the messages between them. The pages hold
// no gateway, so the gateways are derived here from the fields that stand for them, and no
// position, which is the layout's to give.
//
// The reading draws what the pages say and judges nothing: a flow that fails a check of the pack
// is read all the same, and the checks say what is wrong with it. It refuses, with `FlowError`,
// only where it cannot read the path at all. It reads the graph and nothing else — no file, no
// clock, no environment — and orders everything by what the pages write, a step's address and a
// table's rows, so the same pages give the same result whatever order the graph lists them in.

/** @import { Entity, Edge, InstanceGraph } from "./instance.mjs" */

/**
 * One flow as a picture of it needs it. Every `key` is a valid XML id, made from an entity's id
 * where the thing has one, so it is the same in every run, and no two keys of one flow graph are
 * the same; later stages read keys and build none.
 * @typedef {object} FlowGraph
 * @property {{ key: string, id: string, name: string, tagline: string }} flow
 * @property {{ key: string, name: string, seat: string | null }[]} lanes        in the order the path first reaches them
 * @property {FlowNode[]} nodes                                                  in the order of one walk from the starts
 * @property {{ key: string, from: string, to: string, name: string | null }[]} flows   sequence flows, by node key
 * @property {{ key: string, id: string, name: string }[]} data
 * @property {{ key: string, node: string, data: string, access: "reads" | "writes" | "both" }[]} uses   one for each step and data object
 * @property {{ key: string, name: string, id: string | null }[]} parties        other flows by id, outside parties with id null
 * @property {{ key: string, from: string, to: string, name: string | null }[]} messages   an end is a node key, a party key or the flow's own key
 */
/**
 * @typedef {object} FlowNode
 * @property {string} key
 * @property {"step" | "gateway"} kind
 * @property {string} element      a step's kind's element, or "exclusive-gateway" or "parallel-gateway"
 * @property {string | null} name  a step's name, a split's question, null for a merge and for parallel gateways
 * @property {string | null} id    the step's entity id, null for a gateway
 * @property {string | null} tagline
 * @property {string | null} lane  a lane's key, null where the flow has no lanes
 * @property {string | null} calls the called flow's id
 */

/** Why a flow cannot be read: no flow by that id, a flow with no steps, or a path that cannot be followed. */
export class FlowError extends Error {
  /**
   * @param {"not_a_flow" | "no_steps" | "unreadable"} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message);
    this.name = "FlowError";
    /** @type {"not_a_flow" | "no_steps" | "unreadable"} */
    this.code = code;
  }
}

// The pack's fifteen elements, as step-kind-schema.md lists them.
const ELEMENTS = new Set([
  "task", "user-task", "service-task", "sub-process", "call-activity",
  "start-event", "message-start-event", "timer-start-event",
  "intermediate-event", "message-catch-event", "message-throw-event", "timer-catch-event",
  "end-event", "message-end-event", "terminate-end-event",
]);
const STARTS = new Set(["start-event", "message-start-event", "timer-start-event"]);
// The standard gives an event that catches only an output and one that throws only an input, so a
// read on the first and a write on the second have no association to be drawn as, and are left
// out here, where the layout and the file both read from. A plain intermediate event throws.
const CATCHES = new Set([...STARTS, "message-catch-event", "timer-catch-event"]);
const THROWS = new Set(["intermediate-event", "message-throw-event", "end-event", "message-end-event", "terminate-end-event"]);

// An id made into the tail of an XML id: an address's slashes become dots, which no slug holds,
// and any other character an XML id cannot carry an underscore. A UUID passes unchanged.
/** @param {string} id */
const idPart = (id) => id.replace(/\//g, ".").replace(/[^A-Za-z0-9._-]/g, "_");
// Words that name a lane or a party, as the tail of an XML id. Case is kept, since another
// spelling of the words is another lane or party.
/** @param {string} words */
const slugOf = (words) => words.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
/** @param {string} cell */
const strip = (cell) => cell.replace(/`/g, "").trim();
/** @param {string | string[] | undefined} value */
const textOf = (value) => (typeof value === "string" ? value.trim() : "");
/** @param {Entity} a @param {Entity} b */
const byAddress = (a, b) => (a.address < b.address ? -1 : a.address > b.address ? 1 : 0);

/**
 * @param {InstanceGraph} graph
 * @param {string} id
 * @returns {FlowGraph}
 */
export function flowGraphOf(graph, id) {
  /** @type {Map<string, Entity>} */
  const byId = new Map(graph.entities.map((e) => [e.id, e]));
  /** @type {Map<string, Edge[]>} */
  const edgesFrom = new Map();
  for (const e of graph.edges) edgesFrom.set(e.from, [...(edgesFrom.get(e.from) ?? []), e]);
  /** @param {string} from @param {string} via */
  const edgeOf = (from, via) => (edgesFrom.get(from) ?? []).find((e) => e.via === via);

  // A table's rows in the order the page writes them, each with the entity its reference column
  // names. The edges say what a row names and the table says in which order: a row is matched to
  // the edge that leads to an entity of its name and carries its other cells.
  /** @param {Entity} entity @param {string} heading @param {string} column */
  const rowsOf = (entity, heading, column) => {
    const table = entity.sections.find((s) => s.heading === heading)?.table;
    if (!table) return [];
    const drawn = (edgesFrom.get(entity.id) ?? []).filter((e) => e.via === `${heading}.${column}`);
    return table.rows.map((row) => {
      /** @type {Record<string, string>} */
      const cells = Object.fromEntries(table.columns.map((c, i) => [c, (row[i] ?? "").trim()]));
      const edge = drawn.find((e) => byId.get(e.to)?.name === strip(cells[column] ?? "")
        && Object.entries(e.attrs).every(([k, v]) => strip(v) === strip(cells[k] ?? "")));
      return { cells, to: edge ? byId.get(edge.to) ?? null : null };
    });
  };

  const flow = byId.get(id);
  if (!flow || flow.type !== "flow") throw new FlowError("not_a_flow", `${flow ? flow.path : id} is not a flow`);
  const steps = graph.entities.filter((e) => e.type === "step" && e.owner === flow.id).sort(byAddress);
  if (!steps.length) throw new FlowError("no_steps", `${flow.path} has no steps`);
  // A key made from words, or from ids an XML id cannot carry as they are, can come out the same
  // as one made before it; the later one, in the order the graph is built, is numbered.
  const taken = new Set();
  /** @param {string} base */
  const unique = (base) => {
    let key = base;
    for (let n = 2; taken.has(key); n++) key = `${base}_${n}`;
    taken.add(key);
    return key;
  };
  const flowKey = unique(`Flow_${idPart(flow.id)}`);

  /** @type {Map<string, string>} */
  const element = new Map();
  for (const s of steps) {
    const kind = edgeOf(s.id, "kind");
    const written = kind ? textOf(byId.get(kind.to)?.fields.element) : "";
    if (!ELEMENTS.has(strip(written)))
      throw new FlowError("unreadable", `${s.path}: its kind names no step kind whose element is one the flow pack lists`);
    element.set(s.id, strip(written));
  }

  // The distinct steps each step leads to, each named by the first row that leads there.
  /** @type {Map<string, { step: Entity, when: string | null }[]>} */
  const targets = new Map();
  for (const s of steps) {
    /** @type {{ step: Entity, when: string | null }[]} */
    const out = [];
    for (const { cells, to } of rowsOf(s, "Leads to", "Step")) {
      if (!to || to.type !== "step" || to.owner !== flow.id)
        throw new FlowError("unreadable", `${s.path}: a row of ## Leads to names "${cells.Step ?? ""}", which is no step of ${flow.name}`);
      if (!out.some((t) => t.step === to)) out.push({ step: to, when: cells.When || null });
    }
    targets.set(s.id, out);
  }
  /** @param {Entity} s */
  const targetsOf = (s) => /** @type {{ step: Entity, when: string | null }[]} */ (targets.get(s.id));

  // One walk, depth first, from each start in address order along the rows in the order written;
  // a step no walk reaches follows in address order. It orders the nodes, and so the lanes.
  /** @type {Entity[]} */
  const order = [];
  const seen = new Set();
  /** @param {Entity} s */
  const visit = (s) => {
    if (seen.has(s.id)) return;
    seen.add(s.id);
    order.push(s);
    for (const t of targetsOf(s)) visit(t.step);
  };
  for (const s of steps) if (STARTS.has(/** @type {string} */ (element.get(s.id)))) visit(s);
  for (const s of steps) if (!seen.has(s.id)) { seen.add(s.id); order.push(s); }

  // The distinct steps that lead to each step, in walk order.
  /** @type {Map<string, Entity[]>} */
  const preds = new Map(steps.map((s) => [s.id, []]));
  for (const s of order) for (const t of targetsOf(s)) {
    const list = /** @type {Entity[]} */ (preds.get(t.step.id));
    if (!list.includes(s)) list.push(s);
  }
  /** @param {Entity} s */
  const predsOf = (s) => /** @type {Entity[]} */ (preds.get(s.id));

  // The gateways the fields stand for. A split is asked for by more than one distinct step led
  // to: exclusive and named by the question, parallel on `split`, and exclusive and unnamed on a
  // step that writes neither, as its rows imply. A join is `join` on a step something leads to;
  // a step that more than one step leads to without it is where alternative paths merge.
  /** @typedef {{ element: string, name: string | null }} Gateway */
  /** @type {Map<string, Gateway>} */
  const before = new Map();
  /** @type {Map<string, Gateway>} */
  const after = new Map();
  for (const s of steps) {
    const question = textOf(s.fields.question), split = strip(textOf(s.fields.split)), join = strip(textOf(s.fields.join));
    if (targetsOf(s).length > 1)
      after.set(s.id, question ? { element: "exclusive-gateway", name: question } : { element: split ? "parallel-gateway" : "exclusive-gateway", name: null });
    const into = predsOf(s).length;
    if ((join && into > 0) || into > 1) before.set(s.id, { element: join ? "parallel-gateway" : "exclusive-gateway", name: null });
  }

  // A step's lane is its own, or else that of the step that leads to it, and for a start that of
  // the step it leads to; where that one names none either, the search goes on along the path.
  // In a flow with lanes a step the search cannot place sits in the first lane, so every node of
  // such a flow has one.
  /** @param {Entity} s @param {Set<string>} asked @returns {Entity | null} */
  const laneStepOf = (s, asked) => {
    if (textOf(s.fields.lane)) return s;
    if (asked.has(s.id)) return null;
    asked.add(s.id);
    const next = targetsOf(s).map((t) => t.step);
    for (const o of STARTS.has(/** @type {string} */ (element.get(s.id))) ? [...next, ...predsOf(s)] : [...predsOf(s), ...next]) {
      const found = laneStepOf(o, asked);
      if (found) return found;
    }
    return null;
  };
  /** @type {{ key: string, name: string, seat: string | null }[]} */
  const lanes = [];
  /** @type {Map<string, string | null>} */
  const laneOf = new Map();
  const hasLanes = steps.some((s) => textOf(s.fields.lane));
  for (const s of order) {
    const from = hasLanes ? laneStepOf(s, new Set()) : null;
    if (!from) { laneOf.set(s.id, null); continue; }
    const name = textOf(from.fields.lane);
    let lane = lanes.find((l) => l.name === name);
    if (!lane) {
      const seat = steps.filter((x) => textOf(x.fields.lane) === name).map((x) => edgeOf(x.id, "lane")?.to).find(Boolean) ?? null;
      lane = { key: unique(`Lane_${seat ? idPart(seat) : slugOf(name)}`), name, seat };
      lanes.push(lane);
    }
    laneOf.set(s.id, lane.key);
  }
  for (const s of order) if (hasLanes && laneOf.get(s.id) === null) laneOf.set(s.id, lanes[0]?.key ?? null);

  // The nodes' keys are given in node order before any flow names them, since a flow may lead to
  // a node the walk meets later.
  /** @type {Map<string, string>} */
  const stepKeys = new Map(), beforeKeys = new Map(), afterKeys = new Map();
  for (const s of order) {
    if (before.has(s.id)) beforeKeys.set(s.id, unique(`Gateway_${idPart(s.id)}_before`));
    stepKeys.set(s.id, unique(`Step_${idPart(s.id)}`));
    if (after.has(s.id)) afterKeys.set(s.id, unique(`Gateway_${idPart(s.id)}_after`));
  }
  /** @param {Entity} s */
  const stepKey = (s) => /** @type {string} */ (stepKeys.get(s.id));
  /** @param {Entity} s */
  const intoKey = (s) => beforeKeys.get(s.id) ?? stepKey(s);
  /** @type {FlowNode[]} */
  const nodes = [];
  /** @type {FlowGraph["flows"]} */
  const flows = [];
  /** @param {string} from @param {string} to @param {string | null} name */
  const sequence = (from, to, name) => flows.push({ key: unique(`Sequence_${from}_${to}`), from, to, name });
  /** @param {string} key @param {Gateway} g @param {string | null} lane @returns {FlowNode} */
  const gatewayNode = (key, g, lane) => ({ key, kind: "gateway", element: g.element, name: g.name, id: null, tagline: null, lane, calls: null });
  for (const s of order) {
    const lane = laneOf.get(s.id) ?? null, pre = before.get(s.id), post = after.get(s.id);
    const preKey = beforeKeys.get(s.id), postKey = afterKeys.get(s.id);
    if (pre && preKey) {
      nodes.push(gatewayNode(preKey, pre, lane));
      sequence(preKey, stepKey(s), null);
    }
    nodes.push({
      key: stepKey(s), kind: "step", element: /** @type {string} */ (element.get(s.id)), name: s.name, id: s.id,
      tagline: s.tagline, lane, calls: edgeOf(s.id, "calls")?.to ?? null,
    });
    if (post && postKey) {
      nodes.push(gatewayNode(postKey, post, lane));
      sequence(stepKey(s), postKey, null);
      for (const t of targetsOf(s)) sequence(postKey, intoKey(t.step), t.when);
    } else for (const t of targetsOf(s)) sequence(stepKey(s), intoKey(t.step), t.when);
  }

  const objects = graph.entities.filter((e) => e.type === "flow-data-object" && e.owner === flow.id).sort(byAddress);
  const data = objects.map((d) => ({ key: unique(`Data_${idPart(d.id)}`), id: d.id, name: d.name }));
  // One use for each step and data object, in the order of the first row that names it; a step
  // that reads it and writes it uses it once, both ways.
  /** @type {FlowGraph["uses"]} */
  const uses = [];
  for (const s of order) {
    const el = /** @type {string} */ (element.get(s.id));
    /** @type {Map<Entity, FlowGraph["uses"][number]>} */
    const mine = new Map();
    for (const { cells, to } of rowsOf(s, "Data", "Data object")) {
      const access = strip(cells.Access ?? "");
      const object = to ? data[objects.indexOf(to)] : undefined;
      if (!to || !object || (access !== "reads" && access !== "writes")) continue;
      if ((access === "reads" && CATCHES.has(el)) || (access === "writes" && THROWS.has(el))) continue;
      const use = mine.get(to);
      if (!use) {
        /** @type {FlowGraph["uses"][number]} */
        const added = { key: unique(`Use_${idPart(s.id)}_${idPart(to.id)}`), node: stepKey(s), data: object.key, access };
        mine.set(to, added);
        uses.push(added);
      } else if (use.access !== access) use.access = "both";
    }
  }

  // Parties in the order the path first meets them, messages in the order of the steps they
  // touch: at each step what it receives, then what it sends. A message keeps the key its sending
  // step gives it, so the same message has the same key in both flows' files.
  /** @type {FlowGraph["parties"]} */
  const parties = [];
  /** @type {FlowGraph["messages"]} */
  const messages = [];
  // A party is one for each other flow and one for each spelling of an outside party's words,
  // and a message one for each sending step and what it names; each is keyed when first met.
  /** @type {Map<string, string>} */
  const partyKeys = new Map(), messageKeys = new Map();
  /** @param {string} base @param {string} name @param {string | null} partyId */
  const party = (base, name, partyId) => {
    const identity = partyId === null ? `words\u0000${name}` : `flow\u0000${partyId}`;
    const known = partyKeys.get(identity);
    if (known) return known;
    const key = unique(base);
    partyKeys.set(identity, key);
    parties.push({ key, name, id: partyId });
    return key;
  };
  /** @param {Entity} other */
  const flowParty = (other) => party(`Party_${idPart(other.id)}`, other.name, other.id);
  /** @param {string} words */
  const outside = (words) => party(`Party_${slugOf(words)}`, words, null);
  /** @param {Entity} sender @param {Entity | "to" | "from"} named @param {string} from @param {string} to @param {string | null} name */
  const message = (sender, named, from, to, name) => {
    const identity = `${sender.id}\u0000${typeof named === "string" ? named : named.id}`;
    if (messageKeys.has(identity)) return;
    const key = unique(`Message_${idPart(sender.id)}_${typeof named === "string" ? named : idPart(named.id)}`);
    messageKeys.set(identity, key);
    messages.push({ key, from, to, name });
  };
  // What another flow's steps send here, read from every step of every other flow.
  /** @type {{ from: Entity, to: Entity }[]} */
  const incoming = [];
  for (const o of graph.entities.filter((e) => e.type === "step" && e.owner !== flow.id).sort(byAddress))
    for (const { to } of rowsOf(o, "Sends", "Entity"))
      if (to && (to.id === flow.id || (to.type === "step" && to.owner === flow.id))) incoming.push({ from: o, to });
  /** @param {Entity} sender */
  const senderFlow = (sender) => byId.get(/** @type {string} */ (sender.owner));
  for (const s of order) {
    const from = textOf(s.fields["message-from"]);
    if (from) message(s, "from", outside(from), stepKey(s), null);
    for (const m of incoming.filter((m) => m.to === s)) {
      const other = senderFlow(m.from);
      if (other) message(m.from, s, flowParty(other), stepKey(s), s.name);
    }
    for (const { to } of rowsOf(s, "Sends", "Entity")) {
      if (!to) continue;
      if (to.type === "step") {
        const owner = byId.get(/** @type {string} */ (to.owner));
        if (to.owner === flow.id) message(s, to, stepKey(s), stepKey(to), to.name);
        else if (owner) message(s, to, stepKey(s), flowParty(owner), to.name);
      } else if (to.type === "flow") message(s, to, stepKey(s), to.id === flow.id ? flowKey : flowParty(to), null);
    }
    const to = textOf(s.fields["message-to"]);
    if (to) message(s, "to", stepKey(s), outside(to), null);
  }
  for (const m of incoming.filter((m) => m.to === flow)) {
    const other = senderFlow(m.from);
    if (other) message(m.from, flow, flowParty(other), flowKey, null);
  }

  return {
    flow: { key: flowKey, id: flow.id, name: flow.name, tagline: flow.tagline },
    lanes, nodes, flows, data, uses, parties, messages,
  };
}

// The layout's sizes, in pixels at 1:1, starting from those of the hand-made picture the look was
// chosen from. A shape's size is the standard's own drawing's; the rest is room: around the
// drawing, between columns and between rows for the lines, and outside a shape for its name.
const TASK_W = 128, TASK_H = 64;   // a task, a sub-process collapsed, a call
const EVENT = 36;                  // an event, across
const GATEWAY = 50;                // a gateway, across
const REF_W = 36, REF_H = 50;      // a data reference
const STRIP = 30;                  // the name strip at the left of the pool and of each lane
const PARTY_H = 60;                // a closed pool
const MARGIN = 20;                 // around the drawing
const GAP = 40;                    // the least gap between two columns, before the first and after the last
const BAND = 20;                   // the least band above a row, and below the last
const TRACK = 10;                  // one line's room, added to a gap or a band for each line that may pass
const PARTY_GAP = 60;              // the least room above each party, before the tracks
const REF_GAP = 20;                // below a data reference, before the next one or the step
// A name outside its shape is measured from its text: a fixed width for each character and a
// fixed line height, wrapped at a fixed width, a word longer than that on a line of its own.
const CHAR_W = 7, LINE_H = 14, LABEL_WRAP = 90;
const LABEL_GAP = 6;               // between a shape and its name

/** @typedef {{ x: number, y: number, w: number, h: number }} Box */
/**
 * One flow placed on a grid: every shape with its box, in whole pixels, keyed as the flow graph
 * keys what it draws. The pool's key is the flow's, so a message to the flow ends on it.
 * @typedef {object} FlowLayout
 * @property {number} width
 * @property {number} height
 * @property {Box & { key: string }} pool
 * @property {(Box & { key: string })[]} lanes
 * @property {(Box & { key: string })[]} nodes
 * @property {(Box & { key: string, use: string })[]} refs     one data reference for each entry of `uses`
 * @property {(Box & { key: string })[]} parties
 * @property {{ key: string, kind: "flow" | "message" | "association", from: string, to: string, back: boolean, points: [number, number][] }[]} lines   empty until Task 5
 * @property {(Box & { of: string })[]} labels                  empty until Task 5
 */

// A name's box as it stands outside its shape, wrapped at LABEL_WRAP.
/** @param {string} text @returns {{ w: number, h: number }} */
const labelSize = (text) => {
  const per = Math.floor(LABEL_WRAP / CHAR_W);
  /** @type {string[]} */
  const lines = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= per) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return { w: Math.max(1, ...lines.map((l) => l.length)) * CHAR_W, h: Math.max(1, lines.length) * LINE_H };
};

/**
 * The grid. A node's column is its longest distance from where the walk starts, the flows that
 * close a circle left out; a lane is a band of rows, where nodes of one lane that share a column
 * take a row each; above each row a band free of shapes for the lines that run along it, then
 * the data band where the row's data references stand above their steps. A column is as wide as
 * its widest content, its shapes and the names beside and below them, and the gaps between
 * columns hold no shape, so a line can run up and down in them. Gaps and bands widen by TRACK for
 * each line that may pass, so the lines can take tracks of their own without a shape moving.
 * @param {FlowGraph} flowGraph
 * @returns {FlowLayout}
 */
export function flowLayoutOf(flowGraph) {
  const g = flowGraph;
  /** @type {Map<string, FlowNode>} */
  const nodeOf = new Map(g.nodes.map((n) => [n.key, n]));
  /** @type {Map<string, FlowGraph["flows"]>} */
  const outOf = new Map(g.nodes.map((n) => [n.key, []]));
  for (const f of g.flows) outOf.get(f.from)?.push(f);
  /** @param {string} key */
  const outs = (key) => /** @type {FlowGraph["flows"]} */ (outOf.get(key));

  // One walk, depth first, in the order of the nodes, which begins at the starts or, where there
  // is none, at the first node: a flow to a node still open on the walk closes a circle. The
  // nodes in reverse order of finishing are in an order where every other flow runs forward.
  /** @type {Map<string, "open" | "done">} */
  const state = new Map();
  const back = new Set();
  /** @type {string[]} */
  const finished = [];
  /** @param {string} key */
  const walk = (key) => {
    state.set(key, "open");
    for (const f of outs(key)) {
      const s = state.get(f.to);
      if (s === "open") back.add(f.key);
      else if (!s) walk(f.to);
    }
    state.set(key, "done");
    finished.push(key);
  };
  for (const n of g.nodes) if (!state.has(n.key)) walk(n.key);
  const forward = g.flows.filter((f) => !back.has(f.key));
  /** @type {Map<string, number>} */
  const column = new Map(g.nodes.map((n) => [n.key, 0]));
  /** @param {string} key */
  const col = (key) => /** @type {number} */ (column.get(key));
  for (const key of finished.reverse()) for (const f of outs(key)) if (!back.has(f.key)) column.set(f.to, Math.max(col(f.to), col(key) + 1));

  // Rows, column by column: a node keeps the row of the first node that leads to it in its lane
  // where that row is free in its column, and else takes the first free one.
  /** @type {(string | null)[]} */
  const laneKeys = g.lanes.length ? g.lanes.map((l) => l.key) : [null];
  /** @param {FlowNode} n */
  const laneOf = (n) => (n.lane !== null && laneKeys.includes(n.lane) ? n.lane : laneKeys[0] ?? null);
  const index = new Map(g.nodes.map((n, i) => [n.key, i]));
  const byColumn = [...g.nodes].sort((a, b) => col(a.key) - col(b.key) || /** @type {number} */ (index.get(a.key)) - /** @type {number} */ (index.get(b.key)));
  /** @type {Map<string, number>} */
  const rowOf = new Map();
  const taken = new Set();
  for (const n of byColumn) {
    const lane = laneOf(n);
    /** @param {number} r */
    const cell = (r) => `${lane}\u0000${r}\u0000${col(n.key)}`;
    const from = forward.filter((f) => f.to === n.key).map((f) => f.from).find((k) => laneOf(/** @type {FlowNode} */ (nodeOf.get(k))) === lane);
    const kept = from === undefined ? undefined : rowOf.get(from);
    let r = 0;
    if (kept !== undefined && !taken.has(cell(kept))) r = kept;
    else while (taken.has(cell(r))) r++;
    taken.add(cell(r));
    rowOf.set(n.key, r);
  }
  // The slots, lane by lane and row by row from the top: a slot is a band, a data band and a row.
  /** @type {{ lane: string | null, row: number }[]} */
  const slots = [];
  for (const lane of laneKeys) {
    const rows = Math.max(0, ...g.nodes.filter((n) => laneOf(n) === lane).map((n) => /** @type {number} */ (rowOf.get(n.key)) + 1));
    for (let row = 0; row < rows; row++) slots.push({ lane, row });
  }
  /** @param {string} key */
  const slotOf = (key) => {
    const n = /** @type {FlowNode} */ (nodeOf.get(key));
    return slots.findIndex((s) => s.lane === laneOf(n) && s.row === rowOf.get(key));
  };

  // What each node needs around it: its size, its name below where it stands outside, and its
  // data references in the data band above it. The step's width is shared out among them, one
  // share each in the order of the uses, so each runs straight down to the step inside its own
  // share. Where a share holds a reference, they stand in levels from the outside in, the outer
  // pair nearest the step with the left one's name at its left and the right one's at its right,
  // so a line from an inner one passes between the outer ones and their names; where it does not,
  // as above an event, each takes a level of its own, stepped down to the right with its name at
  // its right, so a line from a higher one passes left of every lower one. A reference's place is
  // given from the step's left edge, its level from the step's row up.
  const C = Math.max(...g.nodes.map((n) => col(n.key))) + 1;
  /** @typedef {{ use: string, dx: number, level: number, left: boolean, name: { w: number, h: number } }} RefNeed */
  /** @type {Map<string, { w: number, h: number, below: { w: number, h: number } | null, refs: RefNeed[], levels: number[] }>} */
  const needs = new Map();
  for (const n of g.nodes) {
    const event = n.kind === "step" && n.element.endsWith("-event");
    const [w, h] = n.kind === "gateway" ? [GATEWAY, GATEWAY] : event ? [EVENT, EVENT] : [TASK_W, TASK_H];
    const uses = g.uses.filter((u) => u.node === n.key), k = uses.length;
    const share = k ? Math.floor(w / k) : w, wide = share >= REF_W;
    const refs = uses.map((u, i) => ({
      use: u.key,
      dx: i * share + (wide ? Math.floor((share - REF_W) / 2) : 0),
      level: wide ? Math.min(i, k - 1 - i) : k - 1 - i,
      left: wide && i < k - 1 - i,
      name: labelSize(g.data.find((d) => d.key === u.data)?.name ?? ""),
    }));
    /** @type {number[]} */
    const levels = [];
    for (const r of refs) levels[r.level] = Math.max(levels[r.level] ?? 0, Math.max(REF_H, r.name.h) + REF_GAP);
    needs.set(n.key, { w, h, below: (event || n.kind === "gateway") && n.name ? labelSize(n.name) : null, refs, levels });
  }
  /** @param {string} key */
  const need = (key) => /** @type {NonNullable<ReturnType<typeof needs.get>>} */ (needs.get(key));
  // How far a node's content reaches left and right of its middle, below its row's top and above.
  /** @param {string} key */
  const reach = (key) => {
    const { w, h, below, refs, levels } = need(key);
    const half = w / 2, name = below ? Math.ceil(below.w / 2) : 0;
    return {
      left: Math.max(half, name, ...refs.filter((r) => r.left).map((r) => half - r.dx + LABEL_GAP + r.name.w)),
      right: Math.max(half, name, ...refs.map((r) => r.dx - half + REF_W + (r.left ? 0 : LABEL_GAP + r.name.w))),
      down: TASK_H / 2 + h / 2 + (below ? LABEL_GAP + below.h : 0),
      up: levels.reduce((sum, l) => sum + l, 0),
    };
  };

  // The lines that may pass each gap and each band. A sequence flow between neighbors in one row
  // is straight and passes none; one to the next column in another row runs up or down the gap
  // between them; any other, and every flow that closes a circle, may run along the gap right of
  // where it leaves, the gap left of where it arrives, and the band above either end's row. A
  // message may run along the gap at either side of its node and the band above the node's row.
  // The gap right of a column also makes room for the name of a sequence flow that leaves it.
  /** @type {Map<number, number>} */
  const inGap = new Map(), inBand = new Map();
  /** @param {Map<number, number>} m @param {number[]} at */
  const pass = (m, at) => { for (const i of new Set(at)) m.set(i, (m.get(i) ?? 0) + 1); };
  for (const f of g.flows) {
    const c1 = col(f.from), c2 = col(f.to), s1 = slotOf(f.from), s2 = slotOf(f.to);
    if (back.has(f.key) || c2 !== c1 + 1) { pass(inGap, [c1, c2 - 1]); pass(inBand, [s1, s2]); }
    else if (s1 !== s2) pass(inGap, [c1]);
  }
  for (const m of g.messages) for (const k of [m.from, m.to].filter((k) => nodeOf.has(k))) { pass(inGap, [col(k) - 1, col(k)]); pass(inBand, [slotOf(k)]); }
  const gapWidth = (/** @type {number} */ c) => {
    const names = g.flows.filter((f) => f.name && col(f.from) === c).map((f) => labelSize(/** @type {string} */ (f.name)).w + LABEL_GAP);
    return GAP + TRACK * (inGap.get(c) ?? 0) + Math.max(0, ...names);
  };
  const bandHeight = (/** @type {number} */ s) => BAND + TRACK * (inBand.get(s) ?? 0);

  // Across: the pool's strip, a lane's strip where there are lanes, then a gap and a column in turn.
  const poolX = MARGIN;
  let x = poolX + STRIP + (g.lanes.length ? STRIP : 0) + gapWidth(-1);
  /** @type {{ x: number, left: number }[]} */
  const columns = [];
  for (let c = 0; c < C; c++) {
    const inColumn = g.nodes.filter((n) => col(n.key) === c).map((n) => reach(n.key));
    const left = Math.max(...inColumn.map((r) => r.left)), right = Math.max(...inColumn.map((r) => r.right));
    columns.push({ x, left });
    x += left + right + gapWidth(c);
  }
  const poolW = x - poolX;

  // Down: each lane is its slots, each slot a band, a data band as tall as its tallest stack of
  // references, and a row as tall as its tallest content; the last lane ends in a band of its own.
  const poolY = MARGIN;
  let y = poolY;
  /** @type {(Box & { key: string })[]} */
  const lanes = [];
  /** @type {number[]} */
  const rowTops = [];
  for (const lane of laneKeys) {
    const top = y;
    slots.forEach((s, i) => {
      if (s.lane !== lane) return;
      const inSlot = g.nodes.filter((n) => slotOf(n.key) === i).map((n) => reach(n.key));
      y += bandHeight(i) + Math.max(0, ...inSlot.map((r) => r.up));
      rowTops[i] = y;
      y += Math.max(...inSlot.map((r) => r.down));
    });
    // A lane no node stands in, which the reading never gives, keeps a band and an empty row.
    if (y === top) y += BAND + TASK_H;
    if (lane === laneKeys.at(-1)) y += BAND;
    if (lane !== null) lanes.push({ key: lane, x: poolX + STRIP, y: top, w: poolW - STRIP, h: y - top });
  }
  const pool = { key: g.flow.key, x: poolX, y: poolY, w: poolW, h: y - poolY };

  /** @type {(Box & { key: string })[]} */
  const nodes = [];
  /** @type {(Box & { key: string, use: string })[]} */
  const placed = [];
  for (const n of g.nodes) {
    const { w, h, refs, levels } = need(n.key), c = /** @type {{ x: number, left: number }} */ (columns[col(n.key)]);
    const top = /** @type {number} */ (rowTops[slotOf(n.key)]);
    const box = { key: n.key, x: c.x + c.left - w / 2, y: top + TASK_H / 2 - h / 2, w, h };
    nodes.push(box);
    for (const r of refs) {
      const y = top - levels.slice(0, r.level + 1).reduce((sum, l) => sum + l, 0);
      placed.push({ key: `Reference_${r.use.replace(/^Use_/, "")}`, use: r.use, x: box.x + r.dx, y, w: REF_W, h: REF_H });
    }
  }
  const refs = g.uses.map((u) => /** @type {Box & { key: string, use: string }} */ (placed.find((r) => r.use === u.key)));

  // The other parties, closed pools the pool's width, below it in the order the path meets them,
  // with room above each for the messages to pass and for the names of its own messages, which
  // stand there beside their lines; and room right of them all, where a message to a party below
  // another runs down past it. A message between two steps of the flow carries no name, so no
  // gap keeps room for one.
  /** @type {(Box & { key: string })[]} */
  const parties = [];
  let bottom = pool.y + pool.h;
  for (const p of g.parties) {
    const names = g.messages.filter((m) => m.name && (m.from === p.key || m.to === p.key)).map((m) => labelSize(/** @type {string} */ (m.name)).h);
    const room = TRACK * g.messages.length + Math.max(PARTY_GAP, ...names.map((h) => h + 2 * LABEL_GAP));
    parties.push({ key: p.key, x: pool.x, y: bottom + room, w: pool.w, h: PARTY_H });
    bottom += room + PARTY_H;
  }

  return {
    width: pool.x + pool.w + MARGIN + TRACK * g.messages.length,
    height: bottom + MARGIN,
    pool, lanes, nodes, refs, parties, lines: [], labels: [],
  };
}
