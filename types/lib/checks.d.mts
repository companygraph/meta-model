import { enumTokensOf, IMAGE_FILE } from "./instance.mjs";
export { enumTokensOf, IMAGE_FILE };
export type InstanceFiles = import("./instance.mjs").InstanceFiles;
export type InstanceGraph = import("./instance.mjs").InstanceGraph;
export type PageChange = import("./history.mjs").PageChange;
export type DeletedPage = import("./history.mjs").DeletedPage;
export type LabelPlace = {
    section: string;
    column?: string;
    heading?: boolean;
};
export type TypeEntry = {
    type: string;
    folder?: string;
    file?: string;
    owner?: string;
    owns?: string[];
    noun?: string;
    filename?: {
        year: string;
        rest: string;
    };
    /**
     * Where a page carries labels cited from outside the model: one place, or several, whose labels share the page and so are unique across all of them.
     */
    labels?: LabelPlace | LabelPlace[];
    /**
     * A reference column written on one side only: no two entities of the type each name the other in it.
     */
    oneSided?: {
        section: string;
        column: string;
    };
    /**
     * A reference column of the `section` table that never names the page it is on: a system does not connect to itself.
     */
    notSelf?: {
        section: string;
        column: string;
    };
    /**
     * A field written only on a page that leaves `unless` empty: `vendor` yields to `processor`, since the processor's page says who makes the system.
     */
    yields?: {
        field: string;
        unless: string;
    };
    /**
     * A table whose every row fills exactly one of `columns`.
     */
    oneOf?: {
        section: string;
        columns: string[];
    };
    /**
     * A reference field, or a reference column of a section's table, whose target carries this value in its own `kind`.
     */
    refKind?: {
        field: string;
        kind: string;
    } | {
        section: string;
        column: string;
        kind: string;
    };
    /**
     * A field naming entities of the page's own type, `ref → <type>` or `array of ref → <type>`, whose chain from any page never returns to a page already on it, or several such fields, each its own chain; an edge the type's `within` does not admit is that check's and is not followed.
     */
    acyclic?: string | string[];
    /**
     * A field naming an entity of the page's own type that is one level deep: the entity named carries the field empty, so a copy is never a copy of a copy.
     */
    flat?: string;
    /**
     * A field naming entities of the page's own type, each of which carries in the enum field `by` a token at the page's own place in its schema's list or after it, the list read from the top down. A value off the list is R8's, and a name that resolves to nothing R4's, and neither is compared.
     */
    descends?: {
        field: string;
        by: string;
    };
    /**
     * A table whose labels each begin with a label of the `from` table's column and go on with one lowercase letter: an extension `2a` branches from step `2`. A label that is no token is the label check's and is not read here.
     */
    branches?: {
        section: string;
        column: string;
        from: {
            section: string;
            column: string;
        };
    };
    /**
     * The path the pages of one owner draw along the `column` of their `section` table, each page's `via` entity carrying in its enum field `by` a token that makes the page a start (`starts`) or an end (`ends`), with the fields an end never carries (`closed`) and the field that waits for every page leading in (`join`), and holds three norms with it: an owner with pages has a start and an end, every page lies on a path from a start to an end, and nothing leads to a start and nothing out of an end; a break is told where it is, a page that reaches no end only where every page it reaches reaches it back and one no start reaches only where it reaches every page leading to it; a `via` naming nothing, a token off its list and a row naming no page of the owner are R4's, R8's and R5's findings, and the owner's path waits on them. The tokens in `alone` each make at most one page of an owner, as a flow has one plain start.
     */
    path?: {
        section: string;
        column: string;
        via: string;
        by: string;
        starts: string[];
        ends: string[];
        closed: string[];
        join: string;
        alone?: string[];
    };
    /**
     * How a page's `section` table splits its path: the page writes its `question` field and each row answers it in `column`, one answer to a row, or writes its `split` field and every row is taken, never both and never neither where the table has more than one row, and either only where the table names more than one page, each in one row; a table off the schema's header is the column check's and is not read.
     */
    splits?: {
        section: string;
        column: string;
        question: string;
        split: string;
    };
    /**
     * The places, fields written with a value or sections holding a row, that stand only on a page whose `via` entity carries in its enum field `by` a token among `in`, and the tokens in `always` whose pages carry at least one of them; a `via` naming nothing and a token off its list are R4's and R8's findings, and the page waits on them, and a section holding a table off the schema's header is the column check's and leaves `always` unjudged on the page.
     */
    standsOn?: {
        places: ({
            field: string;
        } | {
            section: string;
        })[];
        via: string;
        by: string;
        in: string[];
        always?: string[];
    }[];
    /**
     * A field that says something of other places, fields written with a value or sections holding a row, and so is written only on a page where at least one of them stands: a step names its message only where it sends or receives one; a section holding a table off the schema's header is the column check's and leaves the field unjudged on the page.
     */
    about?: {
        field: string;
        places: ({
            field: string;
        } | {
            section: string;
        })[];
    }[];
    /**
     * On an owned type, the messages a page sends, one to a row of its `section` table naming in `type` the page's own type or its owner's, in `entity` a page or an owner, and in `owner` the owner of a page: each goes to an owner other than the page's own and lands on a page whose `via` entity carries in its enum field `by` a token among `lands`, and every page carrying such a token is named by a row or writes `or`; a row that resolves to nothing is R4's or R8's and counts only as naming every page whose name is its `entity` and, where its `owner` resolves, every page of that owner, a page whose token cannot be read is not judged for where a message lands, and a table off the schema's header is the column check's and leaves every page unjudged for who sends to it.
     */
    sends?: {
        section: string;
        type: string;
        entity: string;
        owner: string;
        via: string;
        by: string;
        lands: string[];
        or: string;
    };
    /**
     * A section whose table holds one row at most; a table off the schema's header is the column check's and is not read.
     */
    single?: string;
    /**
     * What a page that is the inside of an entity of type `is`, named by the one row of its `section` table in `entity` with its owner in `owner`, owes it: each owned page of `lanes.of` whose `lanes.field` names an entity of the type that field declares finds it in one of the realized entity's `among` fields, each value of its `each` field is such a page's `lanes.field`, and each cell of its `produces.section` table's `produces.column` is named in `produces.in` by a page of `produces.of` on a row whose `where.column` is `where.is`; a section with more than one row is `single`'s, a row that does not resolve R4's or R8's, a row of another type no claim, a lane that names nothing of that type a name held to nothing, and a page that owns no page of `lanes.of` or none of `produces.of` held to no lane or no deliverable, its inside not written yet.
     */
    inside?: {
        section: string;
        type: string;
        entity: string;
        owner: string;
        is: string;
        lanes: {
            of: string;
            field: string;
            among: string[];
            each: string;
        };
        produces: {
            section: string;
            column: string;
            of: string;
            in: {
                section: string;
                column: string;
            };
            where: {
                column: string;
                is: string;
            };
        };
    };
    /**
     * Where every entity is named by one page of the type at most: in a list field (`field`), or in the `column` of the `section` table, a reference column; with `where`, only rows whose `where.column` cell holds `where.is` count, so one system holds a concept as master while any number read it; with `when`, only pages whose field `via` names an entity carrying `field` with the value `is` count; with `until`, a page whose date field of that name has passed, read as R9 reads an `end`, is not counted.
     */
    once?: ({
        field: string;
        when?: {
            via: string;
            field: string;
            is: string;
        };
        until?: string;
    } | {
        section: string;
        column: string;
        where?: {
            column: string;
            is: string;
        };
        when?: {
            via: string;
            field: string;
            is: string;
        };
        until?: string;
    })[];
    /**
     * A field that is written only on a page satisfying `when`, and names only an entity that does: the field `via` names an entity carrying `field` with the value `is`; with `until`, a page whose date field of that name has not passed names no entity whose date there has passed, and one whose date has passed is held to `when` all the same.
     */
    within?: {
        field: string;
        when: {
            via: string;
            field: string;
            is: string;
        };
        until?: string;
    };
    /**
     * A field naming an entity of the page's own type whose `via` entity carries `carries: is`, written only on a page whose own `via` entity carries it too; a blank `carries` is not `is`. A page `within` refuses on the same field, and a value R4 or R8 refuses, is that check's and is not read again.
     */
    inherits?: {
        field: string;
        via: string;
        carries: string;
        is: string;
    };
    /**
     * Table rows whose `column` entity carries `field: is`, on a row whose `when.column` holds one of `when.in`, or on every row of a page whose `when.via` entity carries `when.field: is`.
     */
    carries?: {
        section: string;
        column: string;
        field: string;
        is: string;
        when: {
            column: string;
            in: string[];
        } | {
            via: string;
            field: string;
            is: string;
        };
    }[];
    /**
     * A `section` table each of whose `columns` names an entity the page's `in` table names in its column, carrying `field: is`, and whose rows name each combination once. A cell or an entity another check refuses, naming nothing or carrying no declared token, is that check's finding.
     */
    among?: {
        section: string;
        in: {
            section: string;
            column: string;
        };
        columns: {
            column: string;
            field: string;
            is: string;
        }[];
    };
    /**
     * A page that names a level in `field` shows what the level's `by` asks: with `satisfies`, at least one row in the `section` table; with `verifies`, at least one row whose `column` is `verifies`. A page naming `field` has the section `says`, and a page with `says` or `section` names `field`. A `field` naming nothing, a `by` missing or off its tokens and a `column` cell off its tokens are other checks' findings, and the page waits on them for its evidence; the `says` section is required all the same.
     */
    evidenced?: {
        field: string;
        by: string;
        section: string;
        column: string;
        says: string;
    };
    /**
     * A table that names an entity carrying `field: is` in `column` names one carrying `field: needs` too; with `when`, only on a page whose `when.via` entity carries `when.field: is`. A row whose entity cannot be judged, a cell naming nothing or an entity whose field is missing or off its tokens, is another check's finding, and the page waits on it.
     */
    beside?: {
        section: string;
        column: string;
        field: string;
        is: string;
        needs: string;
        when?: {
            via: string;
            field: string;
            is: string;
        };
    };
    /**
     * A table in which at most one distinct `by` entity holds `value` in `column`, so one entity on several rows holding it counts once.
     */
    atMostOne?: {
        section: string;
        column: string;
        value: string;
        by: string;
    };
    /**
     * A table whose rows sharing a value in `by` carry one value in `column`, an enum column: a value outside its tokens is R8's, and a blank one the required-column check's, and neither is compared.
     */
    samePer?: {
        section: string;
        by: string;
        column: string;
    };
    /**
     * An entity named by at least `least` entities of the type `by`, in their `field` or, with `section` and `column`, in that column of that section's table, a page once however many rows, unless the instance holds fewer than `least` of them; where the type is owned, only the `by` pages under the same owner count and an owner with fewer than `least` of them holds its entities to nothing, as does one gathered in a column where a `by` page holds a table off the schema's header, the column check's, or a row naming no entity of the type under it, R4's.
     */
    gathers?: {
        by: string;
        field: string;
        least: number;
    } | {
        by: string;
        section: string;
        column: string;
        least: number;
    };
    /**
     * An entity whose table `section` names more than one distinct entity, has no rows, or is named by an entity of the type `by` in its `field`.
     */
    binds?: {
        section: string;
        by: string;
        field: string;
    };
    /**
     * A list field naming entities of the page's own type, each of which shares at least one value with the page in one of the list fields `shares`: a control holds another's gap only toward a risk or a rule both answer to. A name that is the page's own fails, since nothing holds its own gap; one that resolves to nothing is R4's and is not read.
     */
    compensated?: {
        field: string;
        shares: string[];
    };
    /**
     * The entities another names in `field` all carry one value in `status`, and not the value most entities outside them carry.
     */
    replaced?: {
        field: string;
        status: string;
    };
    /**
     * What a page whose `when.field` is `when.is` claims: each entity its `field` names lists in its own `requires` what the page's `section` table names in `column`, and one it does not name is noted as a gap.
     */
    claims?: {
        when: {
            field: string;
            is: string;
        };
        field: string;
        requires: string;
        section: string;
        column: string;
    };
    /**
     * What a page whose `when.field` is `when.is` repeats of the singular type `of`: each of `fields` equal to its, and each URL of the `section` table's `column` equal to its `url` or one of its own rows, is noted.
     */
    restates?: {
        when: {
            field: string;
            is: string;
        };
        of: string;
        fields: string[];
        section: string;
        column: string;
        url: string;
    };
    /**
     * A page kept as written once it is on the default branch: the field `moves` is the one that changes, the change that moves it may add one dated sentence at the end of the section `closing`, and the page is never deleted.
     */
    kept?: {
        moves: string;
        closing: string;
    };
    /**
     * A date field whose passing is noted: once the period it names has ended, the page is reported without failing.
     */
    expires?: string;
};
export type PipeTable = {
    columns: string[];
    rows: string[][];
};
export type Block = {
    section: string | null;
    grouped: string | null;
    table: PipeTable | null;
};
export type ImageInfo = {
    format: "png" | "jpeg";
    width: number;
    height: number;
};
export type Check = {
    name: string;
    rule: string;
    notes?: true;
    run: () => void;
};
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
 * One check: what it holds, the rule it enforces, and the run that reports through `fail`, or
 * through `note` alone where `notes` is set, so a caller listing the checks can say which never fail.
 * @typedef {object} Check
 * @property {string} name
 * @property {string} rule
 * @property {true} [notes]
 * @property {() => void} run
 */
