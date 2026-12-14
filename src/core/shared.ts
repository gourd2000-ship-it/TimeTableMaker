import { apply } from './transactions';
import type { ChangeSet, Day, Placement, ProjectSnapshot } from './schema';
export type TargetKind='current'|'move'|'swap'|'blocked'|'forbidden';
export type TargetResult={kind:TargetKind;message:string;change?:ChangeSet};
export function buildIndex(project:ProjectSnapshot):Map<string,Placement[]> {const result=new Map<string,Placement[]>();for(const p of project.baseSchedule.placements){const l=project.lessons.find(x=>x.id===p.lessonId);if(!l)continue;for(const key of [...l.classIds.map(x=>'class:'+x),...l.teacherIds.map(x=>'teacher:'+x),'room:'+p.roomId])result.set(key,[...(result.get(key)??[]),p]);}return result;}
export function makeMove(project:ProjectSnapshot, placementId:string, day:Day, period:number):ChangeSet|undefined {
 const source=project.baseSchedule.placements.find(p=>p.id===placementId);if(!source)return;const lesson=project.lessons.find(l=>l.id===source.lessonId);if(!lesson)return;
 const target=project.baseSchedule.placements.find(p=>{if(p.id===source.id||p.day!==day||!p.periods.includes(period))return false;const other=project.lessons.find(l=>l.id===p.lessonId);return other?.classIds.some(id=>lesson.classIds.includes(id));});
 const next={...source,day,periods:source.periods.map((_,i)=>period+i)};const diffs:ChangeSet['diffs']=[{placementId:source.id,before:source,after:next}];
 if(target){if(source.periods.length!==target.periods.length)return;diffs.push({placementId:target.id,before:target,after:{...target,day:source.day,periods:[...source.periods]}});}
 const related=diffs.flatMap(d=>project.lessons.filter(l=>l.id===d.before?.lessonId));
 return {baseVersion:project.version,scope:'manual',diffs,reason:target?'수업 맞교환':'수업 이동',metrics:{changedPlacements:diffs.length,affectedClasses:new Set(related.flatMap(l=>l.classIds)).size,affectedTeachers:new Set(related.flatMap(l=>l.teacherIds)).size,preferenceDelta:0}};
}
export function classifyTarget(project:ProjectSnapshot, placementId:string, day:Day, period:number):TargetResult {const source=project.baseSchedule.placements.find(p=>p.id===placementId);if(!source)return {kind:'forbidden',message:'수업이 없습니다'};if(source.day===day&&source.periods[0]===period)return {kind:'current',message:'현재 수업'};if(source.lockTime)return {kind:'forbidden',message:'시간이 잠겨 있습니다'};const change=makeMove(project,placementId,day,period);if(!change)return {kind:'blocked',message:'직접 이동할 수 없습니다'};try{apply(project,change);return {kind:change.diffs.length===2?'swap':'move',message:change.diffs.length===2?'맞교환 가능':'바로 이동 가능',change};}catch{return {kind:'blocked',message:'직접 이동이 불가능합니다'};}}
