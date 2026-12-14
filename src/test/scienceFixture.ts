import { emptyProject, type ProjectSnapshot } from '../core/schema';

/** PRD 7.1: 5-1, 5-2, 6-1의 화 2 / 목 3 / 목 4 전체 표. */
export function scienceFixture(phase:'phase1'|'phase2'='phase2'):ProjectSnapshot {
 const p=emptyProject();p.id='acceptance-science';p.name='인수 시험 학교';p.stage=phase;
 p.classes=[{id:'51',name:'5-1',grade:5},{id:'52',name:'5-2',grade:5},{id:'61',name:'6-1',grade:6}];
 p.teachers=[{id:'a',name:'과학 A'},{id:'b',name:'과학 B'},{id:'h51',name:'5-1 담임'},{id:'h52',name:'5-2 담임'},{id:'h61',name:'6-1 담임'}];
 p.rooms=['s1','s2','c51','c52','c61'].map(id=>({id,name:id,capacity:1}));
 p.bellSchedule=[5,6].flatMap(grade=>[{day:'tue' as const,grade,period:2,start:600,end:640,blockAfter:false},{day:'thu' as const,grade,period:3,start:650,end:690,blockAfter:false},{day:'thu' as const,grade,period:4,start:700,end:740,blockAfter:false}]);
 const data=[
  ['science51','51','a','과학','tue',2,'s1',['s1'],false],
  ['math51','51','h51','수학','thu',3,'c51',['c51'],false],
  ['korean51','51','h51','국어','thu',4,'c51',['c51'],false],
  ['korean52','52','h52','국어','tue',2,'c52',['c52'],false],
  ['science52','52','a','과학','thu',3,'s2',['s2'],false],
  ['social52','52','h52','사회','thu',4,'c52',['c52'],true],
  ['math61','61','h61','수학','tue',2,'c61',['c61'],true],
  ['science61','61','b','과학','thu',3,'s1',['s1','s2'],true],
  ['art61','61','h61','미술','thu',4,'c61',['c61'],true],
 ] as const;
 for(const [id,cls,teacher,subject,day,period,room,allowed,lockTime] of data){const common=id.startsWith('science');if(phase==='phase1'&&!common)continue;p.lessons.push({id,classIds:[cls],teacherIds:[teacher],subject,weeklyHours:1,duration:1,splittable:false,allowedRoomIds:[...allowed],category:common?'common':'homeroom'});p.baseSchedule.placements.push({id,lessonId:id,day,periods:[period],roomId:room,lockTime,lockRoom:false});}
 return p;
}
