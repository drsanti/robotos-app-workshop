export const runtime = "nodejs";
export async function POST(request: Request) {
  // The initial workshop server is local-only. Reject cross-origin writes.
  if (request.headers.get("host") !== "127.0.0.1:3000" || request.headers.get("origin") !== "http://127.0.0.1:3000") {
    return Response.json({error:"Forbidden origin"}, {status:403});
  }
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
    return Response.json({error:"Expected JSON"}, {status:415});
  if (Number(request.headers.get("content-length")) > 1024)
    return Response.json({error:"Request too large"}, {status:413});
  const reader=request.body?.getReader();
  if(!reader)return Response.json({error:"Missing body"},{status:400});
  const decoder=new TextDecoder();
  let body="",total=0;
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>1024){await reader.cancel();return Response.json({error:"Request too large"},{status:413});}
      body+=decoder.decode(value,{stream:true});
    }
    body+=decoder.decode();
    const response = await fetch("http://127.0.0.1:3001/audio", {
      method:"POST", headers:{"Content-Type":"application/json"}, body, signal:AbortSignal.timeout(2500)
    });
    return Response.json(await response.json(), {status:response.status});
  } catch {
    return Response.json({error:"Gateway unavailable or command outcome unknown; do not retry automatically"}, {status:503});
  }
}
