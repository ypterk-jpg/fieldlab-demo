const q=new URLSearchParams(location.search),earth=q.get('earth')==='1',displayId=q.get('display');
const $=s=>document.querySelector(s),el=(t,a={},h='')=>{const e=document.createElement(t);Object.assign(e,a);if(h)e.innerHTML=h;return e;};
const store={get:(k,d)=>{try{return localStorage.getItem(k)??d;}catch{return d;}},set:(k,v)=>{try{localStorage.setItem(k,v);}catch{}}};
let map=null;const onMap=[];
function gotMap(){map=globalThis.__flMap;if(map)onMap.splice(0).forEach(f=>{try{f(map);}catch(e){console.warn('ge',e);}});}
addEventListener('fl-map',gotMap);
const withMap=f=>{if(map)f(map);else onMap.push(f);};
const stage=()=>$('.map-stage');

/* ---------- ความสูง ณ จุด: อ่านจากแผ่นข้อมูลในเครื่อง (/geo/dem ระดับ 12) ---------- */
const B=[101.80,10.30,106.00,14.60],DZ=12,tiles=new Map();
function tileOf(lon,lat){const n=2**DZ,x=(lon+180)/360*n,r=lat*Math.PI/180,y=(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n;return [Math.floor(x),Math.floor(y),x%1,y%1];}
function loadTile(x,y){const k=x+'/'+y;if(tiles.has(k))return tiles.get(k);
 const p=new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);res(g.getImageData(0,0,256,256).data);};im.onerror=()=>import('./zones.js').then(m=>m.demPixels(DZ,x,y)).then(res,()=>res(null));im.src='geo/dem/'+DZ+'/'+k+'.png';});
 tiles.set(k,p);if(tiles.size>260)tiles.delete(tiles.keys().next().value);return p;}
export async function elevationAt(lon,lat){if(lon<B[0]||lon>B[2]||lat<B[1]||lat>B[3])return null;const [x,y,fx,fy]=tileOf(lon,lat),d=await loadTile(x,y);if(!d)return null;
 const px=Math.min(255,Math.floor(fx*256)),py=Math.min(255,Math.floor(fy*256)),i=(py*256+px)*4;return d[i]*256+d[i+1]+d[i+2]/256-32768;}

/* ---------- สวิตช์หน้าตา ---------- */
const geOn=()=>store.get('fieldlab-ge','1')==='1';
function applyGe(){document.body.classList.toggle('ge',earth&&geOn()&&!displayId);const b=$('#geToggle');if(b){b.setAttribute('aria-pressed',String(geOn()));b.querySelector('span:last-child').textContent=geOn()?'แบบ Earth':'แบบเดิม';}arrange();withMap(m=>m.resize());}
function addToggle(){const hr=$('.header-right');if(!hr||$('#geToggle'))return;const b=el('button',{id:'geToggle',type:'button',className:'tab-btn',title:'สลับหน้าตา: แบบ Earth (ใหม่) / แบบเดิม — กดเพื่อย้อนกลับได้ทุกเมื่อ'},'<span class="tab-ico" aria-hidden="true">🌍</span><span></span>');
 b.onclick=()=>{store.set('fieldlab-ge',geOn()?'0':'1');applyGe();};hr.insertBefore(b,hr.querySelector('#themeBtn')||hr.firstChild);
 const d=el('button',{id:'geDisplayBtn',type:'button',className:'tab-btn',title:'เปิดหน้าต่างจอแสดงผล (เหลือแต่แผนที่) สำหรับจอมอนิเตอร์/โปรเจกเตอร์'},'<span class="tab-ico" aria-hidden="true">🖥</span>จอแสดงผล');
 d.onclick=()=>{const n=prompt('เปิดจอแสดงผลหมายเลข (1 หรือ 2)','1');if(n)window.open(location.origin+location.pathname+'?earth=1&display='+encodeURIComponent(n.trim()||'1'),'fl-display-'+n,'popup,width=1280,height=720');};hr.insertBefore(d,b.nextSibling);}

