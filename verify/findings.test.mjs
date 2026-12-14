// verify/findings.test.mjs
// Each case breaks one thing in the example and pins the failure lines it raises, golden from
// main before findings existed, so `failures` is held byte for byte. The same case then asserts
// the finding each line is: its path, its check, its rule, its scope, its message, whether it is
// bare and which other pages take part. A case writes only what differs from the default, which
// is the line's own path, the check's rule and the scope SCOPE gives the check; every override of
// the spec's Appendix A is a case of its own.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { instanceChecks } from "../lib/checks.mjs";
import { examplePacks } from "./example.mjs";
import { tree, graphTree, edit, put, drop, dropUnder, run, runGraph, goldenOf, undeclaredScopes, TODAY } from "./findings-fixture.mjs";

const BR = "model/features/billing-run.md";
const DEC = "model/decisions/2022-billing-leaves-the-monolith.md";
const EXP = "model/profiles/mira-halvorsen/experiences/2022-beacon-systems.md";
const ENG = "model/groups/engineering.md";
const KPI = "model/kpis/change-lead-time.md";
const Q = "model/questions/does-beacon-systems-publish-its-revenue.md";
const MIRA = "model/profiles/mira-halvorsen/mira-halvorsen.md";
const DELIVERY = "model/processes/delivery/delivery.md";
const SPECIFY = "model/processes/delivery/phases/specify.md";
const BUILD = "model/processes/delivery/phases/build.md";
const RELEASE = "model/processes/delivery/phases/release.md";
const UC = "model/use-cases/download-an-invoice.md";
const CONTROL = "model/controls/main-requires-a-review.md";
const RULE = "model/rules/a-change-is-reviewed-before-it-ships.md";
const copy = (from, to, ...changes) => (m) => {
  let text = m.get(from);
  for (const [a, b] of changes) {
    if (!text.includes(a)) throw new Error(`${from} holds no ${JSON.stringify(a)}`);
    text = text.replace(a, b);
  }
  return m.set(to, text);
};
const FRESH = "01a0dd35-9358-7f34-b9f9-000000000001";
const AI = "model/profiles/ai-agent/ai-agent.md";
// The few header bytes imageInfoOf reads: a PNG's signature and IHDR, a JPEG's first frame.
const png = (w, h, size = 24) => {
  const b = new Uint8Array(size);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(b.buffer).setUint32(16, w);
  new DataView(b.buffer).setUint32(20, h);
  return b;
};
const FLOW = "model/flows/build-a-change";
const RTC = `${FLOW}/steps/review-the-change.md`;
const CHR = `${FLOW}/steps/change-handed-to-release.md`;
const SA = `${FLOW}/steps/specification-approved.md`;
const BAC = `${FLOW}/build-a-change.md`;
const MAILER = "model/systems/invoice-mailer.md";
const BILLING = "model/systems/billing-service.md";
const FIND = "model/use-cases/find-an-invoice.md";
const TEAM = "model/groups/billing-run-team.md";
const TASK = "model/bounded-contexts/tasks/concept-designs/task.md";
const jpeg = (w, h) => new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 0, 0, 0]);
const FRESH2 = "01a0dd35-9358-7f34-b9f9-000000000002";
const DEC_ID = "01a0dd35-9358-7f34-b9f9-9c998df35ff1";
const GS = "packs/organization/group-schema.md";
const SYS = "packs/landscape/system-schema.md";
const PS = "core/profile-schema.md";
const DS = "core/decision-schema.md";
const PRODUCT = "model/groups/product.md";

