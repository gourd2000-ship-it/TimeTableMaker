import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { scienceFixture } from './scienceFixture';
import { classifyTarget } from '../core/shared';
import { solveChain } from '../core/solver/chainSwap';
import { evaluate } from '../core/evaluator';
import { preview } from '../core/transactions';
import { useProjectStore } from '../store/project';

describe('PRD 7장 대표 인수 사례',()=>{
 it('AT-01: 1차 목 4 직접 이동은 한 배치만 바꾼다',()=>{const p=scienceFixture('phase1');const result=classifyTarget(p,'science51','thu',4);expect(result.kind).toBe('move');expect(result.change?.diffs.map(d=>d.placementId)).toEqual(['science51']);expect(preview(p,result.change!).baseSchedule.placements.find(x=>x.id==='science51')?.periods).toEqual([4]);});
 it('AT-02: 2차 목 4는 국어와 두 배치를 맞교환한다',()=>{const p=scienceFixture();const result=classifyTarget(p,'science51','thu',4);expect(result.kind).toBe('swap');expect(result.change?.diffs.map(d=>d.placementId).sort()).toEqual(['korean51','science51']);});
 it('AT-03: 1차 목 3 필수는 세 배치를 변경한다',async()=>{const p=scienceFixture('phase1');const result=await solveChain(p,{placementId:'science51',day:'thu',period:3,roomId:'s1',timeoutMs:10000});expect(result.status).toBe('FOUND');expect(result.candidates[0].diffs.map(d=>d.placementId).sort()).toEqual(['science51','science52','science61']);});
 it('AT-04: 다섯 배치를 일괄 적용하고 한 번에 취소·재실행한다',async()=>{const p=scienceFixture();const result=await solveChain(p,{placementId:'science51',day:'thu',period:3,roomId:'s1',timeoutMs:10000});expect(result.status).toBe('FOUND');const change=result.candidates[0];expect(change.diffs.map(d=>d.placementId).sort()).toEqual(['korean52','math51','science51','science52','science61']);expect(change.metrics).toMatchObject({changedPlacements:5,affectedClasses:3,affectedTeachers:4});const original=JSON.stringify(p);preview(p,change);expect(JSON.stringify(p)).toBe(original);useProjectStore.setState({project:p,past:[],future:[]});useProjectStore.getState().applyChangeSet(change);const changed=useProjectStore.getState().project;expect(evaluate(changed).violations).toHaveLength(0);expect(changed.lessons).toEqual(p.lessons);expect(changed.baseSchedule.placements.find(x=>x.id==='science61')).toMatchObject({roomId:'s2',day:'thu',periods:[3]});useProjectStore.getState().undo();expect(useProjectStore.getState().project).toEqual(p);useProjectStore.getState().redo();expect(useProjectStore.getState().project).toEqual(changed);});
});
