// The checks that are about an instance — any instance — rather than about this repository.
//
// Pure, and fed a map of path → text, or path → bytes for a file `IMAGE_FILE` matches, the way
// `instance.mjs` is: an instance's CI, a developer's
// shell and `verify/check.mjs` all build that map their own way, and none of them hands this
// file a directory to walk. That is not only symmetry with the parser. A check that reads the
// filesystem itself has to decide what to do when a path is a file where a folder was expected,
// and the honest answer is a failure naming the path — which is easy to write and easy to
// forget, and forgetting it raised `ENOTDIR` on the first real instance these checks met: a
// stack trace that cites no rule and names no file. A map has no such case to forget.
//
// The schemas come from the map too, under `core`, which is the point of shipping this at all:
// an instance sits on the version of core it vendored and is held to that one. Reading the
// schemas from this package would re-validate somebody's repository against rules it never
// adopted, the moment they took a newer release.


// The first import: the readers of what a Description may open with live beside the parser's
// reader of a Type cell, so that a check, a consumer and a diagram read a declaration one way.
// They are pure functions of a string, and nothing here reads a file because of them.
import { listingOf, listsDeclarationOf, underDeclarationOf, listKindOf, enumTokensOf, IMAGE_FILE, bytesOf, declarationOf, unquote } from "./instance.mjs";
// And the readers of an id and of the format the identifier file declares (R18), which the CLI's
// `id` and `ids` read the same way. They too are pure functions of a string.
import { UUIDV7, idOf, idFormatOf } from "./ids.mjs";
// And the reader of the language a model is written in (R14), pure as the others are.
import { localizationOf } from "./localization.mjs";

// enumTokensOf is read in the parser's module, beside the other readers of a Description, and
// offered here too, where consumers already import it from. IMAGE_FILE is the parser's for the
// same reason: `imagesOf` beside it and every reader of an instance decide by it.
export { enumTokensOf, IMAGE_FILE };

/** @typedef {import("./instance.mjs").InstanceFiles} InstanceFiles */
/** @typedef {import("./instance.mjs").InstanceGraph} InstanceGraph */
/** @typedef {import("./history.mjs").PageChange} PageChange */
/** @typedef {import("./history.mjs").DeletedPage} DeletedPage */

/**
 * One place a page carries labels cited from outside the model: the section, and the table
 * column or the `###` heading that holds them.
 * @typedef {{ section: string, column?: string, heading?: boolean }} LabelPlace
 */

/**
 * A type as this release ships it: its folder, with `<placeholder>` segments for its owners, or
 * its one file; what owns it and what it owns; how prose writes it where its id will not do; and
 * the form its filename takes where R12's default does not hold.
 * @typedef {object} TypeEntry
 * @property {string} type
 * @property {string} [folder]
 * @property {string} [file]
 * @property {string} [owner]
 * @property {string[]} [owns]
 * @property {string} [noun]
 * @property {{ year: string, rest: string }} [filename]
 * @property {LabelPlace | LabelPlace[]} [labels] Where a page carries labels cited from outside the model: one place, or several, whose labels share the page and so are unique across all of them.
 * @property {{ section: string, column: string }} [oneSided] A reference column written on one side only: no two entities of the type each name the other in it.
 * @property {{ section: string, column: string }} [notSelf] A reference column of the `section` table that never names the page it is on: a system does not connect to itself.
 * @property {{ field: string, unless: string }} [yields] A field written only on a page that leaves `unless` empty: `vendor` yields to `processor`, since the processor's page says who makes the system.
 * @property {{ section: string, columns: string[] }} [oneOf] A table whose every row fills exactly one of `columns`.
 * @property {{ field: string, kind: string } | { section: string, column: string, kind: string }} [refKind] A reference field, or a reference column of a section's table, whose target carries this value in its own `kind`.
 * @property {string | string[]} [acyclic] A field naming entities of the page's own type, `ref → <type>` or `array of ref → <type>`, whose chain from any page never returns to a page already on it, or several such fields, each its own chain; an edge the type's `within` does not admit is that check's and is not followed.
 * @property {string} [flat] A field naming an entity of the page's own type that is one level deep: the entity named carries the field empty, so a copy is never a copy of a copy.
 * @property {{ field: string, by: string }} [descends] A field naming entities of the page's own type, each of which carries in the enum field `by` a token at the page's own place in its schema's list or after it, the list read from the top down. A value off the list is R8's, and a name that resolves to nothing R4's, and neither is compared.
 * @property {{ section: string, column: string, from: { section: string, column: string } }} [branches] A table whose labels each begin with a label of the `from` table's column and go on with one lowercase letter: an extension `2a` branches from step `2`. A label that is no token is the label check's and is not read here.
 * @property {{ section: string, column: string, via: string, by: string, starts: string[], ends: string[], closed: string[], join: string, alone?: string[] }} [path] The path the pages of one owner draw along the `column` of their `section` table, each page's `via` entity carrying in its enum field `by` a token that makes the page a start (`starts`) or an end (`ends`), with the fields an end never carries (`closed`) and the field that waits for every page leading in (`join`), and holds three norms with it: an owner with pages has a start and an end, every page lies on a path from a start to an end, and nothing leads to a start and nothing out of an end; a break is told where it is, a page that reaches no end only where every page it reaches reaches it back and one no start reaches only where it reaches every page leading to it; a `via` naming nothing, a token off its list and a row naming no page of the owner are R4's, R8's and R5's findings, and the owner's path waits on them. The tokens in `alone` each make at most one page of an owner, as a flow has one plain start.
 * @property {{ section: string, column: string, question: string, split: string }} [splits] How a page's `section` table splits its path: the page writes its `question` field and each row answers it in `column`, one answer to a row, or writes its `split` field and every row is taken, never both and never neither where the table has more than one row, and either only where the table names more than one page, each in one row; a table off the schema's header is the column check's and is not read.
 * @property {{ places: ({ field: string } | { section: string })[], via: string, by: string, in: string[], always?: string[] }[]} [standsOn] The places, fields written with a value or sections holding a row, that stand only on a page whose `via` entity carries in its enum field `by` a token among `in`, and the tokens in `always` whose pages carry at least one of them; a `via` naming nothing and a token off its list are R4's and R8's findings, and the page waits on them, and a section holding a table off the schema's header is the column check's and leaves `always` unjudged on the page.
 * @property {{ field: string, places: ({ field: string } | { section: string })[] }[]} [about] A field that says something of other places, fields written with a value or sections holding a row, and so is written only on a page where at least one of them stands: a step names its message only where it sends or receives one; a section holding a table off the schema's header is the column check's and leaves the field unjudged on the page.
 * @property {{ section: string, type: string, entity: string, owner: string, via: string, by: string, lands: string[], or: string }} [sends] On an owned type, the messages a page sends, one to a row of its `section` table naming in `type` the page's own type or its owner's, in `entity` a page or an owner, and in `owner` the owner of a page: each goes to an owner other than the page's own and lands on a page whose `via` entity carries in its enum field `by` a token among `lands`, and every page carrying such a token is named by a row or writes `or`; a row that resolves to nothing is R4's or R8's and counts only as naming every page whose name is its `entity` and, where its `owner` resolves, every page of that owner, a page whose token cannot be read is not judged for where a message lands, and a table off the schema's header is the column check's and leaves every page unjudged for who sends to it.
 * @property {string} [single] A section whose table holds one row at most; a table off the schema's header is the column check's and is not read.
 * @property {{ section: string, type: string, entity: string, owner: string, is: string,
 *   lanes: { of: string, field: string, among: string[], each: string },
 *   produces: { section: string, column: string, of: string, in: { section: string, column: string }, where: { column: string, is: string } } }} [inside] What a page that is the inside of an entity of type `is`, named by the one row of its `section` table in `entity` with its owner in `owner`, owes it: each owned page of `lanes.of` whose `lanes.field` names an entity of the type that field declares finds it in one of the realized entity's `among` fields, each value of its `each` field is such a page's `lanes.field`, and each cell of its `produces.section` table's `produces.column` is named in `produces.in` by a page of `produces.of` on a row whose `where.column` is `where.is`; a section with more than one row is `single`'s, a row that does not resolve R4's or R8's, a row of another type no claim, a lane that names nothing of that type a name held to nothing, and a page that owns no page of `lanes.of` or none of `produces.of` held to no lane or no deliverable, its inside not written yet.
 * @property {({ field: string, when?: { via: string, field: string, is: string }, until?: string } | { section: string, column: string, where?: { column: string, is: string }, when?: { via: string, field: string, is: string }, until?: string })[]} [once] Where every entity is named by one page of the type at most: in a list field (`field`), or in the `column` of the `section` table, a reference column; with `where`, only rows whose `where.column` cell holds `where.is` count, so one system holds a concept as master while any number read it; with `when`, only pages whose field `via` names an entity carrying `field` with the value `is` count; with `until`, a page whose date field of that name has passed, read as R9 reads an `end`, is not counted.
 * @property {{ field: string, when: { via: string, field: string, is: string }, until?: string }} [within] A field that is written only on a page satisfying `when`, and names only an entity that does: the field `via` names an entity carrying `field` with the value `is`; with `until`, a page whose date field of that name has not passed names no entity whose date there has passed, and one whose date has passed is held to `when` all the same.
 * @property {{ field: string, via: string, carries: string, is: string }} [inherits] A field naming an entity of the page's own type whose `via` entity carries `carries: is`, written only on a page whose own `via` entity carries it too; a blank `carries` is not `is`. A page `within` refuses on the same field, and a value R4 or R8 refuses, is that check's and is not read again.
 * @property {{ section: string, column: string, field: string, is: string, when: { column: string, in: string[] } | { via: string, field: string, is: string } }[]} [carries] Table rows whose `column` entity carries `field: is`, on a row whose `when.column` holds one of `when.in`, or on every row of a page whose `when.via` entity carries `when.field: is`.
 * @property {{ section: string, in: { section: string, column: string }, columns: { column: string, field: string, is: string }[] }} [among] A `section` table each of whose `columns` names an entity the page's `in` table names in its column, carrying `field: is`, and whose rows name each combination once. A cell or an entity another check refuses, naming nothing or carrying no declared token, is that check's finding.
 * @property {{ field: string, by: string, section: string, column: string, says: string }} [evidenced] A page that names a level in `field` shows what the level's `by` asks: with `satisfies`, at least one row in the `section` table; with `verifies`, at least one row whose `column` is `verifies`. A page naming `field` has the section `says`, and a page with `says` or `section` names `field`. A `field` naming nothing, a `by` missing or off its tokens and a `column` cell off its tokens are other checks' findings, and the page waits on them for its evidence; the `says` section is required all the same.
 * @property {{ section: string, column: string, field: string, is: string, needs: string, when?: { via: string, field: string, is: string } }} [beside] A table that names an entity carrying `field: is` in `column` names one carrying `field: needs` too; with `when`, only on a page whose `when.via` entity carries `when.field: is`. A row whose entity cannot be judged, a cell naming nothing or an entity whose field is missing or off its tokens, is another check's finding, and the page waits on it.
 * @property {{ section: string, column: string, value: string, by: string }} [atMostOne] A table in which at most one distinct `by` entity holds `value` in `column`, so one entity on several rows holding it counts once.
 * @property {{ section: string, by: string, column: string }} [samePer] A table whose rows sharing a value in `by` carry one value in `column`, an enum column: a value outside its tokens is R8's, and a blank one the required-column check's, and neither is compared.
 * @property {{ by: string, field: string, least: number } | { by: string, section: string, column: string, least: number }} [gathers] An entity named by at least `least` entities of the type `by`, in their `field` or, with `section` and `column`, in that column of that section's table, a page once however many rows, unless the instance holds fewer than `least` of them; where the type is owned, only the `by` pages under the same owner count and an owner with fewer than `least` of them holds its entities to nothing, as does one gathered in a column where a `by` page holds a table off the schema's header, the column check's, or a row naming no entity of the type under it, R4's.
 * @property {{ section: string, by: string, field: string }} [binds] An entity whose table `section` names more than one distinct entity, has no rows, or is named by an entity of the type `by` in its `field`.
 * @property {{ field: string, shares: string[] }} [compensated] A list field naming entities of the page's own type, each of which shares at least one value with the page in one of the list fields `shares`: a control holds another's gap only toward a risk or a rule both answer to. A name that is the page's own fails, since nothing holds its own gap; one that resolves to nothing is R4's and is not read.
 * @property {{ field: string, status: string }} [replaced] The entities another names in `field` all carry one value in `status`, and not the value most entities outside them carry.
 * @property {{ when: { field: string, is: string }, field: string, requires: string, section: string, column: string }} [claims] What a page whose `when.field` is `when.is` claims: each entity its `field` names lists in its own `requires` what the page's `section` table names in `column`, and one it does not name is noted as a gap.
 * @property {{ when: { field: string, is: string }, of: string, fields: string[], section: string, column: string, url: string }} [restates] What a page whose `when.field` is `when.is` repeats of the singular type `of`: each of `fields` equal to its, and each URL of the `section` table's `column` equal to its `url` or one of its own rows, is noted.
 * @property {{ moves: string, closing: string }} [kept] A page kept as written once it is on the default branch: the field `moves` is the one that changes, the change that moves it may add one dated sentence at the end of the section `closing`, and the page is never deleted.
 * @property {string} [expires] A date field whose passing is noted: once the period it names has ended, the page is reported without failing.
 */
/**
 * A pipe table as the checks read it: its header row's cells and every row after the separator.
 * @typedef {object} PipeTable
 * @property {string[]} columns
 * @property {string[][]} rows
 */
/**
 * One contiguous pipe block, with the section a column table's caption or a heading table's
 * caption addresses; `table` is null where the block is no valid table.
 * @typedef {object} Block
 * @property {string | null} section
 * @property {string | null} grouped
 * @property {PipeTable | null} table
 */
/**
 * What an image's own bytes say it is.
 * @typedef {object} ImageInfo
 * @property {"png" | "jpeg"} format
 * @property {number} width
 * @property {number} height
 */
/**
 * One check: what it holds, the rule it enforces, how far its verdict reaches by default, and the
 * run that reports through `fail`, or through `note` alone where `notes` is set, so a caller
 * listing the checks can say which never fail. A check with no scope reads as `page`.
 * @typedef {object} Check
 * @property {string} name
 * @property {string} rule
 * @property {"page" | "reference" | "cross-page" | "schema"} [scope]
 * @property {true} [notes]
 * @property {() => void} run
 */
/**
 * One failure as a record: the page it is about, the other pages it read to say so, the check and
 * rule that raised it, how far the verdict reaches, whether a reader that loads pages in batches
 * holds it until the batch is complete, and the message after the path. `bare` marks a line that
 * does not open with `${path}: `, whose message is then the whole line.
 * @typedef {object} Finding
 * @property {string} path
 * @property {string[]} [related]
 * @property {string} check
 * @property {string} rule
 * @property {"page" | "reference" | "cross-page" | "schema"} scope
 * @property {boolean} held
 * @property {string} message
 * @property {true} [bare]
 */

// The one way a check reports a failure. `emit` builds the finding from the running check, hands
// the caller's `fail` the line the finding renders to, and hands `finding` the record; `within`
// wraps a check's run so `emit` knows which check is running. A call overrides the check's scope
// or rule only where its own verdict reaches further or cites another rule. `held` follows the
// scope, a reference or a cross-page finding held and a page or schema finding final, and a call
// overrides it only for a schema finding a file or page that arrives later can clear.
/**
 * @param {(message: string) => void} fail
 * @param {(record: Finding) => void} finding
 */
const reporterOf = (fail, finding) => {
  /** @type {Check | null} */
  let current = null;
  /**
   * @param {string} path
   * @param {string} message
   * @param {{ related?: string[], bare?: boolean, scope?: Finding["scope"], rule?: string, held?: boolean }} [options]
   */
  const emit = (path, message, { related = [], bare = false, scope, rule, held } = {}) => {
    const check = /** @type {Check} */ (current);
    const others = [...new Set(related)].filter((p) => p !== path).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const reach = scope ?? check.scope ?? "page";
    /** @type {Finding} */
    const record = { path, ...(others.length ? { related: others } : {}), check: check.name, rule: rule ?? check.rule, scope: reach, held: held ?? (reach === "reference" || reach === "cross-page"), message, ...(bare ? { bare: /** @type {true} */ (true) } : {}) };
    fail(bare ? message : `${path}: ${message}`);
    finding(record);
  };
  /** @param {Check} check @returns {Check} */
  const within = (check) => ({
    ...check,
    run: () => {
      const outer = current;
      current = check;
      try {
        check.run();
      } finally {
        current = outer;
      }
    },
  });
  return { emit, within };
};

// The slice this release ships. Mirrors spec §4; the folder is stated, never derived.
/** @type {TypeEntry[]} */
export const TYPES = [
  { type: "product", folder: "products" },
  // A product's kind is the instance's own set, as a question kind is, and every product claims
  // one; a kind no product names is vocabulary nobody uses, so it gathers at least one.
  { type: "product-kind", folder: "product-kinds", gathers: { by: "product", field: "kind", least: 1 } },
  { type: "domain", folder: "domains" },
  // A relation between two concepts is written on one side, so no two name each other.
  { type: "concept", folder: "concepts", oneSided: { section: "Relations", column: "Concept" } },
  // A question points at entities of every type and owner and belongs to none, so it sits in
  // the container, as a concept does.
  { type: "question", folder: "questions" },
  // A question's kind is the instance's own set, as an achievement kind is, and every question
  // claims one, so it sits in the container beside the questions it groups.
  { type: "question-kind", folder: "question-kinds", gathers: { by: "question", field: "kind", least: 2 } },
  { type: "feature", folder: "features" },
  { type: "skill", folder: "skills" },
  { type: "value", folder: "values" },
  { type: "proficiency-level", folder: "proficiency-levels" },
  { type: "experience-kind", folder: "experience-kinds" },
  { type: "achievement-kind", folder: "achievement-kinds" },
  { type: "source", folder: "sources" },
  { type: "surface", folder: "surfaces" },
  // An objective's `horizon` passes on a date and not on a change anyone made, so a passed one
  // is noted rather than failed: failing it would break a green default branch overnight.
  { type: "strategic-objective", folder: "strategic-objectives", expires: "horizon" },
  { type: "strategy", folder: "strategies" },
  // A KPI may name the process it measures, and many measure none, so nothing owns it and it
  // sits in the container. `noun` is how the type is written in prose where its id is not: an
  // abbreviation is spelled as it is read, and a folder README derived from `kpis` would not be.
  { type: "kpi", folder: "kpis", noun: "KPI" },
  // A decision bears on entities of every type and owner and belongs to none, so it sits in
  // the container, as a question does; its kind and its status are the instance's own sets,
  // as experience kinds are. The decision's filename takes the form experience states, with
  // `decided` as the year: the folder then sorts as a log.
  { type: "decision-kind", folder: "decision-kinds" },
  { type: "decision-status", folder: "decision-statuses" },
  // A call another supersedes carries the one status the instance keeps for a replaced call, and
  // not the one most calls still standing carry; which status that is, is read from the calls
  // superseded.
  // A call is kept as written: its status is the one field that moves, and the change that drops
  // it may close its consequences with one dated sentence. `ids --range` holds that.
  {
    type: "decision", folder: "decisions", filename: { year: "decided", rest: "chosen" },
    replaced: { field: "supersedes", status: "status" },
    kept: { moves: "status", closing: "Consequences" },
  },
  // A rule, a risk and a control each reach across seats, processes and phases and belong to
  // none of them, so nothing owns any of the three and each is a flat folder.
  // A rule binds more than one seat, process or phase, or a control enforces it; a rule with no
  // rows applies everywhere.
  { type: "rule", folder: "rules", binds: { section: "Applies to", by: "control", field: "enforces" } },
  { type: "risk", folder: "risks" },
  // A control holds the gap of another only toward what that one is for: a risk both mitigate
  // or a rule both enforce.
  { type: "control", folder: "controls", compensated: { field: "compensated-by", shares: ["mitigates", "enforces"] } },
  // A data processor serves several processing activities, an activity uses several processors,
  // and one stored item is set by several surfaces, so nothing owns any of the three.
  { type: "data-processor", folder: "data-processors" },
  { type: "processing-activity", folder: "processing-activities" },
  { type: "stored-item", folder: "stored-items" },
  { type: "seat", folder: "seats" },
  // R5, R6: a process owns its phases and its tracks and cannot be read without them, so it is
  // a folder, as a profile is. R10 puts the owner declaration on the owned side, `phase` and
  // `track`.
  { type: "process", folder: "processes/<process>", owns: ["phase", "track"] },
  // No `filename` form: a phase derives by R12's default, the slug of its H1. Order is the
  // process's `## Phases` table and the `gate-to` chain, never a number on a file.
  { type: "phase", folder: "processes/<process>/phases", owner: "process" },
  // A track is what a phase's `### [Track]` heading names, and a name a file refers to is an
  // entity's (R3). It points at nothing and carries nothing but its name and what it produces.
  { type: "track", folder: "processes/<process>/tracks", owner: "process" },
  // A person who holds a seat claims the skills it requires, and where they do not the gap is a
  // note, never an error; an agent claims nothing. Where identity and a person's page would state
  // the same address, identity holds it, and a repeat is noted; a mail address is two facts.
  {
    type: "profile", folder: "profiles/<profile>", owns: ["experience"],
    claims: { when: { field: "nature", is: "human" }, field: "seats", requires: "requires", section: "Skills", column: "Skill" },
    restates: { when: { field: "nature", is: "human" }, of: "identity", fields: ["location"], section: "Also at", column: "URL", url: "url" },
  },
  {
    type: "experience",
    folder: "profiles/<profile>/experiences",
    owner: "profile",
    // R12's default is the slug of the H1; a type named some other way says so in its own
    // schema, and this one does — the start year, then a slug the author chooses. Chosen, not
    // derived, so what is checkable is the form: the year prefix must be the year in `start`
    // and the rest must be a slug. Stated here for the same reason `folder` is.
    filename: { year: "start", rest: "chosen" },
  },
  // R6, R13: one entity, so a file in the container rather than a folder. `file` instead of
  // `folder` is what tells every check below which shape to expect.
  { type: "identity", file: "identity.md" },
  { type: "vision", file: "vision.md" },
  // A company has one brand, as it has one identity and one vision: a file in the container,
  // named for the type so the H1 is free to be the name the brand goes by.
  { type: "brand", file: "brand.md" },
  // An instance has one way of writing ids (R18), so its declaration is one file in the
  // container, as the brand is, named for the type.
  { type: "identifier", file: "identifier.md" },
  // An instance is written in one language (R14), so its declaration is one file in the
  // container, as the identifier's is, named for the type.
  { type: "localization", file: "localization.md" },
];

export const SINGULAR = /** @type {(TypeEntry & { file: string })[]} */ (TYPES.filter((t) => t.file));
export const PLURAL = /** @type {(TypeEntry & { folder: string })[]} */ (TYPES.filter((t) => t.folder));

// The packs this release ships, each stated as `TYPES` states core's: the folder, the owner and
// the filename form a check needs are written here and never derived from a schema, for the
// reason `TYPES` gives. A pack is a unit beside core, and an instance takes it by name (R20).
/** @type {{ [name: string]: TypeEntry[] }} */
export const PACKS = {
  software: [
    // A feature design uses the contexts it touches and owns none, so it sits in the container.
    // `labels` names where a page carries labels a test or a code comment cites from outside the
    // model; Task 4's check holds them. Stated here, as the folder is, and never read from prose.
    { type: "feature-design", folder: "feature-designs", labels: { section: "Scenarios", heading: true } },
    // R5, R6: a bounded context owns the terms of its language, its aggregates and its events,
    // and none of them means anything outside it, so it is a folder, as a process is.
    // A relationship is written on the downstream side and a symmetric one once, so no two
    // contexts name each other; a concept design's relation is written on one side, as core's are.
    { type: "bounded-context", folder: "bounded-contexts/<bounded-context>", owns: ["concept-design", "aggregate", "domain-event"], oneSided: { section: "Relationships", column: "Context" } },
    // An attribute and a payload value each name a term of the same context or a plain type, in
    // one of two columns and never both. An attribute's term is a value object, since an entity
    // is a relation; a payload's may be of either kind. An aggregate's root is an entity, since
    // a value object has no identity to reach the rest through.
    {
      type: "concept-design", folder: "bounded-contexts/<bounded-context>/concept-designs", owner: "bounded-context",
      oneSided: { section: "Relations", column: "Concept" },
      oneOf: { section: "Attributes", columns: ["Term", "Type"] },
      refKind: { section: "Attributes", column: "Term", kind: "value object" },
    },
    {
      type: "aggregate", folder: "bounded-contexts/<bounded-context>/aggregates", owner: "bounded-context",
      labels: { section: "Invariants", column: "Label" },
      refKind: { field: "root", kind: "entity" },
    },
    {
      type: "domain-event", folder: "bounded-contexts/<bounded-context>/domain-events", owner: "bounded-context",
      oneOf: { section: "Payload", columns: ["Term", "Type"] },
    },
  ],
  organization: [
    // A group owns nothing: its place in the tree is its `part-of`, so a reorganization edits a
    // field and moves no file, and a team drawn across units stands beside them.
    // A person has one disciplinary unit, among the groups of a kind in the line, whose People
    // names them, and a job has one unit that guides its discipline; a board or a team outside
    // the line gathers people without giving them a second line. A row is a position: a person
    // in a job, in a place, so one person may take two rows, and what is counted is the person.
    // A staff unit commands nothing outside itself, so what hangs below one is staff too.
    // A group outside the line is where an agent sits, and every human in it directs every agent
    // in it, so a group that names an agent names a human beside it; in the line the agent's row
    // is already the line's finding. Where a platform grants direction per agent, the group's
    // Direction says which human directs which agent, both people of the group, a pair once.
    {
      type: "group", folder: "groups", acyclic: "part-of",
      once: [{ section: "People", column: "Profile", when: { via: "kind", field: "in-line", is: "yes" }, until: "end" }, { field: "guides", until: "end" }],
      within: { field: "part-of", when: { via: "kind", field: "in-line", is: "yes" }, until: "end" },
      inherits: { field: "part-of", via: "kind", carries: "staff", is: "yes" },
      carries: [
        { section: "People", column: "Profile", field: "nature", is: "human", when: { column: "Place", in: ["Lead", "Deputy"] } },
        { section: "People", column: "Profile", field: "nature", is: "human", when: { via: "kind", field: "in-line", is: "yes" } },
      ],
      atMostOne: { section: "People", column: "Place", value: "Lead", by: "Profile" },
      samePer: { section: "People", by: "Profile", column: "Place" },
      beside: { section: "People", column: "Profile", field: "nature", is: "agent", needs: "human", when: { via: "kind", field: "in-line", is: "no" } },
      among: { section: "Direction", in: { section: "People", column: "Profile" }, columns: [{ column: "Agent", field: "nature", is: "agent" }, { column: "Directed by", field: "nature", is: "human" }] },
    },
    { type: "group-kind", folder: "group-kinds" },
    { type: "job", folder: "jobs" },
  ],
  landscape: [
    // A system's kind is the instance's own set, as a product kind is, and carries the element a
    // generator reads; a kind no system names is vocabulary nobody uses, so it gathers at least one.
    { type: "system-kind", folder: "system-kinds", gathers: { by: "system", field: "kind", least: 1 } },
    // An environment is where a copy of a software runs, named in the company's words and ranked
    // along the path from a laptop to the customer; one no system names is vocabulary nobody uses.
    { type: "environment", folder: "environments", gathers: { by: "system", field: "environment", least: 1 } },
    // A system owns nothing: what it runs on or in is its `part-of`, so a terminal moves between
    // nodes by editing a line. The chain of `part-of` draws a tree, never a circle. One system
    // holds a concept as master: the copy the others are copies of. A reader and a writer are any
    // number; the check counts the master rows alone. A copy names the software it is a copy of in
    // `instance-of`, one level deep, so that chain never returns and never stacks.
    { type: "system", folder: "systems", acyclic: ["part-of", "instance-of"], flat: "instance-of", notSelf: { section: "Connects to", column: "System" }, yields: { field: "vendor", unless: "processor" }, once: [{ section: "Holds", column: "Concept", where: { column: "Access", is: "master" } }] },
    // A data object is held by several systems, so it is a file, and each Holds row names it.
    { type: "data-object", folder: "data-objects" },
    // A service is provided by several systems, so the edge is written on it, where a connection row is held to it.
    { type: "service", folder: "services" },
  ],
  requirements: [
    // A use case is called by several others, so it is a file and the edge is written on the
    // one that calls; a requirement applies to features, products and use cases and belongs to
    // none of them.
    // A step and an extension are cited by their labels from tests and from each other, so each
    // is a token and none is used twice on the page, across both tables. A use case calls what
    // is below it, so `includes` never runs in a circle. What it calls stands at its level or
    // below, in the order `level` lists its tokens.
    // An extension's label is the label of the step it branches from and a letter.
    // A realized page shows what its level asks, and says what is realized.
    { type: "use-case", folder: "use-cases", labels: [{ section: "Main success scenario", column: "Step" }, { section: "Extensions", column: "Step" }], acyclic: "includes", descends: { field: "includes", by: "level" }, branches: { section: "Extensions", column: "Step", from: { section: "Main success scenario", column: "Step" } }, evidenced: { field: "realization", by: "evidence", section: "Evidence", column: "Shows", says: "Realization" } },
    // A realized page shows what its level asks, and says what is realized.
    { type: "requirement", folder: "requirements", evidenced: { field: "realization", by: "evidence", section: "Evidence", column: "Shows", says: "Realization" } },
    // A level owns nothing, and every page realized to it names it.
    { type: "requirement-realization", folder: "requirement-realizations" },
    { type: "use-case-realization", folder: "use-case-realizations" },
  ],
  flow: [
    // A step's kind is the instance's own set, as a system's kind is, and carries the element the
    // checks read; a kind no step names is vocabulary nobody uses, so it gathers at least one.
    { type: "step-kind", folder: "step-kinds", gathers: { by: "step", field: "kind", least: 1 } },
    // R5, R6: a flow is one participant's process and owns its steps and its data objects, which
    // mean nothing outside it, so it is a folder, as a bounded context is. Nothing owns a flow, so
    // a step of any other flow calls it or sends it a message by its name.
    // A flow is the inside of one thing at most, so `## Realizes` holds one row. A flow that
    // realizes a phase is done by the phase's seats, by every one it is executed by, and writes
    // what the phase produces; one with no steps yet is held to neither.
    {
      type: "flow", folder: "flows/<flow>", owns: ["step", "flow-data-object"], single: "Realizes",
      inside: {
        section: "Realizes", type: "Type", entity: "Entity", owner: "Owner", is: "phase",
        lanes: { of: "step", field: "lane", among: ["owner", "escalation-authority", "executed-by", "supported-by", "gate-approvers"], each: "executed-by" },
        produces: { section: "What it produces", column: "Deliverable", of: "step", in: { section: "Data", column: "Data object" }, where: { column: "Access", is: "writes" } },
      },
    },
    // A step's path runs from a start to an end along its `## Leads to`, its kind's element
    // saying which it is. Where it leads to more than one step it asks a question its rows answer,
    // or says every row is taken. A call names the flow it calls, and only a call does; a task or
    // a throwing event may send, and a throwing event always does; a receiving event says who sends
    // in words, and only it does. A message goes to another flow and lands on a step that receives.
    // A flow has one plain start at most, as a file made from it may; a start by a message or a
    // timer says what starts it, and several may. A step names its message only where it sends or
    // receives one. An end may say it is a success, and only an end may.
    {
      type: "step", folder: "flows/<flow>/steps", owner: "flow",
      path: { section: "Leads to", column: "Step", via: "kind", by: "element", starts: ["start-event", "message-start-event", "timer-start-event"], ends: ["end-event", "message-end-event", "terminate-end-event"], closed: ["question", "split"], join: "join", alone: ["start-event"] },
      splits: { section: "Leads to", column: "When", question: "question", split: "split" },
      standsOn: [
        { places: [{ field: "calls" }], via: "kind", by: "element", in: ["call-activity"], always: ["call-activity"] },
        { places: [{ field: "outcome" }], via: "kind", by: "element", in: ["end-event", "message-end-event", "terminate-end-event"] },
        { places: [{ section: "Sends" }, { field: "message-to" }], via: "kind", by: "element", in: ["task", "user-task", "service-task", "message-throw-event", "message-end-event"], always: ["message-throw-event", "message-end-event"] },
        { places: [{ field: "message-from" }], via: "kind", by: "element", in: ["message-start-event", "message-catch-event"] },
      ],
      sends: { section: "Sends", type: "Type", entity: "Entity", owner: "Owner", via: "kind", by: "element", lands: ["message-start-event", "message-catch-event"], or: "message-from" },
      about: [{ field: "message", places: [{ field: "message-to" }, { field: "message-from" }, { section: "Sends" }] }],
    },
    // A data object is what the steps of its flow read and write, and one no step of its flow
    // names is a heading over nothing, so it gathers at least one.
    { type: "flow-data-object", folder: "flows/<flow>/flow-data-objects", owner: "flow", gathers: { by: "step", section: "Data", column: "Data object", least: 1 } },
  ],
};

/**
 * A type of the vocabulary an instance takes, with the unit it belongs to and the folder its
 * schema is read from.
 * @typedef {TypeEntry & { unit: string, dir: string }} VocabularyEntry
 */
/**
 * A pack an instance takes: its name, the folder its schemas are vendored in, and optionally the
 * types it declares, which override `PACKS` for a test that brings a pack this release does not
 * ship.
 * @typedef {object} PackRef
 * @property {string} name
 * @property {string} dir
 * @property {TypeEntry[]} [types]
 */

