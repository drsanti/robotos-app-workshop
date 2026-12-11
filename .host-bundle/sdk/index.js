import { nativeBindings, endpointFunction } from './node_bindings.js';
// robotos — TypeScript/Node.js SDK over the stable C ABI (ADR-0018).
//
// Callback threading contract: the ABI invokes message callbacks on a
// robotos worker thread; koffi relays them to the JS main thread and
// PARKS that worker until the JS trampoline returns (see koffi's
// RelayAsync). The trampoline copies the payload (the pointers are
// valid for exactly that window) and dispatches user code on
// queueMicrotask — so user callbacks may call robotos APIs without
// violating the no-reentrancy rule.
import { NodeAxes, validText } from './node_axes.js';
import { Convention } from './coordinates.js';
import koffi from 'koffi';
import * as ffi from './ffi.js';
export const WAIT_FOREVER = 0xffffffff;
export const STATUS_NAMES = {
    0: 'OK', 1: 'INVALID_ARGUMENT', 2: 'TRANSPORT_ERROR',
    3: 'NOT_INITIALIZED', 4: 'SHUTDOWN', 5: 'CHANNEL_CLOSED',
    6: 'PAYLOAD_TOO_LARGE', 7: 'PROTOCOL_ERROR', 8: 'TIMEOUT',
    9: 'INVALID_STATE', 10: 'UNAVAILABLE', 11: 'AMBIGUOUS_RESPONDER',
    12: 'CANCELLED', 13: 'DEADLINE_EXCEEDED', 14: 'RESOURCE_EXHAUSTED',
    15: 'NOT_FOUND', 255: 'ERROR',
};
export class RobotosError extends Error {
    status;
    constructor(status, context) {
        const name = STATUS_NAMES[status] ?? `STATUS_${status}`;
        const detail = ffi.last_error();
        super(`${context}: ${name}${detail ? ` (${detail})` : ''}`);
        this.status = status;
    }
}
/** Run a sync FFI fn on a libuv worker — REQUIRED for any call that
 * can block on a delivery-task join (a parked koffi relay would
 * otherwise deadlock with the main thread). */
function acall(fn, ...args) {
    return new Promise((resolve, reject) => {
        fn.async(...args, (err, res) => err ? reject(err) : resolve(res));
    });
}
function check(status, context) {
    if (status !== 0)
        throw new RobotosError(status, context);
}
/** Shared in-flight guard — prevents destroy() racing a blocking
 * FFI call on the same handle (the handle would be freed while a
 * libuv worker is still inside it). */
