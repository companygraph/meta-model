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
 * the same; the layout and the file make the few keys they add, a data reference's and the ids
 * of the file's own elements, from these keys and a fixed prefix or suffix.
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
 * A flow's success path, by key: for each end a step marks a success, the shortest way a start
 * reaches it, with every branch of a parallel split it passes. A way's nodes stand in the order a
 * walk from its start meets them, and its sequence flows in the order of the nodes they leave.
 * @typedef {object} SuccessPath
 * @property {{ end: string, nodes: string[], flows: string[] }[]} ways   one for each marked end a start reaches, in the order of the flow graph's nodes
 * @property {string[]} nodes   every node on a way, once, in the order the ways first meet it
 * @property {string[]} flows   every sequence flow on a way, once, in the order the ways first meet it
 */
/**
 * @typedef {object} FlowNode
 * @property {string} key
 * @property {"step" | "gateway"} kind
 * @property {"task" | "user-task" | "service-task" | "sub-process" | "call-activity" | "start-event" | "message-start-event" | "timer-start-event" | "intermediate-event" | "message-catch-event" | "message-throw-event" | "timer-catch-event" | "end-event" | "message-end-event" | "terminate-end-event" | "exclusive-gateway" | "parallel-gateway"} element   a step's kind's element, or a gateway's
 * @property {string | null} name  a step's name, a split's question, null for a merge and for parallel gateways
 * @property {string | null} id    the step's entity id, null for a gateway
 * @property {string | null} of    for a gateway, the key of the step it stands before or after; null for a step
 * @property {string | null} tagline
 * @property {string | null} lane  a lane's key, null where the flow has no lanes
 * @property {string | null} calls the called flow's id
 * @property {"success" | null} outcome  "success" on a step whose `outcome` says the flow has done what it is for there; null on every other step and on a gateway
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
const ENDS = new Set(["end-event", "message-end-event", "terminate-end-event"]);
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
  // the edge that leads to an entity of its name and carries its other cells. The name is read as
  // the cell writes it, backticks and all, as the parser resolves it, but for a column whose row
  // names its type and owner, which the parser reads without backticks (`stripped`).
  /** @param {Entity} entity @param {string} heading @param {string} column @param {boolean} [stripped] */
  const rowsOf = (entity, heading, column, stripped = false) => {
    const table = entity.sections.find((s) => s.heading === heading)?.table;
    if (!table) return [];
    const drawn = (edgesFrom.get(entity.id) ?? []).filter((e) => e.via === `${heading}.${column}`);
    return table.rows.map((row) => {
      /** @type {Record<string, string>} */
      const cells = Object.fromEntries(table.columns.map((c, i) => [c, (row[i] ?? "").trim()]));
      const named = stripped ? strip(cells[column] ?? "") : cells[column] ?? "";
      const edge = drawn.find((e) => byId.get(e.to)?.name === named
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

  /** @type {Map<string, FlowNode["element"]>} */
  const element = new Map();
  for (const s of steps) {
    const kind = byId.get(edgeOf(s.id, "kind")?.to ?? "");
    if (!kind || kind.type !== "step-kind") throw new FlowError("unreadable", `${s.path}: its kind names no step kind`);
    const written = strip(textOf(kind.fields.element));
    if (!ELEMENTS.has(written))
      throw new FlowError("unreadable", `${s.path}: its kind, ${kind.name}, carries the element "${written}", which is none the flow pack lists`);
    element.set(s.id, /** @type {FlowNode["element"]} */ (written));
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
      if (!out.some((t) => t.step === to)) out.push({ step: to, when: strip(cells.When ?? "") || null });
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
  /** @typedef {{ element: "exclusive-gateway" | "parallel-gateway", name: string | null }} Gateway */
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
  /** @param {string} key @param {Gateway} g @param {string | null} lane @param {string} of @returns {FlowNode} */
  const gatewayNode = (key, g, lane, of) => ({ key, kind: "gateway", element: g.element, name: g.name, id: null, of, tagline: null, lane, calls: null, outcome: null });
  for (const s of order) {
    const lane = laneOf.get(s.id) ?? null, pre = before.get(s.id), post = after.get(s.id);
    const preKey = beforeKeys.get(s.id), postKey = afterKeys.get(s.id);
    if (pre && preKey) {
      nodes.push(gatewayNode(preKey, pre, lane, stepKey(s)));
      sequence(preKey, stepKey(s), null);
    }
    nodes.push({
      key: stepKey(s), kind: "step", element: /** @type {FlowNode["element"]} */ (element.get(s.id)), name: s.name, id: s.id,
      of: null, tagline: s.tagline, lane, calls: edgeOf(s.id, "calls")?.to ?? null,
      outcome: strip(textOf(s.fields.outcome)) === "success" ? "success" : null,
    });
    if (post && postKey) {
      nodes.push(gatewayNode(postKey, post, lane, stepKey(s)));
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
  // step gives it, so the same message has the same key in both flows' files. A message is named
  // by the `Message` of the row that sends it, else by its step's `message`, so one the pages name
  // carries one name in both files; one from or to a party outside the model by its step's
  // `message`. A message the pages do not name, to a step of another flow, is named by that step;
  // one that reaches a step of this flow carries no name, since the step's own name stands beside
  // where it arrives.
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
  // What a step's row sends is named by the row, else by the step.
  /** @param {Entity} sender @param {Record<string, string>} cells @returns {string | null} */
  const namedBy = (sender, cells) => cells.Message || textOf(sender.fields.message) || null;
  /** @type {{ from: Entity, to: Entity, name: string | null }[]} */
  const incoming = [];
  for (const o of graph.entities.filter((e) => e.type === "step" && e.owner !== flow.id).sort(byAddress))
    for (const { to, cells } of rowsOf(o, "Sends", "Entity", true))
      if (to && (to.id === flow.id || (to.type === "step" && to.owner === flow.id))) incoming.push({ from: o, to, name: namedBy(o, cells) });
  /** @param {Entity} sender */
  const senderFlow = (sender) => byId.get(/** @type {string} */ (sender.owner));
  for (const s of order) {
    const own = textOf(s.fields.message) || null;
    const from = textOf(s.fields["message-from"]);
    if (from) message(s, "from", outside(from), stepKey(s), own);
    for (const m of incoming.filter((m) => m.to === s)) {
      const other = senderFlow(m.from);
      if (other) message(m.from, s, flowParty(other), stepKey(s), m.name);
    }
    for (const { to, cells } of rowsOf(s, "Sends", "Entity", true)) {
      // A step that sends to itself sends nothing another could receive, and has no line.
      if (!to || to === s) continue;
      const name = namedBy(s, cells);
      if (to.type === "step") {
        const owner = byId.get(/** @type {string} */ (to.owner));
        if (to.owner === flow.id) message(s, to, stepKey(s), stepKey(to), name);
        else if (owner) message(s, to, stepKey(s), flowParty(owner), name ?? to.name);
      } else if (to.type === "flow") message(s, to, stepKey(s), to.id === flow.id ? flowKey : flowParty(to), name);
    }
    const to = textOf(s.fields["message-to"]);
    if (to) message(s, "to", stepKey(s), outside(to), own);
  }
  for (const m of incoming.filter((m) => m.to === flow)) {
    const other = senderFlow(m.from);
    if (other) message(m.from, flow, flowParty(other), flowKey, m.name);
  }

  return {
    flow: { key: flowKey, id: flow.id, name: flow.name, tagline: flow.tagline },
    lanes, nodes, flows, data, uses, parties, messages,
  };
}

// A flow's success path, read from its flow graph as the reading gives it. The pages count the
// work in steps and write no gateway, so a way is as long as the steps it passes. Of two ways as
// long, the one from the start first in the order of the nodes is taken, and of two from one start
// the one that leaves by the row written first where they part. A walk breadth first, one step at
// a time, from the starts in that order along the sequence flows in theirs, meets every node first
// along that way, since a gateway is passed in the same step as the step before it. A parallel
// split takes every row, so each of its branches is on a way that passes it, each by its own
// shortest way to the join where they meet, or, where they meet in no join before the end, to the
// end; a branch that never reaches it is not on the way. Like the reading, it judges nothing: a
// flow that fails a check of the pack has the path its pages give.
/**
 * @param {FlowGraph} flowGraph
 * @returns {SuccessPath}
 */
export function successPathOf(flowGraph) {
  /** @typedef {FlowGraph["flows"][number]} SequenceFlow */
  const nodeOf = new Map(flowGraph.nodes.map((n) => [n.key, n]));
  /** @type {Map<string, SequenceFlow[]>} */
  const out = new Map();
  for (const f of flowGraph.flows)
    if (nodeOf.has(f.from) && nodeOf.has(f.to)) out.set(f.from, [...(out.get(f.from) ?? []), f]);
  /** @param {string} key */
  const outOf = (key) => out.get(key) ?? [];
  /** @param {string} key */
  const isParallel = (key) => nodeOf.get(key)?.element === "parallel-gateway";
  // A parallel gateway after a step leads to several; one before a step leads to that step.
  /** @param {string} key */
  const isSplit = (key) => isParallel(key) && outOf(key).length > 1;
  /** @param {string} key */
  const isJoin = (key) => isParallel(key) && outOf(key).some((f) => f.to === nodeOf.get(key)?.of);

  // The walk, from `sources` along the flows `along` allows, never leaving a node in `stop`. It
  // answers, for every node it meets, in the order met, the flow it was first met by, and null for
  // a source; a gateway is left as soon as it is met, so what lies past it is met in its step.
  /**
   * @param {string[]} sources
   * @param {Set<string>} [stop]
   * @param {(f: SequenceFlow) => boolean} [along]
   */
  const walk = (sources, stop = new Set(), along = () => true) => {
    /** @type {Map<string, SequenceFlow | null>} */
    const by = new Map(sources.map((k) => [k, null]));
    /** @param {string} key @param {string[]} next */
    const leave = (key, next) => {
      if (stop.has(key)) return;
      for (const f of outOf(key)) {
        if (by.has(f.to) || !along(f)) continue;
        by.set(f.to, f);
        if (nodeOf.get(f.to)?.kind === "gateway") leave(f.to, next);
        else next.push(f.to);
      }
    };
    for (let step = [...sources]; step.length;) {
      /** @type {string[]} */
      const next = [];
      for (const key of step) leave(key, next);
      step = next;
    }
    return by;
  };
  // The way a walk first met a node by, back to the source it set out from.
  /** @param {Map<string, SequenceFlow | null>} by @param {string} to */
  const routeTo = (by, to) => {
    const nodes = [to], flows = [];
    for (let f = by.get(to); f; f = by.get(f.from)) {
      nodes.unshift(f.from);
      flows.unshift(f.key);
    }
    return { nodes, flows };
  };

  const starts = flowGraph.nodes.filter((n) => n.kind === "step" && STARTS.has(n.element)).map((n) => n.key);
  const fromStarts = walk(starts);
  /** @type {SuccessPath["ways"]} */
  const ways = [];
  for (const end of flowGraph.nodes.filter((n) => n.outcome === "success" && ENDS.has(n.element) && fromStarts.has(n.key))) {
    const route = routeTo(fromStarts, end.key);
    const nodes = new Set(route.nodes), flows = new Set(route.flows);
    // Each route on the way is read for the parallel splits it passes: the main one first, then
    // each branch a split adds, which may pass a split of its own. A split's branches end at the
    // first join ahead on the route that every one of them reaches, or else where the route ends.
    const routes = [route.nodes];
    const widened = new Set();
    for (let r = routes.shift(); r; r = routes.shift()) {
      for (const [i, split] of r.entries()) {
        if (!isSplit(split) || widened.has(split)) continue;
        widened.add(split);
        const branches = outOf(split).map((f) => ({ f, by: walk([f.to], new Set([split])) }));
        const ahead = r.slice(i + 1);
        const meet = ahead.find((k) => isJoin(k) && branches.every((b) => b.by.has(k))) ?? ahead[ahead.length - 1];
        for (const { f, by } of branches) {
          if (!by.has(meet)) continue;
          const branch = routeTo(by, meet);
          flows.add(f.key);
          for (const k of branch.nodes) nodes.add(k);
          for (const k of branch.flows) flows.add(k);
          routes.push([split, ...branch.nodes]);
        }
      }
    }
    // The way's nodes in the order a walk along it meets them, each after every node of the way
    // that leads to it, so that a short branch of a split does not bring the end before a long
    // one; where the way goes round, the first node left in the order met comes next.
    const met = [...walk([route.nodes[0]], new Set(), (f) => flows.has(f.key)).keys()];
    const along = flowGraph.flows.filter((f) => flows.has(f.key));
    /** @type {string[]} */
    const order = [];
    const placed = new Set();
    while (order.length < met.length) {
      const ready = met.find((k) => !placed.has(k) && along.every((f) => f.to !== k || placed.has(f.from)))
        ?? /** @type {string} */ (met.find((k) => !placed.has(k)));
      placed.add(ready);
      order.push(ready);
    }
    ways.push({
      end: end.key,
      nodes: order,
      flows: flowGraph.flows.filter((f) => flows.has(f.key)).sort((a, b) => order.indexOf(a.from) - order.indexOf(b.from)).map((f) => f.key),
    });
  }
  return {
    ways,
    nodes: [...new Set(ways.flatMap((w) => w.nodes))],
    flows: [...new Set(ways.flatMap((w) => w.flows))],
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
const GAP = 24;                    // the least gap between two columns, before the first and after the last
const BAND = 20;                   // the least band above a row
const LANE_FOOT = 20;              // below the shapes of a lane's last row, so none stands on the lane's border
const TRACK = 10;                  // one line's room, added to a gap or a band for each line that may pass
const PARTY_GAP = 60;              // the least room above each party, before the tracks
const REF_GAP = 20;                // below a data reference, before the next one or the step
const ROW_MID = TASK_H / 2;        // a row's middle, from its top: every node stands centred on it, and a side's line meets it there
// A name outside its shape is measured from its text: a fixed width for each character and the
// line height the viewer draws, wrapped at a fixed width, a word longer than that on a line of
// its own; its box is a little wider than its text, since the viewer wraps a name that is not
// narrower than its box.
const CHAR_W = 7, LINE_H = 15, LABEL_WRAP = 90, LABEL_SPARE = 2;
const LABEL_GAP = 6;               // between a shape and its name
const LABEL_LIFT = 2;              // between a name and the line or the edge it stands beside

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

// A name's box as it stands outside its shape, wrapped at `width`, LABEL_WRAP unless given.
/** @param {string} text @param {number} [width] @returns {{ w: number, h: number }} */
const labelSize = (text, width = LABEL_WRAP) => {
  const per = Math.max(1, Math.floor((width - LABEL_SPARE) / CHAR_W));
  /** @type {string[]} */
  const lines = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= per) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return { w: Math.max(1, ...lines.map((l) => l.length)) * CHAR_W + LABEL_SPARE, h: Math.max(1, lines.length) * LINE_H };
};
// A node's shape, across and down: a gateway's diamond, an event's circle, or a task's box.
/** @param {FlowNode} n @returns {[number, number]} */
const shapeOf = (n) => (n.kind === "gateway" ? [GATEWAY, GATEWAY] : n.element.endsWith("-event") ? [EVENT, EVENT] : [TASK_W, TASK_H]);
// With two or more other parties the first the path meets stands above the pool, and the others
// below it in their order; with one, it stands below. The party above, or null, and the parties
// below.
/** @param {FlowGraph} g */
const upperOf = (g) => (g.parties.length > 1 ? /** @type {FlowGraph["parties"][number]} */ (g.parties[0]).key : null);
/** @param {FlowGraph} g */
const lowerOf = (g) => g.parties.filter((p) => p.key !== upperOf(g));
// Whether a message runs to or from the party above.
/** @param {FlowGraph} g @param {FlowGraph["messages"][number]} m */
const risesOf = (g, m) => upperOf(g) !== null && (m.from === upperOf(g) || m.to === upperOf(g));
// A data reference's key, made from the key of the use it stands for.
/** @param {string} use */
const referenceKeyOf = (use) => `Reference_${use.replace(/^Use_/, "")}`;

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
  const grid = gridOf(g);
  // A flow withdrawn gives up a top or a bottom it had and the ways that turn once or keep to a
  // row, and takes the general way through the gaps and bands; one the last pass withdraws that
  // had neither a top nor a bottom is turned, and leaves by one, since a flow to the next column
  // has no other way. Two ways that would need each other's track above their own at both ends of
  // one band withdraw the later flow before anything has a place; two lines that still run along
  // each other once drawn withdraw the later flow and the layout runs again. Each flow is
  // withdrawn at most once, so the layout ends.
  /** @type {Set<string>} */
  let withdrawn = new Set(), turned = new Set();
  for (;;) {
    const ports = portsOf(g, grid, withdrawn, turned);
    const ways = waysOf(g, grid, ports, withdrawn);
    const opposed = laterOf(g, opposedOf(grid, ways), withdrawn, grid.shared);
    if (opposed.length) { withdrawn = new Set([...withdrawn, ...opposed]); continue; }
    const { place, track } = placedOf(g, grid, ports, ways);
    const layout = linesOf(g, grid, ports, place, ways, track);
    const along = laterOf(g, alongOf(layout.lines), withdrawn, grid.shared);
    if (!along.length) return layout;
    withdrawn = new Set([...withdrawn, ...along]);
    turned = new Set([...turned, ...along.filter((k) => !ports.exit.has(k) && !ports.entry.has(k))]);
  }
}

// The places and the tracks, with room for the tracks that stay free. Which tracks stay free is
// known only once the tracks are ordered, and the order needs the places. So the layout is made
// with no room for them, and again with room for those its order left free, until the tracks its
// order leaves free are the ones its room was made for. A third round stands. A gap is ordered
// from places down the page, which no channel that grows by whole tracks turns around, so the
// gaps leave the same tracks free in every round. A band or a room is ordered from places
// across, and those are final in the second round, when the gaps have their room: in the first
// the ways of a gap already stand apart while its columns have not moved, so a message's last
// stretch may meet another line there or miss it. Free tracks in bands and rooms move nothing
// across. The rounds are bounded all the same: after the fourth, each channel keeps the larger of
// the two counts, its room's and its order's, and the layout is made once more with that. That
// last layout is not looked at again; no flow met so far reaches the bound.
/** @param {FlowGraph} g @param {ReturnType<typeof gridOf>} grid @param {ReturnType<typeof portsOf>} ports @param {ReturnType<typeof waysOf>} ways */
function placedOf(g, grid, ports, ways) {
  /** @type {Map<string, number>} */
  let kept = new Map();
  for (let round = 1; ; round++) {
    const room = roomOf(g, grid, ports, ways, kept), place = placeOf(g, grid, ports, room), { track, free } = tracksOf(grid, room, place, ways);
    const channels = [...new Set([...kept.keys(), ...free.keys()])];
    if (round > 4 || channels.every((ch) => kept.get(ch) === free.get(ch))) return { place, track };
    kept = round < 4 ? free : new Map(channels.map((ch) => [ch, Math.max(kept.get(ch) ?? 0, free.get(ch) ?? 0)]));
  }
}

// Of each pair of lines, the later sequence flow in the graph's order that is not yet withdrawn,
// or the earlier where the later is; a message is never withdrawn, nor a flow that runs straight
// up or down a column, which has no other way.
/** @param {FlowGraph} g @param {[string, string][]} pairs @param {Set<string>} withdrawn @param {Set<string>} fixed @returns {string[]} */
const laterOf = (g, pairs, withdrawn, fixed) => {
  const index = new Map(g.flows.map((f, i) => [f.key, i]));
  /** @type {Set<string>} */
  const found = new Set();
  for (const pair of pairs) {
    const open = pair.filter((k) => index.has(k) && !withdrawn.has(k) && !fixed.has(k)).sort((a, b) => /** @type {number} */ (index.get(b)) - /** @type {number} */ (index.get(a)));
    if (open[0] !== undefined) found.add(open[0]);
  }
  return [...found];
};

// The grid: each node's column, lane, row and slot, the flows in and out of each node, and which
// flows close a circle.
/** @param {FlowGraph} g */
function gridOf(g) {
  /** @type {Map<string, FlowNode>} */
  const node = new Map(g.nodes.map((n) => [n.key, n]));
  /** @type {Map<string, FlowGraph["flows"][number][]>} */
  const outs = new Map(g.nodes.map((n) => [n.key, []]));
  for (const f of g.flows) outs.get(f.from)?.push(f);
  /** @type {Map<string, FlowGraph["flows"][number][]>} */
  const ins = new Map(g.nodes.map((n) => [n.key, []]));
  for (const f of g.flows) ins.get(f.to)?.push(f);
  /** @param {string} key */
  const outOf = (key) => /** @type {FlowGraph["flows"][number][]} */ (outs.get(key));

  // One walk, depth first, in the order of the nodes, which begins at the starts or, where there
  // is none, at the first node: a flow to a node still open on the walk closes a circle.
  /** @type {Map<string, "open" | "done">} */
  const state = new Map();
  /** @type {Set<string>} */
  const back = new Set();
  /** @param {string} key */
  const walk = (key) => {
    state.set(key, "open");
    for (const f of outOf(key)) {
      const s = state.get(f.to);
      if (s === "open") back.add(f.key);
      else if (!s) walk(f.to);
    }
    state.set(key, "done");
  };
  for (const n of g.nodes) if (!state.has(n.key)) walk(n.key);
  const forward = g.flows.filter((f) => !back.has(f.key));
  /** @type {Map<string, FlowGraph["flows"][number][]>} */
  const forwardIn = new Map(g.nodes.map((n) => [n.key, []]));
  for (const f of forward) forwardIn.get(f.to)?.push(f);
  /** @param {string} key */
  const inOf = (key) => /** @type {FlowGraph["flows"][number][]} */ (forwardIn.get(key));

  /** @type {(string | null)[]} */
  const laneKeys = g.lanes.length ? g.lanes.map((l) => l.key) : [null];
  /** @type {Map<string, string | null>} */
  const lane = new Map(g.nodes.map((n) => [n.key, n.lane !== null && laneKeys.includes(n.lane) ? n.lane : laneKeys[0] ?? null]));
  /** @param {string} key */
  const laneOf = (key) => /** @type {string | null} */ (lane.get(key));
  const index = new Map(g.nodes.map((n, i) => [n.key, i]));

  // Columns and rows, node by node in the order of their columns and then of the nodes, each once
  // every node that leads to it has its place. A node's column is one right of the furthest node
  // that leads to it; a node keeps the row of the first node that leads to it in its lane where
  // that row is free in its column, and else takes the first free one. A node whose only flow in
  // that closes no circle comes from a node in another lane stands in that node's column instead,
  // in the row it would have had, where that place is free, where nothing stands between the two
  // in the column, nor would the flow then pass a node another such flow joins, and where the
  // straight line leaves and enters by sides nothing else holds: a step's top holds its data and
  // its messages to the party above, a step's bottom its messages to the parties below, a gateway
  // that merges its top for the path that comes back or a flow from above and its bottom for a
  // flow from below, and a gateway that splits its top for the answer that climbs furthest and
  // its bottom for the one that falls furthest. The flow then runs straight up or down the column,
  // and what follows the node takes its column from it. Of two nodes that could stand over one
  // node, or under it, one that leads back does before one that leads on, and else the first in
  // the nodes' order.
  /** @type {Map<string, number>} */
  const column = new Map();
  /** @type {Map<string, number>} */
  const rowOf = new Map();
  const taken = new Set();
  /** @type {Set<string>} */
  const shared = new Set();
  /** @param {string | null} l @param {number} r @param {number} c */
  const cell = (l, r, c) => `${l}\u0000${r}\u0000${c}`;
  // Where a node stands in a column, from the top: its lane, then its row.
  /** @param {string} key @param {number} [r] @returns {[number, number]} */
  const at = (key, r = /** @type {number} */ (rowOf.get(key))) => [laneKeys.indexOf(laneOf(key)), r];
  /** @param {[number, number]} a @param {[number, number]} b */
  const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  /** @param {string} key @param {number} c */
  const rowIn = (key, c) => {
    const here = laneOf(key);
    const from = inOf(key).map((f) => f.from).find((k) => laneOf(k) === here);
    const kept = from === undefined ? undefined : rowOf.get(from);
    let r = 0;
    if (kept !== undefined && !taken.has(cell(here, kept, c))) r = kept;
    else while (taken.has(cell(here, r, c))) r++;
    return r;
  };
  const uses = new Set(g.uses.map((u) => u.node));
  /** @type {Set<string>} */
  const tops = new Set(), bottoms = new Set();
  for (const m of g.messages) for (const k of [m.from, m.to]) (risesOf(g, m) ? tops : bottoms).add(k);
  // Whether flow o, out of a node already placed, runs straight to a node that stands over or
  // under it, or would where that node is still to be placed.
  /** @param {FlowGraph["flows"][number]} o @returns {boolean} */
  const standsBy = (o) => (column.has(o.to) ? shared.has(o.key) : placeIn(o.to, /** @type {number} */ (column.get(o.from)) + 1).flow === o.key);
  // Whether a node's own way out closes a circle: it leads back.
  /** @param {string} key */
  const leadsBack = (key) => outOf(key).some((f) => back.has(f.key));
  // Whether flow f, from p up to n (or down where `up` is false), leaves and enters by sides nothing
  // else holds.
  /** @param {FlowGraph["flows"][number]} f @param {boolean} up @param {[number, number]} to */
  const sidesFree = (f, up, to) => {
    const p = f.from, n = f.to, others = outOf(p).filter((o) => o !== f), from = at(p), earlier = outOf(p).slice(0, outOf(p).indexOf(f));
    // Another answer that climbs or falls further than this one, or as far and comes first: one
    // that leads back before one that leads on, where it stands over or under p itself, and else
    // the first.
    /** @param {FlowGraph["flows"][number]} o @param {1 | -1} by */
    const further = (o, by) => Math.sign(laneKeys.indexOf(laneOf(o.to)) - to[0]) === by || (laneOf(o.to) === laneOf(n) && (leadsBack(o.to) === leadsBack(n) ? earlier.includes(o) : leadsBack(o.to) && standsBy(o)));
    const merges = (/** @type {string} */ k) => /** @type {FlowGraph["flows"][number][]} */ (ins.get(k)).length > 1;
    if (up) {
      if (uses.has(p) || tops.has(p) || others.some((o) => back.has(o.key) || further(o, -1))) return false;
      if (merges(p) && /** @type {FlowGraph["flows"][number][]} */ (ins.get(p)).some((i) => back.has(i.key) || !before(from, at(i.from)))) return false;
      return !bottoms.has(n) && !(outOf(n).length > 1 && outOf(n).some((o) => !back.has(o.key) && laneKeys.indexOf(laneOf(o.to)) >= to[0]));
    }
    if (bottoms.has(p) || others.some((o) => !back.has(o.key) && further(o, 1))) return false;
    if (merges(p) && inOf(p).some((i) => before(from, at(i.from)))) return false;
    if (uses.has(n) || tops.has(n) || (merges(n) && /** @type {FlowGraph["flows"][number][]} */ (ins.get(n)).some((i) => back.has(i.key)))) return false;
    return !(outOf(n).length > 1 && outOf(n).some((o) => back.has(o.key) || laneKeys.indexOf(laneOf(o.to)) <= to[0]));
  };
  /** @type {Map<string, number>} */
  const waiting = new Map(g.nodes.map((n) => [n.key, inOf(n.key).length]));
  /** @type {Map<string, number>} */
  const ready = new Map(g.nodes.filter((n) => !inOf(n.key).length).map((n) => [n.key, 0]));
  // Where a node would stand if it were placed now, in tentative column c: its column, its row,
  // and the flow that would run straight up or down to it, with which way.
  /** @param {string} key @param {number} c @returns {{ col: number, r: number, flow: string | null, from: string | null, up: boolean }} */
  const placeIn = (key, c) => {
    const r = rowIn(key, c), only = inOf(key).length === 1 ? /** @type {FlowGraph["flows"][number]} */ (inOf(key)[0]) : null;
    if (!g.lanes.length || !only || laneOf(only.from) === laneOf(key)) return { col: c, r, flow: null, from: null, up: false };
    const p = only.from, pc = /** @type {number} */ (column.get(p)), from = at(p), to = at(key, r), up = before(to, from);
    const [hi, lo] = up ? [to, from] : [from, to];
    /** @param {[number, number]} x */
    const inside = (x) => before(hi, x) && before(x, lo);
    const clear = !taken.has(cell(laneOf(key), r, pc))
      && ![...column].some(([k, kc]) => kc === pc && inside(at(k)))
      && ![...shared].some((s) => {
        const o = /** @type {FlowGraph["flows"][number]} */ (g.flows.find((x) => x.key === s));
        if (column.get(o.from) !== pc) return false;
        const a = at(o.from), b = at(o.to);
        return before(before(a, b) ? a : b, to) && before(to, before(a, b) ? b : a);
      });
    return clear && sidesFree(only, up, to) ? { col: pc, r, flow: only.key, from: p, up } : { col: c, r, flow: null, from: null, up };
  };
  // The node a node could stand over or under, and on which side, where it could.
  /** @param {string} k */
  const sideOf = (k) => {
    const only = inOf(k).length === 1 ? /** @type {FlowGraph["flows"][number]} */ (inOf(k)[0]) : null;
    return only && laneOf(only.from) !== laneOf(k) ? `${only.from}\u0000${laneKeys.indexOf(laneOf(k)) < laneKeys.indexOf(laneOf(only.from))}` : null;
  };
  while (ready.size) {
    let key = /** @type {string} */ ([...ready.keys()][0]);
    for (const k of ready.keys()) {
      const a = /** @type {number} */ (ready.get(k)), b = /** @type {number} */ (ready.get(key));
      if (a < b || (a === b && /** @type {number} */ (index.get(k)) < /** @type {number} */ (index.get(key)))) key = k;
    }
    const c = /** @type {number} */ (ready.get(key));
    // Of two nodes that could stand over one node, or under it, one whose own way out closes a
    // circle goes first, so a path back starts where it turned off and runs over no path that
    // leads on; where it cannot stand there, the first in the nodes' order still may.
    const side = sideOf(key);
    if (g.lanes.length && side !== null && !leadsBack(key)) {
      const rival = [...ready.keys()].filter((k) => k !== key && ready.get(k) === c && leadsBack(k) && sideOf(k) === side)
        .sort((a, b) => /** @type {number} */ (index.get(a)) - /** @type {number} */ (index.get(b))).find((k) => placeIn(k, c).flow !== null);
      if (rival !== undefined) key = rival;
    }
    const plan = placeIn(key, c);
    ready.delete(key);
    const { col, r } = plan;
    if (plan.flow !== null) shared.add(plan.flow);
    column.set(key, col);
    rowOf.set(key, r);
    taken.add(cell(laneOf(key), r, col));
    for (const f of outOf(key)) {
      if (back.has(f.key)) continue;
      const left = /** @type {number} */ (waiting.get(f.to)) - 1;
      waiting.set(f.to, left);
      if (!left) ready.set(f.to, Math.max(0, ...inOf(f.to).map((i) => /** @type {number} */ (column.get(i.from)) + 1)));
    }
  }
  /** @param {string} key */
  const col = (key) => /** @type {number} */ (column.get(key));

  // The slots, lane by lane and row by row from the top: a slot is a band, a data band and a row.
  /** @type {{ lane: string | null, row: number }[]} */
  const slots = [];
  for (const key of laneKeys) {
    const rows = Math.max(0, ...g.nodes.filter((n) => laneOf(n.key) === key).map((n) => /** @type {number} */ (rowOf.get(n.key)) + 1));
    for (let row = 0; row < rows; row++) slots.push({ lane: key, row });
  }
  /** @type {Map<string, number>} */
  const slot = new Map(g.nodes.map((n) => [n.key, slots.findIndex((s) => s.lane === laneOf(n.key) && s.row === rowOf.get(n.key))]));
  return { node, outs, ins, back, shared, column, columns: Math.max(...g.nodes.map((n) => col(n.key))) + 1, laneKeys, lane, slots, slot };
}
/** @param {ReturnType<typeof gridOf>} grid @param {string} key */
const colOf = (grid, key) => /** @type {number} */ (grid.column.get(key));
/** @param {ReturnType<typeof gridOf>} grid @param {string} key */
const slotOf = (grid, key) => /** @type {number} */ (grid.slot.get(key));
/** @param {ReturnType<typeof gridOf>} grid @param {string} key */
const outsOf = (grid, key) => /** @type {FlowGraph["flows"][number][]} */ (grid.outs.get(key));
/** @param {ReturnType<typeof gridOf>} grid @param {string} key */
const insOf = (grid, key) => /** @type {FlowGraph["flows"][number][]} */ (grid.ins.get(key));
// No node of column c stands in a slot from `lo` up to, not including, `hi`.
/** @param {ReturnType<typeof gridOf>} grid @param {number} c @param {number} lo @param {number} hi */
const clearIn = (grid, c, lo, hi) => ![...grid.node.keys()].some((k) => colOf(grid, k) === c && slotOf(grid, k) >= lo && slotOf(grid, k) < hi);
// A flow between two nodes of one row with nothing of the row between them runs straight.
/** @param {ReturnType<typeof gridOf>} grid @param {FlowGraph["flows"][number]} f */
const straight = (grid, f) => {
  const s = slotOf(grid, f.from), c1 = colOf(grid, f.from), c2 = colOf(grid, f.to);
  return !grid.back.has(f.key) && s === slotOf(grid, f.to) && ![...grid.node.keys()].some((k) => slotOf(grid, k) === s && colOf(grid, k) > c1 && colOf(grid, k) < c2);
};
/** @param {FlowGraph["flows"][number][]} list @param {(f: FlowGraph["flows"][number]) => number} by @returns {FlowGraph["flows"][number] | undefined} */
const least = (list, by) => list.reduce((/** @type {FlowGraph["flows"][number] | undefined} */ best, f) => (best === undefined || by(f) < by(best) ? f : best), undefined);

// The ports: where each line leaves its node and reaches the next, and where each name stands.
//
// A flow leaves a node on its right and reaches one on its left, at the row's middle, so lines
// that leave one node share their first stretch and lines that reach one share their last. A
// gateway that splits sends the flow that climbs furthest out of its top and the one that falls
// furthest out of its bottom, so each answer leaves from a corner of its own with its name beside
// it; a gateway that merges takes the path that comes back, or else the flow from furthest above,
// on its top, and the flow from furthest below on its bottom. A flow along its row that cannot run
// straight passes over what stands between, and the path that comes back runs above its row, so
// both climb, the least far of all where their target is no higher. A step keeps its top for its
// data and its bottom for its messages, so its flows use only its sides, but for a flow turned
// below; and a flow withdrawn takes neither a top nor a bottom, but for that one.
/** @param {FlowGraph} g @param {ReturnType<typeof gridOf>} grid @param {Set<string>} withdrawn @param {Set<string>} turned */
function portsOf(g, grid, withdrawn, turned) {
  /** @param {string} key */
  const slot = (key) => slotOf(grid, key);
  /** @type {Map<string, "T" | "B">} */
  const exit = new Map(), entry = new Map();
  // The band a flow that reaches a top or a bottom runs along before it turns in.
  /** @type {Map<string, number>} */
  const entryBand = new Map();
  // A flow that runs straight up or down a column leaves its source's top or bottom and enters its
  // target's other side, and holds both against every other line.
  /** @type {Set<string>} */
  const held = new Set();
  for (const f of g.flows) {
    if (!grid.shared.has(f.key)) continue;
    const up = slot(f.to) < slot(f.from);
    exit.set(f.key, up ? "T" : "B");
    entry.set(f.key, up ? "B" : "T");
    held.add(`${f.from}\u0000${up ? "T" : "B"}`).add(`${f.to}\u0000${up ? "B" : "T"}`);
  }
  const gateways = g.nodes.filter((n) => n.kind === "gateway");
  for (const n of gateways) {
    const s = slot(n.key);
    if (outsOf(grid, n.key).length < 2) continue;
    /** @param {FlowGraph["flows"][number]} f */
    const climbs = (f) => grid.back.has(f.key) || slot(f.to) < s || (slot(f.to) === s && !straight(grid, f));
    const outs = outsOf(grid, n.key).filter((f) => !withdrawn.has(f.key) && !grid.shared.has(f.key));
    const up = least(outs.filter(climbs), (f) => Math.min(slot(f.to), s));
    const down = least(outs.filter((f) => !climbs(f) && slot(f.to) > s), (f) => -slot(f.to));
    if (up && !held.has(`${n.key}\u0000T`)) exit.set(up.key, "T");
    if (down && !held.has(`${n.key}\u0000B`)) exit.set(down.key, "B");
  }
  // A message leaves or reaches a step at the side that faces its party, its bottom or, for the
  // party above, its top, a track apart from the step's other messages on that side, within the
  // step's width. Where more messages meet a side than fit there side by side, the ones it sends
  // share the points at the left and the ones it receives those at the right, each in turn, and
  // lines that share a point part beyond the step: lines that leave one node, or reach one, may
  // share their way from it up to where they part, and a message sent and one received never
  // share a point.
  /** @type {Map<string, string[]>} */
  const messagesAt = new Map();
  /** @type {Map<string, string[]>} */
  const topsAt = new Map();
  for (const m of g.messages) for (const k of new Set([m.from, m.to])) {
    const at = risesOf(g, m) ? topsAt : messagesAt;
    if (grid.node.has(k)) at.set(k, [...(at.get(k) ?? []), m.key]);
  }
  /** @type {Map<string, number>} */
  const offsets = new Map();
  for (const [node, list] of [...messagesAt, ...topsAt]) {
    const w = shapeOf(/** @type {FlowNode} */ (grid.node.get(node)))[0], fit = Math.floor(w / TRACK) + 1;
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

  // Where more than one named answer leaves a split's right side, they share the stub there, so
  // only one that runs straight on keeps its name at the stub; each other carries its name where
  // it arrives, above its last stretch just before its target, and so reaches the target's left.
  const stubs = () => {
    /** @type {Map<string, FlowGraph["flows"][number]>} */
    const atStub = new Map();
    /** @type {Set<string>} */
    const arriving = new Set();
    for (const n of g.nodes) {
      const right = outsOf(grid, n.key).filter((f) => f.name && !exit.has(f.key));
      const keep = right.length === 1 ? right[0] : right.find((f) => straight(grid, f));
      if (keep) atStub.set(n.key, keep);
      for (const f of right) if (f !== keep) arriving.add(f.key);
    }
    return { atStub, arriving };
  };
  let { atStub, arriving } = stubs();
  for (const n of gateways) {
    const s = slot(n.key), c = colOf(grid, n.key), into = insOf(grid, n.key).filter((f) => !arriving.has(f.key) && !withdrawn.has(f.key) && !grid.shared.has(f.key));
    if (insOf(grid, n.key).length < 2) continue;
    // The path that comes back runs along the band above both its ends' rows, and drops from it
    // onto the top where nothing of the column stands between.
    const around = into.find((f) => grid.back.has(f.key) && clearIn(grid, c, Math.min(slot(f.from), s), s));
    const above = least(into.filter((f) => !grid.back.has(f.key) && (slot(f.from) < s || (slot(f.from) === s && !straight(grid, f)))), (f) => slot(f.from));
    const below = least(into.filter((f) => !grid.back.has(f.key) && slot(f.from) > s), (f) => -slot(f.from));
    const top = around ?? above;
    if (top && !held.has(`${n.key}\u0000T`)) { entry.set(top.key, "T"); entryBand.set(top.key, around ? Math.min(slot(top.from), s) : s); }
    if (below && !held.has(`${n.key}\u0000B`)) { entry.set(below.key, "B"); entryBand.set(below.key, s + 1); }
  }
  // A flow the last pass withdrew that had neither a top nor a bottom, between neighboring
  // columns, has no other way through the one gap between them: it leaves its source by the top
  // or the bottom that faces its target's row, runs along the band beside the source's row, and
  // comes up or down the gap into its target's side, where the order of the gap's tracks puts it
  // beyond the line it crosses. It does so where that side is free: no other flow leaves or comes
  // in by it, no message leaves or reaches the source there, and a top holds no data reference.
  // So no message ends beside it and no name of its own stands on a message. A turned flow no
  // longer leaves its source's right side, so which answer keeps its name at the stub there is
  // decided again.
  for (const f of g.flows) {
    const from = grid.node.get(f.from);
    if (!turned.has(f.key) || exit.has(f.key) || !from || !grid.node.has(f.to) || grid.back.has(f.key)) continue;
    if (colOf(grid, f.to) !== colOf(grid, f.from) + 1 || slot(f.to) === slot(f.from)) continue;
    const side = slot(f.to) > slot(f.from) ? "B" : "T";
    if (outsOf(grid, f.from).some((o) => exit.get(o.key) === side) || insOf(grid, f.from).some((i) => entry.get(i.key) === side)) continue;
    if (side === "T" && g.uses.some((u) => u.node === f.from)) continue;
    if ((side === "T" ? topsAt : messagesAt).has(f.from)) continue;
    exit.set(f.key, side);
  }
  ({ atStub, arriving } = stubs());
  // A turned flow that found no free top or bottom at its source is lifted: it comes into its
  // target's row as an answer that carries its name does, just before the target's column, right
  // of every track in the gap, so its last stretch shares nothing with another flow's stub out.
  const lifted = new Set(g.flows.filter((f) => turned.has(f.key) && !exit.has(f.key) && !entry.has(f.key)).map((f) => f.key));
  // An answer that carries its name to its target needs a stretch of its own under the name. Where
  // it is the only line into its target's left side, its last stretch is; where others share that
  // side, or where it is lifted, it turns into the target's row just before the target's column,
  // along a height of its own above the row's middle, the next such answer's above the first one's
  // name, or a track above a lifted flow, and turning a track further right, so its way down
  // passes right of every name below it.
  /** @type {Map<string, number>} */
  const rise = new Map(), shift = new Map();
  for (const n of g.nodes) {
    const lefts = insOf(grid, n.key).filter((f) => !entry.has(f.key)), named = lefts.filter((f) => arriving.has(f.key) || lifted.has(f.key));
    let above = lefts.length > 1 || named.some((f) => lifted.has(f.key)) ? 2 * LABEL_GAP : 0;
    named.forEach((f, k) => {
      rise.set(f.key, above);
      shift.set(f.key, above ? TRACK * (named.length - 1 - k) : 0);
      if (above) above += arriving.has(f.key) ? labelSize(/** @type {string} */ (f.name)).h + LABEL_LIFT + LABEL_GAP : TRACK;
    });
  }

  // A step's data references stand in the data band above it, each with its name above it. The
  // step's width is shared out among them, one share each in the order of the uses, and each line
  // runs straight down into its own share. Where a share holds a reference, they stand side by side
  // on one level, and the names, wrapped to their shares' width and only ever between words, stand
  // in a row of shares of their own centred over the step. A name's own share is its reference's,
  // or wider where one of its words is, so the row and the column widen and no name reaches into a
  // neighbor's. Where every name keeps to its reference's share, each reference stands in the
  // middle of its share; where one is wider, each reference stands under its own name, as far out
  // as its line can still run down into its share, a third of the reference over it. A step's only
  // reference has the whole step for its share, and its name, wrapped as any name, stands centred
  // over the step. Where a share does not hold a reference, as above an event, or where a
  // reference would still stand less under its own name than under another's, each takes a level
  // of its own, stepped down to the right with its name above it from its left edge, so a line
  // from a higher one passes left of every lower one and its name. A reference's place is given
  // from the step's left edge, its level from the step's row up, its name's from the reference's
  // corner, and its lines from the step's left.
  /** @type {Map<string, { node: string, dx: number, level: number, lines: number[], name: { size: { w: number, h: number }, dx: number } }>} */
  const references = new Map();
  const OVER = Math.round(REF_W / 3);
  for (const n of g.nodes) {
    const [w] = shapeOf(n), uses = g.uses.filter((u) => u.node === n.key), k = uses.length;
    const share = k ? Math.floor(w / k) : w;
    const sizes = uses.map((u) => {
      const text = g.data.find((d) => d.key === u.data)?.name ?? "";
      return k === 1 ? labelSize(text, Math.max(share, LABEL_WRAP)) : share >= REF_W ? labelSize(text, share) : labelSize(text);
    });
    // The names' own shares, side by side and centred over the step, and each name's box in its own.
    const widths = sizes.map((size) => Math.max(share, size.w)), row = Math.floor((w - widths.reduce((sum, x) => sum + x, 0)) / 2);
    const boxes = sizes.map((size, i) => row + widths.slice(0, i).reduce((sum, x) => sum + x, 0) + Math.floor((/** @type {number} */ (widths[i]) - size.w) / 2));
    const fits = k === 1 || sizes.every((size) => size.w <= share);
    /** @param {number} i */
    const under = (i) => {
      if (fits) return i * share + Math.floor((share - REF_W) / 2);
      const middle = /** @type {number} */ (boxes[i]) + Math.floor(/** @type {{ w: number }} */ (sizes[i]).w / 2) - REF_W / 2;
      return Math.min((i + 1) * share - OVER, Math.max(i * share + OVER - REF_W, middle));
    };
    // How far reference i stands under the name of use j.
    /** @param {number} i @param {number} j */
    const below = (i, j) => Math.max(0, Math.min(under(i) + REF_W, /** @type {number} */ (boxes[j]) + /** @type {{ w: number }} */ (sizes[j]).w) - Math.max(under(i), /** @type {number} */ (boxes[j])));
    const level = share < REF_W || !uses.every((_, i) => below(i, i) > 0 && uses.every((__, j) => j === i || below(i, i) > below(i, j)));
    const placed = uses.map((u, i) => {
      const size = /** @type {{ w: number, h: number }} */ (sizes[i]), dx = level ? i * share : under(i);
      // The lines run inside both the reference and its share of the step; one that reads and
      // writes has two, a third and two thirds across.
      const lo = Math.max(i * share, dx), hi = Math.min((i + 1) * share, dx + REF_W);
      const lines = u.access === "both" ? [lo + Math.round((hi - lo) / 3), lo + Math.round((2 * (hi - lo)) / 3)] : [lo + Math.floor((hi - lo) / 2)];
      return { node: n.key, dx, level: level ? k - 1 - i : 0, lines, name: { size, dx: level ? 0 : /** @type {number} */ (boxes[i]) - dx } };
    });
    // A message to the party above leaves the top a track or more from every line of the
    // references, left of them all or right of them all, and messages of one direction may share
    // a place. Where the top holds no such place for each direction its messages take, the
    // references take levels, as above an event, their lines come in at the top's left end a few
    // pixels apart, each below the lines of the ones above it, and the messages leave right of
    // them; the lines stand as close as the top needs to keep a place for each direction.
    const up = topsAt.get(n.key) ?? [], dirs = new Set(up.map((m) => g.messages.find((x) => x.key === m)?.from === n.key)).size;
    if (up.length && k) {
      const fit = Math.floor(w / TRACK) + 1, places = Array.from({ length: fit }, (_, i) => Math.round((i - (fit - 1) / 2) * TRACK));
      const all = placed.flatMap((r) => r.lines.map((at) => at - w / 2));
      const lefts = places.filter((o) => o <= Math.min(...all) - TRACK).length, rights = places.filter((o) => o >= Math.max(...all) + TRACK).length;
      if (lefts + rights < up.length && Math.max(lefts, rights) < dirs) {
        const count = all.length, last = w / 2 + /** @type {number} */ (places.at(-1)) - dirs * TRACK;
        const step = count > 1 ? Math.max(1, Math.min(LABEL_GAP, Math.floor((last - 1) / (count - 1)))) : 0;
        let at = 1;
        placed.forEach((r, i) => {
          const lines = r.lines.map(() => { const x = at; at += step; return x; });
          const dx = i === 0 ? Math.min(0, /** @type {number} */ (lines[0]) - 1) : /** @type {number} */ (lines[0]) - step + Math.ceil(step / 2);
          Object.assign(r, { dx, level: k - 1 - i, lines, name: { size: labelSize(g.data.find((d) => d.key === uses[i]?.data)?.name ?? ""), dx: 0 } });
        });
      }
    }
    uses.forEach((u, i) => references.set(u.key, /** @type {(typeof placed)[number]} */ (placed[i])));
  }

  // Each name that stands outside its shape, decided here once: where it stands is its box's
  // offset from a point it is measured from, and the room the layout keeps for it is read from
  // the same offset. That point is a node's middle across and its row's top (`node`); the left
  // of the gap right of a node's column (`gap`) or of the column itself (`column`), and the row's
  // top; a data reference's corner (`reference`); or where a message meets its party's pool
  // (`party`). A name that rises above its row grows the room above the row (`above`).
  //
  // An event's name and a gateway's question stand centred below the shape, an event's at the
  // right of the messages at its bottom where it has any, and a question at the left of an answer
  // that leaves the bottom; a data reference's name above it, as its step's share gives it; a
  // sequence flow's name beside where it leaves: above the line at a right side, at the right of
  // the line at a top or a bottom; or, for an answer that shares a right side with others, where
  // it arrives; a message's name at the right of its last stretch, beside the edge of its party
  // that faces the pool.
  /** @typedef {{ of: string, text: string, size: { w: number, h: number }, anchor: string, side: "below" | "top" | "bottom" | "stub" | "arrival" | "above" | "party", from: "node" | "gap" | "column" | "reference" | "party", dx: number, dy: number, above: boolean, source: string | null }} Name */
  /** @type {Name[]} */
  const names = [];
  // A name at a stub too tall for the row above the line stands past the column, in the gap's room
  // for names, and the room above the row grows to hold it, so it never leaves its node's slot.
  /** @param {FlowGraph["flows"][number]} f */
  const tall = (f) => labelSize(/** @type {string} */ (f.name)).h + LABEL_LIFT > ROW_MID;
  // The name of an answer that leaves a gateway's top stands above the gateway, and higher where
  // the name at the stub on its right is tall enough to reach up beside it.
  /** @param {string} key */
  const raisedBy = (key) => {
    const kept = atStub.get(key);
    return kept && !tall(kept) ? Math.max(0, labelSize(/** @type {string} */ (kept.name)).h + LABEL_LIFT - GATEWAY / 2) : 0;
  };
  // How far right of a step's middle its rightmost message stands.
  /** @param {string} node */
  const rightmostOf = (node) => Math.max(...(messagesAt.get(node) ?? []).map((m) => /** @type {number} */ (offsets.get(`${node}\u0000${m}`))));
  const parties = new Set(g.parties.map((p) => p.key));
  for (const m of g.messages) {
    if (!m.name || (!parties.has(m.from) && !parties.has(m.to))) continue;
    const size = labelSize(m.name);
    names.push({ of: m.key, text: m.name, size, anchor: m.key, side: "party", from: "party", dx: LABEL_GAP, dy: risesOf(g, m) ? LABEL_GAP : -LABEL_GAP - size.h, above: false, source: null });
  }
  for (const n of g.nodes) {
    if (!n.name || !(n.kind === "gateway" || n.element.endsWith("-event"))) continue;
    const size = labelSize(n.name), [, h] = shapeOf(n);
    const low = g.flows.some((f) => (f.from === n.key && exit.get(f.key) === "B") || (f.to === n.key && grid.shared.has(f.key) && entry.get(f.key) === "B"));
    const dx = messagesAt.has(n.key) ? rightmostOf(n.key) + LABEL_GAP : low ? -LABEL_GAP - size.w : -Math.floor(size.w / 2);
    names.push({ of: n.key, text: n.name, size, anchor: n.key, side: "below", from: "node", dx, dy: ROW_MID + h / 2 + LABEL_GAP, above: false, source: null });
  }
  for (const u of g.uses) {
    const text = g.data.find((d) => d.key === u.data)?.name ?? "", { size, dx } = /** @type {{ name: { size: { w: number, h: number }, dx: number } }} */ (references.get(u.key)).name;
    names.push({ of: referenceKeyOf(u.key), text, size, anchor: u.key, side: "above", from: "reference", dx, dy: -LABEL_GAP - size.h, above: false, source: null });
  }
  for (const f of g.flows) {
    if (!f.name || !grid.node.has(f.from)) continue;
    const size = labelSize(f.name), side = exit.get(f.key), [w, h] = shapeOf(/** @type {FlowNode} */ (grid.node.get(f.from)));
    /** @type {Pick<Name, "text" | "size" | "of" | "source">} */
    const is = { of: f.key, text: f.name, size, source: f.from };
    if (side === "T") names.push({ ...is, anchor: f.from, side: "top", from: "node", dx: LABEL_GAP, dy: ROW_MID - h / 2 - size.h - raisedBy(f.from), above: true });
    else if (side === "B") names.push({ ...is, anchor: f.from, side: "bottom", from: "node", dx: LABEL_GAP, dy: ROW_MID + h / 2, above: false });
    else if (arriving.has(f.key)) {
      // Above the stretch that is its own, just before the target's column; a name that rises
      // above its row, or reaches above the row's top, grows the room above the row.
      const r = rise.get(f.key) ?? 0, dy = ROW_MID - r - LABEL_LIFT - size.h;
      names.push({ ...is, anchor: f.to, side: "arrival", from: "column", dx: -LABEL_GAP - (shift.get(f.key) ?? 0) - LABEL_LIFT - size.w, dy, above: r > 0 || dy < 0 });
    } else {
      const high = tall(f);
      names.push({ ...is, anchor: f.from, side: "stub", from: high ? "gap" : "node", dx: high ? LABEL_LIFT : w / 2 + LABEL_LIFT, dy: ROW_MID - LABEL_LIFT - size.h, above: high });
    }
  }
  return { exit, entry, entryBand, atStub, arriving, rise, shift, messagesAt, topsAt, offsets, references, names };
}

// A coordinate of a way: a number a shape fixes, given as the edge or the middle of a node, of
// the pool or of a party, and a distance from it; or a channel, `g<c>` for the line's own track in
// the gap right of column c, `b<s>` for its own track in the band above slot s, `p<k>` for its
// own track in the room above the k-th party below the pool, `s` for its own track in the strip
// right of the parties, and `q` for its own track in the room between the party above and the
// pool; or `n<k>`, where a message's last stretch above the k-th party below stands, and `m`,
// where one's last stretch below the party above stands.
/** @param {string} of @param {"left" | "right" | "top" | "bottom" | "mx" | "mid" | "inlet"} at @param {number} [by] */
const anchor = (of, at, by = 0) => ({ of, at, by });
/** @param {number} c */
const gapOf = (c) => `g${c}`;
/** @param {number} s */
const bandOf = (s) => `b${s}`;
/** @param {number} k */
const aboveOf = (k) => `p${k}`;
/** @param {number} k */
const lastOf = (k) => `n${k}`;
const STRIP_WAY = "s", ROOM_ABOVE = "q", LAST_ABOVE = "m";

// The ways, each a part with the nodes it starts and ends at: one for each sequence flow, inside
// the pool, and one for each message, from one end to the other. Each is laid on the grid before
// anything has a place.
/** @param {FlowGraph} g @param {ReturnType<typeof gridOf>} grid @param {ReturnType<typeof portsOf>} ports @param {Set<string>} withdrawn */
function waysOf(g, grid, ports, withdrawn) {
  /** @typedef {ReturnType<typeof anchor>} Anchor */
  /** @typedef {[Anchor | string, Anchor | string]} Turn */
  /** @typedef {{ along: string, lo: number, hi: number, start: string | null, end: string | null }} Run */
  /** @param {string} key */
  const col = (key) => colOf(grid, key);
  /** @param {string} key */
  const slot = (key) => slotOf(grid, key);
  // A stretch that runs on no track, along a row's middle or up or down a column's middle, is
  // granted to one way: first to the ways that can run nowhere else, then to each that may run
  // there, in the order of the flows; a way whose stretch is already granted to another takes the
  // general way through the gaps and bands, but where both leave one node from where they share,
  // or both reach one. Places on the grid count in quarters: across, a column's left edge, its
  // middle, its right edge and the gap right of it; down, the band above a slot, then a node's
  // top, middle and bottom.
  /** @param {number} c */
  const across = (c) => ({ left: 4 * c + 1, mid: 4 * c + 2, right: 4 * c + 3, gap: 4 * c + 4 });
  /** @param {number} s */
  const down = (s) => ({ top: 4 * s + 1, mid: 4 * s + 2, bottom: 4 * s + 3 });
  /** @type {Run[]} */
  const granted = [];
  /** @param {Run[]} runs */
  const free = (runs) => runs.every((r) => !granted.some((o) => o.along === r.along && Math.min(o.hi, r.hi) > Math.max(o.lo, r.lo)
    && !(r.start !== null && r.start === o.start) && !(r.end !== null && r.end === o.end)));
  // A flow between neighbors in one row is straight, and so is one along a row with nothing in
  // between. Else it runs up or down the gap right of where it leaves; where it goes on beyond
  // the next column, along its source's row where nothing of that row stands between, and else
  // along a band, and down or up the gap left of where it arrives: the band above the lower of its
  // ends' rows, and for the path that comes back the band above both, so it runs back above its
  // row. A flow that leaves a top or a bottom, or reaches one, turns along the band that touches
  // it. Each way is given with the stretches it would claim off the tracks: one it must run, or
  // those it may run, then the general way, which claims none.
  /** @param {FlowGraph["flows"][number]} f @returns {{ must: boolean, ways: { runs: Run[], way: Turn[] }[] }} */
  const waysFor = (f) => {
    const c1 = col(f.from), c2 = col(f.to), s1 = slot(f.from), s2 = slot(f.to), back = grid.back.has(f.key), may = !back && !withdrawn.has(f.key);
    /** @param {Anchor["at"]} at @param {number} [by] */
    const a = (at, by) => anchor(f.from, at, by);
    /** @param {Anchor["at"]} at @param {number} [by] */
    const b = (at, by) => anchor(f.to, at, by);
    /** @param {number} s @param {number} lo @param {number} hi @param {boolean} starts @param {boolean} ends @returns {Run} */
    const row = (s, lo, hi, starts, ends) => ({ along: `r${s}`, lo, hi, start: starts ? f.from : null, end: ends ? f.to : null });
    /** @param {number} c @param {number} y1 @param {number} y2 @param {boolean} starts @param {boolean} ends @returns {Run} */
    const column = (c, y1, y2, starts, ends) => ({ along: `c${c}`, lo: Math.min(y1, y2), hi: Math.max(y1, y2), start: starts ? f.from : null, end: ends ? f.to : null });
    const exit = ports.exit.get(f.key), entry = ports.entry.get(f.key), ax = a("mx");
    /** @type {Turn} */
    const start = exit === "T" ? [ax, a("top")] : exit === "B" ? [ax, a("bottom")] : [a("right"), a("mid")];
    /** @type {Turn} */
    const end = entry === "T" ? [b("mx"), b("top")] : entry === "B" ? [b("mx"), b("bottom")] : [b("left"), b("mid")];
    if (grid.shared.has(f.key)) {
      const up = exit === "T";
      return { must: true, ways: [{ runs: [column(c1, up ? down(s1).top : down(s1).bottom, up ? down(s2).bottom : down(s2).top, true, true)], way: [start, end] }] };
    }
    const out = bandOf(exit === "T" ? s1 : s1 + 1), into = bandOf(ports.entryBand.get(f.key) ?? 0);
    const g1 = gapOf(c1), g2 = gapOf(c2 - 1);
    // No node of the row stands between the two columns.
    /** @param {number} r */
    const open = (r) => !g.nodes.some((n) => slot(n.key) === r && col(n.key) > c1 && col(n.key) < c2);
    if (!exit && !entry) {
      if (straight(grid, f)) return { must: true, ways: [{ runs: [row(s1, across(c1).right, across(c2).left, true, true)], way: [start, end] }] };
      const r = ports.rise.get(f.key) ?? 0, x = b("inlet", -(ports.shift.get(f.key) ?? 0));
      /** @param {string} gap @returns {Turn[]} */
      const arrive = (gap) => (r ? [[gap, b("mid", -r)], [x, b("mid", -r)], [x, b("mid")], end] : [[gap, b("mid")], end]);
      /** @type {Turn[]} */
      const near = [start, [g1, a("mid")], ...arrive(g1)];
      if (!back && c2 === c1 + 1) return { must: false, ways: [{ runs: [], way: near }] };
      const band = bandOf(back ? Math.min(s1, s2) : Math.max(s1, s2));
      /** @type {{ runs: Run[], way: Turn[] }} */
      const general = { runs: [], way: [start, [g1, a("mid")], [g1, band], [g2, band], ...arrive(g2)] };
      if (may && open(s1)) return { must: false, ways: [{ runs: [row(s1, across(c1).right, across(c2 - 1).gap, true, false)], way: [start, [g2, a("mid")], ...arrive(g2)] }, general] };
      return { must: false, ways: [general] };
    }
    // Where the gateway's column holds nothing on the way, a flow out of its top or bottom turns
    // once, at its target's row, and one into a top or a bottom turns once, at its source's row,
    // as long as nothing of that row stands between.
    /** @type {{ runs: Run[], way: Turn[] }[]} */
    const once = [];
    if (may && !entry && open(s2) && (exit === "T" ? clearIn(grid, c1, s2, s1) : clearIn(grid, c1, s1 + 1, grid.slots.length)))
      once.push({ runs: [column(c1, exit === "T" ? down(s1).top : down(s1).bottom, down(s2).mid, true, false), row(s2, across(c1).mid, across(c2).left, false, true)], way: [start, [ax, b("mid")], end] });
    if (may && !exit && open(s1) && (entry === "T" ? clearIn(grid, c2, s1, s2) : clearIn(grid, c2, s2 + 1, grid.slots.length)))
      once.push({ runs: [row(s1, across(c1).right, across(c2).mid, true, false), column(c2, down(s1).mid, entry === "T" ? down(s2).top : down(s2).bottom, false, true)], way: [start, [b("mx"), a("mid")], end] });
    /** @type {Turn[]} */
    const general = !exit ? [start, [g1, a("mid")], [g1, into], [b("mx"), into], end]
      : !entry ? [start, [ax, out], [g2, out], [g2, b("mid")], end]
        : out === into ? [start, [ax, out], [b("mx"), out], end]
          : [start, [ax, out], [g2, out], [g2, into], [b("mx"), into], end];
    return { must: false, ways: [...once, { runs: [], way: general }] };
  };
  const offered = g.flows.map((f) => ({ f, ...waysFor(f) }));
  for (const o of offered) if (o.must) granted.push(...(/** @type {{ runs: Run[] }} */ (o.ways[0])).runs);
  /** @type {Map<string, Turn[]>} */
  const chosen = new Map();
  for (const o of offered) {
    const way = o.must ? o.ways[0] : o.ways.find((w) => free(w.runs));
    const { runs, way: turns } = /** @type {{ runs: Run[], way: Turn[] }} */ (way ?? o.ways.at(-1));
    if (!o.must) granted.push(...runs);
    chosen.set(o.f.key, turns);
  }
  // A message leaves the pool down from its step, by the way down that crosses the fewest sequence
  // flows: straight, where nothing of the step's column stands below, or along the band below the
  // step's row into the gap at its left or at its right and down that gap. A tie goes straight,
  // and else to the side the message leaves its step on, the right where it leaves at the middle.
  // Below the pool it runs in the room above the first party, the room below the pool where there
  // is none: to the first party it turns there into its last stretch; to a later one it runs to
  // the strip right of the parties, down the strip and along the room above its own party into its
  // last stretch; between two ends inside the pool it runs along that room from one to the other.
  // A message that ends at the flow itself reaches the pool's lower edge at a place of its own
  // near the left. Each room and the strip are channels as the gaps and the bands are, and the
  // last stretch above a party, `n<k>`, stands where the message's name, at its right, keeps clear
  // of the party's other messages, which the tracks decide. A message between two ends inside the
  // pool comes down from each, and the second does not come down the gap the first came down,
  // since the two meet in the room below the pool, each on a track of its own.
  //
  // What a way down crosses is counted on the grid, in the quarters the claims count in: each
  // stretch of a sequence flow across the way's column or gap below where the way turns down, and
  // for a sequence flow that runs up or down the same gap, the fewer of the crossings that either
  // order of the two tracks there gives.
  /** @param {Anchor | string} v */
  const acrossAt = (v) => (typeof v === "string" ? across(Number(v.slice(1))).gap
    : v.at === "inlet" ? across(col(v.of) - 1).gap : across(col(v.of))[v.at === "left" || v.at === "right" ? v.at : "mid"]);
  /** @param {Anchor | string} v */
  const downAt = (v) => (typeof v === "string" ? down(Number(v.slice(1))).top - 1
    : down(slot(v.of))[v.at === "top" || v.at === "bottom" ? v.at : "mid"] - (v.at === "mid" && v.by < 0 ? 0.5 : 0));
  // The crossings of a way down at `x` from `y`, or up where `dir` is -1, which reaches it from
  // the side `from` (-1 the left, 1 the right, 0 from straight above or below).
  /** @param {number} x @param {number} y @param {number} from @param {1 | -1} [dir] */
  const crossings = (x, y, from, dir = 1) => {
    let n = 0;
    for (const way of chosen.values()) way.slice(1).forEach((q, i) => {
      const p = /** @type {Turn} */ (way[i]), x1 = acrossAt(p[0]), x2 = acrossAt(q[0]), y1 = downAt(p[1]), y2 = downAt(q[1]);
      if (y1 === y2 && (y1 - y) * dir > 0 && Math.min(x1, x2) < x && x < Math.max(x1, x2)) n++;
      if (x1 !== x2 || x1 !== x || !from) return;
      /** @type {[number, number][]} */
      const ends = [[y1, i > 0 ? Math.sign(acrossAt(/** @type {Turn} */ (way[i - 1])[0]) - x) : 0], [y2, i + 2 < way.length ? Math.sign(acrossAt(/** @type {Turn} */ (way[i + 2])[0]) - x) : 0]];
      /** @param {number} side */
      const by = (side) => (from === -side && Math.min(y1, y2) < y && y < Math.max(y1, y2) ? 1 : 0) + ends.filter(([at, to]) => (at - y) * dir > 0 && to === side).length;
      n += Math.min(by(1), by(-1));
    });
    return n;
  };
  // A message to or from the party above leaves the pool up from its step's top in the same way:
  // straight, where nothing of the step's column stands above, or along the band above the step's
  // row into the gap at its left or at its right and up that gap. One rule gives both, down
  // (`dir` 1) and up (`dir` -1). A step whose top holds data references sends it past them: it
  // leaves the top beside the references' lines, runs along the room between the step and its
  // references into the gap that crosses fewer flows, the right on a tie, and up that gap; of the
  // step's messages there the one nearer the side runs lower, so none crosses another. Above the
  // pool it runs in the room below the party above and turns there into its last stretch, up to
  // the party. A message that ends at the flow itself leaves the pool's upper edge at a place of
  // its own near the left.
  /** @param {string} node @param {string} message @param {1 | -1} dir @param {string | null} [avoid] @returns {Turn[]} */
  const wayOutOf = (node, message, dir, avoid = null) => {
    const offset = /** @type {number} */ (ports.offsets.get(`${node}\u0000${message}`));
    const s = slot(node), c = col(node), x = anchor(node, "mx", offset), side = anchor(node, dir > 0 ? "bottom" : "top");
    const room = dir > 0 ? aboveOf(0) : ROOM_ABOVE, band = dir > 0 ? s + 1 : s;
    /** @type {{ cost: number, way: Turn[] }[]} */
    const options = [];
    if (dir > 0 ? clearIn(grid, c, s + 1, grid.slots.length) : clearIn(grid, c, 0, s))
      options.push({ cost: crossings(across(c).mid, dir > 0 ? down(s).bottom : down(s).top, 0, dir), way: [[x, side], [x, room]] });
    if (band < grid.slots.length) for (const gc of offset < 0 ? [c - 1, c] : [c, c - 1]) {
      const gap = gapOf(gc);
      if (gap !== avoid) options.push({ cost: crossings(across(gc).gap, down(band).top - 1, gc < c ? 1 : -1, dir), way: [[x, side], [x, bandOf(band)], [gap, bandOf(band)], [gap, room]] });
    }
    return /** @type {{ way: Turn[] }} */ (options.reduce((best, o) => (o.cost < best.cost ? o : best))).way;
  };
  /** @type {Map<string, Turn[]>} */
  const besideRefs = new Map();
  for (const [node, list] of ports.topsAt) {
    const uses = g.uses.filter((u) => u.node === node);
    if (!uses.length) continue;
    const [w] = shapeOf(/** @type {FlowNode} */ (grid.node.get(node))), s = slot(node), c = col(node), fit = Math.floor(w / TRACK) + 1;
    // The places across the top on the messages' tracks, from the step's middle, a track or more
    // left of every line of the references, and right of every one. The messages leave by those
    // nearest the lines, each by a place of its own, all on the side whose gap crosses fewer flows
    // where it holds them, else all on the other where that one does, else as many as each holds,
    // the first in their order on the left. Where the two sides hold fewer places than messages,
    // all leave on one side that has a place for each direction, the cheaper where it has, those a
    // step sends sharing one place and those it hears sharing another.
    const lines = uses.flatMap((u) => /** @type {{ lines: number[] }} */ (ports.references.get(u.key)).lines.map((at) => at - w / 2));
    const places = Array.from({ length: fit }, (_, i) => Math.round((i - (fit - 1) / 2) * TRACK));
    const lefts = places.filter((o) => o <= Math.min(...lines) - TRACK).reverse(), rights = places.filter((o) => o >= Math.max(...lines) + TRACK);
    // The run along the room under the references crosses no name on its way to the gap: at the
    // left, the names of answers that arrive at the step there; at the right, the names of the
    // step's own flows that stand in the gap. How much higher than its own tracks a side's
    // messages must run so that each passes above every such name, measured from the row's top as
    // the names are; none where nothing stands in the way.
    const [, h] = shapeOf(/** @type {FlowNode} */ (grid.node.get(node))), topAt = ROW_MID - h / 2;
    /** @param {"left" | "right"} at @param {number} n */
    const clearOf = (at, n) => {
      const names = ports.names.filter((e) => (at === "left" ? e.side === "arrival" && e.anchor === node : e.side === "stub" && e.source === node));
      let up = 0;
      for (let again = true; again;) {
        again = false;
        for (let j = 1; j <= n; j++) {
          const y = topAt - up - TRACK * j, hit = names.find((e) => y > e.dy - LABEL_LIFT && y < e.dy + e.size.h + LABEL_LIFT);
          if (hit) { up = TRACK * Math.ceil((topAt - TRACK * j - hit.dy + LABEL_LIFT) / TRACK); again = true; break; }
        }
      }
      return up;
    };
    const y = down(s).top - 0.5, k = list.length;
    /** @type {"left" | "right"} */
    let cheap = crossings(across(c - 1).gap, y, 1, -1) < crossings(across(c).gap, y, -1, -1) ? "left" : "right";
    const room = { left: lefts.length, right: rights.length };
    const sends = (/** @type {string} */ m) => g.messages.find((x) => x.key === m)?.from === node, dirs = new Set(list.map(sends)).size;
    const near = { left: lefts, right: [...rights].reverse() }, distinct = room.left + room.right >= k;
    // A side where a name stands in the way gives way to the other where that one is clear and
    // holds them all; where neither is, the messages run higher and the references rise.
    if (clearOf(cheap, k) > 0 && clearOf(cheap === "left" ? "right" : "left", k) === 0 && room[cheap === "left" ? "right" : "left"] >= (distinct ? k : dirs)) cheap = cheap === "left" ? "right" : "left";
    /** @type {"left" | "right"} */
    const other = cheap === "left" ? "right" : "left";
    /** @type {{ message: string, left: boolean, x: number }[]} */
    const out = [];
    if (distinct) {
      const count = room[cheap] >= k ? { [cheap]: k, [other]: 0 } : room[other] >= k ? { [other]: k, [cheap]: 0 }
        : { [cheap]: k - Math.min(room[other], k - room[cheap]), [other]: Math.min(room[other], k - room[cheap]) };
      const nl = count.left ?? 0, leftAt = lefts.slice(0, nl).sort((a, b) => a - b), rightAt = rights.slice(0, k - nl).sort((a, b) => a - b);
      list.forEach((message, i) => out.push({ message, left: i < nl, x: /** @type {number} */ (i < nl ? leftAt[i] : rightAt[i - nl]) }));
    } else {
      const side = room[cheap] >= dirs ? cheap : other, at = near[side];
      list.forEach((message) => out.push({ message, left: side === "left", x: /** @type {number} */ (at[dirs > 1 && !sends(message) ? 1 : 0] ?? 0) }));
    }
    // Of a side's messages the one nearer the side runs lower, so none crosses another.
    const raise = { left: clearOf("left", out.filter((o) => o.left).length), right: clearOf("right", out.filter((o) => !o.left).length) };
    for (const left of [true, false]) out.filter((o) => o.left === left).sort((a, b) => (left ? a.x - b.x : b.x - a.x)).forEach((o, rank) => {
      const under = anchor(node, "top", -((left ? raise.left : raise.right) + TRACK * (rank + 1)));
      besideRefs.set(`${node}\u0000${o.message}`, [[anchor(node, "mx", o.x), anchor(node, "top")], [anchor(node, "mx", o.x), under], [gapOf(left ? c - 1 : c), under], [gapOf(left ? c - 1 : c), ROOM_ABOVE]]);
    });
  }
  const flowEnds = g.messages.filter((m) => m.from === g.flow.key || m.to === g.flow.key);
  const lower = lowerOf(g), upper = upperOf(g);
  /** @param {string} key */
  const partyAt = (key) => lower.findIndex((p) => p.key === key);
  /** @param {FlowGraph["messages"][number]} m @param {string} end @param {string | null} [avoid] @returns {Turn[]} */
  const downFrom = (m, end, avoid = null) => {
    if (grid.node.has(end)) return wayOutOf(end, m.key, 1, avoid);
    const x = anchor(g.flow.key, "left", TRACK * (1 + flowEnds.filter((e) => !risesOf(g, e)).indexOf(m)));
    return [[x, anchor(g.flow.key, "bottom")], [x, aboveOf(0)]];
  };
  /** @param {FlowGraph["messages"][number]} m @param {string} end @returns {Turn[]} */
  const upFrom = (m, end) => {
    if (grid.node.has(end)) return besideRefs.get(`${end}\u0000${m.key}`) ?? wayOutOf(end, m.key, -1);
    const x = anchor(g.flow.key, "left", TRACK * (1 + flowEnds.filter((e) => risesOf(g, e)).indexOf(m)));
    return [[x, anchor(g.flow.key, "top")], [x, ROOM_ABOVE]];
  };
  /** @param {FlowGraph["messages"][number]} m @returns {Turn[]} */
  const messageWay = (m) => {
    if (upper !== null && risesOf(g, m)) {
      const fromParty = m.from === upper;
      /** @type {Turn[]} */
      const way = [...upFrom(m, fromParty ? m.to : m.from), [LAST_ABOVE, ROOM_ABOVE], [LAST_ABOVE, anchor(upper, "bottom")]];
      return fromParty ? way.reverse() : way;
    }
    const k = Math.max(partyAt(m.from), partyAt(m.to));
    if (k < 0) {
      const first = downFrom(m, m.from), down = first.at(-1)?.[0];
      return [...first, ...downFrom(m, m.to, typeof down === "string" ? down : null).reverse()];
    }
    const fromParty = partyAt(m.from) >= 0, top = anchor(/** @type {{ key: string }} */ (lower[k]).key, "top");
    /** @type {Turn[]} */
    const tail = k === 0 ? [[lastOf(0), aboveOf(0)], [lastOf(0), top]]
      : [[STRIP_WAY, aboveOf(0)], [STRIP_WAY, aboveOf(k)], [lastOf(k), aboveOf(k)], [lastOf(k), top]];
    const way = [...downFrom(m, fromParty ? m.to : m.from), ...tail];
    return fromParty ? way.reverse() : way;
  };
  return [
    ...g.flows.map((f) => ({ key: f.key, start: /** @type {string | null} */ (f.from), end: /** @type {string | null} */ (f.to), way: /** @type {Turn[]} */ (chosen.get(f.key)) })),
    ...g.messages.map((m) => ({ key: m.key, start: grid.node.has(m.from) ? m.from : null, end: grid.node.has(m.to) ? m.to : null, way: messageWay(m) })),
  ];
}

// Two ways along one band that each reach it by a stub at a node's middle, at the same two
// places, the one from above and the other from below at each place and the other way round at
// the other, have no order of their tracks in which the stubs part: whichever stands higher, one
// stub runs down the other's. Each such pair, by its keys.
/** @param {ReturnType<typeof gridOf>} grid @param {ReturnType<typeof waysOf>} ways @returns {[string, string][]} */
function opposedOf(grid, ways) {
  /** @type {Map<string, { key: string, ends: Map<string, number> }[]>} */
  const on = new Map();
  for (const part of ways) part.way.slice(1).forEach((q, i) => {
    const p = /** @type {(typeof part.way)[number]} */ (part.way[i]), ch = p[1];
    if (ch !== q[1] || typeof ch !== "string" || ch[0] !== "b") return;
    const s = Number(ch.slice(1));
    /** @type {Map<string, number>} */
    const ends = new Map();
    for (const [t, n] of /** @type {[typeof p, typeof p | undefined][]} */ ([[p, part.way[i - 1]], [q, part.way[i + 2]]])) {
      const x = t[0], y = n?.[1];
      if (typeof x !== "object" || x.at !== "mx" || typeof y !== "object" || !grid.node.has(y.of)) continue;
      ends.set(`${colOf(grid, x.of)}\u0000${x.by}`, slotOf(grid, y.of) < s ? -1 : 1);
    }
    on.set(ch, [...(on.get(ch) ?? []), { key: part.key, ends }]);
  });
  /** @type {[string, string][]} */
  const pairs = [];
  for (const list of on.values()) list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
    const shared = [...a.ends].filter(([x, side]) => b.ends.get(x) === -side);
    if (shared.length > 1 && shared.some(([, side]) => side !== shared[0]?.[1])) pairs.push([a.key, b.key]);
  }));
  return pairs;
}

// The channels a way runs up, down or along, once for each run: a message between two ends inside
// the pool may come down one gap, or along one band, from each end, and takes a track for each.
/** @param {ReturnType<typeof waysOf>[number]["way"]} way */
const channelsOf = (way) => way.slice(1).flatMap((q, i) => {
  const p = /** @type {(typeof way)[number]} */ (way[i]);
  return [...(p[0] === q[0] && typeof p[0] === "string" ? [p[0]] : []), ...(p[1] === q[1] && typeof p[1] === "string" ? [p[1]] : [])];
});
// The key of the track a turn of a way stands on, across (axis 0) or down (axis 1): its channel,
// the way's key, and the run of the way along that channel, which starts at the turn or the one
// before it.
/** @param {{ key: string, way: ReturnType<typeof waysOf>[number]["way"] }} part @param {number} j @param {0 | 1} axis */
const trackKeyOf = (part, j, axis) => {
  const v = /** @type {(typeof part.way)[number]} */ (part.way[j])[axis];
  return `${String(v)}\u0000${part.key}\u0000${j > 0 && part.way[j - 1]?.[axis] === v ? j - 1 : j}`;
};

// The room: how far each node's content reaches around its middle, how wide each gap is and how
// high each band. Each gap and band holds a track for every way that runs in it, counted from the
// ways themselves, and one for each track that stays free between two of them (`free`, by
// channel), so a channel is larger by its free tracks and by nothing else.
/** @param {FlowGraph} g @param {ReturnType<typeof gridOf>} grid @param {ReturnType<typeof portsOf>} ports @param {ReturnType<typeof waysOf>} ways @param {Map<string, number>} free */
function roomOf(g, grid, ports, ways, free) {
  /** @type {Map<string, number>} */
  const claims = new Map(free);
  for (const part of ways) for (const ch of channelsOf(part.way)) claims.set(ch, (claims.get(ch) ?? 0) + 1);
  // Where a name stands beside its node, at a top, a bottom or below, the node reaches as far as
  // the name, and a gap below one under its shape, so it keeps off a lane's border; a name below
  // its shape keeps half its width on each side, as it would centred; and a name that rises
  // above its row reaches up as far as it rises, and a gap more.
  /** @type {Map<string, { left: number, right: number, up: number, down: number }>} */
  const beside = new Map();
  /** @param {string} key @param {{ left?: number, right?: number, up?: number, down?: number }} room */
  const besides = (key, room) => {
    const was = beside.get(key) ?? { left: 0, right: 0, up: 0, down: 0 };
    beside.set(key, { left: Math.max(was.left, room.left ?? 0), right: Math.max(was.right, room.right ?? 0), up: Math.max(was.up, room.up ?? 0), down: Math.max(was.down, room.down ?? 0) });
  };
  for (const e of ports.names) {
    if (e.side === "below" || e.side === "top" || e.side === "bottom") besides(e.anchor, { left: -e.dx, right: e.dx + e.size.w, down: e.dy + e.size.h + (e.side === "top" ? 0 : LABEL_GAP) });
    if (e.side === "below") besides(e.anchor, { left: Math.ceil(e.size.w / 2), right: Math.ceil(e.size.w / 2) });
    if (e.above) besides(e.anchor, { up: LABEL_GAP - e.dy });
  }
  /** @type {Map<string, ReturnType<typeof portsOf>["names"][number]>} */
  const nameOf = new Map(ports.names.map((e) => [e.of, e]));
  // Where a step's messages to the party above run along the room between the step and its
  // references, the references stand as much higher as the highest of them needs, so that a
  // track stays between it and the references.
  /** @type {Map<string, number>} */
  const lift = new Map();
  for (const part of ways) for (const [, y] of part.way) {
    if (typeof y !== "object" || y.at !== "top" || y.by >= 0) continue;
    const n = /** @type {FlowNode} */ (grid.node.get(y.of)), [, h] = shapeOf(n);
    lift.set(y.of, Math.max(lift.get(y.of) ?? 0, -y.by + TRACK - REF_GAP - (ROW_MID - h / 2)));
  }
  // How far a node's content reaches left and right of its middle, below its row's top and above:
  // its shape, the names beside it, and its data references in the data band above it, each level
  // as high as its tallest name above its reference.
  /** @type {Map<string, { left: number, right: number, up: number, down: number }>} */
  const reach = new Map();
  /** @type {Map<string, number[]>} */
  const levels = new Map();
  for (const n of g.nodes) {
    const [w, h] = shapeOf(n), half = w / 2, more = beside.get(n.key) ?? { left: 0, right: 0, up: 0, down: 0 };
    const refs = g.uses.filter((u) => u.node === n.key).map((u) => ({
      ...(/** @type {{ dx: number, level: number }} */ (ports.references.get(u.key))),
      name: /** @type {ReturnType<typeof portsOf>["names"][number]} */ (nameOf.get(referenceKeyOf(u.key))),
    }));
    /** @type {number[]} */
    const stack = [];
    for (const r of refs) stack[r.level] = Math.max(stack[r.level] ?? 0, LABEL_GAP - r.name.dy + REF_H + REF_GAP);
    levels.set(n.key, stack);
    reach.set(n.key, {
      left: Math.max(half, more.left, ...refs.map((r) => half - r.dx), ...refs.map((r) => half - r.dx - r.name.dx)),
      right: Math.max(half, more.right, ...refs.map((r) => r.dx - half + REF_W), ...refs.map((r) => r.dx - half + r.name.dx + r.name.size.w)),
      down: Math.max(ROW_MID + h / 2, more.down),
      up: Math.max(stack.reduce((sum, l) => sum + l, 0) + (lift.get(n.key) ?? 0), more.up),
    });
  }
  // A gap is as wide as the least gap, a track for each way that runs up or down it and each track
  // left free, room at its left for the name of a sequence flow that leaves the column there, and
  // room at its right for the names of answers that arrive at the column beyond; a band as high as
  // the least band and a track for each way that runs along it and each track left free. Gaps are
  // indexed from the one before the first column.
  /** @type {number[]} */
  const leavingRoom = [], gaps = [], bands = [];
  for (let c = -1; c < grid.columns; c++) {
    const leaving = Math.max(0, ...ports.names.filter((e) => e.source !== null && colOf(grid, e.source) === c).map((e) => e.size.w + LABEL_GAP));
    const arriving = Math.max(0, ...ports.names.filter((e) => e.side === "arrival" && colOf(grid, e.anchor) === c + 1).map((e) => LABEL_GAP - e.dx));
    leavingRoom[c + 1] = leaving;
    gaps[c + 1] = GAP + TRACK * (claims.get(gapOf(c)) ?? 0) + leaving + arriving;
  }
  for (let s = 0; s <= grid.slots.length; s++) bands[s] = BAND + TRACK * (claims.get(bandOf(s)) ?? 0);
  // Below the pool, a room above each party below, or one below the pool where there is none,
  // holds a track for every message that runs along it, and the strip a track for every message
  // that runs down it; above the pool, the room below the party above holds one for every message
  // to or from it. The messages of each party, in their order, with where each comes out of the
  // pool and the room its last stretch keeps at its right: its name and a gap, or a track.
  const lower = lowerOf(g);
  const rooms = Array.from({ length: Math.max(1, lower.length) }, (_, k) => TRACK * (claims.get(aboveOf(k)) ?? 0));
  const partyOf = new Map(g.parties.map((p, k) => [p.key, k]));
  /** @type {Map<string, ReturnType<typeof portsOf>["names"][number]>} */
  const named = new Map(ports.names.filter((e) => e.side === "party").map((e) => [e.anchor, e]));
  /** @type {{ key: string, x: ReturnType<typeof anchor> | string, out: number, last: number, room: number }[][]} */
  const chains = g.parties.map(() => []);
  const message = new Map(g.messages.map((m) => [m.key, m]));
  for (const part of ways) {
    const m = message.get(part.key);
    const k = m ? Math.max(partyOf.get(m.from) ?? -1, partyOf.get(m.to) ?? -1) : -1, rises = m !== undefined && risesOf(g, m);
    const j = k < 0 ? -1 : lower.findIndex((p) => p.key === g.parties[k]?.key);
    // Where it comes out of the pool, and its last stretch.
    const out = rises ? part.way.findIndex(([x, y]) => y === ROOM_ABOVE && x !== LAST_ABOVE)
      : part.way.findIndex(([x, y]) => y === aboveOf(0) && !(typeof x === "string" && (x === STRIP_WAY || x[0] === "n")));
    const last = part.way.findIndex(([x]) => x === (rises ? LAST_ABOVE : lastOf(j))), name = named.get(part.key);
    if (k >= 0 && out >= 0) chains[k]?.push({ key: part.key, x: /** @type {ReturnType<typeof anchor> | string} */ (part.way[out]?.[0]), out, last, room: name ? name.dx + name.size.w + LABEL_GAP : TRACK });
  }
  return { reach, levels, lift, names: leavingRoom, gaps, bands, claims, rooms, above: TRACK * (claims.get(ROOM_ABOVE) ?? 0), strip: TRACK * (claims.get(STRIP_WAY) ?? 0), chains };
}

// The places: across, the pool's strip, a lane's strip where there are lanes, then a gap and a
// column in turn; down, each lane is its slots, each slot a band, a data band as tall as its
// tallest stack of references, and a row as tall as its tallest content, the last row of each
// lane with room below its shapes. Then each node centred in its column and on its row's middle, each data
// reference at its level above its step, and the other parties above and below the pool.
/** @param {FlowGraph} g @param {ReturnType<typeof gridOf>} grid @param {ReturnType<typeof portsOf>} ports @param {ReturnType<typeof roomOf>} room */
function placeOf(g, grid, ports, room) {
  /** @param {string} key */
  const reach = (key) => /** @type {{ left: number, right: number, up: number, down: number }} */ (room.reach.get(key));
  const poolX = MARGIN;
  /** @type {number[]} */
  const gapAt = [];
  let x = poolX + STRIP + (g.lanes.length ? STRIP : 0);
  gapAt[0] = x;
  x += /** @type {number} */ (room.gaps[0]);
  /** @type {{ x: number, left: number }[]} */
  const columns = [];
  for (let c = 0; c < grid.columns; c++) {
    const inColumn = g.nodes.filter((n) => colOf(grid, n.key) === c).map((n) => reach(n.key));
    const left = Math.max(...inColumn.map((r) => r.left)), right = Math.max(...inColumn.map((r) => r.right));
    columns.push({ x, left });
    x += left + right;
    gapAt[c + 1] = x;
    x += /** @type {number} */ (room.gaps[c + 1]);
  }
  // A party's messages come down to it in order across, each name at the right of its message's
  // last stretch and clear of the next one's, so the pool is as wide as the last name reaches.
  // That is counted here, before any track has its place, from the furthest right each message
  // can come down out of the pool: its step's middle and offset, its gap's last track, or its
  // place on the pool's edge. However the tracks fall, the names then reach no further.
  /** @param {ReturnType<typeof anchor> | string} at */
  const furthest = (at) => {
    if (typeof at === "string") {
      const c = Number(at.slice(1));
      return /** @type {number} */ (gapAt[c + 1]) + /** @type {number} */ (room.names[c + 1]) + GAP / 2 + TRACK / 2 + TRACK * Math.max(0, (room.claims.get(at) ?? 1) - 1);
    }
    if (!grid.node.has(at.of)) return poolX + at.by;
    const c = /** @type {{ x: number, left: number }} */ (columns[colOf(grid, at.of)]);
    return c.x + c.left + at.by;
  };
  let right = x;
  for (const chain of room.chains) {
    const at = chain.map((e) => ({ x: furthest(e.x), room: e.room }));
    for (const e of at) right = Math.max(right, e.x + at.filter((o) => o.x >= e.x).reduce((sum, o) => sum + o.room, 0) - LABEL_GAP);
  }
  const poolW = right - poolX;

  // With a party above, the pool starts below it and its room: the names of its messages beside
  // the party, then a track for each of its messages, the last a track above the pool.
  const upper = upperOf(g), lower = lowerOf(g);
  /** @param {string} key */
  const namesOf = (key) => {
    const mine = new Set(g.messages.filter((m) => m.from === key || m.to === key).map((m) => m.key));
    return ports.names.filter((e) => e.side === "party" && mine.has(e.anchor)).map((e) => 2 * LABEL_GAP + e.size.h);
  };
  const aboveAt = MARGIN + PARTY_H + Math.max(PARTY_GAP, ...(upper === null ? [] : namesOf(upper)));
  const poolY = upper === null ? MARGIN : aboveAt + room.above;
  let y = poolY;
  /** @type {(Box & { key: string })[]} */
  const lanes = [];
  /** @type {number[]} */
  const rowTops = [];
  /** @type {number[]} */
  const bandAt = [];
  for (const lane of grid.laneKeys) {
    const top = y, last = grid.slots.findLastIndex((s) => s.lane === lane);
    grid.slots.forEach((s, i) => {
      if (s.lane !== lane) return;
      const here = g.nodes.filter((n) => slotOf(grid, n.key) === i), inSlot = here.map((n) => reach(n.key));
      bandAt[i] = y;
      y += /** @type {number} */ (room.bands[i]) + Math.max(0, ...inSlot.map((r) => r.up));
      rowTops[i] = y;
      // The lane's last row keeps room below its shapes, and its names keep their own gap.
      y += Math.max(...inSlot.map((r) => r.down), ...(i === last ? here.map((n) => ROW_MID + shapeOf(n)[1] / 2 + LANE_FOOT) : []));
    });
    // A lane no node stands in, which the reading never gives, keeps a band and an empty row.
    if (y === top) y += BAND + TASK_H;
    if (lane !== null) lanes.push({ key: lane, x: poolX + STRIP, y: top, w: poolW - STRIP, h: y - top });
  }
  const pool = { key: g.flow.key, x: poolX, y: poolY, w: poolW, h: y - poolY };

  /** @type {(Box & { key: string })[]} */
  const nodes = [];
  /** @type {Map<string, Box & { key: string }>} */
  const box = new Map();
  for (const n of g.nodes) {
    const [w, h] = shapeOf(n), c = /** @type {{ x: number, left: number }} */ (columns[colOf(grid, n.key)]);
    const b = { key: n.key, x: c.x + c.left - w / 2, y: /** @type {number} */ (rowTops[slotOf(grid, n.key)]) + ROW_MID - h / 2, w, h };
    nodes.push(b);
    box.set(n.key, b);
  }
  // A reference stands at the foot of its level, above the gap before the next level or the step.
  const refs = g.uses.map((u) => {
    const r = /** @type {{ node: string, dx: number, level: number }} */ (ports.references.get(u.key)), n = /** @type {Box} */ (box.get(r.node));
    const top = /** @type {number} */ (rowTops[slotOf(grid, r.node)]);
    const above = /** @type {number[]} */ (room.levels.get(r.node)).slice(0, r.level).reduce((sum, l) => sum + l, 0);
    return { key: referenceKeyOf(u.key), use: u.key, x: n.x + r.dx, y: top - above - REF_GAP - (room.lift.get(r.node) ?? 0) - REF_H, w: REF_W, h: REF_H };
  });

  // The other parties, closed pools the pool's width: the party above at the top, and below the
  // pool the others in the order the path meets them, each under its room: a track for each
  // message that runs along it, then room for the names of its own messages, which stand there
  // beside their last stretches. Where there is no party below, a room below the pool holds the
  // tracks of the messages between two ends inside it. The strip right of the parties holds a
  // track for each message that runs down past a party.
  /** @type {(Box & { key: string })[]} */
  const parties = [];
  if (upper !== null) {
    const b = { key: upper, x: pool.x, y: MARGIN, w: pool.w, h: PARTY_H };
    parties.push(b);
    box.set(upper, b);
  }
  /** @type {number[]} */
  const roomAt = [];
  const floor = pool.y + pool.h;
  let bottom = floor;
  lower.forEach((p, k) => {
    const above = /** @type {number} */ (room.rooms[k]) + Math.max(PARTY_GAP, ...namesOf(p.key));
    roomAt[k] = bottom;
    const b = { key: p.key, x: pool.x, y: bottom + above, w: pool.w, h: PARTY_H };
    parties.push(b);
    box.set(p.key, b);
    bottom += above + PARTY_H;
  });
  if (!lower.length) { roomAt[0] = floor; bottom += /** @type {number} */ (room.rooms[0]); }
  box.set(pool.key, pool);
  return { columns, gapAt, bandAt, rowTops, roomAt, aboveAt, stripAt: pool.x + pool.w + MARGIN / 2, lanes, pool, nodes, box, refs, parties, bottom, width: pool.x + pool.w + MARGIN + room.strip };
}

// Where a way's anchor stands once the shapes have their places: a box's edges, its middle
// across and down, and for a node `inlet`, where an answer that arrives with its name turns into
// its row.
/** @param {ReturnType<typeof gridOf>} grid @param {ReturnType<typeof placeOf>} place @param {ReturnType<typeof anchor>} a */
const pointOf = (grid, place, a) => {
  if (a.at === "inlet") return /** @type {{ x: number }} */ (place.columns[colOf(grid, a.of)]).x - LABEL_GAP + a.by;
  const b = /** @type {Box} */ (place.box.get(a.of));
  const at = { left: b.x, right: b.x + b.w, top: b.y, bottom: b.y + b.h, mx: b.x + b.w / 2, mid: b.y + b.h / 2 };
  return at[a.at] + a.by;
};

// What it costs that two lines lie on each other, against one for each crossing.
const ON_EACH_OTHER = 1000;

// The tracks. The ways of each gap and of the strip, then of each band and of each room above and
// below the pool, are ordered from the left or the top so that they cross as few others as can be
// and no two run along each other but where they leave or reach one node; ties keep the order of
// the ways. The gaps and the strip are ordered first, with a band's or a room's tracks taken at
// its middle; then each message's last stretch beside its party is set; then the bands and the
// rooms, with every track across known.
//
// Two lines that turn in one channel, each with a stretch on one straight line, would be read as
// one line with a break in it if their turns stood a track apart. So where a way ends a stretch
// that comes from the side before the channel, and the way on the next track starts one that goes
// on to the side after it from the same place, a track stays free between the two, and every way
// after them moves a track with it. A way that turns into its target's row just before the
// target's column turns right of every track of the gap before it, and counts as a turn of that
// gap: where it would stand less than two tracks right of the gap's last place, and the way
// there ends a stretch from the left on the row the turn comes into, a track stays free after
// that way. Down the page no way turns just before a row: one that comes into a node's top or
// bottom turns on a band's or a room's track. The tracks, and for each channel how many stay free.
/** @param {ReturnType<typeof gridOf>} grid @param {ReturnType<typeof roomOf>} room @param {ReturnType<typeof placeOf>} place @param {ReturnType<typeof waysOf>} ways @returns {{ track: Map<string, number>, free: Map<string, number> }} */
function tracksOf(grid, room, place, ways) {
  /** @typedef {ReturnType<typeof waysOf>[number]} Part */
  /** @type {Map<string, number>} */
  const track = new Map();
  /** @param {string} ch */
  const middleOf = (ch) => {
    const i = Number(ch.slice(1));
    if (ch[0] === "g") return /** @type {number} */ (place.gapAt[i + 1]) + /** @type {number} */ (room.gaps[i + 1]) / 2;
    if (ch[0] === "b") return /** @type {number} */ (place.bandAt[i]) + /** @type {number} */ (room.bands[i]) / 2;
    if (ch[0] === "p") return /** @type {number} */ (place.roomAt[i]) + TRACK / 2 + /** @type {number} */ (room.rooms[i]) / 2;
    if (ch === ROOM_ABOVE) return place.aboveAt - TRACK / 2 + room.above / 2;
    return place.stripAt - TRACK / 2 + room.strip / 2;
  };
  // Where turn j of a way stands across (axis 0) or down (axis 1): a shape's place, its track
  // where that is known, or its channel's middle.
  /** @param {Part} part @param {number} j @param {0 | 1} axis @param {boolean} known */
  const valueOf = (part, j, axis, known) => {
    const v = part.way[j][axis], key = trackKeyOf(part, j, axis);
    return typeof v === "object" ? pointOf(grid, place, v) : known && track.has(key) ? /** @type {number} */ (track.get(key)) : middleOf(v);
  };
  // A message's last stretch is not yet set while the gaps are ordered.
  /** @param {Part} part @param {number} j @param {0 | 1} axis */
  const unset = (part, j, axis) => /^[nm]/.test(String(part.way[j][axis])) && !track.has(trackKeyOf(part, j, axis));
  /** @typedef {{ part: Part, run: number, lo: number, hi: number, ends: { at: number, side: number, exact: boolean, stub: string | null }[] }} Claim */
  // What it costs that `a` stands before `b`: one for each line of one that crosses the other's
  // run, many where the two run along each other other than on the stub at a node they share.
  /** @param {Claim} a @param {Claim} b */
  const cost = (a, b) => {
    let n = 0;
    for (const e of b.ends) if (e.side < 0 && e.at > a.lo && e.at < a.hi) n++;
    for (const e of a.ends) if (e.side > 0 && e.at > b.lo && e.at < b.hi) n++;
    for (const e of a.ends) for (const f of b.ends)
      if (e.exact && f.exact && e.at === f.at && !(e.side < 0 && f.side > 0) && !(e.stub && e.stub === f.stub)) n += ON_EACH_OTHER;
    return n;
  };
  // Every order is tried where there are seven ways or fewer. Past seven, two ways that would lie
  // on each other in one order and not in the other, one coming to a place and one going on from
  // it, keep the order where they part: the ways start in the order of the ways where none of
  // those pairs is broken, and then each way is moved to the place that cuts the most crossings,
  // never past a way it must stand on the other side of, while a move helps. A move's cost is
  // what changes against the ways it passes, so no order is counted whole. A pair that can stand
  // in neither order without the two lying on each other fixes nothing, and two ways whose fixed
  // pairs close a circle keep the order of the ways.
  /** @param {Claim[]} list @returns {Claim[]} */
  const arrange = (list) => {
    const n = list.length, at = list.map((a) => list.map((b) => (a === b ? 0 : cost(a, b))));
    /** @param {number} i @param {number} j */
    const pair = (i, j) => /** @type {number} */ (/** @type {number[]} */ (at[i])[j]);
    /** @param {number[]} order */
    const total = (order) => order.reduce((sum, i, k) => sum + order.slice(k + 1).reduce((t, j) => t + pair(i, j), 0), 0);
    if (n <= 7) {
      let best = list.map((_, i) => i), low = total(best);
      /** @param {number[]} done @param {number[]} rest */
      const each = (done, rest) => {
        if (!rest.length) { const t = total(done); if (t < low) { low = t; best = done; } return; }
        rest.forEach((c, i) => each([...done, c], [...rest.slice(0, i), ...rest.slice(i + 1)]));
      };
      each([], best);
      return best.map((i) => /** @type {Claim} */ (list[i]));
    }
    // i must stand before j.
    /** @param {number} i @param {number} j */
    const first = (i, j) => Math.floor(pair(i, j) / ON_EACH_OTHER) < Math.floor(pair(j, i) / ON_EACH_OTHER);
    /** @type {number[]} */
    const order = [];
    const left = new Set(list.map((_, i) => i));
    while (left.size) {
      const free = [...left].find((i) => ![...left].some((j) => first(j, i))) ?? /** @type {number} */ ([...left][0]);
      order.push(free);
      left.delete(free);
    }
    for (let better = true; better;) {
      better = false;
      for (let k = 0; k < n; k++) {
        const i = /** @type {number} */ (order[k]);
        let gain = 0, to = k, change = 0;
        for (let m = k + 1; m < n; m++) {
          const j = /** @type {number} */ (order[m]);
          if (first(i, j)) break;
          change += pair(j, i) - pair(i, j);
          if (change < gain) { gain = change; to = m; }
        }
        change = 0;
        for (let m = k - 1; m >= 0; m--) {
          const j = /** @type {number} */ (order[m]);
          if (first(j, i)) break;
          change += pair(i, j) - pair(j, i);
          if (change < gain) { gain = change; to = m; }
        }
        if (to !== k) { order.splice(k, 1); order.splice(to, 0, i); better = true; }
      }
    }
    return order.map((i) => /** @type {Claim} */ (list[i]));
  };
  // The runs of every way in gaps and the strip (axis 0, a vertical run) or in bands and rooms
  // (axis 1, a horizontal one), each with the lines that leave it at its ends and to which side.
  /** @param {0 | 1} axis */
  const claimsOn = (axis) => {
    /** @type {Map<string, Claim[]>} */
    const on = new Map();
    const other = axis === 0 ? 1 : 0, known = axis === 1;
    for (const part of ways) part.way.slice(1).forEach((q, i) => {
      const p = part.way[i], ch = p[axis];
      if (ch !== q[axis] || typeof ch !== "string" || !(axis === 0 ? ["g", STRIP_WAY] : ["b", "p", ROOM_ABOVE]).includes(ch.charAt(0))) return;
      const middle = middleOf(ch), at = [valueOf(part, i, other, known), valueOf(part, i + 1, other, known)];
      // An end's line is a stub where it is the first or the last stretch of the way, at the node
      // it touches.
      const last = part.way.length - 1;
      const ends = [
        { n: i - 1, t: i, stub: i - 1 === 0 && part.start ? `<${part.start}` : null },
        { n: i + 2, t: i + 1, stub: i + 2 === last && part.end ? `>${part.end}` : null },
      ].flatMap(({ n, t, stub }) => (n >= 0 && n <= last ? [{
        at: valueOf(part, t, other, known), side: unset(part, n, axis) ? 0 : Math.sign(valueOf(part, n, axis, known) - middle),
        exact: typeof part.way[t][other] === "object" || known, stub,
      }] : []));
      on.set(ch, [...(on.get(ch) ?? []), { part, run: i, lo: Math.min(...at), hi: Math.max(...at), ends }]);
    });
    return on;
  };
  // Whether `a`, which stands before `b`, ends a stretch from the side before the channel where
  // `b` starts one to the side after it: the pair `cost` lets stand side by side. Two lines that
  // leave one node or reach one, and share their way there, are no such pair: where one goes on
  // along the other's stretch, the two lie on each other and no end faces another.
  /** @param {Claim} a @param {Claim} b */
  const passForOne = (a, b) => a.ends.some((e) => b.ends.some((f) => e.exact && f.exact && e.at === f.at && e.side < 0 && f.side > 0
    && !a.ends.some((o) => o.exact && o.at === e.at && o.side > 0) && !b.ends.some((o) => o.exact && o.at === e.at && o.side < 0)));
  // The turns just before each column, where a way comes into its target's row: across and down.
  /** @type {Map<number, [number, number][]>} */
  const turnsBefore = new Map();
  for (const part of ways) for (const [x, y] of part.way) {
    if (typeof x !== "object" || x.at !== "inlet" || typeof y !== "object" || y.at !== "mid" || y.by) continue;
    const c = colOf(grid, x.of);
    turnsBefore.set(c, [...(turnsBefore.get(c) ?? []), [pointOf(grid, place, x), pointOf(grid, place, y)]]);
  }
  /** @type {Map<string, number>} */
  const free = new Map();
  /** @param {0 | 1} axis */
  const order = (axis) => {
    for (const [ch, list] of claimsOn(axis)) {
      const n = Number(ch.slice(1));
      const first = ch[0] === "g" ? /** @type {number} */ (place.gapAt[n + 1]) + /** @type {number} */ (room.names[n + 1]) + GAP / 2 + TRACK / 2
        : ch[0] === "b" ? /** @type {number} */ (place.bandAt[n]) + BAND / 2 + TRACK / 2
          : ch[0] === "p" ? /** @type {number} */ (place.roomAt[n]) + TRACK
            : ch === ROOM_ABOVE ? place.aboveAt
              : place.stripAt;
      const ordered = arrange(list), last = /** @type {Claim} */ (ordered.at(-1));
      let apart = 0;
      ordered.forEach((c, i) => {
        if (i > 0 && passForOne(/** @type {Claim} */ (ordered[i - 1]), c)) apart++;
        track.set(`${ch}\u0000${c.part.key}\u0000${c.run}`, first + TRACK * (i + apart));
      });
      // The gap's last place is the same in every round, whatever room it keeps, and so is how
      // far right of it a turn before the next column stands.
      const end = first + TRACK * ((room.claims.get(ch) ?? ordered.length) - 1);
      if (ch[0] === "g" && (turnsBefore.get(n + 1) ?? []).some(([x, y]) => x - end < 2 * TRACK && last.ends.some((e) => e.exact && e.side < 0 && e.at === y))) apart++;
      if (apart) free.set(ch, apart);
    }
  };
  order(0);
  // A party's messages come down to it in the order of where they leave the pool, each where it
  // leaves, or right of the one before and its name where that would stand closer.
  /** @type {Map<string, Part>} */
  const partOf = new Map(ways.map((p) => [p.key, p]));
  room.chains.forEach((chain) => {
    const at = chain.map((e) => ({ ...e, x: valueOf(/** @type {Part} */ (partOf.get(e.key)), e.out, 0, true) })).sort((a, b) => a.x - b.x);
    let x = -Infinity, before = 0;
    for (const e of at) {
      x = Math.max(e.x, x + before);
      before = e.room;
      track.set(trackKeyOf(/** @type {Part} */ (partOf.get(e.key)), e.last, 0), x);
    }
  });
  order(1);
  return { track, free };
}

// The lines and the names: each way with its tracks in place, the data associations, and every
// name at its place.
/** @param {FlowGraph} g @param {ReturnType<typeof gridOf>} grid @param {ReturnType<typeof portsOf>} ports @param {ReturnType<typeof placeOf>} place @param {ReturnType<typeof waysOf>} ways @param {Map<string, number>} track @returns {FlowLayout} */
function linesOf(g, grid, ports, place, ways, track) {
  const { pool, lanes, nodes, refs, parties } = place;
  /** @param {string} key */
  const boxOf = (key) => /** @type {Box & { key: string }} */ (place.box.get(key));
  // Points as a line runs through them, with no point that turns nowhere.
  /** @param {[number, number][]} list @returns {[number, number][]} */
  const tidy = (list) => {
    /** @type {[number, number][]} */
    const points = [];
    for (const p of list) {
      const a = points.at(-2), b = points.at(-1);
      if (b && b[0] === p[0] && b[1] === p[1]) continue;
      if (a && b && ((a[0] === b[0] && b[0] === p[0]) || (a[1] === b[1] && b[1] === p[1]))) points[points.length - 1] = p;
      else points.push(p);
    }
    return points;
  };
  /** @type {Map<string, ReturnType<typeof waysOf>[number]>} */
  const partOf = new Map(ways.map((p) => [p.key, p]));
  // A way with its tracks in place, every turn a point.
  /** @param {string} key @returns {[number, number][]} */
  const pointsOf = (key) => {
    const part = /** @type {ReturnType<typeof waysOf>[number]} */ (partOf.get(key));
    /** @param {number} j @param {0 | 1} axis */
    const value = (j, axis) => {
      const v = part.way[j][axis];
      return typeof v === "object" ? pointOf(grid, place, v) : /** @type {number} */ (track.get(trackKeyOf(part, j, axis)));
    };
    return tidy(part.way.map((_, j) => [value(j, 0), value(j, 1)]));
  };

  /** @type {FlowLayout["lines"]} */
  const lines = [];
  for (const f of g.flows) lines.push({ key: f.key, kind: "flow", from: f.from, to: f.to, back: grid.back.has(f.key), points: pointsOf(f.key) });
  for (const m of g.messages) lines.push({ key: m.key, kind: "message", from: m.from, to: m.to, back: false, points: pointsOf(m.key) });

  // A data association is one straight line between the reference and the step below it, where
  // the ports put it; a use that reads and writes has two side by side, the first in, the second
  // out.
  for (const u of g.uses) {
    const r = /** @type {Box & { key: string }} */ (refs.find((b) => b.use === u.key)), n = boxOf(u.node);
    const at = /** @type {{ lines: number[] }} */ (ports.references.get(u.key)).lines;
    /** @param {number} x @param {boolean} reads @param {string} key */
    const line = (x, reads, key) => lines.push({
      key, kind: "association", from: reads ? r.key : u.node, to: reads ? u.node : r.key, back: false,
      points: reads ? [[n.x + x, r.y + r.h], [n.x + x, n.y]] : [[n.x + x, n.y], [n.x + x, r.y + r.h]],
    });
    if (u.access === "both") {
      line(/** @type {number} */ (at[0]), true, u.key);
      line(/** @type {number} */ (at[1]), false, `${u.key}_out`);
    } else line(/** @type {number} */ (at[0]), u.access === "reads", u.key);
  }

  // Every name at the point it is measured from, offset as the ports decided.
  /** @param {ReturnType<typeof portsOf>["names"][number]} e @returns {[number, number]} */
  const originOf = (e) => {
    if (e.from === "party") {
      const m = /** @type {FlowGraph["messages"][number]} */ (g.messages.find((x) => x.key === e.anchor));
      const k = Math.max(...[m.from, m.to].map((key) => g.parties.findIndex((p) => p.key === key))), b = /** @type {Box} */ (parties[k]);
      const rises = risesOf(g, m), j = lowerOf(g).findIndex((p) => p.key === g.parties[k]?.key);
      const part = /** @type {ReturnType<typeof waysOf>[number]} */ (partOf.get(m.key));
      return [/** @type {number} */ (track.get(trackKeyOf(part, part.way.findIndex(([x]) => x === (rises ? LAST_ABOVE : lastOf(j))), 0))), rises ? b.y + b.h : b.y];
    }
    if (e.from === "reference") {
      const r = /** @type {Box} */ (refs.find((b) => b.use === e.anchor));
      return [r.x, r.y];
    }
    const top = /** @type {number} */ (place.rowTops[slotOf(grid, e.anchor)]), c = colOf(grid, e.anchor), b = boxOf(e.anchor);
    if (e.from === "gap") return [/** @type {number} */ (place.gapAt[c + 1]), top];
    if (e.from === "column") return [/** @type {{ x: number }} */ (place.columns[c]).x, top];
    return [b.x + b.w / 2, top];
  };
  /** @type {FlowLayout["labels"]} */
  const labels = ports.names.map((e) => {
    const [x, y] = originOf(e);
    return { of: e.of, x: x + e.dx, y: y + e.dy, ...e.size };
  });

  return { width: place.width, height: place.bottom + MARGIN, pool, lanes, nodes, refs, parties, lines, labels };
}

// Two lines run along each other where a stretch of one lies on a stretch of the other, beyond
// the run they share from a node both leave, or both reach, up to where they part. Each such pair
// of lines but associations, by their keys.
/** @param {FlowLayout["lines"]} lines @returns {[string, string][]} */
function alongOf(lines) {
  /** @typedef {[number, number]} Point */
  /** @param {Point[]} points @returns {[Point, Point][]} */
  const segments = (points) => points.slice(1).map((p, i) => [/** @type {Point} */ (points[i]), p]);
  /** @param {[Point, Point]} s */
  const span = ([[x1, y1], [x2, y2]]) => (y1 === y2 ? { flat: true, at: y1, lo: Math.min(x1, x2), hi: Math.max(x1, x2) } : { flat: false, at: x1, lo: Math.min(y1, y2), hi: Math.max(y1, y2) });
  /** @param {[Point, Point]} s @param {[Point, Point]} t */
  const onEachOther = (s, t) => { const a = span(s), b = span(t); return a.flat === b.flat && a.at === b.at && Math.min(a.hi, b.hi) > Math.max(a.lo, b.lo); };
  /** @param {Point} p @param {Point} q */
  const same = (p, q) => p[0] === q[0] && p[1] === q[1];
  /** @param {Point} from @param {Point} to */
  const towards = (from, to) => `${Math.sign(to[0] - from[0])},${Math.sign(to[1] - from[1])}`;
  /** @param {Point} from @param {Point} to */
  const reach = (from, to) => Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1]);
  // Two ways from one point, each without the run they share from it up to where they part.
  /** @param {Point[]} p @param {Point[]} q @returns {[Point[], Point[]]} */
  const parted = (p, q) => {
    let i = 1;
    while (i < p.length && i < q.length && same(/** @type {Point} */ (p[i]), /** @type {Point} */ (q[i]))) i++;
    let cut = /** @type {Point} */ (p[i - 1]);
    const a = p[i], b = q[i];
    if (a && b && towards(cut, a) === towards(cut, b)) cut = reach(cut, a) <= reach(cut, b) ? a : b;
    return [[cut, ...p.slice(i)], [cut, ...q.slice(i)]];
  };
  const solid = lines.filter((x) => x.kind !== "association");
  /** @type {[string, string][]} */
  const pairs = [];
  solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => {
    let [p, q] = [a.points, b.points];
    if (a.from === b.from && p[0] && q[0] && same(p[0], q[0])) [p, q] = parted(p, q);
    const pEnd = p.at(-1), qEnd = q.at(-1);
    if (a.to === b.to && pEnd && qEnd && same(pEnd, qEnd)) {
      const [rp, rq] = parted([...p].reverse(), [...q].reverse());
      [p, q] = [rp.reverse(), rq.reverse()];
    }
    if (segments(p).some((s) => segments(q).some((t) => onEachOther(s, t)))) pairs.push([a.key, b.key]);
  }));
  return pairs;
}