// Every type an instance is held to: core's, then the types of each pack it takes, each carrying
// the unit it belongs to and the folder its schema is read from. A name two units both declare
// resolves to the later one here; reporting it is R20's work, not this function's.
/**
 * @param {{ core?: string, packs?: PackRef[] }} [options]
 * @returns {{ types: VocabularyEntry[], schemaOf: (type: string) => string }}
 */
export function vocabularyOf({ core = "core", packs = [] } = {}) {
  /** @type {VocabularyEntry[]} */
  const types = [
    ...TYPES.map((t) => ({ ...t, unit: "core", dir: core })),
    ...packs.flatMap(({ name, dir, types = PACKS[name] ?? [] }) => types.map((t) => ({ ...t, unit: name, dir }))),
  ];
  const at = new Map(types.map((t) => [t.type, t.dir]));
  return { types, schemaOf: (type) => `${at.get(type) ?? core}/${type}-schema.md` };
}

// R13: every entity lives under the container and nothing else does. Stated once, so that
// every path this script builds goes through it.
export const MODEL = "model";


// R12's slug. One definition, used for a file, a folder and the collision test alike.
/** @param {string} s @returns {string} */
export const slug = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Two names that differ only by case, by what R12's slug drops, or by a plural in -s, -es or -ies:
// what a writer means as the same name and the model does not. Read only to say which name a
// reference that resolved to nothing was likely meant to be. An -es plural is read only where
// English writes one, after s, x, z, ch or sh, so a car is not cares; a name whose slug is empty,
// one in a script the slug drops, matches nothing.
/** @param {string} a @param {string} b @returns {boolean} */
const loosely = (a, b) => {
  const x = slug(a), y = slug(b);
  if (!x || !y) return false;
  /** @param {string} one @param {string} many */
  const plural = (one, many) =>
    many === `${one}s` || (/(s|x|z|ch|sh)$/.test(one) && many === `${one}es`) || (/[^aeiou]y$/.test(one) && many === one.replace(/y$/, "ies"));
  return x === y || plural(x, y) || plural(y, x);
};

// Two release strings compared as releases rather than as text: "0.10.0" is newer than "0.9.0"
// and string order says the opposite. It is exported because `bin/check-instance.mjs` holds an
// instance's vendored core against the checker reading it, and a comparison that quietly gets
// that pair backwards is worse than no comparison at all. Both arguments are MAJOR.MINOR.PATCH;
// the caller checks the form, because a bad form here would compare NaN and return false.
/** @param {string} a @param {string} b @returns {boolean} */
export const isNewer = (a, b) => {
  /** @param {string} v */
  const parts = (v) => v.split(".").map(Number);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};

// Spec §5: closed for the first release. `ref → <type>` and `array of ref → <type>` are
// checked separately because their target varies.
export const TYPE_VOCABULARY = new Set(["string", "number", "date", "array", "enum", "image"]);

// R9's date: a year, a year and a month, or a full date. Exported because anything that writes a
// date field has to hold it to the same three forms, and a second copy of a rule is a rule that
// drifts: the Obsidian plugin's scaffold had one.
export const DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;

// R16's number: digits, with an optional minus. One form, so frontmatter, table cells and both
// rank readers read a number the same way.
export const DIGITS = /^-?\d+$/;

// R9's bounds for an image, one place for the check and for anything that tells a writer.
export const IMAGE_BOUNDS = { min: 256, max: 1024, bytes: 300 * 1024 };

// What an image's own bytes say it is: its format from the signature and its size from the
// header, a PNG's IHDR or a JPEG's first start-of-frame. Null when the bytes are neither, which
// is how a PNG renamed `.jpg` and a text file named `.png` are both caught. No dependency: both
// headers are a few bytes at known places.
/**
 * @param {unknown} bytes
 * @returns {ImageInfo | null}
 */
export function imageInfoOf(bytes) {
  const b = bytesOf(bytes);
  if (!b) return null;
  /** @param {number} i */
  const u16 = (i) => (b[i] << 8) | b[i + 1];
  /** @param {number} i */
  const u32 = (i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const IHDR = [0x49, 0x48, 0x44, 0x52];
  if (b.length >= 24 && PNG.every((x, i) => b[i] === x) && IHDR.every((x, i) => b[12 + i] === x))
    return { format: "png", width: u32(16), height: u32(20) };
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    let i = 2;
    while (i + 3 < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1];
      if (marker === 0xff) { i++; continue; } // fill bytes before a marker
      // A start-of-frame carries the size; C4, C8 and CC share the range and are not frames.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return i + 8 < b.length ? { format: "jpeg", width: u16(i + 7), height: u16(i + 5) } : null;
      // Markers that stand alone carry no length.
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) { i += 2; continue; }
      i += 2 + u16(i + 2);
    }
    return null;
  }
  return null;
}

// Split a Markdown document into its "## Heading" sections, keyed by heading text.
// Everything before the first H2 is keyed "", the frontmatter included.
//
// A heading is what the parser (lib/instance.mjs) reads as one: a line that opens with `## `,
// its text trimmed, below the frontmatter, whose fence is a line of exactly three dashes and
// which is only frontmatter once it closes. The checks must never pass what the parser does not
// see. An older reader here took any whitespace after the hashes and read inside the
// frontmatter, so a YAML comment that read like a required heading, or `##` and a tab, passed
// "required sections are present" while the parser, and an editor reading as it does, saw no
// such section.
/**
 * @param {string} text
 * @returns {Map<string, string>}
 */
export function sectionsOf(text) {
  /** @type {Map<string, string>} */
  const out = new Map();
  let key = "";
  /** @type {string[]} */
  let buf = [];
  const lines = text.split("\n");
  const fence = lines[0] === "---" ? lines.indexOf("---", 1) : -1;
  for (const [i, line] of lines.entries()) {
    if (i > fence && line.startsWith("## ")) {
      out.set(key, buf.join("\n"));
      key = line.slice(3).trim();
      buf = [];
    } else {
      buf.push(line);
    }
  }
  out.set(key, buf.join("\n"));
  return out;
}


// Parse the FIRST contiguous Markdown pipe table in a chunk of text, and stop at the blank
// line after it. A section may hold more than one table — `## Sections` holds a column table
// for every section whose content is itself a table — and swallowing the next one's header
// as a data row is exactly the kind of silent nonsense this script exists to catch. Rejects
// tables missing a valid GFM separator row (the second line must contain only dashes and
// pipes).
/**
 * @param {string} body
 * @returns {PipeTable | null}
 */
export function tableOf(body) {
  const lines = body.split("\n");
  const start = lines.findIndex((l) => l.trim().startsWith("|"));
  if (start === -1) return null;
  let end = start;
  while (end < lines.length && lines[end].trim().startsWith("|")) end++;
  return parseTable(lines.slice(start, end));
}


// A label is what a test, a specification or a code comment cites an item by from outside the
// model, so it is one token: letters, digits and hyphens, as `INV-T1` and `SC-T1` are.
const LABEL = /^[A-Za-z0-9-]+$/;

// The places a type's row says its pages carry labels: one written alone, or several written as
// a list. Read once here, so the label check and the change check agree on what a place is.
/** @param {LabelPlace | LabelPlace[] | undefined} labels @returns {LabelPlace[]} */
const labelPlacesOf = (labels) => (labels ? (Array.isArray(labels) ? labels : [labels]) : []);


// The one sanctioned way to introduce a column table: a line naming its section in
// backticks. R9 fixes this wording, and "schema fixed shape" enforces it both ways.
export const COLUMN_CAPTION = /^`##\s+(.+?)`\s+is a table with these columns:$/;


// The other sanctioned caption, for the other declared shape: a section whose content is
// grouped under `###` headings that name entities. Both captions name a section in backticks
// and the words after it are what separate them, so a reader of "## Sections" can say which of
// the two a table is without counting blocks or looking at its columns.
export const HEADING_CAPTION = /^`##\s+(.+?)`\s+is grouped under these headings:$/;


// Parse EVERY contiguous pipe block in a chunk of text, in document order, each tagged with
// the section named by the caption line directly above it (`null` when there is none).
// `## Sections` holds more than one block whenever a section's content is itself a table:
// the sections table comes first, uncaptioned, then one column table per such section, and
// those carry the only `ref →` fields this release ships.
//
// The caption is how a column table is ADDRESSED. Position is not, and cannot be: the
// sections table lists `## Skills` alongside rows for the H1 and the tagline, in whatever
// order the document reads best, so "the nth table" and "the nth section" line up only by
// accident. Reordering two rows used to hand back another section's columns, or none.
//
// A block carries `section` when a column table's caption addresses it and `grouped` when a
// heading table's does, never both. Two fields rather than one flag, so every caller that only
// knows about column tables keeps reading exactly what it read before: a heading table arrives
// with `section: null` and is skipped by the filters that select column tables.
//
// A block that is not a valid table comes back as `table: null` rather than being dropped,
// so "malformed" and "absent" stay distinguishable at the call site.
/**
 * @param {string} body
 * @returns {Block[]}
 */
export function blocksOf(body) {
  const lines = body.split("\n");
  /** @type {Block[]} */
  const out = [];
  let i = 0;
  while (i < lines.length) {
    if (!lines[i].trim().startsWith("|")) {
      i++;
      continue;
    }
    let end = i;
    while (end < lines.length && lines[end].trim().startsWith("|")) end++;
    let above = i - 1;
    while (above >= 0 && lines[above].trim() === "") above--;
    const line = above >= 0 ? lines[above].trim() : "";
    const caption = line.match(COLUMN_CAPTION);
    const heading = caption ? null : line.match(HEADING_CAPTION);
    out.push({
      section: caption ? caption[1].trim() : null,
      grouped: heading ? heading[1].trim() : null,
      table: parseTable(lines.slice(i, end)),
    });
    i = end;
  }
  return out;
}


// Every block's table, caption discarded — for callers that want coverage of all of them
// rather than one addressed by name.
/** @param {string} body @returns {(PipeTable | null)[]} */
export const tablesOf = (body) => blocksOf(body).map((b) => b.table);


// Turn one contiguous pipe block into columns and rows. Rejects a block missing a valid GFM
// separator row (the second line must contain only dashes and pipes).
/**
 * @param {string[]} block
 * @returns {PipeTable | null}
 */
function parseTable(block) {
  if (block.length < 2) return null;
  /** @param {string} l */
  const cells = (l) =>
    l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  if (!cells(block[1]).every((cell) => /^-+$/.test(cell))) return null;
  return { columns: cells(block[0]), rows: block.slice(2).map(cells) };
}

// Which type a file under the container is, by matching its folder against the File Location each
// type declares; `<placeholder>` matches one segment. A file that matches nothing has no
// schema, so nothing declares what it may reference or how its fields are shaped.
/**
 * @param {string} rel
 * @param {string} model
 * @param {TypeEntry[]} [types] the vocabulary to match against; core's by default
 * @returns {string | null}
 */
export function typeOfPath(rel, model, types = TYPES) {
  // R6: a README is never an entity, so nothing declares what it may hold and no check that
  // reads a file by the type of its folder may ask it for one. The parser drops it on the same
  // rule. Stated once here rather than at each caller, which is how it came to be stated at
  // none: the example keeps a README only at the container root, and every check that walks a
  // type folder met its first one in a real instance.
  if (rel.split("/").pop() === "README.md") return null;
  // A path arrives with the container in front of it and every File Location is written from
  // the container down, so the container is what is stripped — a parameter, because the
  // container of an instance is `model/` and the container of the example is `example/model/`.
  const parts = rel.slice(model.length + 1).split("/");
  const dir = parts.slice(0, -1);
  const base = parts[parts.length - 1];
  if (dir.length === 0) {
    const singular = types.find((s) => s.file === base);
    return singular ? singular.type : null;
  }
  for (const { type, folder } of /** @type {(TypeEntry & { folder: string })[]} */ (types.filter((t) => t.folder))) {
    const want = folder.split("/");
    if (want.length !== dir.length) continue;
    if (want.every((seg, n) => (/^<.+>$/.test(seg) ? true : seg === dir[n]))) return type;
  }
  return null;
}


// The frontmatter block alone. Scoped so a line in the body that happens to read like a field
// is not mistaken for one.
/** @param {string} text @returns {string} */
const frontmatterOf = (text) => text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)?.[1] ?? "";


// One frontmatter scalar, by field name, anchored at column 0 so a nested key of the same name
// is not read as a field, and read inside its quotes as the parser reads it (`unquote`). A
// list-valued field is not this function's business.
/** @param {string} fmText @param {string} field @returns {string | null} */
const fmScalar = (fmText, field) => {
  const raw = fmWritten(fmText, field);
  return raw === null ? null : unquote(raw);
};

// The same scalar as written, quotes and all. A `number` and a `date` are held to their written
// form (R16, R9), and in YAML quotes make either one text, so the checks of those forms read
// this and not `fmScalar`.
/** @param {string} fmText @param {string} field @returns {string | null} */
const fmWritten = (fmText, field) =>
  fmText.match(new RegExp(`^${field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:[ \\t]*(\\S.*?)[ \\t]*$`, "m"))?.[1] ?? null;

// What a finding of a written form adds when the value is wrapped in quotes: they are what made
// it fail, and the fix is to drop them. Empty for any other value.
/** @param {string} value @returns {string} */
const quotedHint = (value) => (unquote(value) !== value ? "; quotes make it text, so it is written bare" : "");

// The values a frontmatter field carries, in three YAML shapes: a scalar on the key's own
// line, a flow sequence `[A, B]` written on one line, and a block list of `- ` lines directly
// under the key. Read from the file rather than predicted from the declared type on purpose —
// a field written in a shape its type did not predict would otherwise go unread, which is the
// same silence the checks that call this exist to remove.
//
// Three shapes, not every shape. A blank line or a comment between the key and its items, a
// flow sequence wrapped across lines, and a trailing `# comment` are all legal YAML this drops
// silently. That is a real limit and it is stated here rather than implied away: nothing in
// `example/` uses those forms, and a full YAML parser is a dependency this script does not
// take. Whatever does come back is held to what the field's schema declares, singular and
// listed alike.
//
// `frontmatterOf` scopes the read to the frontmatter block; every pattern below is anchored at
// column 0, so a nested key of the same name is not read as a field either.
/**
 * @param {string} fmText
 * @param {string} field
 * @returns {string[]}
 */
function fieldValues(fmText, field) {
  const name = field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  /** @type {string[]} */
  const out = [];
  for (const m of fmText.matchAll(new RegExp(`^${name}:[ \\t]*\\[(.*)\\][ \\t]*$`, "gm")))
    out.push(...m[1].split(","));
  for (const m of fmText.matchAll(new RegExp(`^${name}:[ \\t]*$\\n((?:[ \\t]*-[ \\t]*\\S.*(?:\\n|$))+)`, "gm")))
    out.push(...m[1].split("\n").map((l) => l.replace(/^[ \t]*-[ \t]*/, "")));
  for (const m of fmText.matchAll(new RegExp(`^${name}:[ \\t]*(?!\\[)(\\S.*?)[ \\t]*$`, "gm")))
    out.push(m[1]);
  return out.map((v) => unquote(v.trim())).filter(Boolean);
}

