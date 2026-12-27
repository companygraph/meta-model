# A system names its seats Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A system page names each seat held for that system and who holds it in a `## Seats` table, blank while nobody does, and the fields `owner` and `operator` are gone.

**Architecture:** The change is schema text. The checker already reads a declared join and refuses a field no schema declares, the parser reads an edge with a qualifier, so nothing under `lib/`, `bin/` or `types/` changes. Tests hold the behavior through the real schema and through the example.

**Tech Stack:** Markdown schemas, Node ESM, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-27-a-system-names-its-seats-design.md`

## Global Constraints

- The section is `## Seats`, optional; its columns are `Seat` (Yes, `ref → seat`) and `Held by` (No, `qualifier → profile`), and the `Held by` description opens with `` `seats` lists `Seat`. `` word for word, since that opening is what declares the join.
- `owner` and `operator` leave the system schema, with no alias and no migration in `upgrade`. The same names on core's types, on a process or a risk, do not change.
- The confidential instance is never named, nor a person or role of it, in any file, commit or pull request; the three public ones may be.
- Text is en-US, and no README sentence writes a count that moves.
- Commits: `--author "Implementer <implementer@companygraph.io>"`, trailers `Process: Delivery`, `Phase: Implement`, `Track: Code`, then `Co-Authored-By`; messages in the git register of `conventions/WRITING.md`, ending `Verified: …`.
- Work stays on the branch `a-system-names-its-seats` in its worktree. Merging, releasing and re-pinning an instance each wait for the owner's word.

## Review Focus

- A page still carrying `owner` or `operator`: refused, naming the field, never read as a system without an owner. Test in Task 1.
- A person named who does not hold the seat on their profile: refused, naming both pages. Test in Task 1.
- A seat two people hold: both rows stand and neither holder is lost. Test in Task 1.
- A misspelled person: refused under R4, not read as an open seat. Test in Task 1.
- An open seat read by a consumer: the edge is there with an empty holder, and the picture draws the seat. Test in Task 1.

---

### Task 1: The table takes the place of the two fields

**Files:**

- Modify: `packs/landscape/system-schema.md` (Frontmatter, Sections, Purpose, Writing rules)
- Modify: `packs/landscape/README.md` (“A system names its kind…” paragraph; “Where it departs from its sources”)
- Modify: `example/model/systems/billing-service.md`, `example/model/systems/beacon-cluster.md`
- Test: `verify/landscape.test.mjs`, `verify/diagram.test.mjs`

**Interfaces:**

- Consumes: nothing.
- Produces: the section `## Seats` with the columns `Seat` and `Held by`, and the edge `Seats.Seat` from a system to a seat with the attribute `Held by`, a profile's id or an empty string.

- [ ] **Step 1: Install.** Run `npm ci` in the worktree, which has no `node_modules`. Expected: exit 0.

- [ ] **Step 2: Give the test's instance a profile schema and two people.** In `verify/landscape.test.mjs`, before `const PACKS`:

```js
// Core's profile, cut down to the field the `Held by` join reads.
const PROFILE = [...head("profile", "model/profiles/<profile>/<profile>.md"), "## Frontmatter", "",
  "| Field | Required | Type | Description |", "| --- | --- | --- | --- |", "| `seats` | No | array of ref → seat | The seats this profile holds |", "",
  "## Sections", "", "| Section | Required | Description |", "| --- | --- | --- |", ""].join("\n");
```

Before `const tree`:

```js
const person = (name, ...held) => `---\n${list("seats", held)}---\n\n${page(name, "Works in the store.")}`;
const seats = (rows) => `\n## Seats\n\n| Seat | Held by |\n| --- | --- |\n${rows.map((r) => `| ${r.join(" | ")} |`).join("\n")}\n`;
const seated = (...rows) => tree((m) => m.set(`${S}/payment-terminal.md`, m.get(`${S}/payment-terminal.md`) + seats(rows)));
```

In the map of `tree`, before the `data-processor` schema and before `tillpay.md`:

```js
  ["meta/core/profile-schema.md", PROFILE],
```

```js
  ["model/profiles/ada-lind/ada-lind.md", person("Ada Lind", "Store Manager", "IT Operations")],
  ["model/profiles/ben-osei/ben-osei.md", person("Ben Osei", "Store Manager")],
