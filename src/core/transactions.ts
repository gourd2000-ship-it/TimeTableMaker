import { ChangeSet as ChangeSetSchema, ProjectSnapshot as SnapshotSchema, type ChangeSet, type ProjectSnapshot } from './schema';
import { evaluate } from './evaluator';
import { canShare } from './workflow';
export function preview(snapshot:ProjectSnapshot, change:ChangeSet):ProjectSnapshot {
 ChangeSetSchema.parse(change); if(snapshot.version!==change.baseVersion) throw new Error('기준 버전이 변경되었습니다');
 if(new Set(change.diffs.map(d=>d.placementId)).size!==change.diffs.length) throw new Error('배치가 중복되었습니다');
 let placements=[...snapshot.baseSchedule.placements];
 for(const d of change.diffs) { const current=placements.find(p=>p.id===d.placementId) ?? null; if(JSON.stringify(current)!==JSON.stringify(d.before) || (d.after && d.after.id!==d.placementId)) throw new Error('변경 전 배치가 일치하지 않습니다'); if(current && !d.after && (current.lockTime || current.lockRoom)) throw new Error('잠긴 배치는 해제할 수 없습니다'); placements=placements.filter(p=>p.id!==d.placementId); if(d.after) placements.push(d.after); }
 return SnapshotSchema.parse({...snapshot,baseSchedule:{placements}});
}
export function apply(snapshot:ProjectSnapshot, change:ChangeSet):ProjectSnapshot { if(snapshot.stage==='confirmed') throw new Error('확정본은 작업본으로 분기한 후 수정할 수 있습니다'); const next=preview(snapshot,change); const before=evaluate(snapshot).violations; const after=evaluate(next,snapshot).violations; const key=(v:typeof after[number])=>JSON.stringify([v.code,v.placementId,v.otherPlacementId,v.resourceId,v.grade,v.period,v.overlapMinutes]); const old=new Set(before.map(key)); if(after.some(v=>!old.has(key(v)))) throw new Error('새로운 필수 제약 위반이 있습니다'); const stage=(next.stage==='draft'||next.stage==='phase2')&&!canShare(next)?'working':next.stage; return {...next,stage,version:snapshot.version+1,updatedAt:new Date().toISOString()}; }
