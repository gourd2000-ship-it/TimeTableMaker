import type { BellSchedule, Placement, ProjectSnapshot } from '../schema';

export type ViolationReason = { code: string; placementId: string; resourceId?: string; otherPlacementId?: string; grade?: number; period?: number; overlapMinutes?: number; message: string };
type Interval = { start:number; end:number; grade:number; period:number };
export const overlapMinutes = (a:{start:number;end:number},b:{start:number;end:number},gap=0) => Math.max(0, Math.min(a.end+gap,b.end+gap)-Math.max(a.start,b.start));
export function overlapMatrix(bells: BellSchedule) { return bells.flatMap((a,i)=>bells.slice(i+1).filter(b=>a.day===b.day && a.grade!==b.grade && overlapMinutes(a,b)>0).map(b=>({a,b,minutes:overlapMinutes(a,b)}))); }
export function evaluate(project:ProjectSnapshot, previous?:ProjectSnapshot) {
 const violations:ViolationReason[]=[]; const preferenceViolations:{id:string;placementId:string;weight:number;message:string}[]=[];
 const intervals = (p:Placement):Interval[] => { const lesson=project.lessons.find(l=>l.id===p.lessonId); if(!lesson) return []; return lesson.classIds.flatMap(cid=>{ const c=project.classes.find(x=>x.id===cid); return c ? p.periods.flatMap(n=>{const b=project.bellSchedule.find(x=>x.day===p.day && x.grade===c.grade && x.period===n); return b ? [{start:b.start,end:b.end,grade:c.grade,period:n}] : [];}) : []; }); };
 const placements=project.baseSchedule.placements;
 for(const p of placements) {
  const l=project.lessons.find(x=>x.id===p.lessonId); if(!l) { violations.push({code:'missing-lesson',placementId:p.id,message:'수업을 찾을 수 없습니다'}); continue; }
  const times=intervals(p); const old=previous?.baseSchedule.placements.find(x=>x.id===p.id);
  for(const id of l.teacherIds){const teacher=project.teachers.find(t=>t.id===id);if(teacher?.workingDays&&!teacher.workingDays.includes(p.day))violations.push({code:'teacher-working-day',placementId:p.id,resourceId:id,message:`${teacher.name} 교사의 근무 요일이 아닙니다`});}
  if(old?.lockTime && (old.day!==p.day || JSON.stringify(old.periods)!==JSON.stringify(p.periods))) violations.push({code:'lock-time',placementId:p.id,message:'시간이 잠겨 있습니다'});
  if(old?.lockRoom && old.roomId!==p.roomId) violations.push({code:'lock-room',placementId:p.id,message:'장소가 잠겨 있습니다'});
  if(!l.allowedRoomIds.includes(p.roomId)) violations.push({code:'room-not-allowed',placementId:p.id,resourceId:p.roomId,message:'허용되지 않은 장소입니다'});
  if(times.length!==l.classIds.length*p.periods.length || (!l.splittable && p.periods.length!==l.duration) || p.periods.some((n,i)=>i>0 && n!==p.periods[i-1]+1)) violations.push({code:'invalid-block',placementId:p.id,message:'유효하지 않은 연속 차시입니다'});
  for(const cid of l.classIds) { const grade=project.classes.find(c=>c.id===cid)?.grade; for(const n of p.periods.slice(0,-1)) if(project.bellSchedule.find(b=>b.day===p.day&&b.grade===grade&&b.period===n)?.blockAfter) violations.push({code:'block-boundary',placementId:p.id,grade,period:n,message:'연속 수업이 점심 또는 중간 경계를 넘습니다'}); }
  const resourceIds=[...l.classIds,...l.teacherIds,p.roomId];
  for(const rule of [...project.constraints.teacherUnavailable,...project.constraints.classUnavailable,...project.constraints.roomUnavailable]) if(resourceIds.includes(rule.resourceId) && rule.interval.day===p.day) for(const t of times) { const minutes=overlapMinutes(t,rule.interval); if(minutes) violations.push({code:'unavailable',placementId:p.id,resourceId:rule.resourceId,grade:t.grade,period:t.period,overlapMinutes:minutes,message:rule.reason}); }
  for(const pref of project.constraints.preferences) if(resourceIds.includes(pref.resourceId)&&pref.interval.day===p.day&&times.some(t=>overlapMinutes(t,pref.interval)>0)) preferenceViolations.push({id:pref.id,placementId:p.id,weight:pref.weight,message:pref.message});
  for(const q of placements.filter(x=>x.id>p.id && x.day===p.day)) { const other=project.lessons.find(x=>x.id===q.lessonId); if(!other) continue; const otherTimes=intervals(q); for(const [kind,ids] of [['class',l.classIds.filter(x=>other.classIds.includes(x))],['teacher',l.teacherIds.filter(x=>other.teacherIds.includes(x))]] as const) for(const resourceId of ids) { const pairs=times.flatMap(a=>otherTimes.map(b=>({a,b,minutes:overlapMinutes(a,b,kind==='teacher'?project.constraints.travelMinutes:0)}))).filter(x=>x.minutes>0); if(pairs.length) { const hit=pairs[0]; violations.push({code:kind+'-overlap',placementId:p.id,otherPlacementId:q.id,resourceId,grade:hit.a.grade,period:hit.a.period,overlapMinutes:hit.minutes,message:`${kind==='class'?'학급':'교사'} 시간이 겹칩니다`}); } } }
 }
 // Capacity is measured at simultaneous interval boundaries, not by summing all overlapping lessons.
 for(const room of project.rooms) for(const day of ['mon','tue','wed','thu','fri','sat','sun']) { const uses=placements.filter(p=>p.roomId===room.id&&p.day===day).flatMap(p=>{const l=project.lessons.find(x=>x.id===p.lessonId); return l ? l.classIds.flatMap(cid=>{const grade=project.classes.find(c=>c.id===cid)?.grade; return intervals(p).filter(t=>t.grade===grade).map(t=>({ ...t,cid,pid:p.id }));}) : [];}); for(const start of new Set(uses.map(x=>x.start))) {const active=uses.filter(x=>x.start<=start&&x.end>start); if(new Set(active.map(x=>x.cid)).size>room.capacity) {const hit=active[active.length-1]; violations.push({code:'room-capacity',placementId:hit.pid,resourceId:room.id,grade:hit.grade,period:hit.period,message:'장소의 동시 사용 학급 수를 초과했습니다'}); } } }
 return { violations, preferenceViolations, preferenceScore:preferenceViolations.reduce((sum,x)=>sum+x.weight,0) };
}
