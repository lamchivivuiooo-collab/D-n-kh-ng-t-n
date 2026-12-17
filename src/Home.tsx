import {useEffect,useState} from 'react';
import {Project,uid,total,fmt} from './types';
import {listProjects,putProject,delProject} from './storage';
const mb=(n:number)=>(n/1048576).toFixed(1)+' MB';
export default function Home({onOpen}:{onOpen:(id:string)=>void}){
const [ps,setPs]=useState<Project[]|null>(null);const [q,setQ]=useState('');const [msg,setMsg]=useState('');
const load=()=>listProjects().then(l=>setPs(l.sort((a,b)=>b.updated-a.updated))).catch(()=>setMsg('Không đọc được dữ liệu dự án.'));
useEffect(()=>{load();navigator.storage?.estimate?.().then(e=>setMsg(e.quota?`Bộ nhớ: ${mb(e.usage||0)} / ${mb(e.quota)}`:''))},[]);
const create=async()=>{const p:Project={id:uid(),name:'Dự án '+((ps?.length||0)+1),updated:Date.now(),size:0,clips:[]};await putProject(p);onOpen(p.id)};
const dup=async(p:Project)=>{await putProject({...p,id:uid(),name:p.name+' (bản sao)',updated:Date.now()});load()};
const ren=async(p:Project)=>{const n=prompt('Tên dự án',p.name);if(n){await putProject({...p,name:n});load()}};
const del=async(p:Project)=>{if(confirm(`Xoá "${p.name}"?`)){await delProject(p.id);load()}};
const shown=(ps||[]).filter(p=>p.name.toLowerCase().includes(q.toLowerCase()));
return <div className="home"><header><h1><span>M</span>OTIONX STUDIO</h1><button className="pri" onClick={create}>＋ Dự án mới</button></header>
<input className="search" placeholder="Tìm dự án…" value={q} onChange={e=>setQ(e.target.value)}/>
{ps===null?<p className="muted">Đang tải…</p>:shown.length===0?<p className="muted empty">Chưa có dự án. Nhấn “Dự án mới” để bắt đầu.</p>:
<div className="grid">{shown.map(p=><div className="card" key={p.id}><div className="thumb" onClick={()=>onOpen(p.id)}>🎬<small>{p.clips.length} clip</small></div>
<b onClick={()=>onOpen(p.id)}>{p.name}</b><span className="muted">{fmt(total(p.clips))} · {mb(p.size)}<br/>{new Date(p.updated).toLocaleString('vi-VN')}</span>
<div className="row"><button onClick={()=>ren(p)}>Đổi tên</button><button onClick={()=>dup(p)}>Nhân đôi</button><button className="dng" onClick={()=>del(p)}>Xoá</button></div></div>)}</div>}
<footer className="muted">{msg}</footer></div>}
