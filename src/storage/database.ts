import Dexie, { type Table } from 'dexie';
import { ProjectSnapshot, type ProjectSnapshot as Snapshot } from '../core/schema';
export type SavedVersion={id:string;projectId:string;name:string;createdAt:string;snapshot:Snapshot};
class Database extends Dexie { projects!:Table<Snapshot,string>; versions!:Table<SavedVersion,string>; constructor(){ super('timetable-maker'); this.version(1).stores({projects:'id'}); this.version(2).stores({projects:'id',versions:'id,projectId,createdAt'}); } }
export const database = new Database();
export async function saveProject(snapshot:Snapshot) { const valid=ProjectSnapshot.parse(snapshot); await database.transaction('rw',database.projects,()=>database.projects.put(valid)); }
export async function loadProject(id:string) { const data=await database.projects.get(id); return data ? ProjectSnapshot.parse(data) : undefined; }
export async function loadLatestProject() { const all=await database.projects.toArray(); const latest=all.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0]; return latest ? ProjectSnapshot.parse(latest) : undefined; }
export async function saveVersion(snapshot:Snapshot,name:string){const valid=ProjectSnapshot.parse(snapshot);const version:SavedVersion={id:crypto.randomUUID(),projectId:valid.id,name,createdAt:new Date().toISOString(),snapshot:valid};await database.versions.add(version);return version;}
export async function listVersions(projectId:string){return database.versions.where('projectId').equals(projectId).reverse().sortBy('createdAt');}