```

In the `system` helper, drop `owner` and `operator` from the parameters and from the lines it writes, and drop both from every page in the map that passes them. The test on a copy of a copy edits `"owner: Store Manager"` on `billing-service.md`; it edits `"lifecycle: active"` to `"lifecycle: active\ninstance-of: Billing service"` instead.

The profile schema has to be there: without it `Held by` names a type with no schema, and every test in the file fails under R9.

- [ ] **Step 3: Write the tests**, at the end of the same file:

```js
test("a system names a held seat, an open one and one two people hold", () => {
  assert.deepEqual(failures(seated(["Store Manager", "Ada Lind"], ["Store Manager", "Ben Osei"], ["IT Operations", ""])), []);
});

test("a holder whose profile does not list the seat fails the join", () => {
  const f = failures(seated(["IT Operations", "Ben Osei"]));
  assert.equal(f.length, 1, f.join("\n"));
  assert.match(f[0], /payment-terminal\.md: a row of "## Seats" under "IT Operations" names `Held by` "Ben Osei", and .*ben-osei\.md does not list "IT Operations" in `seats`.*\(R16\)/);
});

test("a seat or a holder with no page is R4's", () => {
  for (const [row, name] of [[["Data Steward", ""], "Data Steward"], [["Store Manager", "Nobody"], "Nobody"]]) {
    const f = failures(seated(row));
    assert.equal(f.length, 1, f.join("\n"));
    assert.match(f[0], new RegExp(`payment-terminal\\.md.*"${name}".*\\(R4\\)`));
  }
});

test("a row with a holder and no seat fails as required", () => {
  const f = failures(seated(["", "Ada Lind"]));
  assert.equal(f.length, 1, f.join("\n"));
  assert.match(f[0], /payment-terminal\.md: a "## Seats" row has no Seat/);
});

test("a system still carrying `owner` or `operator` is refused by the field's name", () => {
  for (const field of ["owner", "operator"]) {
    const f = failures(tree(edit(`${S}/payment-terminal.md`, "lifecycle: active", `lifecycle: active\n${field}: Store Manager`)));
    assert.equal(f.length, 1, f.join("\n"));
    assert.match(f[0], new RegExp(`payment-terminal\\.md: frontmatter field \`${field}\` is not declared by the system schema`));
  }
});
```

- [ ] **Step 4: See them fail.** Run `node --test verify/landscape.test.mjs`. Expected: the new tests on a refused row and on a leftover field fail, because the schema declares no such table and still declares the fields; every test that was there passes.

- [ ] **Step 5: Write the schema.** In `packs/landscape/system-schema.md`, delete the Frontmatter rows of `owner` and `operator`. In the Sections table after the `## Holds` row:

```markdown
| `## Seats` | No | Table. One row per seat held for this system and who holds it; its columns are declared below. |
```

After the columns of `## Holds`:

```markdown
`## Seats` is a table with these columns:

| Column | Required | Type | Description |
| --- | --- | --- | --- |
| `Seat` | Yes | ref → seat | The seat held for this system, by its canonical name |
| `Held by` | No | qualifier → profile | `seats` lists `Seat`. Who holds the seat for this system, by the profile's canonical name. Blank while nobody does. |
```

At the end of the Purpose paragraph:

```markdown
Which seats a company holds for a system is its own to say: each is a page in `seats/`, and `## Seats` names the ones held for this system, with who holds each or nobody yet.
```

In the writing rules, after the last rule on `## Connects to` and before the first on `instance-of`:

```markdown
- `## Seats` has a row for each seat that answers for this system, whatever the company calls it.
  Whether the seat is accountable for the system or runs it is said on the seat's page, and a
  company that tells the two apart writes two seats.
- A seat several people hold has a row for each, and a pair is written once. `Held by` is blank only
  where nobody holds the seat; why it is open, who will name its holder and who stands in meanwhile
  is a question's page, not a cell.
- A copy writes a `## Seats` row only for a seat that differs there, as who runs it may; the rest is
  the software page's.
