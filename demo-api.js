import {makeDemo,applyOperation,liveClock} from './demo-model.js';
if(new URLSearchParams(location.search).get('earth')!=='1'){const u=new URL(location.href);u.searchParams.set('earth','1');location.replace(u.href);}
const KEY='fieldlab-demo-state',NAME='fieldlab-demo-name';
const fresh=()=>{const s=makeDemo();s.features=[];s.log=[];return s;};
let state;try{state=JSON.parse(localStorage.getItem(KEY)||'null');}catch{state=null;}
if(!state||!Array.isArray(state.features))state=fresh();
state.simulation=liveClock(state.simulation);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{console.warn('พื้นที่เก็บในเบราว์เซอร์เต็ม ข้อมูลรอบนี้จะหายเมื่อปิดหน้า');}};
const present=v=>({...v,serverNow:Date.now(),cyx:{records:[]},ixr:{columns:[],rows:[]},image:v.image?{bounds:v.image.bounds,url:v.image.data}:null});
const json=(status,obj)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json; charset=utf-8'}});
const name=()=>{try{return localStorage.getItem(NAME);}catch{return null;}};
const realFetch=window.fetch.bind(window);
window.fetch=async(input,init={})=>{
 const url=new URL(typeof input==='string'?input:input.url,location.href);const i=url.pathname.indexOf('/api/');
 if(url.origin!==location.origin||i<0)return realFetch(input,init);
 const p=url.pathname.slice(i+5),method=(init.method||'GET').toUpperCase();let body={};try{if(init.body)body=JSON.parse(init.body);}catch{}
 try{
  if(p==='login'&&method==='POST'){if(typeof body.name!=='string'||!body.name.trim())return json(400,{error:'กรอกชื่อผู้ฝึก'});try{localStorage.setItem(NAME,body.name.trim().slice(0,40));}catch{}return json(200,{name:body.name.trim()});}
  if(!name())return json(401,{error:'กรุณาเข้าห้องฝึก',passwordRequired:false});
  if(p==='me')return json(200,{name:name()});
  if(p==='logout'){try{localStorage.removeItem(NAME);}catch{}return json(200,{ok:true});}
  if(p==='state')return json(200,present(state));
  if(p==='operation'&&method==='POST'){state=applyOperation(state,body,name());save();return json(200,present(state));}
  return json(404,{error:'รุ่นทดลองบนเว็บไม่มีฟังก์ชันนี้'});
 }catch(e){return json(e.status||400,{error:e.message||'บันทึกไม่สำเร็จ'});}
};
window.EventSource=class{constructor(){this.l={};this.readyState=1;setTimeout(()=>{this.onopen?.({});this.emit('state',{revision:state.revision});this.emit('presence',{names:[name()||'ผู้ทดลอง']});},50);}
 addEventListener(t,f){(this.l[t]??=[]).push(f);}removeEventListener(){}emit(t,d){for(const f of this.l[t]||[])f({data:JSON.stringify(d)});}close(){this.readyState=2;}};
addEventListener('DOMContentLoaded',()=>{document.body.classList.add('demo');
 const n=document.createElement('div');n.id='demoNote';n.innerHTML='รุ่นทดลองบนเว็บ • ข้อมูลที่วาดเก็บในเบราว์เซอร์ของคุณเท่านั้น <button type="button" id="demoReset">ล้างข้อมูลที่วาด</button>';document.body.append(n);
 n.querySelector('#demoReset').onclick=()=>{if(confirm('ล้างทุกอย่างที่วาดไว้ในเบราว์เซอร์นี้?')){try{localStorage.removeItem(KEY);}catch{}location.reload();}};});
try{if(!localStorage.getItem('fieldlab-overlays'))localStorage.setItem('fieldlab-overlays',JSON.stringify({labels:true,roads:true,borders:true,terrain:true,exag:1.5,geoBd:'soft',elev:false,sat:false}));}catch{}
addEventListener('fl-map',()=>{const m=globalThis.__flMap;let first=false;try{first=!localStorage.getItem('fieldlab-demo-seen');localStorage.setItem('fieldlab-demo-seen','1');}catch{}
 if(first)m.once('load',()=>{document.querySelector('#view3d')?.click();setTimeout(()=>m.jumpTo({center:[103.25,11.35],zoom:8.7,pitch:55,bearing:15}),700);});},{once:true});