// Whether a frontmatter field is written as a YAML list: an inline `[a, b]` or a key with
// nothing after it followed by `- ` items. `fieldValues` flattens both, so a field declared to
// hold one reference cannot be told from one declared to hold several without this.
/** @param {string} fmText @param {string} field @returns {boolean} */
const writtenAsList = (fmText, field) => {
  const name = field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${name}:[ \\t]*(?:\\[|$\\n[ \\t]*-[ \\t]*\\S)`, "m").test(fmText);
};

// The date today in UTC, as R9 writes a full date. A runner's clock and a writer's agree on it
// to the day, which is the precision every date check here reads.
const todayUtc = () => new Date().toISOString().slice(0, 10);

// Whether a page's date field has passed: a full date, a month or a year read as R9 reads an
// `end`, by the last day it covers. A page without the field, or with one that is no date, has
// not ended. Defined where `today` is, so `once`, `within` and `acyclic` read it the same way.
/** @param {string} fm @param {string} field @param {string} today */
const endedBy = (fm, field, today) => {
  const over = fmScalar(fm, field);
  return !!over && DATE.test(over) && lastDayOf(over) < today;
};

// The last day a date in one of R9's three forms covers: a year's December 31, a month's last
// day, a full date itself. A shorter date is an interval (R9), and a check that asks whether it
// has passed asks whether all of it has.
/** @param {string} date @returns {string} */
export const lastDayOf = (date) =>
  date.length === 4 ? `${date}-12-31`
  : date.length === 7 ? new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0)).toISOString().slice(0, 10)
  : date;

// Every check an instance runs, built against one tree and one copy of the rules. Returned
// rather than run, so a caller can splice them into a longer list and keep one report.
//
// `files` is path → text for everything under the container and under `core`, except an image,
// which arrives as bytes (`IMAGE_FILE`): a stray file is a finding of "the container holds what
// the types imply", and a map that dropped it would hide the very thing that check exists to see.
// `requireSchemaIds` is for the repository that makes core, whose core never predates R18's
// schema ids: there a core with none is every id stripped, not an older release.
//
// `note` is the second channel: a fact worth seeing that fails nothing, such as a gap a schema
// says is never an error or a date that has passed. A caller that runs the checks for their
// names alone, as the MCP server's snapshot does, passes none and loses nothing. `today` is the
// date a check that reads the calendar compares against, the UTC date where none is given, so a
// test can fix it.
/**
 * @param {{ files: InstanceFiles, core?: string, model?: string, fail: (message: string) => void, finding?: (record: Finding) => void, note?: (message: string) => void, today?: string, requireSchemaIds?: boolean, packs?: PackRef[] }} options
 * @returns {Check[]}
 */
export function instanceChecks({ files, core = "core", model = MODEL, fail: legacyFail, finding = () => {}, note = () => {}, today = todayUtc(), requireSchemaIds = false, packs = [] }) {
  // Every failure goes out through `emit`, never through the caller's `fail` itself, so none
  // leaves without its finding. The callback is bound under another name, so no `fail` is in
  // scope here: a stray call fails the type check and throws when it runs.
  const { emit, within } = reporterOf(legacyFail, finding);
  /** @param {string} fm @param {string} field */
  const ended = (fm, field) => endedBy(fm, field, today);
  // The vocabulary this instance takes: core's types and each pack's, shadowing the module's
  // core-only lists for every check below.
  const { types: TYPES, schemaOf } = vocabularyOf({ core, packs });
  const SINGULAR = /** @type {(VocabularyEntry & { file: string })[]} */ (TYPES.filter((t) => t.file));
  const PLURAL = /** @type {(VocabularyEntry & { folder: string })[]} */ (TYPES.filter((t) => t.folder));
  const EX = model;
  /** @param {string} rel */
  const read = (rel) => /** @type {string | undefined} */ (files.get(rel)) ?? null;

  // The immediate children of a directory, as a directory listing would give them, derived
  // from the paths themselves. `null` where nothing sits under the path at all, which is what
  // separates a missing container from an empty one.
  /** @param {string} rel @returns {string[] | null} */
  const ls = (rel) => {
    const prefix = `${rel}/`;
    /** @type {Set<string>} */
    const out = new Set();
    for (const path of files.keys())
      if (path.startsWith(prefix)) out.add(path.slice(prefix.length).split("/")[0]);
    return out.size ? [...out].sort() : null;
  };

  // Every Markdown file under a path, in path order.
  /** @param {string} rel @param {(path: string, text: string) => void} visit */
  const walkMd = (rel, visit) => {
    const prefix = `${rel}/`;
    for (const path of [...files.keys()].sort())
      if (path.startsWith(prefix) && path.endsWith(".md")) visit(path, read(path) ?? "");
  };

  /** @param {string} rel */
  const typeOfFile = (rel) => typeOfPath(rel, model, TYPES);

  // Every page of one type, in path order, with its text and its H1: what the checks that read
  // across pages of a type start from. A page with no H1 carries `null`, which is R12's finding.
  /** @param {string} type @returns {{ path: string, text: string, name: string | null }[]} */
  const pagesOf = (type) => {
    /** @type {{ path: string, text: string, name: string | null }[]} */
    const out = [];
    walkMd(EX, (path, text) => {
      if (typeOfFile(path) === type) out.push({ path, text, name: text.match(/^#\s+(.+?)\s*$/m)?.[1] ?? null });
    });
    return out;
  };

  // The cells of one column of one section's table on a page, backticks stripped and blanks
  // dropped; empty where the page has no such table or the table no such column, which is the
  // column check's finding and not a reader's.
  /** @param {string} text @param {string} section @param {string} column @returns {string[]} */
  const cellsOf = (text, section, column) => {
    const table = tableOf(sectionsOf(text).get(section) ?? "");
    const at = table ? table.columns.indexOf(column) : -1;
    if (!table || at < 0) return [];
    return table.rows.map((r) => (r[at] ?? "").replace(/`/g, "").trim()).filter(Boolean);
  };

  // An image the container may hold beside a page: a file of that name, never a folder. `ls`
  // names folders too, and a folder named like an image holds files the image check never
  // sees, so the name alone would let anything in.
  /** @param {string} rel */
  const isImage = (rel) => IMAGE_FILE.test(rel) && files.has(rel);

  // What a schema declares grouped: the section, the name its heading table gives the
  // reference, and how that reference is typed. Addressed by the caption R9 fixes for it, so
  // no section is named in this file — a schema says which of its sections are grouped, and
  // these checks read whatever it says. "schema fixed shape" has already failed a heading
  // table with the wrong columns or with no row, so what reaches here can be read by position
  // the way `fieldsOf` reads the frontmatter table.
  /** @param {string} type */
  const groupedOf = (type) =>
    blocksOf(sectionsOf(read(schemaOf(type)) ?? "").get("Sections") ?? "")
      .filter((b) => b.grouped && b.table?.rows.length)
      .map((b) => ({
        section: /** @type {string} */ (b.grouped),
        heading: /** @type {PipeTable} */ (b.table).rows[0][0].replace(/`/g, "").trim(),
        declared: (/** @type {PipeTable} */ (b.table).rows[0][2] ?? "").replace(/`/g, "").trim(),
      }));

  // The `###` headings of one section's text, in document order. `sectionsOf` splits on "## "
  // alone, so a section keeps its own headings and a `####` below one is not mistaken for one.
  /** @param {string | undefined} body */
  const headingsIn = (body) =>
    /** @type {string[]} */ ((body ?? "")
      .split("\n")
      .map((l) => l.match(/^###\s+(.+?)\s*$/)?.[1])
      .filter(Boolean));

  // The type a declared reference points at, for the two checks below. `ref?` is read like
  // `ref` here: what they differ about is whether a value must resolve, and neither check asks
  // that question — "references resolve" (R4) above does.
  /** @param {string} declared */
  const targetOf = (declared) => declared.match(/^ref\?? → (.+)$/)?.[1] ?? null;

  // The frontmatter fields a schema declares, as name, whether it is required and what it is
  // declared, in table order — read from the core the caller supplied and from no other.
  /** @param {string} type */
  const fieldsOf = (type) => {
    const fm = tableOf((sectionsOf(read(schemaOf(type)) ?? "").get("Frontmatter") ?? "").trim());
    return (fm?.rows ?? []).map((r) => ({
      field: r[0].replace(/`/g, "").trim(),
      required: r[1].replace(/`/g, "").trim() === "Yes",
      declared: r[2].replace(/`/g, "").trim(),
      description: (r[3] ?? "").trim(),
    }));
  };

  // `ref → <type>` requires the value to name a `<type>`, `array of ref → <type>` requires
  // it of every entry, and `ref? → <type>` requires nothing of a value that names nothing.
  // The `?` is about whether a value resolves, never about what it resolves to: an edge a
  // `ref?` does draw lands on the declared type like any other.
  // A qualifier resolves on the same terms and draws nothing: it qualifies the edge its
  // own row drew. So it is read here as a reference that must land on its declared type,
  // and `draws` is what separates the two everywhere the distinction matters.
  /** @param {string} declared */
  const refOf = (declared) => {
    const by = declarationOf(declared);
    if (by?.by) return { optional: false, target: null, draws: true, by: by.by, in: by.in };
    const m = declared.match(/^(array of )?ref(\?)? → (.+)$/);
    if (m) return { optional: !!m[2], target: m[3], draws: true };
    const q = declared.match(/^qualifier → (.+)$/);
    return q ? { optional: false, target: q[1], draws: false } : null;
  };

  // What every type declares about its body tables: one entry per table-valued section,
  // addressed by the caption that names it. "schema fixed shape" has already failed a
  // marked section with no column table, a column table for an unmarked section and a
  // column table with no rows, so what reaches here is a schema that can say what its own
  // body tables hold.
  //
  // A column typed enum lists its permitted values in its own Description, a schema fact
  // read once here rather than once per cell a walk over every instance file would
  // otherwise re-read it for. This reader stays pure and fails nothing itself: a schema
  // whose enum opens with no readable list leaves `tokens` empty, and it is the caller's
  // business to turn that into a failure — once per schema, which is what let this reader
  // stop being built fresh, and fail fresh, inside every check that needs it. It is built on
  // the first call and kept: the files do not change within one run, and the lookups that ask
  // per page, `columnsOf` among them, would otherwise read every schema once per page.
  const buildColumnTables = () =>
    new Map(
      TYPES.map((t) => [
        t.type,
        blocksOf(sectionsOf(read(schemaOf(t.type)) ?? "").get("Sections") ?? "")
          .filter((b) => b.section && b.table)
          .map((b) => ({
            section: /** @type {string} */ (b.section),
            columns: /** @type {PipeTable} */ (b.table).rows.map((r) => {
              const declared = r[2].replace(/`/g, "").trim();
              return {
                name: r[0].replace(/`/g, "").trim(),
                required: r[1].replace(/`/g, "").trim() === "Yes",
                declared,
                tokens: declared === "enum" ? enumTokensOf((r[3] ?? "").trim()) : null,
              };
            }),
          })),
      ]),
    );
  /** @type {ReturnType<typeof buildColumnTables> | undefined} */
  let columnTablesCache;
  const columnTablesOf = () => (columnTablesCache ??= buildColumnTables());

  // R8's "no readable list" failure has one shape wherever a schema types something `enum`:
  // a frontmatter field or a column. `where` names which one; the failure is always the
  // schema's, at `path`, because a value cannot be held to a list nobody can read.
  /** @param {string} path @param {string} where */
  const enumOpensWithNoList = (path, where) =>
    emit(path, `${where} is typed enum and its Description opens with no readable list of backticked values — tokens separated by commas or "or", ending at a period; R8 lists the permitted values where a check can read them`, { scope: "schema", rule: "R8" });

  // The two joins R9 lets a schema declare in the opening of a Description, read off one
  // schema: `lists`, on a column table's row, and `under`, on the sections table's row after
  // `Table.`. Each comes back with what the checks need to hold the declaration itself to
  // naming things that exist: the type a column points at, `null` where the table declares no
  // such reference column, and for `under` the reference column of either table, `undefined`
  // where the named section is no table section of this schema at all.
  /** @param {string} type */
  const joinsOf = (type) => {
    const body = sectionsOf(read(schemaOf(type)) ?? "").get("Sections") ?? "";
    const blocks = blocksOf(body);
    /** @param {string | undefined} cell */
    const clean = (cell) => (cell ?? "").replace(/`/g, "").trim();
    /** @type {Map<string, PipeTable>} */
    const columnTables = new Map(blocks.filter((b) => b.section && b.table).map((b) => [/** @type {string} */ (b.section), /** @type {PipeTable} */ (b.table)]));
    /** @param {string | undefined} declared @param {string} forms */
    const pointsAt = (declared, forms) => clean(declared).match(new RegExp(`^(?:${forms}) → (.+)$`))?.[1] ?? null;
    /** @param {PipeTable} table */
    const referenceOf = (table) => {
      const row = table.rows.find((r) => pointsAt(r[2], "ref") !== null);
      return row ? { column: clean(row[0]), target: pointsAt(row[2], "ref") } : null;
    };

    /** @type {{ section: string, column: string, target: string | null, field: string, by: string, byTarget: string | null }[]} */
    const lists = [];
    for (const [section, table] of columnTables)
      for (const r of table.rows) {
        const declared = listsDeclarationOf(r[3]);
        if (!declared) continue;
        const byRow = table.rows.find((x) => clean(x[0]) === declared.by);
        lists.push({ section, column: clean(r[0]), target: pointsAt(r[2], "qualifier|ref"), field: declared.field, by: declared.by,
                     byTarget: byRow ? pointsAt(byRow[2], "ref|qualifier") : null });
      }

    /** @type {{ section: string, under: string, column: { column: string, target: string | null } | null, underColumn: { column: string, target: string | null } | null | undefined }[]} */
    const under = [];
    for (const r of /** @type {(Block & { table: PipeTable }) | undefined} */ (blocks.find((b) => !b.section && !b.grouped && b.table))?.table.rows ?? []) {
      const declared = underDeclarationOf(r[2]);
      const section = clean(r[0]).match(/^##\s+(.+)$/)?.[1];
      if (!declared || !section) continue;
      under.push({ section, under: declared.under, column: columnTables.has(section) ? referenceOf(/** @type {PipeTable} */ (columnTables.get(section))) : null,
                   underColumn: columnTables.has(declared.under) ? referenceOf(/** @type {PipeTable} */ (columnTables.get(declared.under))) : undefined });
    }
    return { lists, under };
  };

  // The kind of list a schema declares for a section, read off the opening of its Description
  // in the sections table: `Bulleted.` or `Numbered.`, alone or after `Grouped.`. After
  // `Table.` it is read too, so that the check can say a table holds rows and no list; a
  // section that declares neither is absent here, which is what makes it held to nothing.
  /** @param {string} type */
  const listKindsOf = (type) => {
    const body = sectionsOf(read(schemaOf(type)) ?? "").get("Sections") ?? "";
    /** @type {{ section: string, kind: "Bulleted" | "Numbered", shape: "Table" | "Grouped" | null, required: boolean }[]} */
    const out = [];
    for (const r of /** @type {(Block & { table: PipeTable }) | undefined} */ (blocksOf(body).find((b) => !b.section && !b.grouped && b.table))?.table.rows ?? []) {
      const declared = listKindOf(r[2]);
      const section = (r[0] ?? "").replace(/`/g, "").trim().match(/^##\s+(.+)$/)?.[1];
      if (declared && section) out.push({ section, kind: declared.kind, shape: declared.after, required: (r[1] ?? "").replace(/`/g, "").trim() === "Yes" });
    }
    return out;
  };

  // The items of a section's list as the kind check reads them: at the left margin and outside
  // a fenced block. An indented item is a sub-point of the one above it, and an example in a
  // fence is not the page's own list.
  const BULLET = /^[-*+]\s+\S/, NUMBER = /^\d+[.)]\s+\S/;
  /** @param {string | undefined} body */
  const marginItems = (body) => {
    /** @type {("Bulleted" | "Numbered")[]} */
    const out = [];
    let fenced = false;
    for (const line of (body ?? "").split("\n")) {
      if (/^(```|~~~)/.test(line)) { fenced = !fenced; continue; }
      if (fenced) continue;
      if (BULLET.test(line)) out.push("Bulleted");
      else if (NUMBER.test(line)) out.push("Numbered");
    }
    return out;
  };

  // Every entity of `target` a name written on `page` can resolve to, each with its path and H1:
  // the one file of a singular type; for an owned type, the entities of the page's own owner,
  // and none where the page sits outside every owner of it (R5); for an owner, each folder's
  // own page (R6); for any other, the files of its folder. A README is never an entity (R6).
  // Resolution and the near-miss hint both read it, so the two never disagree on where a name
  // is looked for. The files do not change within a run, so what is found in a folder is found
  // once, as `columnTablesOf` finds the tables once: a check that resolves a name per row would
  // otherwise scan the folder and re-read every H1 in it per row, which grows with the square of
  // the instance.
  /** @type {Map<string, { path: string, name: string | undefined }[]>} */
  const entitiesCache = new Map();
  /** @param {string} path */
  const entity = (path) => ({ path, name: (read(path) ?? "").match(/^#\s+(.+?)\s*$/m)?.[1] });
  /** @param {string} key @param {() => { path: string, name: string | undefined }[]} find */
  const cachedEntities = (key, find) => {
    let found = entitiesCache.get(key);
    if (!found) entitiesCache.set(key, (found = find()));
    return found;
  };
  /** @param {string} page @param {string} pageType @param {TypeEntry} target @returns {{ path: string, name: string | undefined }[]} */
  const entitiesIn = (page, pageType, target) => {
    if (target.file) return cachedEntities(`${EX}/${target.file}`, () => [entity(`${EX}/${target.file}`)]);
    let folder = `${EX}/${target.folder}`;
    if (target.owner) {
      const owner = TYPES.find((x) => x.type === target.owner);
      const rel = page.slice(EX.length + 1).split("/");
      const inside = (pageType === target.owner || TYPES.find((x) => x.type === pageType)?.owner === target.owner) &&
        owner?.folder && rel[0] === owner.folder.split("/")[0] && rel.length >= 3;
      if (!inside) return [];
      folder = `${EX}/${rel[0]}/${rel[1]}/${/** @type {string} */ (target.folder).split("/").pop()}`;
    } else if (target.owns) {
      // An owner is a folder per entity, `<folder>/<entity>/<entity>.md` (R6).
      const base = /** @type {string} */ (target.folder).split("/")[0];
      return cachedEntities(`owns:${EX}/${base}`, () => (ls(`${EX}/${base}`) ?? []).map((dir) => entity(`${EX}/${base}/${dir}/${dir}.md`)));
    }
    return cachedEntities(`folder:${folder}`, () => (ls(folder) ?? []).filter((f) => f.endsWith(".md") && f !== "README.md").map((f) => entity(`${folder}/${f}`)));
  };
  // The entity of `target`'s type that a page means by a name: within the page's own owner
  // where the type is owned (R4), the way the owned-name check finds its scope, and across the
  // type's folder or in its one file otherwise. `null` where the name is no such entity, which
  // is another check's finding and never this reader's.
  /**
   * @param {string} page
   * @param {string} pageType
   * @param {TypeEntry} target
   * @param {string} name
   * @returns {{ path: string, text: string } | null}
   */
  const entityNamed = (page, pageType, target, name) => {
    const path = entitiesIn(page, pageType, target).find((e) => e.name === name)?.path;
    return path ? { path, text: /** @type {string} */ (read(path)) } : null;
  };

  // The lookups the checks that stand on a type's row repeat, each from what the schema declares.
  // The type a field's `ref → <type>` names, or `undefined` where the field declares none.
  /** @param {string} type @param {string} field @returns {TypeEntry | undefined} */
  const refTargetOf = (type, field) => TYPES.find((x) => x.type === refOf(fieldsOf(type).find((f) => f.field === field)?.declared ?? "")?.target);
  // The columns a type's schema declares for a section's table, or `undefined` where it declares none.
  /** @param {string} type @param {string} section */
  const columnsOf = (type, section) => columnTablesOf().get(type)?.find((x) => x.section === section)?.columns;
  // The type a column's `ref`, or `qualifier`, names.
  /** @param {string} type @param {string} section @param {string} column @returns {TypeEntry | undefined} */
  const columnTargetOf = (type, section, column) => TYPES.find((x) => x.type === refOf(columnsOf(type, section)?.find((c) => c.name === column)?.declared ?? "")?.target);
  // A page's table in a section, read only where its header is the schema's: a page whose table
  // is another is the section's own checks', and no row of it is read as what it is not.
  /** @param {string} type @param {string} section @param {string} text */
  const schemaTableOf = (type, section, text) => {
    const declared = columnsOf(type, section);
    const table = declared ? tableOf(sectionsOf(text).get(section) ?? "") : null;
    return table && declared && table.columns.join("|") === declared.map((c) => c.name).join("|") ? table : null;
  };
  // Whether a page holds a table in a section that is not the schema's: the column check's
  // finding, which leaves what the table says unknown to every other check, so none reads the
  // section as empty. A section that is absent or holds no table is not this case.
  /** @param {string} type @param {string} section @param {string} text */
  const offHeader = (type, section, text) => !!tableOf(sectionsOf(text).get(section) ?? "") && !schemaTableOf(type, section, text);
  // The token a page of a type carries through the entity its field `via` names, read off that
  // entity's enum field `by`: `null` where `via` names nothing, or no reference field of the
  // type declares it, and where the token is none the entity's schema declares, which are R4's
  // and R8's at the entity.
  /** @param {string} type @param {string} via @param {string} by @returns {(path: string, text: string) => string | null} */
  const carriedOf = (type, via, by) => {
    const target = refTargetOf(type, via);
    if (!target) return () => null;
    const tokens = enumTokensOf(fieldsOf(target.type).find((y) => y.field === by)?.description ?? "");
    return (path, text) => {
      const value = fmScalar(frontmatterOf(text), via);
      const found = value ? entityNamed(path, type, target, value) : null;
      const held = found ? fmScalar(frontmatterOf(found.text), by) : null;
      return held && tokens.includes(held) ? held : null;
    };
  };
  // Whether a page of a type stands in the set a `when` draws: `true` where the entity its
  // `via` names carries `field: is`, `false` where that is another token its schema declares,
  // and `null` where the `via` resolves to nothing or its field is no declared token, which are
  // R4's and R8's at the entity. `null` where `via` is no reference field of the type.
  /** @param {string} type @param {{ via: string, field: string, is: string }} when @returns {((path: string, text: string) => boolean | null) | null} */
  const inSetBy = (type, when) => {
    if (!refTargetOf(type, when.via)) return null;
    const carried = carriedOf(type, when.via, when.field);
    return (path, text) => {
      const held = carried(path, text);
      return held === null ? null : held === when.is;
    };
  };
  // The set a type's `within` draws; `null` where the type says no `within`.
  /** @param {TypeEntry} t @returns {((path: string, text: string) => boolean | null) | null} */
  const setOf = (t) => t.within ? inSetBy(t.type, t.within.when) : null;
  // The pages of an owned type grouped by the folder of the entity that owns them, each group
  // with that entity's own page and its H1; an owner with no page of the type is there with an
  // empty list. A folder with no owner's page in it is the container check's and has no entry,
  // and an owner is read one level deep, `<folder>/<entity>/<entity>.md`, as R6 allows today.
  /** @param {string} type @returns {Map<string, { owner: { path: string, name: string | null }, pages: { path: string, text: string, name: string | null }[] }>} */
  const ownedBy = (type) => {
    /** @type {Map<string, { owner: { path: string, name: string | null }, pages: { path: string, text: string, name: string | null }[] }>} */
    const out = new Map();
    const folder = TYPES.find((x) => x.type === TYPES.find((y) => y.type === type)?.owner)?.folder;
    if (!folder) return out;
    const base = `${EX}/${folder.split("/")[0]}`;
    for (const dir of ls(base) ?? []) {
      const path = `${base}/${dir}/${dir}.md`;
      const text = read(path);
      if (text !== null) out.set(`${base}/${dir}`, { owner: { path, name: text.match(/^#\s+(.+?)\s*$/m)?.[1] ?? null }, pages: [] });
    }
    const depth = base.split("/").length + 1;
    for (const page of pagesOf(type)) out.get(page.path.split("/").slice(0, depth).join("/"))?.pages.push(page);
    return out;
  };
  // The path a type's row states, one entry per owner: its pages by H1, each with the token its
  // `via` entity carries in `by` and the names its `section` table gives in `column` that are
  // pages of the same owner. `whole` is false where a page's token is unknown, a row names no
  // page of the owner, a page has no H1 or shares one, or a table has no `column`: each is R4's,
  // R5's, R8's, R12's, R2's or the column check's finding, and leaves the path unread.
  /**
   * @param {TypeEntry & { path: NonNullable<TypeEntry["path"]> }} t
   * @returns {{ owner: { path: string, name: string | null }, whole: boolean, steps: Map<string, { path: string, text: string, element: string | null, next: string[] }> }[]}
   */
  const pathsOf = (t) => {
    const { section, column, via, by } = t.path;
    const carried = carriedOf(t.type, via, by);
    return [...ownedBy(t.type).values()].map(({ owner, pages }) => {
      let whole = true;
      /** @type {Map<string, { path: string, text: string, element: string | null, next: string[] }>} */
      const steps = new Map();
      for (const { path, text, name } of pages) {
        if (name === null || steps.has(name)) { whole = false; continue; }
        const element = carried(path, text);
        if (element === null) whole = false;
        steps.set(name, { path, text, element, next: [] });
      }
      for (const s of steps.values()) {
        const table = tableOf(sectionsOf(s.text).get(section) ?? "");
        const at = table ? table.columns.indexOf(column) : -1;
        if (table && at < 0) whole = false;
        if (!table || at < 0) continue;
        for (const r of table.rows) {
          const name = (r[at] ?? "").replace(/`/g, "").trim();
          if (steps.has(name)) s.next.push(name);
          else whole = false;
        }
      }
      return { owner, whole, steps };
    });
  };

  // An owner that lists what it owns, read once for the two checks that hold such a listing.
  // No type is named: it hangs on what the schemas declare, a type that owns another and a
  // column table of the owner with a column declared `ref → <the owned type>`. One entry per
  // entity of such an owner: its file, the rows of that column as written (`null` where the
  // section holds no table the checks can read, or is not there), and its own entities of the
  // owned type by H1, each with what its successor field says, where the owned type declares a
  // field `ref → <itself>`.
  //
  // Read deliberately narrowly. Only `ref →` counts: a `ref?` column or successor is optional
  // by declaration and is held to nothing here, and a `qualifier` names something the row's
  // reference is about, not something the owner lists. The first such table of a schema is the
  // listing; a second would be a second claim to the same thing. And an owner is read one level
  // deep, `<folder>/<entity>/<entity>.md`, which is every owner R6 allows today. A table without
  // the declared column is the column check's finding, and yields no entry. The successor is
  // read with `fieldValues`, the reader every other check uses, so that what a field says is
  // one question with one answer: a value in quotes is the value.
  const ownerListings = () => {
    /** @type {{ file: string, folder: string, mine: Map<string, string | null>, pageOf: Map<string, string>, ownedType: string, successor: string | null, section: string, column: string, where: string, rows: string[] | null, order: string[] | null }[]} */
    const out = [];
    for (const owner of TYPES.filter((t) => t.owns))
      for (const ownedType of /** @type {string[]} */ (owner.owns)) {
        const owned = TYPES.find((t) => t.type === ownedType);
        if (!owned?.folder) continue;
        const listing = listingOf(read(schemaOf(owner.type)) ?? "", ownedType);
        if (!listing) continue;
        const successor = fieldsOf(ownedType).find((f) => f.declared === `ref → ${ownedType}`)?.field ?? null;
        const base = `${EX}/${/** @type {string} */ (owner.folder).split("/")[0]}`;
        const ownedFolder = owned.folder.split("/").pop();
        for (const name of ls(base) ?? []) {
          const file = `${base}/${name}/${name}.md`;
          const text = read(file);
          if (text === null) continue; // no owner file: the container check's finding
          const table = tableOf(sectionsOf(text).get(listing.section) ?? "");
          const at = table ? table.columns.indexOf(listing.column) : -1;
          if (table && at < 0) continue;
          const folder = `${base}/${name}/${ownedFolder}`;
          /** @type {Map<string, string | null>} */
          const mine = new Map();
          // The page each of them is, so a finding about one can name it as related.
          /** @type {Map<string, string>} */
          const pageOf = new Map();
          for (const f of (ls(folder) ?? []).filter((f) => f.endsWith(".md") && f !== "README.md")) {
            const body = read(`${folder}/${f}`) ?? "";
            const h1 = body.match(/^#\s+(.+?)\s*$/m)?.[1];
            if (h1) mine.set(h1, successor ? fieldValues(frontmatterOf(body), successor)[0] ?? null : null);
            if (h1 && !pageOf.has(h1)) pageOf.set(h1, `${folder}/${f}`);
          }
          const rows = table ? table.rows.map((r) => (r[at] ?? "").trim()).filter(Boolean) : null;
          // The order held to a successor field: the owner's own rows, each once, in the
          // table's order. A row that is not the owner's own, or a repeat of one already
          // taken, is the listing checks' finding and drops out here without one of its own.
          const order = rows ? rows.filter((row, i) => mine.has(row) && rows.indexOf(row) === i) : null;
          out.push({
            file, folder, mine, pageOf, ownedType, successor,
            section: listing.section,
            column: listing.column,
            where: `"## ${listing.section}"`,
            rows, order,
          });
        }
      }
    return out;
  };

  // `@satisfies`, not a cast: each check is held to `Check` as written, so a misspelt scope fails
  // the type check instead of passing it.
  return /** @satisfies {Check[]} */ ([
  {
    name: "the container holds what the types imply",
    rule: "R6",
    scope: "schema",
    run() {
      // Every line here opens with the file or folder it is about and no colon: a bare finding,
      // whose path is that file or folder without a trailing slash.
      // A missing container, singular file, owner's file or owned folder is held: the file or
      // folder can arrive later in the batch and clear it.
      /** @param {string} path @param {string} message @param {{ rule?: string, held?: boolean }} [o] */
      const container = (path, message, o = {}) => emit(path, message, { bare: true, ...o });
      const top = ls(EX);
      if (top === null) return container(EX, `${EX}/ is missing`, { held: true });

      // R13: what may sit directly in the container is a type's folder, a singular type's
      // file, the README that is never an entity (R6), or an image the folder of a singular
      // type's page — the container itself — names (R9). Nothing else — which is the whole
      // point of the container: the list is derived from the types, never enumerated.
      const rootFolders = PLURAL.filter((t) => !t.folder.includes("/")).map((t) => t.folder);
      const ownerFolders = PLURAL.filter((t) => t.owns).map((t) => t.folder.split("/")[0]);
      const singularFiles = SINGULAR.map((t) => t.file);
      const allowed = new Set([...rootFolders, ...ownerFolders, ...singularFiles, "README.md"]);
      for (const entry of top)
        // An image sits beside the page that names it (R9); whether one does is the image
        // check's finding, not this one's.
        if (!allowed.has(entry) && !isImage(`${EX}/${entry}`))
          container(`${EX}/${entry}`, `${EX}/${entry} is not a folder of any type (expected one of ${[...allowed].join(", ")})`);

      // A singular has no folder and so no README saying what its file is written against, which
      // a plural's has; an upgrader who meets this line learns the shape's place from it instead.
      for (const { type, file } of SINGULAR)
        if (read(schemaOf(type)) !== null && !top.includes(file))
          container(`${EX}/${file}`, `${EX}/${file} is missing — a singular type's entity, written against ${schemaOf(type)}`, { held: true });

      // The folder an owned type's entities sit in, inside their owner's: the last of its path.
      const ownedFolderOf = (/** @type {string} */ owned) => /** @type {string} */ (/** @type {string} */ (/** @type {TypeEntry} */ (TYPES.find((t) => t.type === owned)).folder).split("/").pop());
      for (const { type, folder, owns } of PLURAL) {
        if (folder.includes("/") && !owns) continue; // owned types are reached via their owner
        const base = folder.split("/")[0];
        // The folders an owner must hold. Git keeps a folder only with a file in it, so a folder
        // is asked for only where the owner's schema requires the table that lists its type, read
        // as the listing check reads it; a type no required table lists needs none until it has
        // an entity. An owner whose schema cannot be read is held to no folder here: the missing
        // schema is another check's finding.
        const required = (owns ?? []).flatMap((owned) => {
          const listing = listingOf(read(schemaOf(type)) ?? "", owned);
          return listing?.required ? [{ ownedFolder: ownedFolderOf(owned), section: listing.section }] : [];
        });
        for (const name of ls(`${EX}/${base}`) ?? []) {
          if (name === "README.md") continue; // R6, as above — and an owner's folder has one too
          if (!owns) {
            // An image sits beside the page that names it (R9); whether one does is the image
            // check's finding, not this one's.
            if (!name.endsWith(".md") && !isImage(`${EX}/${base}/${name}`)) container(`${EX}/${base}/${name}`, `${EX}/${base}/${name} should be a .md file`);
            continue;
          }
          // A folder entity: its own file is named for it, and it owns folders beside it.
          const inside = ls(`${EX}/${base}/${name}`) ?? [];
          if (!inside.includes(`${name}.md`))
            container(`${EX}/${base}/${name}`, `${EX}/${base}/${name}/ must contain ${name}.md, not ${inside.join(", ")}`, { held: true });
          for (const { ownedFolder, section } of required)
            if (!inside.includes(ownedFolder))
              container(`${EX}/${base}/${name}`, `${EX}/${base}/${name}/ is missing ${ownedFolder}/ — ${type}'s schema requires ## ${section}, which lists it`, { held: true });
          if (inside.includes("README.md"))
            container(`${EX}/${base}/${name}/README.md`, `${EX}/${base}/${name}/README.md — an entity's file is named for the entity`);
          // What an owner's folder may hold is its own file and the folders of what it owns (R5).
          // Anything else was passed here, and the parser reads an owned entity found in it as
          // sitting in no owner of its type.
          const ownedFolders = owns.map(ownedFolderOf);
          for (const entry of inside)
            if (entry !== `${name}.md` && entry !== "README.md" && !ownedFolders.includes(entry) && !isImage(`${EX}/${base}/${name}/${entry}`))
              container(`${EX}/${base}/${name}/${entry}`, `${EX}/${base}/${name}/${entry} is not a folder a ${type} owns (expected ${ownedFolders.map((f) => `${f}/`).join(", ")}) (R5)`, { rule: "R5" });
        }
      }
    },
  },
  {
    // R4, on every page. A declared reference names an entity of its declared type: a field
    // or column typed `ref → <type>`, `array of ref → <type>` or `qualifier → <type>`, a
    // heading in a section declared `Grouped.`, and the `ref → by <Column> in <Owner>` form,
    // whose row names the type and the owner. This check walks the whole model; it once
    // walked the profiles alone, while the check holding R16 resolved every other page under
    // its own rule, so a reader of the report took this name to cover what it did not
    // (companygraph/meta-model#242). A `ref?` value that names nothing of its declared type is
    // a fact, not an error, as R9 and R16 say, whatever other type carries the name.
    //
    // This script imports no parser, so it cannot observe an edge, and it does not have to. A
    // declared reference draws an edge exactly when its value is the H1 of an entity of the
    // declared type, and nothing else draws one — which is what R16 says and what the parser
    // does. Both are facts about files this script already reads, so "draws an edge" and
    // "matches an H1 of the declared type" are one question asked in two vocabularies.
    name: "references resolve",
    rule: "R4",
    scope: "reference",
    run() {
      // Every canonical name in the example, and the types carrying it, so a declared
      // reference that lands on the wrong type can be told which type it did land on. A
      // file matching no File Location has no schema and so declares nothing to be held
      // to; a file with no H1 is "filenames derive"'s finding, not this one's. The pages
      // carrying each name are kept beside, so a reference that lands on the wrong type can
      // name the pages it landed on as related.
      /** @type {Map<string, Set<string>>} */
      const typesByName = new Map();
      /** @type {Map<string, string[]>} */
      const pagesByName = new Map();
      walkMd(EX, (child, text) => {
        const type = typeOfFile(child);
        if (!type) return;
        const name = text.match(/^#\s+(.+?)\s*$/m)?.[1];
        if (!name) return;
        if (!typesByName.has(name)) typesByName.set(name, new Set());
        /** @type {Set<string>} */ (typesByName.get(name)).add(type);
        pagesByName.set(name, [...(pagesByName.get(name) ?? []), child]);
      });
      /** @param {string} value */
      const carriers = (value) => [...(typesByName.get(value) ?? [])].sort().join(", ");

      // One written value against one declaration. `where` names the field or the column it
      // was written in, so the assertions read the same for both.
      /** @param {string} child @param {string} where @param {string} declared @param {string} value */
      const held = (child, where, declared, value) => {
        const ref = refOf(declared);
        // A field declared as anything but a reference resolves to nothing whatever it
        // says, so there is nothing to hold such a value to: a string that happens to
        // equal an H1 is a string. A `ref → by <Column>` reads its type off the row, not off
        // this declaration, so it steps aside for `heldBy` in the row loop below.
        if (!ref || ref.by) return;
        const found = typesByName.get(value);
        // 1. A declared reference is drawn.
        if (found?.has(/** @type {string} */ (ref.target))) return;
        // 2. A `ref?` that names nothing of its type stays a string (R9), whatever other type
        // carries the name: it resolves against the type it declares and no other, so an
        // actor called Customer beside a concept called Customer is a value, not a fault.
        if (ref.optional) return;
        if (!found) {
          const near = nearOf(child, /** @type {string} */ (ref.target), value);
          emit(child, `${where} is declared \`${declared}\` and says "${value}", which names no entity in ${EX}/; ${ref.draws ? "a declared reference" : "a qualifier, like the reference it qualifies,"} must resolve${near ? `, and the ${ref.target} it matches here is "${near}"` : ""} (R4)`);
          return;
        }
        // The pages the name landed on take part: the message names their type, and related
        // names the pages themselves.
        emit(child, `${where} is declared \`${declared}\` and says "${value}", which names an entity of type ${carriers(value)}, not ${ref.target}; a reference lands on the type it declares (R4)`, {
          related: pagesByName.get(value) ?? [],
        });
      };

      // `ref → by <Column> in <Owner>` (R4, R9): the row names the type, and where that type is
      // owned, the owner. Held here and not in `held`, which reads its type off the declaration.
      /** @param {string} rel */
      const h1 = (rel) => read(rel)?.match(/^#\s+(.+?)\s*$/m)?.[1] ?? null;

      // The name of the target type a value that resolved to nothing matches loosely, read where
      // the value would have resolved: within the page's own owner for an owned type, as R5
      // holds it, and across the model for any other. Null where there is none, or where the
      // page sits outside every owner of the type, which R5 reports on its own.
      /** @param {string} child @param {string} target @param {string} value @returns {string | null} */
      const nearOf = (child, target, value) => {
        const t = TYPES.find((x) => x.type === target);
        if (!t) return null;
        return entitiesIn(child, /** @type {string} */ (typeOfFile(child)), t).map((e) => e.name).find((n) => n && loosely(n, value)) ?? null;
      };
      /** @param {string} child @param {string} section @param {string} column @param {{ by: string, in: string | null }} ref @param {(name: string) => string} cellOf @param {string} value */
      const heldBy = (child, section, column, ref, cellOf, value) => {
        const where = `\`${column}\` in "## ${section}"`;
        const type = cellOf(ref.by), ownerName = ref.in ? cellOf(ref.in) : "";
        // A row that cannot even say where to look is judged on the page alone.
        if (!type) return emit(child, `${where} says "${value}", and \`${ref.by}\` in "## ${section}" is blank; a name with no type cannot resolve (R4)`, { scope: "page" });
        const t = TYPES.find((x) => x.type === type);
        if (!t || read(schemaOf(type)) === null)
          return emit(child, `${where} says "${value}" is a "${type}", and no schema in ${[core, ...packs.map((p) => p.dir)].join(", ")}/ declares that type (R4)`, { scope: "page" });
        if (!t.owner) {
          if (ownerName) return emit(child, `${where} names "${ownerName}" as the owner of ${type} "${value}", and nothing owns a ${type}; leave \`${ref.in}\` blank (R4)`, { scope: "page" });
          if (!typesByName.get(value)?.has(type)) emit(child, `${where} says "${value}", which names no ${type} in ${EX}/ (R4)`);
          return;
        }
        if (!ownerName) return emit(child, `${where} says "${value}" is a ${type}, which a ${t.owner} owns, and the row names no ${t.owner} (R4)`, { scope: "page" });
        const base = /** @type {string} */ (/** @type {TypeEntry} */ (TYPES.find((x) => x.type === t.owner)).folder).split("/")[0];
        const dir = (ls(`${EX}/${base}`) ?? []).find((d) => h1(`${EX}/${base}/${d}/${d}.md`) === ownerName);
        if (!dir) return emit(child, `${where} names "${ownerName}" as its owner, which names no ${t.owner} in ${EX}/ (R4)`);
        const folder = `${EX}/${base}/${dir}/${/** @type {string} */ (t.folder).split("/").pop()}`;
        if (!(ls(folder) ?? []).some((f) => f.endsWith(".md") && h1(`${folder}/${f}`) === value))
          emit(child, `${where} says "${value}", which names no ${type} of ${t.owner} "${ownerName}" (R4)`);
      };

      const columnTables = columnTablesOf();
      walkMd(EX, (child, text) => {
        const type = typeOfFile(child);
        if (!type) return;
        const fmText = frontmatterOf(text);
        for (const { field, declared } of fieldsOf(type))
          for (const value of fieldValues(fmText, field)) held(child, `\`${field}\``, declared, value);
        // A reference names one entity (R9): a field declared `ref → <type>` or `ref? → <type>`
        // written as a list would draw two edges from one field. `array of …` is untouched.
        for (const { field, declared } of fieldsOf(type))
          if (/^ref\?? → (?!by )/.test(declared))
            if (writtenAsList(fmText, field))
              emit(child, `\`${field}\` is declared \`${declared}\` and carries a list; a reference names one entity (R9)`, { scope: "page", rule: "R9" });

        const sections = sectionsOf(text);
        for (const { section, columns } of columnTables.get(type) ?? []) {
          // A table whose columns differ from the schema's is the R16 check's finding, and a
          // cell read against the wrong column would be a second, wrong one.
          const table = tableOf(sections.get(section) ?? "");
          if (!table || table.columns.join("|") !== columns.map((c) => c.name).join("|")) continue;
          for (const row of table.rows)
            columns.forEach((col, n) => {
              const cell = (row[n] ?? "").trim();
              if (!cell || col.declared === "enum") return;
              const ref = refOf(col.declared);
              if (ref?.by) {
                /** @param {string} name */
                const cellOf = (name) => (row[columns.findIndex((c) => c.name === name)] ?? "").replace(/`/g, "").trim();
                // A type column declared enum lists the types a row may name, and a value off
                // that list is R8's finding; resolving by it would say the same thing again.
                const byTokens = columns.find((c) => c.name === ref.by)?.tokens;
                if (byTokens?.length && cellOf(ref.by) && !byTokens.includes(cellOf(ref.by))) return;
                heldBy(child, section, col.name, ref, cellOf, cell.replace(/`/g, "").trim());
                return;
              }
              held(child, `\`${col.name}\` in "## ${section}"`, col.declared, cell);
            });
        }

        // A heading in a grouped section is a declared reference like a cell (R9), so it is
        // held on the same terms. The parser throws R4 on one that names nothing; without this
        // the checker would report green over a file the parser refuses to read.
        for (const { section, declared } of groupedOf(type))
          for (const name of headingsIn(sections.get(section)))
            held(child, `\`### ${name}\` in "## ${section}"`, declared, name);
      });
    },
  },
  {
    // R16. `core/` declares a type system and this check holds an instance to it, from the
    // side the parser cannot see: the parser reads a schema to decide which values are edges,
    // and this file reads the same schema to say whether the values written are the ones it
    // allows: a `number` is written as digits, a table carries the columns its schema
    // declares, a required cell is filled and an enum cell holds a listed value. Whether a
    // declared reference resolves, and on its declared type, is R4's, and "references
    // resolve" above holds it on every page.
    //
    // Every table is addressed by the caption naming its section, never by counting, and no
    // section is named in this file: R9 makes the caption what says which section a column
    // table belongs to, so the schemas say which body tables exist and this check reads them
    // all. That is what retired the `columnsOf("profile", "Skills")` the R4 check carried —
    // the one body table this script knew how to look for, out of the four now read.
    name: "the instance is held to what the schemas declare",
    rule: "R16",
    scope: "page",
    run() {
      // What every type declares about its body tables, read once for this check's own walks.
      const columnTables = columnTablesOf();

      // A column typed enum lists its permitted values in its own Description, a schema fact
      // this reports once per schema, at the schema, rather than once per cell a walk over
      // every instance file would otherwise re-read it for: `columnTablesOf` already found
      // the empty case and left `tokens` empty there, so nothing here re-parses a Description.
      for (const [type, tables] of columnTables)
        for (const { section, columns } of tables)
          for (const col of columns)
            if (col.declared === "enum" && !/** @type {string[]} */ (col.tokens).length)
              enumOpensWithNoList(schemaOf(type), `\`${col.name}\` in "## ${section}"`);

      // 3. A column table declares at most one drawing reference. A row is one fact and draws
      // one edge, so a second reference column would be a second claim no row makes. Where
      // the column stands is the schema author's choice: the parser draws from the declared
      // column wherever it is. A table declaring no reference draws nothing and is data, which
      // is a table's other legal shape.
      for (const [type, tables] of columnTables)
        for (const { section, columns } of tables) {
          const draws = columns.filter((c) => refOf(c.declared)?.draws);
          if (!draws.length) {
            // A qualifier with nothing to qualify is a contradiction in the schema itself: a
            // qualifier is an attribute of the edge its row draws, and a table declaring no
            // reference draws none, so the schema describes an attribute of nothing.
            const q = columns.filter((c) => refOf(c.declared) && !/** @type {NonNullable<ReturnType<typeof refOf>>} */ (refOf(c.declared)).draws);
            if (q.length)
              emit(schemaOf(type), `"## ${section}" declares ${q.map((c) => "\`" + c.name + "\`").join(", ")} as ${q.length === 1 ? "a qualifier" : "qualifiers"} and no reference; a qualifier qualifies the edge its row draws, and this table draws none`, { scope: "schema" });
            continue;
          }
          if (draws.length > 1)
            emit(schemaOf(type), `"## ${section}" declares ${draws.length} references (${draws.map((c) => c.name).join(", ")}); a row draws one edge, so one column names what it points at and the rest qualify it`, { scope: "schema" });
        }

      walkMd(EX, (child, text) => {
        const type = typeOfFile(child);
        if (!type) return;
        const fmText = frontmatterOf(text);

        for (const { field, declared } of fieldsOf(type)) {
          // 2. A number is digits. R16 makes `number` a statement about the written form and
          // not a parsed type, because this is a model made of Markdown: every value in every
          // file is text, and what a serializer turns that text into is its own business.
          if (declared === "number") {
            const value = fmWritten(fmText, field);
            if (value !== null && !DIGITS.test(value))
              emit(child, `\`${field}\` is declared \`number\` and says "${value}"; R16 wants it written as digits${quotedHint(value)}`);
          }
        }

        const sections = sectionsOf(text);
        for (const { section, columns } of columnTables.get(type) ?? []) {
          // A table that is not there is the sections table's business — Required says whether
          // the section must exist, and nothing reads it yet. What is held here is a table
          // that IS there, against the columns declared for it.
          const table = tableOf(sections.get(section) ?? "");
          if (!table) continue;
          const want = columns.map((c) => c.name).join("|");
          if (table.columns.join("|") !== want) {
            emit(child, `"## ${section}" columns are ${table.columns.join("|")}; the schema declares ${want}`);
            continue;
          }
          for (const row of table.rows)
            columns.forEach((col, n) => {
              const cell = (row[n] ?? "").trim();
              if (!cell) {
                // A blank enum cell is answered the way a missing enum field is: by the values
                // that would fill it, since the author who left it blank is the one reader who
                // needs them and the schema is a file away.
                const named = col.tokens?.length ? ` — one of ${col.tokens.map((v) => `\`${v}\``).join(", ")}` : "";
                if (col.required) emit(child, `a "## ${section}" row has no ${col.name}${named}`);
                return;
              }
              // A number is digits in a table as in frontmatter: R16 makes `number` a statement
              // about the written form, wherever the value is written.
              if (col.declared === "number") {
                if (!DIGITS.test(cell))
                  emit(child, `\`${col.name}\` in "## ${section}" is declared \`number\` and says "${cell}"; R16 wants it written as digits`);
                return;
              }
              // A date is one of R9's three forms in a table as in frontmatter, and says so in
              // the words the frontmatter check uses.
              if (col.declared === "date") {
                if (!DATE.test(cell))
                  emit(child, `\`${col.name}\` in "## ${section}" is declared \`date\` and says "${cell}"; R9 wants YYYY, YYYY-MM or YYYY-MM-DD`, { rule: "R9" });
                return;
              }
              if (col.declared === "enum") {
                // A schema whose enum lists no tokens already failed once, above, in the loop
                // that walks columnTablesOf()'s result and turns an empty `tokens` into a
                // failure; col.tokens is empty exactly there, so there is nothing left to hold
                // a cell to, and this returns in silence rather than saying the same schema
                // fact again for every row that reaches it. columnTablesOf() itself stays free
                // of `fail` by design: putting one back inside it would report this fact once
                // per caller instead of once per schema.
                if (/** @type {string[]} */ (col.tokens).length && !/** @type {string[]} */ (col.tokens).includes(cell))
                  emit(child, `\`${col.name}\` in "## ${section}" is "${cell}", and ${type}-schema.md permits ${/** @type {string[]} */ (col.tokens).map((t) => "\`" + t + "\`").join(", ")} (R8)`, { rule: "R8" });
                return;
              }
            });
        }
      });
    },
  },
  {
    // A column table declares at most one reference, and a row is one edge. Two rows naming
    // the same entity are therefore two edges between the same pair, and what tells them
    // apart is the role column: without it the second row states the first one again, and a
    // reader cannot tell a duplicate from a distinction. So the role is optional in general
    // and required, one per row and no two alike, exactly where the pair repeats, which is a rule a check can hold and a
    // writer cannot be expected to remember. The section is found by its shape — a reference
    // column beside a column named `As` — and never by the type it belongs to.
    name: "a repeated reference in a table names the role each row plays",
    rule: "R16",
    scope: "page",
    run() {
      for (const [type, tables] of columnTablesOf()) {
        for (const { section, columns } of tables) {
          const ref = columns.findIndex((c) => refOf(c.declared)?.draws);
          const as = columns.findIndex((c) => c.name === "As");
          if (ref < 0 || as < 0) continue;
          walkMd(EX, (child, text) => {
            if (typeOfFile(child) !== type) return;
            const table = tableOf(sectionsOf(text).get(section) ?? "");
            if (!table) return;
            // Rows are gathered by the entity they name, so a failure is about one pair and is
            // said once for it: a row-by-row report would print the same sentence for every
            // blank cell and still not say which rows it meant.
            /** @type {Map<string, string[]>} */
            const byTarget = new Map();
            for (const row of table.rows) {
              const name = (row[ref] ?? "").trim();
              if (!name) continue;
              if (!byTarget.has(name)) byTarget.set(name, []);
              /** @type {string[]} */ (byTarget.get(name)).push((row[as] ?? "").trim());
            }
            for (const [name, roles] of byTarget) {
              if (roles.length < 2) continue;
              // A role that is blank tells its row from nothing, and a role two rows share tells
              // them from each other no better, so both are the same failure of the same pair.
              // Which one it is goes into the message, because the fix differs.
              const blank = roles.filter((r) => !r).length;
              const filled = roles.filter((r) => r);
              const shared = [...new Set(filled.filter((r, i) => filled.indexOf(r) !== i))];
              /** @type {string[]} */
              const problems = [];
              if (blank) problems.push(`${blank} of them ${blank === 1 ? "leaves" : "leave"} \`As\` blank`);
              if (shared.length) problems.push(`more than one carries ${shared.map((r) => `\`As\` "${r}"`).join(", ")}`);
              if (problems.length)
                emit(child, `"## ${section}" names "${name}" in ${roles.length} rows and ${problems.join(", and ")}; each edge between one pair carries an \`As\` of its own, because the role is what tells them apart (R16)`);
            }
          });
        }
      }
    },
  },
  {
    // R3: every reference is by canonical name, never by file path and never by filename. It was
    // the agent pass's alone until a process's phases were found written as links to their files,
    // which the schema of the day asked for and no check read; the list sat in the reference
    // instance through every review, and a renamed phase would have rotted in it unseen. The
    // half of R3 a machine can read is this: a Markdown link inside an entity whose target is a
    // path into the container. Whatever its text says, it names something of the model by where
    // the file lies. A target that does not exist fails as well, since a rotten path is still a
    // path, and so does a folder.
    //
    // What is not read as one. An address with a scheme, a fragment of the same page and a path
    // that leaves the container name nothing of the model: a document or a place is no entity,
    // and its address is a fact, which is what a References table holds. An image is an embed and
    // not a reference. Code is not prose, fenced or inline, so a schema's example of a link is
    // not a link. A README is never an entity (R6), so its index of links is its own business.
    // A name written in double brackets is not read here either: it is a name, and where a
    // schema declares the position R16 already refuses the brackets as part of it.
    name: "an entity names another by its canonical name, never by a link to its file",
    rule: "R3",
    scope: "page",
    run() {
      // No lookbehind here, deliberately. A regex literal is parsed with the file, so `(?<!!)`
      // is a syntax error rather than a failed match on an engine without it — Safari gained
      // lookbehind in 16.4 — and this file is bundled into the Obsidian plugin, which runs on a
      // phone. An image is `![alt](src)`, so the `!` is read from the character before the match.
      const LINK = /\[([^\]]+)\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
      walkMd(EX, (child, text) => {
        if (!typeOfFile(child)) return;
        const here = child.split("/").slice(0, -1);
        let fenced = false;
        for (const raw of text.split("\n")) {
          if (/^\s*(```|~~~)/.test(raw)) {
            fenced = !fenced;
            continue;
          }
          if (fenced) continue;
          const line = raw.replace(/`[^`]*`/g, "");
          for (const m of line.matchAll(LINK)) {
            // An image is an embed and not a reference.
            if (m.index > 0 && line[m.index - 1] === "!") continue;
            const target = m[2].replace(/^<|>$/g, "");
            if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#") || target.startsWith("//")) continue;
            let path = target.split("#")[0].split("?")[0];
            try {
              path = decodeURIComponent(path);
            } catch {
              // not percent-encoded after all; read it as written
            }
            // Resolved as a forge or an editor resolves it: from the file's own folder, or from
            // the repository's root where it opens with a slash.
            const parts = path.startsWith("/") ? [] : [...here];
            for (const seg of path.split("/")) {
              if (seg === "" || seg === ".") continue;
              if (seg === "..") parts.pop();
              else parts.push(seg);
            }
            const resolved = parts.join("/");
            if (resolved !== EX && !resolved.startsWith(`${EX}/`)) continue;
            emit(child, `links "${m[1]}" to ${target}, a path into ${EX}/; an entity names another by its canonical name and never by where its file lies (R3), so write the name, and leave making it a link to whatever shows the model`);
          }
        }
      });
    },
  },
  {
    // R2: two entities of one type may not share a name, and for an owned type the name is
    // unique within its owner, so one name across owners is allowed, as the parser allows it,
    // and within one owner it is a failure. An unowned type is held across the whole model.
    // No type is named.
    name: "a name is unique within its type, or within its owner",
    rule: "R2",
    scope: "cross-page",
    run() {
      /** @type {Map<string, Map<string, string>>} */
      const firstOf = new Map();
      walkMd(EX, (child, text) => {
        const type = typeOfFile(child);
        if (!type || TYPES.find((t) => t.type === type)?.owner) return;
        const name = text.match(/^#\s+(.+?)\s*$/m)?.[1];
        if (!name) return;
        if (!firstOf.has(type)) firstOf.set(type, new Map());
        const seen = /** @type {Map<string, string>} */ (firstOf.get(type));
        // The line opens with no path: the finding is the first file's, beside the second.
        if (seen.has(name)) emit(/** @type {string} */ (seen.get(name)), `two ${type} files share the canonical name "${name}": ${seen.get(name)} and ${child}; two entities of one type may not share a name (R2)`, { bare: true, related: [child] });
        else seen.set(name, child);
      });

      for (const owned of TYPES.filter((t) => t.owner && t.folder)) {
        const owner = TYPES.find((t) => t.type === owned.owner);
        if (!owner?.folder) continue;
        const base = `${EX}/${owner.folder.split("/")[0]}`;
        for (const name of ls(base) ?? []) {
          const folder = `${base}/${name}/${/** @type {string} */ (owned.folder).split("/").pop()}`;
          /** @type {Map<string, string>} */
          const seen = new Map();
          for (const f of (ls(folder) ?? []).filter((f) => f.endsWith(".md") && f !== "README.md")) {
            const h1 = (read(`${folder}/${f}`) ?? "").match(/^#\s+(.+?)\s*$/m)?.[1];
            if (!h1) continue; // no H1 is the filename check's finding
            if (seen.has(h1))
              emit(`${folder}/${f}`, `shares the name "${h1}" with ${folder}/${seen.get(h1)}; a name of an owned type is unique within its owner, ${base}/${name} (R2)`, { related: [`${folder}/${seen.get(h1)}`] });
            else seen.set(h1, f);
          }
        }
      }
    },
  },
  {
    // R5 nests an owned collection inside its owner, and a name of an owned type is its owner's.
    // Every reference core makes to an owned type is written inside that owner's subtree: a
    // process names its phases, a phase the phase its gate leads to, a profile the experience a
    // fact comes from. Each schema says in prose that the name is one of the owner's own, and
    // "references resolve" cannot hold that: it reads names by type across the instance, so one profile's
    // evidence naming another profile's experience finds that name and passes it. The parser
    // resolves an owned name within its owner (R4) and refuses it; this is the checks saying the
    // same, so the checker never passes what the parser refuses.
    //
    // No type is named. It is held wherever a schema declares a field, a column or a grouped
    // heading as `ref`, `array of ref` or `qualifier` to a type that is owned, in an entity that
    // is the owner or is owned by the same owner, which is where the scope is known: the owner's
    // own folder of the owned type. A `ref?` is optional by declaration and is held to nothing
    // here, as everywhere. A reference to an owned type written outside every owner of it has no
    // scope to be held to and is not read here; core declares one, the `by … in` form
    // (`ref → by <Column> in <Owner>`, R4, R9), and it is held by its own reader, `resolveBy` in
    // the parser and `heldBy` below, not this check.
    name: "a name of an owned type is one of its owner's own",
    rule: "R5",
    scope: "reference",
    run() {
      /** @type {Map<string | null, TypeEntry>} */
      const ownedTypes = new Map(TYPES.filter((t) => t.owner).map((t) => [t.type, t]));
      /** @param {string | undefined} cell */
      const clean = (cell) => (cell ?? "").replace(/`/g, "").trim();
      /** @param {string} declared */
      const targetOf = (declared) => declared.match(/^(?:array of )?(?:ref|qualifier) → (.+)$/)?.[1] ?? null;
      /** @param {string} type */
      const declaredOf = (type) => {
        /** @type {({ kind: "field", field: string, target: string | null } | { kind: "column", section: string, column: string, target: string | null } | { kind: "heading", section: string, target: string | null })[]} */
        const out = [];
        for (const { field, declared } of fieldsOf(type))
          if (ownedTypes.has(targetOf(declared))) out.push({ kind: "field", field, target: targetOf(declared) });
        for (const b of blocksOf(sectionsOf(read(schemaOf(type)) ?? "").get("Sections") ?? "").filter((b) => b.section && b.table))
          for (const r of /** @type {PipeTable} */ (b.table).rows)
            if (ownedTypes.has(targetOf(clean(r[2])))) out.push({ kind: "column", section: /** @type {string} */ (b.section), column: clean(r[0]), target: targetOf(clean(r[2])) });
        for (const g of groupedOf(type))
          if (ownedTypes.has(targetOf(g.declared))) out.push({ kind: "heading", section: g.section, target: targetOf(g.declared) });
        return out;
      };
      /** @type {Map<string | null, ReturnType<typeof declaredOf>>} */
      const declared = new Map(TYPES.map((t) => [t.type, declaredOf(t.type)]));

      /** @type {Map<string, Set<string>>} */
      const ownOf = new Map();
      /** @param {string} folder */
      const own = (folder) => {
        if (!ownOf.has(folder))
          ownOf.set(
            folder,
            new Set(
              /** @type {string[]} */ ((ls(folder) ?? [])
                .filter((f) => f.endsWith(".md") && f !== "README.md")
                .map((f) => (read(`${folder}/${f}`) ?? "").match(/^#\s+(.+?)\s*$/m)?.[1])
                .filter(Boolean)),
            ),
          );
        return /** @type {Set<string>} */ (ownOf.get(folder));
      };

      // Every H1 of an owned type, across all its owners.
      /** @type {Map<string, Set<string>>} */
      const everywhere = new Map();
      /** @param {string} ownedType */
      const anywhere = (ownedType) => {
        if (!everywhere.has(ownedType)) {
          /** @type {Set<string>} */
          const names = new Set();
          walkMd(EX, (path, body) => {
            if (typeOfFile(path) !== ownedType) return;
            const h1 = body.match(/^#\s+(.+?)\s*$/m)?.[1];
            if (h1) names.add(h1);
          });
          everywhere.set(ownedType, names);
        }
        return /** @type {Set<string>} */ (everywhere.get(ownedType));
      };

      walkMd(EX, (child, text) => {
        const type = typeOfFile(child);
        for (const decl of declared.get(type) ?? []) {
          const ownedSpec = /** @type {TypeEntry} */ (ownedTypes.get(decl.target));
          const ownerType = ownedSpec.owner;
          const ownerSpec = TYPES.find((t) => t.type === ownerType);
          if (!ownerSpec?.folder) continue;
          // The scope is known where the entity is the owner, or is owned by the same owner. Written
          // anywhere else, a reference to an owned type has no owner to be resolved in and names
          // nothing (R4): the parser refuses it, and so does this.
          const rel = child.slice(EX.length + 1).split("/");
          const inside =
            (type === ownerType || TYPES.find((t) => t.type === type)?.owner === ownerType) &&
            rel[0] === ownerSpec.folder.split("/")[0] && rel.length >= 3;
          const folder = inside ? `${EX}/${rel[0]}/${rel[1]}/${/** @type {string} */ (ownedSpec.folder).split("/").pop()}` : null;

          const sections = decl.kind === "field" ? null : sectionsOf(text);
          let /** @type {string[]} */ values, /** @type {(v: string) => string} */ where;
          if (decl.kind === "field") {
            values = fieldValues(frontmatterOf(text), decl.field);
            where = () => `\`${decl.field}\``;
          } else if (decl.kind === "column") {
            const table = tableOf(/** @type {Map<string, string>} */ (sections).get(decl.section) ?? "");
            const at = table ? table.columns.indexOf(decl.column) : -1;
            values = at < 0 ? [] : /** @type {PipeTable} */ (table).rows.map((r) => (r[at] ?? "").trim()).filter(Boolean);
            where = () => `\`${decl.column}\` in "## ${decl.section}"`;
          } else {
            values = headingsIn(/** @type {Map<string, string>} */ (sections).get(decl.section));
            where = (v) => `\`### ${v}\` in "## ${decl.section}"`;
          }
          if (!folder) {
            for (const value of new Set(values))
              emit(child, `${where(value)} says "${value}", written outside every ${ownerType}; ${decl.target} entities are named only within the ${ownerType} that owns them, so this names nothing (R4)`, { scope: "page", rule: "R4" });
            continue;
          }
          const whose = type === ownerType ? "its own" : `its ${ownerType}'s own`;
          // A name that is no entity of the type anywhere is R4's to report, that it resolves
          // nowhere; this check speaks only of one that resolves and is another owner's, so one
          // cause is one finding.
          for (const value of new Set(values))
            if (anywhere(/** @type {string} */ (decl.target)).has(value) && !own(folder).has(value))
              emit(child, `${where(value)} says "${value}", which is not one of ${whose}: no ${decl.target} in ${folder}/ has that H1, and ${decl.target} entities are named only within the ${ownerType} that owns them (R5)`);
        }
      });
    },
  },
  {
    // R9 lets a schema say which kind of list a section holds, because the two kinds mean
    // different things: a numbered list is a sequence, the order a phase's work is done in, and
    // a bulleted one is a set. Every list section holds one kind, and until a schema could
    // declare it the only reader of the difference was the check below on grouped sections,
    // which took the marker as a stand-in for which section it was in. That let an entry's
    // achievements pass when numbered under no kind, and told a phase's bulleted activities to
    // stand under a track, which the phase schema forbids.
    //
    // The kind governs the list and not the section: what is read is an item at the left
    // margin outside a fence, so the sentence that opens a gate's criteria and the paragraph
    // that closes them are free, and an indented sub-point may be of either kind. One finding
    // per section, however many items are wrong. A required section that declares a kind
    // carries at least one item, as a required list field carries an entry: a section of
    // refusals with no refusal in it has answered nothing. No type and no section is named;
    // a section that declares no kind is not read at all.
    name: "a section holds the kind of list its schema declares",
    rule: "R16",
    scope: "page",
    run() {
      const word = { Bulleted: "bullet", Numbered: "numbered item" };
      for (const t of TYPES) {
        const kinds = listKindsOf(t.type);
        for (const k of kinds.filter((k) => k.shape === "Table"))
          emit(schemaOf(t.type), `"## ${k.section}" says Table. and then ${k.kind}., and a table holds rows, not a list; a kind follows \`Grouped.\` or stands alone (R9)`, { scope: "schema", rule: "R9" });
        const held = kinds.filter((k) => k.shape !== "Table");
        if (!held.length) continue;
        walkMd(EX, (child, text) => {
          if (typeOfFile(child) !== t.type) return;
          const sections = sectionsOf(text);
          for (const k of held) {
            const body = sections.get(k.section);
            if (body === undefined) continue; // an absent section is the required-sections check's finding
            const items = marginItems(body);
            const other = k.kind === "Bulleted" ? "Numbered" : "Bulleted";
            if (items.includes(other))
              emit(child, `"## ${k.section}" has a ${word[other]}, and its schema declares the section ${k.kind}.; ${k.kind === "Numbered" ? "a numbered list is a sequence, so number the items in the order they happen" : "a bulleted list is a set, so write each item with a dash"} (R16)`);
            else if (k.required && items.length === 0)
              emit(child, `"## ${k.section}" has no item, and its schema requires the section and declares it ${k.kind}.; a required list section carries at least one item (R16)`);
          }
        });
      }
    },
  },
  {
    // R16 holds a required list section to one item, and a required table section to one row
    // for the same reason: a header alone is a section written and nothing written in it. The
    // schema says which sections are required and which are tables, and no type is named here.
    // Two absences are other checks' findings and stay single: a section not there at all is
    // "required sections are present"'s, and an owner's listing that holds no table is the
    // listing check's, which says what a table is. What is left is a table with no row, and a
    // required table section written as prose, which that check never reads.
    name: "a required table section carries at least one row",
    rule: "R16",
    scope: "page",
    run() {
      const tables = columnTablesOf();
      const listings = new Set(ownerListings().map((l) => `${l.file}\u0000${l.section}`));
      for (const t of TYPES) {
        const rows = /** @type {(Block & { table: PipeTable }) | undefined} */ (blocksOf(sectionsOf(read(schemaOf(t.type)) ?? "").get("Sections") ?? "")
          .find((b) => !b.section && !b.grouped && b.table))?.table.rows ?? [];
        const required = new Set(rows
          .filter((r) => (r[1] ?? "").replace(/`/g, "").trim() === "Yes")
          .map((r) => (r[0] ?? "").replace(/`/g, "").trim().match(/^##\s+(.+)$/)?.[1]?.trim())
          .filter(Boolean));
        const held = (tables.get(t.type) ?? []).map((x) => x.section).filter((s) => required.has(s));
        if (!held.length) continue;
        walkMd(EX, (child, text) => {
          if (typeOfFile(child) !== t.type) return;
          const sections = sectionsOf(text);
          for (const section of held) {
            const body = sections.get(section);
            if (body === undefined) continue;
            const table = tableOf(body);
            if (!table && listings.has(`${child}\u0000${section}`)) continue;
            if (!table || table.rows.length === 0)
              emit(child, `"## ${section}" has no row, and its schema requires the section and declares it Table.; a required table section carries at least one row (R16)`);
          }
        });
      }
    },
  },
  {
    // R16 holds an instance to what its schema declares, and R9 lets a schema declare that a
    // qualifier agrees with its row: a column typed `qualifier → <type>` whose Description
    // opens `` `<field>` lists `<Column>`. `` says the entity the cell names carries, in that
    // field, the entity the same row's `<Column>` names. A profile's evidence is where core
    // says it, so that the experience a fact comes from is one that lists the skill the fact
    // stands under, and a row cannot borrow a period that never touched the claim.
    //
    // No type, section or field is named here: `joinsOf` reads them off the schemas. The
    // declaration is held to naming things that exist before any page is read, because one
    // that names nothing would otherwise hold nothing, in silence. A blank cell names nothing
    // and is held to nothing, and a cell naming no entity of the type is R4's finding above
    // and R5's where it is another owner's, so one cause stays one finding.
    name: "a cell agrees with its row where the schema says it does",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        const schemaPath = schemaOf(t.type);
        for (const j of joinsOf(t.type).lists) {
          const where = `\`${j.field}\` lists \`${j.by}\`, on \`${j.column}\` in "## ${j.section}"`;
          // A declaration that names nothing is the schema's own defect, and its rule is R9's.
          /** @param {string} message */
          const declaration = (message) => emit(schemaPath, message, { scope: "schema", rule: "R9" });
          const target = TYPES.find((x) => x.type === j.target);
          const field = target && fieldsOf(/** @type {string} */ (j.target)).find((f) => f.field === j.field);
          const listed = field?.declared.match(/^(?:array of )?ref → (.+)$/)?.[1] ?? null;
          if (!target || !read(schemaOf(/** @type {string} */ (j.target)))) { declaration(`${where}, but \`${j.column}\` is not declared \`qualifier → <type>\` of a type with a schema here (R9)`); continue; }
          if (!listed) { declaration(`${where}, but ${j.target}-schema.md declares no field \`${j.field}\` as \`ref\` or \`array of ref\` (R9)`); continue; }
          if (j.byTarget === null) { declaration(`${where}, but that table declares no column \`${j.by}\` as a reference (R9)`); continue; }
          if (j.byTarget !== listed) { declaration(`${where}, but \`${j.by}\` names a ${j.byTarget} and \`${j.field}\` lists ${listed} entities, so the two can never agree (R9)`); continue; }

          walkMd(EX, (child, text) => {
            if (typeOfFile(child) !== t.type) return;
            const table = tableOf(sectionsOf(text).get(j.section) ?? "");
            const at = table ? table.columns.indexOf(j.column) : -1, byAt = table ? table.columns.indexOf(j.by) : -1;
            if (at < 0 || byAt < 0) return; // a table without its declared columns is the column check's finding
            for (const row of /** @type {PipeTable} */ (table).rows) {
              const cell = (row[at] ?? "").trim(), by = (row[byAt] ?? "").trim();
              if (!cell || !by) continue;
              const named = entityNamed(child, t.type, target, cell);
              if (!named) continue;
              if (!fieldValues(frontmatterOf(named.text), j.field).includes(by))
                emit(child, `a row of "## ${j.section}" under "${by}" names \`${j.column}\` "${cell}", and ${named.path} does not list "${by}" in \`${j.field}\`; the schema declares that it does, so either the ${j.target} gains the ${listed} or the row names another ${j.target} (R16)`, { related: [named.path] });
            }
          });
        }
      }
    },
  },
  {
    // The other join R9 lets a schema declare: a section marked `Table.` that goes on
    // `` Under `## <Section>`. `` references the same entities as the table it names. Read
    // both ways, because the two misses are different defects with different repairs: a row
    // here that stands under something the other table never claimed, and a claim there with
    // no row here under it. Core says it of a profile's evidence and its skills, which is the
    // sentence the reference instance opens on, that no claim stands without its evidence.
    //
    // Which column is meant is never said, since R9 gives a column table at most one
    // reference. A page with neither section has nothing to hold; a page with the claims and
    // no section under them has every claim reported, each by name, because a section left
    // out is how nothing at all gets written under a claim.
    name: "a table standing under another references what it references",
    rule: "R16",
    scope: "page",
    run() {
      for (const t of TYPES) {
        const schemaPath = schemaOf(t.type);
        for (const j of joinsOf(t.type).under) {
          const where = `"## ${j.section}" says Under \`## ${j.under}\``;
          // A declaration that names nothing is the schema's own defect, and its rule is R9's.
          /** @param {string} message */
          const declaration = (message) => emit(schemaPath, message, { scope: "schema", rule: "R9" });
          if (j.underColumn === undefined) { declaration(`${where}, but the schema declares no table section "## ${j.under}" (R9)`); continue; }
          if (!j.column || !j.underColumn) { declaration(`${where}, but ${!j.column ? `"## ${j.section}"` : `"## ${j.under}"`} declares no \`ref → <type>\` column to stand under or be stood under by (R9)`); continue; }
          if (j.column.target !== j.underColumn.target) { declaration(`${where}, but the one references ${j.column.target} entities and the other ${j.underColumn.target}, so neither can stand under the other (R9)`); continue; }

          walkMd(EX, (child, text) => {
            if (typeOfFile(child) !== t.type) return;
            const sections = sectionsOf(text);
            /** @param {string} section @param {string} column */
            const valuesOf = (section, column) => {
              const table = tableOf(sections.get(section) ?? "");
              const at = table ? table.columns.indexOf(column) : -1;
              return at < 0 ? [] : /** @type {PipeTable} */ (table).rows.map((r) => (r[at] ?? "").trim()).filter(Boolean);
            };
            const above = new Set(valuesOf(j.under, /** @type {{ column: string, target: string | null }} */ (j.underColumn).column)), below = new Set(valuesOf(j.section, /** @type {{ column: string, target: string | null }} */ (j.column).column));
            for (const v of below)
              if (!above.has(v)) emit(child, `a row of "## ${j.section}" stands under "${v}", which "## ${j.under}" does not name; the schema declares the one table under the other, so the row goes or the claim is made (R16)`);
            for (const v of above)
              if (!below.has(v)) emit(child, `"## ${j.under}" names "${v}" and nothing in "## ${j.section}" stands under it; the schema declares the one table under the other, so the claim gets a row or is withdrawn (R16)`);
          });
        }
      }
    },
  },
  {
    // R5 makes an owned collection nest inside its owner, so what an owner owns is a fact of
    // the tree, and a table in which the owner says so is held to the tree. R16 already holds
    // each cell to the declared type and cannot see this: it reads names by type across the
    // instance, so a row naming another owner's entity passes it; that half is the check above's,
    // which holds every such name to its owner as the parser does. What is
    // left here is what only a listing has: that it is complete, and says each thing once.
    // `ownerListings` above says what is read and what is not.
    name: "an owner's table of what it owns lists all of it, each once",
    rule: "R5",
    scope: "cross-page",
    run() {
      for (const { file, where, rows, mine, pageOf, ownedType, folder } of ownerListings()) {
        if (!rows) continue; // no table to read: the next check's finding, said once
        const seen = new Set();
        for (const row of rows) {
          // A row written twice is the table's own fault, read on its page alone.
          if (seen.has(row)) emit(file, `${where} lists "${row}" twice; an owner lists each ${ownedType} it owns once`, { scope: "page" });
          seen.add(row);
          // A row that is not the owner's own is the finding of the check above, said once.
        }
        for (const h1 of mine.keys())
          if (!seen.has(h1)) emit(file, `${where} does not list "${h1}", which ${folder}/ holds; an owner lists every ${ownedType} it owns (R5)`, { related: [/** @type {string} */ (pageOf.get(h1))] });
      }
    },
  },
  {
    // R9 fixes what a schema may declare, a table-valued section among it, and makes a schema's
    // writing rules part of the type. Two of them are read here, because a machine can: that the
    // section a schema declares a table holds one, and that the order of its rows is the order
    // the owned entities give each other. The first matters more than it looks. The checks'
    // table reader refuses a separator row that is not plain dashes, and the parser reads such a
    // table all the same and draws its edges; and a section still written the way an older core
    // asked for, a list of links, holds no table at all. Either way the check above has no rows
    // and would say nothing, so an instance could take a release that rewrites the section,
    // rewrite nothing, and stay green. The second half hangs on a field of the owned type
    // declared `ref → <itself>`, a phase's `gate-to`: each entity names its successor, the
    // table says the same a second time, and the two are held to each other.
    name: "an owner's table of what it owns is a table, in the order the owned give",
    rule: "R9",
    scope: "cross-page",
    run() {
      for (const { file, where, section, column, rows, mine, pageOf, order, ownedType, successor } of ownerListings()) {
        if (!rows) {
          emit(file, `"## ${section}" holds no table the checks can read, and the ${typeOfFile(file)} schema declares it a table with the column \`${column}\`; a table opens with a header row and a separator row of plain dashes, without alignment colons, and a list or links to files are not one (R9)`, { scope: "page" });
          continue;
        }
        if (!successor) continue;
        /** @param {string} h1 */
        const page = (h1) => /** @type {string} */ (pageOf.get(h1));
        // Order is held only between rows that are the owner's own, each once; a row that is
        // not has been named by the check above, and one finding per cause is enough.
        /** @type {string[]} */ (order).forEach((row, i) => {
          const says = mine.get(row);
          const next = /** @type {string[]} */ (order)[i + 1];
          if (next === undefined) {
            if (says) emit(file, `${where} ends on "${row}", whose \`${successor}\` says "${says}"; the last ${ownedType} leads nowhere, and only the last`, { related: [page(row)] });
          } else if (says !== next) {
            emit(file, `${where} puts "${next}" after "${row}", whose \`${successor}\` says ${says ? `"${says}"` : "nothing"}; the table and \`${successor}\` state one order`, { related: [page(row), page(next)] });
          }
        });
      }
    },
  },
  {
    // The owner's order is what the successor field and the owner's table state together, and
    // a page's own table may name entities of its own type for another reason: a phase's
    // `## If not met` names where work goes when its gate fails. That is this phase or one
    // before it; a later one would be work skipped because a gate failed, which is a happy path
    // and the successor field's to state. Found as the order check is found, by what the
    // schemas declare, an owned type with a field `ref → <itself>` and a column of its own
    // table declared `ref → <itself>`, and no type is named. A name the owner does not list is
    // the listing check's finding, and a name that resolves to nothing in the owner is R4's.
    name: "a row that names its own kind of entity names this one or one before it",
    rule: "R16",
    scope: "cross-page",
    run() {
      const tables = columnTablesOf();
      for (const { folder, pageOf, ownedType, successor, rows, order } of ownerListings()) {
        if (!successor || !rows) continue;
        const columns = (tables.get(ownedType) ?? []).flatMap((t) =>
          t.columns.filter((c) => /^ref\?? → /.test(c.declared) && c.declared.replace(/^ref\?? → /, "") === ownedType).map((c) => ({ section: t.section, column: c.name })));
        if (!columns.length) continue;
        for (const f of (ls(folder) ?? []).filter((f) => f.endsWith(".md") && f !== "README.md")) {
          const page = `${folder}/${f}`;
          const text = read(page) ?? "";
          const own = text.match(/^#\s+(.+?)\s*$/m)?.[1];
          const at = /** @type {string[]} */ (order).indexOf(/** @type {string} */ (own));
          if (at < 0) continue;
          const sections = sectionsOf(text);
          for (const { section, column } of columns) {
            const table = tableOf(sections.get(section) ?? "");
            const i = table ? table.columns.indexOf(column) : -1;
            if (i < 0) continue;
            for (const row of /** @type {PipeTable} */ (table).rows) {
              const named = (row[i] ?? "").trim();
              const there = /** @type {string[]} */ (order).indexOf(named);
              if (there > at)
                emit(page, `a "## ${section}" row names "${named}" in \`${column}\`, which comes after "${own}" in its owner's order; a row names this ${ownedType} or one before it, and the way forward is \`${successor}\`'s (R16)`, { related: [/** @type {string} */ (pageOf.get(named))] });
            }
          }
        }
      }
    },
  },
  {
    // R9's writing rule for any ranked type, stated once in the vocabulary rather than per
    // type: `rank`, typed `number`, is an entity's order within its type, and two entities
    // claiming the same position leave nothing for a reader — or the check above — to order
    // them by. Achievement kinds were the first to need it, and `proficiency-level` needs it
    // exactly as much, which is what makes this check generic rather than named for the type
    // that first needed it, a rule its schema once stated in prose and this check holds: it keys
    // on the field a schema declares, `number` named `rank`, and holds every type that
    // declares one, not a list of type names kept in step with core by hand.
    name: "two entities of a ranked type do not share a rank",
    rule: "R9",
    scope: "cross-page",
    run() {
      for (const { type } of TYPES) {
        if (!fieldsOf(type).some((f) => f.field === "rank" && f.declared === "number")) continue;
        /** @type {Map<number, { name: string, path: string }[]>} */
        const byRank = new Map();
        walkMd(EX, (child, text) => {
          if (typeOfFile(child) !== type) return;
          const name = text.match(/^#\s+(.+?)\s*$/m)?.[1];
          const rank = fmScalar(frontmatterOf(text), "rank");
          if (!name || rank === null || !DIGITS.test(rank)) return;
          const n = Number(rank);
          if (!byRank.has(n)) byRank.set(n, []);
          /** @type {{ name: string, path: string }[]} */ (byRank.get(n)).push({ name, path: child });
        });
        // The line opens with no path: the finding is the first page's, beside the others.
        for (const [rank, held] of byRank)
          if (held.length > 1)
            emit(held[0].path, `two ${type} entities share rank ${rank}: ${held.map((h) => `"${h.name}"`).join(", ")}; rank orders an entity within its type, and two cannot hold the same position`, { bare: true, related: held.slice(1).map((h) => h.path) });
      }
    },
  },
  {
    // A label on an invariant or a scenario is what a test, a specification or a code comment
    // cites from outside the model, so it is a token, and no two on one page are the same. Where
    // a page carries labels is stated on the type's row, as its folder is, and never read from a
    // schema's prose. A label that changes still breaks whatever cites it, and nothing inside the
    // model can see that; a label is unique within its page and not across pages. A row may name
    // several places, and a label is unique across all of them, so an extension and a step never
    // share one.
    name: "a label is a token, and no two on one page are the same",
    rule: "R16",
    scope: "page",
    run() {
      for (const { type, labels } of TYPES) {
        const places = labelPlacesOf(labels);
        if (!places.length) continue;
        walkMd(EX, (child, text) => {
          if (typeOfFile(child) !== type) return;
          // One set per page across every place, so a label in two tables of one page is a repeat.
          /** @type {Set<string>} */
          const seen = new Set();
          for (const place of places) {
            const body = sectionsOf(text).get(place.section);
            if (body === undefined) continue;
            /** @type {string[]} */
            const found = [];
            if (place.column) {
              const table = tableOf(body);
              const at = table ? table.columns.indexOf(place.column) : -1;
              if (!table || at === -1) continue;
              for (const row of table.rows) found.push(row[at] ?? "");
            } else {
              for (const line of body.split("\n")) {
                if (!line.startsWith("### ")) continue;
                const heading = line.slice(4).trim();
                const label = heading.match(/^([^:]+):\s+\S/)?.[1];
                if (label === undefined) {
                  emit(child, `"${heading}" under ## ${place.section} opens with no label; a heading there is "<Label>: <title>" (R16)`);
                  continue;
                }
                found.push(label);
              }
            }
            for (const label of found) {
              if (!LABEL.test(label)) emit(child, `"${label}" under ## ${place.section} is no label; a label is letters, digits and hyphens (R16)`);
              else if (seen.has(label)) emit(child, `"${label}" labels two items under ## ${place.section}; a label names one, so what cites it finds it (R16)`);
              seen.add(label);
            }
          }
        });
      }
    },
  },
  {
    // An extension branches from a step: its label is the step's label and one letter, so a reader
    // and a test find the step it alters. Both columns are read where the type's row says; a
    // label that is no token is the label check's and is not read here, and a page whose
    // steps table holds a blank cell is passed over, since the required-column check has
    // already said so and an extension citing that step would be a second finding for it.
    // Stated on the type's row; no type is named.
    name: "a branch's label begins with the label it branches from",
    rule: "R16",
    scope: "page",
    run() {
      for (const t of TYPES) {
        if (!t.branches) continue;
        const { section, column, from } = t.branches;
        for (const { path, text } of pagesOf(t.type)) {
          const steps = cellsOf(text, from.section, from.column);
          const stepsTable = tableOf(sectionsOf(text).get(from.section) ?? "");
          const stepAt = stepsTable ? stepsTable.columns.indexOf(from.column) : -1;
          if (stepsTable && stepAt >= 0 && stepsTable.rows.some((r) => !(r[stepAt] ?? "").replace(/`/g, "").trim())) continue;
          for (const label of cellsOf(text, section, column)) {
            if (!LABEL.test(label)) continue;
            if (!steps.some((s) => label.startsWith(s) && /^[a-z]$/.test(label.slice(s.length))))
              emit(path, `"${label}" under ## ${section} begins with no ${from.column} of ## ${from.section} and a letter; a branch's label is the label it branches from and a letter, \`2a\` (R16)`);
          }
        }
      }
    },
  },
  {
    // A page that names how far it is realized shows what that level asks. A level that asks
    // for evidence that satisfies is met by any row of the evidence table, and one that asks
    // for evidence that verifies by a row whose column says so; a level that asks for none lists
    // rows if it likes. The two sections belong to the realization: a page that names one says
    // what is realized and what is missing, and a page with either section names one. The two
    // values of the level's enum the spec fixes are named below. A realization naming nothing
    // is R4's, a level whose enum field is missing or off its tokens the required-field check's
    // or R8's, and a row whose column is off its tokens R8's, so the page waits on that finding
    // rather than adding a second. The missing realization section is this check's own and is
    // judged whenever the field is written, before the level is resolved, so a page whose
    // realization names nothing and lacks the section gets R4's finding and this one. A table whose header is not the schema's is the section's
    // column check's and is not read as evidence, though its section still counts as present.
    // A section that holds no table, prose alone, has no rows, and the column check reads no
    // table there, so the page is judged and fails for the row it lacks.
    // Stated on the type's row; no type is named.
    name: "a realized page shows what its level asks",
    rule: "R16",
    scope: "cross-page",
    run() {
      // The level enum's meaning, fixed by the spec: `satisfies` asks for any row, `verifies` for a verifying one.
      const SATISFIES = "satisfies", VERIFIES = "verifies";
      for (const t of TYPES) {
        if (!t.evidenced) continue;
        const { field, by, section, column, says } = t.evidenced;
        const level = refTargetOf(t.type, field);
        if (!level) continue;
        const levelTokens = enumTokensOf(fieldsOf(level.type).find((y) => y.field === by)?.description ?? "");
        const shows = columnsOf(t.type, section)?.find((c) => c.name === column)?.tokens ?? [];
        for (const { path, text } of pagesOf(t.type)) {
          const held = sectionsOf(text);
          const name = fmScalar(frontmatterOf(text), field);
          if (!name) {
            const stray = held.has(section) ? section : held.has(says) ? says : null;
            // Judged on the page's own headings and frontmatter, before any level is read.
            if (stray) emit(path, `has ## ${stray} and names no \`${field}\`; the sections belong to a ${field} (R16)`, { scope: "page" });
            continue;
          }
          if (!held.has(says)) emit(path, `names a \`${field}\` and has no ## ${says}; a realized page says what is realized and what is missing (R16)`, { scope: "page" });
          const found = entityNamed(path, t.type, level, name);
          if (!found) continue;
          const asks = fmScalar(frontmatterOf(found.text), by);
          if (!asks || !levelTokens.includes(asks) || (asks !== SATISFIES && asks !== VERIFIES)) continue;
          /** @type {string[]} */
          let cells = [];
          if (tableOf(held.get(section) ?? "")) {
            const table = schemaTableOf(t.type, section, text);
            if (!table) continue;
            const at = table.columns.indexOf(column);
            cells = table.rows.map((r) => (r[at] ?? "").replace(/`/g, "").trim());
          }
          if (cells.some((c) => !shows.includes(c))) continue;
          if (asks === SATISFIES && !cells.length)
            emit(path, `\`${field}\` names "${name}", whose \`${by}\` is \`${asks}\`, and ## ${section} has no row; a page shows what its level asks (R16)`, { related: [found.path] });
          else if (asks === VERIFIES && !cells.includes(VERIFIES))
            emit(path, `\`${field}\` names "${name}", whose \`${by}\` is \`${asks}\`, and no ## ${section} row's \`${column}\` is \`${VERIFIES}\`; a page shows what its level asks (R16)`, { related: [found.path] });
        }
      }
    },
  },
  {
    // R16, and the one part of a schema's grouping rules a machine can read. An instance that
    // orders its kinds says so in a `rank`, and an entry whose headings run against that order
    // makes a reader look in a different place in every entry, which is the whole reason the
    // headings exist. Which kind a bullet belongs under is a reading and stays the agent pass's.
    //
    // There is no general "order field" in the vocabulary, so this keys on the heading's target
    // type declaring one named `rank` — how `proficiency-level` and `achievement-kind` both
    // state an order. A grouped section pointing at a type with no `rank` has no order to hold
    // it to and is passed over, rather than this file naming a type of its own.
    name: "grouped headings follow the rank of what they name",
    rule: "R16",
    scope: "cross-page",
    run() {
      /** @type {Map<string, Map<string, number>>} */
      const ranked = new Map();
      // The page each ranked name is, so an order finding names the kinds it compared.
      /** @type {Map<string, string>} */
      const pageOf = new Map();
      /** @param {string} type */
      const ranksOf = (type) => {
        if (!ranked.has(type)) {
          /** @type {Map<string, number>} */
          const byName = new Map();
          walkMd(EX, (child, text) => {
            if (typeOfFile(child) !== type) return;
            const name = text.match(/^#\s+(.+?)\s*$/m)?.[1];
            const rank = fmScalar(frontmatterOf(text), "rank");
            if (name && rank !== null && DIGITS.test(rank)) {
              byName.set(name, Number(rank));
              pageOf.set(`${type}\u0000${name}`, child);
            }
          });
          ranked.set(type, byName);
        }
        return /** @type {Map<string, number>} */ (ranked.get(type));
      };

      walkMd(EX, (child, text) => {
        const type = typeOfFile(child);
        if (!type) return;
        const sections = sectionsOf(text);
        for (const { section, declared } of groupedOf(type)) {
          const target = targetOf(declared);
          if (!target || !fieldsOf(target).some((f) => f.field === "rank")) continue;
          const byName = ranksOf(target);
          /** @type {string | null} */
          let prev = null;
          for (const name of headingsIn(sections.get(section))) {
            // A heading naming nothing has no rank to compare; that it names nothing is the
            // R4 check's finding, and reporting it twice would be one defect under two names.
            if (!byName.has(name)) continue;
            if (prev !== null) {
              const rank = /** @type {number} */ (byName.get(name)), prevRank = /** @type {number} */ (byName.get(prev));
              // Three shapes reach here, and only one of them is fixed by reversing two
              // headings. The same heading twice is a copy-paste in the entry, not an order —
              // there is nothing to put on the other side of it. Two different headings tied
              // at one rank are not an order either: reversing them swaps one violation for
              // its mirror, because the kinds themselves never said which comes first. Only a
              // real reversal — two different headings, two different ranks, out of order —
              // is what "headings follow the rank" can act on, so each of the three gets its
              // own message instead of one that reads as actionable and is not.
              const related = [`${target}\u0000${name}`, `${target}\u0000${prev}`].map((k) => /** @type {string} */ (pageOf.get(k)));
              // The design reads the repeat as reaching the name it repeats; held so for review.
              if (name === prev)
                emit(child, `"## ${section}" has "### ${name}" twice; a heading names its kind once per entry`, { scope: "reference" });
              else if (rank === prevRank)
                emit(child, `"## ${section}" has "### ${name}" and "### ${prev}" both at rank ${rank}; two headings naming ${target} kinds that share a rank cannot be put in order — give them distinct ranks`, { related });
              else if (rank < prevRank)
                emit(child, `"## ${section}" puts "### ${name}" (rank ${rank}) after "### ${prev}" (rank ${prevRank}); headings follow the rank of the ${target} they name`, { related });
            }
            prev = name;
          }
        }
      });
    },
  },
  {
    // R16. A bullet standing before the first heading belongs to no kind, and a reader looking
    // for one kind cannot tell that from a kind the entry has nothing under. Only where the
    // instance holds an entity of the heading's type: an instance that defines none writes a
    // flat list, which is why the section's heading table is `Required: No`.
    //
    // The two halves read different items, on purpose. Before a first heading a numbered item
    // is as lost as a bullet, so both are read: a phase's activity above its first track
    // heading belongs to no track. With no heading at all only a bullet is read, because a
    // phase whose work is the same on every track says so by carrying a numbered list and no
    // track heading, which its schema makes legal, while an entry's achievements are bullets
    // and must stand under a kind. The list marker is what tells the two apart, and the tests
    // pin it so that the difference is on record as meant.
    name: "a grouped section's items stand under its headings",
    rule: "R16",
    scope: "cross-page",
    run() {
      /** @type {Map<string, boolean>} */
      const holds = new Map();
      /** @param {string} type */
      const instanceHolds = (type) => {
        if (!holds.has(type)) {
          let any = false;
          walkMd(EX, (child) => {
            if (typeOfFile(child) === type) any = true;
          });
          holds.set(type, any);
        }
        return /** @type {boolean} */ (holds.get(type));
      };

      // R14's own vocabulary is American English, and so is the article in a message that
      // names a type: "a achievement-kind" reads as broken prose regardless of what it is
      // reporting. `target` is whatever a schema names, never a fixed list, so the article is
      // chosen from its first letter rather than hardcoded for the one type this branch ships.
      /** @param {string} word */
      const article = (word) => (/^[aeiou]/i.test(word) ? "an" : "a");

      walkMd(EX, (child, text) => {
        const type = typeOfFile(child);
        if (!type) return;
        const sections = sectionsOf(text);
        for (const { section, declared } of groupedOf(type)) {
          const body = sections.get(section);
          if (body === undefined) continue;
          const target = targetOf(declared);
          if (!target || !instanceHolds(target)) continue;
          const lines = body.split("\n");
          // A section with a bullet and a later heading, and a section with a bullet and no
          // heading at all, are different failures: the first names what stands before the
          // heading, and "before its first heading" is false of the second, which has none.
          const hasHeading = lines.some((line) => /^###\s+\S/.test(line));
          // A bullet in a section declared `Numbered.` is an item of the wrong kind, which is
          // the kind check's finding and has its own repair, to number it. Telling it to
          // stand under a heading as well would be a second finding for one cause, and for a
          // phase it would be advice its schema forbids.
          if (!hasHeading && listKindsOf(type).some((k) => k.section === section && k.kind === "Numbered")) continue;
          const item = hasHeading ? /^\s*(?:[-*]|\d+[.)])\s+\S/ : /^\s*[-*]\s+\S/;
          for (const line of lines) {
            if (/^###\s+\S/.test(line)) break;
            if (!item.test(line)) continue;
            emit(
              child,
              hasHeading
                ? `"## ${section}" has an item before its first \`###\` heading; where the instance holds ${article(target)} ${target}, every item stands under the heading of one`
                : `"## ${section}" has a bullet and no \`###\` heading at all; where the instance holds ${article(target)} ${target}, every bullet stands under the heading of one`,
            );
            break;
          }
        }
      });
    },
  },
  {
    // R15. The failure this exists for is not an exotic one: a field left behind by a rename
    // renders on the page under the old name while every other check reports green, because
    // an undeclared field resolves nothing and is therefore asked nothing.
    //
    // It walks all of EX rather than example/profiles alone — every typed page has
    // frontmatter, and example/values/, which no check read until now, is as typed as any
    // other folder.
    name: "frontmatter fields are declared",
    rule: "R15",
    scope: "page",
    run() {
      const declared = new Map(
        TYPES.map((t) => [t.type, new Set(fieldsOf(t.type).map(({ field }) => field))]),
      );
      walkMd(EX, (child, text) => {
        // A file matching no File Location has no schema, so R15 does not bind it.
        const type = typeOfFile(child);
        if (!type) return;
        const known = declared.get(type);
        for (const line of frontmatterOf(text).split("\n")) {
          // Anchored at column 0, so a nested key and a block sequence's `- entry` are not
          // fields — the same read lib/instance.mjs does.
          const m = line.match(/^([\w-]+):/);
          if (m && !/** @type {Set<string>} */ (known).has(m[1]))
            emit(child, `frontmatter field \`${m[1]}\` is not declared by the ${type} schema`);
        }
      });
    },
  },
  {
    // R15's second half. A key written twice holds two values, and two readers took two of them:
    // the checks read the first and the parser the last, so `nature: human` over `nature: robot`
    // passed every check while the sites served robot. A merge that keeps both lines, or a block
    // of fields pasted over a page that has one of them, is how the second arrives.
    name: "a frontmatter key appears once",
    rule: "R15",
    scope: "page",
    run() {
      walkMd(EX, (child, text) => {
        if (!typeOfFile(child)) return;
        /** @type {Map<string, number>} */
        const seen = new Map();
        for (const line of frontmatterOf(text).split("\n")) {
          const m = line.match(/^([\w-]+):/);
          if (m) seen.set(m[1], (seen.get(m[1]) ?? 0) + 1);
        }
        for (const [key, count] of seen)
          if (count > 1) emit(child, `frontmatter field \`${key}\` is written twice; a key appears once (R15)`);
      });
    },
  },
  {
    // R11 is mechanical in the one direction that matters: a flow sequence is visible as a
    // `[` where a list field's value begins. What a block sequence holds is not read here —
    // resolving the entries is "references resolve" above, and this check exists so that
    // check is never handed a line YAML has already split on a comma inside an entry.
    name: "list fields are block sequences",
    rule: "R11",
    scope: "page",
    run() {
      /** @type {Map<string | null, string[]>} */
      const listFields = new Map(
        TYPES.map((t) => [
          t.type,
          fieldsOf(t.type)
            .filter(({ declared }) => declared === "array" || declared.startsWith("array of "))
            .map(({ field }) => field),
        ]),
      );
      walkMd(EX, (child, text) => {
        const fmText = frontmatterOf(text);
        for (const field of listFields.get(typeOfFile(child)) ?? []) {
          const name = field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          if (new RegExp(`^${name}:[ \\t]*\\[`, "m").test(fmText))
            emit(child, `\`${field}\` is a flow sequence; R11 wants one entry per line`);
        }
      });
    },
  },
  {
    // A schema's Required column said `Yes` and nothing read it. Every required field happens
    // to be present today, so this check starts green — but it started green the way a gate
    // does, not the way a passing test does: removing `start` from an experience failed only
    // because R12 derives that filename from it, and on any type whose filename does not, a
    // missing required field passed in silence.
    //
    // Presence is tested, and so is a scalar left blank: `unit: ` with nothing after it, or a
    // quoted empty string, `unit: ""` or `unit: ''`, answers a required field the way an absent
    // key does, and a reader can no more use one than the other. A list field is not held to
    // blank here — `fieldValues` already reads it in every shape it may be written, and
    // "required list fields carry at least one item" is the check that reports a present-but-
    // empty list, so testing it here too would print the same defect under a second message.
    // Presence itself is still tested on the key alone, list or not, so a field a schema later
    // retypes to a list keeps being found present by this half and is not left unchecked by
    // either half.
    name: "required frontmatter fields are present",
    rule: "R9",
    scope: "page",
    run() {
      /** @type {Map<string | null, { field: string, declared: string, description: string }[]>} */
      const requiredOf = new Map(
        TYPES.map((t) => [
          t.type,
          fieldsOf(t.type)
            .filter(({ required }) => required)
            .map(({ field, declared, description }) => ({ field, declared, description })),
        ]),
      );
      walkMd(EX, (child, text) => {
        const fields = requiredOf.get(typeOfFile(child)) ?? [];
        if (!fields.length) return;
        const fmText = frontmatterOf(text);
        for (const { field, declared, description } of fields) {
          if (field === "id") continue;
          const name = field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const present = new RegExp(`^${name}:`, "m").test(fmText);
          const isList = /^array\b/.test(declared);
          if (present && (isList || fieldValues(fmText, field).length > 0)) continue;
          const tokens = declared === "enum" ? enumTokensOf(description) : [];
          const named = tokens.length ? ` — one of ${tokens.map((v) => `\`${v}\``).join(", ")}` : "";
          const what = present ? `\`${field}\` is blank` : `no \`${field}\``;
          emit(child, `${what}, which ${typeOfFile(child)}-schema.md requires${named}`);
        }
      });
    },
  },
  {
    // R18: every page carries an id, in the format the identifier file declares, and no two share
    // one. It owns `id` whole, presence included, so the required-field check above leaves it be.
    // The duplicate it exists for is a page copied to start another, which brings its id along.
    // Whether an id changed on the default branch is history, which a tree cannot see; that is
    // `companygraph ids --range`, run on a pull request.
    name: "every entity carries an id in the declared format, and no two share one",
    rule: "R18",
    scope: "page",
    run() {
      if (read(schemaOf("identifier")) === null) return;
      const identifier = read(`${EX}/identifier.md`);
      /** @type {{ format: string; test: (id: string) => boolean } | null} */
      let format = null;
      if (identifier !== null) {
        const declared = idFormatOf(identifier);
        if (declared.error) emit(`${EX}/identifier.md`, `${declared.error} (R18)`);
        else format = /** @type {{ format: string; test: (id: string) => boolean }} */ (declared);
      }
      const seen = new Map();
      walkMd(EX, (child, text) => {
        if (!typeOfFile(child)) return;
        const id = idOf(text);
        if (id === null) return emit(child, `no \`id\`, which R18 gives every page — \`companygraph id\` prints a fresh one`);
        // The parser reads a quoted id as the bare one, but the id tools do not: `companygraph id`,
        // the backfill and the change check read the line as written, so a quoted id is one they
        // would hold with its quotes. Said as what it is, once, rather than as a format failure
        // quoting a value that already carries its own quotes.
        if (unquote(id) !== id)
          emit(child, `\`id\` is written in quotes, ${id}; an id is written bare, since the id tools read it as written and would hold its quotes (R18)`);
        else if (format && !format.test(id))
          emit(child, `\`id\` is "${id}", which is not the ${format.format} ${EX}/identifier.md declares (R18)`, {
            scope: "cross-page",
            related: [`${EX}/identifier.md`],
          });
        // Keyed on the id as YAML reads it, so a quoted copy of a bare id is the same id; the
        // quotes are the failure above. Which page is the copy the walk cannot know, but R18 can:
        // only the one not yet on the default branch may take a fresh id.
        const bare = unquote(id);
        if (seen.has(bare))
          emit(child, `\`id\` "${bare}" is shared with ${seen.get(bare)}; an id is unique within the instance, and a page copied to start another keeps the id of the page it was copied from — give whichever page is not yet on the default branch a fresh one with \`companygraph id\` (R18)`, {
            scope: "cross-page",
            related: [seen.get(bare)],
          });
        else seen.set(bare, child);
      });
    },
  },
  {
    // R9 and R18: a schema opens with its id, a lowercase UUID version 7, and no two share one.
    // A core from before the rule carries none, and an instance is held to the core it vendored,
    // so a core in which no schema has an id is left alone. One in which any has is held whole,
    // since a schema without one there is a schema the backfill missed or a new one nobody gave
    // an id. Whether an id changed is history, which is `companygraph ids --range`.
    name: "every schema carries an id, and no two share one",
    rule: "R18",
    scope: "schema",
    run() {
      /** @type {[string, string][]} */
      const schemas = [];
      walkMd(core, (child, text) => {
        if (child.endsWith("-schema.md")) schemas.push([child, text]);
      });
      if (!requireSchemaIds && !schemas.some(([, text]) => idOf(text) !== null)) return;
      const seen = new Map();
      for (const [child, text] of schemas) {
        const id = idOf(text);
        if (id === null) {
          emit(child, `no \`id\`; every schema opens with one, a UUID version 7 (R9, R18) — \`companygraph id\` prints a fresh one`);
          continue;
        }
        const front = /** @type {RegExpMatchArray} */ (text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/))[1];
        const lines = front.split("\n");
        if (lines.filter((l) => /^id:/.test(l)).length > 1)
          emit(child, `frontmatter field \`id\` is written twice; a key appears once, and a schema has one id (R9, R18)`);
        const extra = lines.find((l) => l.trim() && !/^id:/.test(l));
        if (extra)
          emit(child, `frontmatter holds "${extra.trim()}"; a schema's frontmatter holds its \`id\` and nothing else (R9)`, { rule: "R9" });
        if (!UUIDV7.test(id)) emit(child, `\`id\` is "${id}", which is not a lowercase UUID version 7 (R18)`);
        if (seen.has(id))
          emit(child, `\`id\` "${id}" is shared with ${seen.get(id)}; a schema copied to start another keeps the id it was copied with — give the new one a fresh id with \`companygraph id\` (R18)`, {
            related: [seen.get(id)],
          });
        else seen.set(id, child);
      }
    },
  },
  {
    // R14: an instance's content is in the one language model/localization.md names, and the
    // name is a language tag. A missing field is the required-field check's, so it is said
    // once. A core whose localization schema declares no `locale` is older than one language per
    // model, and its file is held to that schema alone.
    name: "the model names its language as a language tag",
    rule: "R14",
    scope: "page",
    run() {
      const schema = read(`${core}/localization-schema.md`);
      if (schema === null || !/^\| `locale` \|/m.test(schema)) return;
      const file = `${EX}/localization.md`;
      const text = read(file);
      if (text === null) return;
      const got = localizationOf(text);
      if (got.error && !got.missing) emit(file, `${got.error} (R14)`);
    },
  },
  {
    // R9: `## Frontmatter` says whether a field may be absent, and a list field that is
    // present but empty is absent in every sense that matters — nothing resolves, no edge is
    // drawn, and the page reads as though it answered a question it did not. The check above
    // reads the key and stops, which is the gap this closes. Only required fields are held: an
    // optional list written empty is an author's way of saying "none yet", and R9 gives it to
    // them by letting the field be absent in the first place.
    //
    // Presence and emptiness are tested separately, with `fieldValues` doing the emptiness
    // half: it already reads all three shapes a list may be written in — block sequence, flow
    // sequence and scalar — and ends in `.filter(Boolean)`, so a block list with no `-` lines,
    // an inline `[]`, and a key with nothing after it all correctly come back `[]`. But that
    // same `[]` is also what an absent field returns, and an absent required field is already
    // this array's other check's finding — reporting it again here as "no items" would be the
    // same defect under a different name. So presence is tested first, the same way the check
    // above tests it, and only a field that passes that test is asked whether it is empty.
    name: "required list fields carry at least one item",
    rule: "R9",
    scope: "page",
    run() {
      /** @type {Map<string | null, string[]>} */
      const listsOf = new Map(
        TYPES.map((t) => [
          t.type,
          fieldsOf(t.type)
            .filter(({ required, declared }) => required && /^array\b/.test(declared))
            .map(({ field }) => field),
        ]),
      );
      walkMd(EX, (child, text) => {
        const fields = listsOf.get(typeOfFile(child)) ?? [];
        if (!fields.length) return;
        const fmText = frontmatterOf(text);
        for (const field of fields) {
          const name = field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          if (!new RegExp(`^${name}:`, "m").test(fmText)) continue;
          if (fieldValues(fmText, field).length === 0)
            emit(child, `\`${field}\` carries no items, and ${typeOfFile(child)}-schema.md requires it (R9)`);
        }
      });
    },
  },
  {
    // R9: the sections table says, per section, whether a page must carry it, and until this
    // check nothing read that column: a required section renamed or deleted passed every check
    // while the page no longer said what its type exists to say. The heading is held as the
    // schema writes it, character for character, because that is how the parser addresses a
    // section and how a column table's caption names one; `## What It Means` is another
    // section to both.
    //
    // Only presence is held. A heading the schema does not declare is the page's own and no
    // failure: sections are open where frontmatter fields are closed (R15), because a field
    // left over by a rename renders under its old name while a section of the page's own
    // resolves nothing and pretends to be nothing else. Order is not held either; R9 fixes
    // the order of a schema's own sections, not of a page's. The sections table is the
    // uncaptioned block of `## Sections`, and its `##` rows are the ones held: the H1 and the
    // tagline rows are R9's other business.
    name: "required sections are present",
    rule: "R9",
    scope: "page",
    run() {
      /** @type {Map<string | null, string[]>} */
      const requiredOf = new Map(
        TYPES.map((t) => {
          const table = blocksOf(sectionsOf(read(schemaOf(t.type)) ?? "").get("Sections") ?? "")
            .find((b) => !b.section && !b.grouped)?.table;
          const required = /** @type {string[]} */ ((table?.rows ?? [])
            .filter((r) => (r[1] ?? "").replace(/`/g, "").trim() === "Yes")
            .map((r) => (r[0] ?? "").replace(/`/g, "").trim().match(/^##\s+(.+)$/)?.[1].trim())
            .filter(Boolean));
          return [t.type, required];
        }),
      );
      walkMd(EX, (child, text) => {
        const type = typeOfFile(child);
        const required = requiredOf.get(type) ?? [];
        if (!required.length) return;
        const written = new Set(sectionsOf(text).keys());
        for (const heading of required)
          if (!written.has(heading)) emit(child, `no \`## ${heading}\`, which ${type}-schema.md requires`);
      });
    },
  },
  {
    // R8: a field typed `enum` lists its values at the front of its Description as backticked
    // tokens, and a value written for it is one of them. Two assertions, one per half of the
    // rule. A schema whose enum opens with prose lists nothing, and that is the schema's
    // finding, because a value cannot be held to a list nobody can read; a value outside the
    // list is the error R8 names. The tokens are read from the front of the cell and nowhere
    // else, so a value mentioned later in the sentence is not a permitted value.
    //
    // The run of tokens must end at a sentence boundary — a period or the end of the cell —
    // not merely stop matching. A separator R8 does not name, such as "and" or "/", would
    // otherwise end the match silently after the tokens read so far, so the run reads as a
    // complete list that happens to be short one value, and a legal value then fails at the
    // page with a list the schema never meant to state. Ending at a sentence boundary makes
    // that the schema's failure instead, the same way an empty run already is.
    //
    // Only frontmatter fields are read here. A column declared `enum` is held where the rest
    // of a column table is, in "what the schemas declare", against the same tokens.
    name: "enum values are listed, and written values are among them",
    rule: "R8",
    scope: "page",
    run() {
      /** @type {Map<string, { field: string, tokens: string[] }[]>} */
      const enums = new Map();
      for (const t of TYPES) {
        /** @type {{ field: string, tokens: string[] }[]} */
        const listed = [];
        for (const { field, declared, description } of fieldsOf(t.type)) {
          if (declared !== "enum") continue;
          const tokens = enumTokensOf(description);
          if (!tokens.length) {
            enumOpensWithNoList(schemaOf(t.type), `\`${field}\``);
            continue;
          }
          listed.push({ field, tokens });
        }
        enums.set(t.type, listed);
      }
      walkMd(EX, (child, text) => {
        const type = typeOfFile(child);
        if (!type) return;
        const fmText = frontmatterOf(text);
        for (const { field, tokens } of enums.get(type) ?? []) {
          for (const value of fieldValues(fmText, field))
            if (!tokens.includes(value))
              emit(child, `\`${field}\` is "${value}", and ${type}-schema.md permits ${tokens.map((t) => `\`${t}\``).join(", ")} (R8)`);
          // An enum holds one of its values, as a reference names one entity: a list of tokens
          // is typed `array`. Every value of a list may be permitted, so the loop above passes
          // it, while a reader that takes the field's one value finds none and the page's word
          // is lost in silence.
          if (writtenAsList(fmText, field))
            emit(child, `\`${field}\` is declared \`enum\` and carries a list; an enum holds one of its values (R8)`);
        }
      });
    },
  },
  {
    // R9 states one lexical form for `date`, so a field declared `date` can be checked against
    // it. What no script reaches is the half of the rule that matters — "never more precision
    // than its source states" is a fact about a document nobody here has, so a well-formed
    // invention passes this exactly as `2002-01` passed the `YYYY-MM` form it replaced. That
    // half is the agent pass's, and R0 says so.
    name: "date fields carry a date in one of the three forms",
    rule: "R9",
    scope: "page",
    run() {
      /** @type {Map<string | null, string[]>} */
      const dateFields = new Map(
        TYPES.map((t) => [
          t.type,
          fieldsOf(t.type).filter(({ declared }) => declared === "date").map(({ field }) => field),
        ]),
      );
      walkMd(EX, (child, text) => {
        const fields = dateFields.get(typeOfFile(child)) ?? [];
        if (!fields.length) return;
        const fmText = frontmatterOf(text);
        for (const field of fields) {
          const value = fmWritten(fmText, field);
          if (value === null || value === undefined || value === "") continue;
          if (!DATE.test(value))
            emit(child, `\`${field}\` is "${value}"; R9 wants YYYY, YYYY-MM or YYYY-MM-DD${quotedHint(value)}`);
        }
        // R9 makes a shorter date an interval, so an order check compares intervals and not
        // strings: `end` is wrong only if the whole of it falls before the whole of `start`.
        // Taking `end`'s latest instant against `start`'s earliest is what keeps
        // `2002-03 .. 2002` legal — the year contains the month — while still catching a real
        // inversion. The upper bound uses day 31 rather than the month's true length: it can
        // only make this more lenient, which is the safe direction for a check whose false
        // positives would land on correct data.
        /** @param {string} d */
        const from = (d) => (d.length === 4 ? `${d}-01-01` : d.length === 7 ? `${d}-01` : d);
        /** @param {string} d */
        const to = (d) => (d.length === 4 ? `${d}-12-31` : d.length === 7 ? `${d}-31` : d);
        if (fields.includes("start") && fields.includes("end")) {
          const start = fmWritten(fmText, "start");
          const end = fmWritten(fmText, "end");
          if (start && end && DATE.test(start) && DATE.test(end) && to(end) < from(start))
            emit(child, `\`end\` is "${end}", which falls entirely before \`start\` "${start}"`);
        }
      });
    },
  },
  {
    // R9 fixes one form for `image`, so a field declared `image` can be held to it from the
    // file's own bytes: beside its page, a JPEG or a PNG that is what its name says, square, and
    // within the bounds. The other half is the container's: an image no page names is one no
    // build copies and no reader reaches, so it fails too. Whether the picture shows the person
    // is a writing rule, and the agent pass's.
    name: "an image field names a square picture beside its page, and every image is named",
    rule: "R9",
    scope: "page",
    run() {
      /** @type {Set<string>} */
      const named = new Set();
      /** @type {Map<string | null, string[]>} */
      const imageFields = new Map(
        TYPES.map((t) => [
          t.type,
          fieldsOf(t.type).filter(({ declared }) => declared === "image").map(({ field }) => field),
        ]),
      );
      const { min, max, bytes: cap } = IMAGE_BOUNDS;
      walkMd(EX, (child, text) => {
        const fields = imageFields.get(typeOfFile(child)) ?? [];
        if (!fields.length) return;
        const fmText = frontmatterOf(text);
        const dir = child.split("/").slice(0, -1).join("/");
        for (const field of fields) {
          const value = fmScalar(fmText, field);
          if (value === null || value === "") {
            // A block list reads as no scalar at all, and would otherwise pass in silence (a
            // flow list reads as one, fails below on its extension, and the parser refuses it
            // under R11): `fieldValues` reads the same field in every shape fmScalar does not, so
            // a field with values there and none here is a list, not an absent field. Its
            // entries still name files, so a plain one — no path in it — is added to `named`
            // before the loop below, else the file it points at would also be reported unnamed.
            const listed = fieldValues(fmText, field);
            if (listed.length) {
              emit(child, `\`${field}\` is a list; an image names one file (R9)`);
              for (const name of listed) if (!name.includes("/")) named.add(`${dir}/${name}`);
            }
            continue;
          }
          if (value.includes("/")) {
            emit(child, `\`${field}\` is "${value}"; an image is a file in the page's own folder, named without a path (R9)`);
            continue;
          }
          if (!IMAGE_FILE.test(value)) {
            emit(child, `\`${field}\` is "${value}"; an image is .jpg, .jpeg or .png (R9)`);
            continue;
          }
          const at = `${dir}/${value}`;
          named.add(at);
          const bytes = files.get(at);
          if (bytes === undefined) {
            emit(child, `\`${field}\` names ${value}, and there is no ${at} (R9)`, { scope: "reference" });
            continue;
          }
          // Text here is the reader's mistake and not the file's: a reader reads what
          // IMAGE_FILE matches as bytes, and one that did not has corrupted the picture already.
          if (!bytesOf(bytes)) {
            emit(at, `was read as text, not bytes — a reader reads what IMAGE_FILE matches as bytes (R9)`, { scope: "schema" });
            continue;
          }
          const info = imageInfoOf(bytes);
          const said = /\.png$/.test(value) ? "png" : "jpeg";
          if (!info) {
            emit(at, `is not a ${said === "png" ? "PNG" : "JPEG"}, whatever its name says (R9)`, { scope: "schema" });
            continue;
          }
          if (info.format !== said)
            emit(at, `is a ${info.format === "png" ? "PNG" : "JPEG"} named as a ${said === "png" ? "PNG" : "JPEG"} (R9)`, { scope: "schema" });
          if (info.width !== info.height)
            emit(at, `is ${info.width}×${info.height}; an image is square (R9)`, { scope: "schema" });
          else if (info.width < min || info.width > max)
            emit(at, `is ${info.width}×${info.height}; an image is ${min} to ${max} pixels on a side (R9)`, { scope: "schema" });
          const size = /** @type {Uint8Array} */ (bytesOf(bytes)).length;
          if (size > cap)
            emit(at, `is ${size} bytes; an image is at most ${cap} (R9)`, { scope: "schema" });
        }
      });
      for (const path of [...files.keys()].sort())
        if (path.startsWith(`${EX}/`) && IMAGE_FILE.test(path) && !named.has(path))
          emit(path, `no page's \`image\` names it (R9)`, { scope: "schema", held: true });
    },
  },
  {
    // R12 in the one direction a script can take: derive the name and compare it. What it
    // cannot say is whether the H1 is the right name — that is R2's, and an agent's.
    //
    // `README.md` is never an entity (R6), so it is the one file skipped. A file whose folder
    // matches no type has no derivation to check, the same silence "references resolve" keeps
    // and for the same reason: nothing declares what it is.
    name: "filenames derive, or take the form their schema states",
    rule: "R12",
    scope: "page",
    run() {
      /** @type {Map<string, string>} */
      const seen = new Map();
      walkMd(EX, (child, text) => {
        const base = /** @type {string} */ (child.split("/").pop());
        if (base === "README.md") return;
        const type = typeOfFile(child);
        if (!type) return;
        const spec = /** @type {TypeEntry} */ (TYPES.find((t) => t.type === type));
        const h1 = text.match(/^#\s+(.+?)\s*$/m)?.[1];
        if (!h1) return emit(child, `no H1, so nothing derives a filename (R2)`, { rule: "R2" });

        // A folder entity's own file is named for its folder, which "the container holds what the types imply"
        // already checks under R6; what this adds is that the folder itself derives.
        const own = child.split("/").slice(0, -1).pop();
        const named = base === `${own}.md` ? /** @type {string} */ (own) : base.replace(/\.md$/, "");

        let want = null;
        if (spec.file) {
          // R12: a singular type's file is named for the type, which is what leaves its H1
          // free to be a company's name or a sentence. Nothing to derive — the name is the
          // one its schema states, and "the container holds what the types imply" has already found it.
          want = spec.file.replace(/\.md$/, "");
        } else if (!spec.filename) {
          want = slug(h1);
          if (named !== want) emit(child, `derives to "${want}.md" from its H1 "${h1}"`);
        } else {
          // Chosen, not derived, so the name is checked against its stated form instead of
          // against a string. A rule that guesses the author's label would fail every file
          // whose label is the period rather than the place — which is most of them.
          const year = fmScalar(frontmatterOf(text), spec.filename.year);
          if (!year) return emit(child, `no \`${spec.filename.year}\`, which its filename begins with`);
          const m = named.match(/^(\d{4})-(.+)$/);
          if (!m) emit(child, `must be named "<year>-<slug>.md", per ${type}-schema.md`);
          else {
            if (m[1] !== year.slice(0, 4))
              emit(child, `begins with ${m[1]} but \`${spec.filename.year}\` says ${year}`);
            if (slug(m[2]) !== m[2]) emit(child, `"${m[2]}" is not a slug, per R12`);
          }
          want = named;
        }

        // Scoped to the folder, not the type: two profiles may each have an experience at
        // the same organization in the same year, and they do here. What cannot collide is
        // two files in one directory, which is also the only collision that loses a file.
        const key = `${child.split("/").slice(0, -1).join("/")}/${want}`;
        if (seen.has(key))
          emit(child, `${child} and ${seen.get(key)} both derive to "${want}.md"`, {
            bare: true,
            scope: "cross-page",
            related: [/** @type {string} */ (seen.get(key))],
          });
        else seen.set(key, child);
      });
    },
  },
  {
    // R20: core is level 0 and a pack level 1, and a reference from core to a pack would leave
    // core pointing at nothing in an instance that does not take it. Read from the schemas'
    // tables, where every declared reference is written.
    name: "a unit names only what it may",
    rule: "R20",
    scope: "schema",
    run() {
      // Core's rows come first in the vocabulary, so a name a pack reuses still reads as core's
      // here, and the reuse is reported once below rather than as core naming the pack.
      /** @type {Map<string, string>} */
      const unitOf = new Map();
      for (const t of TYPES) if (!unitOf.has(t.type)) unitOf.set(t.type, t.unit);
      const coreTypes = new Set(TYPES.filter((t) => t.unit === "core").map((t) => t.type));
      /** @param {string} text @returns {string[]} */
      const named = (text) => {
        const s = sectionsOf(text);
        const tables = `${s.get("Frontmatter") ?? ""}\n${s.get("Sections") ?? ""}`;
        return [...tables.matchAll(/(?:array of ref|ref\??|qualifier) → ([a-z][a-z-]*)/g)].map((m) => m[1]);
      };
      // Each unit's own file, read by its own path: `schemaOf` gives a reused name's later unit.
      /** @type {Set<string>} */
      const seen = new Set();
      for (const t of TYPES) {
        const path = `${t.dir}/${t.type}-schema.md`;
        const text = read(path);
        if (text === null || seen.has(path)) continue;
        seen.add(path);
        if (t.unit !== "core" && coreTypes.has(t.type)) {
          emit(path, `${t.type} is a core type's name, and a type's name is unique across every unit an instance takes (R20)`);
          continue;
        }
        for (const target of new Set(named(text))) {
          const unit = unitOf.get(target);
          if (!unit || unit === "core" || unit === t.unit) continue;
          if (t.unit === "core") emit(path, `names ${target}, a type of the ${unit} pack; core names only its own types (R20)`);
          else emit(path, `names ${target}, a type of the ${unit} pack; a pack names core's types and its own (R20)`);
        }
      }
    },
  },
  {
    // A relation a schema says is written on one side only — a concept's, a concept design's, a
    // bounded context's — is held across pages, since no single page can break it: two entities
    // each naming the other fail once, naming both. Several rows to one target are one edge, and
    // a row naming its own page names no other entity. A cell that resolves to nothing is R4's,
    // and is read within the page's own owner where the target type is owned, as R4 reads it.
    // Which column is held is stated on the type's row, so no type is named here. A longer cycle,
    // A naming B naming C naming A, is not two entities naming each other and is not checked.
    name: "a relation is written on one side only",
    rule: "R16",
    scope: "cross-page",
    run() {
      const tables = columnTablesOf();
      for (const t of TYPES) {
        if (!t.oneSided) continue;
        const { section, column } = t.oneSided;
        const declared = (tables.get(t.type) ?? []).find((x) => x.section === section)?.columns.find((c) => c.name === column)?.declared;
        const target = TYPES.find((x) => x.type === (declared ? refOf(declared)?.target : null));
        if (!target) continue;
        /** @type {Map<string, Set<string>>} */
        const names = new Map();
        for (const { path, text } of pagesOf(t.type)) {
          /** @type {Set<string>} */
          const out = new Set();
          for (const cell of cellsOf(text, section, column)) {
            const found = entityNamed(path, t.type, target, cell);
            if (found && found.path !== path) out.add(found.path);
          }
          names.set(path, out);
        }
        for (const [a, out] of names)
          for (const b of out)
            if (a < b && names.get(b)?.has(a))
              emit(a, `${a} and ${b} each name the other in "## ${section}"; a relation is written on one side only (R16)`, {
                bare: true,
                related: [b],
              });
      }
    },
  },
  {
    // A reference column a type's row says never names the page it is on: a row pointing back at
    // its own page draws an edge from an entity to itself. A cell that resolves to nothing is
    // R4's alone. Which column is held is stated on the type's row, so no type is named here.
    name: "a row never names its own page",
    rule: "R16",
    scope: "page",
    run() {
      const tables = columnTablesOf();
      for (const t of TYPES) {
        if (!t.notSelf) continue;
        const { section, column } = t.notSelf;
        const declared = (tables.get(t.type) ?? []).find((x) => x.section === section)?.columns.find((c) => c.name === column)?.declared;
        const target = TYPES.find((x) => x.type === (declared ? refOf(declared)?.target : null));
        if (!target) continue;
        for (const { path, text } of pagesOf(t.type))
          for (const cell of cellsOf(text, section, column)) {
            const found = entityNamed(path, t.type, target, cell);
            if (found && found.path === path)
              emit(path, `the "## ${section}" ${column} names the page it is on, "${cell.replace(/`/g, "").trim()}"; a reference in this table points elsewhere (R16)`);
          }
      }
    },
  },
  {
    // A field that says what another field's page already says is written only where that other
    // field is empty: a system naming a processor names no vendor, since the processor's page
    // says who that party is, and a name written twice in two forms drifts. The field is read in
    // every form a value takes, so a vendor written as a list is still a vendor; the other field
    // is read as the reference it is, and one that resolves to nothing is R4's alone. Which
    // fields are paired is stated on the type's row, so no type is named here.
    name: "a field yields to the field whose page says the same",
    rule: "R16",
    scope: "reference",
    run() {
      for (const t of TYPES) {
        if (!t.yields) continue;
        const { field, unless } = t.yields;
        const target = refTargetOf(t.type, unless);
        for (const { path, text } of pagesOf(t.type)) {
          const fm = frontmatterOf(text);
          const named = fmScalar(fm, unless);
          if (!named || !fieldValues(fm, field).length) continue;
          if (target && !entityNamed(path, t.type, target, named)) continue;
          emit(path, `\`${field}\` is written beside \`${unless}\`; the page a \`${unless}\` names says who that is, and \`${field}\` is left out (R16)`);
        }
      }
    },
  },
  {
    // A table whose rows each fill exactly one of some columns: an attribute's term or its plain
    // type, never both and never neither, since a row with both says two things of one value and
    // a row with neither says nothing of it. A row is named by its first cell. The section and
    // the columns are stated on the type's row, so no type is named here.
    name: "a row fills exactly one of the columns its schema pairs",
    rule: "R16",
    scope: "page",
    run() {
      for (const t of TYPES) {
        if (!t.oneOf) continue;
        const { section, columns } = t.oneOf;
        const listed = columns.map((c) => `\`${c}\``).join(" and ");
        const declared = columnTablesOf().get(t.type)?.find((x) => x.section === section)?.columns.map((c) => c.name).join("|");
        for (const { path, text } of pagesOf(t.type)) {
          const table = tableOf(sectionsOf(text).get(section) ?? "");
          // A table whose columns differ from the schema's, one written before the columns were
          // paired or halfway to them, is the column check's one finding and not this one's.
          if (!table || table.columns.join("|") !== declared) continue;
          const at = columns.map((c) => table.columns.indexOf(c));
          for (const row of table.rows) {
            const filled = columns.filter((_, i) => (row[at[i]] ?? "").replace(/`/g, "").trim());
            if (filled.length === 1) continue;
            const said = filled.length ? `fills ${filled.map((c) => `\`${c}\``).join(" and ")}` : `fills none of ${listed}`;
            emit(path, `the "## ${section}" row "${(row[0] ?? "").replace(/`/g, "").trim()}" ${said}; a row fills exactly one of them (R16)`);
          }
        }
      }
    },
  },
  {
    // A page whose table is a path that splits says how: it writes a question and each row
    // answers it in its column, one answer to a row, or it writes the split field and every row is
    // taken. Both fields on one page are one finding whatever its rows, and a page with more than
    // one row and neither is one, counting the distinct pages its rows name, and the only one: its
    // rows' answers wait on it. Either field where the rows name one page or none is one finding
    // and the only one, since nothing splits there: a file made from the page would draw a gateway
    // with one way out, or an answer on a line no gateway leaves. Without a question, a row carries
    // no answer. With either, no two rows name the same page, since each answer leads its own way
    // and a split takes each way once. The section, the
    // column and the two fields are stated on the type's row, so no type is named. A table off the
    // schema's header is the column check's.
    name: "a split says its question, or that every path is taken",
    rule: "R16",
    scope: "page",
    run() {
      for (const t of TYPES) {
        if (!t.splits) continue;
        const { section, column, question, split } = t.splits;
        for (const { path, text } of pagesOf(t.type)) {
          const table = schemaTableOf(t.type, section, text);
          if (!table) continue;
          const fm = frontmatterOf(text);
          const asks = fmScalar(fm, question);
          const splits = fmScalar(fm, split);
          if (asks && splits) { emit(path, `carries \`${question}\` and \`${split}\`; a path splits on a question or is taken whole (R16)`); continue; }
          const at = table.columns.indexOf(column);
          const cell = (/** @type {string[]} */ r) => (r[at] ?? "").replace(/`/g, "").trim();
          const name = (/** @type {string[]} */ r) => (r[0] ?? "").replace(/`/g, "").trim();
          const n = new Set(table.rows.map(name)).size;
          if (!asks && !splits && table.rows.length > 1) {
            emit(path, `${n === 1 ? `"## ${section}" holds ${table.rows.length} rows that name one ${t.type}` : `leads to ${n} ${t.type}s`} and says neither \`${question}\` nor \`${split}\` (R16)`);
            continue;
          }
          const says = asks ? question : split;
          if ((asks || splits) && n < 2) {
            emit(path, `carries \`${says}\`, and "## ${section}" leads to ${n === 1 ? `one ${t.type}` : `no ${t.type}`}; a path splits only where it leads to more than one (R16)`);
            continue;
          }
          // A question's answers each lead one way, so two rows to one page would give it two
          // answers on one path, and a split takes each way once; a file made from the page draws
          // one sequence flow between a pair, so the page writes each way in one row.
          /** @type {Set<string>} */
          const reached = new Set(), again = new Set();
          if (asks || splits)
            for (const r of table.rows) {
              if (reached.has(name(r)) && !again.has(name(r))) { again.add(name(r)); emit(path, `"## ${section}" names "${name(r)}" in two rows; with \`${says}\`, each ${t.type} it leads to stands in one row${asks ? ", with one answer" : ""} (R16)`); }
              reached.add(name(r));
            }
          if (!asks) {
            for (const r of table.rows) if (cell(r)) emit(path, `a "## ${section}" row carries \`${column}\` "${cell(r)}", and the ${t.type} asks no \`${question}\` (R16)`);
            continue;
          }
          /** @type {Set<string>} */
          const given = new Set(), twice = new Set();
          for (const r of table.rows) {
            if (!cell(r)) { emit(path, `a "## ${section}" row to "${name(r)}" carries no \`${column}\`, and the ${t.type} asks \`${question}\` (R16)`); continue; }
            if (given.has(cell(r)) && !twice.has(cell(r))) { twice.add(cell(r)); emit(path, `answers "${cell(r)}" twice (R16)`); }
            given.add(cell(r));
          }
        }
      }
    },
  },
  {
    // A section that names one thing holds one row: a flow is the inside of one thing and no more.
    // The section is stated on the type's row, so no type is named; a table off the schema's
    // header is the column check's.
    name: "a section that names one thing holds one row",
    rule: "R16",
    scope: "page",
    run() {
      for (const t of TYPES) {
        if (!t.single) continue;
        for (const { path, text } of pagesOf(t.type)) {
          const n = schemaTableOf(t.type, t.single, text)?.rows.length ?? 0;
          if (n > 1) emit(path, `"## ${t.single}" holds ${n} rows; it holds one at most (R16)`);
        }
      }
    },
  },
  {
    // A reference field whose target the schema says carries a kind: an aggregate's `root` is a
    // concept design of kind `entity`. R4 holds that the value resolves, read within the page's
    // own owner where the target is owned; this holds what it resolves to. A value that resolves
    // to nothing is R4's. The field and the kind are stated on the type's row. A column of a table
    // is held the same way, an attribute's `Term` naming a value object.
    name: "a reference names an entity of the kind its schema says",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.refKind) continue;
        const { kind } = t.refKind;
        // A field is read from the frontmatter and a column from its section's table; the two
        // differ only in where the values are and how the message says where.
        const column = "section" in t.refKind ? t.refKind : null;
        const field = "field" in t.refKind ? t.refKind.field : null;
        const declared = column
          ? columnTablesOf().get(t.type)?.find((x) => x.section === column.section)?.columns.find((c) => c.name === column.column)?.declared
          : fieldsOf(t.type).find((f) => f.field === field)?.declared;
        const target = TYPES.find((x) => x.type === (declared ? refOf(declared)?.target : null));
        if (!target) continue;
        const where = column ? `\`${column.column}\` in "## ${column.section}"` : `\`${field}\``;
        // A column is read only in a table whose columns are the schema's, and each cell as
        // written, so a value R4 does not resolve, a backticked name or a table halfway to new
        // columns, is R4's or the column check's one finding and never a second one here.
        const header = column ? columnTablesOf().get(t.type)?.find((x) => x.section === column.section)?.columns.map((c) => c.name) : null;
        /** @param {string} text */
        const cellsAsWritten = (text) => {
          const table = tableOf(sectionsOf(text).get(/** @type {{ section: string }} */ (column).section) ?? "");
          if (!table || !header || table.columns.join("|") !== header.join("|")) return [];
          const at = header.indexOf(/** @type {{ column: string }} */ (column).column);
          return table.rows.map((row) => (row[at] ?? "").trim()).filter(Boolean);
        };
        for (const { path, text } of pagesOf(t.type))
          for (const value of column ? cellsAsWritten(text) : fieldValues(frontmatterOf(text), /** @type {string} */ (field))) {
            const found = entityNamed(path, t.type, target, value);
            if (!found) continue;
            const is = fmScalar(frontmatterOf(found.text), "kind");
            if (is !== kind)
              emit(path, `${where} names "${value}", a ${target.type} of kind \`${is ?? "none"}\`; it names one of kind \`${kind}\` (R16)`, {
                related: found.path === path ? [] : [found.path],
              });
          }
      }
    },
  },
  {
    // A field that names an entity of its own type draws a chain — a group's `part-of` — and a
    // chain that returns to where it started draws no tree. Each circle fails once, at the page
    // on it whose path sorts first, naming every page on it in order; a page that only leads
    // into a circle is not on it. A name that resolves to nothing ends the chain and is R4's.
    // The field is stated on the type's row, so no type is named here.
    name: "a chain of one type never returns to where it starts",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.acyclic) continue;
        for (const field of [t.acyclic].flat()) {
          const pages = pagesOf(t.type);
          // An edge the type's `within` does not admit is that check's finding, so the walk does
          // not follow it and a circle through such a page is reported there alone. `within`
          // admits an edge into a page that has ended only from a page that has ended too.
          const inSet = t.within?.field === field ? setOf(t) : null;
          const until = t.within?.field === field ? t.within.until : undefined;
          // Each page's successors: one for a scalar field, as many as a list names. An edge the
          // type's `within` does not admit is that check's, and the walk does not follow it.
          /** @type {Map<string, string[]>} */
          const next = new Map();
          for (const { path, text } of pages) {
            /** @type {string[]} */
            const to = [];
            for (const value of fieldValues(frontmatterOf(text), field)) {
              const found = entityNamed(path, t.type, t, value);
              if (!found) continue;
              const admitted = !inSet || (
                inSet(path, text) !== false
                && inSet(found.path, found.text) !== false
                && (!until || ended(frontmatterOf(text), until) || !ended(frontmatterOf(found.text), until))
              );
              if (admitted) to.push(found.path);
            }
            next.set(path, to);
          }
          const nameOf = new Map(pages.map((p) => [p.path, p.name ?? p.path]));
          // A depth-first walk from each page in path order. A step onto a page still open on the
          // walk closes a circle: it is said once, by its members, from the one whose path sorts
          // first, so the same circle reached from two pages is one finding, and a page that only
          // leads into a circle is not on it. Where each page names one, the walk is a single chain
          // followed to its end.
          /** @type {Set<string>} */
          const reported = new Set();
          /** @type {Map<string, "open" | "done">} */
          const state = new Map();
          /** @param {string} at @param {string[]} stack */
          const visit = (at, stack) => {
            state.set(at, "open");
            stack.push(at);
            for (const to of next.get(at) ?? []) {
              if (state.get(to) === "open") {
                const circle = stack.slice(stack.indexOf(to));
                const key = [...circle].sort().join("\n");
                if (reported.has(key)) continue;
                reported.add(key);
                const first = [...circle].sort()[0];
                const from = circle.indexOf(first);
                const order = [...circle.slice(from), ...circle.slice(0, from), first];
                emit(first, `\`${field}\` runs in a circle, ${order.map((p) => `"${nameOf.get(p)}"`).join(" → ")}; a line never returns to where it starts (R16)`, {
                  related: circle,
                });
              } else if (!state.has(to)) visit(to, stack);
            }
            stack.pop();
            state.set(at, "done");
          };
          for (const { path } of pages) if (!state.has(path)) visit(path, []);
        }
      }
    },
  },
  {
    // An owner whose pages draw a path — a flow's steps — begins it at a start and finishes it at
    // an end, and every page of it lies between the two: reached along the table's column from a
    // start, and reaching an end. The tokens that make a start or an end are stated on the type's
    // row. An owner with no pages is held to nothing, and one whose path cannot be read, a token
    // unknown or a row naming no page of it, waits on that finding; with no start, nothing is
    // said to be unreached, and with no end, nothing to reach none. One break is told where it
    // is, not on every page before and after it: of the pages that reach no end, only those every
    // page they reach reaches back, a page that leads nowhere among them, so a chain into a dead
    // end names the dead end and two pages that lead only to each other are both named; of the
    // pages no start reaches, only those that reach every page leading to them, a page nothing
    // leads to among them, so a chain no start reaches names its first. No type is named.
    name: "a flow runs from a start to an end",
    rule: "R16",
    scope: "cross-page",
    run() {
      /** @param {string} from @param {(name: string) => string[]} edges */
      const walk = (from, edges) => {
        const seen = new Set([from]);
        const todo = [from];
        while (todo.length) for (const to of edges(/** @type {string} */ (todo.pop()))) if (!seen.has(to)) { seen.add(to); todo.push(to); }
        return seen;
      };
      for (const t of TYPES) {
        if (!t.path) continue;
        const { section, starts, ends } = t.path;
        for (const { owner, whole, steps } of pathsOf(/** @type {TypeEntry & { path: NonNullable<TypeEntry["path"]> }} */ (t))) {
          if (!steps.size || !whole) continue;
          const all = [...steps];
          const first = all.filter(([, s]) => s.element !== null && starts.includes(s.element)).map(([n]) => n);
          const last = all.filter(([, s]) => s.element !== null && ends.includes(s.element)).map(([n]) => n);
          if (!first.length) emit(owner.path, `its ${t.type}s name no start; a ${t.owner} that has ${t.type}s begins at a start (R16)`);
          if (!last.length) emit(owner.path, `its ${t.type}s name no end; a ${t.owner} that has ${t.type}s finishes at an end (R16)`);
          // Who reaches whom, each page reaching itself: a flow is small, so it is walked once from each page.
          const ahead = new Map(all.map(([n]) => [n, walk(n, (m) => steps.get(m)?.next ?? [])]));
          const reaches = (/** @type {string} */ a, /** @type {string} */ b) => !!ahead.get(a)?.has(b);
          if (first.length)
            for (const [n, s] of all)
              if (!first.some((f) => reaches(f, n)) && all.every(([m]) => !reaches(m, n) || reaches(n, m)))
                emit(s.path, `is reached from no start along "## ${section}" (R16)`);
          if (last.length)
            for (const [n, s] of all)
              if (!last.some((e) => reaches(n, e)) && all.every(([m]) => !reaches(n, m) || reaches(m, n)))
                emit(s.path, `reaches no end along "## ${section}" (R16)`);
        }
      }
    },
  },
  {
    // On an owner whose pages draw a path, a token the type's row lists as alone makes one page at
    // most: a flow has one plain start, and a file made from it with two would leave a reader to
    // guess which one a token starts at. Each owner with more is one finding, naming its pages in
    // the order of their names. A page whose token cannot be read is R4's or R8's and is not
    // counted. No type or token is named.
    name: "a flow has one plain start at most",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.path?.alone) continue;
        for (const { owner, steps } of pathsOf(/** @type {TypeEntry & { path: NonNullable<TypeEntry["path"]> }} */ (t)))
          for (const token of t.path.alone) {
            const held = [...steps].filter(([, s]) => s.element === token).map(([n]) => n).sort();
            if (held.length > 1)
              emit(owner.path, `its ${t.type}s hold ${held.length} of ${token}, ${held.map((n) => `"${n}"`).join(", ")}; a ${t.owner} has one at most (R16)`, {
                related: held.map((n) => /** @type {{ path: string }} */ (steps.get(n)).path),
              });
          }
      }
    },
  },
  {
    // On an owner whose pages draw a path: nothing leads to a start, an end leads nowhere, and a
    // join stands where paths meet. A row of the table naming a page whose token makes it a start
    // is a finding on the page that carries the row; an end carries no row in the table and none
    // of the fields the type's row lists as closed, one finding for each; a page with the join
    // field written is led to by at least two distinct pages other than itself. A start named on
    // two rows of one page is one finding. The first two are judged per page,
    // where the page's own token is known; the join only on an owner whose path is read whole,
    // since a row naming no page leaves the count unknown. Which tokens make a start or an end
    // is stated on the type's row, and a token unknown, a row naming no page and a missing
    // column are R4's, R8's and R5's. No type is named.
    name: "a start is led to by nothing, an end leads nowhere, and a join stands where paths meet",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.path) continue;
        const { section, via, starts, ends, closed, join } = t.path;
        const kindType = /** @type {TypeEntry} */ (refTargetOf(t.type, via));
        for (const { whole, steps } of pathsOf(/** @type {TypeEntry & { path: NonNullable<TypeEntry["path"]> }} */ (t))) {
          /** @type {Map<string, Set<string>>} */
          const leading = new Map();
          for (const [name, s] of steps) {
            for (const to of s.next) {
              if (to === name) continue;
              if (!leading.has(to)) leading.set(to, new Set());
              leading.get(to)?.add(name);
            }
            if (s.element === null) continue;
            for (const to of new Set(s.next)) {
              const target = steps.get(to)?.element;
              if (target && starts.includes(target))
                emit(s.path, `a "## ${section}" row names "${to}", a start; nothing leads to a start (R16)`, {
                  related: [/** @type {{ path: string }} */ (steps.get(to)).path],
                });
            }
            if (!ends.includes(s.element)) continue;
            // An element was read, so the entity `via` names resolved: "is an end" is its page's
            // word, and the finding names that page.
            const related = [/** @type {{ path: string }} */ (entityNamed(s.path, t.type, kindType, /** @type {string} */ (fmScalar(frontmatterOf(s.text), via)))).path];
            if (s.next.length) emit(s.path, `is an end and carries "## ${section}"; an end leads nowhere (R16)`, { related });
            for (const field of closed) if (fieldValues(frontmatterOf(s.text), field).length) emit(s.path, `is an end and carries \`${field}\`; an end leads nowhere (R16)`, { related });
          }
          if (!whole) continue;
          for (const [name, s] of steps) {
            const n = leading.get(name)?.size ?? 0;
            if (fieldValues(frontmatterOf(s.text), join).length && n < 2)
              emit(s.path, `carries \`${join}\`, and ${n} ${n === 1 ? `${t.type} leads` : `${t.type}s lead`} to it; a join stands where more than one ${t.type} leads in (R16)`);
          }
        }
      }
    },
  },
  {
    // A field or a section stands only where the page's kind allows it. Each entry on the type's
    // row names places, fields written with a value or sections holding a row under the schema's
    // header, the tokens of the entity the page's `via` names that they stand on, and the tokens
    // whose pages carry at least one of them. A place on a page whose token is another is one
    // finding for the place, and a page whose token is in `always` with no place standing is one.
    // A page whose token cannot be read is R4's or R8's, and a table off the schema's header is
    // the column check's: what it holds is unknown, so such a page is not told it carries none.
    // No type, field, section or token is named.
    name: "a field or a section stands only where the page's kind allows it",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.standsOn) continue;
        for (const { places, via, by, in: allowed, always = [] } of t.standsOn) {
          const carried = carriedOf(t.type, via, by);
          const target = /** @type {TypeEntry} */ (refTargetOf(t.type, via));
          const label = (/** @type {{ field: string } | { section: string }} */ p) => "field" in p ? `\`${p.field}\`` : `"## ${p.section}"`;
          for (const { path, text } of pagesOf(t.type)) {
            const token = carried(path, text);
            if (token === null) continue;
            const fm = frontmatterOf(text);
            const name = fmScalar(fm, via);
            // A token was read, so the entity `via` names resolved: the finding names its page.
            const related = [/** @type {{ path: string }} */ (entityNamed(path, t.type, target, /** @type {string} */ (name))).path];
            const stands = places.filter((p) => "field" in p ? !!fmScalar(fm, p.field) : (schemaTableOf(t.type, p.section, text)?.rows.length ?? 0) > 0);
            const unknown = places.some((p) => "section" in p && offHeader(t.type, p.section, text));
            if (!allowed.includes(token)) {
              for (const p of stands)
                emit(path, `carries ${label(p)}, and its ${via} "${name}" is a ${token}; it stands only on ${allowed.join(", ")} (R16)`, { related });
            } else if (always.includes(token) && !stands.length && !unknown) {
              emit(path, `its ${via} "${name}" is a ${token}, and it carries none of ${places.map(label).join(", ")}; such a ${t.type} carries at least one (R16)`, { related });
            }
          }
        }
      }
    },
  },
  {
    // A field that says something of other places stands only where one of them does: a step
    // names its message only where it sends or receives one. Each entry on the type's row names
    // the field and the places, fields written with a value or sections holding a row under the
    // schema's header, and a page that writes the field with none of them standing is one finding.
    // A table off the schema's header is the column check's: what it holds is unknown, so such a
    // page is not told it carries none. No type, field or section is named.
    name: "a field stands only beside what it says something of",
    rule: "R16",
    scope: "page",
    run() {
      for (const t of TYPES) {
        if (!t.about) continue;
        const label = (/** @type {{ field: string } | { section: string }} */ p) => "field" in p ? `\`${p.field}\`` : `"## ${p.section}"`;
        for (const { field, places } of t.about)
          for (const { path, text } of pagesOf(t.type)) {
            const fm = frontmatterOf(text);
            if (!fmScalar(fm, field)) continue;
            const stands = places.some((p) => "field" in p ? !!fmScalar(fm, p.field) : (schemaTableOf(t.type, p.section, text)?.rows.length ?? 0) > 0);
            const unknown = places.some((p) => "section" in p && offHeader(t.type, p.section, text));
            if (!stands && !unknown) emit(path, `carries \`${field}\` and none of ${places.map(label).join(", ")}; it stands only beside one of them (R16)`);
          }
      }
    },
  },
  {
    // A message goes from one owner to another and lands on a page that receives it. Each row of
    // the section the type's row names is resolved as R4 resolves it: a row whose type is the
    // page's own by its owner's name and then its own name among that owner's pages, and one whose
    // type is the owner's by its name. A row naming the page's own owner, or a page of it, is one
    // finding and is read no further; one naming a page whose token is known and not among those a
    // message lands on is one. A page whose own token is among them, that leaves the field saying
    // who sends in words unwritten and that no row names, is one. A row that resolves to nothing,
    // its type, entity or owner refused, is R4's or R8's and counts as naming every page whose name
    // is its entity, so a misspelled owner stays one finding; one whose owner resolves and whose
    // entity does not counts as naming every page of that owner too, since the sender meant one
    // there, so a misspelled step stays one finding. A page whose token cannot be read is
    // R4's or R8's and is not judged, and a table off the schema's header is the column check's:
    // what it sends is unknown, so while one stands no page is told that nobody sends to it.
    // No type, field, section or token is named.
    name: "a message goes to another flow and lands on a step that receives",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.sends || !t.owner) continue;
        const { section, type, entity, owner, via, by, lands, or } = t.sends;
        const carried = carriedOf(t.type, via, by);
        const owners = [...ownedBy(t.type).values()];
        const ownerOf = new Map(owners.flatMap((o) => o.pages.map((p) => [p.path, o])));
        /** @type {Set<string>} */
        const named = new Set(), loose = new Set();
        let unread = false;
        for (const { path, text } of pagesOf(t.type)) {
          const table = schemaTableOf(t.type, section, text);
          if (!table) { if (offHeader(t.type, section, text)) unread = true; continue; }
          const [at, ae, ao] = [type, entity, owner].map((c) => table.columns.indexOf(c));
          for (const r of table.rows) {
            const cell = (/** @type {number} */ n) => (r[n] ?? "").replace(/`/g, "").trim();
            const kind = cell(at), name = cell(ae), ownerName = cell(ao);
            const to = kind === t.type && ownerName ? owners.find((o) => o.owner.name === ownerName)
              : kind === t.owner && !ownerName ? owners.find((o) => o.owner.name === name) : undefined;
            const pages = to && kind === t.type ? to.pages.filter((p) => p.name === name) : [];
            if (!to || (kind === t.type && !pages.length)) {
              loose.add(name);
              if (to) for (const p of to.pages) named.add(p.path);
              continue;
            }
            for (const p of pages) named.add(p.path);
            if (to === ownerOf.get(path)) {
              emit(path, `a "## ${section}" row names "${name}", of its own ${t.owner}; a message goes from one ${t.owner} to another (R16)`, {
                scope: "reference",
                related: pages.length ? pages.map((p) => p.path) : [to.owner.path],
              });
              continue;
            }
            const token = pages.length ? carried(pages[0].path, pages[0].text) : null;
            if (token !== null && !lands.includes(token)) emit(path, `a "## ${section}" row names "${name}" of "${ownerName}", a ${token}; a message lands on ${lands.join(" or ")} (R16)`, {
                related: [pages[0].path],
              });
          }
        }
        if (unread) continue;
        for (const { path, text, name } of pagesOf(t.type)) {
          const token = carried(path, text);
          if (token === null || !lands.includes(token) || name === null || named.has(path) || loose.has(name) || fmScalar(frontmatterOf(text), or)) continue;
          emit(path, `receives a message nobody sends: it carries no \`${or}\`, and no "## ${section}" row names it (R16)`);
        }
      }
    },
  },
  {
    // A page that is the inside of another agrees with it. A page is judged where the table its
    // row names holds one row, of the type it names, that resolves as R4 resolves it: by its owner
    // where that type is owned. Each owned page whose lane names an entity of the type the lane
    // declares finds it among the realized entity's fields, each value of its `each` field that
    // names such an entity is some page's lane, and each deliverable it produces is named, on a row
    // that says so, by a page of the judged one. A judged page that owns no page of the lanes' type
    // is held to no lane, and one that owns no page of the type that writes is held to no
    // deliverable: its inside is not written yet. A section of more rows is `single`'s, a row that
    // resolves to nothing R4's or R8's, a row of another type no claim, a lane naming nothing of its
    // type a name held to nothing, and a value of `each` naming nothing R4's, a value named twice
    // being one; a table off the schema's header is the column check's. No type, field, section or
    // token is named.
    name: "a page that is the inside of another agrees with it",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.inside) continue;
        const { section, type, entity, owner, is, lanes, produces } = t.inside;
        const target = TYPES.find((x) => x.type === is);
        if (!target) continue;
        const owners = target.owner ? [...ownedBy(is).values()] : [];
        /** @param {string} name @param {string} ownerName */
        const realized = (name, ownerName) => target.owner
          ? (ownerName ? owners.find((o) => o.owner.name === ownerName)?.pages.filter((p) => p.name === name) ?? [] : [])
          : (ownerName ? [] : pagesOf(is).filter((p) => p.name === name));
        const seat = refTargetOf(lanes.of, lanes.field);
        const laneOwned = ownedBy(lanes.of), producesOwned = ownedBy(produces.of);
        const writes = columnTargetOf(produces.of, produces.in.section, produces.in.column)?.type;
        const label = (/** @type {string[]} */ fields) => fields.map((f) => `\`${f}\``).join(", ");
        const clean = (/** @type {string | undefined} */ c) => (c ?? "").replace(/`/g, "").trim();
        for (const { path, text } of pagesOf(t.type)) {
          const table = schemaTableOf(t.type, section, text);
          if (table?.rows.length !== 1) continue;
          const cell = (/** @type {string} */ c) => clean(table.rows[0][table.columns.indexOf(c)]);
          if (cell(type) !== is) continue;
          const found = realized(cell(entity), cell(owner));
          if (found.length !== 1) continue;
          const [{ path: at, text: body, name }] = found;
          const fm = frontmatterOf(body);
          const where = path.split("/").slice(0, -1).join("/");
          const said = `realizes ${is} "${name}"`;
          const lanePages = laneOwned.get(where)?.pages ?? [];
          if (seat && lanePages.length) {
            const named = new Set(lanes.among.flatMap((f) => fieldValues(fm, f)));
            /** @type {Set<string>} */
            const done = new Set();
            for (const p of lanePages) {
              const lane = fmScalar(frontmatterOf(p.text), lanes.field);
              const sat = lane ? entityNamed(p.path, lanes.of, seat, lane) : null;
              if (!lane || !sat) continue;
              done.add(lane);
              if (!named.has(lane))
                emit(p.path, `\`${lanes.field}\` names the ${seat.type} "${lane}", which ${is} "${name}" names in none of ${label(lanes.among)}; the ${lanes.of}s of a ${t.type} that realizes a ${is} are done by its ${seat.type}s (R16)`, {
                  related: [path, at, sat.path],
                });
            }
            for (const value of new Set(fieldValues(fm, lanes.each))) {
              const sat = entityNamed(at, is, seat, value);
              if (sat && !done.has(value))
                emit(path, `${said}, whose \`${lanes.each}\` names "${value}", and no ${lanes.of} has it as its \`${lanes.field}\` (R16)`, {
                  related: [at, sat.path],
                });
            }
          }
          const writers = producesOwned.get(where)?.pages ?? [];
          const deliverables = schemaTableOf(is, produces.section, body);
          if (!deliverables || !writers.length) continue;
          const written = new Set(writers.flatMap((p) => {
            const data = schemaTableOf(produces.of, produces.in.section, p.text);
            if (!data) return [];
            const [n, w] = [produces.in.column, produces.where.column].map((c) => data.columns.indexOf(c));
            return data.rows.filter((r) => clean(r[w]) === produces.where.is).map((r) => clean(r[n]));
          }));
          const d = deliverables.columns.indexOf(produces.column);
          for (const r of deliverables.rows) {
            const deliverable = clean(r[d]);
            if (deliverable && !written.has(deliverable))
              emit(path, `${said}, which produces "${deliverable}", and no ${produces.of} ${produces.where.is} a ${writes ?? produces.in.column} of that name (R16)`, {
                related: [at],
              });
          }
        }
      }
    },
  },
  {
    // A field that is one level deep: a copy of a software names the software, and never another
    // copy, so the page it names carries the field empty. A page naming itself is a circle of
    // one and the circle rule's; a name that resolves to nothing is R4's.
    name: "a one-level field names a page that leaves it empty",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.flat) continue;
        const field = t.flat;
        for (const { path, text } of pagesOf(t.type)) {
          const value = fmScalar(frontmatterOf(text), field);
          if (!value) continue;
          const found = entityNamed(path, t.type, t, value);
          if (!found || found.path === path) continue;
          const above = fmScalar(frontmatterOf(found.text), field);
          if (!above) continue;
          // A chain that meets a circle, of one or of many, here or further up, is the circle
          // rule's alone: the walk from the page named either ends or revisits a page, and a
          // circle is reported there, once.
          const seen = new Set([path]);
          /** @type {typeof found | null} */
          let at = found;
          while (at && !seen.has(at.path)) { seen.add(at.path); const v = fmScalar(frontmatterOf(at.text), field); at = v ? entityNamed(at.path, t.type, t, v) : null; }
          if (at) continue;
          emit(path, `${path} names "${value}" in \`${field}\`, which is itself \`${field}\` "${above}"; a copy is a copy of the software, never of another copy (R16)`, {
            bare: true,
            related: [found.path],
          });
        }
      }
    },
  },
  {
    // A field that names pages of the page's own type, read against an enum whose tokens the
    // schema lists from the top down: what a page names stands at its own place in that list or
    // below it, so a summary use case calls a user goal and a subfunction calls no summary. A
    // token off the list, on either page, is R8's, and a name that resolves to nothing R4's, so
    // neither is compared. Stated on the type's row; no type is named.
    name: "what a page names in a field stands at its level or below",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.descends) continue;
        const { field, by } = t.descends;
        const tokens = enumTokensOf(fieldsOf(t.type).find((y) => y.field === by)?.description ?? "");
        if (!tokens.length) continue;
        for (const { path, text } of pagesOf(t.type)) {
          const own = fmScalar(frontmatterOf(text), by);
          const at = own ? tokens.indexOf(own) : -1;
          if (at < 0) continue;
          for (const value of fieldValues(frontmatterOf(text), field)) {
            const found = entityNamed(path, t.type, t, value);
            const theirs = found ? fmScalar(frontmatterOf(found.text), by) : null;
            const there = theirs ? tokens.indexOf(theirs) : -1;
            if (found && there >= 0 && there < at)
              emit(path, `\`${field}\` names "${value}", whose \`${by}\` is \`${theirs}\`, above this page's \`${own}\`; what a page names there stands at its \`${by}\` or below (R16)`, {
                related: [found.path],
              });
          }
        }
      }
    },
  },
  {
    // An entity that may be named by one page of the type at most, in a list field or in a
    // table's reference column — a person in the People of one unit in the line, a job in the
    // guides of one group — since a second would be a second line. Where the row says `when`,
    // only pages whose `via` names an entity carrying `field: is` count, so a board's people,
    // already in a unit, are not counted twice. A page naming one entity twice names it once; a
    // value that resolves to nothing, and a page whose `via` resolves to nothing, are R4's. A
    // column is read only in a table whose columns are the schema's. Where the row says
    // `until`, a page whose date there has passed is a unit that was disbanded and kept, and
    // counts for nothing. Where the entry says `where`, only rows whose cell in that column holds the
    // value count, so one system holds a concept as master while any number read it. Stated on the
    // type's row; no type is named.
    name: "an entity is named in a field or a column by one page at most",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        for (const entry of t.once ?? []) {
          const { when, until } = entry;
          const where = "where" in entry ? entry.where : undefined;
          const section = "section" in entry ? entry.section : "", column = "column" in entry ? entry.column : "";
          const field = "field" in entry ? entry.field : "";
          const target = column ? columnTargetOf(t.type, section, column) : refTargetOf(t.type, field);
          const via = when ? refTargetOf(t.type, when.via) : null;
          if (!target || (when && !via)) continue;
          /** @type {Map<string, { name: string, by: string[] }>} */
          const named = new Map();
          for (const { path, text } of pagesOf(t.type)) {
            const fm = frontmatterOf(text);
            if (until && ended(fm, until)) continue;
            if (when && via) {
              const value = fmScalar(fm, when.via);
              const found = value ? entityNamed(path, t.type, via, value) : null;
              if (!found || fmScalar(frontmatterOf(found.text), when.field) !== when.is) continue;
            }
            let values;
            if (column) {
              const table = schemaTableOf(t.type, section, text);
              const at = table ? table.columns.indexOf(column) : -1;
              // With `where`, only a row whose `where.column` cell holds `where.is` counts; a
              // table without that column counts no row, since nothing in it says which rows. The cell is compared as written: a value R8 refuses, a backticked
              // token say, is R8's alone and counts for nothing here.
              const whereAt = table && where ? table.columns.indexOf(where.column) : -1;
              /** @param {string[]} row @param {number} i */
              const cell = (row, i) => (row[i] ?? "").replace(/`/g, "").trim();
              /** @type {string[][]} */
              const rows = !table ? [] : !where ? table.rows : whereAt < 0 ? [] : table.rows.filter((row) => (row[whereAt] ?? "").trim() === where.is);
              values = rows.map((row) => cell(row, at)).filter(Boolean);
            } else values = fieldValues(fm, field);
            for (const value of new Set(values)) {
              const found = entityNamed(path, t.type, target, value);
              if (!found) continue;
              const slot = named.get(found.path) ?? { name: value, by: [] };
              if (!slot.by.includes(path)) slot.by.push(path);
              named.set(found.path, slot);
            }
          }
          const among = when ? ` whose \`${when.via}\` carries \`${when.field}: ${when.is}\`` : "";
          const onRows = where ? `, in a row whose \`${where.column}\` is \`${where.is}\`,` : "";
          const place = column ? `the "## ${section}" ${column}` : `\`${field}\``;
          for (const { name, by } of named.values())
            if (by.length > 1) {
              const [first, ...rest] = [...by].sort();
              emit(first, `"${name}" is in ${place} of ${[...by].sort().join(" and ")}; a ${target.type} is in ${place}${onRows} of one ${t.type}${among} at most (R16)`, {
                bare: true,
                related: rest,
              });
            }
        }
      }
    },
  },
  {
    // A field that runs only inside a set — a group's `part-of` runs only between groups whose
    // kind is in the line — is written on a page that is in the set, and names a page that is.
    // Both halves are judged on what `when` reads through `via`; a page or a target whose `via`
    // resolves to nothing is R4's alone. Where the row says `until`, a page whose date there has
    // not passed names no entity whose date has passed, reported once and only where the first
    // fault is not already the target's; a page whose date has passed is held to the set like any
    // other, since what a page is does not change with time, and only its reference to a page
    // that has since ended is history and is not read.
    // Stated on the type's row; no type is named.
    name: "a field that runs inside a set runs only from and to what is in it",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.within) continue;
        const { field, when, until } = t.within;
        const target = refTargetOf(t.type, field);
        // The set is judged only where the kind's own field is a token its schema declares: one
        // that is missing or off the list is the required-field check's or R8's, at the kind.
        const inSet = setOf(t);
        if (!target || !inSet) continue;
        for (const { path, text } of pagesOf(t.type)) {
          const value = fmScalar(frontmatterOf(text), field);
          if (!value) continue;
          if (inSet(path, text) === false) {
            emit(path, `\`${field}\` is written on a page whose \`${when.via}\` does not carry \`${when.field}: ${when.is}\` (R16)`);
            continue;
          }
          const found = entityNamed(path, t.type, target, value);
          if (!found) continue;
          if (inSet(found.path, found.text) === false)
            emit(path, `\`${field}\` names "${value}", whose \`${when.via}\` does not carry \`${when.field}: ${when.is}\` (R16)`, { related: [found.path] });
          else if (until && !ended(frontmatterOf(text), until) && ended(frontmatterOf(found.text), until))
            emit(path, `\`${field}\` names "${value}", which has ended (R16)`, { related: [found.path] });
        }
      }
    },
  },
  {
    // What a page's field names passes on what its `via` entity carries: a group whose `part-of`
    // names a group of a staff kind is of a staff kind itself, since a staff unit commands
    // nothing outside itself. Only `is` passes on; a blank or another declared token does not.
    // The model reports one failure per fault, so this check is silent where another owns the
    // fault: a `via` that resolves to nothing is R4's, a value off the `carries` field's tokens
    // R8's, and a page that `within` already refuses on the same field, because it stands
    // outside the set or names a page that is outside it or has ended, is that check's. Where
    // the `carries` field declares no enum tokens nothing is judged, as `setOf` treats `within`,
    // so the form is meant for an enum field. Stated on the type's row; no type is named.
    name: "a page under one that carries a value carries it too",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.inherits) continue;
        const { field, via, carries, is } = t.inherits;
        const target = refTargetOf(t.type, field);
        const holder = refTargetOf(t.type, via);
        if (!target || !holder || target.type !== t.type) continue;
        const tokens = enumTokensOf(fieldsOf(holder.type).find((y) => y.field === carries)?.description ?? "");
        const inSet = t.within?.field === field ? setOf(t) : null;
        const until = t.within?.field === field ? t.within.until : undefined;
        // `true` where the page's `via` entity carries `carries: is`, `false` where it resolves
        // and carries blank or another declared token, and `null` where it resolves to nothing
        // or carries a value off the tokens.
        /** @param {string} path @param {string} text @returns {boolean | null} */
        const carriesIt = (path, text) => {
          const value = fmScalar(frontmatterOf(text), via);
          const found = value ? entityNamed(path, t.type, holder, value) : null;
          if (!found) return null;
          const held = fmScalar(frontmatterOf(found.text), carries);
          return held && !tokens.includes(held) ? null : held === is;
        };
        for (const { path, text } of pagesOf(t.type)) {
          const value = fmScalar(frontmatterOf(text), field);
          if (!value) continue;
          const found = entityNamed(path, t.type, target, value);
          if (!found || carriesIt(found.path, found.text) !== true) continue;
          if (inSet && (inSet(path, text) === false || inSet(found.path, found.text) === false)) continue;
          if (until && !ended(frontmatterOf(text), until) && ended(frontmatterOf(found.text), until)) continue;
          if (carriesIt(path, text) === false)
            emit(path, `\`${field}\` names "${value}", whose \`${via}\` carries \`${carries}: ${is}\`, and this page's \`${via}\` does not (R16)`, {
              related: [found.path],
            });
        }
      }
    },
  },
  {
    // A row's entity carries a value — a group's People row names a profile whose `nature` is
    // human — on the rows the row's `when` selects: those whose own `column` holds one of some
    // values, or every row of a page whose `via` entity carries a field's value. The entity's
    // own field is judged only where it is a token its schema declares, so one that is missing
    // or off the list is the required-field check's or R8's at that entity; a cell or a `via`
    // that resolves to nothing is R4's. Read only in a table whose columns are the schema's.
    // Stated on the type's row; no type is named.
    name: "a table row names an entity that carries what the row needs",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        /** @type {Set<string>} */
        const reported = new Set();
        for (const { section, column, field, is, when } of t.carries ?? []) {
          const holder = columnTargetOf(t.type, section, column);
          if (!holder) continue;
          const tokens = enumTokensOf(fieldsOf(holder.type).find((y) => y.field === field)?.description ?? "");
          const inSet = "via" in when ? inSetBy(t.type, when) : null;
          if ("via" in when && !inSet) continue;
          for (const { path, text } of pagesOf(t.type)) {
            const table = schemaTableOf(t.type, section, text);
            if (!table) continue;
            let because = "";
            if ("via" in when && inSet) {
              if (inSet(path, text) !== true) continue;
              because = `, in a ${t.type} whose \`${when.via}\` carries \`${when.field}: ${when.is}\``;
            }
            const a = table.columns.indexOf(column), b = "column" in when ? table.columns.indexOf(when.column) : -1;
            for (const row of table.rows) {
              const who = (row[a] ?? "").replace(/`/g, "").trim();
              const cell = b >= 0 ? (row[b] ?? "").replace(/`/g, "").trim() : "";
              if ("column" in when && !when.in.includes(cell)) continue;
              const found = who ? entityNamed(path, t.type, holder, who) : null;
              const held = found ? fmScalar(frontmatterOf(found.text), field) : null;
              if (!held || !tokens.includes(held) || held === is) continue;
              // One finding per page and person for a fault: the fault is the person's, not the row's,
              // and a person on two rows, or in two of this type's `carries`, would say it twice.
              const key = `${path}\n${who}\n${field}\n${is}`;
              if (reported.has(key)) continue;
              reported.add(key);
              const related = [/** @type {{ path: string }} */ (found).path];
              if ("column" in when)
                emit(path, `the "## ${section}" row "${who}" has \`${when.column}\` "${cell}", and ${who}'s ${holder.type} does not carry \`${field}: ${is}\` (R16)`, { related });
              else
                emit(path, `the "## ${section}" row "${who}" names a ${holder.type} that does not carry \`${field}: ${is}\`${because} (R16)`, { related });
            }
          }
        }
      }
    },
  },
  {
    // A table that names an entity carrying one value names one carrying another beside it — a
    // group's People that names an agent names a human, since the humans in a group outside the
    // line are who direct its agents, and an agent nobody directs is a page nobody answers for.
    // Judged over the distinct entities the column names, once every row can be judged: a cell
    // naming nothing is R4's, a blank one the required-column check's, and an entity whose field
    // is missing or off its tokens the required-field check's or R8's, and the page waits on
    // that finding rather than adding a second that fixing the first would remove. With `when`,
    // only on a page whose `via` entity carries the value, so a group in the line, where the
    // agent's row is already refused, is not told twice. One finding per page, naming the
    // entities that stand alone. Read only in a table whose columns are the schema's. Stated on
    // the type's row; no type is named.
    name: "a table that names one kind of entity names the other beside it",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.beside) continue;
        const { section, column, field, is, needs, when } = t.beside;
        const holder = columnTargetOf(t.type, section, column);
        if (!holder) continue;
        const tokens = enumTokensOf(fieldsOf(holder.type).find((y) => y.field === field)?.description ?? "");
        const inSet = when ? inSetBy(t.type, when) : null;
        if (when && !inSet) continue;
        for (const { path, text } of pagesOf(t.type)) {
          const table = schemaTableOf(t.type, section, text);
          if (!table) continue;
          if (inSet && inSet(path, text) !== true) continue;
          const a = table.columns.indexOf(column);
          /** @type {string[]} */
          const alone = [];
          /** @type {string[]} */
          const related = [];
          let beside = false, judged = true;
          for (const row of table.rows) {
            const who = (row[a] ?? "").replace(/`/g, "").trim();
            const found = who ? entityNamed(path, t.type, holder, who) : null;
            const held = found ? fmScalar(frontmatterOf(found.text), field) : null;
            if (!found || !held || !tokens.includes(held)) { judged = false; break; }
            if (held === needs) beside = true;
            else if (held === is && !alone.includes(who)) { alone.push(who); related.push(found.path); }
          }
          if (!judged || !alone.length || beside) continue;
          const names = alone.map((x) => `"${x}"`).join(" and ");
          emit(path, `the "## ${section}" table names ${names}, whose ${holder.type}${alone.length > 1 ? "s carry" : " carries"} \`${field}: ${is}\`, and no ${holder.type} carrying \`${field}: ${needs}\`; a ${t.type} that names one names the other too (R16)`, { related });
        }
      }
    },
  },
  {
    // A table whose every name is one the page's other table names — a group's Direction, whose
    // agent and whose human both sit in its People — each carrying the value its column asks, an
    // agent in one and a human in the other, and each pair written once. The grant stays on the
    // group's page: who directs an agent is read from the row, and both are people of the group.
    // A cell naming nothing is R4's, and an entity whose field is missing or off its tokens the
    // required-field check's or R8's, so neither is judged here. One finding per row and fault.
    // Read only in a table whose columns are the schema's. Stated on the type's row; no type is
    // named.
    name: "a table names only what the page's other table names, each as its column asks, once",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.among) continue;
        const { section, in: within, columns } = t.among;
        const holder = columnTargetOf(t.type, within.section, within.column);
        if (!holder || columns.some((c) => columnTargetOf(t.type, section, c.column)?.type !== holder.type)) continue;
        /** @param {string} field */
        const tokensOf = (field) => enumTokensOf(fieldsOf(holder.type).find((y) => y.field === field)?.description ?? "");
        for (const { path, text } of pagesOf(t.type)) {
          const table = schemaTableOf(t.type, section, text);
          if (!table) continue;
          const other = schemaTableOf(t.type, within.section, text);
          const at = other ? other.columns.indexOf(within.column) : -1;
          /** @param {string | undefined} c */
          const clean = (c) => (c ?? "").replace(/`/g, "").trim();
          const named = new Set(other ? other.rows.map((r) => clean(r[at])) : []);
          /** @type {Set<string>} */
          const seen = new Set();
          for (const r of table.rows) {
            const names = columns.map((c) => clean(r[table.columns.indexOf(c.column)]));
            for (const [i, { column, field, is }] of columns.entries()) {
              const name = names[i];
              const found = name ? entityNamed(path, t.type, holder, name) : null;
              const held = found ? fmScalar(frontmatterOf(found.text), field) : null;
              if (!found || !held || !tokensOf(field).includes(held)) continue;
              if (!named.has(name))
                emit(path, `the "## ${section}" row names "${name}" in \`${column}\`, whom "## ${within.section}" does not name; a "## ${section}" row names people of the ${t.type} (R16)`, {
                  related: [found.path],
                });
              else if (held !== is)
                emit(path, `the "## ${section}" row names "${name}" in \`${column}\`, whose ${holder.type} does not carry \`${field}: ${is}\` (R16)`, {
                  related: [found.path],
                });
            }
            if (names.every(Boolean)) {
              const key = names.join("\n");
              if (seen.has(key)) emit(path, `the "## ${section}" row ${names.map((n) => `"${n}"`).join(" and ")} is written twice; one row per pair (R16)`, { scope: "page" });
              seen.add(key);
            }
          }
        }
      }
    },
  },
  {
    // A table in which one value is held once — a group's People row whose `Place` is Lead — is
    // held by at most one entity. What is counted is the distinct entities of the `by` column,
    // not the rows: one person on two rows who leads in both leads once. Read only in a table
    // whose columns are the schema's, and a value outside the column's tokens is R8's. Stated on
    // the type's row; no type is named.
    name: "at most one entity holds a value in a table",
    rule: "R16",
    scope: "page",
    run() {
      for (const t of TYPES) {
        if (!t.atMostOne) continue;
        const { section, column, value, by } = t.atMostOne;
        for (const { path, text } of pagesOf(t.type)) {
          const table = schemaTableOf(t.type, section, text);
          if (!table) continue;
          const a = table.columns.indexOf(column), b = table.columns.indexOf(by);
          const held = table.rows.filter((row) => (row[a] ?? "").replace(/`/g, "").trim() === value);
          const names = [...new Set(held.map((row) => (row[b] ?? "").replace(/`/g, "").trim()).filter(Boolean))];
          const n = names.length;
          if (n > 1) emit(path, `the "## ${section}" table names ${n} different \`${by}\` entities whose \`${column}\` is "${value}": ${names.map((x) => `"${x}"`).join(" and ")}; a ${t.type} has one (R16)`);
        }
      }
    },
  },
  {
    // The rows of a table that share a value in one column — a group's People rows for one
    // profile — carry one value in another: a person's place in a group is one fact, though
    // they may take two rows for two jobs. One finding per entity per page, naming the values
    // found. Only values the `column` declares as tokens are compared: one off the list is R8's,
    // and a blank one is the required-column check's. Read only in a table whose columns are
    // the schema's. Stated on the type's row; no type is named.
    name: "the rows of one entity in a table carry one value",
    rule: "R16",
    scope: "page",
    run() {
      for (const t of TYPES) {
        if (!t.samePer) continue;
        const { section, by, column } = t.samePer;
        const tokens = columnsOf(t.type, section)?.find((c) => c.name === column)?.tokens;
        if (!tokens) continue;
        const target = columnTargetOf(t.type, section, by);
        for (const { path, text } of pagesOf(t.type)) {
          const table = schemaTableOf(t.type, section, text);
          if (!table) continue;
          const a = table.columns.indexOf(by), b = table.columns.indexOf(column);
          /** @type {Map<string, string[]>} */
          const found = new Map();
          for (const row of table.rows) {
            const who = (row[a] ?? "").replace(/`/g, "").trim(), value = (row[b] ?? "").replace(/`/g, "").trim();
            if (!who || !tokens.includes(value)) continue;
            const seen = found.get(who) ?? [];
            if (!seen.includes(value)) seen.push(value);
            found.set(who, seen);
          }
          for (const [who, values] of found)
            if (values.length > 1)
              emit(path, `the "## ${section}" table gives "${who}" rows with different \`${column}\` values, ${values.map((v) => `"${v}"`).join(" and ")}; a ${target?.type ?? by}'s rows in one ${t.type} carry one (R16)`);
        }
      }
    },
  },
  {
    // An entity that exists to gather others — a question kind, a flow's data object — is named
    // by at least as many of them as its type's row says, or it is a heading over one item.
    // Counted over the entities whose field, or whose table's column, names it, zero included,
    // a page once however many rows; a table off the schema's header names nothing here, and is
    // the column check's. An owned type counts only the pages under its own owner's folder. An
    // instance, or an owner, that holds fewer of them than that has nothing to gather yet, and
    // passes; an entity nobody names is told so, whatever its least, since it has nothing to
    // fold into a neighbor. Where an owned type is gathered in a column, an owner one of whose
    // pages holds a table off the schema's header, or a row naming no entity of the type under
    // it, holds its entities to nothing: the count is unknown until the column check's or R4's
    // finding is fixed. A column names no vocabulary, so its sentence is its own.
    name: "an entity that gathers others gathers enough of them",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.gathers) continue;
        const g = t.gathers;
        const { by, least } = g;
        const place = "field" in g ? `\`${g.field}\`` : `\`${g.column}\` in "## ${g.section}"`;
        const all = pagesOf(by);
        /** @param {string} text @returns {string[]} */
        const namesIn = (text) => {
          if ("field" in g) return fieldValues(frontmatterOf(text), g.field);
          const table = schemaTableOf(by, g.section, text);
          const at = table ? table.columns.indexOf(g.column) : -1;
          return !table || at < 0 ? [] : table.rows.map((r) => (r[at] ?? "").replace(/`/g, "").trim()).filter(Boolean);
        };
        /** @type {{ members: typeof all, entities: typeof all }[]} */
        const groups = t.owner
          ? [...ownedBy(t.type)].map(([dir, { pages }]) => ({ members: all.filter((p) => p.path.startsWith(`${dir}/`)), entities: pages }))
          : [{ members: all, entities: pagesOf(t.type) }];
        for (const { members, entities } of groups) {
          if (members.length < least) continue;
          if (t.owner && "section" in g) {
            const names = new Set(entities.map((e) => e.name));
            if (members.some(({ text }) => offHeader(by, g.section, text) || namesIn(text).some((v) => !names.has(v)))) continue;
          }
          /** @type {Map<string, number>} */
          const count = new Map();
          for (const { text } of members)
            for (const value of new Set(namesIn(text))) count.set(value, (count.get(value) ?? 0) + 1);
          for (const { path, name } of entities) {
            const n = name ? count.get(name) ?? 0 : 0;
            if (n >= least) continue;
            if ("field" in g)
              emit(path, `${n} ${by} ${n === 1 ? "page names" : "pages name"} it in ${place}; a ${t.type} gathers at least ${least}, and ${n === 0 ? "one nobody names is vocabulary nobody uses: name it from a page or remove it" : "one with fewer is folded into the nearest"} (R16)`);
            else
              emit(path, `${n} ${by} ${n === 1 ? "page" : "pages"}${t.owner ? ` of its ${t.owner}` : ""} ${n === 1 ? "names" : "name"} it in ${place}; a ${t.type} is named by at least ${least}: name it from one or remove it (R16)`);
          }
        }
      }
    },
  },
  {
    // A rule binds more than one seat, process or phase, or a control checks it: a refusal one
    // seat makes stays on that seat's page. A rule whose table names exactly one distinct entity
    // and that no control enforces fails. One with no rows applies everywhere and binds them all,
    // and a row written twice is one entity, a type named in another case included: the column
    // a reference reads its target type by names a schema, whatever case it is written in. The
    // table and the type that enforces are stated on the type's row.
    name: "a rule binds more than one, or a control enforces it",
    rule: "R16",
    scope: "cross-page",
    run() {
      const tables = columnTablesOf();
      for (const t of TYPES) {
        if (!t.binds) continue;
        const { section, by, field } = t.binds;
        /** @type {Set<string>} */
        const typeColumns = new Set();
        // The column naming a row's owner, by the type column it reads with: where the row's type
        // is owned by nothing, an owner written there is R4's finding and names no other entity.
        /** @type {Map<string, string>} */
        const ownerColumns = new Map();
        for (const c of (tables.get(t.type) ?? []).find((x) => x.section === section)?.columns ?? []) {
          const ref = refOf(c.declared);
          if (ref?.by) typeColumns.add(ref.by);
          if (ref?.by && ref.in) ownerColumns.set(ref.in, ref.by);
        }
        /** @type {Set<string>} */
        const enforced = new Set(pagesOf(by).flatMap(({ text }) => fieldValues(frontmatterOf(text), field)));
        for (const { path, text, name } of pagesOf(t.type)) {
          const table = tableOf(sectionsOf(text).get(section) ?? "");
          if (!table) continue;
          /** @param {string} c */
          const bare = (c) => c.replace(/`/g, "").trim();
          const rows = new Set(table.rows.map((r) => r.map((c, i) => {
            const cell = bare(c), column = table.columns[i];
            if (typeColumns.has(column)) return cell.toLowerCase();
            const by = ownerColumns.get(column);
            const type = by ? bare(r[table.columns.indexOf(by)] ?? "").toLowerCase() : null;
            return type !== null && !TYPES.find((x) => x.type === type)?.owner ? "" : cell;
          }).join("|")).filter((r) => r.replace(/\|/g, "")));
          if (rows.size === 1 && !(name && enforced.has(name)))
            emit(path, `"## ${section}" names one entity and no ${by} names this ${t.type} in \`${field}\`; a ${t.type} binds more than one or is enforced, and a refusal only one makes stays on that one's page (R16)`);
        }
      }
    },
  },
  {
    // A control holds the gap of another only toward what that one is for, so each entity a page
    // names in the declared field shares at least one value with the page in one of the declared
    // list fields: a risk both mitigate or a rule both enforce. A name that resolves to no page of
    // the type is R4's and is not read here; a page naming itself fails once for that, since nothing
    // holds its own gap, and is not read for what it shares with itself. A name written twice is
    // one name. A page is judged by its own fields, whatever its H1, each
    // shared field against the same field of the page it names. Three cases are another check's
    // and are not read: a core whose schema does not declare the field, where the undeclared field
    // is the finding; a name two pages carry, which is R2's; and a named page whose frontmatter
    // cannot be read, which is reported for every field it lacks. The field and what is shared
    // are stated on the type's row, so no type is named here.
    name: "a control holds the gap of another toward what that one is for",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.compensated) continue;
        const { field, shares } = t.compensated;
        if (!fieldsOf(t.type).some((f) => f.field === field)) continue;
        const pages = pagesOf(t.type);
        // What each page of the type answers to, by its H1, one set per shared field; `null` for a
        // name two pages carry or a page whose frontmatter cannot be read, neither of which is read.
        /** @type {Map<string, Map<string, Set<string>> | null>} */
        const answers = new Map();
        /** @type {Map<string, string>} */
        const pathOf = new Map();
        for (const { path, text, name } of pages) {
          if (!name) continue;
          pathOf.set(name, path);
          const fm = frontmatterOf(text);
          answers.set(name, answers.has(name) || !fm ? null : new Map(shares.map((s) => [s, new Set(fieldValues(fm, s))])));
        }
        for (const { path, text, name } of pages) {
          const fm = frontmatterOf(text);
          const own = new Map(shares.map((s) => [s, new Set(fieldValues(fm, s))]));
          for (const named of new Set(fieldValues(fm, field))) {
            if (name && named === name) {
              emit(path, `\`${field}\` names this ${t.type} itself; a ${t.type} never holds its own gap (R16)`, { scope: "page" });
              continue;
            }
            const other = answers.get(named);
            if (!other) continue;
            if (shares.some((s) => [...(other.get(s) ?? [])].some((v) => own.get(s)?.has(v)))) continue;
            emit(path, `\`${field}\` names "${named}", which shares no entry of ${shares.map((s) => `\`${s}\``).join(" or ")} with this ${t.type}; a ${t.type} holds the gap of another only toward what that one is for (R16)`, {
              related: [/** @type {string} */ (pathOf.get(named))],
            });
          }
        }
      }
    },
  },
  {
    // With no field marking which status means "replaced", it is read from the calls replaced:
    // every entity another names in the declared field carries one status. Where the replaced
    // carry more than one, that is said once and the rest is not judged, since which of them is
    // the replaced status is then the question. A status may be shared with entities nothing
    // replaced, as a call dropped with nothing to replace it may carry the one a replaced call
    // does, so an entity outside them is not judged by it. What is judged is the replaced pages'
    // one status being the one most entities outside them carry, a strict majority: that is the
    // status of a call still standing, and a replaced page carrying it was not moved when it was
    // replaced, so each replaced page fails. An instance where nothing is replaced has nothing to
    // check. A status that is missing is R16's.
    name: "a replaced entity carries one status, and not the one most others carry",
    rule: "R16",
    scope: "cross-page",
    run() {
      for (const t of TYPES) {
        if (!t.replaced) continue;
        const { field, status } = t.replaced;
        const pages = pagesOf(t.type).map((p) => ({ ...p, status: fmScalar(frontmatterOf(p.text), status) }));
        /** @type {Map<string, string[]>} */
        const replacers = new Map();
        // The pages that replace each name, beside how the message names them.
        /** @type {Map<string, string[]>} */
        const replacerPaths = new Map();
        for (const p of pages)
          for (const named of fieldValues(frontmatterOf(p.text), field)) {
            replacers.set(named, [...(replacers.get(named) ?? []), p.name ?? p.path]);
            replacerPaths.set(named, [...(replacerPaths.get(named) ?? []), p.path]);
          }
        const replaced = pages.filter((p) => p.name && replacers.has(p.name) && p.status);
        /** @type {Map<string, string[]>} */
        const by = new Map();
        for (const p of replaced) by.set(/** @type {string} */ (p.status), [...(by.get(/** @type {string} */ (p.status)) ?? []), p.path]);
        if (by.size > 1) {
          const [first, ...rest] = [...by.values()].flat().sort();
          emit(first, `the ${t.type} entities another names in \`${field}\` carry ${by.size} values of \`${status}\`: ${[...by].map(([s, ps]) => `"${s}" (${ps.join(", ")})`).join("; ")}; a replaced ${t.type} carries one (R16)`, {
            bare: true,
            related: rest,
          });
          continue;
        }
        const [only] = by.keys();
        if (only === undefined) continue;
        const others = pages.filter((p) => p.status && !(p.name && replacers.has(p.name)));
        if (others.filter((p) => p.status === only).length * 2 <= others.length) continue;
        for (const p of replaced)
          emit(p.path, `superseded by ${/** @type {string[]} */ (replacers.get(/** @type {string} */ (p.name))).join(", ")} and still carries "${only}", which most ${t.type}s not superseded carry; a replaced ${t.type} carries the status the instance keeps for one (R16)`, {
            related: /** @type {string[]} */ (replacerPaths.get(/** @type {string} */ (p.name))),
          });
      }
    },
  },
  {
    // A seat's required skill that the person holding it does not claim is a gap: what they have
    // to learn or the company has to hire. The profile schema says it is never an error, so it is
    // a note, once per seat and skill, in the form the validate skill reads. Only a page of the
    // nature the type's row names is read; an agent claims nothing, so a seat it holds reports no
    // gap. A seat that resolves to nothing is R4's.
    name: "a seat's required skill its holder does not claim is noted",
    rule: "R16",
    notes: true,
    run() {
      for (const t of TYPES) {
        if (!t.claims) continue;
        const { when, field, requires, section, column } = t.claims;
        const declared = fieldsOf(t.type).find((f) => f.field === field)?.declared;
        const target = TYPES.find((x) => x.type === (declared ? refOf(declared)?.target : null));
        if (!target) continue;
        for (const { path, text, name } of pagesOf(t.type)) {
          const fm = frontmatterOf(text);
          if (fmScalar(fm, when.field) !== when.is) continue;
          const claimed = new Set(cellsOf(text, section, column));
          /** @type {Set<string>} */
          const seen = new Set();
          for (const held of fieldValues(fm, field)) {
            const seat = entityNamed(path, t.type, target, held);
            if (!seat) continue;
            for (const need of fieldValues(frontmatterOf(seat.text), requires)) {
              const key = `${held}\n${need}`;
              if (claimed.has(need) || seen.has(key)) continue;
              seen.add(key);
              note(`gap ${name ?? path}: ${held} requires ${need}`);
            }
          }
        }
      }
    },
  },
  {
    // A fact lives in one place: where identity and a person's page would state the same
    // address, identity holds it. A person's location equal to identity's, and a URL in their
    // table equal to identity's own address or to one of identity's rows, are noted, compared
    // without a trailing slash or case. Noted and not failed, since the repeat is worth seeing
    // and not worth blocking. Mail is not read: a mail address is two facts, the company's and
    // the person's own. Which fields and table are compared is stated on the type's row.
    name: "a page repeating the company's address is noted",
    rule: "R16",
    notes: true,
    run() {
      /** @param {string} u */
      const plain = (u) => u.trim().replace(/^<|>$/g, "").replace(/\/+$/, "").toLowerCase();
      for (const t of TYPES) {
        if (!t.restates) continue;
        const { when, of, fields, section, column, url } = t.restates;
        const file = TYPES.find((x) => x.type === of)?.file;
        const ofText = file ? read(`${EX}/${file}`) : null;
        if (ofText === null) continue;
        const ofFm = frontmatterOf(ofText);
        const own = fmScalar(ofFm, url);
        /** @type {Map<string, string>} */
        const urls = new Map(cellsOf(ofText, section, column).map((u) => [plain(u), `a row of its "## ${section}"`]));
        if (own) urls.set(plain(own), `its \`${url}\``);
        for (const { path, text } of pagesOf(t.type)) {
          const fm = frontmatterOf(text);
          if (fmScalar(fm, when.field) !== when.is) continue;
          for (const f of fields) {
            const value = fmScalar(fm, f);
            if (value !== null && value === fmScalar(ofFm, f))
              note(`${path}: \`${f}\` is "${value}", as ${of}'s is; ${of} holds it, and this page carries its own only where it differs`);
          }
          for (const u of cellsOf(text, section, column)) {
            const as = urls.get(plain(u));
            if (as) note(`${path}: "## ${section}" lists ${u}, which ${of} holds as ${as}; ${of} holds it, and this page carries its own only where it differs`);
          }
        }
      }
    },
  },
  {
    // A date that has passed is a fact about the calendar, not about the page, so it is noted and
    // never failed: a check that failed on it would turn a green default branch red overnight,
    // on a change nobody made. It is read at the date's own precision, so `2026` passes on the
    // first day of the next year and `2026-09` on the first of October. Which field is read is
    // stated on the type's row, as `labels` is, and a value in no date form is the date check's.
    name: "a date that expires is noted once it has passed",
    rule: "R16",
    notes: true,
    run() {
      for (const { type, expires } of TYPES) {
        if (!expires) continue;
        for (const { path, text } of pagesOf(type)) {
          const value = fmScalar(frontmatterOf(text), expires);
          if (value && DATE.test(value) && lastDayOf(value) < today)
            note(`${path}: \`${expires}\` is ${value}, which has passed; the page is restated, re-dated or deleted rather than left to age`);
        }
      }
    },
  },
  ]).map(within);
}

