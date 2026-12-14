import { ProjectSnapshot, type ProjectSnapshot as Snapshot } from './schema';
export function serializeBackup(project:Snapshot):string { return JSON.stringify(ProjectSnapshot.parse(project),null,2); }
export function parseBackup(json:string):Snapshot { return ProjectSnapshot.parse(JSON.parse(json)); }
