import {MediaRec,Project} from './types';
let dbp:Promise<IDBDatabase>|null=null;
const open=()=>dbp??=new Promise((res,rej)=>{const r=indexedDB.open('motionx',1);
r.onupgradeneeded=()=>{r.result.createObjectStore('projects',{keyPath:'id'});r.result.createObjectStore('media',{keyPath:'id'})};
r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function run<T>(store:string,mode:IDBTransactionMode,f:(s:IDBObjectStore)=>IDBRequest):Promise<T>{
const db=await open();return new Promise((res,rej)=>{const r=f(db.transaction(store,mode).objectStore(store));
r.onsuccess=()=>res(r.result as T);r.onerror=()=>rej(r.error)})}
export const listProjects=()=>run<Project[]>('projects','readonly',s=>s.getAll());
export const getProject=(id:string)=>run<Project|undefined>('projects','readonly',s=>s.get(id));
export const putProject=(p:Project)=>run('projects','readwrite',s=>s.put(p));
export const putMedia=(m:MediaRec)=>run('media','readwrite',s=>s.put(m));
export const getMedia=(id:string)=>run<MediaRec|undefined>('media','readonly',s=>s.get(id));
export async function delProject(id:string){
const all=await listProjects();const me=all.find(p=>p.id===id);
const used=new Set(all.filter(p=>p.id!==id).flatMap(p=>p.clips.map(c=>c.mediaId)));
for(const c of me?.clips??[])if(!used.has(c.mediaId))await run('media','readwrite',s=>s.delete(c.mediaId));
await run('projects','readwrite',s=>s.delete(id));}