// Every check above, run against one tree: what failed, and what was not checked at all. A
// caller that wants them beside checks of its own takes `instanceChecks` instead and keeps one
// report. The list is the count, and it is directly above; a number written here went stale
// twice while every test stayed green, because nothing in a suite reads a comment.
//
// `skipped` names every type the supplied core carries no schema for. An instance sits on the
// release it vendored, so a core older than a type is the design working — but every check that
// reads that type's schema then asks an empty table and reports green over nothing. Naming it
// is what keeps a clean report from being read as more than it is, which is the contract the
// agent pass already ends on.
/**
 * @param {InstanceFiles} files
 * @param {{ core?: string, model?: string, packs?: PackRef[], today?: string }} [options]
 * @returns {{ failures: string[], findings: Finding[], skipped: string[], notes: string[] }}
 */
export function checkInstance(files, { core = "core", model = MODEL, packs = [], today = todayUtc() } = {}) {
  /** @type {string[]} */
  const failures = [];
  /** @type {Finding[]} */
  const findings = [];
  /** @type {string[]} */
  const notes = [];
  /** @param {string} message */
  const fail = (message) => failures.push(message);
  /** @param {Finding} record */
  const finding = (record) => findings.push(record);
  /** @param {string} message */
  const note = (message) => notes.push(message);
  const { types, schemaOf } = vocabularyOf({ core, packs });
  const skipped = types.filter((t) => !files.has(schemaOf(t.type))).map((t) => t.type);
  for (const check of instanceChecks({ files, core, model, fail, finding, note, today, packs })) check.run();
  return { failures, findings, skipped, notes };
}