/* ---------- แผงชั้นข้อมูล: ย้ายสวิตช์เดิมมาจัดเป็นหมวด (ย้ายกลับเมื่อปิดหน้าตาใหม่) ---------- */
const homes=new Map();let panel=null;
const GROUPS=[['ป้ายและเส้น',['ovLabels','ovRoads','ovBorders','ovWater','ovAirports','ovPorts','borderStyle','labelLang']],['ภูมิประเทศ จันทบุรี–ตราด (ใช้ออฟไลน์ได้)',['ovElev','elevOp','ovTerrain','elevExag','ovSat','geoBd']]];
function buildPanel(){if(panel)return panel;const st=stage();if(!st)return null;
 panel=el('div',{id:'geLayers',hidden:store.get('fieldlab-ge-layers','1')!=='1'},'<h3>ชั้นข้อมูล <button type="button" id="geLayersX">ซ่อน</button></h3><h4>แผนที่พื้น</h4><div class="grp"><select id="geBase" aria-label="แผนที่พื้น"></select><div class="hint">ไม่มีอินเทอร์เน็ตให้เลือก “ออฟไลน์ในเครื่อง” แล้วเปิดภาพดาวเทียมออฟไลน์/ชั้นสีความสูงด้านล่าง</div></div>');
 for(const [name] of GROUPS){panel.append(el('h4',{textContent:name}),el('div',{className:'grp'}));}
 panel.append(el('h4',{textContent:'การแสดงพื้นที่'}),el('div',{className:'grp',id:'geNaiSlot'}));
 st.append(panel);panel.querySelector('#geLayersX').onclick=()=>showPanel(false);
 const src=$('#layerSelect'),gb=panel.querySelector('#geBase');if(src){gb.innerHTML=src.innerHTML;gb.value=src.value;gb.onchange=()=>{src.value=gb.value;src.dispatchEvent(new Event('change'));};setInterval(()=>{if(document.activeElement!==gb&&gb.value!==src.value)gb.value=src.value;},800);}
 return panel;}
function showPanel(v){if(!panel)return;panel.hidden=!v;store.set('fieldlab-ge-layers',v?'1':'0');$('#geLayersBtn')?.classList.toggle('active',v);}
function arrange(){const on=document.body.classList.contains('ge');
 const cr=document.querySelector('#geoCredit');if(cr&&(on||displayId)&&!cr.dataset.geDone){cr.dataset.geDone='1';const b=cr.querySelector('#geoCreditBody'),btn=cr.querySelector('button');if(b)b.hidden=true;if(btn)btn.textContent='ⓘ เขตแดนเป็นข้อมูลประมาณ ไม่ใช่เส้นทางการ • กดดูเครดิต';}
 if(on){const p=buildPanel();if(!p)return;const grps=p.querySelectorAll('.grp');
  GROUPS.forEach(([,ids],gi)=>ids.forEach(id=>{const lab=document.getElementById(id)?.closest('label');if(!lab||lab.parentElement===grps[gi+1])return;if(!homes.has(lab))homes.set(lab,[lab.parentElement,lab.nextSibling]);grps[gi+1].append(lab);}));
  const nai=$('#naiToggle');if(nai&&nai.parentElement!==p.querySelector('#geNaiSlot')){homes.set(nai,[nai.parentElement,nai.nextSibling]);p.querySelector('#geNaiSlot').append(nai);}
  if(!$('#geLayersBtn')){const vc=$('.view-controls');if(vc){const b=el('button',{id:'geLayersBtn',type:'button',title:'เปิด/ปิดแผงชั้นข้อมูล',textContent:'🗂 ชั้นข้อมูล'});b.onclick=()=>showPanel(panel.hidden);vc.insertBefore(b,vc.firstChild);b.classList.toggle('active',!panel.hidden);}}
 }else{for(const [node,[parent,next]] of homes){try{parent.insertBefore(node,next&&next.parentElement===parent?next:null);}catch{}}homes.clear();}}

