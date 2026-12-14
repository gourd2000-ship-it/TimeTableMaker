import { expose } from 'comlink';
import type { SearchRequest, SearchResponse } from './protocol';
import { solveChain } from '../core/solver/chainSwap';
const cancelled=new Set<string>();
const api={ cancel(id:string){cancelled.add(id);}, async search(request:SearchRequest):Promise<SearchResponse>{if(request.project&&request.chain){if(request.project.version!==request.baseVersion)return {requestId:request.requestId,baseVersion:request.baseVersion,status:'STALE'};const result=await solveChain(request.project,{...request.chain,timeoutMs:request.timeoutMs??2000},()=>cancelled.has(request.requestId));cancelled.delete(request.requestId);return {requestId:request.requestId,baseVersion:request.baseVersion,...result};}const start=Date.now(); const timeout=request.timeoutMs ?? 2000; const work=request.workMs ?? 0; while(Date.now()-start<work){if(cancelled.delete(request.requestId)) return {...request,status:'CANCELLED'}; if(Date.now()-start>=timeout) return {...request,status:'TIMEOUT'}; await new Promise(resolve=>setTimeout(resolve,10));} if(cancelled.delete(request.requestId)) return {...request,status:'CANCELLED'}; return {...request,status:'DEPTH_LIMIT'}; }};
export type SearchWorker=typeof api;
expose(api);
