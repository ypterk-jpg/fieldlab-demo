export const titles={observation:'จุดสำรวจ',alert:'แจ้งเตือน',area:'พื้นที่สนใจ',flood:'พื้นที่สนใจ',route:'เส้นทาง',military:'สัญลักษณ์ทหาร',vessel:'ที่หมายทางทะเล',aircraft:'อากาศยาน',sector:'เซกเตอร์ลาดตระเวน',circle:'วงกลม'};
export const colors={observation:'#25886a',alert:'#dc7d3e',area:'#378974',flood:'#378974',route:'#957443',military:'#559de1',vessel:'#71cee1',aircraft:'#f0b45b',sector:'#ff9f43',circle:'#c596ed'};
export const symbols={observation:'●',alert:'!',area:'⬡',flood:'⬡',route:'⌁',military:'⚑',vessel:'⚓',aircraft:'✈',sector:'▦',circle:'◯'};
export function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function id(){return globalThis.crypto?.randomUUID?.()||'f-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
export function coordinatesOf(f){return f.geometry.type==='Point'?[f.geometry.coordinates]:f.geometry.type==='Polygon'?f.geometry.coordinates.flat():f.geometry.coordinates;}
export function centerOf(f){const c=coordinatesOf(f);return [c.reduce((s,p)=>s+p[0],0)/c.length,c.reduce((s,p)=>s+p[1],0)/c.length];}
export function normalizeFeature(f){
 if(f?.type!=='Feature'||!f.geometry)throw Error('ต้องเป็น GeoJSON Feature');
 const g=f.geometry;if(!['Point','LineString','Polygon'].includes(g.type))throw Error('รองรับ Point, LineString และ Polygon เท่านั้น');
 const p=f.properties||{},inferred=g.type==='Point'?'observation':g.type==='LineString'?'route':'area';
 const kind=p.kind==='flood'?'area':Object.hasOwn(titles,p.kind)?p.kind:inferred;
 return {type:'Feature',id:id(),geometry:g,properties:{title:String(p.title||p.name||titles[kind]).slice(0,160),notes:String(p.notes||p.description||'').slice(0,4000),kind,severity:['low','medium','high'].includes(p.severity)?p.severity:'low',acknowledged:!!p.acknowledged,collectionTools:p.collectionTools||[],...(p.appearance?{appearance:p.appearance}:{}),...(p.sidc?{sidc:p.sidc}:{}),...(p.motion?{motion:p.motion}:{}),...(p.altitudeFt!==undefined?{altitudeFt:p.altitudeFt}:{}),...(p.circle?{circle:p.circle}:{}),...(p.intel?{intel:p.intel}:{}),...(p.style?{style:p.style}:{}),...(p.marker?{marker:p.marker}:{}),...(p.blink?{blink:true}:{}),...(p.sector?{sector:p.sector}:{})}};
}
export function parseImport(text,name,earth=false){
 if(!name.toLowerCase().endsWith('.kml')){const j=JSON.parse(text);const f=j.type==='FeatureCollection'?j.features:j.type==='Feature'?[j]:null;if(!Array.isArray(f)||!f.length)throw Error('ไม่พบ GeoJSON features');return f.map(normalizeFeature);}
 if(/<!DOCTYPE|<!ENTITY|<(?:[\w.-]+:)?(?:NetworkLink|GroundOverlay|Model)\b/i.test(text))throw Error('KML นี้มีรายการที่ยังไม่รองรับ กรุณาส่งออกเฉพาะจุด เส้น และขอบเขต');
 const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.querySelector('parsererror'))throw Error('ไฟล์ KML ไม่ถูกต้อง');
 const all=(n,t)=>[...n.getElementsByTagNameNS('*',t)],first=(n,t)=>all(n,t)[0];
 const coords=n=>{const s=first(n,'coordinates')?.textContent?.trim();if(!s)throw Error('KML ไม่มีพิกัด');return s.split(/\s+/).map(v=>v.split(',').slice(0,2).map(Number));};
 const result=[];
 for(const pm of all(doc,'Placemark')){
 const metadata={};for(const d of all(pm,'Data'))metadata[d.getAttribute('name')]=first(d,'value')?.textContent||'';if(metadata.fieldlabRouteOf)continue;if(metadata.altitudeFt)metadata.altitudeFt=metadata.altitudeFt;
 const rawDescription=first(pm,'description')?.textContent||'';
 const decoder=document.createElement('textarea');decoder.innerHTML=rawDescription.replace(/</g,'&lt;');
 const description=metadata.fieldlabId?decoder.value:rawDescription;
 const props={title:first(pm,'name')?.textContent||'รายการ KML',notes:description===metadata.fieldlabDescription?metadata.fieldlabNotes:description};
 for(const key of ['kind','severity'])if(metadata[key])props[key]=metadata[key];
 props.acknowledged=metadata.acknowledged==='true';if(metadata.altitudeFt&&Number.isFinite(Number(metadata.altitudeFt)))props.altitudeFt=Number(metadata.altitudeFt);if(metadata.blink==='true')props.blink=true;
 for(const key of ["sidc","motion","circle","appearance","intel","style","marker","sector"]){if(metadata[key]){try{props[key]=key==="sidc"?metadata[key]:JSON.parse(metadata[key]);}catch{throw Error("ข้อมูลซิมใน KML ไม่ถูกต้อง");}}}
 if(metadata.collectionTools){try{props.collectionTools=JSON.parse(metadata.collectionTools);}catch{throw Error('ข้อมูลเครื่องมือใน KML ไม่ถูกต้อง');}}
 const shapes=[...all(pm,'Point'),...all(pm,'LineString'),...all(pm,'Polygon')];
 if(earth&&metadata.fieldlabId&&shapes.length!==1)throw Error('รายการจากห้องฝึกต้องมีหนึ่งรูปทรงต่อ Placemark');
 for(const g of [...all(pm,'Point'),...all(pm,'LineString'),...all(pm,'Polygon')]){
 let c;if(g.localName==='Point')c=coords(g)[0];else if(g.localName==='LineString')c=coords(g);else c=all(g,'LinearRing').map(coords);
 const item=normalizeFeature({type:'Feature',geometry:{type:g.localName,coordinates:c},properties:props});if(earth&&metadata.fieldlabId)item.earthSource={id:metadata.fieldlabId,updatedAt:metadata.fieldlabUpdatedAt};result.push(item);
 }}
 if(!result.length)throw Error('ไม่พบจุด เส้น หรือขอบเขตใน KML');return result;
}
