// In-process synthetic reference only. No listener, Worker binding, production
// credentials, publication route, authentication system, or network side effect.
import {readCanonicalDay} from './rp-186-schedule-delivery.mjs';

const ORIGIN='http://localhost';
const PATH='/reference/schedule';
const response=(status,body,extra={})=>new Response(JSON.stringify({
  mode:'synthetic-local-reference', ...body
}),{status,headers:{'content-type':'application/json; charset=utf-8',
  'cache-control':'no-store','x-content-type-options':'nosniff',...extra}});

// Trusted test-harness boundary. The mode flag is not authentication.
// Never mount this handler in a deployed application or pass a real database.
export function createLocalScheduleHandler({mode,db}={}){
  if(mode!=='synthetic-local-reference'||typeof db?.prepare!=='function')
    throw new Error('Synthetic local reference mode and fixture store required');
  return request=>{
    if(!(request instanceof Request))return response(400,{ok:false,code:'invalid-request'});
    const url=new URL(request.url);
    if(url.origin!==ORIGIN||url.pathname!==PATH)return response(404,{ok:false,code:'not-found'});
    if(request.method!=='GET')return response(405,{ok:false,code:'method-not-allowed'},{allow:'GET'});
    const params=url.searchParams;
    if([...params.keys()].length!==2||params.getAll('mosqueId').length!==1||params.getAll('date').length!==1)
      return response(400,{ok:false,code:'invalid-request'});
    const result=readCanonicalDay(db,params.get('mosqueId'),params.get('date'));
    if(!result.ok){
      const status=result.code==='invalid-request'?400:result.code==='unavailable'?503:422;
      return response(status,{ok:false,code:result.code});
    }
    return response(200,{ok:true,canonical:result.canonical,display:result.display,
      exportRows:result.exportRows,unsentPushCandidates:result.pushCandidates});
  };
}
