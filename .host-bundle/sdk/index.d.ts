import { type FrameBindings } from './node_bindings.js';
import { NodeAxes, type AxesSnapshot } from './node_axes.js';
import { Convention } from './coordinates.js';
export declare const WAIT_FOREVER = 4294967295;
export declare const STATUS_NAMES: Record<number, string>;
export declare class RobotosError extends Error {
    status: number;
    constructor(status: number, context: string);
}
/** Shared in-flight guard — prevents destroy() racing a blocking
 * FFI call on the same handle (the handle would be freed while a
 * libuv worker is still inside it). */
declare class HandleGuard {
    protected _closed: boolean;
    private _inflight;
    protected track<T>(p: Promise<T>): Promise<T>;
    protected drain(): Promise<void>;
}
export interface MessageMeta {
    publisherUuid: string;
    sequence: number;
    timestampNs: number;
}
/** What crosses the ABI as `schema_id` — the canonical protobuf name.
 * Accepts a protobufjs `Type` (uses fullName + encode/decode) or a
 * plain schema-id string (bytes pass through untyped). */
export type MessageType = {
    fullName?: string;
    encode?: (msg: any) => {
        finish(): Uint8Array;
    };
    decode?: (bytes: Uint8Array) => any;
} | string;
export declare class Publisher {
    private handle;
    private type;
    constructor(handle: unknown, type: MessageType);
    /** Accepted for local transport — never end-to-end receipt. */
    publish(msg: any): void;
    close(): Promise<void>;
}
export declare class Subscriber extends HandleGuard {
    private handle;
    private type;
    private cbPtr;
    private draining;
    constructor(handle: unknown, type: MessageType);
    /** Blocking poll — sliced into <=1 s FFI calls so a WAIT_FOREVER
     * recv can still be interrupted by close() (a close sets _closed;
     * the in-flight slice finishes within 1 s and drain() returns).
     * Resolves with the decoded message, `null` on timeout, or rejects
     * RobotosError on close/shutdown. */
    recv(timeoutMs?: number): Promise<any>;
    /** Arm callback delivery — mutually exclusive with recv (ADR-0006).
     * Delivers on the JS main thread after the ABI worker is released. */
    onMessage(cb: (msg: any, meta: MessageMeta) => void): void;
    /** Destroys join the ABI delivery task — must run off the main
     * thread (a parked relay would deadlock: destroy waits for the
     * task, the task waits for the main thread to take its callback). */
    close(): Promise<void>;
}
/** Declared unary service — `handler(reqMsg) => respMsg` runs on the
 * JS main thread while koffi parks the ABI worker, so the handler may
 * call robotos APIs. It must be synchronous and return promptly. */
export declare class Service {
    private handle;
    private cbPtr;
    constructor(handle: unknown);
    static create(node: Node, name: string, reqType: MessageType, respType: MessageType, handler: (req: any) => any): Service;
    close(): Promise<void>;
}
export interface ParamOptions {
    description?: string;
    readOnly?: boolean;
    range?: [number, number];
}
declare const PARAM_KINDS: readonly ["i64", "f64", "bool", "string"];
type ParamKind = typeof PARAM_KINDS[number];
export declare enum GoalStatus {
    Unspecified = 0,
    Pending = 1,
    Accepted = 2,
    Executing = 3,
    Canceling = 4,
    Succeeded = 5,
    Canceled = 6,
    Aborted = 7,
    Rejected = 8
}
/** Per-goal context — valid only inside the handler call. Calling
 * these from the JS main thread (where koffi runs the handler) is
 * legal — they are ctx-scoped, not node calls. */