const CASES = [
  { check: "references resolve", changes: [edit(BR, "  - Contract\n", "  - Contrakt\n")],
    failures: ['model/features/billing-run.md: `concepts` is declared `array of ref → concept` and says "Contrakt", which names no entity in model/; a declared reference must resolve (R4)'] },
  { check: "an entity names another by its canonical name, never by a link to its file", changes: [edit(BR, "It ends when", "See [Invoice](../concepts/invoice.md). It ends when")],
    failures: ['model/features/billing-run.md: links "Invoice" to ../concepts/invoice.md, a path into model/; an entity names another by its canonical name and never by where its file lies (R3), so write the name, and leave making it a link to whatever shows the model'] },
  { check: "frontmatter fields are declared", changes: [edit(BR, "source: Local\n", "source: Local\ncolour: red\n")],
    failures: ["model/features/billing-run.md: frontmatter field `colour` is not declared by the feature schema"] },
  { check: "a frontmatter key appears once", changes: [edit(BR, "source: Local\n", "source: Local\nsource: Local\n")],
    failures: ["model/features/billing-run.md: frontmatter field `source` is written twice; a key appears once (R15)"] },
  { check: "list fields are block sequences", changes: [edit(BR, "concepts:\n  - Billing period\n  - Contract\n  - Invoice\n", "concepts: [Billing period, Contract, Invoice]\n")],
    failures: ["model/features/billing-run.md: `concepts` is a flow sequence; R11 wants one entry per line"] },
  { check: "required frontmatter fields are present", changes: [edit(BR, "source: Local\n", "")],
    failures: ["model/features/billing-run.md: no `source`, which feature-schema.md requires"] },
  { check: "every entity carries an id in the declared format, and no two share one", changes: [edit(BR, "id: 01a0c25c-19f8-7b2b-81c4-d2dd9f850e9c\n", "")],
    failures: ["model/features/billing-run.md: no `id`, which R18 gives every page — `companygraph id` prints a fresh one"] },
  { check: "required sections are present", changes: [edit(BR, "## Description", "## Describing")],
    failures: ["model/features/billing-run.md: no `## Description`, which feature-schema.md requires"] },
  { check: "filenames derive, or take the form their schema states", changes: [edit(Q, "# Does Beacon Systems publish its revenue?", "# Does Beacon Systems publish its numbers?")],
    failures: ['model/questions/does-beacon-systems-publish-its-revenue.md: derives to "does-beacon-systems-publish-its-numbers.md" from its H1 "Does Beacon Systems publish its numbers?"'] },
  { check: "a name is unique within its type, or within its owner", name: "two of a type",
    changes: [copy(DEC, "model/decisions/2023-billing-leaves-the-monolith.md", ["01a0dd35-9358-7f34-b9f9-9c998df35ff1", FRESH], ["decided: 2022-01", "decided: 2023-01"])],
    failures: ['two decision files share the canonical name "Billing leaves the monolith": model/decisions/2022-billing-leaves-the-monolith.md and model/decisions/2023-billing-leaves-the-monolith.md; two entities of one type may not share a name (R2)'] },
  { check: "a name is unique within its type, or within its owner", name: "two within an owner",
    changes: [copy(EXP, "model/profiles/mira-halvorsen/experiences/2022-beacon-systems-again.md", ["01a02f53-2408-7b1e-bad3-c39aa223228c", FRESH])],
    failures: ['model/profiles/mira-halvorsen/experiences/2022-beacon-systems.md: shares the name "Splitting the billing domain" with model/profiles/mira-halvorsen/experiences/2022-beacon-systems-again.md; a name of an owned type is unique within its owner, model/profiles/mira-halvorsen (R2)'] },
  { check: "every entity carries an id in the declared format, and no two share one", name: "quoted", changes: [edit(BR, "id: 01a0c25c-19f8-7b2b-81c4-d2dd9f850e9c", 'id: "01a0c25c-19f8-7b2b-81c4-d2dd9f850e9c"')],
    failures: ['model/features/billing-run.md: `id` is written in quotes, "01a0c25c-19f8-7b2b-81c4-d2dd9f850e9c"; an id is written bare, since the id tools read it as written and would hold its quotes (R18)'] },
  { check: "every entity carries an id in the declared format, and no two share one", name: "wrong format", changes: [edit(BR, "id: 01a0c25c-19f8-7b2b-81c4-d2dd9f850e9c", "id: billing-run")],
    failures: ['model/features/billing-run.md: `id` is "billing-run", which is not the uuidv7 model/identifier.md declares (R18)'] },
  { check: "every entity carries an id in the declared format, and no two share one", name: "shared", changes: [edit(BR, "id: 01a0c25c-19f8-7b2b-81c4-d2dd9f850e9c", "id: 01a0dd35-9358-7f34-b9f9-9c998df35ff1")],
    failures: ['model/features/billing-run.md: `id` "01a0dd35-9358-7f34-b9f9-9c998df35ff1" is shared with model/decisions/2022-billing-leaves-the-monolith.md; an id is unique within the instance, and a page copied to start another keeps the id of the page it was copied from — give whichever page is not yet on the default branch a fresh one with `companygraph id` (R18)'] },
  { check: "every schema carries an id, and no two share one", name: "none", changes: [edit("core/value-schema.md", "id: 01a02f39-6248-779b-b3d9-aed29f14e367\n", "")],
    failures: ["core/value-schema.md: no `id`; every schema opens with one, a UUID version 7 (R9, R18) — `companygraph id` prints a fresh one"] },
  { check: "every schema carries an id, and no two share one", name: "twice", changes: [edit("core/value-schema.md", "id: 01a02f39-6248-779b-b3d9-aed29f14e367\n", "id: 01a02f39-6248-779b-b3d9-aed29f14e367\nid: 01a02f39-6248-779b-b3d9-aed29f14e367\n")],
    failures: ["core/value-schema.md: frontmatter field `id` is written twice; a key appears once, and a schema has one id (R9, R18)"] },
  { check: "every schema carries an id, and no two share one", name: "extra", changes: [edit("core/value-schema.md", "id: 01a02f39-6248-779b-b3d9-aed29f14e367\n", "id: 01a02f39-6248-779b-b3d9-aed29f14e367\nowner: none\n")],
    failures: ['core/value-schema.md: frontmatter holds "owner: none"; a schema\'s frontmatter holds its `id` and nothing else (R9)'] },
  { check: "every schema carries an id, and no two share one", name: "not a UUID", changes: [edit("core/value-schema.md", "id: 01a02f39-6248-779b-b3d9-aed29f14e367", "id: value")],
    failures: ['core/value-schema.md: `id` is "value", which is not a lowercase UUID version 7 (R18)'] },
  { check: "every schema carries an id, and no two share one", name: "shared", changes: [edit("core/value-schema.md", "id: 01a02f39-6248-779b-b3d9-aed29f14e367", "id: 01a0dd34-8da0-7631-83df-1cf924855e48")],
    failures: ['core/value-schema.md: `id` "01a0dd34-8da0-7631-83df-1cf924855e48" is shared with core/decision-schema.md; a schema copied to start another keeps the id it was copied with — give the new one a fresh id with `companygraph id` (R18)'] },
  { check: "the model names its language as a language tag", changes: [edit("model/localization.md", "locale: en-US", "locale: American")],
    failures: ['model/localization.md: `locale` is "American", which is no language tag, as `en-US` or `de-CH` is (R14)'] },
  { check: "date fields carry a date in one of the three forms", changes: [edit(DEC, "decided: 2022-01", "decided: 2022-1")],
    failures: ['model/decisions/2022-billing-leaves-the-monolith.md: `decided` is "2022-1"; R9 wants YYYY, YYYY-MM or YYYY-MM-DD'] },
  { check: "date fields carry a date in one of the three forms", name: "end before start", changes: [edit(EXP, "start: 2022-02\n", "start: 2022-02\nend: 2021\n")],
    failures: ['model/profiles/mira-halvorsen/experiences/2022-beacon-systems.md: `end` is "2021", which falls entirely before `start` "2022-02"'] },
  { check: "a section holds the kind of list its schema declares", changes: [edit(ENG, "- Keeps the billing run reproducible", "1. Keeps the billing run reproducible")],
    failures: ['model/groups/engineering.md: "## Responsibilities" has a numbered item, and its schema declares the section Bulleted.; a bulleted list is a set, so write each item with a dash (R16)'] },
  { check: "a required table section carries at least one row", changes: [edit(DEC, "| Keep one service and add a review rota | The wait moves from the merge to the review and stays a wait, and three teams still ship one thing. |\n| Split by team rather than by domain | Three services that each hold part of billing would share the invoice, and every price change would cross all three. |\n", "")],
    failures: ['model/decisions/2022-billing-leaves-the-monolith.md: "## Alternatives" has no row, and its schema requires the section and declares it Table.; a required table section carries at least one row (R16)'] },
  { check: "the instance is held to what the schemas declare", name: "number", changes: [edit(ENG, "rank: 20", "rank: twenty")],
    failures: ['model/groups/engineering.md: `rank` is declared `number` and says "twenty"; R16 wants it written as digits'] },
  { check: "the instance is held to what the schemas declare", name: "date cell", changes: [edit(ENG, "| 2026-11-01 |", "| Nov 2026 |")],
    failures: ['model/groups/engineering.md: `Since` in "## Openings" is declared `date` and says "Nov 2026"; R9 wants YYYY, YYYY-MM or YYYY-MM-DD'] },
  { check: "the instance is held to what the schemas declare", name: "number cell", changes: [edit(ENG, "| Member | 2 |", "| Member | two |")],
    failures: ['model/groups/engineering.md: `Count` in "## Openings" is declared `number` and says "two"; R16 wants it written as digits'] },
  { check: "the instance is held to what the schemas declare", name: "columns", changes: [edit(ENG, "| Job | Place | Count | Since |", "| Job | Place | Number | Since |")],
    failures: ["model/groups/engineering.md: \"## Openings\" columns are Job|Place|Number|Since; the schema declares Job|Place|Count|Since"] },
  { check: "the instance is held to what the schemas declare", name: "row lacks a cell", changes: [edit(ENG, "| Mira Halvorsen | Engineering Lead | Lead |", "| Mira Halvorsen | Engineering Lead | |")],
    failures: ['model/groups/engineering.md: a "## People" row has no Place — one of `Lead`, `Deputy`, `Member`, `Staff`'] },
  { check: "enum values are listed, and written values are among them", changes: [edit(KPI, "direction: lower", "direction: down")],
    failures: ['model/kpis/change-lead-time.md: `direction` is "down", and kpi-schema.md permits `lower`, `higher`, `target` (R8)'] },
  { check: "the container holds what the types imply", name: "stray at the top", changes: [put("model/strays.md", "# Stray\n")],
    failures: ["model/strays.md is not a folder of any type (expected one of products, product-kinds, domains, concepts, questions, question-kinds, features, skills, values, proficiency-levels, experience-kinds, achievement-kinds, sources, surfaces, strategic-objectives, strategies, kpis, decision-kinds, decision-statuses, decisions, rules, risks, controls, data-processors, processing-activities, stored-items, seats, groups, group-kinds, jobs, system-kinds, environments, systems, data-objects, services, use-cases, requirements, requirement-realizations, use-case-realizations, step-kinds, processes, profiles, flows, identity.md, vision.md, brand.md, identifier.md, localization.md, README.md)"] },
  { check: "the container holds what the types imply", name: "singular missing", changes: [drop("model/localization.md")],
    failures: ["model/localization.md is missing — a singular type's entity, written against core/localization-schema.md"] },
  { check: "the container holds what the types imply", name: "not markdown", changes: [put("model/features/notes.txt", "x\n")],
    failures: ["model/features/notes.txt should be a .md file"] },
  { check: "the container holds what the types imply", name: "not owned here", changes: [put("model/profiles/tomas-reyes/notes/x.md", "# X\n")],
    failures: ["model/profiles/tomas-reyes/notes is not a folder a profile owns (expected experiences/) (R5)"] },
  { check: "the container holds what the types imply", name: "readme in an owner", changes: [put("model/profiles/tomas-reyes/README.md", "# Tomas\n")],
    failures: ["model/profiles/tomas-reyes/README.md — an entity's file is named for the entity"] },
  { check: "references resolve", name: "wrong type", changes: [edit(BR, "  - Contract\n", "  - Billing Console\n")],
    failures: ['model/features/billing-run.md: `concepts` is declared `array of ref → concept` and says "Billing Console", which names an entity of type product, not concept; a reference lands on the type it declares (R4)'] },
  { check: "references resolve", name: "a list where one is named", changes: [edit("model/groups/product.md", "part-of: Management\n", "part-of:\n  - Management\n")],
    failures: ["model/groups/product.md: `part-of` is declared `ref → group` and carries a list; a reference names one entity (R9)"] },
  { check: "references resolve", name: "by: unknown type", changes: [edit(DEC, "| experience | Splitting the billing domain |", "| widget | Splitting the billing domain |")],
    failures: ['model/decisions/2022-billing-leaves-the-monolith.md: `Entity` in "## Bears on" says "Splitting the billing domain" is a "widget", and no schema in core, packs/organization, packs/landscape, packs/requirements, packs/flow/ declares that type (R4)'] },
  { check: "references resolve", name: "by: nothing owns", changes: [edit(CONTROL, "| process | Delivery | |", "| process | Delivery | Mira Halvorsen |")],
    failures: ['model/controls/main-requires-a-review.md: `Entity` in "## Applies to" names "Mira Halvorsen" as the owner of process "Delivery", and nothing owns a process; leave `Owner` blank (R4)'] },
  { check: "references resolve", name: "by: no owner", changes: [edit(RULE, "| phase | Release | Delivery |", "| phase | Release | |")],
    failures: ['model/rules/a-change-is-reviewed-before-it-ships.md: `Entity` in "## Applies to" says "Release" is a phase, which a process owns, and the row names no process (R4)'] },
  { check: "references resolve", name: "by: owner names nothing", changes: [edit(RULE, "| phase | Release | Delivery |", "| phase | Release | Deliveryx |")],
    failures: ['model/rules/a-change-is-reviewed-before-it-ships.md: `Entity` in "## Applies to" names "Deliveryx" as its owner, which names no process in model/ (R4)'] },
  { check: "references resolve", name: "by: none of the owner's", changes: [edit(RULE, "| phase | Release | Delivery |", "| phase | Releasex | Delivery |")],
    failures: ['model/rules/a-change-is-reviewed-before-it-ships.md: `Entity` in "## Applies to" says "Releasex", which names no phase of process "Delivery" (R4)'] },
  { check: "references resolve", name: "by: names no unowned", changes: [edit(CONTROL, "| process | Delivery | |", "| process | Deliveryx | |")],
    failures: ['model/controls/main-requires-a-review.md: `Entity` in "## Applies to" says "Deliveryx", which names no process in model/ (R4)'] },
  { check: "the instance is held to what the schemas declare", name: "row lacks a profile", changes: [edit(ENG, "| Mira Halvorsen | Engineering Lead | Lead |", "| | Engineering Lead | Lead |")],
    failures: ['model/groups/engineering.md: a "## People" row has no Profile'] },
  { check: "the instance is held to what the schemas declare", name: "enum cell", changes: [edit(ENG, "| Mira Halvorsen | Engineering Lead | Lead |", "| Mira Halvorsen | Engineering Lead | Boss |")],
    failures: ['model/groups/engineering.md: `Place` in "## People" is "Boss", and group-schema.md permits `Lead`, `Deputy`, `Member`, `Staff` (R8)'] },
  { check: "a repeated reference in a table names the role each row plays", changes: [edit("model/concepts/contract.md", "| Customer | maybe one | paying customer |", "| Customer | maybe one | |")],
    failures: ['model/concepts/contract.md: "## Relations" names "Customer" in 2 rows and 1 of them leaves `As` blank; each edge between one pair carries an `As` of its own, because the role is what tells them apart (R16)'] },
  { check: "a section holds the kind of list its schema declares", name: "bullet where numbered", changes: [edit(SPECIFY, "1. State the request as one sentence.", "- State the request as one sentence.")],
    failures: ['model/processes/delivery/phases/specify.md: "## Activities" has a bullet, and its schema declares the section Numbered.; a numbered list is a sequence, so number the items in the order they happen (R16)'] },
  { check: "a section holds the kind of list its schema declares", name: "no item", changes: [edit(DELIVERY, "- Never begins a phase whose predecessor's gate has not been approved.\n- Never releases a change that no reviewer has read.\n- Never counts a check nobody ran as a check that passed.\n", "Nothing.\n")],
    failures: ['model/processes/delivery/delivery.md: "## What it never does" has no item, and its schema requires the section and declares it Bulleted.; a required list section carries at least one item (R16)'] },
  { check: "a cell agrees with its row where the schema says it does", changes: [edit(EXP, "  - Domain-Driven Design\n", "")],
    failures: ['model/profiles/mira-halvorsen/mira-halvorsen.md: a row of "## Evidence" under "Domain-Driven Design" names `Experience` "Splitting the billing domain", and model/profiles/mira-halvorsen/experiences/2022-beacon-systems.md does not list "Domain-Driven Design" in `skills`; the schema declares that it does, so either the experience gains the skill or the row names another experience (R16)'] },
  { check: "a table standing under another references what it references", name: "a row under no claim", changes: [edit(MIRA, "| Domain-Driven Design | Competent |\n", "")],
    failures: ['model/profiles/mira-halvorsen/mira-halvorsen.md: a row of "## Evidence" stands under "Domain-Driven Design", which "## Skills" does not name; the schema declares the one table under the other, so the row goes or the claim is made (R16)'] },
  { check: "a table standing under another references what it references", name: "a claim with no row", changes: [edit(MIRA, "| Domain-Driven Design | Split the billing domain into two bounded contexts; the seams have held under two years of change. | Splitting the billing domain |\n", "")],
    failures: ['model/profiles/mira-halvorsen/mira-halvorsen.md: "## Skills" names "Domain-Driven Design" and nothing in "## Evidence" stands under it; the schema declares the one table under the other, so the claim gets a row or is withdrawn (R16)'] },
  { check: "an owner's table of what it owns lists all of it, each once", name: "twice", changes: [edit(DELIVERY, "| Code |\n| Docs |\n", "| Code |\n| Docs |\n| Docs |\n")],
    failures: ['model/processes/delivery/delivery.md: "## Tracks" lists "Docs" twice; an owner lists each track it owns once'] },
  { check: "an owner's table of what it owns lists all of it, each once", name: "missing", changes: [edit(DELIVERY, "| Code |\n| Docs |\n", "| Code |\n")],
    failures: ['model/processes/delivery/delivery.md: "## Tracks" does not list "Docs", which model/processes/delivery/tracks/ holds; an owner lists every track it owns (R5)'] },
  { check: "an owner's table of what it owns is a table, in the order the owned give", name: "no table", changes: [edit(DELIVERY, "| Track |\n| --- |\n| Code |\n| Docs |\n", "- Code\n- Docs\n")],
    failures: ['model/processes/delivery/delivery.md: "## Tracks" holds no table the checks can read, and the process schema declares it a table with the column `Track`; a table opens with a header row and a separator row of plain dashes, without alignment colons, and a list or links to files are not one (R9)'] },
  { check: "an owner's table of what it owns is a table, in the order the owned give", name: "order", changes: [edit(BUILD, "gate-to: Release", "gate-to: Specify")],
    failures: ['model/processes/delivery/delivery.md: "## Phases" puts "Release" after "Build", whose `gate-to` says "Specify"; the table and `gate-to` state one order'] },
  { check: "an owner's table of what it owns is a table, in the order the owned give", name: "last leads on", changes: [edit(RELEASE, "escalation-authority: Reviewer\n", "escalation-authority: Reviewer\ngate-to: Specify\n")],
    failures: ['model/processes/delivery/delivery.md: "## Phases" ends on "Release", whose `gate-to` says "Specify"; the last phase leads nowhere, and only the last'] },
  { check: "a row that names its own kind of entity names this one or one before it", changes: [edit(BUILD, "| reworked | Build |", "| reworked | Release |")],
    failures: ['model/processes/delivery/phases/build.md: a "## If not met" row names "Release" in `Leads to`, which comes after "Build" in its owner\'s order; a row names this phase or one before it, and the way forward is `gate-to`\'s (R16)'] },
  { check: "two entities of a ranked type do not share a rank", changes: [edit(ENG, "rank: 20", "rank: 30")],
    failures: ['two group entities share rank 30: "Engineering", "Product"; rank orders an entity within its type, and two cannot hold the same position'] },
  { check: "a label is a token, and no two on one page are the same", name: "twice", changes: [edit(UC, "| 2 | Payer | Asks for a copy |", "| 1 | Payer | Asks for a copy |")],
    failures: ['model/use-cases/download-an-invoice.md: "1" labels two items under ## Main success scenario; a label names one, so what cites it finds it (R16)'] },
  { check: "a label is a token, and no two on one page are the same", name: "no token", changes: [edit(UC, "| 2 | Payer | Asks for a copy |", "| 2! | Payer | Asks for a copy |")],
    failures: ['model/use-cases/download-an-invoice.md: "2!" under ## Main success scenario is no label; a label is letters, digits and hyphens (R16)'] },
  { check: "a branch's label begins with the label it branches from", changes: [edit(UC, "| 3a |", "| 4a |")],
    failures: ['model/use-cases/download-an-invoice.md: "4a" under ## Extensions begins with no Step of ## Main success scenario and a letter; a branch\'s label is the label it branches from and a letter, `2a` (R16)'] },
  { check: "a realized page shows what its level asks", name: "no row", changes: [edit(UC, "| Download of an issued invoice | satisfies | https://example.org/invoice-page/blob/8c41d07/src/download.ts |\n| Test that walks the main success scenario | verifies | https://example.org/invoice-page/blob/8c41d07/test/download.test.ts |\n", "")],
    failures: ['model/use-cases/download-an-invoice.md: `realization` names "Main scenario runs", whose `evidence` is `satisfies`, and ## Evidence has no row; a page shows what its level asks (R16)'] },
  { check: "a realized page shows what its level asks", name: "sections and no field", changes: [edit(UC, "realization: Main scenario runs\n", "")],
    failures: ["model/use-cases/download-an-invoice.md: has ## Evidence and names no `realization`; the sections belong to a realization (R16)"] },
  { check: "a realized page shows what its level asks", name: "field and no section", changes: [edit(UC, "## Realization", "## Realisation")],
    failures: ["model/use-cases/download-an-invoice.md: names a `realization` and has no ## Realization; a realized page says what is realized and what is missing (R16)"] },
  { check: "grouped headings follow the rank of what they name", name: "reversed", changes: [edit(EXP, "### Results", "### TMP"), edit(EXP, "### Delivery", "### Results"), edit(EXP, "### TMP", "### Delivery")],
    failures: ['model/profiles/mira-halvorsen/experiences/2022-beacon-systems.md: "## Achievements" puts "### Delivery" (rank 20) after "### Results" (rank 40); headings follow the rank of the achievement-kind they name'] },
  { check: "grouped headings follow the rank of what they name", name: "twice", changes: [edit(EXP, "### Results", "### Delivery")],
    failures: ['model/profiles/mira-halvorsen/experiences/2022-beacon-systems.md: "## Achievements" has "### Delivery" twice; a heading names its kind once per entry'] },
  { check: "the container holds what the types imply", name: "no container", changes: [dropUnder("model/")],
    failures: ["model/ is missing"] },
  { check: "the container holds what the types imply", name: "owner without its file", changes: [copy(EXP, "model/profiles/ghost/experiences/2022-beacon-systems.md", ["01a02f53-2408-7b1e-bad3-c39aa223228c", FRESH])],
    failures: ["model/profiles/ghost/ must contain ghost.md, not experiences"] },
  { check: "required frontmatter fields are present", name: "blank", changes: [edit(BR, "source: Local\n", "source: \n")],
    failures: ["model/features/billing-run.md: `source` is blank, which feature-schema.md requires"] },
  { check: "required frontmatter fields are present", name: "enum named", changes: [edit(KPI, "direction: lower\n", "")],
    failures: ["model/kpis/change-lead-time.md: no `direction`, which kpi-schema.md requires — one of `lower`, `higher`, `target`"] },
  { check: "required list fields carry at least one item", changes: [edit(SPECIFY, "executed-by:\n  - Backend Engineer\n", "executed-by:\n")],
    failures: ["model/processes/delivery/phases/specify.md: `executed-by` carries no items, and phase-schema.md requires it (R9)"] },
  { check: "date fields carry a date in one of the three forms", name: "quoted", changes: [edit(DEC, "decided: 2022-01", 'decided: "2022-01"')],
    failures: ['model/decisions/2022-billing-leaves-the-monolith.md: `decided` is ""2022-01""; R9 wants YYYY, YYYY-MM or YYYY-MM-DD; quotes make it text, so it is written bare'] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "a path", changes: [edit(AI, "image: ai-agent.png", "image: x/ai-agent.png"), drop("model/profiles/ai-agent/ai-agent.png")],
    failures: ['model/profiles/ai-agent/ai-agent.md: `image` is "x/ai-agent.png"; an image is a file in the page\'s own folder, named without a path (R9)'] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "not an image name", changes: [edit(AI, "image: ai-agent.png", "image: ai-agent.gif"), drop("model/profiles/ai-agent/ai-agent.png")],
    failures: ['model/profiles/ai-agent/ai-agent.md: `image` is "ai-agent.gif"; an image is .jpg, .jpeg or .png (R9)'] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "no file", changes: [drop("model/profiles/ai-agent/ai-agent.png")],
    failures: ["model/profiles/ai-agent/ai-agent.md: `image` names ai-agent.png, and there is no model/profiles/ai-agent/ai-agent.png (R9)"] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "a list", changes: [edit(AI, "image: ai-agent.png", "image:\n  - ai-agent.png")],
    failures: ["model/profiles/ai-agent/ai-agent.md: `image` is a list; an image names one file (R9)"] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "read as text", changes: [put("model/profiles/ai-agent/ai-agent.png", "text")],
    failures: ["model/profiles/ai-agent/ai-agent.png: was read as text, not bytes — a reader reads what IMAGE_FILE matches as bytes (R9)"] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "not a png", changes: [put("model/profiles/ai-agent/ai-agent.png", new Uint8Array([1, 2, 3, 4]))],
    failures: ["model/profiles/ai-agent/ai-agent.png: is not a PNG, whatever its name says (R9)"] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "a jpeg named png", changes: [put("model/profiles/ai-agent/ai-agent.png", jpeg(512, 512))],
    failures: ["model/profiles/ai-agent/ai-agent.png: is a JPEG named as a PNG (R9)"] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "not square", changes: [put("model/profiles/ai-agent/ai-agent.png", png(512, 300))],
    failures: ["model/profiles/ai-agent/ai-agent.png: is 512×300; an image is square (R9)"] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "too small", changes: [put("model/profiles/ai-agent/ai-agent.png", png(100, 100))],
    failures: ["model/profiles/ai-agent/ai-agent.png: is 100×100; an image is 256 to 1024 pixels on a side (R9)"] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "too heavy", changes: [put("model/profiles/ai-agent/ai-agent.png", png(512, 512, 400 * 1024))],
    failures: ["model/profiles/ai-agent/ai-agent.png: is 409600 bytes; an image is at most 307200 (R9)"] },
  { check: "an image field names a square picture beside its page, and every image is named", name: "named by no page", changes: [put("model/profiles/mira-halvorsen/mira.png", png(512, 512))],
    failures: ["model/profiles/mira-halvorsen/mira.png: no page's `image` names it (R9)"] },
  { check: "filenames derive, or take the form their schema states", name: "no H1", changes: [edit(Q, "# Does Beacon Systems publish its revenue?\n", "")],
    failures: ["model/questions/does-beacon-systems-publish-its-revenue.md: no H1, so nothing derives a filename (R2)"] },
  { check: "filenames derive, or take the form their schema states", name: "no year form", changes: [copy(DEC, "model/decisions/billing-leaves-again.md", ["01a0dd35-9358-7f34-b9f9-9c998df35ff1", FRESH], ["# Billing leaves the monolith", "# Billing leaves again"])],
    failures: ['model/decisions/billing-leaves-again.md: must be named "<year>-<slug>.md", per decision-schema.md'] },
  { check: "filenames derive, or take the form their schema states", name: "year differs", changes: [edit(DEC, "decided: 2022-01", "decided: 2023-01")],
    failures: ["model/decisions/2022-billing-leaves-the-monolith.md: begins with 2022 but `decided` says 2023-01"] },
  { check: "filenames derive, or take the form their schema states", name: "no slug", changes: [copy(DEC, "model/decisions/2022-Billing_again.md", ["01a0dd35-9358-7f34-b9f9-9c998df35ff1", FRESH], ["# Billing leaves the monolith", "# Billing leaves again"])],
    failures: ['model/decisions/2022-Billing_again.md: "Billing_again" is not a slug, per R12'] },
  { check: "a grouped section's items stand under its headings", changes: [edit(EXP, "## Achievements\n\n### Delivery", "## Achievements\n\n- Loose.\n\n### Delivery")],
    failures: ['model/profiles/mira-halvorsen/experiences/2022-beacon-systems.md: "## Achievements" has an item before its first `###` heading; where the instance holds an achievement-kind, every item stands under the heading of one'] },
  { check: "a relation is written on one side only", changes: [edit("model/concepts/invoice.md", "| Billing period | one | |\n", "| Billing period | one | |\n| Contract | one | |\n"), edit("model/concepts/contract.md", "| Customer | maybe one | paying customer |\n", "| Customer | maybe one | paying customer |\n| Invoice | one | |\n")],
    failures: ['model/concepts/contract.md and model/concepts/invoice.md each name the other in "## Relations"; a relation is written on one side only (R16)'] },
  { check: "a row never names its own page", changes: [edit(MAILER, "| Billing service | Feed endpoint | Invoice feed | Invoice | REST |\n", "| Billing service | Feed endpoint | Invoice feed | Invoice | REST |\n| Invoice mailer | | | Invoice | REST |\n")],
    failures: ['model/systems/invoice-mailer.md: the "## Connects to" System names the page it is on, "Invoice mailer"; a reference in this table points elsewhere (R16)'] },
  { check: "a field yields to the field whose page says the same", changes: [edit(MAILER, "processor: Lantern Mail\n", "processor: Lantern Mail\nvendor: Lantern Mail\n")],
    failures: ["model/systems/invoice-mailer.md: `vendor` is written beside `processor`; the page a `processor` names says who that is, and `vendor` is left out (R16)"] },
  { check: "a split says its question, or that every path is taken", name: "neither", changes: [edit(RTC, "question: Change accepted?\n", "")],
    failures: ["model/flows/build-a-change/steps/review-the-change.md: leads to 2 steps and says neither `question` nor `split` (R16)"] },
  { check: "a split says its question, or that every path is taken", name: "both", changes: [edit(RTC, "question: Change accepted?\n", "question: Change accepted?\nsplit: parallel\n")],
    failures: ["model/flows/build-a-change/steps/review-the-change.md: carries `question` and `split`; a path splits on a question or is taken whole (R16)"] },
  { check: "a split says its question, or that every path is taken", name: "answered twice", changes: [edit(RTC, "| Fix the findings | no |", "| Fix the findings | yes |")],
    failures: ['model/flows/build-a-change/steps/review-the-change.md: answers "yes" twice (R16)'] },
  { check: "a split says its question, or that every path is taken", name: "row with no answer", changes: [edit(RTC, "| Fix the findings | no |", "| Fix the findings | |")],
    failures: ['model/flows/build-a-change/steps/review-the-change.md: a "## Leads to" row to "Fix the findings" carries no `When`, and the step asks `question` (R16)'] },
  { check: "a split says its question, or that every path is taken", name: "answer with no question", changes: [edit(SA, "| Write the change | |", "| Write the change | yes |")],
    failures: ['model/flows/build-a-change/steps/specification-approved.md: a "## Leads to" row carries `When` "yes", and the step asks no `question` (R16)'] },
  { check: "a split says its question, or that every path is taken", name: "one way", changes: [edit(SA, "kind: Start\n", "kind: Start\nquestion: Ready?\n")],
    failures: ['model/flows/build-a-change/steps/specification-approved.md: carries `question`, and "## Leads to" leads to one step; a path splits only where it leads to more than one (R16)'] },
  { check: "a split says its question, or that every path is taken", name: "same step twice", changes: [edit(RTC, "| Fix the findings | no |\n", "| Fix the findings | no |\n| Fix the findings | later |\n")],
    failures: ['model/flows/build-a-change/steps/review-the-change.md: "## Leads to" names "Fix the findings" in two rows; with `question`, each step it leads to stands in one row, with one answer (R16)'] },
  { check: "a section that names one thing holds one row", changes: [edit(BAC, "| phase | Build | Delivery |\n", "| phase | Build | Delivery |\n| phase | Specify | Delivery |\n")],
    failures: ['model/flows/build-a-change/build-a-change.md: "## Realizes" holds 2 rows; it holds one at most (R16)'] },
  // The example's only plain start is this step, so taking it away also leaves its step kind unnamed.
  { check: "a flow runs from a start to an end", name: "no start", changes: [edit(SA, "kind: Start", "kind: Task")],
    failures: ["model/flows/build-a-change/build-a-change.md: its steps name no start; a flow that has steps begins at a start (R16)", "model/step-kinds/start.md: 0 step pages name it in `kind`; a step-kind gathers at least 1, and one nobody names is vocabulary nobody uses: name it from a page or remove it (R16)"] },
  // The end says it is a success, and only an end may, so the step that stops being one drops its `outcome` too.
  { check: "a flow runs from a start to an end", name: "no end", changes: [edit(CHR, "kind: Message sent\noutcome: success", "kind: Task")],
    failures: ["model/flows/build-a-change/build-a-change.md: its steps name no end; a flow that has steps finishes at an end (R16)"] },
  { check: "a flow runs from a start to an end", name: "unreached", changes: [edit(RTC, "| Fix the findings | no |", "| Write the change | no |")],
    failures: ['model/flows/build-a-change/steps/fix-the-findings.md: is reached from no start along "## Leads to" (R16)'] },
  { check: "a flow has one plain start at most", changes: [copy(SA, `${FLOW}/steps/specification-approved-again.md`, ["01a26a19-4ef5-7bf2-8194-dec7a3e771cd", FRESH], ["# Specification approved", "# Specification approved again"])],
    failures: ['model/flows/build-a-change/build-a-change.md: its steps hold 2 of start-event, "Specification approved", "Specification approved again"; a flow has one at most (R16)'] },
  { check: "a start is led to by nothing, an end leads nowhere, and a join stands where paths meet", name: "led to a start", changes: [edit(RTC, "| Fix the findings | no |\n", "| Fix the findings | no |\n| Specification approved | later |\n")],
    failures: ['model/flows/build-a-change/steps/review-the-change.md: a "## Leads to" row names "Specification approved", a start; nothing leads to a start (R16)'] },
  { check: "a start is led to by nothing, an end leads nowhere, and a join stands where paths meet", name: "an end leads on", changes: [edit(CHR, "| step | Release requested | Publish a release | Reviewed change |\n", "| step | Release requested | Publish a release | Reviewed change |\n\n## Leads to\n\n| Step | When |\n| --- | --- |\n| Write the change | |\n")],
    failures: ['model/flows/build-a-change/steps/change-handed-to-release.md: is an end and carries "## Leads to"; an end leads nowhere (R16)'] },
  { check: "a start is led to by nothing, an end leads nowhere, and a join stands where paths meet", name: "an end asks", changes: [edit(CHR, "kind: Message sent\n", "kind: Message sent\nquestion: Done?\n")],
    failures: ["model/flows/build-a-change/steps/change-handed-to-release.md: is an end and carries `question`; an end leads nowhere (R16)"] },
  { check: "a start is led to by nothing, an end leads nowhere, and a join stands where paths meet", name: "a join one leads to", changes: [edit(SA, "kind: Start\n", "kind: Start\njoin: parallel\n")],
    failures: ["model/flows/build-a-change/steps/specification-approved.md: carries `join`, and 0 steps lead to it; a join stands where more than one step leads in (R16)"] },
  { check: "a field or a section stands only where the page's kind allows it", name: "on another kind", changes: [edit(RTC, "lane: Reviewer\n", "lane: Reviewer\ncalls: Publish a release\n")],
    failures: ['model/flows/build-a-change/steps/review-the-change.md: carries `calls`, and its kind "Task" is a task; it stands only on call-activity (R16)'] },
  { check: "a field or a section stands only where the page's kind allows it", name: "none where always", changes: [edit(CHR, "| Type | Entity | Owner | Message |\n| --- | --- | --- | --- |\n| step | Release requested | Publish a release | Reviewed change |\n", "| Type | Entity | Owner | Message |\n| --- | --- | --- | --- |\n"), edit("model/flows/publish-a-release/steps/release-requested.md", "kind: Message received\n", "kind: Message received\nmessage-from: Build a change\n")],
    failures: ['model/flows/build-a-change/steps/change-handed-to-release.md: its kind "Message sent" is a message-end-event, and it carries none of "## Sends", `message-to`; such a step carries at least one (R16)'] },
  { check: "a field stands only beside what it says something of", changes: [edit(RTC, "lane: Reviewer\n", "lane: Reviewer\nmessage: Reviewed change\n")],
    failures: ['model/flows/build-a-change/steps/review-the-change.md: carries `message` and none of `message-to`, `message-from`, "## Sends"; it stands only beside one of them (R16)'] },
  { check: "a message goes to another flow and lands on a step that receives", name: "own flow", changes: [edit(CHR, "| Reviewed change |\n", "| Reviewed change |\n| step | Review the change | Build a change | Reviewed change |\n")],
    failures: ['model/flows/build-a-change/steps/change-handed-to-release.md: a "## Sends" row names "Review the change", of its own flow; a message goes from one flow to another (R16)'] },
  { check: "a message goes to another flow and lands on a step that receives", name: "lands on a task", changes: [edit(CHR, "| Reviewed change |\n", "| Reviewed change |\n| step | Publish the page | Publish a release | Reviewed change |\n")],
    failures: ['model/flows/build-a-change/steps/change-handed-to-release.md: a "## Sends" row names "Publish the page" of "Publish a release", a task; a message lands on message-start-event or message-catch-event (R16)'] },
  { check: "a page that is the inside of another agrees with it", name: "a lane the phase does not name", changes: [copy("model/seats/reviewer.md", "model/seats/release-manager.md", ["01a0a6b8-7e80-74e2-8c05-e4518d7679c9", FRESH], ["# Reviewer", "# Release Manager"]), edit(RTC, "lane: Reviewer", "lane: Release Manager")],
    failures: ['model/flows/build-a-change/steps/review-the-change.md: `lane` names the seat "Release Manager", which phase "Build" names in none of `owner`, `escalation-authority`, `executed-by`, `supported-by`, `gate-approvers`; the steps of a flow that realizes a phase are done by its seats (R16)'] },
  { check: "a page that is the inside of another agrees with it", name: "a seat no lane has", changes: [edit(RTC, "lane: Reviewer", "lane: Backend Engineer"), edit(`${FLOW}/steps/read-the-draft-page.md`, "lane: Reviewer", "lane: Backend Engineer")],
    failures: ['model/flows/build-a-change/build-a-change.md: realizes phase "Build", whose `executed-by` names "Reviewer", and no step has it as its `lane` (R16)'] },
  { check: "a page that is the inside of another agrees with it", name: "a deliverable no step writes", changes: [edit(BUILD, "| Draft page | The customer-facing description of what changed, unpublished |\n", "| Draft page | The customer-facing description of what changed, unpublished |\n| Release notes | What the release says it changed |\n")],
    failures: ['model/flows/build-a-change/build-a-change.md: realizes phase "Build", which produces "Release notes", and no step writes a flow-data-object of that name (R16)'] },
  { check: "a one-level field names a page that leaves it empty", changes: [edit(BILLING, "kind: Service\n", "kind: Service\ninstance-of: Invoice mailer\n"), edit(MAILER, "kind: SaaS\n", "kind: SaaS\ninstance-of: Beacon cluster\n")],
    failures: ['model/systems/billing-service.md names "Invoice mailer" in `instance-of`, which is itself `instance-of` "Beacon cluster"; a copy is a copy of the software, never of another copy (R16)'] },
  { check: "what a page names in a field stands at its level or below", changes: [edit(FIND, "level: subfunction", "level: summary")],
    failures: ['model/use-cases/download-an-invoice.md: `includes` names "Find an invoice", whose `level` is `summary`, above this page\'s `user goal`; what a page names there stands at its `level` or below (R16)'] },
  { check: "a chain of one type never returns to where it starts", changes: [edit("model/groups/product.md", "part-of: Management", "part-of: Engineering"), edit(ENG, "part-of: Management", "part-of: Product")],
    failures: ['model/groups/engineering.md: `part-of` runs in a circle, "Engineering" → "Product" → "Engineering"; a line never returns to where it starts (R16)'] },
  { check: "an entity is named in a field or a column by one page at most", name: "a person in two units", changes: [edit("model/groups/product.md", "| Tomas Reyes | Head of Product | Lead |\n", "| Tomas Reyes | Head of Product | Lead |\n| Mira Halvorsen | Engineering Lead | Member |\n")],
    failures: ['"Mira Halvorsen" is in the "## People" Profile of model/groups/engineering.md and model/groups/product.md; a profile is in the "## People" Profile of one group whose `kind` carries `in-line: yes` at most (R16)'] },
  { check: "an entity is named in a field or a column by one page at most", name: "a job guided twice", changes: [edit("model/groups/product.md", "part-of: Management\n", "part-of: Management\nguides:\n  - Backend Engineer\n")],
    failures: ['"Backend Engineer" is in `guides` of model/groups/engineering.md and model/groups/product.md; a job is in `guides` of one group at most (R16)'] },
  { check: "an entity is named in a field or a column by one page at most", name: "two masters", changes: [edit(MAILER, "| Invoice | Invoice record | reads |", "| Invoice | Invoice record | master |")],
    failures: ['"Invoice" is in the "## Holds" Concept of model/systems/billing-service.md and model/systems/invoice-mailer.md; a concept is in the "## Holds" Concept, in a row whose `Access` is `master`, of one system at most (R16)'] },
  { check: "a page under one that carries a value carries it too", changes: [edit(ENG, "part-of: Management", "part-of: Legal")],
    failures: ['model/groups/engineering.md: `part-of` names "Legal", whose `kind` carries `staff: yes`, and this page\'s `kind` does not (R16)'] },
  { check: "a field that runs inside a set runs only from and to what is in it", name: "written outside the set", changes: [edit(TEAM, "kind: Team\n", "kind: Team\npart-of: Engineering\n")],
    failures: ["model/groups/billing-run-team.md: `part-of` is written on a page whose `kind` does not carry `in-line: yes` (R16)"] },
  { check: "a field that runs inside a set runs only from and to what is in it", name: "names outside the set", changes: [edit(ENG, "part-of: Management", "part-of: Billing Run Team")],
    failures: ['model/groups/engineering.md: `part-of` names "Billing Run Team", whose `kind` does not carry `in-line: yes` (R16)'] },
  { check: "a table row names an entity that carries what the row needs", name: "a lead", changes: [edit(ENG, "| Mira Halvorsen | Engineering Lead | Lead |", "| AI Agent | Engineering Lead | Lead |")],
    failures: ['model/groups/engineering.md: the "## People" row "AI Agent" has `Place` "Lead", and AI Agent\'s profile does not carry `nature: human` (R16)'] },
  { check: "a table row names an entity that carries what the row needs", name: "in the line", changes: [edit(ENG, "| Mira Halvorsen | Engineering Lead | Lead |\n", "| Mira Halvorsen | Engineering Lead | Lead |\n| AI Agent | | Member |\n")],
    failures: ['model/groups/engineering.md: the "## People" row "AI Agent" names a profile that does not carry `nature: human`, in a group whose `kind` carries `in-line: yes` (R16)'] },
  { check: "a table that names one kind of entity names the other beside it", changes: [edit(TEAM, "| Mira Halvorsen | Backend Engineer | Lead |\n| Tomas Reyes | Head of Product | Member |\n", ""), edit(TEAM, "\n## Direction\n\n| Agent | Directed by |\n| --- | --- |\n| Build Agent | Mira Halvorsen |\n", "")],
    failures: ['model/groups/billing-run-team.md: the "## People" table names "AI Agent" and "Build Agent", whose profiles carry `nature: agent`, and no profile carrying `nature: human`; a group that names one names the other too (R16)'] },
  { check: "a table names only what the page's other table names, each as its column asks, once", name: "not a person of the group", changes: [edit(TEAM, "| Build Agent | Mira Halvorsen |", "| Build Agent | Ines Marchetti |")],
    failures: ['model/groups/billing-run-team.md: the "## Direction" row names "Ines Marchetti" in `Directed by`, whom "## People" does not name; a "## Direction" row names people of the group (R16)'] },
  { check: "a table names only what the page's other table names, each as its column asks, once", name: "not an agent", changes: [edit(TEAM, "| Build Agent | Mira Halvorsen |", "| Tomas Reyes | Mira Halvorsen |")],
    failures: ['model/groups/billing-run-team.md: the "## Direction" row names "Tomas Reyes" in `Agent`, whose profile does not carry `nature: agent` (R16)'] },
  { check: "a table names only what the page's other table names, each as its column asks, once", name: "twice", changes: [edit(TEAM, "| Build Agent | Mira Halvorsen |\n", "| Build Agent | Mira Halvorsen |\n| Build Agent | Mira Halvorsen |\n")],
    failures: ['model/groups/billing-run-team.md: the "## Direction" row "Build Agent" and "Mira Halvorsen" is written twice; one row per pair (R16)'] },
  { check: "at most one entity holds a value in a table", changes: [edit(TEAM, "| Tomas Reyes | Head of Product | Member |", "| Tomas Reyes | Head of Product | Lead |")],
    failures: ['model/groups/billing-run-team.md: the "## People" table names 2 different `Profile` entities whose `Place` is "Lead": "Mira Halvorsen" and "Tomas Reyes"; a group has one (R16)'] },
  { check: "the rows of one entity in a table carry one value", changes: [edit(ENG, "| Mira Halvorsen | Engineering Lead | Lead |\n", "| Mira Halvorsen | Engineering Lead | Lead |\n| Mira Halvorsen | Backend Engineer | Member |\n")],
    failures: ['model/groups/engineering.md: the "## People" table gives "Mira Halvorsen" rows with different `Place` values, "Lead" and "Member"; a profile\'s rows in one group carry one (R16)'] },
  { check: "an entity that gathers others gathers enough of them", name: "by a field", changes: [copy("model/step-kinds/end.md", "model/step-kinds/finish.md", ["01a26a19-4e4c-70ac-a990-8b242492702b", FRESH], ["# End", "# Finish"])],
    failures: ["model/step-kinds/finish.md: 0 step pages name it in `kind`; a step-kind gathers at least 1, and one nobody names is vocabulary nobody uses: name it from a page or remove it (R16)"] },
  { check: "a rule binds more than one, or a control enforces it", changes: [copy(RULE, "model/rules/a-change-is-read-twice.md", ["01a0fb1b-b4ff-7020-8a63-e80de5bbcc7f", FRESH], ["# A change is reviewed before it ships", "# A change is read twice"], ["| phase | Release | Delivery |\n", ""])],
    failures: ['model/rules/a-change-is-read-twice.md: "## Applies to" names one entity and no control names this rule in `enforces`; a rule binds more than one or is enforced, and a refusal only one makes stays on that one\'s page (R16)'] },
  { check: "a control holds the gap of another toward what that one is for", name: "itself", changes: [edit(CONTROL, "  - An unapproved merge is read before it ships\n", "  - Main requires a review\n")],
    failures: ["model/controls/main-requires-a-review.md: `compensated-by` names this control itself; a control never holds its own gap (R16)"] },
  { check: "a replaced entity carries one status, and not the one most others carry", changes: [copy(DEC, "model/decisions/2023-billing-leaves-again.md", ["01a0dd35-9358-7f34-b9f9-9c998df35ff1", FRESH], ["# Billing leaves the monolith", "# Billing leaves again"], ["decided: 2022-01\n", "decided: 2023-01\nsupersedes:\n  - Billing leaves the monolith\n"])],
    failures: ['model/decisions/2022-billing-leaves-the-monolith.md: superseded by Billing leaves again and still carries "Standing", which most decisions not superseded carry; a replaced decision carries the status the instance keeps for one (R16)'] },
  { check: "a name of an owned type is one of its owner's own", changes: [edit(MIRA, "| Splitting the billing domain |", "| Deciding which billing goes first |")],
    failures: ['model/profiles/mira-halvorsen/mira-halvorsen.md: `Experience` in "## Evidence" says "Deciding which billing goes first", which is not one of its own: no experience in model/profiles/mira-halvorsen/experiences/ has that H1, and experience entities are named only within the profile that owns them (R5)'] },
  { check: "a unit names only what it may", changes: [edit("packs/flow/flow-schema.md", "| `features` | No | array of ref → feature |", "| `runs-on` | No | ref → system | The system this flow runs on |\n| `features` | No | array of ref → feature |")],
    failures: ["packs/flow/flow-schema.md: names system, a type of the landscape pack; a pack names core's types and its own (R20)"] },
  { check: "a row fills exactly one of the columns its schema pairs", graph: true, changes: [edit(TASK, "| Reference | | string |", "| Reference | Rank | string |")],
    failures: ['model/bounded-contexts/tasks/concept-designs/task.md: the "## Attributes" row "Reference" fills `Term` and `Type`; a row fills exactly one of them (R16)'] },
  { check: "a reference names an entity of the kind its schema says", graph: true, changes: [edit(TASK, "| Type | Task Type | |", "| Type | Task | |")],
    failures: ['model/bounded-contexts/tasks/concept-designs/task.md: `Term` in "## Attributes" names "Task", a concept-design of kind `entity`; it names one of kind `value object` (R16)'] },
  { check: "a reference names an entity of the kind its schema says", name: "another page", graph: true, changes: [edit(TASK, "| Type | Task Type | |", "| Type | Task Link | |")],
    failures: ['model/bounded-contexts/tasks/concept-designs/task.md: `Term` in "## Attributes" names "Task Link", a concept-design of kind `entity`; it names one of kind `value object` (R16)'] },

  // The stems of Appendix A no case above reaches: lines whose finding will carry a scope or
  // rule other than its check's default, or a bare form. Each is pinned here, before the checks
  // change, as the cases above are.
  // Dropping the tracks folder also leaves the four track names in the process and its phase
  // resolving to nothing; those lines are the references check's.
  { check: "the container holds what the types imply", name: "owner without an owned folder", changes: [dropUnder("model/processes/delivery/tracks/")],
    failures: [
      "model/processes/delivery/ is missing tracks/ — process's schema requires ## Tracks, which lists it",
      'model/processes/delivery/delivery.md: `Track` in "## Tracks" is declared `ref → track` and says "Code", which names no entity in model/; a declared reference must resolve (R4)',
      'model/processes/delivery/delivery.md: `Track` in "## Tracks" is declared `ref → track` and says "Docs", which names no entity in model/; a declared reference must resolve (R4)',
      'model/processes/delivery/phases/build.md: `### Code` in "## Activities" is declared `ref → track` and says "Code", which names no entity in model/; a declared reference must resolve (R4)',
      'model/processes/delivery/phases/build.md: `### Docs` in "## Activities" is declared `ref → track` and says "Docs", which names no entity in model/; a declared reference must resolve (R4)',
    ] },
  { check: "references resolve", name: "by: blank type", changes: [edit(DS, "| `Type` | Yes | string |", "| `Type` | No | string |"), edit(DEC, "| experience | Splitting the billing domain |", "| | Splitting the billing domain |")],
    failures: ['model/decisions/2022-billing-leaves-the-monolith.md: `Entity` in "## Bears on" says "Splitting the billing domain", and `Type` in "## Bears on" is blank; a name with no type cannot resolve (R4)'] },
  { check: "the instance is held to what the schemas declare", name: "enum column with no list", changes: [edit(GS, "| `Place` | Yes | enum | `Lead`, `Deputy`, `Member` or `Staff`. The person's place", "| `Place` | Yes | enum | Lead, Deputy, Member or Staff. The person's place")],
    failures: ['packs/organization/group-schema.md: `Place` in "## People" is typed enum and its Description opens with no readable list of backticked values — tokens separated by commas or "or", ending at a period; R8 lists the permitted values where a check can read them'] },
  { check: "the instance is held to what the schemas declare", name: "a qualifier and no reference", changes: [edit(GS, "| `URL` | Yes | string | Where it is |", "| `URL` | Yes | qualifier → job | Where it is |")],
    failures: ['packs/organization/group-schema.md: "## References" declares `URL` as a qualifier and no reference; a qualifier qualifies the edge its row draws, and this table draws none'] },
  { check: "the instance is held to what the schemas declare", name: "two references", changes: [edit(GS, "| `What` | Yes | string |", "| `What` | Yes | ref → job |"), edit(GS, "| `URL` | Yes | string | Where it is |", "| `URL` | Yes | ref → job | Where it is |")],
    failures: ['packs/organization/group-schema.md: "## References" declares 2 references (What, URL); a row draws one edge, so one column names what it points at and the rest qualify it'] },
  { check: "a name of an owned type is one of its owner's own", name: "written outside every owner", changes: [edit(DS, "| `supersedes` | No |", "| `from` | No | ref → experience | The experience the call came out of |\n| `supersedes` | No |"), edit(DEC, "decided: 2022-01\n", "decided: 2022-01\nfrom: Splitting the billing domain\n")],
    failures: ['model/decisions/2022-billing-leaves-the-monolith.md: `from` says "Splitting the billing domain", written outside every profile; experience entities are named only within the profile that owns them, so this names nothing (R4)'] },
  { check: "a section holds the kind of list its schema declares", name: "a table and a list kind", changes: [edit(GS, "| `## People` | No | Table. The people", "| `## People` | No | Table. Bulleted. The people")],
    failures: ['packs/organization/group-schema.md: "## People" says Table. and then Bulleted., and a table holds rows, not a list; a kind follows `Grouped.` or stands alone (R9)'] },
  { check: "a cell agrees with its row where the schema says it does", name: "a column of no type", changes: [edit(SYS, "| `Via` | No | string | How it is carried", "| `Via` | No | string | `provided-by` lists `System`. How it is carried")],
    failures: ['packs/landscape/system-schema.md: `provided-by` lists `System`, on `Via` in "## Connects to", but `Via` is not declared `qualifier → <type>` of a type with a schema here (R9)'] },
  { check: "a cell agrees with its row where the schema says it does", name: "a field the target does not declare", changes: [edit(SYS, "`realizes` lists `Concept`.", "`realises` lists `Concept`.")],
    failures: ['packs/landscape/system-schema.md: `realises` lists `Concept`, on `Data object` in "## Holds", but data-object-schema.md declares no field `realises` as `ref` or `array of ref` (R9)'] },
  { check: "a cell agrees with its row where the schema says it does", name: "a by column that is no reference", changes: [edit(SYS, "`realizes` lists `Concept`.", "`realizes` lists `Access`.")],
    failures: ['packs/landscape/system-schema.md: `realizes` lists `Access`, on `Data object` in "## Holds", but that table declares no column `Access` as a reference (R9)'] },
  { check: "a cell agrees with its row where the schema says it does", name: "two that can never agree", changes: [edit(SYS, "`provided-by` lists `System`.", "`provided-by` lists `Carries`.")],
    failures: ['packs/landscape/system-schema.md: `provided-by` lists `Carries`, on `Service` in "## Connects to", but `Carries` names a concept and `provided-by` lists system entities, so the two can never agree (R9)'] },
  { check: "a table standing under another references what it references", name: "under no table section", changes: [edit(PS, "Table. Under `## Skills`.", "Table. Under `## Talents`.")],
    failures: ['core/profile-schema.md: "## Evidence" says Under `## Talents`, but the schema declares no table section "## Talents" (R9)'] },
  { check: "a table standing under another references what it references", name: "no reference column", changes: [edit(GS, "| `## References` | No | Table. What a reader", "| `## References` | No | Table. Under `## People`. What a reader")],
    failures: ['packs/organization/group-schema.md: "## References" says Under `## People`, but "## References" declares no `ref → <type>` column to stand under or be stood under by (R9)'] },
  { check: "a table standing under another references what it references", name: "two kinds", changes: [edit(GS, "| `## Openings` | No | Table. The positions", "| `## Openings` | No | Table. Under `## People`. The positions")],
    failures: ['packs/organization/group-schema.md: "## Openings" says Under `## People`, but the one references job entities and the other profile, so neither can stand under the other (R9)'] },
  { check: "enum values are listed, and written values are among them", name: "a field with no list", changes: [edit("core/kpi-schema.md", "| `direction` | Yes | enum | `lower`, `higher` or `target`.", "| `direction` | Yes | enum | lower, higher or target.")],
    failures: ['core/kpi-schema.md: `direction` is typed enum and its Description opens with no readable list of backticked values — tokens separated by commas or "or", ending at a period; R8 lists the permitted values where a check can read them'] },
  // The identifier page's own format is judged twice: by the id check, and as an enum by the enum check.
  { check: "every entity carries an id in the declared format, and no two share one", name: "the identifier page itself", changes: [edit("model/identifier.md", "format: uuidv7", "format: uuid9")],
    failures: [
      'model/identifier.md: `format` is "uuid9"; it is `uuidv7` or `pattern` (R18)',
      'model/identifier.md: `format` is "uuid9", and identifier-schema.md permits `uuidv7`, `pattern` (R8)',
    ] },
  // Two files of one H1 share its name as well as its derived filename.
  { check: "filenames derive, or take the form their schema states", name: "both derive", changes: [copy(BR, "model/features/Billing-Run.md", ["id: 01a0c25c-19f8-7b2b-81c4-d2dd9f850e9c", `id: ${FRESH}`])],
    failures: [
      'two feature files share the canonical name "Billing run": model/features/Billing-Run.md and model/features/billing-run.md; two entities of one type may not share a name (R2)',
      'model/features/Billing-Run.md: derives to "billing-run.md" from its H1 "Billing run"',
      'model/features/billing-run.md and model/features/Billing-Run.md both derive to "billing-run.md"',
    ] },
  { check: "a replaced entity carries one status, and not the one most others carry", name: "replaced with two statuses",
    changes: [copy(DEC, "model/decisions/2023-billing-leaves-again.md", [DEC_ID, FRESH], ["# Billing leaves the monolith", "# Billing leaves again"], ["decided: 2022-01\n", "decided: 2023-01\nsupersedes:\n  - Billing leaves the monolith\n"], ["status: Standing", "status: Revised"]),
              copy(DEC, "model/decisions/2024-billing-leaves-a-third-time.md", [DEC_ID, FRESH2], ["# Billing leaves the monolith", "# Billing leaves a third time"], ["decided: 2022-01\n", "decided: 2024-01\nsupersedes:\n  - Billing leaves again\n"])],
    failures: ['the decision entities another names in `supersedes` carry 2 values of `status`: "Standing" (model/decisions/2022-billing-leaves-the-monolith.md); "Revised" (model/decisions/2023-billing-leaves-again.md); a replaced decision carries one (R16)'] },
];

