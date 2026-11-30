import {vesselIcon} from './vessel-icons.js';
import {createTrainingTools} from './training-tools.js';
import {simTime,atTime,length,formatDistance,units} from './navigation.js';
import {createIsr} from './ixr.js';
import {createBrx} from './brx.js';
import {createWbx} from './wbx.js';
import {defaultSector,divideArea,sectorSearchRoute,altLabel,sectorStatus,sectorPriority,bbox,inside} from './sectors.js';
import {createLibre,isLibre,mapNames,baseLayers,thumbUrl,overlayGroups} from './libre.js';
import {pointIcons,pointIconSvg,pointIconAnchor} from './point-icons.js';
import {toKml} from './kml.js';
import {createEquipmentEditor,equipmentText} from './area-tools.js';
import {createCyx} from './cyx.js';
import {titles,colors,symbols,esc,id,centerOf,coordinatesOf,parseImport} from './geo.js';
import {sourceTypes,reliability,credibility,verification,ratingText,toMGRS,formatCoord,coordFormats} from './intel.js';
globalThis.ms?.setStandard?.('APP6');
const earthMode=new URLSearchParams(location.search).get('earth')==='1';if(earthMode)document.body.classList.add('earth');
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let state={revision:-1,features:[],log:[],image:null},me=null,events,filter='all',tool='select',draft=[],editing=null,editRevision=-1,busy=false;
let view='2d',base=(()=>{try{const b=localStorage.getItem('fieldlab-base');return b&&isLibre(b)?b:'esri';}catch{return 'esri';}})(),viewer=null,tileset=null,imageLayer=null,cesiumImage=null;
let toastTimer,refreshing=false,refreshAgain=false;
const displayMode=new URLSearchParams(location.search).has('display');let displayTimer=0;
let cyxUI,libre,trainingTools,ixrUI,wbxUI,movePending=false,pendingAssign=false;let serverOffset=0;
const now=()=>Date.now()+serverOffset;
const currentFeature=f=>atTime(f,simTime(state.simulation,now()));
let naiMode=(()=>{try{return localStorage.getItem('fieldlab-nai-mode')||'all';}catch{return 'all';}})();
const isNai=f=>['area','circle'].includes(f.properties.kind)&&(f.properties.mapLabel||state.features.some(x=>x.properties.sector?.parentId===f.id));
const displayFeatures=()=>state.features.filter(f=>naiMode==='nai'?f.properties.kind!=='sector':naiMode==='sector'?!isNai(f):true).map(currentFeature);
const naiModes={all:'▣ แสดงทั้งหมด',nai:'◻ แสดงเฉพาะ NAI',sector:'▦ แสดงเฉพาะเซกเตอร์'};
function showNaiMode(){const b=document.querySelector('#naiToggle');if(b){b.textContent=naiModes[naiMode];b.classList.toggle('active',naiMode!=='all');}}
let themeMode=(()=>{try{return localStorage.getItem('fieldlab-theme')||'dark';}catch{return 'dark';}})();
const themeMq=window.matchMedia?.('(prefers-color-scheme: light)');
function applyTheme(){const light=themeMode==='light'||themeMode==='auto'&&!!themeMq?.matches;document.body.classList.toggle('theme-light',light);const b=document.querySelector('#themeBtn');if(b){b.querySelector('.tab-ico').textContent={dark:'🌙',light:'☀️',auto:'🖥'}[themeMode];b.querySelector('#themeName').textContent={dark:'มืด',light:'สว่าง',auto:'ตามเครื่อง'}[themeMode];}}
themeMq?.addEventListener?.('change',applyTheme);applyTheme();
document.querySelector('#themeBtn')?.addEventListener('click',()=>{themeMode={dark:'light',light:'auto',auto:'dark'}[themeMode];try{localStorage.setItem('fieldlab-theme',themeMode);}catch{}applyTheme();});
const equipmentEditor=createEquipmentEditor($('#equipmentRows'));$('#addEquipment').onclick=()=>{try{equipmentEditor.add();}catch(e){toast(e.message);}};
const layers=new Map();
const map=L.map('map',{zoomControl:false,worldCopyJump:true,fadeAnimation:false}).setView([14.356,100.57],14);
L.control.zoom({position:'bottomright'}).addTo(map);
const backdrop=L.layerGroup().addTo(map),featuresLayer=L.layerGroup().addTo(map),draftLayer=L.layerGroup().addTo(map);
const simulation=[
{type:'river',coords:[[100.552,14.380],[100.555,14.370],[100.562,14.361],[100.557,14.352],[100.560,14.333]]},
{type:'road',coords:[[100.535,14.352],[100.55,14.354],[100.568,14.355],[100.585,14.350],[100.601,14.351]]},
{type:'road',coords:[[100.579,14.330],[100.578,14.344],[100.582,14.356],[100.581,14.373],[100.59,14.389]]},
{type:'road',coords:[[100.548,14.365],[100.562,14.368],[100.577,14.366],[100.595,14.368]]}
];
function renderBackdrop(){
 backdrop.clearLayers();if(state.image){if(imageLayer)map.removeLayer(imageLayer);const b=state.image.bounds;imageLayer=L.imageOverlay(state.image.url,[[b[1],b[0]],[b[3],b[2]]],{opacity:.9}).addTo(map);imageLayer.bringToBack();return;}
 if(imageLayer){map.removeLayer(imageLayer);imageLayer=null;}
 for(const item of simulation){const ll=item.coords.map(c=>[c[1],c[0]]);L.polyline(ll,{color:item.type==='river'?'#94bec8':'#c6cabb',weight:item.type==='river'?21:10,opacity:.9,interactive:false}).addTo(backdrop);if(item.type==='road')L.polyline(ll,{color:'#fffef3',weight:5,interactive:false}).addTo(backdrop);}
 for(let i=0;i<9;i++)for(let j=0;j<5;j++){const x=100.57+i*.0018,y=14.357+j*.0019;if((i+j)%3===0)continue;L.rectangle([[y,x],[y+.0008,x+.0007]],{color:'#bdcbb4',weight:1,fillColor:'#d0d9c4',fillOpacity:.9,interactive:false}).addTo(backdrop);}
}
renderBackdrop();
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,6000);}
async function api(path,body){const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok){const e=Error(d.error||'เชื่อมต่อไม่สำเร็จ');e.status=r.status;e.passwordRequired=d.passwordRequired;throw e;}return d;}
const overlayDefaults={labels:true,roads:false,borders:true,water:false,airports:false,ports:false,borderDash:true,lang:'th'};
const overlayState=(()=>{try{return {...overlayDefaults,...JSON.parse(localStorage.getItem('fieldlab-overlays')||'{}')};}catch{return {...overlayDefaults};}})();
function saveOverlays(){try{localStorage.setItem('fieldlab-overlays',JSON.stringify(overlayState));}catch{}libre?.applyOverlays();}
const savedName=()=>{try{return localStorage.getItem('fieldlab-name')||'';}catch{return '';}};
const saveName=n=>{try{localStorage.setItem('fieldlab-name',n);}catch{}};
let passwordRequired=true;
function askLogin(){$('#passwordRow').hidden=!passwordRequired;$('#roomPassword').required=passwordRequired;$('#userName').value=savedName();$('#loginDialog').showModal();}
async function quickLogin(){const n=savedName();if(passwordRequired||!n)return false;try{me=await api('login',{name:n});await enter();return true;}catch{return false;}}
function setState(next,notify=false){
 if(next.revision<state.revision)return;if(Number.isFinite(next.serverNow))serverOffset=next.serverNow-Date.now();
 const old=new Map(state.features.map(f=>[f.id,f]));const changed=notify?next.features.find(f=>f.properties.kind==='alert'&&!f.properties.acknowledged&&(!old.has(f.id)||old.get(f.id).properties.updatedAt!==f.properties.updatedAt)):null;
 const imageChanged=JSON.stringify(next.image)!==JSON.stringify(state.image);state=next;
 if(imageChanged)renderBackdrop();render();if(changed){showFeature(changed,false);toast('เหตุการณ์ในห้อง: '+changed.properties.title);}
}
async function refresh(){if(refreshing){refreshAgain=true;return;}refreshing=true;try{do{refreshAgain=false;setState(await api('state'),true);}while(refreshAgain);}catch(e){if(e.status===401){events?.close();passwordRequired=e.passwordRequired!==false;if(!await quickLogin())askLogin();}else toast(e.message);}finally{refreshing=false;}}
async function mutate(operation,revision=state.revision){if(busy)throw Error('กำลังบันทึก กรุณารอสักครู่');busy=true;$('#saved').textContent='กำลังบันทึก…';try{const next=await api('operation',{...operation,revision});setState(next);return next;}catch(e){if(e.status===409)await refresh();throw e;}finally{busy=false;$('#saved').textContent='บันทึกในเบราว์เซอร์ • รุ่น '+state.revision;}}
async function enter(){
 state={revision:-1,features:[],log:[],image:null};setState(await api('state'));$('#loginDialog').close();$('#logoutBtn').hidden=false;$('#roomPassword').value='';
 events?.close();events=new EventSource('/api/events');
 events.onopen=()=>{$('#connection').textContent='เชื่อมต่อแล้ว';$('#connection').style.color='#14795b';wbxUI?.refresh();};
 events.onerror=()=>{$('#connection').textContent='ขาดการเชื่อมต่อ • กำลังลองใหม่';$('#connection').style.color='#b46c39';};
 events.addEventListener('state',e=>{if(JSON.parse(e.data).revision>state.revision){if(displayMode){if(!displayTimer)displayTimer=setTimeout(()=>{displayTimer=0;refresh();},500);}else refresh();}});
 events.addEventListener('wbx',()=>wbxUI?.refresh());
 events.addEventListener('presence',e=>$('#presence').textContent=JSON.parse(e.data).names.join(' • ')||'รอผู้ฝึก');
 events.addEventListener('heartbeat',e=>{const data=JSON.parse(e.data);if(Number.isFinite(data.serverNow))serverOffset=data.serverNow-Date.now();});
 registerTools();
 await wbxUI?.onRoomChange();
 if(new URLSearchParams(location.search).get('wbx')==='1')showWorkspace('wbx');
}
$('#loginForm').onsubmit=async e=>{e.preventDefault();const b=$('#loginForm button');b.disabled=true;try{me=await api('login',passwordRequired?{name:$('#userName').value,password:$('#roomPassword').value}:{name:$('#userName').value});saveName(me.name);await enter();$('#loginError').textContent='';}catch(err){$('#loginError').textContent=err.message;}finally{b.disabled=false;}};
$('#loginDialog').addEventListener('cancel',e=>e.preventDefault());
$('#logoutBtn').onclick=async()=>{try{await api('logout',{});saveName('');location.reload();}catch(e){toast(e.message);}};
cyxUI=createCyx({getState:()=>state,mutate,toast,showOnMap:(f)=>{showWorkspace('map');showFeature(f,true);},mapResize:()=>{map.invalidateSize();viewer?.resize();libre?.resize();}});