/* ---------- แถบสถานะ + ปุ่มควบคุม ---------- */
let cursor=null,elevSeq=0;
function fmtDeg(v,pos,neg){return Math.abs(v).toFixed(5)+'° '+(v>=0?pos:neg);}
function buildStatus(){const st=stage();if(!st||$('#geStatus'))return;
 const bar=el('div',{id:'geStatus'},'<span>พิกัด <b id="gePos">—</b></span><span>ความสูง <b id="geElev">—</b></span><span>ซูม <b id="geZoom">—</b></span><span>เอียง <b id="gePitch">0°</b></span><span>ทิศ <b id="geBear">000°</b></span><span class="sp"></span><button type="button" id="geCleanBtn" title="ซ่อนแผงและปุ่มทั้งหมดเพื่อดูแผนที่เต็มจอ (กด H เพื่อสลับ)">⛶ ดูแผนที่เต็ม</button><button type="button" id="geProfBtn" title="ลากเส้นบนแผนที่แล้วดูกราฟความสูงตามแนวเส้น">📈 ภาพตัดขวางความสูง</button><span id="geScale"><i></i><span></span></span>');
 st.append(bar);
 const nav=el('div',{id:'geNav'},'<button type="button" id="geCompass" title="เข็มทิศ • กดเพื่อหันกลับทิศเหนือและมองตรงลง"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#0b141b" stroke="#4a6472"/><polygon points="24,5 30,24 18,24" fill="#e5484d"/><polygon points="24,43 30,24 18,24" fill="#dfe8ee"/><text x="24" y="15.5" font-size="7.5" fill="#fff" text-anchor="middle" font-family="sans-serif" font-weight="700">N</text></svg></button><div class="pair"><button type="button" id="geRotL" title="หมุนซ้าย">⟲</button><button type="button" id="geRotR" title="หมุนขวา">⟳</button></div><div class="pair"><button type="button" id="geTiltUp" title="เอียงมองเฉียงมากขึ้น">◭</button><button type="button" id="geTiltDn" title="เอียงกลับมองตรงลง">◮</button></div><small>เอียง</small><div class="pair"><button type="button" id="geZin" title="ซูมเข้า">＋</button><button type="button" id="geZout" title="ซูมออก">－</button></div>');
 st.append(nav);
 const act={geCompass:m=>m.easeTo({bearing:0,pitch:0,duration:500}),geRotL:m=>m.easeTo({bearing:m.getBearing()-15,duration:250}),geRotR:m=>m.easeTo({bearing:m.getBearing()+15,duration:250}),geTiltUp:m=>m.easeTo({pitch:Math.min(80,m.getPitch()+15),duration:250}),geTiltDn:m=>m.easeTo({pitch:Math.max(0,m.getPitch()-15),duration:250}),geZin:m=>m.zoomIn(),geZout:m=>m.zoomOut()};
 for(const [id,f] of Object.entries(act))nav.querySelector('#'+id).onclick=()=>withMap(f);
 bar.querySelector('#geProfBtn').onclick=()=>profile.toggle();
 withMap(m=>{try{m.setMaxPitch(80);}catch{}
  const upd=()=>{$('#geZoom').textContent=m.getZoom().toFixed(1);$('#gePitch').textContent=Math.round(m.getPitch())+'°';const b=((m.getBearing()%360)+360)%360;$('#geBear').textContent=String(Math.round(b)%360).padStart(3,'0')+'°';nav.querySelector('#geCompass svg').style.transform='rotate('+(-b)+'deg)';
   const c=m.getCenter(),mpp=40075016.7*Math.cos(c.lat*Math.PI/180)/(512*2**m.getZoom()),want=mpp*110,steps=[5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000,100000,200000,500000,1000000,2000000],len=steps.find(s=>s>=want)||steps.at(-1);const sc=$('#geScale');sc.firstChild.style.width=Math.max(20,Math.min(260,len/mpp))+'px';sc.lastChild.textContent=len>=1000?(len/1000)+' กม.':len+' ม.';};
  m.on('move',upd);upd();
  m.on('mousemove',e=>{cursor=e.lngLat;$('#gePos').textContent=fmtDeg(e.lngLat.lat,'N','S')+'  '+fmtDeg(e.lngLat.lng,'E','W');const s=++elevSeq;elevationAt(e.lngLat.lng,e.lngLat.lat).then(h=>{if(s===elevSeq)$('#geElev').textContent=h==null?'— (นอกพื้นที่ข้อมูล)':Math.round(h)+' ม.';});});
 });}

