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
  }
  for (const r of l.refs) if (!within(r, l.pool)) out.push(`${r.key} lies outside the pool`);
  const bands = [...l.lanes].sort((a, b) => a.y - b.y);
  if (bands.length) {
    if (bands[0].y !== l.pool.y || bands.at(-1).y + bands.at(-1).h !== l.pool.y + l.pool.h) out.push("the lanes do not fill the pool");
    bands.slice(1).forEach((b, i) => { if (b.y !== bands[i].y + bands[i].h) out.push(`${b.key} does not follow ${bands[i].key}`); });
    if (bands.map((b) => b.key).join() !== g.lanes.map((x) => x.key).join()) out.push("the lanes are out of order");
  }
  for (const p of l.parties) if (p.y < l.pool.y + l.pool.h) out.push(`${p.key} is not below the pool`);
  // A use that reads and writes has a second line, its key with `_out` appended.
  for (const key of [...g.flows.map((f) => f.key), ...g.messages.map((m) => m.key), ...g.uses.map((u) => u.key),
    ...g.uses.filter((u) => u.access === "both").map((u) => `${u.key}_out`)])
    if (!l.lines.some((x) => x.key === key)) out.push(`${key} has no line`);
  for (const line of l.lines) {
    if (line.points.length < 2) out.push(`${line.key} has no way`);
    for (const s of segments(line.points)) {
      if (s[0][0] !== s[1][0] && s[0][1] !== s[1][1]) out.push(`${line.key} runs at a slant`);
      for (const b of shapes) if (enters(s, b)) out.push(`${line.key} enters ${b.key}`);
    }
    if (line.kind === "flow" && !line.back && line.points.at(-1)[0] <= line.points[0][0]) out.push(`${line.key} does not run to the right`);
  }
  const solid = l.lines.filter((x) => x.kind !== "association");
  // Two lines that leave one node or reach one node may share the stub that touches it.
  solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => {
    if (a.from === b.from || a.to === b.to) return;
    if (segments(a.points).some((s) => segments(b.points).some((t) => along(s, t)))) out.push(`${a.key} and ${b.key} run along each other`);
  }));
  for (const label of l.labels) for (const b of shapes) if (b.key !== label.of && overlap(label, b)) out.push(`the label of ${label.of} overlaps ${b.key}`);
  return out;
}
