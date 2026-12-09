export type WaveCommand = { channel: number; shape: number; cycles: number; freqHz: number; amplitude: number; offset: number; phaseDeg: number; enable: boolean };
export function makeWaveCommand(input: unknown): WaveCommand;