/* ---------- ภาพตัดขวางความสูง ---------- */
const hav=(a,b)=>{const R=6371008.8,r=Math.PI/180,dLat=(b[1]-a[1])*r,dLon=(b[0]-a[0])*r,s=Math.sin(dLat/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(s));};
const profile={on:false,pts:[],data:null,box:null,
 ensure(m){if(!m.getSource('ge-prof')){m.addSource('ge-prof',{type:'geojson',data:{type:'FeatureCollection',features:[]}});m.addLayer({id:'ge-prof-line',type:'line',source:'ge-prof',filter:['==',['geometry-type'],'LineString'],paint:{'line-color':'#00e5ff','line-width':3,'line-dasharray':[2,1]}});m.addLayer({id:'ge-prof-pt',type:'circle',source:'ge-prof',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':['case',['==',['get','k'],'cur'],7,4.5],'circle-color':['case',['==',['get','k'],'cur'],'#ffeb3b','#00e5ff'],'circle-stroke-color':'#00222b','circle-stroke-width':2}});}},
 draw(cur){withMap(m=>{if(!m.isStyleLoaded()&&!m.getSource('ge-prof'))return;this.ensure(m);const f=this.pts.map(p=>({type:'Feature',properties:{k:'v'},geometry:{type:'Point',coordinates:p}}));if(this.pts.length>1)f.push({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:this.pts}});if(cur)f.push({type:'Feature',properties:{k:'cur'},geometry:{type:'Point',coordinates:cur}});m.getSource('ge-prof').setData({type:'FeatureCollection',features:f});});},
 build(){if(this.box)return;const st=stage();this.box=el('div',{id:'geProfile',hidden:true},'<header><b>ภาพตัดขวางความสูง</b><span id="geProfInfo" class="msg"></span><span><button type="button" id="geProfDone">คำนวณ</button> <button type="button" id="geProfClear">เริ่มใหม่</button> <button type="button" id="geProfClose">ปิด</button></span></header><canvas></canvas>');st.append(this.box);
  this.box.querySelector('#geProfClose').onclick=()=>this.toggle(false);this.box.querySelector('#geProfClear').onclick=()=>{this.pts=[];this.data=null;this.draw();this.paint();this.info('คลิกบนแผนที่เพื่อวางจุดตามแนวที่ต้องการ (อย่างน้อย 2 จุด) แล้วกด “คำนวณ”');};this.box.querySelector('#geProfDone').onclick=()=>this.compute();
  const cv=this.box.querySelector('canvas');cv.onmousemove=e=>{if(!this.data)return;const r=cv.getBoundingClientRect(),t=Math.max(0,Math.min(1,(e.clientX-r.left-46)/(r.width-56))),i=Math.round(t*(this.data.length-1));this.paint(i);this.draw(this.data[i].p);};cv.onmouseleave=()=>{this.paint();this.draw();};
  withMap(m=>{const box=m.getContainer();let down=null;box.addEventListener('mousedown',e=>{down=[e.clientX,e.clientY];},true);
   box.addEventListener('click',e=>{if(!this.on||!e.target.closest?.('.maplibregl-canvas-container,.maplibregl-marker'))return;e.stopPropagation();e.preventDefault();if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const r=m.getCanvas().getBoundingClientRect(),ll=m.unproject([e.clientX-r.left,e.clientY-r.top]);this.pts.push([ll.lng,ll.lat]);this.data=null;this.draw();this.info('วางแล้ว '+this.pts.length+' จุด'+(this.pts.length>1?' • กด “คำนวณ” เพื่อดูกราฟ':''));},true);m.on('style.load',()=>{if(this.on)setTimeout(()=>this.draw(),300);});});},
 info(t){const i=this.box?.querySelector('#geProfInfo');if(i)i.textContent=t;},
 toggle(v=!this.on){this.build();this.on=v;this.box.hidden=!v;$('#geProfBtn')?.classList.toggle('on',v);withMap(m=>m.getCanvas().style.cursor=v?'crosshair':'');if(v){this.pts=[];this.data=null;this.draw();this.paint();this.info('คลิกบนแผนที่เพื่อวางจุดตามแนวที่ต้องการ (อย่างน้อย 2 จุด) แล้วกด “คำนวณ”');}else{this.pts=[];this.draw();}},
 async compute(){if(this.pts.length<2){this.info('ต้องมีอย่างน้อย 2 จุด');return;}let total=0;const seg=[];for(let i=1;i<this.pts.length;i++){const d=hav(this.pts[i-1],this.pts[i]);seg.push(d);total+=d;}
  const N=Math.max(60,Math.min(600,Math.round(total/30))),out=[];let acc=0;
  for(let s=0;s<seg.length;s++){const a=this.pts[s],b=this.pts[s+1],n=Math.max(1,Math.round(N*seg[s]/total));for(let k=(s?1:0);k<=n;k++){const t=k/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];out.push({d:acc+seg[s]*t,p});}acc+=seg[s];}
  this.info('กำลังอ่านความสูง…');const hs=await Promise.all(out.map(o=>elevationAt(o.p[0],o.p[1])));out.forEach((o,i)=>o.h=hs[i]);this.data=out;const ok=out.filter(o=>o.h!=null);
  if(!ok.length){this.info('แนวเส้นอยู่นอกพื้นที่ที่มีข้อมูลความสูง (มีเฉพาะจันทบุรี–ตราด)');this.paint();return;}
  let up=0,dn=0;for(let i=1;i<ok.length;i++){const d=ok[i].h-ok[i-1].h;if(d>0)up+=d;else dn-=d;}
  this.info('ระยะ '+(total>=1000?(total/1000).toFixed(2)+' กม.':Math.round(total)+' ม.')+' • ต่ำสุด '+Math.round(Math.min(...ok.map(o=>o.h)))+' ม. • สูงสุด '+Math.round(Math.max(...ok.map(o=>o.h)))+' ม. • ขึ้นรวม '+Math.round(up)+' ม. ลงรวม '+Math.round(dn)+' ม.'+(ok.length<out.length?' • บางช่วงอยู่นอกพื้นที่ข้อมูล':''));this.paint();},
 paint(hi){const cv=this.box?.querySelector('canvas');if(!cv)return;const r=cv.getBoundingClientRect(),dpr=devicePixelRatio||1;cv.width=Math.max(10,r.width*dpr);cv.height=Math.max(10,r.height*dpr);const g=cv.getContext('2d');g.scale(dpr,dpr);const W=r.width,H=r.height,L=46,R=10,T=8,Bm=22;g.clearRect(0,0,W,H);g.font='11px system-ui,sans-serif';
  if(!this.data){g.fillStyle='#7f97a3';g.fillText('ยังไม่มีกราฟ',L,H/2);return;}const ok=this.data.filter(o=>o.h!=null);if(!ok.length)return;
  let lo=Math.min(...ok.map(o=>o.h)),hi2=Math.max(...ok.map(o=>o.h));const pad=Math.max(5,(hi2-lo)*.08);lo=Math.floor((lo-pad)/10)*10;hi2=Math.ceil((hi2+pad)/10)*10;const D=this.data.at(-1).d,X=d=>L+(W-L-R)*d/D,Y=h=>T+(H-T-Bm)*(1-(h-lo)/(hi2-lo));
  const step=[10,20,50,100,200,500].find(s=>(hi2-lo)/s<=6)||500;g.strokeStyle='#27404c';g.fillStyle='#9fb6c2';g.lineWidth=1;g.textAlign='right';g.textBaseline='middle';for(let h=Math.ceil(lo/step)*step;h<=hi2;h+=step){g.beginPath();g.moveTo(L,Y(h));g.lineTo(W-R,Y(h));g.stroke();g.fillText(h+' ม.',L-5,Y(h));}
  g.textAlign='center';g.textBaseline='top';for(let i=0;i<=5;i++){const d=D*i/5;g.fillText(D>=2000?(d/1000).toFixed(1)+' กม.':Math.round(d)+' ม.',X(d),H-Bm+5);}
  g.beginPath();let started=false,first=null,last=null;for(const o of this.data){if(o.h==null){started=false;continue;}if(!started){g.moveTo(X(o.d),Y(o.h));started=true;first??=o;}else g.lineTo(X(o.d),Y(o.h));last=o;}g.strokeStyle='#00e5ff';g.lineWidth=2;g.stroke();
  g.lineTo(X(last.d),H-Bm);g.lineTo(X(first.d),H-Bm);g.closePath();g.fillStyle='#00e5ff22';g.fill();
  if(hi!=null&&this.data[hi]?.h!=null){const o=this.data[hi];g.strokeStyle='#ffeb3b';g.beginPath();g.moveTo(X(o.d),T);g.lineTo(X(o.d),H-Bm);g.stroke();g.fillStyle='#ffeb3b';g.textAlign=X(o.d)>W-150?'right':'left';g.textBaseline='top';g.fillText(' '+Math.round(o.h)+' ม. ที่ระยะ '+(o.d>=1000?(o.d/1000).toFixed(2)+' กม. ':Math.round(o.d)+' ม. '),X(o.d),T);}}
};

/* ---------- โหมดจอแสดงผล ---------- */
function setupDisplay(){document.body.classList.add('display');const st=stage();if(!st)return;
 const bar=el('div',{id:'geDisplayBar'},'<span class="dot" id="geDot"></span><span>จอแสดงผล '+(displayId||'').replace(/[^\w-]/g,'').slice(0,8)+'</span><span class="clock" id="geClock"></span><small id="geRev"></small>');st.append(bar);
 setInterval(()=>{const d=new Date();$('#geClock').textContent=d.toLocaleTimeString('th-TH',{hour12:false});const c=$('#connection')?.textContent||'';$('#geDot').classList.toggle('off',!/เชื่อมต่อแล้ว/.test(c));$('#geRev').textContent=($('#saved')?.textContent||'').replace('บันทึกในเบราว์เซอร์ • ','');},1000);
 const key='fieldlab-display-'+displayId;
 withMap(m=>{const restore=()=>{try{const v=JSON.parse(store.get(key,'null'));if(v)m.jumpTo(v);}catch{}};if(m.loaded())restore();else m.once('load',restore);setTimeout(restore,1500);
  let t;m.on('moveend',()=>{clearTimeout(t);t=setTimeout(()=>{const c=m.getCenter();store.set(key,JSON.stringify({center:[c.lng,c.lat],zoom:m.getZoom(),bearing:m.getBearing(),pitch:m.getPitch()}));},600);});setTimeout(()=>m.resize(),300);});
 addEventListener('keydown',e=>{if(e.key==='f'||e.key==='F'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});}});}


