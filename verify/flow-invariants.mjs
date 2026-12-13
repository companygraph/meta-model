// verify/flow-invariants.mjs
// What every layout of a flow must hold, as one function the layout's, the lines' and the file's
// tests share: one sentence for each invariant broken, none when all hold: the shapes, then the
// lines and the labels.
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const whole = (b) => [b.x, b.y, b.w, b.h].every(Number.isInteger) && b.w > 0 && b.h > 0;
const segments = (points) => points.slice(1).map((p, i) => [points[i], p]);
const enters = ([[x1, y1], [x2, y2]], b) => Math.max(x1, x2) > b.x && Math.min(x1, x2) < b.x + b.w && Math.max(y1, y2) > b.y && Math.min(y1, y2) < b.y + b.h;
const span = ([[x1, y1], [x2, y2]]) => (y1 === y2 ? { at: y1, lo: Math.min(x1, x2), hi: Math.max(x1, x2), flat: true } : { at: x1, lo: Math.min(y1, y2), hi: Math.max(y1, y2), flat: false });
const along = (s, t) => { const a = span(s), b = span(t); return a.flat === b.flat && a.at === b.at && Math.min(a.hi, b.hi) > Math.max(a.lo, b.lo); };
const same = (p, q) => p[0] === q[0] && p[1] === q[1];
const onBorder = ([x, y], b) => ((x === b.x || x === b.x + b.w) && y >= b.y && y <= b.y + b.h) || ((y === b.y || y === b.y + b.h) && x >= b.x && x <= b.x + b.w);
const towards = (from, to) => [Math.sign(to[0] - from[0]), Math.sign(to[1] - from[1])].join();
const reach = (from, to) => Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1]);
// Two ways that start at one point, each without the run they share from it up to where they part.
const parted = (p, q) => {
  let i = 1;
  while (i < p.length && i < q.length && same(p[i], q[i])) i++;
  let cut = p[i - 1];
  const a = p[i], b = q[i];
  if (a && b && towards(cut, a) === towards(cut, b)) cut = reach(cut, a) <= reach(cut, b) ? a : b;
  return [[cut, ...p.slice(i)], [cut, ...q.slice(i)]];
};

