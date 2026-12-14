import type { InstanceGraph } from "./instance.mjs";
export type FlowGraph = {
    flow: {
        key: string;
        id: string;
        name: string;
        tagline: string;
    };
    /**
     * in the order the path first reaches them
     */
    lanes: {
        key: string;
        name: string;
        seat: string | null;
    }[];
    /**
     * in the order of one walk from the starts
     */
    nodes: FlowNode[];
    /**
     * sequence flows, by node key
     */
    flows: {
        key: string;
        from: string;
        to: string;
        name: string | null;
    }[];
    data: {
        key: string;
        id: string;
        name: string;
    }[];
    /**
     * one for each step and data object
     */
    uses: {
        key: string;
        node: string;
        data: string;
        access: "reads" | "writes" | "both";
    }[];
    /**
     * other flows by id, outside parties with id null
     */
    parties: {
        key: string;
        name: string;
        id: string | null;
    }[];
    /**
     * an end is a node key, a party key or the flow's own key
     */
    messages: {
        key: string;
        from: string;
        to: string;
        name: string | null;
    }[];
};
export type SuccessPath = {
    /**
     * one for each marked end a start reaches, in the order of the flow graph's nodes
     */
    ways: {
        end: string;
        nodes: string[];
        flows: string[];
    }[];
    /**
     * every node on a way, once, in the order the ways first meet it
     */
    nodes: string[];
    /**
     * every sequence flow on a way, once, in the order the ways first meet it
     */
    flows: string[];
};
export type FlowNode = {
    key: string;
    kind: "step" | "gateway";
    /**
     * a step's kind's element, or a gateway's
     */
    element: "task" | "user-task" | "service-task" | "sub-process" | "call-activity" | "start-event" | "message-start-event" | "timer-start-event" | "intermediate-event" | "message-catch-event" | "message-throw-event" | "timer-catch-event" | "end-event" | "message-end-event" | "terminate-end-event" | "exclusive-gateway" | "parallel-gateway";
    /**
     * a step's name, a split's question, null for a merge and for parallel gateways
     */
    name: string | null;
    /**
     * the step's entity id, null for a gateway
     */
    id: string | null;
    /**
     * for a gateway, the key of the step it stands before or after; null for a step
     */
    of: string | null;
    tagline: string | null;
    /**
     * a lane's key, null where the flow has no lanes
     */
    lane: string | null;
    /**
     * the called flow's id
     */
    calls: string | null;
    /**
     * "success" on a step whose `outcome` says the flow has done what it is for there; null on every other step and on a gateway
     */
    outcome: "success" | null;
};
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
export declare class FlowError extends Error {
    /** @type {"not_a_flow" | "no_steps" | "unreadable"} */
    code: "not_a_flow" | "no_steps" | "unreadable";
    /**
     * @param {"not_a_flow" | "no_steps" | "unreadable"} code
     * @param {string} message
     */
    constructor(code: "not_a_flow" | "no_steps" | "unreadable", message: string);
}
/**
 * @param {InstanceGraph} graph
 * @param {string} id
 * @returns {FlowGraph}
 */
export declare function flowGraphOf(graph: InstanceGraph, id: string): FlowGraph;
/**
 * @param {FlowGraph} flowGraph
 * @returns {SuccessPath}
 */
export declare function successPathOf(flowGraph: FlowGraph): SuccessPath;
export type Box = {
    x: number;
    y: number;
    w: number;
    h: number;
};
export type FlowLayout = {
    width: number;
    height: number;
    pool: Box & {
        key: string;
    };
    lanes: (Box & {
        key: string;
    })[];
    nodes: (Box & {
        key: string;
    })[];
    /**
     * one data reference for each entry of `uses`
     */
    refs: (Box & {
        key: string;
        use: string;
    })[];
    parties: (Box & {
        key: string;
    })[];
    /**
     * sequence flows, messages, then data associations
     */
    lines: {
        key: string;
        kind: "flow" | "message" | "association";
        from: string;
        to: string;
        back: boolean;
        points: [number, number][];
    }[];
    /**
     * names that stand outside a shape, `of` the key named
     */
    labels: (Box & {
        of: string;
    })[];
};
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
export declare function flowLayoutOf(flowGraph: FlowGraph): FlowLayout;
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
export declare function flowFileOf(flowGraph: FlowGraph, layout: FlowLayout): string;