```

In the first writing rule on `instance-of`, “its kind, its owner, what it holds” becomes “its kind, its seats, what it holds”, and “its platform, its operator, its environment” becomes “its platform, its environment, the seats that differ there”, the lines wrapped again.

- [ ] **Step 6: Write the README.** In `packs/landscape/README.md`, in the paragraph that opens “A system names its kind”, delete “is owned by one seat and run by another, ” from the sentence it stands in, and add after that sentence:

```markdown
Who answers for it is a row of its `## Seats` for each seat, in the company's own words, with who holds it there, blank while nobody does.
```

Under “Where it departs from its sources”, “a copy has connections, an operator and an owner of its own that an artifact does not carry” becomes “a copy has connections and seats of its own that an artifact does not carry”.

At the end of the list under “Where it departs from its sources”:

```markdown
- Seats and who holds them stay in the model: the mapping has no row for `## Seats`, so an exchange with an architecture tool carries none of them.
```

- [ ] **Step 7: Write the example.** On `billing-service.md` delete `owner: Backend Engineer`, on `beacon-cluster.md` delete `operator: Backend Engineer`, and end each page with:

```markdown
## Seats

| Seat | Held by |
| --- | --- |
| Backend Engineer | Mira Halvorsen |
```

`billing-service.md` alone has a second row, `| Reviewer | |`. The example moves in this task because `npm run verify` fails on it the moment the fields go.

- [ ] **Step 8: Hold the edges**, at the end of `verify/diagram.test.mjs`. The type is passed for a seat because a job in the example shares the name Backend Engineer:

```js
test("a system's seats are edges that keep their holder, and an open seat is drawn with none", () => {
  const s = exampleSource();
  const id = (name, type) => s.entities.find((e) => e.name === name && (!type || e.type === type)).id;
  const edges = s.edges.filter((e) => e.from === id("Billing service") && e.via === "Seats.Seat").map((e) => [e.to, e.attrs["Held by"]]);
  assert.deepEqual(new Map(edges), new Map([[id("Backend Engineer", "seat"), id("Mira Halvorsen")], [id("Reviewer", "seat"), ""]]));
  assert.match(draw(s, { shape: "neighborhood", id: id("Billing service") }).mermaid, /"Seats\.Seat"\| n\d+/);
});
```

- [ ] **Step 9: See them pass.** Run side by side `node --test verify/landscape.test.mjs verify/diagram.test.mjs`, `npm run verify`, `sh conventions/conventions-format` and `sh conventions/conventions-check`. Expected: no failing test, and exit 0 from each.

- [ ] **Step 10: Commit** the six files, subject “A system names its seats in place of an owner and an operator”.

### Task 2: The whole suite, and the instances tried against it

**Files:** none changed; a failure found here is fixed in a commit of its own.

**Interfaces:**

- Consumes: the branch as Task 1 leaves it.
- Produces: the facts the pull request and the release notes state.

- [ ] **Step 1: Run everything.** `npm run typecheck`, `npm run build:check`, `npm run verify` and every `test:*` script of `package.json`, five at a time side by side, each writing its own output file and exit code. Expected: exit 0 from every one, `test:flow` included.

- [ ] **Step 2: Try the public instances.** Into the scratchpad, clone companygraph, robertblust and guestgraph mental-model at their main commits, side by side, run this checkout's `companygraph upgrade` in each and then `check`. Expected: `check` fails on every system page that carries `owner`, each named, and on nothing else. In each clone turn the field into the row `| Owner | <the profile that lists Owner> |` and run `check` again. Expected: it passes. The clones are read and tried only; nothing is pushed.

- [ ] **Step 3: Open the pull request**, when the owner has said to push: the description is the commit body reread for a reviewer, says what breaks and how a page is rewritten, and gives what Step 2 found. Report the checks and stop.

## After the merge, each on the owner's word

1. A release, core and the packs' manifests moving with it as releases here do. Before 1.0 a breaking one moves the minor, and its notes carry what breaks and how to take it: a system's `owner` and `operator` become rows of `## Seats`, each with its holder.
2. companygraph, robertblust and guestgraph mental-model take it, each in a pull request of its own with the rows of Task 2, Step 2.
3. An instance with several people takes it once its owner has said which seat each old value becomes and who holds it. It writes a seat page per role and a profile per person, lists the seats on those profiles, and moves whatever its own tools read from the two fields to the table.