// The checks as instanceChecks returns them, read once for their names, rules and scopes.
const CHECKS = instanceChecks({ files: new Map(), fail() {} });
const RULE_OF = new Map(CHECKS.map((c) => [c.name, c.rule]));

// The reach each check that can raise a failure declares by default: the design's section 4 for
// its 52, the spec's proposal for the eleven added since.
const PAGE = "page", REFERENCE = "reference", CROSS = "cross-page", SCHEMA = "schema";
const SCOPE = {
  "the container holds what the types imply": SCHEMA,
  "references resolve": REFERENCE,
  "the instance is held to what the schemas declare": PAGE,
  "a repeated reference in a table names the role each row plays": PAGE,
  "an entity names another by its canonical name, never by a link to its file": PAGE,
  "a name is unique within its type, or within its owner": CROSS,
  "a name of an owned type is one of its owner's own": REFERENCE,
  "a section holds the kind of list its schema declares": PAGE,
  "a required table section carries at least one row": PAGE,
  "a cell agrees with its row where the schema says it does": CROSS,
  "a table standing under another references what it references": PAGE,
  "an owner's table of what it owns lists all of it, each once": CROSS,
  "an owner's table of what it owns is a table, in the order the owned give": CROSS,
  "a row that names its own kind of entity names this one or one before it": CROSS,
  "two entities of a ranked type do not share a rank": CROSS,
  "a label is a token, and no two on one page are the same": PAGE,
  "a branch's label begins with the label it branches from": PAGE,
  "a realized page shows what its level asks": CROSS,
  "grouped headings follow the rank of what they name": CROSS,
  "a grouped section's items stand under its headings": CROSS,
  "frontmatter fields are declared": PAGE,
  "a frontmatter key appears once": PAGE,
  "list fields are block sequences": PAGE,
  "required frontmatter fields are present": PAGE,
  "every entity carries an id in the declared format, and no two share one": PAGE,
  "every schema carries an id, and no two share one": SCHEMA,
  "the model names its language as a language tag": PAGE,
  "required list fields carry at least one item": PAGE,
  "required sections are present": PAGE,
  "enum values are listed, and written values are among them": PAGE,
  "date fields carry a date in one of the three forms": PAGE,
  "an image field names a square picture beside its page, and every image is named": PAGE,
  "filenames derive, or take the form their schema states": PAGE,
  "a unit names only what it may": SCHEMA,
  "a relation is written on one side only": CROSS,
  "a row never names its own page": PAGE,
  "a field yields to the field whose page says the same": REFERENCE,
  "a row fills exactly one of the columns its schema pairs": PAGE,
  "a split says its question, or that every path is taken": PAGE,
  "a section that names one thing holds one row": PAGE,
  "a reference names an entity of the kind its schema says": CROSS,
  "a chain of one type never returns to where it starts": CROSS,
  "a flow runs from a start to an end": CROSS,
  "a flow has one plain start at most": CROSS,
  "a start is led to by nothing, an end leads nowhere, and a join stands where paths meet": CROSS,
  "a field or a section stands only where the page's kind allows it": CROSS,
  "a field stands only beside what it says something of": PAGE,
  "a message goes to another flow and lands on a step that receives": CROSS,
  "a page that is the inside of another agrees with it": CROSS,
  "a one-level field names a page that leaves it empty": CROSS,
  "what a page names in a field stands at its level or below": CROSS,
  "an entity is named in a field or a column by one page at most": CROSS,
  "a page under one that carries a value carries it too": CROSS,
  "a field that runs inside a set runs only from and to what is in it": CROSS,
  "a table row names an entity that carries what the row needs": CROSS,
  "a table that names one kind of entity names the other beside it": CROSS,
  "a table names only what the page's other table names, each as its column asks, once": CROSS,
  "at most one entity holds a value in a table": PAGE,
  "the rows of one entity in a table carry one value": PAGE,
  "an entity that gathers others gathers enough of them": CROSS,
  "a rule binds more than one, or a control enforces it": CROSS,
  "a control holds the gap of another toward what that one is for": CROSS,
  "a replaced entity carries one status, and not the one most others carry": CROSS,
};

