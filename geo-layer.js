import {demTiles,zonesOn} from './zones.js';
export const GEO_BOUNDS=[101.80,10.80,103.90,13.35];
export const DEM_BOUNDS=[101.80,10.30,106.00,14.60];
const url=p=>new URL('.',document.baseURI).href+p.slice(1);
const CREDIT='<b>ความสูง:</b> GEM-15 แบบผิวดินเปล่า (DTM) 15 ม. จากภาพดาวเทียมสเตอริโอปี 2022–2024 — This dataset was produced by Google; CC BY 4.0; Batchu, V. V. et al. (2026) GEM-15: Near-Global Surface and Terrain Elevation Models (15m) (ข้อมูลรุ่นทดลอง ความสูงสัมบูรณ์อาจคลาดเคลื่อนได้หลายเมตร). จุดที่ GEM-15 ไม่มีข้อมูล (แหล่งน้ำ/ช่องว่าง) เติมด้วย Copernicus DEM GLO-30 (2011–2015) — produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA; all rights reserved (ปรับแต่งสี/แบ่งช่วง). '
 +'<b>ภาพดาวเทียม:</b> Sentinel-2 cloudless © EOX IT Services GmbH (contains modified Copernicus Sentinel data). '
 +'<b>เขตจังหวัด:</b> geoBoundaries (gbOpen, CC BY 4.0) — Runfola, D. et al. (2020) geoBoundaries: A global database of political administrative boundaries, PLoS ONE 15(4): e0231866, www.geoboundaries.org; <b>เขตแดนประเทศ:</b> Natural Earth (สาธารณสมบัติ). '
 +'<br><b style="color:#ffd27a">ข้อมูลเขตแดนเป็นแบบประมาณ แบบย่อรูปร่าง ไม่ใช่เส้นทางการ ห้ามใช้อ้างอิงทางกฎหมายหรือการปักปันเขตแดน เส้นเขตแดนจริงกำหนดโดยคณะกรรมการเขตแดนร่วมไทย–กัมพูชา</b>';
const BD={
 bold:{prov:{'line-color':'#fff3a0','line-width':2,'line-opacity':.95},country:{'line-color':'#ff2bd6','line-width':3.6,'line-opacity':1},label:.95},
 soft:{prov:{'line-color':'#fff3a0','line-width':1,'line-opacity':.5},country:{'line-color':'#ff2bd6','line-width':1.8,'line-opacity':.6},label:.6}
};
function creditBox(map,show){
 const host=map.getContainer().parentElement;if(!host)return;
 let box=host.querySelector('#geoCredit');
 if(!box){
  box=document.createElement('div');box.id='geoCredit';
  box.style.cssText='position:absolute;left:10px;bottom:34px;z-index:5;max-width:min(560px,70vw);font:10px/1.35 system-ui,sans-serif;color:#b3bfcb;background:rgba(16,22,30,.85);padding:5px 8px;border-radius:6px;pointer-events:auto';
  const btn=document.createElement('button');btn.type='button';btn.textContent='ⓘ เครดิต / คำเตือนเขตแดน';
  btn.style.cssText='background:none;border:0;color:#cfe3ff;font:inherit;cursor:pointer;padding:0';
  const body=document.createElement('div');body.id='geoCreditBody';body.style.marginTop='4px';body.innerHTML=CREDIT;
  btn.onclick=()=>{body.hidden=!body.hidden;};
  box.append(btn,body);host.appendChild(box);
 }
 box.hidden=!show;
}