function showWorkspace(name,options){
 if(name==='wbx'&&!me){askLogin();return;}
 if(name!=='wbx')wbxUI?.close();
 $('#mapWorkspace').hidden=name!=='map';$('#cyxWorkspace').hidden=name!=='cyx';$('#ixrWorkspace').hidden=name!=='ixr';
 if(name==='map')cyxUI.showMap();else if(name==='cyx')cyxUI.showBoard();
 for(const [tid,n]of [['mapTab','map'],['cyxTab','cyx'],['ixrTab','ixr'],['wbxTab','wbx']]){$('#'+tid).classList.toggle('active',n===name);$('#'+tid).setAttribute('aria-pressed',String(n===name));}
 if(name==='wbx'){brx.close();wbxUI.open(options);}
 if(name==='map')requestAnimationFrame(()=>{map.invalidateSize();viewer?.resize();libre?.resize();});
}
showNaiMode();$('#naiToggle').onclick=()=>{naiMode={all:'nai',nai:'sector',sector:'all'}[naiMode];try{localStorage.setItem('fieldlab-nai-mode',naiMode);}catch{}showNaiMode();render();toast(naiModes[naiMode].slice(2));};
const brx=createBrx({getState:()=>state,esc,titles,colors,featureAt:(f,ms)=>atTime(f,simTime(state.simulation,ms)),now,toast,onShowFeature:f=>{showWorkspace('map');showFeature(f,true);}});$('#brxTab').onclick=()=>brx.open();
ixrUI=createIsr({getState:()=>state,mutate,toast,showOnMap:f=>{showWorkspace('map');showFeature(f,true);},showWorkspace});
$('#ixrTab').onclick=()=>ixrUI.show();
wbxUI=createWbx({getState:()=>state,getMe:()=>me,api,toast,now,onShowFeature:f=>{showWorkspace('map');showFeature(f,true);},onClose:()=>showWorkspace('map')});
$('#mapTab').onclick=()=>showWorkspace('map');$('#cyxTab').onclick=()=>showWorkspace('cyx');$('#wbxTab').onclick=()=>showWorkspace('wbx');
function render(){
 featuresLayer.clearLayers();layers.clear();
 for(const f of $('#map').hidden?[]:displayFeatures()){
 const p=f.properties;
 const l=L.geoJSON(f,{bubblingMouseEvents:false,style:()=>({color:p.style?.color||colors[p.kind],weight:p.style?.width||(p.kind==='route'?4:2),dashArray:p.kind==='area'?'8 6':undefined,fillOpacity:.06}),pointToLayer:(_,latlng)=>L.marker(latlng,{icon:L.divIcon({className:'',html:p.marker&&!p.sidc?pointIconSvg(p.marker.icon,p.marker.color,32):p.appearance&&p.appearance.shape!=='symbol'?'<div style="transform:rotate('+p.motion.course+'deg)">'+vesselIcon(p.appearance)+'</div>':p.sidc?new ms.Symbol(p.sidc,{size:24}).asSVG():'<div class="map-pin" style="background:'+colors[p.kind]+';width:28px;height:28px">'+symbols[p.kind]+'</div>',iconSize:[28,28],iconAnchor:[14,14]})})});
 l.on('click',e=>{if(tool!=='select'){mapClick([e.latlng.lng,e.latlng.lat]);return;}showFeature(f,false);});l.addTo(featuresLayer);layers.set(f.id,l);
 }
 const alerts=state.features.filter(f=>f.properties.kind==='alert'&&!f.properties.acknowledged);
 $('#countPoints').textContent=state.features.filter(f=>f.geometry.type==='Point').length;
 $('#countAreas').textContent=state.features.filter(f=>f.geometry.type==='Polygon').length;$('#countAlerts').textContent=alerts.length;$('#alertCount').textContent=alerts.length;
 const query=$('#search').value.trim().toLowerCase();
 const visible=state.features.filter(f=>(filter==='all'||f.properties.kind===filter||filter==='area'&&f.properties.kind==='flood')&&(f.properties.title+' '+f.properties.notes+' '+Object.values(f.properties.intel||{}).flat().join(' ')).toLowerCase().includes(query));
 $('#featureList').innerHTML=visible.length?visible.map(f=>'<button class="feature" data-id="'+esc(f.id)+'"><span class="feature-top"><span class="feature-icon" style="color:'+colors[f.properties.kind]+'">'+symbols[f.properties.kind]+'</span><b>'+esc(f.properties.title)+'</b></span><small>'+titles[f.properties.kind]+' · '+(f.properties.acknowledged?'ตรวจสอบแล้ว':{low:'ทั่วไป',medium:'เฝ้าระวัง',high:'เร่งด่วน'}[f.properties.severity])+(f.properties.intel?' · '+f.properties.intel.reliability+f.properties.intel.credibility+' · '+verification[f.properties.intel.verification]:'')+'</small></button>').join(''):'<div class="empty">ไม่พบรายการที่ตรงกัน</div>';
 $$('#featureList [data-id]').forEach(b=>b.onclick=()=>showFeature(state.features.find(f=>f.id===b.dataset.id),true));
 $('#alerts').innerHTML=alerts.length?alerts.map(f=>'<button class="alert-item wide" data-id="'+esc(f.id)+'"><b>'+esc(f.properties.title)+'</b><p>'+esc(f.properties.notes.slice(0,100))+'</p></button>').join(''):'<p class="muted">ไม่มีเหตุการณ์รอตรวจสอบ</p>';
 $$('#alerts [data-id]').forEach(b=>b.onclick=()=>showFeature(state.features.find(f=>f.id===b.dataset.id),true));
 $('#activity').innerHTML=state.log.slice(0,12).map(a=>'<div class="activity-item">'+esc(a.label)+'<small>'+esc(a.actor)+' · '+new Date(a.time).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'})+'</small></div>').join('')||'<p class="muted">เริ่มเพิ่มข้อมูลเพื่อบันทึกการฝึก</p>';
 $('#saved').textContent='บันทึกในเบราว์เซอร์ • รุ่น '+state.revision;
 if(viewer)renderCesium();libre?.render();cyxUI?.render();trainingTools?.update();refreshCards();wbxUI?.onMapChange();if(ixrUI&&!$('#ixrWorkspace').hidden&&!document.activeElement?.closest?.('#ixrTable'))ixrUI.render();
}
const when=t=>{const d=new Date(t);return Number.isFinite(d.getTime())?d.toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'}):'-';};
const toLocalInput=t=>{const d=new Date(t);if(!t||!Number.isFinite(d.getTime()))return '';const z=new Date(d.getTime()-d.getTimezoneOffset()*60000);return z.toISOString().slice(0,16);};
let coordFmt=(()=>{try{return localStorage.getItem('fieldlab-coord')||'dd';}catch{return 'dd';}})();
function setCoordFmt(f){coordFmt=f;try{localStorage.setItem('fieldlab-coord',f);}catch{}refreshCards(true);}
function featureIcon(p){try{if(p.marker&&!p.sidc)return pointIconSvg(p.marker.icon,p.marker.color,30);if(p.appearance&&p.appearance.shape&&p.appearance.shape!=='symbol')return vesselIcon(p.appearance);if(p.sidc)return new ms.Symbol(p.sidc,{size:22}).asSVG();}catch{}return '<span class="kind-glyph">'+(symbols[p.kind]||'●')+'</span>';}
function popupContent(f,onClose){const div=document.createElement('div');div.className='intel-card v2';const p=f.properties,i=p.intel,c=centerOf(currentFeature(f)),kc=p.style?.color||p.marker?.color||colors[p.kind]||'#5fb0d0';
 const sec=(icon,title,body)=>'<section class="card-sec"><h4><span>'+icon+'</span>'+title+'</h4>'+body+'</section>';
 const kv=(k,v)=>'<div class="kv"><span>'+k+'</span><div>'+v+'</div></div>';
 const fmtBtns=Object.entries(coordFormats).map(([k,v])=>'<button type="button" data-fmt="'+k+'" class="'+(k===coordFmt?'on':'')+'">'+(k==='dd'?'ทศนิยม':k==='dms'?'องศา-ลิปดา':'MGRS')+'</button>').join('');
 let html='<div class="card-head drag-grip" style="--kc:'+kc+'" title="ลากเพื่อย้าย"><span class="card-ico">'+featureIcon(p)+'</span><div class="card-titles"><small>'+esc(titles[p.kind]||'')+(p.blink?' · ⚡ กำลังกระพริบ':'')+'</small><b>'+esc(p.title)+'</b></div><button type="button" class="card-fold" aria-label="ย่อ/ขยาย" title="ย่อ / ขยาย (หรือดับเบิลคลิกที่หัว)">▾</button><button type="button" class="card-x" aria-label="ปิด">×</button></div><div class="card-body">';
 html+=sec('📍','ตำแหน่ง',(i?.location?'<p class="loc">'+esc(i.location)+'</p>':'')+'<div class="coord-val"><code>'+esc(formatCoord(c[0],c[1],coordFmt))+'</code><button type="button" class="copy-coord" title="คัดลอกพิกัด">⧉</button></div><div class="seg coord-seg">'+fmtBtns+'</div>');
 if(i)html+=sec('🛰️','ข้อมูลข่าว',kv('หน้าที่',esc(i.function||'-'))+kv('แหล่งข่าว',i.sources.length?i.sources.map(s=>'<span class="chip">'+esc(s)+'</span>').join(' ')+(i.sourceDetail?'<small class="sub">'+esc(i.sourceDetail)+'</small>':''):'-')+kv('ค่าของข่าว','<b class="rating">'+i.reliability+i.credibility+'</b><small class="sub">'+esc(reliability[i.reliability])+' / '+esc(credibility[i.credibility])+'</small>')+kv('พิสูจน์ทราบ','<span class="verify '+i.verification+'">'+verification[i.verification]+'</span>')+kv('ได้ข่าวเมื่อ',i.reportedAt?when(i.reportedAt):'-'));
 else html+='<p class="muted hint">ยังไม่ได้ใส่ข้อมูลข่าว · กด ✏️ แก้ไข เพื่อเพิ่มแหล่งข่าวและค่าของข่าว</p>';
 if(p.sector){const q=p.sector,asset=q.assetId?state.features.find(x=>x.id===q.assetId)?.properties.title:q.asset;html+=sec('▦','เซกเตอร์ '+esc(q.code),kv('ชั้นความสูง',esc(altLabel(q)))+kv('ภารกิจ',esc(q.task||'-'))+kv('เป้าหมาย',esc(q.target||'-'))+kv('Sweep width',q.sweepWidthM?(q.sweepWidthM/1852).toFixed(2)+' NM':'-')+kv('เซนเซอร์',esc(q.sensor||'-'))+kv('ผู้ปฏิบัติ',esc(asset||'-'))+kv('เวลา',(q.start?when(q.start):'-')+' → '+(q.end?when(q.end):'-'))+kv('สถานะ','<span class="verify '+({active:'checking',done:'confirmed',cancelled:'refuted'}[q.status]||'')+'">'+sectorStatus[q.status]+'</span> · ความสำคัญ'+sectorPriority[q.priority]));}
 const nav=trainingTools?.details(f);if(nav)html+=sec('🧭','การเคลื่อนที่ / ขนาด','<p class="pre">'+esc(nav)+'</p>');
 if(p.notes)html+=sec('📝','บันทึก','<p class="pre">'+esc(p.notes)+'</p>');
 const equipment=equipmentText(f);if(equipment)html+=sec('🧰','เครื่องมือรวบรวมข่าวสาร','<p class="pre">'+esc(equipment)+'</p>');
 const linked=(state.cyx?.records||[]).filter(r=>r.featureIds.includes(f.id));if(linked.length)html+=sec('📁','รายการที่เชื่อม','<p>'+esc(linked.map(r=>r.title).join(' / '))+'</p>');
 html+=(f.geometry.type==='Polygon'&&!p.circle?'<div class="card-actions"><button type="button" class="grid-btn">▦ แบ่งเซกเตอร์</button><button type="button" class="ixr-btn"></button></div>':'');
 html+='<div class="card-actions"><button type="button" class="wbx-link"></button></div><div class="card-actions"><button type="button" class="blink-toggle'+(p.blink?' on':'')+'">'+(p.blink?'⚡ หยุดกระพริบ':'⚡ กระพริบ')+'</button><button type="button" class="edit-btn primary">✏️ แก้ไข / อัปเดต</button></div><div class="card-actions"><button type="button" class="del-btn danger">🗑 ลบรายการนี้</button></div>';
 html+='<p class="meta">อัปเดตล่าสุด '+when(p.updatedAt)+(p.updatedBy?' · '+esc(p.updatedBy):'')+'</p>';
 if(p.history?.length)html+='<details class="hist"><summary>ประวัติการแก้ไข ('+p.history.length+')</summary><ol class="history">'+p.history.map(h=>'<li>'+when(h.time)+' · '+esc(h.actor)+'<br><small>'+esc(h.changes.join(', '))+'</small></li>').join('')+'</ol></details>';
 div.innerHTML=html+'</div>';
 div.querySelector('.card-x').onclick=e=>{e.stopPropagation();onClose?.();};
 div.querySelector('.card-fold').onclick=e=>{e.stopPropagation();toggleFold(f.id,div);};div.querySelector('.card-head').addEventListener('dblclick',e=>{if(e.target.closest('button'))return;e.stopPropagation();toggleFold(f.id,div);});if(foldedCards.has(f.id)){div.classList.add('folded');div.querySelector('.card-fold').textContent='▸';}
 div.querySelector('.del-btn').onclick=()=>askDelete(f.id);
 div.querySelector('.wbx-link').onclick=()=>showWorkspace('wbx',{type:'post',featureId:f.id});
 div.querySelectorAll('[data-fmt]').forEach(b=>b.onclick=()=>setCoordFmt(b.dataset.fmt));
 div.querySelector('.copy-coord').onclick=async()=>{try{await navigator.clipboard.writeText(formatCoord(c[0],c[1],coordFmt));toast('คัดลอกพิกัดแล้ว');}catch{toast('คัดลอกไม่สำเร็จ');}};
 div.querySelector('.blink-toggle').onclick=async()=>{const cur=state.features.find(x=>x.id===f.id);if(!cur)return;const g=structuredClone(cur);if(g.properties.blink)delete g.properties.blink;else g.properties.blink=true;try{await mutate({action:'upsert',feature:g});}catch(e){toast(e.message);}};
 div.querySelector('.grid-btn')?.addEventListener('click',()=>openGrid(f));div.querySelector('.ixr-btn')?.addEventListener('click',()=>ixrUI.show());
 div.querySelector('.edit-btn').onclick=()=>{const current=state.features.find(x=>x.id===f.id);if(current)openEditor(current);else{closeCard(f.id);toast('รายการนี้ถูกลบไปแล้ว');}};
 return div;}
const cards=[];const MAX_CARDS=3;let cardZ=850;
const foldedCards=new Set();
function toggleFold(fid,div){const on=!foldedCards.has(fid);if(on)foldedCards.add(fid);else foldedCards.delete(fid);div.classList.toggle('folded',on);const b=div.querySelector('.card-fold');if(b)b.textContent=on?'▸':'▾';}
function confirmBox(title,lines,okText='ลบเลย'){return new Promise(res=>{const d=$('#confirmDialog');$('#confirmTitle').textContent=title;$('#confirmBody').innerHTML=lines.map(l=>'<p>'+esc(l)+'</p>').join('');$('#confirmOk').textContent=okText;const done=v=>{d.close();res(v);};$('#confirmOk').onclick=()=>done(true);$('#confirmCancel').onclick=()=>done(false);d.oncancel=e=>{e.preventDefault();done(false);};d.showModal();$('#confirmCancel').focus();});}
async function askDelete(fid){const f=state.features.find(x=>x.id===fid);if(!f){closeCard(fid);toast('รายการนี้ถูกลบไปแล้ว');return;}if(!me){askLogin();return;}
 const p=f.properties,lines=['ทุกคนในห้องจะไม่เห็นรายการนี้อีก และย้อนกลับไม่ได้'];
 const linked=(state.cyx?.records||[]).filter(r=>r.featureIds.includes(fid));if(linked.length){await confirmBox('ลบไม่ได้ตอนนี้',['รายการ "'+p.title+'" เชื่อมกับ: '+linked.map(r=>r.title).join(', '),'กรุณานำการเชื่อมโยงออกก่อน แล้วค่อยลบ'],'เข้าใจแล้ว');return;}
 const kids=state.features.filter(x=>x.properties.sector?.parentId===fid);if(kids.length)lines.push('พื้นที่นี้มีเซกเตอร์อยู่ข้างใน '+kids.length+' ช่อง — เซกเตอร์จะไม่ถูกลบตาม แต่จะกลายเป็น "ไม่ระบุ NAI"');
 const tasks=state.features.filter(x=>x.properties.sector?.assetId===fid);if(tasks.length)lines.push('รายการนี้ถูกมอบหมายให้เซกเตอร์ '+tasks.map(x=>x.properties.sector.code).join(', ')+' อยู่');
 if(!await confirmBox('ลบ "'+p.title+'" ออกจากแผนที่?',lines))return;
 try{await mutate({action:'delete',id:fid});closeCard(fid);map.closePopup();toast('ลบ '+p.title+' แล้ว');}catch(e){toast('ลบไม่สำเร็จ: '+e.message);}}
function cardKey(f){return JSON.stringify([f.properties.updatedAt,f.properties.blink,coordFmt,state.cyx?.records?.length||0]);}
function closeCard(id){const i=cards.findIndex(c=>c.id===id);if(i>=0){cards[i].el.remove();cards.splice(i,1);}}
function fillCard(card,f){card.el.replaceChildren(popupContent(f,()=>closeCard(card.id)));card.key=cardKey(f);}
function refreshCards(force=false,movingOnly=false){for(const card of [...cards]){const f=state.features.find(x=>x.id===card.id);if(!f){closeCard(card.id);continue;}if(movingOnly&&!f.properties.motion)continue;if(force||movingOnly||card.key!==cardKey(f))fillCard(card,f);}}
function showFeature(f,focus){
 if(!f)return;f=state.features.find(x=>x.id===f.id)||f;const c=centerOf(currentFeature(f));
 if(view==='2d'&&base==='offline'){if(focus)map.panTo([c[1],c[0]]);L.popup().setLatLng([c[1],c[0]]).setContent(popupContent(f,()=>map.closePopup())).openOn(map);return;}
 if(focus)flyTo(c);
 let card=cards.find(x=>x.id===f.id);
 if(card){cards.splice(cards.indexOf(card),1);cards.push(card);fillCard(card,f);card.el.style.zIndex=String(++cardZ);card.el.classList.remove('flash');void card.el.offsetWidth;card.el.classList.add('flash');return;}
 if(cards.length>=MAX_CARDS)closeCard(cards[0].id);
 const used=new Set(cards.map(x=>x.slot));const slot=[0,1,2].find(n=>!used.has(n));
 const el=document.createElement('div');el.className='map-popup info-card slot-'+slot;$('.map-stage').append(el);
 card={id:f.id,el,slot,key:''};cards.push(card);fillCard(card,f);makeDraggable(el,'card'+slot);
 el.style.zIndex=String(++cardZ);el.addEventListener('pointerdown',()=>{el.style.zIndex=String(++cardZ);});
}
$('#search').oninput=render;
$$('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;$$('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));render();});
function setTool(next){map.closePopup();if(!me){askLogin();return;}tool=next;draft=[];trainingTools?.reset();draftLayer.clearLayers();if(viewer)renderCesium();libre?.render();$$('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));$('#drawBar').hidden=tool==='select';$('#finishDraw').hidden=['observation','alert','military','vessel','aircraft','circle'].includes(tool);$('#drawHint').textContent=['observation','alert','military','vessel','aircraft','circle'].includes(tool)?'คลิกบนแผนที่เพื่อเพิ่ม'+titles[tool]:'คลิกแต่ละมุม แล้วกดเสร็จสิ้น';map.getContainer().style.cursor=tool==='select'?'':'crosshair';trainingTools?.update();}
$$('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));$('#addBtn').onclick=()=>openEditor({type:'Feature',id:id(),geometry:{type:'Point',coordinates:getCenter()},properties:{title:'',notes:'',kind:'observation',severity:'low',acknowledged:false}});
function mapClick(c){
 if(tool==='select')return;
 if(trainingTools?.click(c,tool))return;
 if(tool==='vehicle'){setTool('select');const vn=state.features.filter(x=>['car','truck'].includes(x.properties?.appearance?.shape)).length+1,vf={type:'Feature',id:id(),geometry:{type:'Point',coordinates:c},properties:{title:'รถ '+vn,notes:'',kind:'vessel',severity:'low',acknowledged:false,sidc:'SFSPXM---------',appearance:{shape:'car',color:'#ffb000'},motion:{course:0,speedKnots:0,epoch:simTime(state.simulation,now())}}};mutate({action:'upsert',feature:vf}).then(()=>{toast('วาง'+vf.properties.title+'แล้ว');globalThis.dispatchEvent(new CustomEvent('fl-vehicle',{detail:vf.id}));}).catch(e=>toast('วางรถไม่สำเร็จ: '+e.message));return;}
 if(['observation','alert','military','vessel','aircraft','circle'].includes(tool)){const kind=tool;setTool('select');openEditor({type:'Feature',id:id(),geometry:{type:'Point',coordinates:c},properties:{title:'',notes:'',kind,severity:kind==='alert'?'high':'low',acknowledged:false}});return;}
 draft.push(c);draftLayer.clearLayers();L.polyline(draft.map(c=>[c[1],c[0]]),{color:colors[tool],weight:3,dashArray:'6 5'}).addTo(draftLayer);for(const p of draft)L.circleMarker([p[1],p[0]],{radius:4,color:colors[tool]}).addTo(draftLayer);$('#drawHint').textContent='วางแล้ว '+draft.length+' จุด • คลิกต่อหรือกดเสร็จสิ้น';if(viewer)renderCesium();libre?.render();trainingTools?.update();
}
map.on('click',e=>mapClick([e.latlng.lng,e.latlng.lat]));map.on('mousemove',e=>$('#coords').textContent='WGS84 · '+e.latlng.lat.toFixed(5)+'° N, '+e.latlng.lng.toFixed(5)+'° E');
$('#cancelDraw').onclick=()=>setTool('select');$('#finishDraw').onclick=()=>{const min=['route','measure'].includes(tool)?2:3;if(draft.length<min){toast('ต้องวางอย่างน้อย '+min+' จุด');return;}const kind=tool==='measure'?'route':tool,c=structuredClone(draft),g=kind==='route'?{type:'LineString',coordinates:c}:{type:'Polygon',coordinates:[[...c,c[0]]]};setTool('select');openEditor({type:'Feature',id:id(),geometry:g,properties:{title:kind==='sector'?'เซกเตอร์ '+nextSectorCode():'',notes:'',kind,severity:'low',acknowledged:false,...(kind==='sector'?{sector:defaultSector(nextSectorCode()),style:{color:'#ff9f43',width:3,dash:true}}:{})}});};
function openEditor(f){
 f=currentFeature(f);trainingTools?.load(f);equipmentEditor.load(f.properties.collectionTools||[]);editing=structuredClone(f);editRevision=state.revision;const p=f.properties,point=f.geometry.type==='Point';
 $('#editTitle').textContent=state.features.some(x=>x.id===f.id)?'แก้ไขข้อมูล':'เพิ่ม'+titles[p.kind];
 loadStyle(f);loadMarker(f);loadSector(f);$('#mapLabelRow').hidden=f.geometry.type!=='Polygon';$('#mapLabelInput').value=p.mapLabel||'';$('#featureBlink').checked=!!p.blink;$('#featureTitle').value=p.title;$('#featureNotes').value=p.notes;$('#featureKind').value=p.kind==='flood'?'area':p.kind;loadIntel(p.intel);$('#featureSeverity').value=p.severity;$('#ack').checked=p.acknowledged;
 $$('#featureKind option').forEach(o=>o.hidden=point?!['observation','alert','military','vessel','aircraft'].includes(o.value):f.geometry.type==='Polygon'?!['area','circle','sector'].includes(o.value):o.value!=='route');
 if(f.properties.kind==='circle')$$('#featureKind option').forEach(o=>o.hidden=o.value!=='circle');else if(f.geometry.type==='Polygon')$('#featureKind option[value=circle]').hidden=true;$('#pointCoords').hidden=!point;$('#lat').required=point;$('#lng').required=point;
 if(point){$('#lng').value=f.geometry.coordinates[0];$('#lat').value=f.geometry.coordinates[1];}
 $('#deleteFeature').hidden=!state.features.some(x=>x.id===f.id);$('#editError').textContent='';$('#editDialog').showModal();
}
const swatches=['#e4b452','#e05d5d','#4fa3e0','#3fbf7f','#b57be8','#f08a3c','#ffffff','#1c2a33'];
$('#styleSwatches').innerHTML=swatches.map(c=>'<button type="button" class="swatch" data-color="'+c+'" style="background:'+c+'" aria-label="สี '+c+'"></button>').join('');
$$('#styleSwatches .swatch').forEach(b=>b.onclick=()=>{$('#styleColor').value=b.dataset.color;$('#styleColor').dataset.touched='1';markSwatch();});
$('#styleColor').oninput=()=>{$('#styleColor').dataset.touched='1';markSwatch();};
function markSwatch(){$$('#styleSwatches .swatch').forEach(b=>b.classList.toggle('on',b.dataset.color===$('#styleColor').value.toLowerCase()));}
function loadStyle(f){const line=f.geometry.type!=='Point',st=f.properties.style;$('#styleFields').hidden=!line;$('#styleColor').value=st?.color||colors[f.properties.kind]||'#e4b452';$('#styleColor').dataset.touched=st?'1':'';$('#styleWidth').value=String(st?.width||3);$('#styleDash').checked=!!st?.dash;markSwatch();}
function readStyle(f){if(f.geometry.type==='Point'){delete f.properties.style;return;}const st={color:$('#styleColor').value.toLowerCase(),width:Number($('#styleWidth').value),dash:$('#styleDash').checked};const untouched=!$('#styleColor').dataset.touched&&st.width===3&&!st.dash;if(untouched&&!editing.properties.style)delete f.properties.style;else f.properties.style=st;}
$('#styleWidth').onchange=$('#styleDash').onchange=()=>{$('#styleColor').dataset.touched='1';};
let markerIcon=null;
$('#markerGrid').innerHTML=Object.entries(pointIcons).map(([k,v])=>'<button type="button" class="marker-opt" data-icon="'+k+'"><span>'+pointIconSvg(k,'#e05d5d',30)+'</span><small>'+v.label+'</small></button>').join('');
function paintMarkerGrid(){const c=$('#markerColor').value;$$('#markerGrid .marker-opt').forEach(b=>{b.classList.toggle('on',b.dataset.icon===markerIcon);b.querySelector('span').innerHTML=pointIconSvg(b.dataset.icon,c,30);});}
$$('#markerGrid .marker-opt').forEach(b=>b.onclick=()=>{markerIcon=b.dataset.icon;paintMarkerGrid();});$('#markerColor').oninput=paintMarkerGrid;
function markerAllowed(kind,f){return f.geometry.type==='Point'&&['observation','alert'].includes(kind);}
function loadMarker(f){const p=f.properties,isNew=!state.features.some(x=>x.id===f.id);$('#markerFields').hidden=!markerAllowed(p.kind,f);markerIcon=p.marker?.icon||(isNew&&p.kind==='observation'?'pin':null);$('#markerColor').value=p.marker?.color||(p.kind==='alert'?'#f08a3c':'#e05d5d');paintMarkerGrid();}
function readMarker(f){if(markerAllowed(f.properties.kind,f)&&markerIcon)f.properties.marker={icon:markerIcon,color:$('#markerColor').value.toLowerCase()};else delete f.properties.marker;}
$('#secSweepUnit').innerHTML=Object.entries(units).map(([v,u])=>'<option value="'+v+'">'+u.label+'</option>').join('');$('#secSweepUnit').value='nm';
function nextSectorCode(){const used=new Set(state.features.filter(f=>f.properties.sector).map(f=>f.properties.sector.code));for(let i=1;i<1000;i++)if(!used.has('S'+i))return 'S'+i;return 'S';}
const isoLocal=t=>{const d=new Date(t);if(!t||!Number.isFinite(d.getTime()))return '';return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
function loadSector(f){const isSec=f.properties.kind==='sector';$('#sectorFields').hidden=!isSec;if(!isSec)return;const q=f.properties.sector||defaultSector(nextSectorCode()),u=units[$('#secSweepUnit').value].factor;
 const nais=state.features.filter(x=>['area','circle'].includes(x.properties.kind));$('#secParent').innerHTML='<option value="">— อัตโนมัติ / ไม่ระบุ —</option>'+nais.map(n=>'<option value="'+esc(n.id)+'">'+esc(n.properties.mapLabel||n.properties.title)+'</option>').join('');$('#secParent').value=q.parentId&&nais.some(n=>n.id===q.parentId)?q.parentId:'';
 $('#secCode').value=q.code;$('#secStatus').value=q.status;$('#secAltMin').value=q.altMinFt;$('#secAltMax').value=q.altMaxFt;$('#secTask').value=q.task;$('#secTarget').value=q.target;$('#secSweep').value=q.sweepWidthM?+(q.sweepWidthM/u).toFixed(3):'';$('#secSensor').value=q.sensor||'EO/IR';$('#secPriority').value=q.priority;$('#secStart').value=isoLocal(q.start);$('#secEnd').value=isoLocal(q.end);
 const movers=state.features.filter(x=>['aircraft','vessel'].includes(x.properties.kind));$('#secAsset').innerHTML='<option value="">— ยังไม่มอบหมาย —</option>'+movers.map(m=>'<option value="'+esc(m.id)+'">'+(m.properties.kind==='aircraft'?'✈ ':'⚓ ')+esc(m.properties.title)+'</option>').join('');$('#secAsset').value=q.assetId&&movers.some(m=>m.id===q.assetId)?q.assetId:'';}
function readSector(f){if(f.properties.kind!=='sector'){delete f.properties.sector;return;}const old=f.properties.sector||{},u=units[$('#secSweepUnit').value].factor,t=v=>v?new Date(v).toISOString():'';
 f.properties.sector={...old,code:$('#secCode').value.trim()||nextSectorCode(),status:$('#secStatus').value,altMinFt:Number($('#secAltMin').value)||0,altMaxFt:Number($('#secAltMax').value)||0,task:$('#secTask').value,target:$('#secTarget').value,sweepWidthM:(Number($('#secSweep').value)||0)*u,sensor:$('#secSensor').value,priority:$('#secPriority').value,start:t($('#secStart').value),end:t($('#secEnd').value),assetId:$('#secAsset').value,parentId:$('#secParent').value||autoParent(f),extra:old.extra||{}};}
function autoParent(f){const r=f.geometry.coordinates[0].slice(0,-1);if(!r.length)return '';const c=[r.reduce((a,p)=>a+p[0],0)/r.length,r.reduce((a,p)=>a+p[1],0)/r.length];const size=x=>{const [w,s2,e,n]=bbox(x.geometry.coordinates[0]);return (e-w)*(n-s2);};return state.features.filter(x=>x.id!==f.id&&['area','circle'].includes(x.properties.kind)&&inside(c,x.geometry.coordinates[0])).sort((a,b)=>size(a)-size(b))[0]?.id||'';}
$('#secAssign').onclick=()=>{if(!$('#secAsset').value){toast('เลือกอากาศยานหรือเรือก่อน');return;}if(!(Number($('#secSweep').value)>0)){toast('ใส่ความกว้างแนวตรวจการณ์ (sweep width) ก่อน');return;}pendingAssign=true;$('#editForm').requestSubmit();};
async function assignSector(secFeature){try{const q=secFeature.properties.sector,raw=state.features.find(x=>x.id===q.assetId);if(!raw)throw Error('ไม่พบอากาศยาน/เรือ');
 const pts=sectorSearchRoute(secFeature.geometry.coordinates[0],q.sweepWidthM),cur=currentFeature(raw),g=structuredClone(raw);const t=simTime(state.simulation,now());
 g.geometry={type:'Point',coordinates:[...cur.geometry.coordinates]};g.properties.motion={...g.properties.motion,epoch:t,route:{waypoints:[[...cur.geometry.coordinates],...pts],endMode:'loop',offsetM:0}};
 if(g.properties.kind==='aircraft'&&q.altMaxFt)g.properties.altitudeFt=Math.round((q.altMinFt+q.altMaxFt)/2);
 await mutate({action:'upsert',feature:g});toast(raw.properties.title+' เริ่มค้นหาเซกเตอร์ '+q.code+' · '+pts.length/2+' ขา');}catch(e){toast('มอบหมายไม่สำเร็จ: '+e.message);}}
let gridSource=null;
function openGrid(f){gridSource=f;$('#gridSource').textContent='พื้นที่: '+f.properties.title;$('#gridError').textContent='';$('#gridPrefix').value=f.properties.mapLabel?f.properties.mapLabel.replace(/\s+/g,'').slice(0,12)+'-':'';$('#gridDialog').showModal();}
$('#gridForm').onsubmit=async e=>{e.preventDefault();try{const ring=gridSource.geometry.coordinates[0],cells=divideArea(ring,Number($('#gridRows').value),Number($('#gridCols').value),$('#gridPrefix').value.trim());if(!cells.length)throw Error('ไม่มีช่องที่อยู่ในพื้นที่ ลองลดจำนวนแถว/คอลัมน์');
 const altMinFt=Number($('#gridAltMin').value)||0,altMaxFt=Number($('#gridAltMax').value)||0;
 const feats=cells.map(c=>({type:'Feature',id:id(),geometry:{type:'Polygon',coordinates:[c.ring]},properties:{title:'เซกเตอร์ '+c.code,notes:'แบ่งจาก '+gridSource.properties.title,kind:'sector',severity:'low',acknowledged:false,style:{color:'#ff9f43',width:2,dash:true},sector:{...defaultSector(c.code),parentId:gridSource.id,altMinFt,altMaxFt}}}));
 await mutate({action:'import',features:feats});$('#gridDialog').close();toast('สร้าง '+feats.length+' เซกเตอร์แล้ว');}catch(err){$('#gridError').textContent=err.message;}};

function loadIntel(i){i=i||{};$('#intelFunction').value=i.function||'';$('#intelLocation').value=i.location||'';$('#intelSourceDetail').value=i.sourceDetail||'';$('#intelReliability').value=i.reliability||'F';$('#intelCredibility').value=i.credibility||'6';$('#intelVerification').value=i.verification||'unverified';$('#intelReportedAt').value=toLocalInput(i.reportedAt);$$('[name=intelSource]').forEach(x=>x.checked=(i.sources||[]).includes(x.value));}
function readIntel(){const sources=$$('[name=intelSource]').filter(x=>x.checked).map(x=>x.value),t=$('#intelReportedAt').value;return {function:$('#intelFunction').value,location:$('#intelLocation').value,sources,sourceDetail:$('#intelSourceDetail').value,reliability:$('#intelReliability').value,credibility:$('#intelCredibility').value,verification:$('#intelVerification').value,reportedAt:t?new Date(t).toISOString():''};}
$('#editForm').onsubmit=async e=>{e.preventDefault();const b=$('#saveFeature');b.disabled=true;try{
 const f=structuredClone(editing);f.properties={...f.properties,title:$('#featureTitle').value,notes:$('#featureNotes').value,kind:$('#featureKind').value,severity:$('#featureSeverity').value,acknowledged:$('#ack').checked,collectionTools:equipmentEditor.read()};{const i=readIntel(),blank=!i.function&&!i.location&&!i.sources.length&&!i.sourceDetail&&i.reliability==='F'&&i.credibility==='6'&&i.verification==='unverified'&&!i.reportedAt;if(blank&&!editing.properties.intel)delete f.properties.intel;else f.properties.intel=i;}
 if(f.geometry.type==='Point')f.geometry.coordinates=[Number($('#lng').value),Number($('#lat').value)];
 readStyle(f);readMarker(f);readSector(f);{const ml=$('#mapLabelInput').value.trim();if(f.geometry.type==='Polygon'&&ml)f.properties.mapLabel=ml;else delete f.properties.mapLabel;}if($('#featureBlink').checked)f.properties.blink=true;else delete f.properties.blink;trainingTools?.read(f);await mutate({action:'upsert',feature:f},editRevision);$('#editDialog').close();if(pendingAssign){pendingAssign=false;await assignSector(f);}showFeature(state.features.find(x=>x.id===f.id),false);toast('บันทึกแล้ว (เก็บในเบราว์เซอร์นี้)');
 }catch(err){$('#editError').textContent=err.message;if(err.status===409)editRevision=state.revision;}finally{b.disabled=false;}};
$('#deleteFeature').onclick=async()=>{if(!await confirmBox('ลบ "'+(editing.properties.title||'รายการนี้')+'" ออกจากแผนที่?',['ทุกคนในห้องจะไม่เห็นรายการนี้อีก และย้อนกลับไม่ได้']))return;try{await mutate({action:'delete',id:editing.id},editRevision);$('#editDialog').close();map.closePopup();closeCard(editing.id);toast('ลบรายการแล้ว');}catch(e){$('#editError').textContent=e.message;if(e.status===409)editRevision=state.revision;}};
$$('[data-close]').forEach(b=>b.onclick=()=>$('#'+b.dataset.close).close());
$('#settingsBtn').onclick=()=>$('#settingsDialog').showModal();
function getCenter(){if(isLibre(base)&&libre)return libre.center();if(view==='2d'&&base==='offline'){const c=map.getCenter();return [c.lng,c.lat];}if(viewer){const canvas=viewer.scene.canvas,pos=new Cesium.Cartesian2(canvas.clientWidth/2,canvas.clientHeight/2);const p=viewer.camera.pickEllipsoid(pos);if(p){const c=Cesium.Cartographic.fromCartesian(p);return [Cesium.Math.toDegrees(c.longitude),Cesium.Math.toDegrees(c.latitude)];}}return [100.57,14.356];}
function flyTo(c){if(isLibre(base)&&libre){libre.fly(c);return;}if(view==='2d'&&base==='offline')map.setView([c[1],c[0]],14);else if(viewer)viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(c[0],c[1]-(view==='3d'?.018:0),view==='3d'?3500:5500),orientation:{heading:0,pitch:Cesium.Math.toRadians(view==='3d'?-55:-90),roll:0},duration:.6});}
$('#homeBtn').onclick=()=>flyTo([100.57,14.356]);
function registerTools(){if(!document.modelContext?.registerTool||window.fieldlabTools)return;window.fieldlabTools=true;try{Promise.resolve(document.modelContext.registerTool({name:'read_training_room',title:'อ่านสถานการณ์ฝึก',description:'Read the current room features and revision without changing data.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:true},execute(input){if(Object.keys(input||{}).length)throw Error('No arguments accepted');return structuredClone({revision:state.revision,features:state.features});}})).catch(()=>{});}catch{}}
async function ensureCesium(){
 if(viewer)return;
 window.CESIUM_BASE_URL='/vendor/cesium/';
 if(!window.Cesium)await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/vendor/cesium/Cesium.js';s.onload=resolve;s.onerror=()=>reject(Error('โหลดเครื่องมือ 3D ไม่สำเร็จ'));document.head.append(s);});
 Cesium.Ion.defaultAccessToken=''; Cesium.GoogleMaps.getDefaultCredit=()=>new Cesium.Credit('<img alt="Google" src="/google-credit.png" style="vertical-align:-6px">',true);
 viewer=new Cesium.Viewer('cesium',{baseLayer:false,baseLayerPicker:false,geocoder:false,animation:false,timeline:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,fullscreenButton:false,infoBox:false,selectionIndicator:false,requestRenderMode:true,terrainProvider:new Cesium.EllipsoidTerrainProvider()});
 viewer.scene.globe.baseColor=Cesium.Color.fromCssColorString('#dae6d6');
 if(earthMode){viewer.scene.globe.tileLoadProgressEvent.addEventListener(count=>document.body.dataset.imageryReady=String(count===0));await addWorldImagery();}
 viewer.scene.globe.depthTestAgainstTerrain=true;
 viewer.scene.screenSpaceCameraController.enableCollisionDetection=true;
 viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
 viewer.screenSpaceEventHandler.setInputAction(e=>{
  const picked=viewer.scene.pick(e.position);
  if(tool==='select'){const f=state.features.find(f=>f.id===picked?.id?.id);if(f)showFeature(f,false);return;}
  let pos;if(viewer.scene.pickPositionSupported)pos=viewer.scene.pickPosition(e.position);if(!pos)pos=viewer.camera.pickEllipsoid(e.position);
  if(pos){const c=Cesium.Cartographic.fromCartesian(pos);mapClick([Cesium.Math.toDegrees(c.longitude),Cesium.Math.toDegrees(c.latitude)]);}
 },Cesium.ScreenSpaceEventType.LEFT_CLICK);
 viewer.scene.renderError.addEventListener(()=>toast('อุปกรณ์นี้แสดง 3D ไม่สำเร็จ กรุณากลับมุมมอง 2D'));
}
function renderCesium(){
 if(!viewer)return;const C=Cesium;viewer.entities.removeAll();
 if(base==='offline'&&!state.image&&!earthMode)for(let i=0;i<simulation.length;i++){const s=simulation[i];viewer.entities.add({id:'bg-'+i,polyline:{positions:C.Cartesian3.fromDegreesArray(s.coords.flat()),width:s.type==='river'?20:7,material:C.Color.fromCssColorString(s.type==='river'?'#94bec8':'#f7f5de'),clampToGround:true}});}
 if(state.image&&base==='offline'){const b=state.image.bounds;viewer.entities.add({id:'local-image',rectangle:{coordinates:C.Rectangle.fromDegrees(...b),material:new C.ImageMaterialProperty({image:state.image.url,transparent:true}),height:0}});}
 const drawEntity=f=>{
 const p=f.properties,g=f.geometry,color=C.Color.fromCssColorString(p.style?.color||colors[p.kind]||'#f3bc56');const opts={id:f.id};
 if(g.type==='Point'){opts.position=C.Cartesian3.fromDegrees(...g.coordinates);opts.point={pixelSize:p.kind==='alert'?16:12,color,outlineColor:C.Color.WHITE,outlineWidth:3,heightReference:C.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY};opts.label={distanceDisplayCondition:earthMode?new C.DistanceDisplayCondition(0,350000):undefined,text:p.title,font:'14px sans-serif',fillColor:C.Color.fromCssColorString('#173f38'),outlineColor:C.Color.WHITE,outlineWidth:4,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(0,-27),heightReference:C.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY};}
 if(g.type==='LineString')opts.polyline={positions:C.Cartesian3.fromDegreesArray(g.coordinates.flat()),width:4,material:color,clampToGround:true};
 if(g.type==='Polygon'){const rings=g.coordinates;opts.polygon={hierarchy:new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(rings[0].flat()),rings.slice(1).map(r=>new C.PolygonHierarchy(C.Cartesian3.fromDegreesArray(r.flat())))),material:color.withAlpha(.12)};opts.polyline={positions:C.Cartesian3.fromDegreesArray(rings[0].flat()),width:2,material:color,clampToGround:true};}
 if(p.sidc&&g.type==='Point'){delete opts.point;opts.billboard={image:p.appearance&&p.appearance.shape!=='symbol'?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(vesselIcon(p.appearance)):new ms.Symbol(p.sidc,{size:24,...(p.motion?{direction:p.motion.course}:{})}).asCanvas(),rotation:p.appearance&&p.appearance.shape!=='symbol'?-C.Math.toRadians(p.motion.course):0,heightReference:C.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY};}viewer.entities.add(opts);
 };
 displayFeatures().forEach(drawEntity);
 if(draft.length>1)drawEntity({id:'draft',geometry:{type:'LineString',coordinates:draft},properties:{kind:tool,title:''}});
 viewer.scene.requestRender();
}
async function setView(mode,requestedCenter){map.closePopup();
 if(isLibre(base)){view=mode;$('#map').hidden=true;$('#cesium').hidden=true;$('#libre').hidden=false;if(!libre)libre=createLibre({getSimSeconds:()=>simTime(state.simulation,now()),onRotate:showBearing,getOverlays:()=>overlayState,base,center:requestedCenter||[100.57,14.356],mode,getFeatures:displayFeatures,getVectorMinutes:()=>state.vectorMinutes??15,getDraft:()=>draft,getTool:()=>tool,getImage:()=>state.image,onClick:mapClick,onSelect:f=>showFeature(f,false),getPreview:()=>trainingTools?.preview()||[],onMove:c=>{$('#coords').textContent='WGS84 · '+formatCoord(c[0],c[1],coordFmt);if(trainingTools?.move(c)&&!movePending){movePending=true;requestAnimationFrame(()=>{movePending=false;libre?.render();});}},onStatus:text=>{$('#mapStatus').textContent=text;$('#mapStatus').hidden=!text;}});else {libre.setBase(base);libre.setView(mode);}libre.resize();libre.render();updateMapLabel();$('#view2d').classList.toggle('active',mode==='2d');$('#view3d').classList.toggle('active',mode==='3d');return;}
 $('#libre').hidden=true;$('#mapStatus').hidden=true;
 const c=requestedCenter||getCenter();
 if(mode==='2d'&&base==='photorealistic'){toast('ภาพ Photorealistic ใช้ในมุมมอง 3D • เลือกแผนที่ถนนหรือดาวเทียมเพื่อใช้ 2D');return;}
 if(mode==='2d'&&base==='offline'){$('#cesium').hidden=true;$('#map').hidden=false;view=mode;render();map.invalidateSize();map.setView([c[1],c[0]],14);}
 else{try{$('#cesium').hidden=false;await ensureCesium();$('#map').hidden=true;view=mode;viewer.resize();if(mode==='2d')viewer.scene.morphTo2D(0);else viewer.scene.morphTo3D(0);renderCesium();flyTo(c);}catch(e){$('#cesium').hidden=true;$('#map').hidden=false;view='2d';render();toast(e.message);return;}}
 $('#view2d').classList.toggle('active',view==='2d');$('#view3d').classList.toggle('active',view==='3d');
 $('#mapLabel').textContent=base==='offline'?(state.image?'ภาพนำเข้าของหน่วยงาน':view==='3d'?(earthMode?'โลกอ้างอิงความละเอียดต่ำ • ไม่ใช่ภาพ Google':'3D จำลอง • พื้นทรงรี ไม่มีระดับความสูง'):'แผนที่จำลอง • ไม่ใช่พื้นที่จริง'):'Google • '+{roadmap:'ถนน',satellite:'ดาวเทียม',terrain:'ภูมิประเทศ',photorealistic:'Photorealistic 3D'}[base];
}
$('#view2d').onclick=()=>setView('2d');$('#view3d').onclick=()=>setView('3d');
$('#applyMap').onclick=async()=>{
 const preservedCenter=getCenter();const wanted=$('#baseMap').value,key=$('#googleKey').value.trim(),b=$('#applyMap');$('#settingsError').textContent='';
 if(wanted!=='offline'&&!isLibre(wanted)&&!key){$('#settingsError').textContent='กรุณาใส่ Google Map Tiles API key ก่อน';return;}
 b.disabled=true;const oldBase=base;
 try{
 if(isLibre(wanted)){base=wanted;await setView(view,preservedCenter);}
 else if(wanted==='offline'){if(viewer){if(tileset){viewer.scene.primitives.remove(tileset);tileset=null;}viewer.imageryLayers.removeAll();viewer.scene.globe.show=true;if(earthMode)await addWorldImagery();}base=wanted;await setView(earthMode?'3d':'2d',preservedCenter);}
 else{
 $('#cesium').hidden=false;await ensureCesium();let prepared;
 if(wanted==='photorealistic')prepared=await Cesium.createGooglePhotorealistic3DTileset({key,onlyUsingWithGoogleGeocoder:true},{cacheBytes:256*1024*1024,maximumCacheOverflowBytes:128*1024*1024,maximumScreenSpaceError:24});
 else prepared=await Cesium.Google2DImageryProvider.fromUrl({key,mapType:wanted,language:'th-TH',region:'TH'});
 if(tileset){viewer.scene.primitives.remove(tileset);tileset=null;}viewer.imageryLayers.removeAll();
 if(wanted==='photorealistic'){tileset=viewer.scene.primitives.add(prepared);viewer.scene.globe.show=false;}else{viewer.imageryLayers.addImageryProvider(prepared);viewer.scene.globe.show=true;prepared.errorEvent.addEventListener(()=>toast('Google โหลดบางส่วนไม่สำเร็จ ตรวจสิทธิ์ key และการเชื่อมต่อ'));}
 base=wanted;await setView(wanted==='photorealistic'||earthMode?'3d':'2d',preservedCenter);
 }
 $('#settingsDialog').close();toast('เปลี่ยนแผนที่แล้ว');
 }catch(e){base=oldBase;$('#settingsError').textContent='เชื่อมต่อ Google ไม่สำเร็จ ตรวจ API key, Map Tiles API, โควตา และอินเทอร์เน็ต';if(base==='offline')await setView('2d');}finally{b.disabled=false;}
};
$('#applyImage').onclick=async()=>{
 const b=$('#applyImage');b.disabled=true;try{
 const file=$('#imageFile').files[0];if(!file||file.size>5*1024*1024)throw Error('เลือกรูปภาพขนาดไม่เกิน 5 MB');
 const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('อ่านภาพไม่สำเร็จ'));r.readAsDataURL(file);});
 await new Promise((resolve,reject)=>{const i=new Image();i.onload=resolve;i.onerror=()=>reject(Error('ไฟล์ภาพไม่ถูกต้อง'));i.src=data;});
 const bounds=['west','south','east','north'].map(s=>Number($('#'+s).value));await mutate({action:'image',image:{data,bounds}});$('#settingsDialog').close();toast('ภาพแผนที่ถูกบันทึกให้ทุกคนแล้ว');if(isLibre(base))libre?.fit(bounds);if(base==='offline'){$('#mapLabel').textContent='ภาพนำเข้าของหน่วยงาน';if(view==='2d')map.fitBounds([[bounds[1],bounds[0]],[bounds[3],bounds[2]]]);}
 }catch(e){$('#settingsError').textContent=e.message;}finally{b.disabled=false;}
};
$('#clearImage').onclick=async()=>{if(!state.image)return;if(!confirm('นำภาพพื้นหลังออกสำหรับทุกคนในห้อง?'))return;try{await mutate({action:'image',image:null});updateMapLabel();toast('นำภาพพื้นหลังออกแล้ว');}catch(e){$('#settingsError').textContent=e.message;}};
$('#importBtn').onclick=()=>$('#importDialog').showModal();
$('#confirmImport').onclick=async()=>{
 const b=$('#confirmImport');b.disabled=true;try{const file=$('#importFile').files[0];if(!file||file.size>100e6)throw Error('เลือกไฟล์ GeoJSON / KML ไม่เกิน 100 MB');const features=parseImport(await file.text(),file.name);await mutate({action:'import',features});$('#importDialog').close();toast('นำเข้า '+features.length+' รายการแล้ว');const f=features[0];flyTo(centerOf(f));}catch(e){$('#importStatus').textContent=e.message;}finally{b.disabled=false;}
};
$('#exportBtn').textContent='ส่งออก GeoJSON';
$('#exportBtn').onclick=()=>{
 const data={type:'FeatureCollection',features:state.features,fieldlab:{title:state.title,revision:state.revision,exportedAt:new Date().toISOString(),trainingOnly:true,log:state.log,note:'Export includes plotted features and activity. Background image is stored on the room server separately.'}};
 const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/geo+json'}));const a=document.createElement('a');a.href=u;a.download='fieldlab-training-'+new Date().toISOString().slice(0,10)+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('ส่งออกจุด เส้น ขอบเขต และประวัติแล้ว • ไม่รวมภาพพื้นหลัง');
};
$('#weatherBtn').onclick=async()=>{
 const c=getCenter(),b=$('#weatherBtn');b.disabled=true;$('#weatherMeta').textContent='กำลังดึงข้อมูล…';
 try{
 const url='https://api.open-meteo.com/v1/forecast?latitude='+c[1].toFixed(4)+'&longitude='+c[0].toFixed(4)+'&current=temperature_2m,precipitation,wind_speed_10m,weather_code&timezone=Asia%2FBangkok';
 const r=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();const d=await r.json(),w=d.current,u=d.current_units;
 if(!w||!Number.isFinite(w.temperature_2m))throw Error();
 $('#weatherValue').textContent=w.temperature_2m+' '+u.temperature_2m;
 $('#weatherMeta').replaceChildren();const txt=document.createElement('div');txt.textContent='ฝน '+w.precipitation+' '+u.precipitation+' / ลม '+w.wind_speed_10m+' '+u.wind_speed_10m+' • '+w.time.replace('T',' ')+' (กรุงเทพฯ) • พิกัด '+c[1].toFixed(4)+', '+c[0].toFixed(4);
 const link=document.createElement('a');link.href='https://open-meteo.com/';link.target='_blank';link.rel='noopener noreferrer';link.textContent='ข้อมูลแบบจำลอง: Open-Meteo (CC BY 4.0)';$('#weatherMeta').append(txt,link);
 }catch{$('#weatherValue').textContent='—';$('#weatherMeta').textContent='ดึงข้อมูลไม่สำเร็จ • ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง';}finally{b.disabled=false;}
};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$$('dialog').some(d=>d.open))setTool('select');});