// What a case's findings carry beyond the default, keyed by its test title. One object is every
// finding of the case; a list gives one per line. `bare` takes `path` with it, since a bare line
// does not open with the path it is about.
const OVERRIDES = {
  "the container holds what the types imply: stray at the top": { bare: true, path: "model/strays.md" },
  "the container holds what the types imply: singular missing": { bare: true, path: "model/localization.md", held: true },
  "the container holds what the types imply: not markdown": { bare: true, path: "model/features/notes.txt" },
  "the container holds what the types imply: not owned here": { bare: true, path: "model/profiles/tomas-reyes/notes", rule: "R5" },
  "the container holds what the types imply: readme in an owner": { bare: true, path: "model/profiles/tomas-reyes/README.md" },
  "the container holds what the types imply: no container": { bare: true, path: "model", held: true },
  "the container holds what the types imply: owner without its file": { bare: true, path: "model/profiles/ghost", held: true },
  "the container holds what the types imply: owner without an owned folder": [{ bare: true, path: "model/processes/delivery", held: true }, ...Array(4).fill({ check: "references resolve" })],
  "references resolve: wrong type": { related: ["model/products/billing-console.md"] },
  "references resolve: a list where one is named": { scope: PAGE, rule: "R9" },
  "references resolve: by: unknown type": { scope: PAGE },
  "references resolve: by: nothing owns": { scope: PAGE },
  "references resolve: by: no owner": { scope: PAGE },
  "references resolve: by: blank type": { scope: PAGE },
  "the instance is held to what the schemas declare: date cell": { rule: "R9" },
  "the instance is held to what the schemas declare: enum cell": { rule: "R8" },
  "the instance is held to what the schemas declare: enum column with no list": { scope: SCHEMA, rule: "R8" },
  "the instance is held to what the schemas declare: a qualifier and no reference": { scope: SCHEMA },
  "the instance is held to what the schemas declare: two references": { scope: SCHEMA },
  "a name is unique within its type, or within its owner: two of a type": { bare: true, path: DEC, related: ["model/decisions/2023-billing-leaves-the-monolith.md"] },
  "a name is unique within its type, or within its owner: two within an owner": { related: ["model/profiles/mira-halvorsen/experiences/2022-beacon-systems-again.md"] },
  "a name of an owned type is one of its owner's own: written outside every owner": { scope: PAGE, rule: "R4" },
  "a section holds the kind of list its schema declares: a table and a list kind": { scope: SCHEMA, rule: "R9" },
  "a cell agrees with its row where the schema says it does: default": { related: [EXP] },
  "a cell agrees with its row where the schema says it does: a column of no type": { scope: SCHEMA, rule: "R9" },
  "a cell agrees with its row where the schema says it does: a field the target does not declare": { scope: SCHEMA, rule: "R9" },
  "a cell agrees with its row where the schema says it does: a by column that is no reference": { scope: SCHEMA, rule: "R9" },
  "a cell agrees with its row where the schema says it does: two that can never agree": { scope: SCHEMA, rule: "R9" },
  "a table standing under another references what it references: under no table section": { scope: SCHEMA, rule: "R9" },
  "a table standing under another references what it references: no reference column": { scope: SCHEMA, rule: "R9" },
  "a table standing under another references what it references: two kinds": { scope: SCHEMA, rule: "R9" },
  "an owner's table of what it owns lists all of it, each once: twice": { scope: PAGE },
  "an owner's table of what it owns lists all of it, each once: missing": { related: ["model/processes/delivery/tracks/docs.md"] },
  "an owner's table of what it owns is a table, in the order the owned give: no table": { scope: PAGE },
  "an owner's table of what it owns is a table, in the order the owned give: order": { related: [BUILD, RELEASE] },
  "an owner's table of what it owns is a table, in the order the owned give: last leads on": { related: [RELEASE] },
  "a row that names its own kind of entity names this one or one before it: default": { related: [RELEASE] },
  "two entities of a ranked type do not share a rank: default": { bare: true, path: ENG, related: [PRODUCT] },
  "a realized page shows what its level asks: no row": { related: ["model/use-case-realizations/main-scenario-runs.md"] },
  "a realized page shows what its level asks: sections and no field": { scope: PAGE },
  "a realized page shows what its level asks: field and no section": { scope: PAGE },
  "grouped headings follow the rank of what they name: reversed": { related: ["model/achievement-kinds/delivery.md", "model/achievement-kinds/results.md"] },
  "grouped headings follow the rank of what they name: twice": { scope: REFERENCE },
  "every entity carries an id in the declared format, and no two share one: wrong format": { scope: CROSS, related: ["model/identifier.md"] },
  "every entity carries an id in the declared format, and no two share one: shared": { scope: CROSS, related: [DEC] },
  "every schema carries an id, and no two share one: extra": { rule: "R9" },
  "every schema carries an id, and no two share one: shared": { related: ["core/decision-schema.md"] },
  "enum values are listed, and written values are among them: a field with no list": { scope: SCHEMA },
  "an image field names a square picture beside its page, and every image is named: no file": { scope: REFERENCE },
  "an image field names a square picture beside its page, and every image is named: read as text": { scope: SCHEMA },
  "an image field names a square picture beside its page, and every image is named: not a png": { scope: SCHEMA },
  "an image field names a square picture beside its page, and every image is named: a jpeg named png": { scope: SCHEMA },
  "an image field names a square picture beside its page, and every image is named: not square": { scope: SCHEMA },
  "an image field names a square picture beside its page, and every image is named: too small": { scope: SCHEMA },
  "an image field names a square picture beside its page, and every image is named: too heavy": { scope: SCHEMA },
  "an image field names a square picture beside its page, and every image is named: named by no page": { scope: SCHEMA, held: true },
  "every entity carries an id in the declared format, and no two share one: the identifier page itself": [{}, { check: "enum values are listed, and written values are among them" }],
  "filenames derive, or take the form their schema states: no H1": { rule: "R2" },
  "filenames derive, or take the form their schema states: both derive": [
    { check: "a name is unique within its type, or within its owner", bare: true, path: "model/features/Billing-Run.md", related: ["model/features/billing-run.md"] },
    {},
    { scope: CROSS, bare: true, path: "model/features/billing-run.md", related: ["model/features/Billing-Run.md"] },
  ],
  "a relation is written on one side only: default": { bare: true, path: "model/concepts/contract.md", related: ["model/concepts/invoice.md"] },
  "a flow runs from a start to an end: no start": [{}, { check: "an entity that gathers others gathers enough of them" }],
  "a flow has one plain start at most: default": { related: [`${FLOW}/steps/specification-approved-again.md`, SA] },
  "a start is led to by nothing, an end leads nowhere, and a join stands where paths meet: led to a start": { related: [SA] },
  "a start is led to by nothing, an end leads nowhere, and a join stands where paths meet: an end leads on": { related: ["model/step-kinds/message-sent.md"] },
  "a start is led to by nothing, an end leads nowhere, and a join stands where paths meet: an end asks": { related: ["model/step-kinds/message-sent.md"] },
  "a field or a section stands only where the page's kind allows it: on another kind": { related: ["model/step-kinds/task.md"] },
  "a field or a section stands only where the page's kind allows it: none where always": { related: ["model/step-kinds/message-sent.md"] },
  "a message goes to another flow and lands on a step that receives: own flow": { scope: REFERENCE, related: [RTC] },
  "a message goes to another flow and lands on a step that receives: lands on a task": { related: ["model/flows/publish-a-release/steps/publish-the-page.md"] },
  "a page that is the inside of another agrees with it: a lane the phase does not name": { related: [`${FLOW}/build-a-change.md`, BUILD, "model/seats/release-manager.md"] },
  "a page that is the inside of another agrees with it: a seat no lane has": { related: [BUILD, "model/seats/reviewer.md"] },
  "a one-level field names a page that leaves it empty: default": { bare: true, path: BILLING, related: [MAILER] },
  "what a page names in a field stands at its level or below: default": { related: [FIND] },
  "a chain of one type never returns to where it starts: default": { related: [PRODUCT] },
  "an entity is named in a field or a column by one page at most: a person in two units": { bare: true, path: ENG, related: [PRODUCT] },
  "an entity is named in a field or a column by one page at most: a job guided twice": { bare: true, path: ENG, related: [PRODUCT] },
  "an entity is named in a field or a column by one page at most: two masters": { bare: true, path: BILLING, related: [MAILER] },
  "a page under one that carries a value carries it too: default": { related: ["model/groups/legal.md"] },
  "a field that runs inside a set runs only from and to what is in it: names outside the set": { related: [TEAM] },
  "a table row names an entity that carries what the row needs: a lead": { related: [AI] },
  "a table row names an entity that carries what the row needs: in the line": { related: [AI] },
  "a table that names one kind of entity names the other beside it: default": { related: [AI, "model/profiles/build-agent/build-agent.md"] },
  "a table names only what the page's other table names, each as its column asks, once: not a person of the group": { related: ["model/profiles/ines-marchetti/ines-marchetti.md"] },
  "a table names only what the page's other table names, each as its column asks, once: not an agent": { related: ["model/profiles/tomas-reyes/tomas-reyes.md"] },
  "a page that is the inside of another agrees with it: a deliverable no step writes": { related: [BUILD] },
  "a reference names an entity of the kind its schema says: another page": { related: ["model/bounded-contexts/tasks/concept-designs/task-link.md"] },
  "a table names only what the page's other table names, each as its column asks, once: twice": { scope: PAGE },
  "a control holds the gap of another toward what that one is for: itself": { scope: PAGE },
  "a replaced entity carries one status, and not the one most others carry: default": { related: ["model/decisions/2023-billing-leaves-again.md"] },
  "a replaced entity carries one status, and not the one most others carry: replaced with two statuses": { bare: true, path: DEC, related: ["model/decisions/2023-billing-leaves-again.md"] },
};

