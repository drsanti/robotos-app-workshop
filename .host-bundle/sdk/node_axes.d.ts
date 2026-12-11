import type { Node } from './index.js';
import { Frame, Convention, type SignedAxis } from './coordinates.js';
export declare function validText(value: string): string;
interface ConventionInfo {
    version: number;
    up_axis: SignedAxis;
    forward_axis: SignedAxis | null;
    definition_hash: string;
    handedness: string;
    length_unit: string;
    angle_unit: string;
}
interface Descriptor {
    domain: number;
    namespace: string;
    authority: string;
    frame_id: string;
    convention: ConventionInfo;
    source: string;
}
export interface AxesSnapshot {
    version: number;
    node_uuid: string;
    domain: number;
    namespace: string;
    default_convention: ConventionInfo;
    frames: Descriptor[];
    revision: number;
    default_source: string;
    publishers: {
        topic: string;
        schema_id: string;
        bindings: {
            quantity: string;
            frame: {
                domain: number;
                namespace: string;
                authority: string;
                frame_id: string;
                definition_hash: string;
            };
        }[];
    }[];
}
export declare class NodeAxes {
    private readonly node;
    constructor(node: Node);
    snapshot(ownerUuid?: string, frameId?: string, timeoutMs?: number): Promise<AxesSnapshot>;
    list_frames(ownerUuid?: string, timeoutMs?: number): Promise<Frame[]>;
    get_frame(frameId: string, ownerUuid?: string, timeoutMs?: number): Promise<Frame>;
    default_convention(ownerUuid?: string, timeoutMs?: number): Promise<Convention>;
    declare_frame(frameId: string, profile?: Convention): Promise<Frame>;
}
export {};