class HandleGuard {
    _closed = false;
    _inflight = new Set();
    track(p) {
        if (this._closed)
            return Promise.reject(new RobotosError(5, 'handle closed'));
        this._inflight.add(p);
        // finally() would create a derived promise that rejects
        // unhandled — track with the two-arg form instead.
        p.then(() => this._inflight.delete(p), () => this._inflight.delete(p));
        return p;
    }
    async drain() {
        this._closed = true;
        await Promise.allSettled([...this._inflight]);
    }
}
function schemaId(t) {
    if (typeof t === 'string')
        return t;
    const n = (t.fullName ?? '').replace(/^\./, '');
    return n || t.toString();
}
function encodeMsg(t, msg) {
    if (msg instanceof Uint8Array)
        return msg;
    if (typeof t !== 'string' && t.encode)
        return t.encode(msg).finish();
    throw new RobotosError(1, 'publish: message_type has no encode()');
}
function decodeMsg(t, bytes) {
    if (typeof t !== 'string' && t.decode)
        return t.decode(bytes);
    return bytes;
}
function cstr(arr) {
    const end = arr.indexOf(0);
    return Buffer.from(arr.slice(0, end < 0 ? arr.length : end)).toString('utf8');
}
// ---- publisher -------------------------------------------------------------
export class Publisher {
    handle;
    type;
    constructor(handle, type) {
        this.handle = handle;
        this.type = type;
    }
    /** Accepted for local transport — never end-to-end receipt. */
    publish(msg) {
        const data = Buffer.from(encodeMsg(this.type, msg));
        check(ffi.publish(this.handle, data, data.length), 'publish');
    }
    async close() {
        if (this.handle) {
            await acall(ffi.publisher_destroy, this.handle);
            this.handle = null;
        }
    }
}
// ---- subscriber ------------------------------------------------------------
export class Subscriber extends HandleGuard {
    handle;
    type;
    cbPtr = null;
    draining = false;
    constructor(handle, type) {
        super();
        this.handle = handle;
        this.type = type;
    }
    /** Blocking poll — sliced into <=1 s FFI calls so a WAIT_FOREVER
     * recv can still be interrupted by close() (a close sets _closed;
     * the in-flight slice finishes within 1 s and drain() returns).
     * Resolves with the decoded message, `null` on timeout, or rejects
     * RobotosError on close/shutdown. */
    async recv(timeoutMs = WAIT_FOREVER) {
        const deadline = timeoutMs === WAIT_FOREVER
            ? Infinity : Date.now() + timeoutMs;
        for (;;) {
            if (this._closed)
                throw new RobotosError(5, 'subscriber closed');
            const slice = Math.min(1000, deadline - Date.now());
            if (slice <= 0)
                return null; // TIMEOUT
            const msg = [null];
            const st = await this.track(new Promise((resolve, reject) => {
                ffi.subscriber_recv_owned.async(this.handle, msg, Math.max(1, Math.floor(slice)), (err, r) => err ? reject(err) : resolve(r));
            }));
            if (st === 8)
                continue; // slice expired — re-loop
            check(st, 'recv');
            try {
                const bytes = koffi.decode(msg[0].data, 'uint8', Number(msg[0].len));
                return decodeMsg(this.type, Uint8Array.from(bytes));
            }
            finally {
                ffi.message_free(msg[0]);
            }
        }
    }
    /** Arm callback delivery — mutually exclusive with recv (ADR-0006).
     * Delivers on the JS main thread after the ABI worker is released. */
    onMessage(cb) {
        if (this.cbPtr !== null)
            throw new RobotosError(9, 'onMessage: already armed');
        const queue = [];
        const drain = () => {
            this.draining = false;
            for (const [bytes, meta] of queue.splice(0)) {
                try {
                    cb(decodeMsg(this.type, bytes), meta);
                }
                catch { /* user error must not kill the pump */ }
            }
        };
        this.cbPtr = koffi.register((dataAddr, len, metaAddr) => {
            // copies happen inside the ABI window — pointers are live here
            const bytes = Uint8Array.from(koffi.decode(dataAddr, 'uint8', Number(len)));
            const m = koffi.decode(metaAddr, ffi.MsgMeta);
            queue.push([bytes, {
                    publisherUuid: cstr(m.publisher_uuid),
                    sequence: Number(m.sequence),
                    timestampNs: Number(m.timestamp_ns),
                }]);
            if (!this.draining) {
                this.draining = true;
                queueMicrotask(drain);
            }
        }, koffi.pointer(ffi.MessageCallback));
        check(ffi.subscriber_set_callback(this.handle, this.cbPtr, null), 'onMessage');
    }
    /** Destroys join the ABI delivery task — must run off the main
     * thread (a parked relay would deadlock: destroy waits for the
     * task, the task waits for the main thread to take its callback). */
    async close() {
        await this.drain();
        if (this.cbPtr !== null) {
            await acall(ffi.subscriber_clear_callback, this.handle);
            koffi.unregister(this.cbPtr);
            this.cbPtr = null;
        }
        if (this.handle) {
            await acall(ffi.subscriber_destroy, this.handle);
            this.handle = null;
        }
    }
}
// ---- services (unary RPC) ---------------------------------------------------
/** Declared unary service — `handler(reqMsg) => respMsg` runs on the
 * JS main thread while koffi parks the ABI worker, so the handler may
 * call robotos APIs. It must be synchronous and return promptly. */
