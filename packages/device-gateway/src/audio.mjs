// Narrow workshop WaveCmd contract; no free-running outputs or arbitrary fields.
export function makeWaveCommand(input){
  if(!input||typeof input!=="object"||Array.isArray(input))throw new Error("Expected a command object");
  if(input.action==="stop"&&Object.keys(input).length===1)return {channel:255,shape:0,cycles:1,freqHz:440,amplitude:0,offset:0.5,phaseDeg:0,enable:false};
  const {action,frequencyHz,amplitude,durationMs}=input;
  if(action!=="play"||Object.keys(input).some(k=>!["action","frequencyHz","amplitude","durationMs"].includes(k)))throw new Error("Unsupported action or field");
  if(!Number.isInteger(frequencyHz)||frequencyHz<200||frequencyHz>1000)throw new Error("Frequency must be an integer from 200 to 1000 Hz");
  if(typeof amplitude!=="number"||!Number.isFinite(amplitude)||amplitude<0.01||amplitude>0.15)throw new Error("Amplitude must be 0.01 to 0.15");
  if(!Number.isInteger(durationMs)||durationMs<100||durationMs>500)throw new Error("Duration must be 100 to 500 ms");
  return {channel:255,shape:0,cycles:Math.max(1,Math.floor(frequencyHz*durationMs/1000)),freqHz:frequencyHz,amplitude,offset:0.5,phaseDeg:0,enable:true};
}
