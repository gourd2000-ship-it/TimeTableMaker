import { describe, expect, it } from 'vitest';
import { emptyProject } from './schema';
import { buildIndex, classifyTarget, makeMove } from './shared';
import { apply } from './transactions';
import { validateSchedule } from './validation';
import { parseBackup, serializeBackup } from './backup';

function fixture() {
 const p=emptyProject(); p.name='검증 학교';
 p.classes=[{id:'c1',name:'1-1',grade:1},{id:'c2',name:'1-2',grade:1}];
 p.teachers=[{id:'t1',name:'김 교사'},{id:'t2',name:'이 교사'}]; p.rooms=[{id:'r1',name:'교실',capacity:2}];
 p.bellSchedule=[1,2,3].map(period=>({day:'mon' as const,grade:1,period,start:500+(period-1)*50,end:540+(period-1)*50,blockAfter:false}));
 p.lessons=[{id:'l1',classIds:['c1'],teacherIds:['t1'],subject:'수학',weeklyHours:2,duration:1,splittable:false,allowedRoomIds:['r1'],category:'common'},{id:'l2',classIds:['c1'],teacherIds:['t2'],subject:'국어',weeklyHours:1,duration:1,splittable:false,allowedRoomIds:['r1'],category:'homeroom'}];
 p.baseSchedule.placements=[{id:'p1',lessonId:'l1',day:'mon',periods:[1],roomId:'r1',lockTime:false,lockRoom:false},{id:'p2',lessonId:'l2',day:'mon',periods:[2],roomId:'r1',lockTime:false,lockRoom:false}];return p;
}
describe('Phase 2 공통 도메인',()=>{
 it('한 배치를 학급, 교사, 공간 인덱스에서 함께 찾는다',()=>{const p=fixture();const index=buildIndex(p);for(const key of ['class:c1','teacher:t1','room:r1'])expect(index.get(key)?.map(x=>x.id)).toContain('p1');});
 it('빈 칸과 맞교환 후보를 구분하고 미리보기가 원본을 바꾸지 않는다',()=>{const p=fixture();const before=JSON.stringify(p);expect(classifyTarget(p,'p1','mon',3).kind).toBe('move');expect(classifyTarget(p,'p1','mon',2).kind).toBe('swap');expect(makeMove(p,'p1','mon',2)?.diffs).toHaveLength(2);expect(JSON.stringify(p)).toBe(before);});
 it('잠긴 수업의 이동을 금지한다',()=>{const p=fixture();p.baseSchedule.placements[0].lockTime=true;expect(classifyTarget(p,'p1','mon',3).kind).toBe('forbidden');});
 it('확정본의 배치는 작업본으로 분기하기 전까지 변경할 수 없다',()=>{const p=fixture();const move=makeMove(p,'p1','mon',3)!;p.stage='confirmed';expect(()=>apply(p,move)).toThrow();});
 it('미배정과 미완성 확정을 구분하고 시수 완성 후 확정한다',()=>{const p=fixture();p.classes=p.classes.slice(0,1);const incomplete=validateSchedule(p);expect(incomplete.unassigned).toBe(1);expect(incomplete.canSaveDraft).toBe(true);expect(incomplete.canConfirm).toBe(false);p.baseSchedule.placements.push({...p.baseSchedule.placements[0],id:'p3',periods:[3]});expect(validateSchedule(p).canConfirm).toBe(true);});
 it('시수가 채워져도 수업 가능한 빈 칸이 있으면 확정을 막는다',()=>{const p=fixture();p.lessons[0].weeklyHours=1;const report=validateSchedule(p);expect(report.unassigned).toBe(0);expect(report.homeroomUnfilled).toBeGreaterThan(0);expect(report.canConfirm).toBe(false);});
 it('손상 백업을 거부하고 정상 자료를 무손실로 복원한다',()=>{const p=fixture();expect(parseBackup(serializeBackup(p))).toEqual(p);expect(()=>parseBackup('{broken')).toThrow();expect(()=>parseBackup(JSON.stringify({...p,lessons:[{id:'bad'}]}))).toThrow();});
});
