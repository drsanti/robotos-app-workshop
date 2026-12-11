import { Frame, Convention } from './coordinates.js';
export function validText(value) {
    if (typeof value !== 'string' || !value || value.includes('\0'))
        throw new Error('expected nonempty string without NUL');
    return value;
}
function convention(c) {
    if (c.version !== 1 || c.handedness !== 'right' || c.length_unit !== 'm' || c.angle_unit !== 'rad')
        throw new Error('unsupported convention metadata');
    const value = new Convention(c.up_axis, c.forward_axis);
    if (value.definition_hash !== c.definition_hash)
        throw new Error('invalid convention hash');
    return value;
}
function frame(d) { return new Frame(d.domain, d.namespace, d.authority, d.frame_id, convention(d.convention)); }
export class NodeAxes {
    node;
    constructor(node) {
        this.node = node;
    }
    async snapshot(ownerUuid, frameId, timeoutMs = 3000) {
        return this.node.axesSnapshotJson(ownerUuid, frameId, timeoutMs);
    }
    async list_frames(ownerUuid, timeoutMs = 3000) {
        return (await this.snapshot(ownerUuid, undefined, timeoutMs)).frames.map(frame);
    }
    async get_frame(frameId, ownerUuid, timeoutMs = 3000) {
        return frame((await this.snapshot(ownerUuid, validText(frameId), timeoutMs)).frames[0]);
    }
    async default_convention(ownerUuid, timeoutMs = 3000) {
        return convention((await this.snapshot(ownerUuid, undefined, timeoutMs)).default_convention);
    }
    async declare_frame(frameId, profile) {
        this.node.declareCoordinateFrame(validText(frameId), profile);
        return this.get_frame(frameId);
    }
}