// The file names its own namespace once, here, and no version of what wrote it.
const TARGET_NAMESPACE = "https://companygraph.io/flow";
// The standard's own namespaces and no vendor's: a consumer that wants colors or attributes of
// its own adds them when it draws.
/** @type {[string, string | number | null][]} */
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
// Text and attribute values for XML: what XML 1.0 forbids in a document is left out, and the five
// characters it reserves are escaped; nothing else in a name is changed.
/** @param {string} text */
const escape = (text) => text.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
// One element as lines, what it holds indented a step below it; an attribute whose value is null
// is left out.
/** @param {string} tag @param {[string, string | number | null][]} attributes @param {string[]} [body] @returns {string[]} */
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
    const called = n.element === "call-activity" && n.calls !== null ? processOf(flowKeyOf(n.calls)) : null;
    return xml(tag, [["id", n.key], ["name", n.name], ["calledElement", called]], [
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
  /** @param {string} of @param {{ x: number, y: number, w: number, h: number }} box @param {[string, string | number | null][]} more */
  const shape = (of, box, more) => xml("bpmndi:BPMNShape", [["id", `${of}_di`], ["bpmnElement", of], ...more], [...bounds(box), ...label(of)]);
  /** @param {string} nodeKey @returns {[string, string | number | null][]} */
  const look = (nodeKey) => {
    const el = g.nodes.find((n) => n.key === nodeKey)?.element;
    return el === "exclusive-gateway" ? [["isMarkerVisible", "true"]] : el === "sub-process" || el === "call-activity" ? [["isExpanded", "false"]] : [];
  };
  /** @type {[string, string | number | null][]} */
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
