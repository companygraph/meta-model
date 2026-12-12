// verify/flow-invariants.mjs
// What every layout of a flow must hold, as one function the layout's, the lines' and the file's
// tests share: one sentence for each invariant broken, none when all hold. The shapes come
// first; the lines and the labels join them when the layout draws them.
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const within = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const whole = (b) => [b.x, b.y, b.w, b.h].every(Number.isInteger) && b.w > 0 && b.h > 0;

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
  return out;
}