export class Service {
    handle;
    cbPtr = null;
    constructor(handle) {
        this.handle = handle;
    }
    static create(node, name, reqType, respType, handler) {
        const cbPtr = koffi.register((reqAddr, reqLen, respAddr, respCap, lenOutAddr) => {
            try {
                const reqBytes = Uint8Array.from(koffi.decode(reqAddr, 'uint8', Number(reqLen)));
                const resp = encodeMsg(respType, handler(decodeMsg(reqType, reqBytes)));
                if (resp.length > Number(respCap))
                    return 6; // PAYLOAD_TOO_LARGE
                if (resp.length)
                    koffi.encode(respAddr, 'uint8', Array.from(resp), resp.length);
                koffi.encode(lenOutAddr, 'size_t', resp.length);
                return 0;
            }
            catch (e) {
                return e?.status ?? 255;
            }
        }, koffi.pointer(ffi.ServiceHandler));
        const out = [null];
        const st = ffi.service_create(node.handle, name, schemaId(reqType), schemaId(respType), cbPtr, null, out);
        try {
            check(st, 'create_service');
        }
        catch (e) {
            koffi.unregister(cbPtr);
            throw e;
        }
        const svc = new Service(out[0]);
        svc.cbPtr = cbPtr;
        return svc;
    }
    async close() {
        if (this.handle) {
            // joins in-flight handler calls before touching user_data
            await acall(ffi.service_destroy, this.handle);
            this.handle = null;
        }
        if (this.cbPtr !== null) {
            koffi.unregister(this.cbPtr);
            this.cbPtr = null;
        }
    }
}
function paramDesc(opts) {
    return {
        struct_size: koffi.sizeof(ffi.ParamDescriptor),
        description: opts.description ?? '',
        read_only: opts.readOnly ? 1 : 0,
        has_range: opts.range ? 1 : 0,
        range_min: opts.range?.[0] ?? 0,
        range_max: opts.range?.[1] ?? 0,
    };
}
const PARAM_KINDS = ['i64', 'f64', 'bool', 'string'];
function paramKind(v) {
    if (typeof v === 'boolean')
        return 'bool';
    if (typeof v === 'number')
        return Number.isInteger(v) ? 'i64' : 'f64';
    if (typeof v === 'string')
        return 'string';
    throw new RobotosError(1, `unsupported param type: ${typeof v}`);
}
// ---- actions (long-running goals, ADR 0009) --------------------------------
export var GoalStatus;
(function (GoalStatus) {
    GoalStatus[GoalStatus["Unspecified"] = 0] = "Unspecified";
    GoalStatus[GoalStatus["Pending"] = 1] = "Pending";
    GoalStatus[GoalStatus["Accepted"] = 2] = "Accepted";
    GoalStatus[GoalStatus["Executing"] = 3] = "Executing";
    GoalStatus[GoalStatus["Canceling"] = 4] = "Canceling";
    GoalStatus[GoalStatus["Succeeded"] = 5] = "Succeeded";
    GoalStatus[GoalStatus["Canceled"] = 6] = "Canceled";
    GoalStatus[GoalStatus["Aborted"] = 7] = "Aborted";
    GoalStatus[GoalStatus["Rejected"] = 8] = "Rejected";
})(GoalStatus || (GoalStatus = {}));
/** Per-goal context — valid only inside the handler call. Calling
 * these from the JS main thread (where koffi runs the handler) is
 * legal — they are ctx-scoped, not node calls. */
