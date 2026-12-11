import { Frame } from './coordinates.js';
export type FrameBindings = Readonly<Record<string, Frame>>;
export declare function nativeBindings(bindings: FrameBindings): {
    rows: any[];
    close: () => void;
};
export declare function endpointFunction(subscriber: boolean): any;
