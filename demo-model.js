const randomUUID=()=>crypto.randomUUID();
import {vesselShapes} from './vessel-icons.js';
import {circle,simTime,vectorDurations} from './navigation.js';
import {validateIntel} from './intel.js';
import {pointIconNames} from './point-icons.js';
export const kinds=['observation','alert','area','flood','route','military','vessel','aircraft','circle','sector'];
const patternKeys=['square','parallel','sector','racetrack'];
function validateRoute(r,coord){
 if(typeof r!=='object'||!Array.isArray(r.waypoints)||r.waypoints.length<2||r.waypoints.length>500)throw Error('เส้นทางต้องมี 2–500 จุด');r.waypoints.forEach(coord);
 if(!['stop','loop','bounce'].includes(r.endMode))throw Error('รูปแบบเมื่อถึงปลายทางไม่ถูกต้อง');
 const offsetM=r.offsetM??0;if(!Number.isFinite(offsetM)||offsetM<0||offsetM>1e9)throw Error('ระยะที่เดินไปแล้วไม่ถูกต้อง');
 const out={waypoints:r.waypoints.map(c=>[c[0],c[1]]),endMode:r.endMode,offsetM};
 if(r.pattern!==undefined&&r.pattern!==null){const q=r.pattern;if(typeof q!=='object'||!patternKeys.includes(q.type)||!['heading','spacing','length','legs'].every(k=>q[k]===undefined||Number.isFinite(q[k])))throw Error('ข้อมูลรูปแบบเส้นทางไม่ถูกต้อง');out.pattern={type:q.type,...Object.fromEntries(['heading','spacing','length','legs'].filter(k=>q[k]!==undefined).map(k=>[k,q[k]]))};}
 return out;}