$('#exportKml').onclick=()=>{const u=URL.createObjectURL(new Blob([toKml(state.features)],{type:'application/vnd.google-earth.kml+xml'})),a=document.createElement('a');a.href=u;a.download='fieldlab-training.kml';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('เปิดไฟล์ KML นี้ด้วย Google Earth Pro ได้ โดยไม่ต้องใช้ API key');};

async function addWorldImagery(){const provider=await Cesium.TileMapServiceImageryProvider.fromUrl('/vendor/cesium/Assets/Textures/NaturalEarthII/',{maximumLevel:2,credit:'Natural Earth II • ภาพอ้างอิงความละเอียดต่ำ'});viewer.imageryLayers.addImageryProvider(provider);}
function globeView(duration=1.1){if(isLibre(base)&&libre){libre.world();return;}if(!viewer)return;viewer.camera.flyTo({destination:Cesium.Cartesian3.fromDegrees(100.57,18,19000000),orientation:{heading:0,pitch:-Math.PI/2,roll:0},duration});}
$('#worldBtn').onclick=async()=>{await setView('3d');globeView();};
$('#northBtn').onclick=()=>{if(isLibre(base)&&libre){libre.north();return;}if(viewer){viewer.camera.setView({orientation:{heading:0,pitch:viewer.camera.pitch,roll:0}});viewer.scene.requestRender();}};
function makeDraggable(el,key){
 const restore=()=>{try{const pos=JSON.parse(localStorage.getItem('fieldlab-pos-'+key)||'null');if(pos)place(pos.x,pos.y);}catch{}};
 function place(x,y){const r=el.getBoundingClientRect(),w=r.width||300,h=r.height||200;x=Math.max(0,Math.min(innerWidth-Math.min(w,innerWidth)-4,x));y=Math.max(0,Math.min(innerHeight-60,y));Object.assign(el.style,{position:'fixed',left:x+'px',top:y+'px',right:'auto',bottom:'auto'});}
 el.addEventListener('pointerdown',e=>{if(!e.target.closest('.drag-grip'))return;e.preventDefault();const r=el.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;el.classList.add('dragging');
  const mv=ev=>place(ev.clientX-dx,ev.clientY-dy);
  const up=()=>{el.classList.remove('dragging');removeEventListener('pointermove',mv);removeEventListener('pointerup',up);try{const b=el.getBoundingClientRect();localStorage.setItem('fieldlab-pos-'+key,JSON.stringify({x:b.left,y:b.top}));}catch{}};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);});
 el.addEventListener('dblclick',e=>{if(!e.target.closest('.drag-grip'))return;Object.assign(el.style,{position:'',left:'',top:'',right:'',bottom:''});try{localStorage.removeItem('fieldlab-pos-'+key);}catch{}});
 restore();
}
makeDraggable($('#measurePanel'),'measure');makeDraggable($('#simulationPanel'),'sim');
const foldSaved=(()=>{try{return new Set(JSON.parse(localStorage.getItem('fieldlab-folded')||'[]'));}catch{return new Set();}})();
function addFold(el,key,label){if(!el)return;const b=document.createElement('button');b.type='button';b.className='fold-btn';b.title='ย่อ / ขยาย '+label;const set=on=>{el.classList.toggle('folded',on);b.textContent=on?'▸ '+label:'▾';b.setAttribute('aria-expanded',String(!on));};
 b.onclick=e=>{e.stopPropagation();const on=!el.classList.contains('folded');set(on);if(on)foldSaved.add(key);else foldSaved.delete(key);try{localStorage.setItem('fieldlab-folded',JSON.stringify([...foldSaved]));}catch{}requestAnimationFrame(()=>{libre?.resize();map.invalidateSize();});};
 el.prepend(b);el.classList.add('foldable');set(foldSaved.has(key));}
