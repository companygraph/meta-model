import type { Entity, Edge, GraphType, Constraints, Files } from "./instance.mjs";
/**
 * @import { Entity, Edge, Table, InstanceGraph, GraphType, Constraints, Files } from "./instance.mjs"
 * @import { FlowGraph } from "./flow.mjs"
 */
export declare const SHAPES: readonly ["concepts", "process", "neighborhood", "schema", "context", "aggregate", "flow", "lifecycle", "organization", "system", "holds", "usecase", "scenario", "requirements", "steps"];
export type DiagramOptions = {
    schemaUrl?: ((schema: Entity) => string | null) | undefined;
    today?: string | undefined;
};
export type DiagramSource = {
    root: string;
    rootId: string;
    types: GraphType[];
    entities: Entity[];
    edges: Edge[];
    schemas: Entity[];
    schemaEdges: Edge[];
    constraints: Record<string, Constraints>;
    options?: DiagramOptions;
};
export type Ref = {
    id: string;
    type: string;
    name: string;
};
export type ServedEdge = {
    from: Ref;
    via: string;
    to: Ref;
    attrs: Record<string, string | Ref>;
};
/**
 * What a caller passes beside the model: the link of a type node to its schema's file, which only
 * the caller knows, and the day an organization is drawn on, today in UTC where it is not given.
 * @typedef {{ schemaUrl?: ((schema: Entity) => string | null) | undefined; today?: string | undefined }} DiagramOptions
 */
/**
 * What the shapes read: the parser's graph, the schemas as a graph of their own, and what the
 * schemas constrain, under the names the MCP server's snapshot gives them, so a snapshot is
 * passed as it is. `diagramSourceOf` builds one from an instance's files.
 * @typedef {object} DiagramSource
 * @property {string} root
 * @property {string} rootId
 * @property {GraphType[]} types
 * @property {Entity[]} entities
 * @property {Edge[]} edges
 * @property {Entity[]} schemas
 * @property {Edge[]} schemaEdges
 * @property {Record<string, Constraints>} constraints
 * @property {DiagramOptions} [options]
 */
/**
 * An entity as a picture names it.
 * @typedef {{ id: string; type: string; name: string }} Ref
 */
/**
 * An edge with both ends named, a qualifier the parser resolved named too.
 * @typedef {{ from: Ref; via: string; to: Ref; attrs: Record<string, string | Ref> }} ServedEdge
 */
/**
 * @param {{ files: Files; schemas: Files; sub?: string }} instance
 * @returns {DiagramSource}
 */
export declare function diagramSourceOf({ files, schemas, sub }: {
    files: Files;
    schemas: Files;
    sub?: string;
}): DiagramSource;
export declare const DIAGRAM_ERRORS: readonly ["unknown_type", "unknown_entity", "invalid_argument", "cannot_draw"];
export declare class DiagramError extends Error {
    code: "cannot_draw" | "invalid_argument" | "unknown_entity" | "unknown_type";
    details: Record<string, unknown>;
    /**
     * @param {typeof DIAGRAM_ERRORS[number]} code
     * @param {string} message
     * @param {{ details?: Record<string, unknown> }} [facts]
     */
    constructor(code: typeof DIAGRAM_ERRORS[number], message: string, { details }?: {
        details?: Record<string, unknown>;
    });
}
/** @param {DiagramSource} s */
declare const relationsOf: (s: DiagramSource) => {
    relations: {
        from: string;
        via: string;
        to: string | null;
        form: "ref" | "ref?" | "qualifier";
        by: string | null;
        in: string | null;
        array: boolean;
        required: boolean;
        min: number;
        max: number | null;
    }[];
    ownership: {
        owner: string;
        owned: string;
    }[];
};
export type DiagramKind = typeof SHAPES[number];
export type Relation = ReturnType<typeof relationsOf>["relations"][number];
export type DiagramNode = {
    node: string;
    id: string;
    title: string;
    type: string;
    url?: string | null;
    lane?: string;
};
export type DiagramLink = {
    from: string;
    to: string;
    label: string;
};
export type Drawing = {
    title: string | null;
    mermaid: string;
    nodes: DiagramNode[];
    links: DiagramLink[];
    edges: number;
    omitted: number;
};
/**
 * @typedef {typeof SHAPES[number]} DiagramKind
 */
/**
 * @typedef {ReturnType<typeof relationsOf>["relations"][number]} Relation
 */
/**
 * A node of a picture: the name its source gives it, and what it stands for. For a type, `id` is the schema's own address and `url` its file; for a step of a flow with lanes, `lane` is its lane's name.
 * @typedef {{ node: string; id: string; title: string; type: string; url?: string | null; lane?: string }} DiagramNode
 */
/**
 * An arrow of a picture by the names its source gives its ends, its label unescaped.
 * @typedef {{ from: string; to: string; label: string }} DiagramLink
 */
/**
 * What one shape draws, before the tool adds the shape and where the model came from.
 * @typedef {{ title: string | null; mermaid: string; nodes: DiagramNode[]; links: DiagramLink[]; edges: number; omitted: number }} Drawing
 */
export declare const DIAGRAM_CAP = 50;
/** @param {unknown} v */
export declare const plain: (v: unknown) => string;
/** @param {unknown} text */
export declare const label: (text: unknown) => string;
/**
 * @param {DiagramKind} shape
 * @param {"empty" | "too_large" | "unreadable" | "unrealized"} reason
 * @param {number} nodes
 * @param {unknown} [narrowed]
 * @param {string} [said]
 */
export declare const cannot: (shape: DiagramKind, reason: "empty" | "too_large" | "unreadable" | "unrealized", nodes: number, narrowed?: unknown, said?: string) => DiagramError;
/**
 * @param {{ entities: Entity[]; edges: Edge[] }} s
 * @param {string} id
 * @returns {Drawing}
 */
export declare function processDiagram(s: {
    entities: Entity[];
    edges: Edge[];
}, id: string): Drawing;
export type DiagramRequest = {
    shape: Exclude<DiagramKind, "concepts" | "schema" | "organization" | "steps">;
    id: string;
} | {
    shape: "steps";
    id: string;
    file?: boolean | undefined;
} | {
    shape: "organization";
    id?: string | undefined;
} | {
    shape: "concepts";
    domain?: string | undefined;
} | {
    shape: "schema";
    type?: string | undefined;
    unit?: string | undefined;
};
/**
 * @typedef {{ shape: Exclude<DiagramKind, "concepts" | "schema" | "organization" | "steps">; id: string }
 *   | { shape: "steps"; id: string; file?: boolean | undefined }
 *   | { shape: "organization"; id?: string | undefined }
 *   | { shape: "concepts"; domain?: string | undefined }
 *   | { shape: "schema"; type?: string | undefined; unit?: string | undefined }} DiagramRequest
 */
/**
 * @param {DiagramSource} source
 * @param {DiagramRequest} request
 * @param {DiagramOptions} [options]
 * @returns {{ shape: DiagramKind } & Drawing & Record<string, unknown>}
 */
export declare function diagram(source: DiagramSource, request: DiagramRequest, options?: DiagramOptions): {
    shape: DiagramKind;
} & Drawing & Record<string, unknown>;
export {};
