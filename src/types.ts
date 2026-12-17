export type Kind='video'|'image'|'audio';
export interface Clip{id:string;mediaId:string;kind:Kind;name:string;start:number;in:number;dur:number}
export interface Project{id:string;name:string;updated:number;size:number;clips:Clip[]}
export interface MediaRec{id:string;name:string;kind:Kind;blob:Blob}
export const uid=()=>Math.random().toString(36).slice(2,10);
export const total=(c:Clip[])=>c.reduce((m,x)=>Math.max(m,x.start+x.dur),0);
export const fmt=(s:number)=>String(Math.floor(s/60)).padStart(2,'0')+':'+(s%60).toFixed(2).padStart(5,'0');