addFold($('.sidebar'),'places','สถานที่');addFold($('.rightbar'),'room','ห้องฝึก');addFold($('#simulationPanel'),'sim','เรือ / เวกเตอร์');addFold($('#measurePanel'),'measure','วัดระยะ');addFold($('.layer-box'),'layers','แผนที่');addFold($('.tools'),'tools','เครื่องมือ');
let openPanelName=earthMode?'places':null;
function openPanel(name){openPanelName=name;document.body.classList.toggle('places-hidden',earthMode&&name!=='places');document.body.classList.toggle('room-visible',name==='room');$('#simulationPanel').hidden=name!=='nav';$$('[data-panel]').forEach(b=>{const on=b.dataset.panel===name;b.setAttribute('aria-pressed',String(on));b.classList.toggle('active',on);});requestAnimationFrame(()=>{map.invalidateSize();viewer?.resize();libre?.resize();});}
$$('[data-panel]').forEach(b=>b.onclick=()=>openPanel(openPanelName===b.dataset.panel?null:b.dataset.panel));openPanel(openPanelName);
$('#earthSearch').onsubmit=e=>{e.preventDefault();const parts=$('#earthCoordinates').value.trim().split(/[,\s]+/).map(Number);if(parts.length!==2||!parts.every(Number.isFinite)||Math.abs(parts[0])>85||Math.abs(parts[1])>180){toast('กรอกละติจูด, ลองจิจูด เช่น 14.356, 100.570');return;}flyTo([parts[1],parts[0]]);};
function updateMapLabel(){if(isLibre(base))$('#mapLabel').textContent=mapNames[base];else if(base==='offline')$('#mapLabel').textContent=state.image?'ภาพนำเข้าของหน่วยงาน':'แผนที่ฝึกจำลอง';if(isLibre(base)){$('#layerSelect').value=base==='esrihybrid'?'esri':base;$('#layerCurrentName').textContent=baseLayers[base==='esrihybrid'?'esri':base]?.name||'แผนที่';}$('#baseMap').value=base;}
async function useBase(next){const c=getCenter();base=next;try{localStorage.setItem('fieldlab-base',next);}catch{}await setView(view,c);}
$('#layerSelect').onchange=()=>useBase($('#layerSelect').value);
function openGallery(show){const g=$('#layerGallery');g.hidden=!show;$('#layerGalleryBtn').setAttribute('aria-expanded',String(show));if(!show)return;const c=getCenter();
 g.innerHTML=Object.entries(baseLayers).map(([k,v])=>{const u=thumbUrl(k,c);return '<button type="button" class="layer-thumb'+(k===base?' on':'')+'" data-base="'+k+'"><span class="thumb-img '+(u?'':'vector '+k)+'">'+(u?'<img alt="" src="'+esc(u)+'" loading="lazy" onerror="this.remove()">':'')+'</span><small>'+esc(v.name)+'</small></button>';}).join('');
 $$('#layerGallery [data-base]').forEach(b=>b.onclick=async()=>{openGallery(false);$('#layerSelect').value=b.dataset.base;await useBase(b.dataset.base);});}
