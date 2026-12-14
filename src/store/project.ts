import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { emptyProject, type ChangeSet, type ProjectSnapshot } from '../core/schema';
import { editProject } from '../core/workflow';
import { apply, preview } from '../core/transactions';
import { loadLatestProject, saveProject } from '../storage/database';
type State={ project:ProjectSnapshot; past:ProjectSnapshot[]; future:ProjectSnapshot[]; saveStatus:'idle'|'saving'|'saved'|'error'; lastSaved?:string; error?:string; applyChangeSet:(c:ChangeSet)=>void; edit:(fn:(draft:ProjectSnapshot)=>void)=>void; preview:(c:ChangeSet)=>ProjectSnapshot; undo:()=>void; redo:()=>void; restore:()=>Promise<void>; save:()=>Promise<void>; replaceProject:(p:ProjectSnapshot)=>Promise<void> };
export const useProjectStore=create<State>()(immer((set,get)=>({ project:emptyProject(),past:[],future:[],saveStatus:'idle',
 applyChangeSet:(c)=>{const current=get().project; const next=apply(current,c); set(s=>{s.past.push(current);s.project=next;s.future=[];});}, preview:(c)=>preview(get().project,c),
 edit:(fn)=>{const current=get().project;const next=editProject(current,fn);set(s=>{s.past.push(current);s.project=next;s.future=[];});},
 undo:()=>set(s=>{const previous=s.past.pop(); if(previous){s.future.push(s.project); s.project=previous;}}), redo:()=>set(s=>{const next=s.future.pop(); if(next){s.past.push(s.project);s.project=next;}}),
 restore:async()=>{try {const project=await loadLatestProject(); if(project) set(s=>{s.project=project;s.lastSaved=project.updatedAt;s.saveStatus='saved';});} catch {set(s=>{s.saveStatus='error';s.error='저장된 자료를 불러오지 못했습니다.';});}},
 save:async()=>{const snapshot=get().project; set(s=>{s.saveStatus='saving';}); try {await saveProject(snapshot);if(get().project===snapshot)set(s=>{s.saveStatus='saved';s.lastSaved=new Date().toISOString();s.error=undefined;});} catch {if(get().project===snapshot)set(s=>{s.saveStatus='error';s.error='저장하지 못했습니다. 다시 시도하거나 JSON 백업을 내려받으세요.';});}},
 replaceProject:async(p)=>{await saveProject(p);set(s=>{s.project=p;s.past=[];s.future=[];s.saveStatus='saved';s.lastSaved=new Date().toISOString();s.error=undefined;});}
})));
let timer:ReturnType<typeof setTimeout> | undefined; let saving=Promise.resolve();
useProjectStore.subscribe((state,previous)=>{if(state.project!==previous.project){useProjectStore.setState({saveStatus:'saving'});clearTimeout(timer);timer=setTimeout(()=>{saving=saving.then(()=>useProjectStore.getState().save());},400);}});