const sectorStatusKeys=['planned','active','done','cancelled'],prioKeys=['high','medium','low'];
const txt=(v,max,label)=>{if(v===undefined||v===null)return '';if(typeof v!=='string'||v.length>max)throw Error(label+' ยาวเกินไป');return v.trim();};
const isoOrEmpty=(v,label)=>{const t=txt(v,40,label);if(t&&!Number.isFinite(Date.parse(t)))throw Error(label+' ไม่ถูกต้อง');return t;};
function validateExtra(x){if(x===undefined||x===null)return {};if(typeof x!=='object'||Array.isArray(x)||Object.keys(x).length>20)throw Error('ข้อมูลคอลัมน์เพิ่มเติมไม่ถูกต้อง');const out={};for(const [k,v] of Object.entries(x)){if(!/^c[\w-]{1,40}$/.test(k))throw Error('รหัสคอลัมน์ไม่ถูกต้อง');out[k]=txt(v,500,'ข้อมูลคอลัมน์');}return out;}
export function validateSectorData(q,{needCode=true}={}){
 if(!q||typeof q!=='object')throw Error('ข้อมูลเซกเตอร์ไม่ถูกต้อง');
 const code=txt(q.code,20,'ชื่อเซกเตอร์');if(needCode&&!code)throw Error('ต้องมีชื่อเซกเตอร์');
 const altMinFt=Number(q.altMinFt??0),altMaxFt=Number(q.altMaxFt??0);if(!Number.isFinite(altMinFt)||!Number.isFinite(altMaxFt)||altMinFt<0||altMaxFt>100000||altMinFt>altMaxFt)throw Error('ชั้นความสูงต้องอยู่ระหว่าง 0–100,000 ฟุต และต่ำสุดไม่เกินสูงสุด');
 const sweepWidthM=Number(q.sweepWidthM??0);if(!Number.isFinite(sweepWidthM)||sweepWidthM<0||sweepWidthM>200000)throw Error('ความกว้างแนวตรวจการณ์ไม่ถูกต้อง');
 const status=q.status??'planned',priority=q.priority??'medium';if(!sectorStatusKeys.includes(status)||!prioKeys.includes(priority))throw Error('สถานะหรือลำดับความสำคัญไม่ถูกต้อง');
 const start=isoOrEmpty(q.start,'เวลาเริ่ม'),end=isoOrEmpty(q.end,'เวลาสิ้นสุด');if(start&&end&&Date.parse(end)<Date.parse(start))throw Error('เวลาสิ้นสุดต้องไม่ก่อนเวลาเริ่ม');
 const parentId=txt(q.parentId,80,'NAI');
 return {code,parentId,altMinFt:Math.round(altMinFt),altMaxFt:Math.round(altMaxFt),task:txt(q.task,500,'ภารกิจ'),target:txt(q.target,500,'เป้าหมาย'),sweepWidthM,assetId:txt(q.assetId,80,'อากาศยาน'),asset:txt(q.asset,120,'ผู้ปฏิบัติ'),sensor:txt(q.sensor,60,'เซนเซอร์'),start,end,priority,status,extra:validateExtra(q.extra)};
}
function validateColumns(cols){if(!Array.isArray(cols)||cols.length>20)throw Error('เพิ่มคอลัมน์ได้ไม่เกิน 20 คอลัมน์');const seen=new Set();return cols.map(c=>{if(!c||typeof c.id!=='string'||!/^c[\w-]{1,40}$/.test(c.id)||seen.has(c.id))throw Error('รหัสคอลัมน์ไม่ถูกต้อง');seen.add(c.id);const name=txt(c.name,60,'ชื่อคอลัมน์');if(!name)throw Error('ต้องตั้งชื่อคอลัมน์');return {id:c.id,name};});}
export function validateFeature(f){
if(!f||f.type!=='Feature'||typeof f.id!=='string'||f.id.length>80)throw Error('ข้อมูลรายการไม่ถูกต้อง');
const g=f.geometry,p=f.properties&&f.properties.kind==='flood'?{...f.properties,kind:'area'}:f.properties;
if(!g||!p||!kinds.includes(p.kind)||!['low','medium','high'].includes(p.severity)||typeof p.title!=='string'||!p.title.trim()||p.title.length>160||typeof p.notes!=='string'||p.notes.length>4000)throw Error('ชื่อ ประเภท หรือรายละเอียดไม่ถูกต้อง');
function coord(c){if(!Array.isArray(c)||c.length!==2||!c.every(Number.isFinite)||Math.abs(c[0])>180||Math.abs(c[1])>85)throw Error('พิกัด WGS84 ไม่ถูกต้อง');}
if(g.type==='Point')coord(g.coordinates);
else if(g.type==='LineString'){if(!Array.isArray(g.coordinates)||g.coordinates.length<2||g.coordinates.length>100000)throw Error('เส้นทางต้องมี 2–100,000 จุด');g.coordinates.forEach(coord);}
else if(g.type==='Polygon'){if(!Array.isArray(g.coordinates)||g.coordinates.length<1||g.coordinates.length>500)throw Error('ขอบเขตไม่ถูกต้อง');g.coordinates.forEach(r=>{if(!Array.isArray(r)||r.length<4||r.length>100000)throw Error('ขอบเขตต้องมีอย่างน้อย 3 มุม');r.forEach(coord);if(r[0][0]!==r.at(-1)[0]||r[0][1]!==r.at(-1)[1])throw Error('ขอบเขตต้องเป็นวงปิด');});}
else throw Error('รองรับ Point, LineString และ Polygon');
if(['observation','alert','military','vessel','aircraft'].includes(p.kind)&&g.type!=='Point'||['area','flood','circle','sector'].includes(p.kind)&&g.type!=='Polygon'||p.kind==='route'&&g.type!=='LineString')throw Error('ประเภทไม่ตรงกับรูปทรง');
const collectionTools=p.collectionTools??[];if(!Array.isArray(collectionTools)||collectionTools.length>20)throw Error('เครื่องมือต่อพื้นที่ต้องไม่เกิน 20 รายการ');const cleanTools=collectionTools.map(t=>{if(!t||typeof t.name!=='string'||!t.name.trim()||t.name.length>120||!['ready','check','unavailable'].includes(t.status)||typeof t.purpose!=='string'||t.purpose.length>1000||typeof t.conditions!=='string'||t.conditions.length>1500)throw Error('ข้อมูลเครื่องมือรวบรวมข่าวสารไม่ถูกต้อง');return {name:t.name.trim(),status:t.status,purpose:t.purpose,conditions:t.conditions};});
const extra={};let geometry=structuredClone(g);const intel=validateIntel(p.intel);if(intel)extra.intel=intel;
if(p.blink!==undefined&&typeof p.blink!=='boolean')throw Error('ค่ากระพริบไม่ถูกต้อง');if(p.blink)extra.blink=true;
if(p.marker!==undefined&&p.marker!==null){const m=p.marker;if(g.type!=='Point'||!['observation','alert'].includes(p.kind)||typeof m!=='object'||!pointIconNames.includes(m.icon)||typeof m.color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(m.color))throw Error('ไอคอนจุดไม่ถูกต้อง');extra.marker={icon:m.icon,color:m.color.toLowerCase()};}
if(p.kind==='sector')extra.sector=validateSectorData(p.sector);
if(p.mapLabel!==undefined&&p.mapLabel!==null&&p.mapLabel!==''){if(typeof p.mapLabel!=='string'||p.mapLabel.length>40||g.type!=='Polygon')throw Error('ข้อความบนแผนที่ยาวได้ไม่เกิน 40 ตัวอักษร และใช้กับพื้นที่เท่านั้น');if(p.mapLabel.trim())extra.mapLabel=p.mapLabel.trim();}
if(p.style!==undefined&&p.style!==null){const st=p.style;if(g.type==='Point'||typeof st!=='object'||typeof st.color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(st.color)||![2,3,5].includes(st.width)||typeof st.dash!=='boolean')throw Error('สีหรือแบบเส้นไม่ถูกต้อง');extra.style={color:st.color.toLowerCase(),width:st.width,dash:st.dash};}
if(['military','vessel','aircraft'].includes(p.kind)){if(typeof p.sidc!=='string'||!(/^[A-Z0-9*-]{15}$|^\d{20}$|^\d{30}$/).test(p.sidc))throw Error('รหัสสัญลักษณ์ SIDC ไม่ถูกต้อง');extra.sidc=p.sidc;}
if(['vessel','aircraft'].includes(p.kind)){const m=p.motion,maxKn=p.kind==='aircraft'?2000:200;if(!m||!Number.isFinite(m.course)||m.course<0||m.course>=360||!Number.isFinite(m.speedKnots)||m.speedKnots<0||m.speedKnots>maxKn||!Number.isFinite(m.epoch)||m.epoch<0)throw Error('เข็ม 0–359.999 องศา และความเร็ว 0–'+maxKn+' นอต');extra.motion={course:m.course,speedKnots:m.speedKnots,epoch:m.epoch};if(m.route!==undefined&&m.route!==null)extra.motion.route=validateRoute(m.route,coord);
if(p.kind==='aircraft'&&p.altitudeFt!==undefined){if(!Number.isFinite(p.altitudeFt)||p.altitudeFt<0||p.altitudeFt>100000)throw Error('ความสูง 0–100,000 ฟุต');extra.altitudeFt=Math.round(p.altitudeFt);}if(p.appearance!==undefined){const a=p.appearance;if(!a||!vesselShapes.includes(a.shape)||typeof a.color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(a.color))throw Error('สีหรือรูปทรงเรือไม่ถูกต้อง');extra.appearance={shape:a.shape,color:a.color.toLowerCase()};}}
if(p.kind==='circle'){const c=p.circle;if(!c||!Number.isFinite(c.radiusM)||c.radiusM<1||c.radiusM>500000)throw Error('รัศมีวงกลมต้องอยู่ระหว่าง 1–500,000 เมตร');coord(c.center);geometry=circle(c.center,c.radiusM);geometry.coordinates[0].forEach(coord);extra.circle={center:[...c.center],radiusM:c.radiusM};}
return {type:'Feature',id:f.id,geometry,properties:{title:p.title.trim(),notes:p.notes,kind:p.kind,severity:p.severity,acknowledged:!!p.acknowledged,collectionTools:cleanTools,...extra}};
}
export function liveClock(sim,now=Date.now()){if(sim?.running&&sim.rate===1&&Number.isFinite(sim.anchor)&&Number.isFinite(sim.elapsed))return sim;return {running:true,elapsed:simTime(sim,now),anchor:now,rate:1};}
const historyFields={mapLabel:'ข้อความบนแผนที่',sector:'ข้อมูลเซกเตอร์',altitudeFt:'ความสูง',style:'สี/แบบเส้น',marker:'ไอคอนจุด',blink:'กระพริบ',title:'ชื่อ',notes:'รายละเอียด',kind:'ประเภท',severity:'ความสำคัญ',acknowledged:'ตรวจสอบ',collectionTools:'เครื่องมือรวบรวม',sidc:'สัญลักษณ์',motion:'เข็ม/ความเร็ว',appearance:'ไอคอน',circle:'รัศมี',intel:'ข้อมูลข่าว'};
const intelFields={function:'หน้าที่',location:'ที่ตั้ง',sources:'แหล่งข่าว',sourceDetail:'รายละเอียดแหล่ง',reliability:'ความน่าเชื่อถือแหล่ง',credibility:'ความถูกต้องข่าว',verification:'การพิสูจน์ทราบ',reportedAt:'วันเวลาได้ข่าว'};
export function describeChanges(old,f){
 if(!old)return ['สร้างรายการ'];const a=old.properties,b=f.properties,out=[];
 if(JSON.stringify(old.geometry)!==JSON.stringify(f.geometry)&&!(a.motion&&b.motion))out.push('ตำแหน่ง');
 for(const [k,label]of Object.entries(historyFields)){if(k==='intel'||k==='motion')continue;if(JSON.stringify(a[k]??null)!==JSON.stringify(b[k]??null))out.push(label);}
 if(a.motion||b.motion){if(a.motion?.course!==b.motion?.course||a.motion?.speedKnots!==b.motion?.speedKnots)out.push('เข็ม/ความเร็ว');if(JSON.stringify(a.motion?.route?.waypoints??null)!==JSON.stringify(b.motion?.route?.waypoints??null)||a.motion?.route?.endMode!==b.motion?.route?.endMode)out.push('เส้นทาง');}
 for(const [k,label]of Object.entries(intelFields))if(JSON.stringify(a.intel?.[k]??null)!==JSON.stringify(b.intel?.[k]??null))out.push(label);
 return out;
}
function stamp(f,old,actor,changes){const time=new Date().toISOString();f.properties.updatedBy=actor;f.properties.updatedAt=time;const history=Array.isArray(old?.properties.history)?old.properties.history:[];f.properties.history=[{actor,time,changes:changes.slice(0,12)},...history].slice(0,30);}
export function makeDemo(){
const make=(id,title,kind,coords,notes,severity='low')=>({type:'Feature',id,geometry:{type:['area','flood'].includes(kind)?'Polygon':kind==='route'?'LineString':'Point',coordinates:coords},properties:{title,kind,notes,severity,acknowledged:false,updatedBy:'ชุดฝึกตัวอย่าง',updatedAt:new Date().toISOString()}});
return {revision:0,title:'รุ่นทดลอง',features:[
make('demo-area','พื้นที่สนใจ A','area',[[[100.548,14.342],[100.588,14.342],[100.59,14.368],[100.558,14.372],[100.548,14.342]]],'ขอบเขตสมมติสำหรับวางแผนสำรวจ'),
make('demo-alert','เส้นทางขาด • รอตรวจสอบ','alert',[100.566,14.359],'โจทย์ฝึก: ตรวจสอบการเข้าถึงและเสนอเส้นทางสำรอง','high'),
make('demo-point','จุดรวมพล A','observation',[100.579,14.35],'จุดสมมติสำหรับนัดหมายและเตรียมอุปกรณ์'),
make('demo-route','เส้นทางสำรวจ 01','route',[[100.579,14.35],[100.582,14.356],[100.581,14.364],[100.577,14.366]],'เส้นทางที่ผู้ฝึกเสนอ ไม่ใช่ระบบนำทาง')],image:null,log:[],cyx:{records:[]},simulation:liveClock(null),vectorMinutes:15};
}
export function applyOperation(state,op,actor){
if(!op||op.revision!==state.revision){const e=Error('มีผู้แก้ไขแล้ว กรุณาตรวจสอบข้อมูลล่าสุดและบันทึกอีกครั้ง');e.status=409;throw e;}
const next=structuredClone(state);next.cyx??={records:[]};next.simulation=liveClock(next.simulation);let label;
if(op.action==='vector'){if(!vectorDurations.includes(op.minutes))throw Error('ระยะเวลาเวกเตอร์ไม่ถูกต้อง');next.vectorMinutes=op.minutes;label='เวกเตอร์ล่วงหน้า '+op.minutes+' นาที';
}else if(op.action==='simulation'){throw Error('เรือเคลื่อนที่ตามเวลาจริงอัตโนมัติ ไม่ต้องกดเล่นหรือหยุด');
const now=Date.now(),old=next.simulation||{running:false,elapsed:0,anchor:now,rate:1};let elapsed=simTime(old,now),running=old.running,rate=old.rate;
if(op.command==='play')running=true;else if(op.command==='pause')running=false;else if(op.command==='reset'){elapsed=0;running=false;for(const f of next.features)if(f.properties.motion)f.properties.motion.epoch=0;}else if(op.command==='rate'){if(![1,5,10,30,60,120].includes(op.rate))throw Error('อัตราเวลาไม่ถูกต้อง');rate=op.rate;}else if(op.command==='step'){if(running)throw Error('หยุดซิมก่อนเลื่อนเวลา');elapsed+=60;}else throw Error('คำสั่งซิมไม่ถูกต้อง');
next.simulation={running,elapsed,anchor:now,rate};label='ซิมทางทะเล: '+op.command;
}else if(op.action==='upsert'){
const f=validateFeature(op.feature);if(f.properties.motion)f.properties.motion.epoch=simTime(next.simulation);
const i=next.features.findIndex(x=>x.id===f.id);const changes=describeChanges(next.features[i],f);if(!changes.length)changes.push('ยืนยันข้อมูลเดิม');stamp(f,next.features[i],actor,changes);if(i<0){if(next.features.length>=20000)throw Error('ห้องเต็ม 20,000 รายการ');next.features.push(f);}else next.features[i]=f;label='บันทึก '+f.properties.title;
}else if(op.action==='delete'){
const f=next.features.find(x=>x.id===op.id);if(!f)throw Error('ไม่พบรายการ');if(next.cyx.records.some(x=>x.featureIds.includes(op.id)))throw Error('รายการนี้ถูกเชื่อมอยู่ กรุณานำการเชื่อมโยงออกก่อนลบ');next.features=next.features.filter(x=>x.id!==op.id);label='ลบ '+f.properties.title;
}else if(op.action==='earth_submit'){
if(!Array.isArray(op.items)||!op.items.length||op.items.length>20000)throw Error('เลือกข้อมูลจาก Earth Pro 1–20,000 รายการ');
const seen=new Set();let added=0,changed=0;
for(const item of op.items){
 const source=item.sourceId;let current;
 if(source){if(typeof source!=='string'||seen.has(source))throw Error('รหัสรายการจาก Earth Pro ซ้ำหรือไม่ถูกต้อง');seen.add(source);current=next.features.find(f=>f.id===source);if(!current){const e=Error('รายการต้นฉบับถูกลบแล้ว กรุณาโหลดชุดแก้ไขใหม่');e.status=409;throw e;}}
 const f=validateFeature({...item.feature,id:source||randomUUID()});
 if(current&&JSON.stringify(validateFeature(current))===JSON.stringify(f))continue;
 if(current&&(!item.expectedUpdatedAt||current.properties.updatedAt!==item.expectedUpdatedAt)){const e=Error('มีคนแก้ไขรายการ '+current.properties.title+' แล้ว กรุณาโหลดชุดแก้ไขใหม่');e.status=409;throw e;}
 stamp(f,current,actor,describeChanges(current,f));
 if(current){next.features[next.features.findIndex(x=>x.id===source)]=f;changed++;}else{next.features.push(f);added++;}
}
if(next.features.length>20000)throw Error('ห้องรองรับไม่เกิน 20,000 รายการ');
if(!added&&!changed)throw Error('ไม่มีข้อมูลที่เปลี่ยนแปลง');
label='Earth Pro: เพิ่ม '+added+' / แก้ไข '+changed+' รายการ';
}else if(op.action==='import'){
if(!Array.isArray(op.features)||!op.features.length||next.features.length+op.features.length>20000)throw Error('ห้องรองรับไม่เกิน 20,000 รายการ');
const items=op.features.map(f=>validateFeature({...f,id:randomUUID()}));items.forEach(f=>{if(f.properties.motion)f.properties.motion.epoch=simTime(next.simulation);stamp(f,null,actor,['นำเข้าจากไฟล์']);});next.features.push(...items);label='นำเข้า '+items.length+' รายการ';
}else if(op.action==='image'){
if(op.image===null){next.image=null;label='นำภาพพื้นหลังออก';}else{
const i=op.image,b=i?.bounds;if(!i||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(i.data)||i.data.length>7e6||!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[0]>=b[2]||b[1]>=b[3]||Math.abs(b[0])>180||Math.abs(b[2])>180||Math.abs(b[1])>85||Math.abs(b[3])>85)throw Error('รูปภาพหรือขอบเขตไม่ถูกต้อง');next.image={data:i.data,bounds:b,version:randomUUID()};label='เปลี่ยนภาพพื้นหลัง';}
}else throw Error('คำสั่งไม่ถูกต้อง');
next.revision++;next.log=[{id:randomUUID(),actor,label,time:new Date().toISOString()},...next.log].slice(0,300);return next;
}