// Where a name stands as plain text. A page that is the inside of another is held to it by a
// cell of the realized page's table that names, as text, what the inside writes: the realized
// type knows nothing of the inside, so no reference reaches the cell, and a rename that rewrites
// every reference leaves it. This says where such cells are, so a consumer rewrites them without
// knowing the rule. It reads the row key the check `a page that is the inside of another agrees
// with it` reads, from the parsed graph alone, and names no type, field, section or token. Where
// another inside of the same type realizes the same page and writes an entity of the same name,
// the cell is not given: the realized page then still names what that one writes.
/**
 * Each table cell a check holds to the name of the entity `id`, read from the `inside` row of
 * the types it is held to: the page that carries the cell, by its id and its path relative to
 * the model's folder, its section, its column and its row, counted from zero over the table's
 * body rows. Sorted by path, then row. A name and a cell are compared without backticks, as the
 * check compares them. Where an inside realizes two pages, which the check refuses and so holds
 * no cell to, the cells of both are given, since a rename must still reach them.
 * @param {InstanceGraph} graph
 * @param {TypeEntry[]} types        the types the instance is held to, `vocabularyOf(...).types`
 * @param {string} id
 * @returns {{ entity: string, path: string, section: string, column: string, row: number }[]}
 */
export function nameCellsOf(graph, types, id) {
  const byId = new Map(graph.entities.map((e) => [e.id, e]));
  const self = byId.get(id);
  const owner = self?.owner ? byId.get(self.owner) : undefined;
  if (!self || !owner) return [];
  const clean = (/** @type {string | undefined} */ c) => (c ?? "").replace(/`/g, "").trim();
  /** @type {{ entity: string, path: string, section: string, column: string, row: number }[]} */
  const cells = [];
  for (const t of types) {
    if (!t.inside || t.type !== owner.type) continue;
    const { section, entity, type, is, produces } = t.inside;
    const realizes = `${section}.${entity}`, writes = `${produces.in.section}.${produces.in.column}`;
    // The pages an inside realizes, by the edge its one row draws; the edges by which a page of
    // `produces.of` it owns writes an entity it owns; and whether one of them writes an entity of
    // a name. The entity asked about is the one written, never a namesake of another type: only
    // another inside of the realized page is compared by name.
    const realized = (/** @type {string} */ from) => new Set(graph.edges
      .filter((e) => e.from === from && e.via === realizes && clean(e.attrs[type]) === is).map((e) => e.to));
    const writesOf = (/** @type {string} */ from) => graph.edges.filter((e) =>
      e.via === writes && clean(e.attrs[produces.where.column]) === produces.where.is &&
      byId.get(e.from)?.type === produces.of && byId.get(e.from)?.owner === from && byId.get(e.to)?.owner === from);
    const written = (/** @type {string} */ from, /** @type {string} */ name) => writesOf(from).some((e) => byId.get(e.to)?.name === name);
    if (!writesOf(owner.id).some((e) => e.to === id)) continue;
    for (const to of realized(owner.id)) {
      const page = byId.get(to);
      const table = page?.sections.find((s) => s.heading === produces.section)?.table;
      if (!page || !table) continue;
      const shared = graph.entities.some((o) => o.id !== owner.id && o.type === owner.type && realized(o.id).has(to) && written(o.id, self.name));
      if (shared) continue;
      const at = table.columns.indexOf(produces.column);
      if (at < 0) continue;
      table.rows.forEach((r, row) => {
        if (clean(r[at]) === clean(self.name)) cells.push({ entity: page.id, path: page.path, section: produces.section, column: produces.column, row });
      });
    }
  }
  return cells.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.row - b.row));
}

// R18's other half, which a tree cannot see: an id on the default branch never changes. Handed
// the pages a range modified or renamed, each as it was at the base and as it is at the head, it
// fails every one whose id differs. A page with no id at the base is gaining its first, which is
// the backfill; one with none at the head is the tree check's to report. `base` is what the
// message calls the state before the change: a branch name, or a commit as git abbreviates one.
/**
 * @param {PageChange[]} changes
 * @param {string} base
 * @returns {string[]}
 */
export function idChangesOf(changes, base) {
  /** @type {string[]} */
  const out = [];
  for (const { before, after, beforeText, afterText } of changes) {
    const was = idOf(beforeText), is = idOf(afterText);
    if (was === null || is === null || was === is) continue;
    const then = before === after ? "" : ` (then ${before})`;
    out.push(`${after}: \`id\` is "${is}", and before this change (${base}) this entity${then} carried "${was}"; an id never changes once it is on the default branch (R18)`);
  }
  return out;
}

