// koffi bindings for librobotos_ffi (private — use index.ts).
//
// Library discovery order:
//   1. bundled native/<os>-<arch>/librobotos_ffi.* (npm package)
//   2. $ROBOTOS_FFI_LIB explicit path
//   3. cargo target dir (dev checkout)
import koffi from 'koffi';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const LIB_NAME = {
    darwin: 'librobotos_ffi.dylib',
    linux: 'librobotos_ffi.so',
    win32: 'robotos_ffi.dll',
};
function findLib() {
    const name = LIB_NAME[process.platform] ?? 'librobotos_ffi.so';
    const here = dirname(fileURLToPath(import.meta.url));
    const candidates = [
        join(here, '..', 'native', `${process.platform}-${process.arch}`, name),
        join(here, '..', '..', 'native', `${process.platform}-${process.arch}`, name),
    ];
    const env = process.env.ROBOTOS_FFI_LIB;
    if (env)
        candidates.unshift(env);
    // dev: <repo>/sdk/typescript/src → <repo>/target/{release,debug}
    const repo = join(here, '..', '..', '..');
    for (const prof of ['release', 'debug'])
        candidates.push(join(repo, 'target', prof, name));
    for (const c of candidates)
        if (existsSync(c))
            return c;
    throw new Error(`librobotos_ffi not found; searched: ${candidates.join(', ')}`);
}
export const lib = koffi.load(findLib());
// ---- types ---------------------------------------------------------------
export const MsgMeta = koffi.struct('robotos_msg_meta', {
    struct_size: 'uint32',
    publisher_uuid: koffi.array('char', 37),
    sequence: 'uint64',
    timestamp_ns: 'uint64',
});
export const Message = koffi.struct('robotos_message', {
    struct_size: 'uint32',
    data: koffi.pointer('uint8'),
    len: 'size_t',
    meta: MsgMeta,
});
export const MessageCallback = koffi.proto('void robotos_message_callback_t(uint8_t *data, size_t len, robotos_msg_meta *meta, void *user)');
export const PresenceCallback = koffi.proto('void robotos_presence_callback_t(str keyexpr, uint32 state, void *user)');
export const ParamSetCallback = koffi.proto('int robotos_param_set_cb_t(str name, int value_type, str new_value, str old_value, void *user)');
export const LifecycleCallback = koffi.proto('int robotos_lifecycle_cb_t(void *user)');
export const ServiceHandler = koffi.proto('uint32 robotos_service_handler_t(uint8_t *req, size_t req_len, uint8_t *resp, size_t resp_cap, size_t *resp_len_out, void *user)');
export const ParamDescriptor = koffi.struct('robotos_param_descriptor', {
    struct_size: 'uint32',
    description: 'str',
    read_only: 'uint8',
    has_range: 'uint8',
    range_min: 'double',
    range_max: 'double',
});
// ---- functions ------------------------------------------------------------
export const abi_version = lib.func('uint32 robotos_abi_version(void)');
export const get_version = lib.func('const char *robotos_get_version(void)');
export const last_error = lib.func('const char *robotos_last_error(void)');
export const node_create = lib.func('uint32 robotos_node_create(str name, _Out_ void **out)');
export const node_create_with_transport = lib.func('uint32 robotos_node_create_with_transport(str name, str listen, str connect, uint16 domain, int multicast, _Out_ void **out)');
export const node_shutdown = lib.func('uint32 robotos_node_shutdown(void *node)');
export const node_graph_json = lib.func('uint32 robotos_node_graph_json(void *node, uint32 settle_ms, _Out_ void *buf, size_t buf_cap, _Out_ size_t *out_len)');
export const node_destroy = lib.func('void robotos_node_destroy(void *node)');
export const publisher_create = lib.func('uint32 robotos_publisher_create(void *node, str topic, str schema_id, _Out_ void **out)');
export const publish = lib.func('uint32 robotos_publish(void *pub, const uint8_t *data, size_t len)');
export const publisher_destroy = lib.func('void robotos_publisher_destroy(void *pub)');
export const subscriber_create = lib.func('uint32 robotos_subscriber_create(void *node, str topic, str schema_id, _Out_ void **out)');
export const subscriber_recv_owned = lib.func('uint32 robotos_subscriber_recv_owned(void *sub, _Out_ robotos_message *msg, uint32 timeout_ms)');
export const message_free = lib.func('void robotos_message_free(robotos_message *msg)');
export const subscriber_set_callback = lib.func('uint32 robotos_subscriber_set_callback(void *sub, robotos_message_callback_t *cb, void *user)');
export const subscriber_clear_callback = lib.func('uint32 robotos_subscriber_clear_callback(void *sub)');
export const subscriber_destroy = lib.func('void robotos_subscriber_destroy(void *sub)');
export const presence_get = lib.func('uint32 robotos_presence_get(void *node, str keyexpr, robotos_presence_callback_t *cb, void *user, _Out_ size_t *count)');
export const presence_watch = lib.func('uint32 robotos_presence_watch(void *node, str keyexpr, robotos_presence_callback_t *cb, void *user, _Out_ void **out)');
export const presence_watch_destroy = lib.func('void robotos_presence_watch_destroy(void *watch)');
export const presence_declare = lib.func('uint32 robotos_presence_declare(void *node, str keyexpr, _Out_ void **out)');
export const presence_token_destroy = lib.func('void robotos_presence_token_destroy(void *token)');
// ---- services ---------------------------------------------------------------
export const service_create = lib.func('uint32 robotos_service_create(void *node, str name, str req_schema, str resp_schema, robotos_service_handler_t *handler, void *user, _Out_ void **out)');
export const service_destroy = lib.func('void robotos_service_destroy(void *service)');
export const client_call = lib.func('uint32 robotos_client_call(void *node, str name, str req_schema, str resp_schema, const uint8_t *req, size_t req_len, uint32 timeout_ms, _Out_ robotos_message *reply)');
// ---- parameters --------------------------------------------------------------
export const param_allow_remote = lib.func('void robotos_param_allow_remote(void *node, int allow)');
const paramDecl = (t, ct) => lib.func(`uint32 robotos_param_declare_${t}(void *node, str name, ${ct} initial, robotos_param_descriptor *desc)`);
const paramGet = (t, ct) => lib.func(`uint32 robotos_param_get_${t}(void *node, str name, _Out_ ${ct} *out)`);
const paramSet = (t, ct) => lib.func(`uint32 robotos_param_set_${t}(void *node, str name, ${ct} value)`);
export const param_declare_i64 = paramDecl('i64', 'int64');
export const param_get_i64 = paramGet('i64', 'int64');
export const param_set_i64 = paramSet('i64', 'int64');
export const param_declare_f64 = paramDecl('f64', 'double');
export const param_get_f64 = paramGet('f64', 'double');
export const param_set_f64 = paramSet('f64', 'double');
export const param_declare_bool = paramDecl('bool', 'int');
export const param_get_bool = paramGet('bool', 'int');
export const param_set_bool = paramSet('bool', 'int');
export const param_declare_string = lib.func('uint32 robotos_param_declare_string(void *node, str name, str initial, robotos_param_descriptor *desc)');
export const param_get_string = lib.func('uint32 robotos_param_get_string(void *node, str name, uint8_t *buf, size_t cap, _Out_ size_t *out_len)');
export const param_set_string = lib.func('uint32 robotos_param_set_string(void *node, str name, str value)');
export const param_on_set = lib.func('uint32 robotos_param_on_set(void *node, robotos_param_set_cb_t *cb, void *user)');
// ---- lifecycle (ADR 0012) ---------------------------------------------------
export const lifecycle_get = lib.func('uint32 robotos_lifecycle_get(void *node)');
export const lifecycle_configure = lib.func('uint32 robotos_lifecycle_configure(void *node)');
export const lifecycle_activate = lib.func('uint32 robotos_lifecycle_activate(void *node)');
export const lifecycle_deactivate = lib.func('uint32 robotos_lifecycle_deactivate(void *node)');
export const lifecycle_cleanup = lib.func('uint32 robotos_lifecycle_cleanup(void *node)');
export const lifecycle_allow_remote = lib.func('void robotos_lifecycle_allow_remote(void *node, int allow)');
export const lifecycle_on = lib.func('uint32 robotos_lifecycle_on(void *node, int which, robotos_lifecycle_cb_t *cb, void *user)');
// ---- actions ----------------------------------------------------------------
export const ActionHandler = koffi.proto('uint32 robotos_action_handler_t(uint8_t *goal, size_t goal_len, void *goal_ctx, uint8_t *result, size_t result_cap, size_t *result_len_out, void *user)');
export const action_server_create = lib.func('uint32 robotos_action_server_create(void *node, str name, robotos_action_handler_t *handler, void *user, _Out_ void **out)');
export const action_server_destroy = lib.func('void robotos_action_server_destroy(void *server)');
export const goal_cancel_requested = lib.func('int robotos_goal_cancel_requested(void *ctx)');
export const goal_send_feedback = lib.func('uint32 robotos_goal_send_feedback(void *ctx, const uint8_t *data, size_t len)');
export const action_client_create = lib.func('uint32 robotos_action_client_create(void *node, str name, _Out_ void **out)');
export const action_client_destroy = lib.func('void robotos_action_client_destroy(void *client)');
export const action_send_goal = lib.func('uint32 robotos_action_send_goal(void *client, const uint8_t *goal, size_t goal_len, uint32 timeout_ms, uint8_t *goal_id_buf, size_t goal_id_cap, _Out_ size_t *out_len)');
export const action_cancel = lib.func('uint32 robotos_action_cancel(void *client, str goal_id, uint32 timeout_ms, _Out_ uint32 *out_state)');
export const action_result = lib.func('uint32 robotos_action_result(void *client, str goal_id, uint32 timeout_ms, _Out_ uint32 *out_state, _Out_ robotos_message *out_result)');
export const action_feedback_recv = lib.func('uint32 robotos_action_feedback_recv(void *client, str goal_id, uint32 timeout_ms, _Out_ robotos_message *out_fb)');
// ---- record / replay -----------------------------------------------------------
export const ReplayReport = koffi.struct('robotos_replay_report', {
    published: 'uint64',
    skipped_command: 'uint64',
    skipped_filter: 'uint64',
    failed: 'uint64',
});
export const recorder_create = lib.func('uint32 robotos_recorder_create(void *node, str topics_csv, str path, str label, _Out_ void **out)');
export const recorder_count = lib.func('uint64 robotos_recorder_count(void *recorder)');
export const recorder_stop = lib.func('uint32 robotos_recorder_stop(void *recorder)');
export const recorder_destroy = lib.func('void robotos_recorder_destroy(void *recorder)');
export const replay = lib.func('uint32 robotos_replay(void *node, str path, double rate, int allow_cmd, str topics_csv, str prefix, _Out_ robotos_replay_report *out)');
export const bag_info = lib.func('uint32 robotos_bag_info(str path, uint8_t *buf, size_t cap, _Out_ size_t *out_len)');
const coordinateFunctions = new Map();
/** Lazy bindings retain compatibility with older libraries until this feature is used. */
export function coordinateFunction(signature) {
    let fn = coordinateFunctions.get(signature);
    if (!fn) {
        try {
            fn = lib.func(signature);
        }
        catch {
            throw new Error('coordinate discovery requires the rebuilt native library');
        }
        coordinateFunctions.set(signature, fn);
    }
    return fn;
}
