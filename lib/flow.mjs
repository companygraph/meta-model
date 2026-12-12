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