// Text as git gives it, with `\n` line ends whatever the checkout wrote, so a comparison between
// two commits compares what they say and not how a platform ended their lines.
/** @param {string} text @returns {string} */
const unix = (text) => text.replace(/\r\n/g, "\n");

// Text as a page kept as written is compared: git's line ends, no whitespace at a line's end and
// one newline at the end of the file. None of these changes what a page says, and an editor or a
// formatter changes each of them without being asked.
/** @param {string} text @returns {string} */
const plainText = (text) => unix(text).split("\n").map((l) => l.trimEnd()).join("\n").replace(/\n*$/, "\n");

// The frontmatter as each key and the lines that state it: a key at the left margin and every
// line under it that is not another key, which covers each shape `fieldValues` reads. A field
// that is not a reference is compared as text, so a value rewritten in another YAML shape is a
// change, which on a page kept as written it is. A field the schema declares a reference is, where
// its text differs, compared by the names it parses to: a flow list read as a block list, or a name
// quoted, names the same entities, and is not a rewrite of the call.
/** @param {string} text @returns {Map<string, string>} */
function fieldBlocksOf(text) {
  /** @type {Map<string, string>} */
  const out = new Map();
  /** @type {string | null} */
  let key = null;
  for (const line of frontmatterOf(text).split("\n")) {
    const m = line.match(/^([A-Za-z0-9_-]+):/);
    if (m) {
      key = m[1];
      out.set(key, line.trimEnd());
    } else if (key !== null) out.set(key, `${out.get(key)}\n${line.trimEnd()}`);
  }
  return out;
}

