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
// A flow's key, the first a flow graph gives and so never numbered. A call in another flow's file
// names the flow's process by it, from the called flow's id alone.
/** @param {string} id */
const flowKeyOf = (id) => `Flow_${idPart(id)}`;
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
  const flowKey = unique(flowKeyOf(flow.id));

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
 * keys what it draws. The pool's key is the flow's, so a message to the flow ends on it. A line
 * runs from the border of one end to the border of the other in horizontal and vertical stretches;
 * its key is that of the flow, message or use it draws, and a use that reads and writes has a
 * second line, out to its reference, under its key with `_out` appended. `back` marks a sequence
 * flow that closes a circle.
 * @typedef {object} FlowLayout
 * @property {number} width
 * @property {number} height
 * @property {Box & { key: string }} pool
 * @property {(Box & { key: string })[]} lanes
 * @property {(Box & { key: string })[]} nodes
 * @property {(Box & { key: string, use: string })[]} refs     one data reference for each entry of `uses`
 * @property {(Box & { key: string })[]} parties
 * @property {{ key: string, kind: "flow" | "message" | "association", from: string, to: string, back: boolean, points: [number, number][] }[]} lines   sequence flows, messages, then data associations
 * @property {(Box & { of: string })[]} labels                  names that stand outside a shape, `of` the key named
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
 * columns hold no shape, so a line can run up and down in them. Each line's way is laid on the
 * grid before anything has a place, and gaps and bands widen by TRACK for each way that runs in
 * them, so every line has a track of its own without a shape moving; then the shapes are placed,
 * the tracks ordered, and the lines and the names drawn.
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

  // Where each sequence flow leaves its source and reaches its target. A flow leaves a node on its
  // right and reaches one on its left, at the row's middle, so lines that leave one node share
  // their first stretch and lines that reach one share their last. A gateway that splits sends
  // the flow that climbs furthest out of its top and the one that falls furthest out of its
  // bottom, so each answer leaves from a corner of its own with its name beside it; a gateway
  // that merges takes the path that comes back, or else the flow from furthest above, on its top,
  // and the flow from furthest below on its bottom. A flow along its row that cannot run straight
  // passes over what stands between, and the path that comes back runs above its row, so both
  // climb, the least far of all where their target is no higher. A step keeps its top for its data
  // and its bottom for its messages, so its flows use only its sides.
  /** @typedef {FlowGraph["flows"][number]} Flow */
  /** @type {Map<string, Flow[]>} */
  const inOf = new Map(g.nodes.map((n) => [n.key, []]));
  for (const f of g.flows) inOf.get(f.to)?.push(f);
  /** @param {string} key */
  const ins = (key) => /** @type {Flow[]} */ (inOf.get(key));
  // No node of column c stands in a slot from `lo` up to, not including, `hi`.
  /** @param {number} c @param {number} lo @param {number} hi */
  const clearIn = (c, lo, hi) => !g.nodes.some((n) => col(n.key) === c && slotOf(n.key) >= lo && slotOf(n.key) < hi);
  // A flow between two nodes of one row with nothing of the row between them runs straight.
  /** @param {Flow} f */
  const straight = (f) => {
    const s = slotOf(f.from), c1 = col(f.from), c2 = col(f.to);
    return !back.has(f.key) && s === slotOf(f.to) && !g.nodes.some((n) => slotOf(n.key) === s && col(n.key) > c1 && col(n.key) < c2);
  };
  /** @param {Flow[]} list @param {(f: Flow) => number} by @returns {Flow | undefined} */
  const least = (list, by) => list.reduce((/** @type {Flow | undefined} */ best, f) => (best === undefined || by(f) < by(best) ? f : best), undefined);
  /** @type {Map<string, "T" | "B">} */
  const exitOf = new Map(), entryOf = new Map();
  // The band a flow that reaches a top or a bottom runs along before it turns in.
  /** @type {Map<string, number>} */
  const entryBand = new Map();
  const gateways = g.nodes.filter((n) => n.kind === "gateway");
  for (const n of gateways) {
    const s = slotOf(n.key);
    if (outs(n.key).length < 2) continue;
    /** @param {Flow} f */
    const climbs = (f) => back.has(f.key) || slotOf(f.to) < s || (slotOf(f.to) === s && !straight(f));
    const up = least(outs(n.key).filter(climbs), (f) => Math.min(slotOf(f.to), s));
    const down = least(outs(n.key).filter((f) => !climbs(f) && slotOf(f.to) > s), (f) => -slotOf(f.to));
    if (up) exitOf.set(up.key, "T");
    if (down) exitOf.set(down.key, "B");
  }
  // Where more than one named answer leaves a split's right side, they share the stub there, so
  // only one that runs straight on keeps its name at the stub; each other carries its name where
  // it arrives, above its last stretch just before its target, and so reaches the target's left.
  /** @type {Map<string, Flow>} */
  const atStub = new Map();
  const arriving = new Set();
  for (const n of g.nodes) {
    const right = outs(n.key).filter((f) => f.name && !exitOf.has(f.key));
    const keep = right.length === 1 ? right[0] : right.find(straight);
    if (keep) atStub.set(n.key, keep);
    for (const f of right) if (f !== keep) arriving.add(f.key);
  }
  for (const n of gateways) {
    const s = slotOf(n.key), c = col(n.key), into = ins(n.key).filter((f) => !arriving.has(f.key));
    if (ins(n.key).length < 2) continue;
    // The path that comes back runs along the band above both its ends' rows, and drops from it
    // onto the top where nothing of the column stands between.
    const around = into.find((f) => back.has(f.key) && clearIn(c, Math.min(slotOf(f.from), s), s));
    const above = least(into.filter((f) => !back.has(f.key) && (slotOf(f.from) < s || (slotOf(f.from) === s && !straight(f)))), (f) => slotOf(f.from));
    const below = least(into.filter((f) => !back.has(f.key) && slotOf(f.from) > s), (f) => -slotOf(f.from));
    const top = around ?? above;
    if (top) { entryOf.set(top.key, "T"); entryBand.set(top.key, around ? Math.min(slotOf(top.from), s) : s); }
    if (below) { entryOf.set(below.key, "B"); entryBand.set(below.key, s + 1); }
  }
  // An answer that carries its name to its target needs a stretch of its own under the name. Where
  // it is the only line into its target's left side, its last stretch is; where others share that
  // side, it turns into the target's row just before the target's column, along a height of its
  // own above the row's middle, the next such answer's above the first one's name and turning a
  // track further right, so its way down passes right of every name below it.
  /** @type {Map<string, number>} */
  const rise = new Map(), shift = new Map();
  for (const n of g.nodes) {
    const lefts = ins(n.key).filter((f) => !entryOf.has(f.key)), named = lefts.filter((f) => arriving.has(f.key));
    let above = lefts.length > 1 ? 2 * LABEL_GAP : 0;
    named.forEach((f, k) => {
      rise.set(f.key, above);
      shift.set(f.key, above ? TRACK * (named.length - 1 - k) : 0);
      if (above) above += labelSize(/** @type {string} */ (f.name)).h + 2 + LABEL_GAP;
    });
  }

  // A way as the grid gives it, before the tracks are known: each turn is a point whose
  // coordinates are numbers where the shapes fix them, `g<c>` for the line's own track in the gap
  // right of column c and `b<s>` for its own track in the band above slot s. `at` gives a node's
  // edges, and `inlet` where an answer that arrives with its name turns into the node's row; while
  // the gaps and bands are counted, before anything has a place, it gives zeros.
  /** @typedef {[number | string, number | string]} Turn */
  /** @typedef {{ left: number, right: number, top: number, bottom: number, mx: number, mid: number, inlet: number }} Edges */
  /** @typedef {(key: string) => Edges} At */
  /** @param {number} c */
  const gapOf = (c) => `g${c}`;
  /** @param {number} s */
  const bandOf = (s) => `b${s}`;
  // A flow between neighbors in one row is straight, and so is one along a row with nothing in
  // between. Else it runs up or down the gap right of where it leaves; where it goes on beyond
  // the next column, along a band and down or up the gap left of where it arrives: the band above
  // the lower of its ends' rows, and for the path that comes back the band above both, so it runs
  // back above its row. A flow that leaves a top or a bottom, or reaches one, turns along the band
  // that touches it.
  /** @param {Flow} f @param {At} at @returns {Turn[]} */
  const wayOf = (f, at) => {
    const c1 = col(f.from), c2 = col(f.to), s1 = slotOf(f.from), s2 = slotOf(f.to), a = at(f.from), b = at(f.to);
    const exit = exitOf.get(f.key), entry = entryOf.get(f.key);
    /** @type {Turn} */
    const start = exit === "T" ? [a.mx, a.top] : exit === "B" ? [a.mx, a.bottom] : [a.right, a.mid];
    /** @type {Turn} */
    const end = entry === "T" ? [b.mx, b.top] : entry === "B" ? [b.mx, b.bottom] : [b.left, b.mid];
    const out = bandOf(exit === "T" ? s1 : s1 + 1), into = bandOf(entryBand.get(f.key) ?? 0);
    const g1 = gapOf(c1), g2 = gapOf(c2 - 1);
    if (!exit && !entry) {
      if (straight(f)) return [start, end];
      const r = rise.get(f.key) ?? 0, x = b.inlet - (shift.get(f.key) ?? 0);
      /** @param {string} gap @returns {Turn[]} */
      const arrive = (gap) => (r ? [[gap, b.mid - r], [x, b.mid - r], [x, b.mid], end] : [[gap, b.mid], end]);
      if (!back.has(f.key) && c2 === c1 + 1) return [start, [g1, a.mid], ...arrive(g1)];
      const band = bandOf(back.has(f.key) ? Math.min(s1, s2) : Math.max(s1, s2));
      return [start, [g1, a.mid], [g1, band], [g2, band], ...arrive(g2)];
    }
    // Where the gateway's column holds nothing on the way, a flow out of its top or bottom turns
    // once, at its target's row, and one into a top or a bottom turns once, at its source's row,
    // as long as nothing of that row stands between.
    /** @param {number} row */
    const open = (row) => !g.nodes.some((n) => slotOf(n.key) === row && col(n.key) > c1 && col(n.key) < c2);
    if (!entry && !back.has(f.key) && open(s2) && (exit === "T" ? clearIn(c1, s2, s1) : clearIn(c1, s1 + 1, slots.length))) return [start, [a.mx, b.mid], end];
    if (!exit && !back.has(f.key) && open(s1) && (entry === "T" ? clearIn(c2, s1, s2) : clearIn(c2, s2 + 1, slots.length))) return [start, [b.mx, a.mid], end];
    if (!exit) return [start, [g1, a.mid], [g1, into], [b.mx, into], end];
    if (!entry) return [start, [a.mx, out], [g2, out], [g2, b.mid], end];
    if (out === into) return [start, [a.mx, out], [b.mx, out], end];
    return [start, [a.mx, out], [g2, out], [g2, into], [b.mx, into], end];
  };
  // A message leaves or reaches a step at its bottom, the side that faces the parties, a track
  // apart from the step's other messages, within the step's width. Where more messages meet a step
  // than fit there side by side, the ones it sends share the points at the left and the ones it
  // receives those at the right, each in turn, and lines that share a point part below the step:
  // lines that leave one node, or reach one, may share their way from it up to where they part,
  // and a message sent and one received never share a point. A message drops straight to the
  // pool's lower edge where nothing of the step's column stands below, and else turns along the
  // band below the step's row into the gap at its right.
  /** @type {Map<string, string[]>} */
  const messagesAt = new Map();
  for (const m of g.messages) for (const k of new Set([m.from, m.to])) if (nodeOf.has(k)) messagesAt.set(k, [...(messagesAt.get(k) ?? []), m.key]);
  /** @type {Map<string, number>} */
  const offsets = new Map();
  for (const [node, list] of messagesAt) {
    const w = /** @type {FlowNode} */ (nodeOf.get(node)).element.endsWith("-event") ? EVENT : TASK_W, fit = Math.floor(w / TRACK) + 1;
    /** @param {number} k @param {number} i */
    const place = (k, i) => Math.round((i - (k - 1) / 2) * TRACK);
    /** @param {string} message @param {number} offset */
    const put = (message, offset) => offsets.set(`${node}\u0000${message}`, offset);
    if (list.length <= fit) { list.forEach((m, i) => put(m, place(list.length, i))); continue; }
    const sent = list.filter((m) => g.messages.find((x) => x.key === m)?.from === node), got = list.filter((m) => !sent.includes(m));
    const left = !got.length ? fit : !sent.length ? 0 : Math.min(fit - 1, Math.max(1, Math.round((fit * sent.length) / list.length)));
    sent.forEach((m, i) => put(m, place(fit, Math.floor((i * left) / sent.length))));
    got.forEach((m, i) => put(m, place(fit, left + Math.floor((i * (fit - left)) / got.length))));
  }
  /** @param {string} node @param {string} message */
  const offsetOf = (node, message) => /** @type {number} */ (offsets.get(`${node}\u0000${message}`));
  // How far right of a step's middle its rightmost message stands.
  /** @param {string} node */
  const rightmostOf = (node) => Math.max(...(messagesAt.get(node) ?? []).map((m) => offsetOf(node, m)));
  /** @param {string} node @param {string} message @param {At} at @param {number} floor @returns {Turn[]} */
  const dropOf = (node, message, at, floor) => {
    const a = at(node), x = a.mx + offsetOf(node, message), s = slotOf(node), c = col(node);
    if (clearIn(c, s + 1, slots.length)) return [[x, a.bottom], [x, floor]];
    return [[x, a.bottom], [x, bandOf(s + 1)], [gapOf(c), bandOf(s + 1)], [gapOf(c), floor]];
  };
  // The ways inside the pool, each a part with the nodes it starts and ends at: one for each
  // sequence flow, and one for each end of a message that is a step, from the step to the pool's
  // lower edge.
  /** @typedef {{ key: string, start: string, end: string | null, way: Turn[] }} Part */
  /** @param {At} at @param {number} floor @returns {Part[]} */
  const partsOf = (at, floor) => [
    ...g.flows.map((f) => ({ key: f.key, start: f.from, end: f.to, way: wayOf(f, at) })),
    ...g.messages.flatMap((m) => [...new Set([m.from, m.to])].filter((k) => nodeOf.has(k))
      .map((k) => ({ key: `${m.key}\u0000${k}`, start: k, end: null, way: dropOf(k, m.key, at, floor) }))),
  ];
  // The gaps and bands a way runs up, down or along.
  /** @param {Turn[]} way */
  const channelsOf = (way) => {
    const found = new Set();
    way.slice(1).forEach((q, i) => {
      const p = /** @type {Turn} */ (way[i]);
      if (p[0] === q[0] && typeof p[0] === "string") found.add(p[0]);
      if (p[1] === q[1] && typeof p[1] === "string") found.add(p[1]);
    });
    return found;
  };
  // Each gap and band holds a track for every way that runs in it, counted from the ways themselves.
  /** @type {Map<string, number>} */
  const claims = new Map();
  const nothing = { left: 0, right: 0, top: 0, bottom: 0, mx: 0, mid: 0, inlet: 0 };
  for (const part of partsOf(() => nothing, 0)) for (const ch of channelsOf(part.way)) claims.set(ch, (claims.get(ch) ?? 0) + 1);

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
  // Where a name stands beside a line rather than below its shape, the room it takes from the
  // node's middle and its row's top: an event's name at the right of the messages at its bottom,
  // a gateway's answer at the right of the top or the bottom it leaves from, and the question at
  // the left of an answer that leaves the bottom.
  /** @type {Map<string, { left: number, right: number, up: number, down: number }>} */
  const beside = new Map();
  // The name of an answer that leaves a gateway's top stands above the gateway, and higher where
  // the name at the stub on its right is tall enough to reach up beside it.
  /** @param {string} key */
  const raisedBy = (key) => {
    const kept = atStub.get(key);
    return kept && !tall(kept) ? Math.max(0, labelSize(/** @type {string} */ (kept.name)).h + 2 - GATEWAY / 2) : 0;
  };
  // A name at a stub too tall for the row above the line stands past the column, in the gap's room
  // for names, and the room above the row grows to hold it, so it never leaves its node's slot.
  /** @param {Flow} f */
  const tall = (f) => labelSize(/** @type {string} */ (f.name)).h + 2 > TASK_H / 2;
  /** @param {string} key @param {{ left?: number, right?: number, up?: number, down?: number }} room */
  const besides = (key, room) => {
    const was = beside.get(key) ?? { left: 0, right: 0, up: 0, down: 0 };
    beside.set(key, { left: Math.max(was.left, room.left ?? 0), right: Math.max(was.right, room.right ?? 0), up: Math.max(was.up, room.up ?? 0), down: Math.max(was.down, room.down ?? 0) });
  };
  for (const [key, list] of messagesAt) {
    const { below } = need(key);
    if (below && list.length) besides(key, { right: rightmostOf(key) + LABEL_GAP + below.w });
  }
  for (const f of g.flows) {
    const r = rise.get(f.key);
    if (r) besides(f.to, { up: r + labelSize(/** @type {string} */ (f.name)).h + 2 + LABEL_GAP - TASK_H / 2 });
  }
  for (const [key, f] of atStub) if (tall(f)) besides(key, { up: labelSize(/** @type {string} */ (f.name)).h + 2 + LABEL_GAP - TASK_H / 2 });
  for (const f of g.flows) {
    const side = exitOf.get(f.key), { below } = need(f.from);
    if (!side) continue;
    const name = f.name ? labelSize(f.name) : null;
    if (name && side === "T") besides(f.from, { right: LABEL_GAP + name.w, up: name.h + LABEL_GAP - (TASK_H - GATEWAY) / 2 + raisedBy(f.from) });
    if (name && side === "B") besides(f.from, { right: LABEL_GAP + name.w, down: TASK_H / 2 + GATEWAY / 2 + name.h });
    if (below && side === "B") besides(f.from, { left: LABEL_GAP + below.w });
  }
  // How far a node's content reaches left and right of its middle, below its row's top and above.
  /** @param {string} key */
  const reach = (key) => {
    const { w, h, below, refs, levels } = need(key);
    const half = w / 2, name = below ? Math.ceil(below.w / 2) : 0, more = beside.get(key) ?? { left: 0, right: 0, up: 0, down: 0 };
    return {
      left: Math.max(half, name, more.left, ...refs.filter((r) => r.left).map((r) => half - r.dx + LABEL_GAP + r.name.w)),
      right: Math.max(half, name, more.right, ...refs.map((r) => r.dx - half + REF_W + (r.left ? 0 : LABEL_GAP + r.name.w))),
      down: Math.max(TASK_H / 2 + h / 2 + (below ? LABEL_GAP + below.h : 0), more.down),
      up: Math.max(levels.reduce((sum, l) => sum + l, 0), more.up),
    };
  };

  // A gap is as wide as the least gap, a track for each way that runs up or down it, room at its
  // left for the name of a sequence flow that leaves the column there, and room at its right for
  // the names of answers that arrive at the column beyond; a band as high as the least band and a
  // track for each way that runs along it.
  /** @param {number} c */
  const namesIn = (c) => Math.max(0, ...g.flows.filter((f) => f.name && col(f.from) === c).map((f) => labelSize(/** @type {string} */ (f.name)).w + LABEL_GAP));
  /** @param {number} c */
  const arrivalsIn = (c) => Math.max(0, ...g.flows.filter((f) => arriving.has(f.key) && col(f.to) === c + 1)
    .map((f) => labelSize(/** @type {string} */ (f.name)).w + 2 * LABEL_GAP + 2 + (shift.get(f.key) ?? 0)));
  /** @param {number} c */
  const gapWidth = (c) => GAP + TRACK * (claims.get(gapOf(c)) ?? 0) + namesIn(c) + arrivalsIn(c);
  /** @param {number} s */
  const bandHeight = (s) => BAND + TRACK * (claims.get(bandOf(s)) ?? 0);

  // Across: the pool's strip, a lane's strip where there are lanes, then a gap and a column in turn.
  const poolX = MARGIN;
  /** @type {number[]} */
  const gapAt = [];
  let x = poolX + STRIP + (g.lanes.length ? STRIP : 0);
  gapAt[0] = x;
  x += gapWidth(-1);
  /** @type {{ x: number, left: number }[]} */
  const columns = [];
  for (let c = 0; c < C; c++) {
    const inColumn = g.nodes.filter((n) => col(n.key) === c).map((n) => reach(n.key));
    const left = Math.max(...inColumn.map((r) => r.left)), right = Math.max(...inColumn.map((r) => r.right));
    columns.push({ x, left });
    x += left + right;
    gapAt[c + 1] = x;
    x += gapWidth(c);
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
  /** @type {number[]} */
  const bandAt = [];
  for (const lane of laneKeys) {
    const top = y;
    slots.forEach((s, i) => {
      if (s.lane !== lane) return;
      const inSlot = g.nodes.filter((n) => slotOf(n.key) === i).map((n) => reach(n.key));
      bandAt[i] = y;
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
  /** @type {Map<string, boolean>} */
  const nameLeft = new Map();
  for (const n of g.nodes) {
    const { w, h, refs, levels } = need(n.key), c = /** @type {{ x: number, left: number }} */ (columns[col(n.key)]);
    const top = /** @type {number} */ (rowTops[slotOf(n.key)]);
    const box = { key: n.key, x: c.x + c.left - w / 2, y: top + TASK_H / 2 - h / 2, w, h };
    nodes.push(box);
    for (const r of refs) {
      const y = top - levels.slice(0, r.level + 1).reduce((sum, l) => sum + l, 0);
      placed.push({ key: `Reference_${r.use.replace(/^Use_/, "")}`, use: r.use, x: box.x + r.dx, y, w: REF_W, h: REF_H });
      nameLeft.set(r.use, r.left);
    }
  }
  const refs = g.uses.map((u) => /** @type {Box & { key: string, use: string }} */ (placed.find((r) => r.use === u.key)));
  /** @param {string} key */
  const boxOf = (key) => /** @type {Box & { key: string }} */ (nodes.find((b) => b.key === key));

  // The other parties, closed pools the pool's width, below it in the order the path meets them,
  // with room above each for the messages to pass and for the names of its own messages, which
  // stand there beside their lines; and room right of them all, where a message to a party below
  // another runs down past it. A message between two steps of the flow carries no name, so no
  // gap keeps room for one; where there is no party, room below the pool holds its tracks.
  /** @type {(Box & { key: string })[]} */
  const parties = [];
  const floor = pool.y + pool.h;
  let bottom = floor;
  for (const p of g.parties) {
    const names = g.messages.filter((m) => m.name && (m.from === p.key || m.to === p.key)).map((m) => labelSize(/** @type {string} */ (m.name)).h);
    const room = TRACK * g.messages.length + Math.max(PARTY_GAP, ...names.map((h) => h + 2 * LABEL_GAP));
    parties.push({ key: p.key, x: pool.x, y: bottom + room, w: pool.w, h: PARTY_H });
    bottom += room + PARTY_H;
  }
  if (!g.parties.length) bottom += TRACK * g.messages.length;

  // The tracks. The ways of each gap, then of each band, are ordered from the left or the top so
  // that they cross as few others as can be and no two run along each other but where they leave
  // or reach one node; every order is tried where there are few, and where there are many,
  // neighbors are swapped while that helps; ties keep the order of the ways. A gap is ordered
  // first, with a band's tracks taken at its middle, and then each band with the gaps' tracks known.
  /** @param {string} key @returns {Edges} */
  const edgesOf = (key) => {
    const b = boxOf(key);
    const inlet = /** @type {{ x: number }} */ (columns[col(key)]).x - LABEL_GAP;
    return { left: b.x, right: b.x + b.w, top: b.y, bottom: b.y + b.h, mx: b.x + b.w / 2, mid: b.y + b.h / 2, inlet };
  };
  const parts = partsOf(edgesOf, floor);
  /** @type {Map<string, number>} */
  const track = new Map();
  /** @param {string} ch @param {string} part */
  const trackOf = (ch, part) => /** @type {number} */ (track.get(`${ch}\u0000${part}`));
  /** @param {string} ch */
  const middleOf = (ch) => {
    const i = Number(ch.slice(1));
    return ch[0] === "g" ? /** @type {number} */ (gapAt[i + 1]) + gapWidth(i) / 2 : /** @type {number} */ (bandAt[i]) + bandHeight(i) / 2;
  };
  /** @param {number | string} v @param {string} part @param {boolean} known */
  const valueOf = (v, part, known) => (typeof v === "number" ? v : known && track.has(`${v}\u0000${part}`) ? trackOf(v, part) : middleOf(v));
  /** @typedef {{ part: Part, lo: number, hi: number, ends: { at: number, side: number, exact: boolean, stub: string | null }[] }} Claim */
  // What it costs that `a` stands before `b`: one for each line of one that crosses the other's
  // run, many where the two run along each other other than on the stub at a node they share.
  /** @param {Claim} a @param {Claim} b */
  const cost = (a, b) => {
    let n = 0;
    for (const e of b.ends) if (e.side < 0 && e.at > a.lo && e.at < a.hi) n++;
    for (const e of a.ends) if (e.side > 0 && e.at > b.lo && e.at < b.hi) n++;
    for (const e of a.ends) for (const f of b.ends)
      if (e.exact && f.exact && e.at === f.at && !(e.side < 0 && f.side > 0) && !(e.stub && e.stub === f.stub)) n += 1000;
    return n;
  };
  /** @param {Claim[]} order */
  const total = (order) => order.reduce((sum, a, i) => sum + order.slice(i + 1).reduce((s, b) => s + cost(a, b), 0), 0);
  /** @param {Claim[]} list @returns {Claim[]} */
  const arrange = (list) => {
    if (list.length > 7) {
      const order = [...list];
      for (let better = true; better;) {
        better = false;
        for (let i = 0; i + 1 < order.length; i++) {
          const swapped = [...order.slice(0, i), /** @type {Claim} */ (order[i + 1]), /** @type {Claim} */ (order[i]), ...order.slice(i + 2)];
          if (total(swapped) < total(order)) { order.splice(0, order.length, ...swapped); better = true; }
        }
      }
      return order;
    }
    let best = list, low = total(list);
    /** @param {Claim[]} done @param {Claim[]} rest */
    const each = (done, rest) => {
      if (!rest.length) { const t = total(done); if (t < low) { low = t; best = done; } return; }
      rest.forEach((c, i) => each([...done, c], [...rest.slice(0, i), ...rest.slice(i + 1)]));
    };
    each([], list);
    return best;
  };
  // The runs of every way in gaps (axis 0, a vertical run) or in bands (axis 1, a horizontal one),
  // each with the lines that leave it at its ends and to which side.
  /** @param {0 | 1} axis */
  const claimsOn = (axis) => {
    /** @type {Map<string, Claim[]>} */
    const on = new Map();
    const other = axis === 0 ? 1 : 0, known = axis === 1;
    for (const part of parts) part.way.slice(1).forEach((q, i) => {
      const p = /** @type {Turn} */ (part.way[i]), ch = p[axis];
      if (ch !== q[axis] || typeof ch !== "string" || ch[0] !== (axis === 0 ? "g" : "b")) return;
      const middle = middleOf(ch), at = [valueOf(p[other], part.key, known), valueOf(q[other], part.key, known)];
      // An end's line is a stub where it is the first or the last stretch of the way, at the node
      // it touches.
      const last = part.way.length - 1;
      const ends = [
        { n: part.way[i - 1], t: p, stub: i - 1 === 0 ? `<${part.start}` : null },
        { n: part.way[i + 2], t: q, stub: i + 2 === last && part.end ? `>${part.end}` : null },
      ].flatMap(({ n, t, stub }) => (n ? [{
        at: valueOf(t[other], part.key, known), side: Math.sign(valueOf(n[axis], part.key, known) - middle), exact: typeof t[other] === "number" || known, stub,
      }] : []));
      on.set(ch, [...(on.get(ch) ?? []), { part, lo: Math.min(...at), hi: Math.max(...at), ends }]);
    });
    return on;
  };
  for (const axis of /** @type {(0 | 1)[]} */ ([0, 1]))
    for (const [ch, list] of claimsOn(axis)) arrange(list).forEach((c, i) => {
      const n = Number(ch.slice(1));
      const first = axis === 0
        ? /** @type {number} */ (gapAt[n + 1]) + namesIn(n) + GAP / 2 + TRACK / 2
        : /** @type {number} */ (bandAt[n]) + BAND / 2 + TRACK / 2;
      track.set(`${ch}\u0000${c.part.key}`, first + TRACK * i);
    });
  // A way with its tracks in place, every turn a point, and no point that turns nowhere.
  /** @param {Turn[]} way @param {string} part @returns {[number, number][]} */
  const pointsOf = (way, part) => {
    /** @type {[number, number][]} */
    const points = [];
    for (const [px, py] of way) {
      /** @type {[number, number]} */
      const p = [valueOf(px, part, true), valueOf(py, part, true)];
      const a = points.at(-2), b = points.at(-1);
      if (b && b[0] === p[0] && b[1] === p[1]) continue;
      if (a && b && ((a[0] === b[0] && b[0] === p[0]) || (a[1] === b[1] && b[1] === p[1]))) points[points.length - 1] = p;
      else points.push(p);
    }
    return points;
  };

  /** @type {FlowLayout["lines"]} */
  const lines = [];
  /** @type {FlowLayout["labels"]} */
  const labels = [];
  /** @param {string} of @param {string} text @param {number} lx @param {number} ly */
  const label = (of, text, lx, ly) => labels.push({ of, x: lx, y: ly, ...labelSize(text) });
  /** @param {string} key */
  const partOf = (key) => /** @type {Part} */ (parts.find((p) => p.key === key));
  for (const f of g.flows) lines.push({ key: f.key, kind: "flow", from: f.from, to: f.to, back: back.has(f.key), points: pointsOf(partOf(f.key).way, f.key) });

  // Below the pool a message runs straight down to the first party; to a later one it runs along
  // the room above the first to the strip right of the parties, down the strip and back along the
  // room above its own party; between two ends inside the pool it runs along the room below the
  // pool. Those to later parties take the strip from the inside out by party and then from the
  // left, so none crosses another there. In the room above its party a message's last stretch
  // stands where its name, at its right, keeps clear of the next message's line: where two would
  // stand closer, the later one moves right, and where the last name would pass the pool's right
  // edge, the pool, its lanes and the parties grow to hold it. One to the first party that moves
  // turns along a track below every other track there, so its last stretch meets no other line.
  const flowEnds = g.messages.filter((m) => m.from === g.flow.key || m.to === g.flow.key);
  /** @param {{ key: string, from: string, to: string }} m @param {string} end @returns {[number, number][]} */
  const lowOf = (m, end) => (nodeOf.has(end)
    ? pointsOf(partOf(`${m.key}\u0000${end}`).way, `${m.key}\u0000${end}`)
    : [[pool.x + TRACK * (1 + flowEnds.indexOf(/** @type {FlowGraph["messages"][number]} */ (m))), floor]]);
  /** @param {string} key */
  const partyAt = (key) => g.parties.findIndex((p) => p.key === key);
  /** @param {FlowGraph["messages"][number]} m */
  const lowXOf = (m) => /** @type {[number, number]} */ (lowOf(m, partyAt(m.from) < 0 ? m.from : m.to).at(-1))[0];
  const inside = g.messages.filter((m) => partyAt(m.from) < 0 && partyAt(m.to) < 0);
  const outward = g.messages.filter((m) => partyAt(m.from) > 0 || partyAt(m.to) > 0)
    .map((m) => ({ m, k: Math.max(partyAt(m.from), partyAt(m.to)), x: lowXOf(m) }))
    .sort((a, b) => a.k - b.k || a.x - b.x);
  /** @type {Map<string, number>} */
  const lastX = new Map();
  let grow = 0;
  g.parties.forEach((p, k) => {
    const mine = g.messages.filter((m) => Math.max(partyAt(m.from), partyAt(m.to)) === k)
      .map((m) => ({ m, x: lowXOf(m), w: m.name ? labelSize(m.name).w : 0 }))
      .sort((a, b) => a.x - b.x);
    /** @param {{ w: number }} e */
    const room = (e) => (e.w ? e.w + 2 * LABEL_GAP : TRACK);
    /** @type {number[]} */
    const at = [];
    mine.forEach((e, i) => { at[i] = i ? Math.max(e.x, /** @type {number} */ (at[i - 1]) + room(/** @type {{ w: number }} */ (mine[i - 1]))) : e.x; });
    mine.forEach((e, i) => {
      lastX.set(e.m.key, /** @type {number} */ (at[i]));
      grow = Math.max(grow, /** @type {number} */ (at[i]) + room(e) - LABEL_GAP - (pool.x + pool.w));
    });
  });
  for (const b of [pool, ...lanes, ...parties]) b.w += grow;
  const poolRight = pool.x + pool.w;
  const moved = g.messages.filter((m) => partyAt(m.from) === 0 || partyAt(m.to) === 0).filter((m) => lastX.get(m.key) !== lowXOf(m))
    .sort((a, b) => lowXOf(b) - lowXOf(a));
  /** @param {number} k */
  const roomTop = (k) => (k === 0 ? floor : /** @type {Box} */ (parties[k - 1]).y + PARTY_H);
  for (const m of g.messages) {
    const k = Math.max(partyAt(m.from), partyAt(m.to));
    /** @type {[number, number][]} */
    let points;
    if (k < 0) {
      const a = lowOf(m, m.from), b = lowOf(m, m.to), at = roomTop(0) + TRACK * (1 + inside.indexOf(m));
      points = [...a, [/** @type {[number, number]} */ (a.at(-1))[0], at], [/** @type {[number, number]} */ (b.at(-1))[0], at], ...[...b].reverse()];
    } else {
      const fromParty = partyAt(m.from) >= 0, low = lowOf(m, fromParty ? m.to : m.from), lx = /** @type {[number, number]} */ (low.at(-1))[0];
      const party = /** @type {Box} */ (parties[k]), px = /** @type {number} */ (lastX.get(m.key));
      /** @type {[number, number][]} */
      let down = [[px, party.y]];
      if (k > 0) {
        const r = outward.findIndex((o) => o.m === m), mine = outward.filter((o) => o.k === k).sort((a, b) => /** @type {number} */ (lastX.get(a.m.key)) - /** @type {number} */ (lastX.get(b.m.key)));
        const y0 = roomTop(0) + TRACK * (1 + inside.length + outward.length - 1 - r), sx = poolRight + MARGIN / 2 + TRACK * r;
        const yk = roomTop(k) + TRACK * (1 + mine.findIndex((o) => o.m === m));
        down = [[lx, y0], [sx, y0], [sx, yk], [px, yk], [px, party.y]];
      } else if (px !== lx) {
        const y0 = roomTop(0) + TRACK * (1 + inside.length + outward.length + moved.indexOf(m));
        down = [[lx, y0], [px, y0], [px, party.y]];
      }
      points = [...low, ...down];
      if (fromParty) points.reverse();
      if (m.name) {
        const size = labelSize(m.name);
        label(m.key, m.name, px + LABEL_GAP, party.y - LABEL_GAP - size.h);
      }
    }
    lines.push({ key: m.key, kind: "message", from: m.from, to: m.to, back: false, points: pointsOf(points, m.key) });
  }

  // A data association is one straight line between the reference and the step below it, inside
  // the step's share for the use and the reference's own width; a use that reads and writes has
  // two side by side, the first in, the second out.
  for (const u of g.uses) {
    const r = /** @type {Box & { key: string }} */ (refs.find((b) => b.use === u.key)), n = boxOf(u.node);
    const mine = g.uses.filter((v) => v.node === u.node), share = Math.floor(n.w / mine.length), i = mine.indexOf(u);
    const lo = Math.max(n.x + i * share, r.x), hi = Math.min(n.x + (i + 1) * share, r.x + r.w);
    /** @param {number} at @param {boolean} reads @param {string} key */
    const line = (at, reads, key) => lines.push({
      key, kind: "association", from: reads ? r.key : u.node, to: reads ? u.node : r.key, back: false,
      points: reads ? [[at, r.y + r.h], [at, n.y]] : [[at, n.y], [at, r.y + r.h]],
    });
    if (u.access === "both") {
      line(lo + Math.round((hi - lo) / 3), true, u.key);
      line(lo + Math.round((2 * (hi - lo)) / 3), false, `${u.key}_out`);
    } else line(lo + Math.floor((hi - lo) / 2), u.access === "reads", u.key);
  }

  // The names that stand outside a shape. An event's name and a gateway's question stand centred
  // below it, an event's at the right of the messages at its bottom where it has any, and a
  // question at the left of an answer that leaves the bottom; a data reference's name beside it,
  // on the side the levels give it; a sequence flow's name beside where it leaves: above the line
  // at a right side, at the right of the line at a top or a bottom; or, for an answer that shares
  // a right side with others, where it arrives.
  for (const n of g.nodes) {
    const b = boxOf(n.key), { below } = need(n.key), mx = b.x + b.w / 2;
    if (!below || !n.name) continue;
    const at = messagesAt.get(n.key), low = g.flows.some((f) => f.from === n.key && exitOf.get(f.key) === "B");
    const lx = at ? mx + rightmostOf(n.key) + LABEL_GAP : low ? mx - LABEL_GAP - below.w : mx - Math.floor(below.w / 2);
    label(n.key, n.name, lx, b.y + b.h + LABEL_GAP);
  }
  for (const r of refs) {
    const name = g.data.find((d) => d.key === g.uses.find((u) => u.key === r.use)?.data)?.name ?? "", size = labelSize(name);
    label(r.key, name, nameLeft.get(r.use) ? r.x - LABEL_GAP - size.w : r.x + r.w + LABEL_GAP, r.y);
  }
  for (const f of g.flows) {
    if (!f.name) continue;
    const b = boxOf(f.from), side = exitOf.get(f.key), size = labelSize(f.name), mx = b.x + b.w / 2;
    if (side === "T") label(f.key, f.name, mx + LABEL_GAP, b.y - size.h - raisedBy(f.from));
    else if (side === "B") label(f.key, f.name, mx + LABEL_GAP, b.y + b.h);
    else if (arriving.has(f.key)) {
      // Above the stretch that is its own, just before the target's column.
      const t = edgesOf(f.to);
      label(f.key, f.name, t.inlet - (shift.get(f.key) ?? 0) - 2 - size.w, t.mid - (rise.get(f.key) ?? 0) - 2 - size.h);
    } else label(f.key, f.name, tall(f) ? /** @type {number} */ (gapAt[col(f.from) + 1]) + 2 : b.x + b.w + 2, b.y + b.h / 2 - 2 - size.h);
  }

  return {
    width: poolRight + MARGIN + TRACK * g.messages.length,
    height: bottom + MARGIN,
    pool, lanes, nodes, refs, parties, lines, labels,
  };
}

// The file names its own namespace once, here, and no version of what wrote it.
const TARGET_NAMESPACE = "https://companygraph.io/flow";
// The standard's own namespaces and no vendor's: a consumer that wants colors or attributes of
// its own adds them when it draws.
/** @type {Attributes} */
const NAMESPACES = [
  ["xmlns", "http://www.omg.org/spec/BPMN/20100524/MODEL"],
  ["xmlns:bpmndi", "http://www.omg.org/spec/BPMN/20100524/DI"],
  ["xmlns:dc", "http://www.omg.org/spec/DD/20100524/DC"],
  ["xmlns:di", "http://www.omg.org/spec/DD/20100524/DI"],
];
// Each element of the pack as the standard's element, with the event definition the element
// names. A plain intermediate event throws, as flowGraphOf reads it when it keeps a use.
/** @type {Record<string, [string, string | null]>} */
const STANDARD = {
  "task": ["task", null],
  "user-task": ["userTask", null],
  "service-task": ["serviceTask", null],
  "sub-process": ["subProcess", null],
  "call-activity": ["callActivity", null],
  "start-event": ["startEvent", null],
  "message-start-event": ["startEvent", "messageEventDefinition"],
  "timer-start-event": ["startEvent", "timerEventDefinition"],
  "intermediate-event": ["intermediateThrowEvent", null],
  "message-catch-event": ["intermediateCatchEvent", "messageEventDefinition"],
  "message-throw-event": ["intermediateThrowEvent", "messageEventDefinition"],
  "timer-catch-event": ["intermediateCatchEvent", "timerEventDefinition"],
  "end-event": ["endEvent", null],
  "message-end-event": ["endEvent", "messageEventDefinition"],
  "terminate-end-event": ["endEvent", "terminateEventDefinition"],
  "exclusive-gateway": ["exclusiveGateway", null],
  "parallel-gateway": ["parallelGateway", null],
};
// A flow's process, named the same in its own file and in the file of every flow that calls it.
/** @param {string} flowKey */
const processOf = (flowKey) => `${flowKey}_process`;
// Text and attribute values for XML; nothing else in a name is changed.
/** @param {string} text */
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
/** @typedef {[string, string | number | null][]} Attributes */
// One element as lines, what it holds indented a step below it; an attribute whose value is null
// is left out.
/** @param {string} tag @param {Attributes} attributes @param {string[]} [body] @returns {string[]} */
const xml = (tag, attributes, body = []) => {
  const head = `<${tag}${attributes.flatMap(([k, v]) => (v === null ? [] : [` ${k}="${escape(String(v))}"`])).join("")}`;
  return body.length ? [`${head}>`, ...body.map((l) => `  ${l}`), `</${tag}>`] : [`${head} />`];
};
/** @param {string} tag @param {string} text */
const xmlText = (tag, text) => `<${tag}>${escape(text)}</${tag}>`;

/**
 * One flow as a BPMN 2.0 file with its diagram: a collaboration with the flow as a participant and
 * its process, each other party as a participant with no process and the message flows; the
 * process with its lanes, nodes, sequence flows and data; and the diagram interchange at the
 * layout's places. Every id is a key of the flow graph or the layout, or one made from such a key
 * and a fixed suffix, so two runs and two releases give the same ids. Data associations are
 * written as Camunda's modeler writes them: a write as an output association on the step, a read
 * as an input association whose target is a property of the step that stands for its input.
 * @param {FlowGraph} flowGraph
 * @param {FlowLayout} layout
 * @returns {string} the file, ending in one newline
 */
export function flowFileOf(flowGraph, layout) {
  const g = flowGraph, key = g.flow.key, collaboration = `${key}_collaboration`;
  /** @param {string | null} text */
  const documentation = (text) => (text ? [xmlText("documentation", text)] : []);
  /** @param {string} of */
  const labelOf = (of) => layout.labels.find((b) => b.of === of);
  /** @param {{ x: number, y: number, w: number, h: number }} b */
  const bounds = (b) => xml("dc:Bounds", [["x", b.x], ["y", b.y], ["width", b.w], ["height", b.h]]);
  /** @param {string} of */
  const label = (of) => {
    const b = labelOf(of);
    return b ? xml("bpmndi:BPMNLabel", [], bounds(b)) : [];
  };

  const participants = [
    ...xml("participant", [["id", key], ["name", g.flow.name], ["processRef", processOf(key)]]),
    ...g.parties.flatMap((p) => xml("participant", [["id", p.key], ["name", p.name]])),
    ...g.messages.flatMap((m) => xml("messageFlow", [["id", m.key], ["name", m.name], ["sourceRef", m.from], ["targetRef", m.to]])),
  ];

  const lanes = g.lanes.length
    ? xml("laneSet", [["id", `${key}_lanes`]], g.lanes.flatMap((l) => xml("lane", [["id", l.key], ["name", l.name]],
      g.nodes.filter((n) => n.lane === l.key).map((n) => xmlText("flowNodeRef", n.key)))))
    : [];
  /** @param {string} data */
  const dataName = (data) => /** @type {FlowGraph["data"][number]} */ (g.data.find((d) => d.key === data)).name;
  /** @param {string} use */
  const refOf = (use) => /** @type {FlowLayout["refs"][number]} */ (layout.refs.find((r) => r.use === use)).key;
  const data = [
    ...g.data.flatMap((d) => xml("dataObject", [["id", d.key], ["name", d.name]])),
    ...g.uses.flatMap((u) => xml("dataObjectReference", [["id", refOf(u.key)], ["name", dataName(u.data)], ["dataObjectRef", u.data]])),
  ];
  // A node as the standard's element: its documentation, its sequence flows in and out, the
  // property its reads go to, its reads, its writes and the event definition its element names,
  // in the order the standard's schema holds them. A use that reads and writes is two
  // associations to its one reference, keyed as the layout keys their two lines.
  const nodes = g.nodes.flatMap((n) => {
    const [tag, definition] = /** @type {[string, string | null]} */ (STANDARD[n.element]);
    const uses = g.uses.filter((u) => u.node === n.key);
    const reads = uses.filter((u) => u.access !== "writes"), writes = uses.filter((u) => u.access !== "reads");
    const property = `${n.key}_property`;
    return xml(tag, [["id", n.key], ["name", n.name], ["calledElement", n.calls === null ? null : processOf(flowKeyOf(n.calls))]], [
      ...documentation(n.tagline),
      ...g.flows.filter((f) => f.to === n.key).map((f) => xmlText("incoming", f.key)),
      ...g.flows.filter((f) => f.from === n.key).map((f) => xmlText("outgoing", f.key)),
      ...(reads.length ? xml("property", [["id", property], ["name", "__targetRef_placeholder"]]) : []),
      ...reads.flatMap((u) => xml("dataInputAssociation", [["id", u.key]],
        [xmlText("sourceRef", refOf(u.key)), xmlText("targetRef", property)])),
      ...writes.flatMap((u) => xml("dataOutputAssociation", [["id", u.access === "both" ? `${u.key}_out` : u.key]],
        [xmlText("targetRef", refOf(u.key))])),
      ...(definition ? xml(definition, []) : []),
    ]);
  });
  const flows = g.flows.flatMap((f) => xml("sequenceFlow", [["id", f.key], ["name", f.name], ["sourceRef", f.from], ["targetRef", f.to]]));

  // The diagram: a shape for the pool, each lane, node, data reference and party, pools and lanes
  // horizontal, a sub-process and a call collapsed, an exclusive gateway with its marker shown, as
  // a parallel one always has it; an edge for each line, its element keyed as the line is; and the
  // bounds of each name the layout places outside its shape.
  /** @param {string} of @param {{ x: number, y: number, w: number, h: number }} box @param {Attributes} more */
  const shape = (of, box, more) => xml("bpmndi:BPMNShape", [["id", `${of}_di`], ["bpmnElement", of], ...more], [...bounds(box), ...label(of)]);
  /** @param {string} nodeKey @returns {Attributes} */
  const look = (nodeKey) => {
    const el = g.nodes.find((n) => n.key === nodeKey)?.element;
    return el === "exclusive-gateway" ? [["isMarkerVisible", "true"]] : el === "sub-process" || el === "call-activity" ? [["isExpanded", "false"]] : [];
  };
  /** @type {Attributes} */
  const horizontal = [["isHorizontal", "true"]];
  const diagram = xml("bpmndi:BPMNDiagram", [["id", `${key}_diagram`]], xml("bpmndi:BPMNPlane", [["id", `${key}_plane`], ["bpmnElement", collaboration]], [
    ...shape(layout.pool.key, layout.pool, horizontal),
    ...layout.lanes.flatMap((l) => shape(l.key, l, horizontal)),
    ...layout.nodes.flatMap((n) => shape(n.key, n, look(n.key))),
    ...layout.refs.flatMap((r) => shape(r.key, r, [])),
    ...layout.parties.flatMap((p) => shape(p.key, p, horizontal)),
    ...layout.lines.flatMap((l) => xml("bpmndi:BPMNEdge", [["id", `${l.key}_di`], ["bpmnElement", l.key]], [
      ...l.points.flatMap(([x, y]) => xml("di:waypoint", [["x", x], ["y", y]])),
      ...label(l.key),
    ])),
  ]));

  const file = xml("definitions", [...NAMESPACES, ["id", `${key}_definitions`], ["targetNamespace", TARGET_NAMESPACE]], [
    ...xml("collaboration", [["id", collaboration]], participants),
    ...xml("process", [["id", processOf(key)], ["name", g.flow.name], ["isExecutable", "false"]], [
      ...documentation(g.flow.tagline), ...lanes, ...data, ...nodes, ...flows,
    ]),
    ...diagram,
  ]);
  return ['<?xml version="1.0" encoding="UTF-8"?>', ...file, ""].join("\n");
}