export declare class GoalCtx {
    private ctx;
    private feedbackType;
    constructor(ctx: bigint, feedbackType: MessageType);
    cancelRequested(): boolean;
    sendFeedback(feedback: any): void;
}
export declare class ActionServer {
    private handle;
    private cbPtr;
    constructor(handle: unknown);
    /** `handler(goalMsg, ctx) => resultMsg` — synchronous JS running on
     * the main thread while koffi parks the ABI worker. */
    static create(node: Node, name: string, goalType: MessageType, feedbackType: MessageType, resultType: MessageType, handler: (goal: any, ctx: GoalCtx) => any): ActionServer;
    close(): Promise<void>;
}
export declare class ActionClient extends HandleGuard {
    private handle;
    private goalType;
    private feedbackType;
    private resultType;
    constructor(handle: unknown, goalType: MessageType, feedbackType: MessageType, resultType: MessageType);
    static create(node: Node, name: string, goalType: MessageType, feedbackType: MessageType, resultType: MessageType): ActionClient;
    /** Returns the goal UUID. Blocking FFI runs on a libuv worker so
     * the loop stays free for callback relays. */
    sendGoal(goal: any, timeoutMs?: number): Promise<string>;
    cancel(goalId: string, timeoutMs?: number): Promise<GoalStatus>;
    result(goalId: string, timeoutMs?: number): Promise<[GoalStatus, any]>;
    /** Next feedback for this goal, or null on timeout. */
    feedbackRecv(goalId: string, timeoutMs?: number): Promise<any>;
    /** Poll pump — invokes `cb` per feedback until `stop`. */
    onFeedback(goalId: string, cb: (fb: any) => void): {
        stop(): void;
    };
    close(): Promise<void>;
}
export declare class Recorder {
    private handle;
    constructor(handle: unknown);
    static create(node: Node, topics: string[], path: string, label?: string): Recorder;
    get count(): number;
    /** Finalize the bag file; the handle stays closable. */
    stop(): Promise<void>;
    close(): Promise<void>;
}
export interface ReplayOptions {
    rate?: number;
    allowCommandTopics?: boolean;
    topics?: string[];
    prefix?: string;
}
export interface ReplayReport {
    published: bigint;
    skippedCommand: bigint;
    skippedFilter: bigint;
    failed: bigint;
}
/** Replay `path` onto this node's mesh — resolves the report. */
export declare function replay(node: Node, path: string, opts?: ReplayOptions): Promise<ReplayReport>;
/** Bag metadata parsed from the ABI's JSON blob. */
export declare function bagInfo(path: string): any;
export type PresenceState = 'up' | 'down';
export type PresenceCallback = (keyexpr: string, state: PresenceState) => void;
export declare class PresenceToken {
    private handle;
    constructor(handle: unknown);
    close(): Promise<void>;
}
export declare class PresenceWatcher {
    private handle;
    private cbPtr;
    private draining;
    constructor(handle: unknown);
    static create(node: Node, keyexpr: string, cb: PresenceCallback): PresenceWatcher;
    close(): Promise<void>;
}
export interface NodeOptions {
    coordinateFile?: string;
    listenEndpoints?: string;
    connectEndpoints?: string;
    domain?: number;
    multicast?: boolean;
}
export declare class Node extends HandleGuard {
    name: string;
    readonly axes: NodeAxes;
    handle: unknown;
    private children;
    private hookRefs;
    constructor(name: string, opts?: NodeOptions);
    /** Read-only inspection. Tracked so close cannot free the node during an RPC. */
    axesSnapshotJson(ownerUuid?: string, frameId?: string, timeoutMs?: number): Promise<AxesSnapshot>;
    declareCoordinateFrame(id: string, profile?: Convention): void;
    createPublisherWithFrames(topic: string, type: MessageType, bindings: FrameBindings): Publisher;
    createSubscriberWithFrames(topic: string, type: MessageType, bindings: FrameBindings, timeoutMs?: number): Promise<Subscriber>;
    createPublisher(topic: string, type: MessageType): Publisher;
    createSubscriber(topic: string, type: MessageType): Subscriber;
    createService(name: string, reqType: MessageType, respType: MessageType, handler: (req: any) => any): Service;
    /** Unary client call — resolves the decoded reply or rejects with
     * RobotosError (UNAVAILABLE until the queryable propagates — retry
     * with backoff). Runs on a libuv worker so the loop stays live. */
    call(name: string, reqType: MessageType, respType: MessageType, req: any, timeoutMs?: number): Promise<any>;
    declareParam(name: string, value: number | boolean | string, opts?: ParamOptions): void;
    /** Probe all four scalar kinds when `kind` is omitted — NOT_FOUND
     * only propagates if none match. */
    paramGet(name: string, kind?: ParamKind): any;
    paramSet(name: string, value: number | boolean | string): void;
    setAllowRemoteParams(allow: boolean): void;
    /** Pre-commit veto — runs inside set() after descriptor checks.
     * `fn(name, type, newValue, oldValue)` returns true to accept;
     * false/throw rejects the set (caller sees the error). Must not
     * call back into the params API — the table lock is held. */
    onParamSet(fn: (name: string, valueType: number, newValue: string, oldValue: string) => boolean): void;
    lifecycleState(): number;
    configure(): void;
    activate(): void;
    deactivate(): void;
    cleanup(): void;
    setAllowRemoteLifecycle(allow: boolean): void;
    /** Transition hook — `fn` runs inside the transition; false/throw
     * fails it and the node enters Error (recover via cleanup()). */
    onLifecycle(transition: 'configure' | 'activate' | 'deactivate' | 'cleanup', fn: () => boolean | void): void;
    createAction(name: string, goalType: MessageType, feedbackType: MessageType, resultType: MessageType, handler: (goal: any, ctx: GoalCtx) => any): ActionServer;
    actionClient(name: string, goalType: MessageType, feedbackType: MessageType, resultType: MessageType): ActionClient;
    recorder(topics: string[], path: string, label?: string): Recorder;
    replay(path: string, opts?: ReplayOptions): Promise<ReplayReport>;
    /** Presence graph as JSON — `{nodes:[{uuid,name,lifecycle,
     * endpoints:[{topic,kind,schema,qos}]}]}`. Runs on a libuv worker;
     * `settleMs` waits for announcements first. */
    graphJson(settleMs?: number): Promise<any>;
    /** One-shot — keyexprs of liveliness tokens alive now. Client mode
     * (ROBOTOS_MODE=client) is required through a remote listener. */
    presenceGet(keyexpr?: string): string[];
    presenceWatch(keyexpr: string, cb: PresenceCallback): PresenceWatcher;
    /** Declare this node present — session-backed, dies with the
     * transport. Hold the token while discoverable. */
    presenceDeclare(keyexpr: string): PresenceToken;
    shutdown(): void;
    /** Async like all destroys — session teardown can join a delivery
     * task that is parked in the koffi relay, so the main loop must
     * stay free to service pending callbacks. */
    close(): Promise<void>;
    static version(): string;
    static abiVersion(): number;
}
export { BasisChange, Frame, Convention, FrameVector, Directions, Axes, UndefinedDirection, UnsupportedTransform } from "./coordinates.js";
export { NodeAxes } from "./node_axes.js";
export type { AxesSnapshot } from "./node_axes.js";
export type { FrameBindings } from "./node_bindings.js";