// Whether a reader that loads pages in batches holds a finding of each reach until the batch is
// complete (design §4); the five schema findings a later file or page can clear say so above.
const HELD = { [PAGE]: false, [REFERENCE]: true, [CROSS]: true, [SCHEMA]: false };

const titleOf = (c) => `${c.check}: ${c.name ?? "default"}`;

// The findings a case's golden lines are, with the case's overrides laid over the defaults.
const expectedOf = (c) =>
  c.failures.map((line, i) => {
    const f = OVERRIDES[titleOf(c)];
    const o = (Array.isArray(f) ? f[i] : f) ?? {};
    const check = o.check ?? c.check;
    const path = o.path ?? line.slice(0, line.indexOf(": "));
    if (!o.bare) assert.ok(line.startsWith(`${path}: `), `the golden line opens with ${path}: `);
    const scope = o.scope ?? SCOPE[check];
    return { path, related: o.related ?? [], check, rule: o.rule ?? RULE_OF.get(check), scope, held: o.held ?? HELD[scope], message: o.bare ? line : line.slice(path.length + 2), bare: o.bare ?? false };
  });
const shapeOf = (f) => ({ path: f.path, related: f.related ?? [], check: f.check, rule: f.rule, scope: f.scope, held: f.held, message: f.message, bare: f.bare ?? false });