/** @type {TypeEntry[]} */
export declare const TYPES: TypeEntry[];
export declare const SINGULAR: (TypeEntry & {
    file: string;
})[];
export declare const PLURAL: (TypeEntry & {
    folder: string;
})[];
/** @type {{ [name: string]: TypeEntry[] }} */
export declare const PACKS: {
    [name: string]: TypeEntry[];
};
export type VocabularyEntry = TypeEntry & {
    unit: string;
    dir: string;
};
export type PackRef = {
    name: string;
    dir: string;
    types?: TypeEntry[];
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
/**
 * @param {{ core?: string, packs?: PackRef[] }} [options]
 * @returns {{ types: VocabularyEntry[], schemaOf: (type: string) => string }}
 */
export declare function vocabularyOf({ core, packs }?: {
    core?: string;
    packs?: PackRef[];
}): {
    types: VocabularyEntry[];
    schemaOf: (type: string) => string;
};
export declare const MODEL = "model";
/** @param {string} s @returns {string} */
export declare const slug: (s: string) => string;
/** @param {string} a @param {string} b @returns {boolean} */
export declare const isNewer: (a: string, b: string) => boolean;
export declare const TYPE_VOCABULARY: Set<string>;
export declare const DATE: RegExp;
export declare const DIGITS: RegExp;
export declare const IMAGE_BOUNDS: {
    min: number;
    max: number;
    bytes: number;
};
/**
 * @param {unknown} bytes
 * @returns {ImageInfo | null}
 */
export declare function imageInfoOf(bytes: unknown): ImageInfo | null;
/**
 * @param {string} text
 * @returns {Map<string, string>}
 */
export declare function sectionsOf(text: string): Map<string, string>;
/**
 * @param {string} body
 * @returns {PipeTable | null}
 */
export declare function tableOf(body: string): PipeTable | null;
export declare const COLUMN_CAPTION: RegExp;
export declare const HEADING_CAPTION: RegExp;
/**
 * @param {string} body
 * @returns {Block[]}
 */
export declare function blocksOf(body: string): Block[];
/** @param {string} body @returns {(PipeTable | null)[]} */
export declare const tablesOf: (body: string) => (PipeTable | null)[];
/**
 * @param {string} rel
 * @param {string} model
 * @param {TypeEntry[]} [types] the vocabulary to match against; core's by default
 * @returns {string | null}
 */
export declare function typeOfPath(rel: string, model: string, types?: TypeEntry[]): string | null;
/** @param {string} date @returns {string} */
export declare const lastDayOf: (date: string) => string;
/**
 * @param {{ files: InstanceFiles, core?: string, model?: string, fail: (message: string) => void, note?: (message: string) => void, today?: string, requireSchemaIds?: boolean, packs?: PackRef[] }} options
 * @returns {Check[]}
 */
export declare function instanceChecks({ files, core, model, fail, note, today, requireSchemaIds, packs }: {
    files: InstanceFiles;
    core?: string;
    model?: string;
    fail: (message: string) => void;
    note?: (message: string) => void;
    today?: string;
    requireSchemaIds?: boolean;
    packs?: PackRef[];
}): Check[];
/**
 * @param {InstanceFiles} files
 * @param {{ core?: string, model?: string, packs?: PackRef[], today?: string }} [options]
 * @returns {{ failures: string[], skipped: string[], notes: string[] }}
 */
export declare function checkInstance(files: InstanceFiles, { core, model, packs, today }?: {
    core?: string;
    model?: string;
    packs?: PackRef[];
    today?: string;
}): {
    failures: string[];
    skipped: string[];
    notes: string[];
};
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
export declare function nameCellsOf(graph: InstanceGraph, types: TypeEntry[], id: string): {
    entity: string;
    path: string;
    section: string;
    column: string;
    row: number;
}[];
/**
 * @param {PageChange[]} changes
 * @param {string} base
 * @returns {string[]}
 */
export declare function idChangesOf(changes: PageChange[], base: string): string[];
export type NamedRef = {
    type: string;
    name: string;
    owner: string | null;
};
export type DeclaredRefs = {
    fields: Map<string, string>;
    columns: {
        section: string;
        column: string;
        form: string;
        target: string | null;
        by: string | null;
        in: string | null;
    }[];
};
/**
 * @param {PageChange[]} changes
 * @param {DeletedPage[]} deleted
 * @param {string} base
 * @param {{ model?: string, types?: TypeEntry[], schemaOf?: (type: string) => string | null | undefined, treeOf?: (side: "base" | "head") => Map<string, string | Uint8Array> }} [options]
 * @returns {string[]}
 */
export declare function keptChangesOf(changes: PageChange[], deleted: DeletedPage[], base: string, { model, types, schemaOf, treeOf }?: {
    model?: string;
    types?: TypeEntry[];
    schemaOf?: (type: string) => string | null | undefined;
    treeOf?: (side: "base" | "head") => Map<string, string | Uint8Array>;
}): string[];
/**
 * @param {string} text
 * @param {{ section: string, column?: string, heading?: boolean }} labels
 * @returns {Map<string, string>}
 */
export declare function labelsOf(text: string, labels: {
    section: string;
    column?: string;
    heading?: boolean;
}): Map<string, string>;
/**
 * @param {PageChange[]} changes
 * @param {string} base
 * @param {{ model?: string, types?: TypeEntry[], historyOf?: (change: PageChange) => string[] }} [options]
 * @returns {string[]}
 */
export declare function labelChangesOf(changes: PageChange[], base: string, { model, types, historyOf }?: {
    model?: string;
    types?: TypeEntry[];
    historyOf?: (change: PageChange) => string[];
}): string[];
