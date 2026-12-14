import { evaluate } from './evaluator';
import type { ProjectSnapshot } from './schema';
export function validateSchedule(project:ProjectSnapshot) {
 const violations=evaluate(project).violations;
 const lessons=project.lessons.map(lesson=>{const scheduled=project.baseSchedule.placements.filter(p=>p.lessonId===lesson.id).reduce((n,p)=>n+p.periods.length,0);return {lesson,scheduled,difference:lesson.weeklyHours-scheduled};});
 const unassigned=lessons.reduce((n,l)=>n+Math.max(0,l.difference),0);
 const commonUnassigned=lessons.filter(l=>l.lesson.category==='common').reduce((n,l)=>n+Math.max(0,l.difference),0);
 const capacity=project.classes.map(c=>{const slots=project.bellSchedule.filter(b=>b.grade===c.grade&&!project.constraints.classUnavailable.some(r=>r.resourceId===c.id&&r.interval.day===b.day&&r.interval.start<b.end&&b.start<r.interval.end));const available=slots.length;const required=project.lessons.filter(l=>l.classIds.includes(c.id)).reduce((n,l)=>n+l.weeklyHours,0);const unfilled=slots.filter(b=>!project.baseSchedule.placements.some(p=>p.day===b.day&&p.periods.includes(b.period)&&project.lessons.find(l=>l.id===p.lessonId)?.classIds.includes(c.id))).length;return {classId:c.id,name:c.name,available,required,unfilled,shortage:Math.max(0,required-available)};});
 const homeroomUnfilled=capacity.reduce((n,c)=>n+c.unfilled,0);
 const canConfirm=project.classes.length>0&&project.lessons.length>0&&unassigned===0&&homeroomUnfilled===0&&lessons.every(l=>l.difference===0)&&violations.length===0&&capacity.every(c=>c.shortage===0);
 return {violations,lessons,unassigned,commonUnassigned,homeroomUnfilled,capacity,canSaveDraft:true,canConfirm};
}
