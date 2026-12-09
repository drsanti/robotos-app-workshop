// Pure telemetry state; no hardware access or synthetic samples.
const MODALITY = { 1: "imu", 2: "kws" };
const AI_KIND = { 0: "result", 1: "enter", 2: "exit", 3: "recognition", 4: "status" };

export function createTelemetry(now=Date.now){
  let board=null,battery=null,imu=null,mic=null,ai=null,led=null,lastAck=null,boardAt=null;
  let aiHistory=[],params={};
  let imuTimes=[],micTimes=[];
  const finite=v=>typeof v==="number"&&Number.isFinite(v)?v:null;
  const string=v=>typeof v==="string"&&v.length?v:null;
  const vector=v=>v&&typeof v==="object"?[finite(v.x),finite(v.y),finite(v.z)]:null;
  const cap=mask=>board?.capabilities!=null&&(board.capabilities&mask)!==0;
  const prune=(a,t)=>{while(a.length&&(a[0]<t-5000||a.length>1024))a.shift();return a;};
  const rate=(a,t)=>prune(a,t).length/5;
  const fresh=(v,t)=>v!=null&&t-v<=10000;
  function ingest(kind,d){
    if(!d||typeof d!=="object")return;
    const t=now();
    if(kind==="board"){
      const uuid=string(d.uuid);
      if(board&&uuid!==board.uuid){battery=null;imu=null;mic=null;ai=null;aiHistory=[];led=null;lastAck=null;params={};imuTimes=[];micTimes=[];}
      const uptime=d.uptimeNs==null?NaN:Number(d.uptimeNs);
      board={uuid,model:string(d.hwModel),firmware:string(d.fwVersion),capabilities:finite(d.caps),uptimeSeconds:Number.isFinite(uptime)&&uptime>=0?uptime/1e9:null};
      boardAt=t;
      if(!cap(4)){imu=null;imuTimes=[];}
      if(!cap(2)){mic=null;micTimes=[];}
    }else if(kind==="battery"&&board&&cap(16)){
      const pct=finite(d.pct);
      battery={percent:pct!=null&&pct>=0&&pct<=100?pct:null,millivolts:finite(d.mv),receivedAt:t};
    }else if(kind==="imu"&&cap(4)){
      imu={acceleration:vector(d.acceleration),angularVelocity:vector(d.angularVelocity),receivedAt:t};imuTimes.push(t);prune(imuTimes,t);
    }else if(kind==="mic"&&cap(2)){
      const rms=finite(d.rms),peak=finite(d.peak);
      mic={rms,peak,dbfs:rms!=null&&rms>0&&rms<=32767?20*Math.log10(rms/32767):null,clipped:typeof d.clipped==="boolean"?d.clipped:null,receivedAt:t};micTimes.push(t);prune(micTimes,t);
    }else if(kind==="ai"){
      const scores=Array.isArray(d.scores)?d.scores.map(finite).filter(v=>v!=null):[];
      const ev={
        modelId:string(d.modelId),modelVersion:string(d.modelVersion),
        generation:finite(d.generation),
        modality:MODALITY[d.modality]??"unknown",
        kind:AI_KIND[d.kind]??"unknown",
        tensorIndex:finite(d.tensorIndex),classCount:finite(d.classCount),
        role:finite(d.role),policy:finite(d.policy),
        classId:string(d.classId),className:string(d.className),
        score:finite(d.score),inferUs:finite(d.inferUs),
        scores,receivedAt:t
      };
      ai=ev;
      aiHistory=[ev,...aiHistory].slice(0,20);
    }else if(kind==="ledState"&&cap(1)){
      led={r:finite(d.r)??0,g:finite(d.g)??0,b:finite(d.b)??0,receivedAt:t};
    }else if(kind==="paramEvent"){
      const name=string(d.name);
      if(name){
        const rev=d.revision==null?0:Number(d.revision);
        params={...params,[name]:{name,value:typeof d.value==="string"?d.value:"",type:typeof d.type==="string"?d.type:"",rc:finite(d.rc)??0,revision:Number.isFinite(rev)?rev:0,receivedAt:t}};
      }
    }else if(kind==="cmdAck"){
      const seq=d.reqSeq==null?0:Number(d.reqSeq);
      lastAck={msgType:finite(d.msgType)??0,reqSeq:Number.isFinite(seq)?seq:0,rc:finite(d.rc)??0,detail:typeof d.detail==="string"?d.detail:"",receivedAt:t};
    }
  }
  function snapshot(){
    const t=now();
    const times=[boardAt,battery?.receivedAt,imu?.receivedAt,mic?.receivedAt,ai?.receivedAt].filter(v=>v!=null);
    const receivedAt=times.length?Math.max(...times):null;
    return {source:"hardware",board,boardAt,battery,imu,mic,ai,aiHistory,led,lastAck,params,receivedAt,status:!board?"waiting":fresh(receivedAt,t)?"recent":"stale",imuRateHz:rate(imuTimes,t),micRateHz:rate(micTimes,t),serverTime:t};
  }
  return {ingest,snapshot};
}
