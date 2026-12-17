import {useEffect,useRef,useState} from 'react';
import {Clip,Kind,Project,uid,total,fmt} from './types';
import {getProject,putProject,putMedia,getMedia} from './storage';
const kindOf=(t:string):Kind|null=>t.startsWith('video')?'video':t.startsWith('audio')?'audio':t.startsWith('image')?'image':null;
const durOf=(f:File,k:Kind)=>new Promise<number>((res,rej)=>{const u=URL.createObjectURL(f);const e=document.createElement(k==='audio'?'audio':'video');
e.preload='metadata';e.onloadedmetadata=()=>{URL.revokeObjectURL(u);res(e.duration)};e.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Định dạng không được trình duyệt hỗ trợ: '+f.name))};e.src=u});
export default function Editor({id,onBack}:{id:string;onBack:()=>void}){
const [p,setP]=useState<Project|null>(null);const [past,setPast]=useState<Clip[][]>([]);const [fut,setFut]=useState<Clip[][]>([]);
const [t,setT]=useState(0);const [playing,setPlaying]=useState(false);const [sel,setSel]=useState<string|null>(null);
const [pps,setPps]=useState(60);const [err,setErr]=useState('');const [ver,setVer]=useState(0);
const urls=useRef(new Map<string,string>());const imgs=useRef(new Map<string,HTMLImageElement>());
const cv=useRef<HTMLCanvasElement>(null);const vid=useRef<HTMLVideoElement>(null);const aud=useRef<HTMLAudioElement>(null);
const tRef=useRef(0);const drawRef=useRef(()=>{});
useEffect(()=>{getProject(id).then(x=>x?setP(x):setErr('Không tìm thấy dự án.'));const u=urls.current;return()=>u.forEach(URL.revokeObjectURL)},[id]);
useEffect(()=>{if(!p)return;let on=true;(async()=>{for(const c of p.clips){if(urls.current.has(c.mediaId))continue;
const m=await getMedia(c.mediaId);if(!on)return;if(!m){setErr('Thiếu tệp phương tiện: '+c.name);continue}
const u=URL.createObjectURL(m.blob);urls.current.set(c.mediaId,u);
if(c.kind==='image'){const im=new Image();im.onload=()=>drawRef.current();im.src=u;imgs.current.set(c.mediaId,im)}setVer(v=>v+1)}})();return()=>{on=false}},[p?.clips]);
useEffect(()=>{if(!p)return;const h=setTimeout(()=>putProject(p).catch(()=>setErr('Không lưu được dự án (hết dung lượng?)')),500);return()=>clearTimeout(h)},[p]);
const end=p?total(p.clips):0;
const seek=(x:number)=>{tRef.current=Math.max(0,Math.min(x,end));setT(tRef.current)};
useEffect(()=>{if(!playing)return;let last=performance.now(),raf=0;const loop=(n:number)=>{tRef.current+=(n-last)/1000;last=n;
if(tRef.current>=end){tRef.current=end;setT(end);setPlaying(false);return}setT(tRef.current);raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf)},[playing,end]);
const at=(c:Clip,x:number)=>x>=c.start&&x<c.start+c.dur;
useEffect(()=>{if(!p)return;const vc=p.clips.find(c=>c.kind!=='audio'&&at(c,t));const ac=p.clips.find(c=>c.kind==='audio'&&at(c,t));
const drive=(el:HTMLMediaElement|null,c?:Clip)=>{if(!el)return;if(!c){el.pause();return}const u=urls.current.get(c.mediaId);if(!u)return;
if(el.dataset.u!==u){el.dataset.u=u;el.src=u}const want=c.in+t-c.start;
if(!playing||Math.abs(el.currentTime-want)>0.3)el.currentTime=want;if(playing)el.play().catch(()=>{});else el.pause()};
drive(vid.current,vc?.kind==='video'?vc:undefined);drive(aud.current,ac);
drawRef.current=()=>{const c=cv.current;if(!c)return;const g=c.getContext('2d')!;g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);
let s:CanvasImageSource|null=null,w=0,h=0;const v=vid.current;
if(vc?.kind==='video'&&v&&v.videoWidth){s=v;w=v.videoWidth;h=v.videoHeight}
else if(vc?.kind==='image'){const im=imgs.current.get(vc.mediaId);if(im?.complete&&im.naturalWidth){s=im;w=im.naturalWidth;h=im.naturalHeight}}
if(s){const k=Math.min(c.width/w,c.height/h);g.drawImage(s,(c.width-w*k)/2,(c.height-h*k)/2,w*k,h*k)}};drawRef.current()},[t,playing,p,ver]);
const commit=(clips:Clip[],size?:number)=>{if(!p)return;setPast(x=>[...x,p.clips]);setFut([]);setP({...p,clips,size:size??p.size,updated:Date.now()})};
const undo=()=>{if(!p||!past.length)return;setFut(f=>[...f,p.clips]);setP({...p,clips:past[past.length-1]});setPast(past.slice(0,-1))};
const redo=()=>{if(!p||!fut.length)return;setPast(x=>[...x,p.clips]);setP({...p,clips:fut[fut.length-1]});setFut(fut.slice(0,-1))};
const cur=p?.clips.find(c=>c.id===sel);
const edit=(f:(c:Clip)=>Clip[])=>{if(p&&cur)commit(p.clips.flatMap(c=>c.id===cur.id?f(c):[c]))};
const split=()=>{if(cur&&t>cur.start+0.05&&t<cur.start+cur.dur-0.05)edit(c=>{const d=t-c.start;return[{...c,dur:d},{...c,id:uid(),start:t,in:c.in+d,dur:c.dur-d}]})};
const trimS=()=>{if(cur&&at(cur,t))edit(c=>{const d=t-c.start;return[{...c,start:t,in:c.in+d,dur:c.dur-d}]})};
const trimE=()=>{if(cur&&t>cur.start+0.05&&t<cur.start+cur.dur)edit(c=>[{...c,dur:t-c.start}])};
const del=()=>{edit(()=>[]);setSel(null)};
const dupC=()=>{if(!p||!cur)return;const e=p.clips.filter(c=>(c.kind==='audio')===(cur.kind==='audio')).reduce((m,c)=>Math.max(m,c.start+c.dur),0);commit([...p.clips,{...cur,id:uid(),start:e}])};
async function add(fl:FileList|null){if(!p||!fl)return;let clips=[...p.clips],size=p.size;
for(const f of Array.from(fl)){const k=kindOf(f.type);if(!k){setErr('Tệp không hỗ trợ: '+f.name);continue}
try{const d=k==='image'?5:await durOf(f,k);const mid=uid();await putMedia({id:mid,name:f.name,kind:k,blob:f});
const e=clips.filter(c=>(c.kind==='audio')===(k==='audio')).reduce((m,c)=>Math.max(m,c.start+c.dur),0);
clips.push({id:uid(),mediaId:mid,kind:k,name:f.name,start:e,in:0,dur:d});size+=f.size}catch(x){setErr(String((x as Error).message||x))}}
commit(clips,size)}
const jump=(dir:number)=>{if(!p)return;const b=[0,...p.clips.flatMap(c=>[c.start,c.start+c.dur])].sort((a,b)=>a-b);
seek(dir>0?(b.find(x=>x>t+0.01)??end):([...b].reverse().find(x=>x<t-0.01)??0))};
useEffect(()=>{const h=(e:KeyboardEvent)=>{if((e.target as HTMLElement).tagName==='INPUT')return;
if(e.code==='Space'){e.preventDefault();setPlaying(x=>!x)}else if(e.key==='s')split();else if(e.key==='Delete'||e.key==='Backspace')del();
else if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();e.shiftKey?redo():undo()}};addEventListener('keydown',h);return()=>removeEventListener('keydown',h)});
if(!p)return <div className="home"><p className="muted">{err||'Đang tải…'}</p><button onClick={onBack}>← Quay lại</button></div>;
const tl=(e:React.PointerEvent<HTMLDivElement>)=>{const r=e.currentTarget.getBoundingClientRect();seek((e.clientX-r.left)/pps)};
const row=(aud:boolean)=><div className="track" onPointerDown={tl}>{p.clips.filter(c=>(c.kind==='audio')===aud).map(c=>
<div key={c.id} className={'clip '+c.kind+(c.id===sel?' sel':'')} style={{left:c.start*pps,width:Math.max(4,c.dur*pps)}}
onPointerDown={e=>{e.stopPropagation();setSel(c.id)}}>{c.name}<small>{c.dur.toFixed(1)}s</small></div>)}</div>;
return <div className="editor"><div className="top"><button onClick={onBack}>←</button><b>{p.name}</b><span><button disabled={!past.length} onClick={undo}>↶</button><button disabled={!fut.length} onClick={redo}>↷</button></span></div>
{err&&<div className="err" onClick={()=>setErr('')}>{err} ✕</div>}
<div className="mon"><canvas ref={cv} width={1280} height={720}/>{!p.clips.length&&<p className="muted">Nhấn “Thêm” để nhập video, ảnh hoặc âm thanh</p>}</div>
<video ref={vid} playsInline preload="auto" hidden onSeeked={()=>drawRef.current()} onLoadedData={()=>drawRef.current()}/><audio ref={aud}/>
<div className="trans"><button onClick={()=>jump(-1)}>⏮</button><button className="pri" onClick={()=>{if(t>=end)seek(0);setPlaying(!playing)}}>{playing?'⏸':'▶'}</button><button onClick={()=>jump(1)}>⏭</button>
<code>{fmt(t)} / {fmt(end)}</code><span><button onClick={()=>setPps(Math.max(10,pps/1.5))}>−</button><button onClick={()=>setPps(Math.min(400,pps*1.5))}>＋</button></span></div>
<div className="tl"><div className="inner" style={{width:(end+10)*pps}}><div className="ruler" onPointerDown={tl}>{Array.from({length:Math.ceil(end+10)},(_,i)=><i key={i} style={{left:i*pps}}>{pps>=30||i%5===0?i+'s':''}</i>)}</div>
{row(false)}{row(true)}<div className="head" style={{left:t*pps}}/></div></div>
<div className="bar"><label className="btn">＋ Thêm<input type="file" multiple accept="video/*,image/*,audio/*" hidden onChange={e=>{add(e.target.files);e.target.value=''}}/></label>
<button disabled={!cur} onClick={split}>✂ Tách</button><button disabled={!cur} onClick={trimS}>⇤ Cắt đầu</button><button disabled={!cur} onClick={trimE}>⇥ Cắt cuối</button>
<button disabled={!cur} onClick={dupC}>⧉ Nhân đôi</button><button disabled={!cur} className="dng" onClick={del}>🗑 Xoá</button></div></div>}
