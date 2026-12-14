import { describe, expect, it } from 'vitest';
import { emptyProject } from './schema';
import { editProject, placementChange, slotLabel, transitionStage } from './workflow';
import { apply } from './transactions';
import { evaluate } from './evaluator';

function school(){const p=emptyProject();p.classes=[{id:'c',name:'1-1',grade:1}];p.teachers=[{id:'t',name:'교사'}];p.rooms=[{id:'r',name:'교실',capacity:1}];p.bellSchedule=[1,2].map(period=>({day:'mon' as const,grade:1,period,start:500+(period-1)*50,end:540+(period-1)*50,blockAfter:false}));p.lessons=[{id:'l',classIds:['c'],teacherIds:['t'],subject:'과학',weeklyHours:1,duration:1,splittable:false,allowedRoomIds:['r'],category:'common'}];return p;}
describe('편성 워크플로',()=>{
 it('시정표에 중복 시간이 있으면 기존 프로젝트를 변경하지 않는다',()=>{const p=school();const before=JSON.stringify(p);expect(()=>editProject(p,d=>{d.bellSchedule[1].start=510;})).toThrow();expect(JSON.stringify(p)).toBe(before);});
 it('미배정 수업을 배치하고 해제해도 배당과 남은 시수가 보존된다',()=>{const p=school();const placed=apply(p,placementChange(p,'l','mon',1,'r'));expect(placed.baseSchedule.placements).toHaveLength(1);const item=placed.baseSchedule.placements[0];const removed=apply(placed,{baseVersion:placed.version,scope:'manual',reason:'배치 해제',diffs:[{placementId:item.id,before:item,after:null}],metrics:{changedPlacements:1,affectedClasses:1,affectedTeachers:1,preferenceDelta:0}});expect(removed.lessons).toEqual(p.lessons);expect(removed.baseSchedule.placements).toHaveLength(0);});
 it('공통 수업이 미배정이면 초안으로 넘어가지 못하고 배치 후 넘어간다',()=>{const p=school();expect(()=>transitionStage(p,'draft')).toThrow();const placed=apply(p,placementChange(p,'l','mon',1,'r'));expect(transitionStage(placed,'draft').stage).toBe('draft');});
 it('배당된 잔여 시수보다 긴 배치는 거부한다',()=>{const p=school();p.lessons[0].duration=2;expect(()=>placementChange(p,'l','mon',1,'r')).toThrow();});
 it('공유 후 공통 배정이 해제되면 작업 중 상태로 돌아간다',()=>{const p=school();const placed=apply(p,placementChange(p,'l','mon',1,'r'));const draft=transitionStage(placed,'draft');const item=draft.baseSchedule.placements[0];const removed=apply(draft,{baseVersion:draft.version,scope:'manual',reason:'해제',diffs:[{placementId:item.id,before:item,after:null}],metrics:{changedPlacements:1,affectedClasses:1,affectedTeachers:1,preferenceDelta:0}});expect(removed.stage).toBe('working');});
 it('교사의 근무 요일 밖에 배치된 수업을 필수 위반으로 표시한다',()=>{const p=school();p.teachers[0]={...p.teachers[0],role:'instructor',workingDays:['tue']};p.baseSchedule.placements=[{id:'p',lessonId:'l',day:'mon',periods:[1],roomId:'r',lockTime:false,lockRoom:false}];expect(evaluate(p).violations).toEqual(expect.arrayContaining([expect.objectContaining({code:'teacher-working-day',resourceId:'t'})]));});
 it('1차 배정의 유효한 빈 칸은 담임 미정이고 금지 또는 없는 교시는 구별한다',()=>{const p=school();p.stage='phase1';p.constraints.classUnavailable=[{resourceId:'c',interval:{day:'mon',start:500,end:540},reason:'행사'}];expect(slotLabel(p,'c','mon',1)).toBe('금지');expect(slotLabel(p,'c','mon',2)).toBe('담임 미정');expect(slotLabel(p,'c','mon',3)).toBe('');});
 it('공통 수업이 배당보다 초과 배치되면 공유용 초안으로 넘어가지 못한다',()=>{const p=school();p.baseSchedule.placements=[1,2].map(period=>({id:`p${period}`,lessonId:'l',day:'mon',periods:[period],roomId:'r',lockTime:false,lockRoom:false}));expect(()=>transitionStage(p,'draft')).toThrow();});
});