// The page below its frontmatter.
/** @param {string} text @returns {string} */
const bodyOf = (text) => text.replace(/^---\n[\s\S]*?\n---(?:\n|$)/, "");

// The full stops inside a sentence that do not end it: an abbreviation with a stop after each
// letter, as "e.g." and "i.e." are, and the short forms a dated sentence meets, the months among
// them. Read only to tell one sentence from two; the list is the common ones, and a rarer one
// reads as a sentence ending, which a writer answers by spelling it out. A single capital and
// "No" are left out: "plan B." and "the answer was No." end sentences far more often in a closing
// line than an initial or a numero sits inside one.
const ABBREVIATION = /\b(?:[A-Za-z]\.){2,}|\b(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|etc|vs|cf|ca|approx|Mr|Mrs|Ms|Dr|St|Inc|Ltd|Co|Corp)\./g;

// What `after` does to `before` at the end of the section `closing`: "same" where it changes
// nothing, "dated" where it adds one dated sentence there and changes nothing else, "added" where
// it adds something else there and changes nothing else, and "rewritten" otherwise. Every other
// section must be the same, in the same order, and the closing one the same up to where
// `before`'s ends. A sentence is dated when it carries a four-digit year, and it is one when no
// full stop other than an abbreviation's falls inside it.
/** @param {string} before @param {string} after @param {string} closing @returns {"same" | "dated" | "added" | "rewritten"} */
function closingChangeOf(before, after, closing) {
  if (before === after) return "same";
  const was = sectionsOf(before), is = sectionsOf(after);
  if ([...was.keys()].join("\n") !== [...is.keys()].join("\n") || !was.has(closing)) return "rewritten";
  for (const [key, text] of was) if (key !== closing && is.get(key) !== text) return "rewritten";
  const a = /** @type {string} */ (was.get(closing)).trimEnd(), b = /** @type {string} */ (is.get(closing)).trimEnd();
  if (!b.startsWith(a)) return "rewritten";
  const added = b.slice(a.length).replace(/\s+/g, " ").trim();
  if (!added) return "same";
  const inside = added.replace(ABBREVIATION, (m) => m.replace(/\./g, ""));
  return /\b\d{4}\b/.test(added) && /[.!?]$/.test(added) && !/[.!?]\s/.test(inside) ? "dated" : "added";
}