function makeLegend(id,css){
 const st=[[0,[20,20,255]],[40,[0,150,255]],[70,[0,225,210]],[90,[0,215,70]],[120,[255,245,0]],[160,[255,150,0]],[200,[255,25,0]],[350,[140,0,0]],[550,[120,50,170]],[800,[225,190,255]],[1000,[255,255,255]]];
 const ramp=h=>{h=Math.max(0,Math.min(1000,h));let i=1;while(i<st.length-1&&st[i][0]<h)i++;const [a,ca]=st[i-1],[b,cb]=st[i],t=(h-a)/(b-a);return ca.map((v,k)=>v+(cb[k]-v)*t)};
 const zb=[1.3,0.95,0.68,1.1];
 const box=document.createElement('div');box.id=id;
 box.style.cssText='position:absolute;z-index:6;background:rgba(16,22,30,.86);border:1px solid #33414f;border-radius:8px;padding:6px 8px 8px;font:11px/1.3 "Noto Sans Thai","Leelawadee UI",Tahoma,sans-serif;color:#dbe4ec;user-select:none;'+css;
 const head=document.createElement('div');head.style.cssText='display:flex;justify-content:space-between;gap:8px;align-items:center;cursor:pointer;font-weight:600';
 head.innerHTML='<span>ความสูง (ม.)</span><span class="lgT" style="font-weight:400;color:#9fb0c0">ย่อ</span>';
 const body=document.createElement('div');
 const Hh=280,Wb=26,c=document.createElement('canvas'),dpr=2;c.width=(Wb+44)*dpr;c.height=(Hh+16)*dpr;c.style.cssText='display:block;width:'+(Wb+44)+'px;height:'+(Hh+16)+'px;margin-top:4px';
 const g=c.getContext('2d');g.scale(dpr,dpr);
 const Y=h=>8+Hh-(h<=200?h/200*0.5:0.5+(Math.min(h,1000)-200)/800*0.5)*Hh;
 for(let b=0;b<100;b++){const col=ramp(b*10+5).map(v=>Math.min(255,v*zb[b%4]));g.fillStyle='rgb('+col.map(Math.round)+')';const y1=Y(b*10),y0=Y(b*10+10);g.fillRect(0,y0,Wb,y1-y0+0.6)}
 g.strokeStyle='#556';g.lineWidth=1;g.strokeRect(0.5,8.5,Wb-1,Hh-1);
 g.fillStyle='#dbe4ec';g.font='11px "Noto Sans Thai",Tahoma,sans-serif';g.textBaseline='middle';
 for(const h of [0,50,100,150,200,300,400,500,600,700,800,900,1000]){const y=Y(h);g.fillRect(Wb,y-0.5,5,1);g.fillText(h===1000?'1000+':String(h),Wb+7,y)}
 g.fillStyle='#9fb0c0';for(let h=10;h<200;h+=10){if(h%50){const y=Y(h);g.fillRect(Wb,y-0.5,2,1)}}
 g.strokeStyle='rgba(255,255,255,.35)';g.setLineDash([2,2]);g.beginPath();g.moveTo(0,Y(200));g.lineTo(Wb,Y(200));g.stroke();g.setLineDash([]);
 const note=document.createElement('div');note.style.cssText='max-width:120px;color:#9fb0c0;font-size:10px;margin-top:4px';
 note.textContent='1 แถบ = 10 ม. สีสลับ 4 โทน · ครึ่งล่าง (0–200 ม.) ยืดให้ดูง่าย';
 body.append(c,note);box.append(head,body);
 head.onclick=()=>{body.hidden=!body.hidden;head.querySelector('.lgT').textContent=body.hidden?'ขยาย':'ย่อ'};
 return box;
}
function legendBox(map,show){
 const host=map.getContainer().parentElement;if(!host)return;
 let box=host.querySelector('#geoLegend');
 if(!box){box=makeLegend('geoLegend','right:12px;top:90px');host.appendChild(box);}
 box.hidden=!show;
}
export function applyGeo(map,on){
 const want=on.elev===true,opacity=Math.min(1,Math.max(0,on.elevOp??.7));
 const mode=on.geoBd==='bold'||on.geoBd==='soft'?on.geoBd:'off',sat=on.sat===true;
 if(!map.getSource('geo-color'))map.addSource('geo-color',{type:'raster',tiles:[url('/geo/color/{z}/{x}/{y}.png')],tileSize:256,minzoom:6,maxzoom:13,bounds:GEO_BOUNDS,attribution:'ความสูง: GEM-15 — This dataset was produced by Google (CC BY 4.0) + Copernicus DEM GLO-30 © DLR/Airbus (ปรับแต่งสี)'});
 if(!map.getSource('geo-dem'))map.addSource('geo-dem',{type:'raster-dem',tiles:demTiles(),tileSize:256,minzoom:6,maxzoom:12,encoding:'terrarium',bounds:DEM_BOUNDS});
 if(!map.getSource('geo-sat'))map.addSource('geo-sat',{type:'raster',tiles:[url('/geo/sat/{z}/{x}/{y}.webp')],tileSize:256,minzoom:6,maxzoom:12,bounds:GEO_BOUNDS,attribution:'ภาพ: Sentinel-2 cloudless © EOX'});
 if(!map.getSource('geo-bd'))map.addSource('geo-bd',{type:'geojson',data:url('/geo/borders.geojson'),attribution:'เขตแดน: geoBoundaries CC BY 4.0 / Natural Earth (ข้อมูลประมาณ)'});
 const layers=map.getStyle().layers;
 const first=layers.find(l=>l.type==='symbol'||l.id==='training-fill'||l.id==='training-lines'||l.id==='training-points')?.id;
 const firstOwn=layers.find(l=>l.id==='training-fill'||l.id==='training-lines'||l.id==='training-points')?.id;
 if(!map.getLayer('geo-sat')){
  map.addLayer({id:'geo-sat',type:'raster',source:'geo-sat',layout:{visibility:'none'},paint:{'raster-fade-duration':0}},first);
  map.addLayer({id:'geo-color',type:'raster',source:'geo-color',layout:{visibility:'none'},paint:{'raster-opacity':opacity,'raster-fade-duration':0,'raster-resampling':'nearest'}},first);
  map.addLayer({id:'geo-prov',type:'line',source:'geo-bd',filter:['==',['get','k'],'prov'],layout:{visibility:'none','line-join':'round','line-cap':'round'},paint:{'line-color':'#fff3a0','line-width':1,'line-opacity':.5}},first);
  map.addLayer({id:'geo-country',type:'line',source:'geo-bd',filter:['==',['get','k'],'country'],layout:{visibility:'none','line-join':'round','line-cap':'round'},paint:{'line-color':'#ff2bd6','line-width':2,'line-opacity':.6}},first);
  map.addLayer({id:'geo-label',type:'symbol',source:'geo-bd',filter:['==',['get','k'],'label'],layout:{visibility:'none','text-field':['get','t'],'text-font':['Noto Sans Regular'],'text-size':15,'text-allow-overlap':true},paint:{'text-color':['case',['==',['get','c'],'th'],'#ffe27a','#7be3ff'],'text-halo-color':'#10161e','text-halo-width':2,'text-opacity':.6}},firstOwn);
 }
 map.setLayoutProperty('geo-sat','visibility',sat?'visible':'none');
 map.setLayoutProperty('geo-color','visibility',want?'visible':'none');map.setPaintProperty('geo-color','raster-opacity',opacity);
 const show=mode!=='off';
 for(const id of ['geo-prov','geo-country','geo-label'])map.setLayoutProperty(id,'visibility',show?'visible':'none');
 if(show){
  const s=BD[mode];
  for(const [k,v] of Object.entries(s.prov))map.setPaintProperty('geo-prov',k,v);
  for(const [k,v] of Object.entries(s.country))map.setPaintProperty('geo-country',k,v);
  map.setPaintProperty('geo-label','text-opacity',s.label);
  map.setLayoutProperty('geo-label','text-field',['get',on.lang==='en'?'n':'t']);
 }
 if(on.terrain===true)map.setTerrain({source:'geo-dem',exaggeration:Math.min(8,Math.max(1,on.exag??1.5))});
 else if(map.getTerrain&&map.getTerrain())map.setTerrain(null);
 creditBox(map,zonesOn()||want||sat||show||on.terrain===true);
 legendBox(map,want||zonesOn());
}