export class GoalCtx {
    ctx;
    feedbackType;
    constructor(ctx, feedbackType) {
        this.ctx = ctx;
        this.feedbackType = feedbackType;
    }
    cancelRequested() {
        return ffi.goal_cancel_requested(this.ctx) !== 0;
    }
    sendFeedback(feedback) {
        const data = Buffer.from(encodeMsg(this.feedbackType, feedback));
        check(ffi.goal_send_feedback(this.ctx, data, data.length), 'send_feedback');
    }
}
export class ActionServer {
    handle;
    cbPtr = null;
    constructor(handle) {
        this.handle = handle;
    }
    /** `handler(goalMsg, ctx) => resultMsg` — synchronous JS running on
     * the main thread while koffi parks the ABI worker. */
    static create(node, name, goalType, feedbackType, resultType, handler) {
        const cbPtr = koffi.register((goalAddr, goalLen, gctx, resAddr, resCap, lenOutAddr) => {
            try {
                const goalBytes = Uint8Array.from(koffi.decode(goalAddr, 'uint8', Number(goalLen)));
                const res = encodeMsg(resultType, handler(decodeMsg(goalType, goalBytes), new GoalCtx(gctx, feedbackType)));
                if (res.length > Number(resCap))
                    return 6; // PAYLOAD_TOO_LARGE
                if (res.length)
                    koffi.encode(resAddr, 'uint8', Array.from(res), res.length);
                koffi.encode(lenOutAddr, 'size_t', res.length);
                return 0;
            }
            catch (e) {
                return e?.status ?? 255;
            }
        }, koffi.pointer(ffi.ActionHandler));
        const out = [null];
        const st = ffi.action_server_create(node.handle, name, cbPtr, null, out);
        try {
            check(st, 'create_action');
        }
        catch (e) {
            koffi.unregister(cbPtr);
            throw e;
        }
        const srv = new ActionServer(out[0]);
        srv.cbPtr = cbPtr;
        return srv;
    }
    async close() {
        if (this.handle) {
            await acall(ffi.action_server_destroy, this.handle);
            this.handle = null;
        }
        if (this.cbPtr !== null) {
            koffi.unregister(this.cbPtr);
            this.cbPtr = null;
        }
    }
}
const GOAL_ID_CAP = 64;
export class ActionClient extends HandleGuard {
    handle;
    goalType;
    feedbackType;
    resultType;
    constructor(handle, goalType, feedbackType, resultType) {
        super();
        this.handle = handle;
        this.goalType = goalType;
        this.feedbackType = feedbackType;
        this.resultType = resultType;
    }
    static create(node, name, goalType, feedbackType, resultType) {
        const out = [null];
        check(ffi.action_client_create(node.handle, name, out), `action_client ${name}`);
        return new ActionClient(out[0], goalType, feedbackType, resultType);
    }
    /** Returns the goal UUID. Blocking FFI runs on a libuv worker so
     * the loop stays free for callback relays. */
    async sendGoal(goal, timeoutMs = 5000) {
        const data = Buffer.from(encodeMsg(this.goalType, goal));
        const idBuf = Buffer.alloc(GOAL_ID_CAP);
        const outLen = [0];
        check(await this.track(acall(ffi.action_send_goal, this.handle, data, data.length, timeoutMs, idBuf, GOAL_ID_CAP, outLen)), 'send_goal');
        return idBuf.toString('utf8', 0, outLen[0]);
    }
    async cancel(goalId, timeoutMs = 5000) {
        const out = [0];
        check(await this.track(acall(ffi.action_cancel, this.handle, goalId, timeoutMs, out)), 'action_cancel');
        return out[0];
    }
    async result(goalId, timeoutMs = 5000) {
        const outState = [0];
        const outMsg = [null];
        check(await this.track(acall(ffi.action_result, this.handle, goalId, timeoutMs, outState, outMsg)), 'action_result');
        try {
            const bytes = koffi.decode(outMsg[0].data, 'uint8', Number(outMsg[0].len));
            return [outState[0],
                decodeMsg(this.resultType, Uint8Array.from(bytes))];
        }
        finally {
            ffi.message_free(outMsg[0]);
        }
    }
    /** Next feedback for this goal, or null on timeout. */
    async feedbackRecv(goalId, timeoutMs = 5000) {
        const outMsg = [null];
        const st = await this.track(acall(ffi.action_feedback_recv, this.handle, goalId, timeoutMs, outMsg));
        if (st === 8)
            return null; // TIMEOUT
        check(st, 'feedback_recv');
        try {
            const bytes = koffi.decode(outMsg[0].data, 'uint8', Number(outMsg[0].len));
            return decodeMsg(this.feedbackType, Uint8Array.from(bytes));
        }
        finally {
            ffi.message_free(outMsg[0]);
        }
    }
    /** Poll pump — invokes `cb` per feedback until `stop`. */
    onFeedback(goalId, cb) {
        let alive = true;
        (async () => {
            while (alive) {
                try {
                    const fb = await this.feedbackRecv(goalId, 500);
                    if (fb !== null)
                        cb(fb);
                }
                catch {
                    return; // closed / goal gone
                }
            }
        })();
        return { stop: () => { alive = false; } };
    }
    async close() {
        await this.drain(); // let in-flight FFI calls finish
        if (this.handle) {
            await acall(ffi.action_client_destroy, this.handle);
            this.handle = null;
        }
    }
}
// ---- record / replay (BAG-01) ----------------------------------------------
export class Recorder {
    handle;
    constructor(handle) {
        this.handle = handle;
    }
    static create(node, topics, path, label = '') {
        const out = [null];
        check(ffi.recorder_create(node.handle, topics.join(','), path, label, out), 'recorder_create');
        return new Recorder(out[0]);
    }
    get count() {
        return Number(ffi.recorder_count(this.handle));
    }
    /** Finalize the bag file; the handle stays closable. */
    async stop() {
        if (this.handle)
            check(await acall(ffi.recorder_stop, this.handle), 'recorder_stop');
    }
    async close() {
        if (this.handle) {
            await acall(ffi.recorder_destroy, this.handle);
            this.handle = null;
        }
    }
}
/** Replay `path` onto this node's mesh — resolves the report. */
export async function replay(node, path, opts = {}) {
    const out = [null];
    check(await acall(ffi.replay, node.handle, path, opts.rate ?? 1.0, opts.allowCommandTopics ? 1 : 0, opts.topics ? opts.topics.join(',') : null, opts.prefix ?? null, out), 'replay');
    return {
        published: out[0].published, skippedCommand: out[0].skipped_command,
        skippedFilter: out[0].skipped_filter, failed: out[0].failed,
    };
}
/** Bag metadata parsed from the ABI's JSON blob. */
export function bagInfo(path) {
    const buf = Buffer.alloc(8192);
    const outLen = [0];
    check(ffi.bag_info(path, buf, buf.length, outLen), 'bag_info');
    return JSON.parse(buf.toString('utf8', 0, outLen[0]));
}
export class PresenceToken {
    handle;
    constructor(handle) {
        this.handle = handle;
    }
    async close() {
        if (this.handle) {
            await acall(ffi.presence_token_destroy, this.handle);
            this.handle = null;
        }
    }
}
export class PresenceWatcher {
    handle;
    cbPtr = null;
    draining = false;
    constructor(handle) {
        this.handle = handle;
    }
    static create(node, keyexpr, cb) {
        const queue = [];
        let draining = false;
        const drain = () => {
            draining = false;
            for (const [ke, st] of queue.splice(0)) {
                try {
                    cb(ke, st);
                }
                catch { /* user error */ }
            }
        };
        const cbPtr = koffi.register((keyexpr, state) => {
            queue.push([keyexpr, state === 1 ? 'up' : 'down']);
            if (!draining) {
                draining = true;
                queueMicrotask(drain);
            }
        }, koffi.pointer(ffi.PresenceCallback));
        const out = [null];
        const st = ffi.presence_watch(node.handle, keyexpr, cbPtr, null, out);
        try {
            check(st, 'presence_watch');
        }
        catch (e) {
            koffi.unregister(cbPtr);
            throw e;
        }
        const w = new PresenceWatcher(out[0]);
        w.cbPtr = cbPtr;
        return w;
    }
    async close() {
        if (this.handle) {
            await acall(ffi.presence_watch_destroy, this.handle);
            this.handle = null;
        }
        if (this.cbPtr !== null) {
            koffi.unregister(this.cbPtr);
            this.cbPtr = null;
        }
    }
}
export class Node extends HandleGuard {
    name;
    axes = new NodeAxes(this);
    handle;
    children = [];
    hookRefs = [];
    constructor(name, opts = {}) {
        super();
        this.name = name;
        const { listenEndpoints, connectEndpoints, domain = 0, multicast = true } = opts;
        if (opts.coordinateFile !== undefined) {
            const out = [null];
            if (listenEndpoints === undefined && connectEndpoints === undefined && domain === 0 && multicast) {
                check(ffi.coordinateFunction('uint32 robotos_node_create_from_file(str name, str file, _Out_ void **out)')(validText(name), validText(opts.coordinateFile), out), 'node startup coordinates');
            }
            else {
                check(ffi.coordinateFunction('uint32 robotos_node_create_with_coordinates(str name, str listen, str connect, uint16 domain, int multicast, str file, _Out_ void **out)')(validText(name), listenEndpoints ?? null, connectEndpoints ?? null, domain, multicast ? 1 : 0, validText(opts.coordinateFile), out), 'node startup coordinates');
            }
            this.handle = out[0];
        }
        else if (listenEndpoints === undefined && connectEndpoints === undefined
            && domain === 0 && multicast) {
            const out = [null];
            check(ffi.node_create(name, out), 'node_create');
            this.handle = out[0];
        }
        else {
            const out = [null];
            check(ffi.node_create_with_transport(name, listenEndpoints ?? null, connectEndpoints ?? null, domain, multicast ? 1 : 0, out), 'node_create_with_transport');
            this.handle = out[0];
        }
    }
    /** Read-only inspection. Tracked so close cannot free the node during an RPC. */
    axesSnapshotJson(ownerUuid, frameId, timeoutMs = 3000) {
        if (this._closed)
            return Promise.reject(new RobotosError(5, 'node closed'));
        if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60000)
            return Promise.reject(new Error('timeout must be 1..60000 ms'));
        const owner = ownerUuid === undefined ? null : validText(ownerUuid);
        const id = frameId === undefined ? null : validText(frameId);
        const fn = ffi.coordinateFunction('uint32 robotos_node_axes_json(void *node, str owner, str frame, uint32 timeout_ms, _Out_ void *buf, size_t cap, _Out_ size_t *length)');
        return this.track((async () => {
            let cap = 4096;
            for (let attempt = 0; attempt < 4; attempt++) {
                const buf = Buffer.alloc(cap);
                const length = [0];
                const status = await acall(fn, this.handle, owner, id, timeoutMs, buf, buf.length, length);
                const need = Number(length[0]);
                if (status === 14 && need >= cap) {
                    if (need > 4 * 1024 * 1024)
                        throw new Error('axes snapshot exceeds limit');
                    cap = need + 1;
                    continue;
                }
                check(status, 'axes snapshot');
                return JSON.parse(buf.toString('utf8', 0, need));
            }
            throw new Error('axes snapshot kept growing; retry query');
        })());
    }
    declareCoordinateFrame(id, profile) {
        if (this._closed)
            throw new RobotosError(5, 'node closed');
        if (profile !== undefined && !(profile instanceof Convention))
            throw new Error('expected Convention');
        const codes = { '+X': 1, '-X': -1, '+Y': 2, '-Y': -2, '+Z': 3, '-Z': -3 };
        const out = [null];
        const create = ffi.coordinateFunction('uint32 robotos_node_declare_frame(void *node, str id, int32 up, int32 forward, _Out_ void **out)');
        check(create(this.handle, validText(id), profile ? codes[profile.up_axis] : 0, profile?.forward_axis ? codes[profile.forward_axis] : 0, out), 'declare frame');
        ffi.coordinateFunction('void robotos_frame_destroy(void *frame)')(out[0]);
    }
    createPublisherWithFrames(topic, type, bindings) {
        if (this._closed)
            throw new RobotosError(5, 'node closed');
        const native = nativeBindings(bindings);
        try {
            const out = [null];
            check(endpointFunction(false)(this.handle, validText(topic), schemaId(type), native.rows, native.rows.length, out), 'create publisher with frames');
            const publisher = new Publisher(out[0], type);
            this.children.push(publisher);
            return publisher;
        }
        finally {
            native.close();
        }
    }
    createSubscriberWithFrames(topic, type, bindings, timeoutMs = 3000) {
        if (this._closed)
            return Promise.reject(new RobotosError(5, 'node closed'));
        if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60000)
            return Promise.reject(new Error('timeout must be 1..60000 ms'));
        return this.track((async () => {
            const native = nativeBindings(bindings);
            try {
                const out = [null];
                check(await acall(endpointFunction(true), this.handle, validText(topic), schemaId(type), native.rows, native.rows.length, timeoutMs, out), 'create subscriber with frames');
                const subscriber = new Subscriber(out[0], type);
                this.children.push(subscriber);
                return subscriber;
            }
            finally {
                native.close();
            }
        })());
    }
    createPublisher(topic, type) {
        const out = [null];
        check(ffi.publisher_create(this.handle, topic, schemaId(type), out), 'create_publisher');
        const p = new Publisher(out[0], type);
        this.children.push(p);
        return p;
    }
    createSubscriber(topic, type) {
        const out = [null];
        check(ffi.subscriber_create(this.handle, topic, schemaId(type), out), 'create_subscriber');
        const s = new Subscriber(out[0], type);
        this.children.push(s);
        return s;
    }
    // ---- services (unary RPC) ---------------------------------------------------
    createService(name, reqType, respType, handler) {
        const svc = Service.create(this, name, reqType, respType, handler);
        this.children.push(svc);
        return svc;
    }
    /** Unary client call — resolves the decoded reply or rejects with
     * RobotosError (UNAVAILABLE until the queryable propagates — retry
     * with backoff). Runs on a libuv worker so the loop stays live. */
    async call(name, reqType, respType, req, timeoutMs = 5000) {
        const data = Buffer.from(encodeMsg(reqType, req));
        const out = [null];
        const st = await this.track(new Promise((resolve, reject) => {
            ffi.client_call.async(this.handle, name, schemaId(reqType), schemaId(respType), data, data.length, timeoutMs, out, (err, r) => err ? reject(err) : resolve(r));
        }));
        check(st, `call ${name}`);
        try {
            const bytes = koffi.decode(out[0].data, 'uint8', Number(out[0].len));
            return decodeMsg(respType, Uint8Array.from(bytes));
        }
        finally {
            ffi.message_free(out[0]);
        }
    }
    // ---- parameters (ADR 0011) ---------------------------------------------------
    declareParam(name, value, opts = {}) {
        const kind = paramKind(value);
        const desc = paramDesc(opts);
        const fn = kind === 'string'
            ? ffi.param_declare_string
            : ffi[`param_declare_${kind}`];
        const v = kind === 'bool' ? (value ? 1 : 0) : value;
        check(fn(this.handle, name, v, desc), `declareParam ${name}`);
    }
    /** Probe all four scalar kinds when `kind` is omitted — NOT_FOUND
     * only propagates if none match. */
    paramGet(name, kind) {
        for (const k of kind ? [kind] : PARAM_KINDS) {
            let st;
            let val;
            if (k === 'string') {
                const buf = Buffer.alloc(1024);
                const outLen = [0];
                st = ffi.param_get_string(this.handle, name, buf, 1024, outLen);
                val = buf.toString('utf8', 0, outLen[0]);
            }
            else {
                const out = [0];
                st = ffi[`param_get_${k}`](this.handle, name, out);
                val = k === 'bool' ? Boolean(out[0])
                    : typeof out[0] === 'bigint' ? Number(out[0]) : out[0];
            }
            if (st === 0)
                return val;
            if (st !== 1)
                check(st, `paramGet ${name}`); // not type mismatch
        }
        throw new RobotosError(1, `paramGet ${name}: wrong kind or missing`);
    }
    paramSet(name, value) {
        const kind = paramKind(value);
        const fn = kind === 'string'
            ? ffi.param_set_string
            : ffi[`param_set_${kind}`];
        const v = kind === 'bool' ? (value ? 1 : 0) : value;
        check(fn(this.handle, name, v), `paramSet ${name}`);
    }
    setAllowRemoteParams(allow) {
        ffi.param_allow_remote(this.handle, allow ? 1 : 0);
    }
    /** Pre-commit veto — runs inside set() after descriptor checks.
     * `fn(name, type, newValue, oldValue)` returns true to accept;
     * false/throw rejects the set (caller sees the error). Must not
     * call back into the params API — the table lock is held. */
    onParamSet(fn) {
        const cbPtr = koffi.register((name, ty, nv, ov, _ud) => {
            try {
                return fn(name, ty, nv, ov) ? 0 : 1;
            }
            catch {
                return 1;
            }
        }, koffi.pointer(ffi.ParamSetCallback));
        check(ffi.param_on_set(this.handle, cbPtr, null), 'onParamSet');
        this.hookRefs.push(cbPtr);
    }
    // ---- lifecycle (ADR 0012) --------------------------------------------------
    lifecycleState() {
        return ffi.lifecycle_get(this.handle);
    }
    configure() { check(ffi.lifecycle_configure(this.handle), 'configure'); }
    activate() { check(ffi.lifecycle_activate(this.handle), 'activate'); }
    deactivate() { check(ffi.lifecycle_deactivate(this.handle), 'deactivate'); }
    cleanup() { check(ffi.lifecycle_cleanup(this.handle), 'cleanup'); }
    setAllowRemoteLifecycle(allow) {
        ffi.lifecycle_allow_remote(this.handle, allow ? 1 : 0);
    }
    /** Transition hook — `fn` runs inside the transition; false/throw
     * fails it and the node enters Error (recover via cleanup()). */
    onLifecycle(transition, fn) {
        const WHICH = { configure: 0, activate: 1, deactivate: 2, cleanup: 3 };
        const cbPtr = koffi.register((_ud) => {
            try {
                return fn() === false ? 1 : 0;
            }
            catch {
                return 1;
            }
        }, koffi.pointer(ffi.LifecycleCallback));
        check(ffi.lifecycle_on(this.handle, WHICH[transition], cbPtr, null), `onLifecycle ${transition}`);
        this.hookRefs.push(cbPtr);
    }
    // ---- actions + record/replay -------------------------------------------------
    createAction(name, goalType, feedbackType, resultType, handler) {
        const srv = ActionServer.create(this, name, goalType, feedbackType, resultType, handler);
        this.children.push(srv);
        return srv;
    }
    actionClient(name, goalType, feedbackType, resultType) {
        const cli = ActionClient.create(this, name, goalType, feedbackType, resultType);
        this.children.push(cli);
        return cli;
    }
    recorder(topics, path, label = '') {
        const rec = Recorder.create(this, topics, path, label);
        this.children.push(rec);
        return rec;
    }
    replay(path, opts) {
        return replay(this, path, opts);
    }
    /** Presence graph as JSON — `{nodes:[{uuid,name,lifecycle,
     * endpoints:[{topic,kind,schema,qos}]}]}`. Runs on a libuv worker;
     * `settleMs` waits for announcements first. */
    async graphJson(settleMs = 1600) {
        const need = [0];
        await acall(ffi.node_graph_json, this.handle, settleMs, null, 0, need);
        const buf = Buffer.alloc(Number(need[0]) + 1);
        const st = await acall(ffi.node_graph_json, this.handle, settleMs, buf, buf.length, need);
        check(st, 'graph_json');
        return JSON.parse(buf.toString('utf8', 0, Number(need[0])));
    }
    // ---- presence (zenoh liveliness) -----------------------------------------
    /** One-shot — keyexprs of liveliness tokens alive now. Client mode
     * (ROBOTOS_MODE=client) is required through a remote listener. */
    presenceGet(keyexpr = 'robotos/0/presence/*') {
        const alive = [];
        const cb = (ke, state) => {
            if (state === 1 && ke)
                alive.push(ke);
        };
        const count = [0];
        check(ffi.presence_get(this.handle, keyexpr, cb, null, count), 'presence_get');
        return alive;
    }
    presenceWatch(keyexpr, cb) {
        const w = PresenceWatcher.create(this, keyexpr, cb);
        this.children.push(w);
        return w;
    }
    /** Declare this node present — session-backed, dies with the
     * transport. Hold the token while discoverable. */
    presenceDeclare(keyexpr) {
        const out = [null];
        check(ffi.presence_declare(this.handle, keyexpr, out), 'presence_declare');
        const t = new PresenceToken(out[0]);
        this.children.push(t);
        return t;
    }
    shutdown() {
        if (this.handle)
            ffi.node_shutdown(this.handle);
    }
    /** Async like all destroys — session teardown can join a delivery
     * task that is parked in the koffi relay, so the main loop must
     * stay free to service pending callbacks. */
    async close() {
        await this.drain();
        if (this.handle)
            await acall(ffi.node_shutdown, this.handle);
        const children = this.children;
        this.children = [];
        await Promise.all(children.map(c => c.close()));
        if (this.handle) {
            await acall(ffi.node_destroy, this.handle);
            this.handle = null;
        }
    }
    static version() { return ffi.get_version(); }
    static abiVersion() { return ffi.abi_version(); }
}
export { BasisChange, Frame, Convention, FrameVector, Directions, Axes, UndefinedDirection, UnsupportedTransform } from "./coordinates.js";
export { NodeAxes } from "./node_axes.js";