test("the example raises nothing, so each case below raises only what its change breaks", () => {
  const { failures, findings } = run(tree());
  assert.deepEqual(failures, []);
  assert.deepEqual(findings, []);
});

test("the beacon graph raises nothing either, for the cases that break the software pack's checks", () => {
  const { failures, findings } = runGraph(graphTree());
  assert.deepEqual(failures, []);
  assert.deepEqual(findings, []);
});

test("every check that can fail has a case here", () => {
  const owed = CHECKS.filter((c) => !c.notes).map((c) => c.name);
  const covered = new Set(CASES.map((c) => c.check));
  assert.deepEqual(owed.filter((n) => !covered.has(n)), []);
  assert.deepEqual([...covered].filter((n) => !owed.includes(n)), []);
});

test("every override names a case, so none is left behind when a case is renamed", () => {
  const titles = new Set(CASES.map(titleOf));
  assert.deepEqual(Object.keys(OVERRIDES).filter((t) => !titles.has(t)), []);
});

for (const c of CASES)
  test(titleOf(c), () => {
    const files = c.graph ? graphTree(...c.changes) : tree(...c.changes);
    if (!c.failures) assert.fail(`GOLDEN ${JSON.stringify(goldenOf(files, c.graph))}`);
    const { failures, findings } = c.graph ? runGraph(files) : run(files);
    assert.deepEqual(failures, c.failures);
    assert.deepEqual(findings.map(shapeOf), expectedOf(c));
  });