/* ---------- โหมดดูแผนที่เต็ม ---------- */
function setClean(v){document.body.classList.toggle('clean',v);if(/Electron/i.test(navigator.userAgent))console.info(v?'__fl_fs_on__':'__fl_fs_off__');else try{if(v&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});else if(!v&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});}catch{}withMap(m=>setTimeout(()=>m.resize(),60));setTimeout(()=>withMap(m=>m.resize()),600);}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('clean'))setClean(false);});
function setupClean(){if(document.querySelector('#geCleanExit'))return;const x=el('button',{id:'geCleanExit',type:'button',textContent:'แสดงเมนู (H)',title:'กลับมาแสดงแผงและปุ่ม'});x.onclick=()=>setClean(false);document.body.append(x);
 document.querySelector('#geCleanBtn')?.addEventListener('click',()=>setClean(true));
 addEventListener('keydown',e=>{if(e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;if(e.key==='h'||e.key==='H'||e.key==='้')setClean(!document.body.classList.contains('clean'));else if(e.key==='Escape'&&document.body.classList.contains('clean'))setClean(false);});}
function start(){if(!earth)return;addToggle();buildStatus();profile.build();setupClean();if(displayId)setupDisplay();applyGe();gotMap();
 setInterval(arrange,1500);}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',start);else start();
