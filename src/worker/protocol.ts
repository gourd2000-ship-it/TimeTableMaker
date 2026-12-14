import type { ChangeSet, ProjectSnapshot } from '../core/schema';
import type { ChainRequest } from '../core/solver/chainSwap';
export type SearchStatus='FOUND'|'TIMEOUT'|'DEPTH_LIMIT'|'UNSATISFIABLE'|'CANCELLED'|'STALE';
export type SearchRequest={requestId:string;baseVersion:number;timeoutMs?:number;workMs?:number;project?:ProjectSnapshot;chain?:ChainRequest};
export type SearchResponse={requestId:string;baseVersion:number;status:SearchStatus;candidates?:ChangeSet[]};