$('#layerGalleryBtn').onclick=e=>{e.stopPropagation();openGallery($('#layerGallery').hidden);};
document.addEventListener('click',e=>{if(!e.target.closest('.layer-box'))openGallery(false);});
for(const [id,key]of [['ovLabels','labels'],['ovRoads','roads'],['ovBorders','borders'],['ovWater','water'],['ovAirports','airports'],['ovPorts','ports']]){$('#'+id).checked=overlayState[key]!==false;$('#'+id).onchange=()=>{overlayState[key]=$('#'+id).checked;saveOverlays();};}
$('#borderStyle').value=overlayState.borderDash===false?'solid':'dash';$('#borderStyle').onchange=()=>{overlayState.borderDash=$('#borderStyle').value==='dash';saveOverlays();};
$('#labelLang').value=['en','local'].includes(overlayState.lang)?overlayState.lang:'th';$('#labelLang').onchange=()=>{overlayState.lang=$('#labelLang').value;saveOverlays();};
$('#ovElev').checked=overlayState.elev===true;$('#ovElev').onchange=()=>{overlayState.elev=$('#ovElev').checked;saveOverlays();};$('#elevOp').value=Math.round((overlayState.elevOp??.7)*100);$('#elevOp').oninput=()=>{overlayState.elevOp=$('#elevOp').value/100;saveOverlays();};$('#ovTerrain').checked=overlayState.terrain===true;$('#ovTerrain').onchange=()=>{overlayState.terrain=$('#ovTerrain').checked;saveOverlays();};$('#elevExag').value=overlayState.exag??1.5;$('#elevExag').oninput=()=>{overlayState.exag=+$('#elevExag').value;saveOverlays();};$('#ovSat').checked=overlayState.sat===true;$('#ovSat').onchange=()=>{overlayState.sat=$('#ovSat').checked;saveOverlays();};$('#geoBd').value=['soft','bold'].includes(overlayState.geoBd)?overlayState.geoBd:'off';$('#geoBd').onchange=()=>{overlayState.geoBd=$('#geoBd').value;saveOverlays();};
function showBearing(b){const d=((Math.round(b)%360)+360)%360;$('#compassNeedle').style.transform='rotate('+(-b)+'deg)';$('#bearingText').textContent=String(d).padStart(3,'0')+'°';if(document.activeElement!==$('#bearingInput'))$('#bearingInput').value=d;}
$('#rotL').onclick=()=>libre?.rotateBy(-15);$('#rotR').onclick=()=>libre?.rotateBy(15);
$('#compassBtn').onclick=e=>{e.stopPropagation();$('#bearingMenu').hidden=!$('#bearingMenu').hidden;};
$$('#bearingMenu [data-bearing]').forEach(b=>b.onclick=()=>{libre?.setBearing(Number(b.dataset.bearing));$('#bearingMenu').hidden=true;});
$('#bearingInput').onchange=()=>{const v=Number($('#bearingInput').value);if(Number.isFinite(v))libre?.setBearing(((v%360)+360)%360);};
document.addEventListener('click',e=>{if(!e.target.closest('.rotate-box'))$('#bearingMenu').hidden=true;});
setInterval(()=>refreshCards(false,true),2000);
$('#baseMap').onchange=()=>$('#googleOptions').hidden=isLibre($('#baseMap').value)||$('#baseMap').value==='offline';
trainingTools=createTrainingTools({getEditing:()=>editing,getState:()=>state,getNow:now,getDraft:()=>draft,getTool:()=>tool,setTool,openEditor,mutate,toast,render:()=>{libre?.render();},flyTo});
$('#featureKind').onchange=()=>{$('#sectorFields').hidden=$('#featureKind').value!=='sector';if($('#featureKind').value==='sector'&&!editing.properties.sector)editing.properties.sector=defaultSector(nextSectorCode());if(!$('#sectorFields').hidden)loadSector(editing);$('#markerFields').hidden=!markerAllowed($('#featureKind').value,editing);const p={...editing.properties,kind:$('#featureKind').value};trainingTools.load({...editing,properties:p});};
setInterval(()=>{trainingTools.update();if(state.features.some(f=>f.properties.motion)&&state.simulation?.running){if(isLibre(base))libre?.render();else if(viewer&&view==='3d')renderCesium();else for(const f of displayFeatures())if(f.properties.motion)layers.get(f.id)?.eachLayer(l=>l.setLatLng?.([f.geometry.coordinates[1],f.geometry.coordinates[0]]));}},250);
if(earthMode)$('.map-context b').textContent='โลกและพื้นที่ฝึก';
try{await setView(earthMode?'3d':'2d');}catch(e){base='offline';await setView('2d');toast('เปิดแผนที่ออนไลน์ไม่สำเร็จ ใช้แผนที่ฝึกจำลองชั่วคราว');}
try{me=await api('me');if(me.name==='ผู้ฝึกในเครื่อง'&&savedName()&&savedName()!==me.name){me=await api('login',{name:savedName()}).catch(()=>me);}await enter();if(me.name==='ผู้ฝึกในเครื่อง'&&!savedName()){passwordRequired=false;askLogin();}}catch(e){passwordRequired=e.passwordRequired!==false;if(!await quickLogin())askLogin();}