// --- Each check declares its reach (AC-3, AC-4, AC-9) ------------------------------------------

test("each check that can raise a failure declares the reach SCOPE gives it", () => {
  const owed = CHECKS.filter((c) => !c.notes);
  assert.deepEqual(owed.map((c) => c.name).sort(), Object.keys(SCOPE).sort());
  assert.deepEqual(Object.fromEntries(owed.map((c) => [c.name, c.scope])), Object.fromEntries(owed.map((c) => [c.name, SCOPE[c.name]])));
});

test("every check that can raise a failure declares a scope", () => {
  assert.deepEqual(undeclaredScopes(CHECKS), []);
});

test("the scope validator names exactly the checks that declare no scope or one that is none", () => {
  const noop = () => {};
  const checks = [
    { name: "declares page", rule: "R16", scope: "page", run: noop },
    { name: "declares none", rule: "R16", run: noop },
    { name: "declares global", rule: "R16", scope: "global", run: noop },
    { name: "only notes", rule: "R16", notes: true, run: noop },
  ];
  assert.deepEqual(undeclaredScopes(checks), ["declares none", "declares global"]);
});

// --- Note-only checks raise no finding (AC-7) --------------------------------------------------

for (const [name, changes, opens] of [
  ["a seat's required skill its holder does not claim", [edit("model/seats/backend-engineer.md", "  - Java Programming\n", "  - Java Programming\n  - Product Discovery\n")], "gap "],
  ["a page repeating the company's address", [edit(MIRA, "location: Bergen", "location: Rotterdam, Netherlands")], `${MIRA}: \`location\``],
  ["a date that expires once it has passed", [edit("model/strategic-objectives/support-stops-explaining-invoices.md", "horizon: 2027-06", "horizon: 2026-06")], "model/strategic-objectives/support-stops-explaining-invoices.md: `horizon`"],
])
  test(`a note raises no finding: ${name}`, () => {
    const { failures, findings, notes } = run(tree(...changes));
    assert.ok(notes.length > 0 && notes.every((n) => n.startsWith(opens)), JSON.stringify(notes));
    assert.deepEqual(failures, []);
    assert.deepEqual(findings, []);
  });