export function violationsOf(g, l) {
  const out = [];
  const shapes = [...l.nodes, ...l.refs, ...l.parties];
  for (const s of [l.pool, ...l.lanes, ...shapes]) if (!whole(s)) out.push(`${s.key} has no whole, positive box`);
  shapes.forEach((a, i) => shapes.slice(i + 1).forEach((b) => { if (overlap(a, b)) out.push(`${a.key} and ${b.key} overlap`); }));
  for (const key of g.nodes.map((n) => n.key)) if (!l.nodes.some((n) => n.key === key)) out.push(`${key} has no shape`);
  for (const u of g.uses) if (!l.refs.some((r) => r.use === u.key)) out.push(`${u.key} has no data reference`);
  for (const p of g.parties) if (!l.parties.some((b) => b.key === p.key)) out.push(`${p.key} has no pool`);
  for (const n of l.nodes) {
    const lane = g.nodes.find((x) => x.key === n.key).lane;
    const home = lane ? l.lanes.find((b) => b.key === lane) : l.pool;
    if (!within(n, home)) out.push(`${n.key} lies outside ${home.key}`);
    // A node keeps a gap to its lane's border, or the pool's, on every side.
    else if (n.x === home.x || n.y === home.y || n.x + n.w === home.x + home.w || n.y + n.h === home.y + home.h) out.push(`${n.key} touches the border of ${home.key}`);
  }
  for (const r of l.refs) if (!within(r, l.pool)) out.push(`${r.key} lies outside the pool`);
  // A data reference stands above its step and over it, so its line runs straight down into it.
  for (const r of l.refs) {
    const step = l.nodes.find((n) => n.key === g.uses.find((u) => u.key === r.use)?.node);
    if (step && !(r.y + r.h <= step.y && r.x < step.x + step.w && step.x < r.x + r.w)) out.push(`${r.key} does not stand over its step`);
  }
  const bands = [...l.lanes].sort((a, b) => a.y - b.y);
  if (bands.length) {
    if (bands[0].y !== l.pool.y || bands.at(-1).y + bands.at(-1).h !== l.pool.y + l.pool.h) out.push("the lanes do not fill the pool");
    bands.slice(1).forEach((b, i) => { if (b.y !== bands[i].y + bands[i].h) out.push(`${b.key} does not follow ${bands[i].key}`); });
    if (bands.map((b) => b.key).join() !== g.lanes.map((x) => x.key).join()) out.push("the lanes are out of order");
  }
  // A party lies above or below the pool; that it overlaps no other shape is held with the shapes.
  for (const p of l.parties) if (p.y + p.h > l.pool.y && p.y < l.pool.y + l.pool.h) out.push(`${p.key} lies neither above nor below the pool`);
  // A use that reads and writes has a second line, its key with `_out` appended.
  for (const key of [...g.flows.map((f) => f.key), ...g.messages.map((m) => m.key), ...g.uses.map((u) => u.key),
    ...g.uses.filter((u) => u.access === "both").map((u) => `${u.key}_out`)])
    if (!l.lines.some((x) => x.key === key)) out.push(`${key} has no line`);
  // A line starts and ends on the border of its ends: a node's, a reference's or the pool's, and
  // for another party the edge of its pool that faces the flow's pool.
  const boxes = new Map([[l.pool.key, l.pool], ...shapes.map((b) => [b.key, b])]);
  const party = new Set(l.parties.map((b) => b.key));
  const touches = ([x, y], key) => {
    const b = boxes.get(key);
    return Boolean(b) && (party.has(key) ? y === (b.y < l.pool.y ? b.y + b.h : b.y) && x >= b.x && x <= b.x + b.w : onBorder([x, y], b));
  };
  const drawing = ([x, y]) => x >= 0 && y >= 0 && x <= l.width && y <= l.height;
  for (const line of l.lines) {
    if (line.points.length < 2) out.push(`${line.key} has no way`);
    else {
      if (!touches(line.points[0], line.from)) out.push(`${line.key} starts off the border of ${line.from}`);
      if (!touches(line.points.at(-1), line.to)) out.push(`${line.key} ends off the border of ${line.to}`);
    }
    if (!line.points.every(drawing)) out.push(`${line.key} leaves the drawing`);
    for (const s of segments(line.points)) {
      if (s[0][0] !== s[1][0] && s[0][1] !== s[1][1]) out.push(`${line.key} runs at a slant`);
      for (const b of shapes) if (enters(s, b)) out.push(`${line.key} enters ${b.key}`);
    }
    // A sequence flow that closes no circle ends right of where it starts, or straight above or
    // below it as one vertical stretch.
    if (line.kind === "flow" && !line.back && line.points.at(-1)[0] < line.points[0][0]) out.push(`${line.key} ends left of where it starts`);
    else if (line.kind === "flow" && !line.back && line.points.at(-1)[0] === line.points[0][0] && line.points.length !== 2) out.push(`${line.key} ends above or below where it starts but is not one vertical stretch`);
  }
  const solid = l.lines.filter((x) => x.kind !== "association");
  // Two lines that leave one node or reach one node may share the run that touches it, from that
  // end up to where they first part, and nothing more.
  solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => {
    let [p, q] = [a.points, b.points];
    if (a.from === b.from && same(p[0], q[0])) [p, q] = parted(p, q);
    if (a.to === b.to && same(p.at(-1), q.at(-1))) [p, q] = parted([...p].reverse(), [...q].reverse()).map((r) => r.reverse());
    if (segments(p).some((s) => segments(q).some((t) => along(s, t)))) out.push(`${a.key} and ${b.key} run along each other`);
  }));
  // Two stretches of two lines on one straight line are read as one line where their facing ends
  // stand less than two tracks (twenty pixels) apart; stretches that overlap run along each other,
  // which the sentence above holds.
  const facing = (s, t) => { const a = span(s), b = span(t), apart = Math.max(a.lo, b.lo) - Math.min(a.hi, b.hi); return a.flat === b.flat && a.at === b.at && apart >= 0 && apart < 20; };
  solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => {
    if (segments(a.points).some((s) => segments(b.points).some((t) => facing(s, t)))) out.push(`${a.key} and ${b.key} have stretches on one straight line less than two tracks apart`);
  }));
  // A message and a data association never run along each other, and where both end on one side
  // of a node they end a track (ten pixels) apart or more, as two parallel lines stand.
  const nodeKeys = new Set(l.nodes.map((n) => n.key));
  const endsOf = (line) => [[line.from, line.points[0]], [line.to, line.points.at(-1)]].filter(([k]) => nodeKeys.has(k));
  for (const m of l.lines.filter((x) => x.kind === "message")) for (const a of l.lines.filter((x) => x.kind === "association")) {
    if (segments(m.points).some((s) => segments(a.points).some((t) => along(s, t)))) out.push(`${m.key} and ${a.key} run along each other`);
    for (const [k, p] of endsOf(m)) for (const [j, q] of endsOf(a))
      if (k === j && p[1] === q[1] && Math.abs(p[0] - q[0]) < 10) out.push(`${m.key} and ${a.key} end less than a track apart on ${k}`);
  }
  for (const label of l.labels) for (const b of shapes) if (b.key !== label.of && overlap(label, b)) out.push(`the label of ${label.of} overlaps ${b.key}`);
  // A data reference's name stands over its own reference: the two boxes overlap across.
  for (const r of l.refs) for (const label of l.labels.filter((x) => x.of === r.key))
    if (!(label.x < r.x + r.w && r.x < label.x + label.w)) out.push(`the label of ${r.key} does not stand over it`);
  // A node's name lies inside the node's lane, or inside the pool where the flow has no lanes.
  for (const label of l.labels) {
    const lane = g.nodes.find((x) => x.key === label.of)?.lane;
    const home = lane === undefined ? null : lane ? l.lanes.find((b) => b.key === lane) : l.pool;
    if (home && !within(label, home)) out.push(`the label of ${label.of} lies outside ${home.key}`);
  }
  for (const label of l.labels) if (!drawing([label.x, label.y]) || !drawing([label.x + label.w, label.y + label.h])) out.push(`the label of ${label.of} leaves the drawing`);
  l.labels.forEach((a, i) => l.labels.slice(i + 1).forEach((b) => { if (overlap(a, b)) out.push(`the labels of ${a.of} and ${b.of} overlap`); }));
  for (const line of l.lines) for (const label of l.labels)
    if (segments(line.points).some((s) => enters(s, label))) out.push(`${line.key} runs through the label of ${label.of}`);
  return out;
}
