export type SignedAxis = '+X' | '-X' | '+Y' | '-Y' | '+Z' | '-Z';
export type Components = readonly [number, number, number];
export declare class UndefinedDirection extends Error {
}
export declare class UnsupportedTransform extends Error {
}
export declare class Convention {
    readonly up_axis: SignedAxis;
    readonly forward_axis: SignedAxis | null;
    readonly definition_hash: string;
    readonly handedness = "right";
    readonly length_unit = "m";
    readonly angle_unit = "rad";
    readonly version = 1;
    constructor(up_axis: SignedAxis, forward_axis?: SignedAxis | null);
    static preset(name: string): Convention;
}
export declare class Frame {
    readonly domain: number;
    readonly namespace: string;
    readonly authority: string;
    readonly frame_id: string;
    readonly convention: Convention;
    readonly directions: Directions;
    readonly dirs: Directions;
    readonly axes: Axes;
    constructor(domain: number, namespace: string, authority: string, frame_id: string, convention: Convention);
    equals(other: Frame): boolean;
}
export declare class FrameVector {
    readonly frame: Frame;
    readonly components: Components;
    constructor(frame: Frame, components: Components);
    expressed_in(target: Frame): FrameVector;
}
export declare class Axes {
    private readonly frame;
    constructor(frame: Frame);
    get X(): FrameVector;
    get Y(): FrameVector;
    get Z(): FrameVector;
}
export declare class Directions {
    private readonly frame;
    constructor(frame: Frame);
    private resolve;
    get FORWARD(): FrameVector;
    get BACKWARD(): FrameVector;
    get LEFT(): FrameVector;
    get RIGHT(): FrameVector;
    get UP(): FrameVector;
    get DOWN(): FrameVector;
    get F(): FrameVector;
    get B(): FrameVector;
    get L(): FrameVector;
    get R(): FrameVector;
    get U(): FrameVector;
    get D(): FrameVector;
}
type Matrix3 = readonly (readonly number[])[];
export declare class BasisChange {
    readonly matrix: Matrix3;
    constructor(source: Convention, target: Convention);
    vector(value: readonly number[]): Components;
    /** Re-express child-to-parent active rotation as C_parent R C_child^-1; xyzw. */
    quaternion(child: BasisChange, value: readonly number[]): readonly [number, number, number, number];
    /** 3x3 vector covariance, not a pose/Euler-angle covariance converter. */
    vector_covariance(value: Matrix3): Matrix3;
}
export {};