// --- A caller's own fail collector, and no check that bypasses emit (AC-8) ---------------------

// One line of each shape: ordinary, with no rule at the end, bare with a path and no colon, bare
// with no path.
const SHAPES = [
  edit(BR, "  - Contract\n", "  - Contrakt\n"),
  edit(BR, "source: Local\n", "source: Local\ncolour: red\n"),
  put("model/strays.md", "# Stray\n"),
  edit(ENG, "rank: 20", "rank: 30"),
];
const options = { core: "core", model: "model", packs: examplePacks, today: TODAY };

test("a caller's own fail collector receives the legacy lines and nothing else", () => {
  const files = tree(...SHAPES);
  /** @type {unknown[][]} */
  const calls = [];
  for (const check of instanceChecks({ files, ...options, fail: (...args) => calls.push(args) })) check.run();
  const { failures } = run(files);
  assert.equal(failures.length, 4);
  assert.ok(calls.every((args) => args.length === 1 && typeof args[0] === "string"), "fail is called with one string");
  assert.deepEqual(calls.map((args) => args[0]), failures);
});

test("with a finding callback, the lines and the findings arrive in the same order", () => {
  const files = tree(...SHAPES);
  /** @type {string[]} */
  const lines = [];
  /** @type {any[]} */
  const records = [];
  for (const check of instanceChecks({ files, ...options, fail: (m) => lines.push(m), finding: (r) => records.push(r) })) check.run();
  const { failures, findings } = run(files);
  assert.deepEqual(lines, failures);
  assert.deepEqual(records, findings);
});

test("no check in instanceChecks calls fail itself, so none can raise a failure without a finding", () => {
  const source = fs.readFileSync(new URL("../lib/checks.mjs", import.meta.url), "utf8");
  const start = source.indexOf("export function instanceChecks(");
  assert.ok(start >= 0, "instanceChecks is exported");
  // The body begins after the parameter list, where the `fail` of the signature and its binding
  // to `legacyFail` stand, and ends at the function's closing brace in the first column.
  const open = source.indexOf(") {\n", start) + 4;
  const close = source.indexOf("\n}\n", open);
  const body = source.slice(open, close).split("\n");
  assert.ok(body.length > 1000, "the scan reads the whole body");
  const bypass = body.map((line, n) => ({ line, n })).filter(({ line }) => /(?<![\w.$])fail\(/.test(line));
  assert.deepEqual(bypass.map(({ line }) => line.trim()), []);
});

// --- The declarations (AC-10) ------------------------------------------------------------------

test("the declarations publish Finding, Check.scope, the finding callback and findings", () => {
  const dts = fs.readFileSync(new URL("../types/lib/checks.d.mts", import.meta.url), "utf8");
  const finding = dts.match(/export type Finding = \{([^}]*)\};/)?.[1];
  assert.ok(finding, "Finding is exported");
  for (const field of ["path: string;", "related?: string[];", "check: string;", "rule: string;", 'scope: "page" | "reference" | "cross-page" | "schema";', "held: boolean;", "message: string;", "bare?: true;"])
    assert.ok(finding.includes(field), `Finding carries ${field}`);
  const check = dts.match(/export type Check = \{([^}]*)\};/)?.[1];
  assert.ok(check?.includes('scope?: "page" | "reference" | "cross-page" | "schema";'), "Check carries an optional scope");
  assert.match(dts, /finding\?: \(record: Finding\) => void;/);
  assert.match(dts, /findings: Finding\[\];/);
});
