import koffi from 'koffi';
import * as ffi from './ffi.js';
import { Frame } from './coordinates.js';
import { validText } from './node_axes.js';
const Binding = koffi.struct('robotos_frame_binding', { struct_size: 'uint32', quantity: 'str', frame: 'void *' });
export function nativeBindings(bindings) {
    const entries = Object.entries(bindings);
    if (entries.length < 1 || entries.length > 8)
        throw new Error('expected 1..8 quantity-to-Frame bindings');
    const create = ffi.coordinateFunction('uint32 robotos_frame_create(uint32 domain, str ns, str owner, str id, int32 up, int32 forward, _Out_ void **out)');
    const destroy = ffi.coordinateFunction('void robotos_frame_destroy(void *frame)');
    const rows = [], handles = [];
    const close = () => { for (const handle of handles.splice(0))
        destroy(handle); };
    const codes = { '+X': 1, '-X': -1, '+Y': 2, '-Y': -2, '+Z': 3, '-Z': -3 };
    try {
        for (const [quantity, frame] of entries) {
            if (!(frame instanceof Frame))
                throw new Error('binding must be a Frame');
            validText(quantity);
            const out = [null], c = frame.convention;
            const status = create(frame.domain, frame.namespace, frame.authority, frame.frame_id, codes[c.up_axis], c.forward_axis ? codes[c.forward_axis] : 0, out);
            if (status !== 0)
                throw new Error(`binding frame: native status ${status}`);
            handles.push(out[0]);
            rows.push({ struct_size: koffi.sizeof(Binding), quantity, frame: out[0] });
        }
        return { rows, close };
    }
    catch (e) {
        close();
        throw e;
    }
}
export function endpointFunction(subscriber) {
    return ffi.coordinateFunction(subscriber
        ? 'uint32 robotos_subscriber_create_with_frames(void *node, str topic, str schema, const robotos_frame_binding *bindings, size_t count, uint32 timeout_ms, _Out_ void **out)'
        : 'uint32 robotos_publisher_create_with_frames(void *node, str topic, str schema, const robotos_frame_binding *bindings, size_t count, _Out_ void **out)');
}
