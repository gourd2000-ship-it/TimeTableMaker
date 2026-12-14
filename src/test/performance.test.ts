import { expect, it } from 'vitest';
import { performanceFixture } from './performanceFixture';
import { classifyTarget } from '../core/shared';

const perfEnabled=(globalThis as unknown as {process?:{env:Record<string,string|undefined>}}).process?.env.TIMETABLE_PERF==='1';
it.skipIf(!perfEnabled)('26학급 1,400셀에서 목표 칸의 동기 판정 시간 측정',()=>{const p=performanceFixture();expect((p.classes.length+p.teachers.length+p.rooms.length)*p.bellSchedule.length).toBe(1400);for(let i=0;i<3;i++)classifyTarget(p,`p-${i}-mon-0`,'mon',2);const samples:number[]=[];for(let i=0;i<100;i++){const start=performance.now();classifyTarget(p,`p-${i%26}-mon-0`,'mon',2);samples.push(performance.now()-start);}samples.sort((a,b)=>a-b);console.log(`PERF target-classification: cells=1400, placements=650, n=100, p50=${samples[49].toFixed(2)}ms, p95=${samples[94].toFixed(2)}ms, max=${samples[99].toFixed(2)}ms`);},120000);