// The page's sections put back together, `sectionsOf` undone: what a comparison reads once a
// section both sides agree to set aside is taken out of each.
/** @param {Map<string, string>} sections @returns {string} */
const joinSections = (sections) => [...sections].map(([key, text]) => (key === "" ? text : `## ${key}\n${text}`)).join("\n");

/**
 * A name a page carries as a reference: the type it names, and the owner that scopes it where
 * one is written.
 * @typedef {{ type: string, name: string, owner: string | null }} NamedRef
 */
/**
 * What a schema declares a reference: each frontmatter field and the type it names, and each
 * column of a section's table with what it names, by its own type or by the type another column
 * of the row holds, within the owner a third holds.
 * @typedef {{ fields: Map<string, string>, columns: { section: string, column: string, form: string, target: string | null, by: string | null, in: string | null }[] }} DeclaredRefs
 */

// The references a schema declares, read off its own tables: a frontmatter field typed `ref`,
// `ref?` or an array of either, and a column typed so or `ref → by <column>`. Read here so that
// what a page kept as written names is the schema's to say, and no field is named in this file
// but the `## References` columns every schema declares alike, which `urlsFollow` reads.
/** @param {string} schema @returns {DeclaredRefs} */
function referencesOf(schema) {
  const sections = sectionsOf(unix(schema));
  /** @param {string | undefined} cell */
  const clean = (cell) => (cell ?? "").replace(/`/g, "").trim();
  /** @type {Map<string, string>} */
  const fields = new Map();
  for (const r of tableOf((sections.get("Frontmatter") ?? "").trim())?.rows ?? []) {
    const declared = declarationOf(clean(r[2]));
    if (declared?.target && declared.form !== "qualifier") fields.set(clean(r[0]), declared.target);
  }
  /** @type {DeclaredRefs["columns"]} */
  const columns = [];
  for (const b of blocksOf(sections.get("Sections") ?? ""))
    if (b.section && b.table)
      for (const r of b.table.rows) {
        const declared = declarationOf(clean(r[2]));
        if (declared) columns.push({ section: b.section, column: clean(r[0]), form: declared.form, target: declared.target,
                                     by: "by" in declared ? declared.by ?? null : null, in: "in" in declared ? declared.in ?? null : null });
      }
  return { fields, columns };
}

// Every page of a tree with the name it carries, its id and, for an owned type, its owner's name:
// what a name a page kept as written carries is resolved against, at the base of a range and at
// its head. The owner is the page of the folder the type's File Location gives it (R6).
/**
 * @param {Map<string, string | Uint8Array>} tree
 * @param {string} model
 * @param {TypeEntry[]} types
 * @returns {{ type: string, name: string | null, id: string | null, owner: string | null }[]}
 */
function namesIn(tree, model, types) {
  /** @param {string | Uint8Array | undefined} text */
  const h1 = (text) => (typeof text === "string" ? bodyOf(unix(text)).match(/^#\s+(.+?)\s*$/m)?.[1] ?? null : null);
  /** @type {{ type: string, name: string | null, id: string | null, owner: string | null }[]} */
  const out = [];
  for (const [path, text] of tree) {
    if (typeof text !== "string" || !path.endsWith(".md")) continue;
    const type = typeOfPath(path, model, types);
    if (!type) continue;
    const entry = types.find((t) => t.type === type);
    let owner = null;
    if (entry?.owner && entry.folder) {
      const at = entry.folder.split("/").findIndex((seg) => /^<.+>$/.test(seg));
      const parts = path.slice(model.length + 1).split("/");
      if (at >= 0) owner = h1(tree.get(`${model}/${parts.slice(0, at + 1).join("/")}/${parts[at]}.md`));
    }
    out.push({ type, name: h1(text), id: idOf(unix(text)), owner });
  }
  return out;
}

// A page of a type kept as written (a decision) changes one field and nothing else, between the
// base of a range and its head: every other frontmatter key and the body compare equal, after an
// `id` added where the base had none, which is R18's backfill, and after whitespace at a line's
// end and the file's final newline, which say nothing. The change that moves the field may add
// one dated sentence at the end of the section the type's row names, the schema's own rule for a
// call dropped with nothing to replace it. A page of the type deleted in the range fails too.
//
// One more change is lawful, because without it an entity the page names could never be renamed
// or deleted: R4 fails the stale name and this check refused its repair. A name the page carries
// in a field or a table column its schema declares a reference follows the entity it names. It
// may become the entity's new name where, at the head, no entity carries the old name and the
// one the new name resolves to carries the id the old one resolved to at the base; and it may
// leave, its row with it, where the entity it named no longer exists at the head: no entity
// carries the old name, and no page carries the id it resolved to at the base. Nothing else in the
// field or the row moves with it. `schemaOf` gives a type's schema, and `treeOf` the model at the
// base or the head, read only when a declared reference changed.
//
// And one more, for the same reason: a `## References` row points at a document the page rests
// on, and the row draws no edge, so a document that moved, or an address written wrong on the
// day, left the page pointing at nothing with no lawful repair. The `URL` of a row follows the
// document it points at: it may change where the row's `What`, every other row and the text
// around the table stay as they were. The section and its columns are what every schema declares
// them to be, written exactly so, which is why they are named here and read from no schema.
//
// Handed the pages `changedPagesOf` and `deletedPagesOf` read, the schemas and the two trees;
// pure, as `idChangesOf` is. `types` is the vocabulary the instance takes, so a pack's page is
// known.
/**
 * @param {PageChange[]} changes
 * @param {DeletedPage[]} deleted
 * @param {string} base
 * @param {{ model?: string, types?: TypeEntry[], schemaOf?: (type: string) => string | null | undefined, treeOf?: (side: "base" | "head") => Map<string, string | Uint8Array> }} [options]
 * @returns {string[]}
 */
export function keptChangesOf(changes, deleted, base, { model = MODEL, types = TYPES, schemaOf = () => null, treeOf = () => new Map() } = {}) {
  /** @param {string} path */
  const keptOf = (path) => {
    const type = typeOfPath(path, model, types);
    return types.find((t) => t.type === type && t.kept) ?? null;
  };
  /** @type {{ base?: ReturnType<typeof namesIn>, head?: ReturnType<typeof namesIn> }} */
  const named = {};
  /** @param {"base" | "head"} side */
  const namesAt = (side) => (named[side] ??= namesIn(treeOf(side), model, types));
  /** @param {"base" | "head"} side @param {NamedRef} ref */
  const carriers = (side, ref) => namesAt(side).filter((e) => e.type === ref.type && e.name === ref.name && (!ref.owner || e.owner === ref.owner));
  // Whether `is` is `was` with each item whose name no entity carries at the head either replaced
  // in its place by an item `alike` it whose name resolves at the head to the entity the old one
  // resolved to at the base, or gone where that entity no longer exists at the head, and with
  // nothing else changed. An entity is the same entity where its id is: one renamed keeps its id
  // under a new name, so a name dropped while some page at the head still carries the id it
  // resolved to at the base names an entity that still exists, and stays.
  /**
   * @template T
   * @param {T[]} was @param {T[]} is
   * @param {(item: T) => NamedRef | null} refOf
   * @param {(a: T, b: T) => boolean} alike
   */
  const follows = (was, is, refOf, alike) => {
    /** @param {unknown} x */
    const key = (x) => JSON.stringify(x);
    const kept = new Set(is.map(key)), had = new Set(was.map(key));
    const fresh = is.filter((x) => !had.has(key(x)));
    /** @type {Set<T>} */
    const used = new Set();
    /** @type {T[]} */
    const expected = [];
    for (const w of was) {
      const ref = kept.has(key(w)) ? null : refOf(w);
      if (!ref || carriers("head", ref).length) {
        expected.push(w);
        continue;
      }
      const ids = new Set(carriers("base", ref).map((e) => e.id).filter(Boolean));
      const now = fresh.find((x) => {
        const to = !used.has(x) && alike(w, x) ? refOf(x) : null;
        return to !== null && carriers("head", to).some((e) => e.id && ids.has(e.id));
      });
      if (now !== undefined) {
        used.add(now);
        expected.push(now);
      } else if (namesAt("head").some((e) => e.id && ids.has(e.id))) expected.push(w);
    }
    return key(expected) === key(is);
  };
  // A section's text with its first table taken out, the one `tableOf` reads: what the two
  // helpers below hold the same while the table's rows move. A second pipe block, which `tableOf`
  // does not read, stays in and so counts as text.
  /** @param {string | undefined} text */
  const around = (text) => {
    const lines = (text ?? "").split("\n");
    const start = lines.findIndex((l) => l.trim().startsWith("|"));
    let end = start;
    while (start >= 0 && end < lines.length && lines[end].trim().startsWith("|")) end++;
    return (start < 0 ? lines : [...lines.slice(0, start), ...lines.slice(end)]).join("\n").trim();
  };
  // Whether a section's table changed only by names following their entities: the same columns,
  // the same text around the table, and rows that `follows` accepts, each read by the column that
  // draws its edge. A section gone at the head is a table with no rows.
  /** @param {string} was @param {string | undefined} is @param {DeclaredRefs["columns"]} columns */
  const rowsFollow = (was, is, columns) => {
    const t0 = tableOf(was), t1 = is === undefined ? null : tableOf(is);
    if (!t0 || around(was) !== around(is) || (t1 && JSON.stringify(t1.columns) !== JSON.stringify(t0.columns))) return false;
    const draws = columns.find((c) => c.form !== "qualifier") ?? columns[0];
    const at = t0.columns.indexOf(draws.column), byAt = draws.by ? t0.columns.indexOf(draws.by) : -1, inAt = draws.in ? t0.columns.indexOf(draws.in) : -1;
    if (at < 0) return false;
    /** @param {string | undefined} c */
    const clean = (c) => (c ?? "").replace(/`/g, "").trim();
    /** @param {string[]} row @returns {NamedRef | null} */
    const refOf = (row) => {
      const type = draws.by ? clean(row[byAt]) : draws.target;
      return clean(row[at]) && type ? { type, name: clean(row[at]), owner: inAt >= 0 ? clean(row[inAt]) || null : null } : null;
    };
    /** @param {string[]} a @param {string[]} b */
    const alike = (a, b) => a.length === b.length && a.every((c, i) => i === at || i === inAt || c === b[i]);
    return follows(t0.rows, t1?.rows ?? [], refOf, alike);
  };
  // Whether a References table changed only by its URLs following their documents: the same
  // columns, the same text around the table, the same rows in the same order, and in each row
  // the same cells but `URL`, as many as before. Cells are compared as the parser reads them, so
  // a table re-aligned with spaces is not a rewrite, as it is not for `rowsFollow`.
  /** @param {string} was @param {string | undefined} is */
  const urlsFollow = (was, is) => {
    const t0 = tableOf(was), t1 = is === undefined ? null : tableOf(is);
    if (!t0 || !t1 || around(was) !== around(is) || JSON.stringify(t1.columns) !== JSON.stringify(t0.columns)) return false;
    const at = t0.columns.indexOf("URL");
    return at >= 0 && t0.rows.length === t1.rows.length && t0.rows.every((r, i) => r.length === t1.rows[i].length && r.every((c, j) => j === at || c === t1.rows[i][j]));
  };
  /** @type {string[]} */
  const out = [];
  for (const { before, after, beforeText, afterText } of changes) {
    const entry = keptOf(after) ?? keptOf(before);
    if (!entry?.kept) continue;
    const { moves, closing } = entry.kept;
    const plain0 = plainText(beforeText), plain1 = plainText(afterText);
    const was = fieldBlocksOf(plain0), is = fieldBlocksOf(plain1);
    if (!was.has("id")) is.delete("id");
    const moved = was.get(moves) !== is.get(moves);
    /** @type {DeclaredRefs | null} */
    let declared = null;
    const refs = () => (declared ??= referencesOf(schemaOf(entry.type) ?? ""));
    for (const key of new Set([...was.keys(), ...is.keys()])) {
      if (key === moves || was.get(key) === is.get(key)) continue;
      // A declared reference is compared by its values, not its text: see `fieldBlocksOf`.
      const target = refs().fields.get(key);
      if (target && follows(fieldValues(frontmatterOf(plain0), key), fieldValues(frontmatterOf(plain1), key), (v) => ({ type: target, name: v, owner: null }), () => true)) continue;
      out.push(`${after}: \`${key}\` changed since ${base}; a ${entry.type} is kept as written, and \`${moves}\` is the one field that moves (R16)`);
    }
    const body0 = sectionsOf(bodyOf(plain0)), body1 = sectionsOf(bodyOf(plain1));
    for (const [section, text] of body0) {
      if (text === body1.get(section)) continue;
      const columns = refs().columns.filter((c) => c.section === section);
      if ((columns.length && rowsFollow(text, body1.get(section), columns)) || (section === "References" && urlsFollow(text, body1.get(section)))) {
        body0.delete(section);
        body1.delete(section);
      }
    }
    const how = closingChangeOf(joinSections(body0), joinSections(body1), closing);
    if (how === "rewritten")
      out.push(`${after}: its text changed since ${base}; a ${entry.type} is kept as written, and only the change that moves \`${moves}\` may add one dated sentence at the end of "## ${closing}" (R16)`);
    else if ((how === "dated" || how === "added") && !moved)
      out.push(`${after}: this change adds to the end of "## ${closing}" and leaves \`${moves}\` as it was; a ${entry.type} is kept as written, and only the change that moves \`${moves}\` may add one dated sentence there (R16)`);
    else if (how === "added")
      out.push(`${after}: what this change adds at the end of "## ${closing}" is not one sentence carrying a year; a ${entry.type} is kept as written, and the change that moves \`${moves}\` adds one dated sentence there and nothing else (R16)`);
  }
  for (const { before } of deleted) {
    const entry = keptOf(before);
    if (entry?.kept)
      out.push(`${before}: deleted in this change; a ${entry.type} is kept for as long as the company exists, and one that no longer holds says so in \`${entry.kept.moves}\` (R16)`);
  }
  return out;
}

// The labels a page carries where its type's row says, each with what it labels: a table row's
// other cells, or a heading's title and the text under it, whitespace collapsed so a reflowed
// line reads the same. A heading with no label, and a label written twice, are the label check's
// findings; here the first is left out and the second keeps its first text.
/**
 * @param {string} text
 * @param {{ section: string, column?: string, heading?: boolean }} labels
 * @returns {Map<string, string>}
 */
export function labelsOf(text, labels) {
  /** @type {Map<string, string>} */
  const out = new Map();
  const body = sectionsOf(text).get(labels.section);
  if (body === undefined) return out;
  /** @param {string} s */
  const flat = (s) => s.replace(/\s+/g, " ").trim();
  if (labels.column) {
    const table = tableOf(body);
    const at = table ? table.columns.indexOf(labels.column) : -1;
    if (!table || at < 0) return out;
    for (const row of table.rows) {
      const label = (row[at] ?? "").trim();
      if (label && !out.has(label)) out.set(label, flat(row.filter((_, i) => i !== at).join(" | ")));
    }
    return out;
  }
  /** @type {string | null} */
  let label = null;
  /** @type {string[]} */
  let lines = [];
  const close = () => {
    if (label !== null && !out.has(label)) out.set(label, flat(lines.join("\n")));
  };
  for (const line of body.split("\n")) {
    if (line.startsWith("### ")) {
      close();
      const m = line.slice(4).trim().match(/^([^:]+):\s+(\S.*)$/);
      label = m ? m[1] : null;
      lines = m ? [m[2]] : [];
    } else if (label !== null) lines.push(line);
  }
  close();
  return out;
}

// A label is what a test or a code comment cites an invariant or a scenario by from outside the
// model, so it stays with its item and is never used again. Between the base of a range and its
// head, a page fails where a label new at the head carries the text of a base item whose label is
// gone (a relabel) or a base item whose label now carries something else (a move, the
// renumbering an insert makes), where a label kept carries the text another label carried at
// the base (a swap or a longer rotation), and where a label new at the head was carried by the
// page at any earlier commit (reuse), read through `historyOf`. A label kept with its text
// changed passes: that is the rewording the schema allows, and whether a reworded rule is still
// the same rule is a judgment no comparison makes. Pure, as `idChangesOf` is; the history is
// handed in.
/**
 * @param {PageChange[]} changes
 * @param {string} base
 * @param {{ model?: string, types?: TypeEntry[], historyOf?: (change: PageChange) => string[] }} [options]
 * @returns {string[]}
 */
export function labelChangesOf(changes, base, { model = MODEL, types = TYPES, historyOf = () => [] } = {}) {
  /** @type {string[]} */
  const out = [];
  for (const change of changes) {
    const type = typeOfPath(change.after, model, types);
    const { after } = change;
    for (const labels of labelPlacesOf(types.find((t) => t.type === type)?.labels)) {
      const was = labelsOf(unix(change.beforeText), labels), is = labelsOf(unix(change.afterText), labels);
      const added = [...is.keys()].filter((l) => !was.has(l));
      const gone = [...was.keys()].filter((l) => !is.has(l));
      const kept = [...is.keys()].filter((l) => was.has(l));
      // A label the page carried before is said as the reuse, the more specific of the two, even
      // where it also carries a gone label's text: one label, one finding. The history is read only
      // where a label is new.
      const earlier = new Set(added.length ? historyOf(change).flatMap((text) => [...labelsOf(unix(text), labels).keys()]) : []);
      for (const l of added) {
        const from = earlier.has(l) ? undefined : gone.find((g) => is.get(l) && was.get(g) === is.get(l));
        if (from) {
          out.push(`${after}: "${l}" under ## ${labels.section} carries what "${from}" carried at ${base}, and "${from}" is gone; a label stays with its item, and a new item takes a new label (R16)`);
          continue;
        }
        // A kept label that carried this text at the base and carries other text now gave its item
        // to the new label: the renumbering an insert in the middle of numbered labels makes. A
        // kept label whose text is unchanged is not read, so a second item worded like one that
        // stays is no move.
        const moved = earlier.has(l) ? undefined : kept.find((k) => is.get(l) && was.get(k) === is.get(l) && is.get(k) !== was.get(k));
        if (moved)
          out.push(`${after}: "${l}" under ## ${labels.section} carries what "${moved}" carried at ${base}, and "${moved}" now carries something else; a label stays with its item, and a new item takes a new label (R16)`);
      }
      // A kept label whose text at the head is what another base label carried took that one's item,
      // whatever the length of the cycle: two that trade texts are said once, as a swap, and a
      // label in a longer rotation is named with the label whose item it took.
      /** @type {Map<string, string>} */
      const took = new Map();
      for (const a of kept) {
        const text = is.get(a);
        const from = text && text !== was.get(a) ? [...was.keys()].find((b) => b !== a && was.get(b) === text) : undefined;
        if (from) took.set(a, from);
      }
      for (const [a, b] of took)
        if (took.get(b) === a) {
          if (a < b) out.push(`${after}: "${a}" and "${b}" under ## ${labels.section} swapped what they carry since ${base}; a label stays with its item (R16)`);
        } else out.push(`${after}: "${a}" under ## ${labels.section} carries what "${b}" carried at ${base}; a label stays with its item (R16)`);
      for (const l of added)
        if (earlier.has(l))
          out.push(`${after}: "${l}" under ## ${labels.section} was carried by this page before and removed; a removed item's label is not used again (R16)`);
    }
  }
  return out;
}
