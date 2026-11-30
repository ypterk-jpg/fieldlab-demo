import {addProtocol} from './vendor/maplibre/maplibre-gl.mjs';
const base=()=>new URL('.',document.baseURI).href;
export const OLD_DEM=[101.80,10.30,104.50,13.35],ALL_DEM=[101.80,10.30,106.00,14.60],LOW_Z=11;
export const ZONES=[
 {id:'s',name:'โซนใต้ · พระสีหนุ–กำปอต–แกบ',b:[102.90,10.30,105.00,11.00]},
 {id:'m',name:'โซนกลาง–ตะวันออก · โตนเลสาบ–พนมเปญ–กำปงจาม',b:[103.90,11.00,106.00,13.35]},
 {id:'n',name:'โซนเหนือ · ชายแดนบุรีรัมย์–สุรินทร์–ศรีสะเกษ–ปากเซ',b:[102.20,13.35,106.00,14.60]}
];
const store={get:(k,d)=>{try{return localStorage.getItem(k)??d;}catch{return d;}},set:(k,v)=>{try{localStorage.setItem(k,v);}catch{}}};
const state=JSON.parse(store.get('fieldlab-zones','{}'));
export const zonesOn=()=>ZONES.some(z=>state[z.id]);
const tileBox=(z,x,y)=>{const n=2**z,la=v=>Math.atan(Math.sinh(Math.PI*(1-2*v/n)))*180/Math.PI;return [x/n*360-180,la(y+1),(x+1)/n*360-180,la(y)];};
const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
async function pixels(url){const r=await fetch(url);if(!r.ok)throw new Error('no tile');const bmp=await createImageBitmap(await r.blob());const c=new OffscreenCanvas(256,256),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bmp,0,0);return g.getImageData(0,0,256,256).data;}
const lowCache=new Map();
function lowTile(x,y){const k=x+'/'+y;if(!lowCache.has(k)){if(lowCache.size>60)lowCache.delete(lowCache.keys().next().value);lowCache.set(k,pixels(base()+'geo/dem/'+LOW_Z+'/'+k+'.png').then(d=>{const h=new Float32Array(65536);for(let i=0;i<65536;i++)h[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;return h;}).catch(()=>null));}return lowCache.get(k);}
export async function demPixels(z,x,y){
 const direct=base()+'geo/dem/'+z+'/'+x+'/'+y+'.png';
 if(z<=LOW_Z)return pixels(direct);
 if(hit(tileBox(z,x,y),OLD_DEM)){try{return await pixels(direct);}catch{}}
 const k=2**(z-LOW_Z),px=Math.floor(x/k),py=Math.floor(y/k),h=await lowTile(px,py);if(!h)throw new Error('no dem');
 const out=new Uint8ClampedArray(262144),ox=(x-px*k)*256/k,oy=(y-py*k)*256/k;
 for(let j=0;j<256;j++){const sy=Math.min(255,Math.max(0,oy+(j+.5)/k-.5)),y0=Math.floor(sy),y1=Math.min(255,y0+1),fy=sy-y0;
  for(let i=0;i<256;i++){const sx=Math.min(255,Math.max(0,ox+(i+.5)/k-.5)),x0=Math.floor(sx),x1=Math.min(255,x0+1),fx=sx-x0;
   const v=(h[y0*256+x0]*(1-fx)+h[y0*256+x1]*fx)*(1-fy)+(h[y1*256+x0]*(1-fx)+h[y1*256+x1]*fx)*fy+32768,o=(j*256+i)*4;
   out[o]=Math.floor(v/256);out[o+1]=Math.floor(v%256);out[o+2]=Math.floor((v-Math.floor(v))*256);out[o+3]=255;}}
 return out;
}
try{addProtocol('fldem',async params=>{const m=params.url.match(/(\d+)\/(\d+)\/(\d+)$/),z=+m[1],x=+m[2],y=+m[3];
 if(z<=LOW_Z||hit(tileBox(z,x,y),OLD_DEM)){const r=await fetch(base()+'geo/dem/'+z+'/'+x+'/'+y+'.png');if(r.ok)return {data:await r.arrayBuffer()};if(z<=LOW_Z)throw new Error('no tile');}
 const d=await demPixels(z,x,y),c=new OffscreenCanvas(256,256);c.getContext('2d').putImageData(new ImageData(d,256,256),0,0);
 return {data:await (await c.convertToBlob({type:'image/png'})).arrayBuffer()};});}catch(e){console.warn('fldem',e);}
export const demTiles=()=>['fldem://dem/{z}/{x}/{y}'];

function setup(map){
 const lang=()=>document.querySelector('#labelLang')?.value==='en'?'name_en':'name';
 const opacity=()=>{const v=parseFloat(document.querySelector('#elevOp')?.value);return Number.isFinite(v)?Math.min(1,Math.max(.05,v>1?v/100:v)):.7;};
 function apply(){
  if(!map.isStyleLoaded()){setTimeout(apply,300);return;}
  const layers=map.getStyle().layers;
  const firstSym=layers.find(l=>l.type==='symbol'||/^training-/.test(l.id)||l.id==='geo-prov')?.id;
  for(const z of ZONES){const id='zone-'+z.id;
   if(state[z.id]&&!map.getSource(id))map.addSource(id,{type:'raster',tiles:[base()+'geo/zone/'+z.id+'/{z}/{x}/{y}.png'],tileSize:256,minzoom:6,maxzoom:LOW_Z,bounds:z.b,attribution:'ความสูง: GEM-15 — This dataset was produced by Google (CC BY 4.0)'});
   if(state[z.id]&&!map.getLayer(id))map.addLayer({id,type:'raster',source:id,paint:{'raster-opacity':opacity(),'raster-fade-duration':0,'raster-resampling':'nearest'}},map.getLayer('geo-prov')?'geo-prov':firstSym);
   if(map.getLayer(id)){map.setLayoutProperty(id,'visibility',state[z.id]?'visible':'none');map.setPaintProperty(id,'raster-opacity',opacity());}}
  if(state.prov===false&&state.pTh===undefined){state.pTh=false;state.pKh=false;}
  const pTh=state.pTh!==false,pKh=state.pKh!==false,pv=pTh||pKh,cf=(a,b)=>['in',['get','c'],['literal',[a?'th':'-',b?'kh':'-']]];
  if(pv&&!map.getSource('prov-names'))map.addSource('prov-names',{type:'geojson',data:base()+'geo/provinces.geojson'});
  const pf=['get',document.querySelector('#labelLang')?.value==='en'?'en':'th'];
  if(pv&&!map.getLayer('prov-names'))map.addLayer({id:'prov-names',type:'symbol',source:'prov-names',minzoom:5,layout:{'text-field':pf,'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],5,11,8,15,11,19],'text-padding':6,'symbol-sort-key':['match',['get','c'],'kh',0,1]},paint:{'text-color':'#ffffff','text-halo-color':'#0b1418','text-halo-width':2.4}});
  if(map.getLayer('prov-names')){map.setLayoutProperty('prov-names','visibility',pv?'visible':'none');map.setFilter('prov-names',cf(pTh,pKh));if(JSON.stringify(map.getLayoutProperty('prov-names','text-field'))!==JSON.stringify(pf))map.setLayoutProperty('prov-names','text-field',pf);}
  const SP=state.sp||{},vis=b=>b?'visible':'none';if(SP.prov){SP.lTh=SP.lKh=true;delete SP.prov;}const lAny=SP.lTh||SP.lKh,lo=Math.min(1,Math.max(.05,SP.lineOp??.95)),fo=Math.min(.8,Math.max(.02,SP.fillOp??.16));
  const under=layers.find(l=>l.type==='symbol'||/^training-/.test(l.id))?.id,over=layers.find(l=>/^training-/.test(l.id))?.id;
  if(lAny&&!map.getSource('sp-prov'))map.addSource('sp-prov',{type:'geojson',data:base()+'geo/provlines.geojson',attribution:'เส้นจังหวัด: geoBoundaries CC BY 4.0 (ข้อมูลประมาณ)'});
  if(lAny&&!map.getLayer('sp-prov'))map.addLayer({id:'sp-prov',type:'line',source:'sp-prov',layout:{'line-join':'round'},paint:{'line-color':'#fff3a0','line-width':['interpolate',['linear'],['zoom'],5,.7,10,1.8],'line-opacity':.9}},under);
  if(map.getLayer('sp-prov')){map.setLayoutProperty('sp-prov','visibility',vis(lAny));map.setFilter('sp-prov',cf(SP.lTh,SP.lKh));}
  if(map.getLayer('geo-prov')&&map.getLayoutProperty('geo-prov','visibility')!=='none')map.setLayoutProperty('geo-prov','visibility','none');
  if((SP.line||SP.num||SP.fill)&&!map.getSource('sp'))map.addSource('sp',{type:'geojson',data:base()+'geo/special.geojson'});
  if(map.getSource('sp')&&!map.getLayer('sp-fill')){
   map.addLayer({id:'sp-fill',type:'fill',source:'sp',filter:['==',['get','kind'],'area'],paint:{'fill-color':['get','color'],'fill-opacity':.16}},under);
   map.addLayer({id:'sp-edge',type:'line',source:'sp',filter:['==',['get','kind'],'area'],layout:{'line-join':'round'},paint:{'line-color':'#ffffff','line-width':['interpolate',['linear'],['zoom'],5,3.4,10,6],'line-opacity':.85}},under);
   map.addLayer({id:'sp-line',type:'line',source:'sp',filter:['==',['get','kind'],'area'],layout:{'line-join':'round'},paint:{'line-color':['get','color'],'line-width':['interpolate',['linear'],['zoom'],5,2,10,4]}},under);
   map.addLayer({id:'sp-num',type:'symbol',source:'sp',filter:['==',['get','kind'],'label'],layout:{'text-field':['get','n'],'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],5,['case',['==',['get','n'],'พิเศษ'],15,26],9,['case',['==',['get','n'],'พิเศษ'],26,44]],'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#ffffff','text-halo-color':['get','color'],'text-halo-width':3.5}},over);
  }
  if(map.getLayer('sp-fill')){map.setLayoutProperty('sp-fill','visibility',vis(SP.fill));map.setLayoutProperty('sp-line','visibility',vis(SP.line));map.setLayoutProperty('sp-edge','visibility',vis(SP.line));map.setLayoutProperty('sp-num','visibility',vis(SP.num));map.setPaintProperty('sp-fill','fill-opacity',fo);map.setPaintProperty('sp-line','line-opacity',lo);map.setPaintProperty('sp-edge','line-opacity',lo*.85);}
  if(map.getLayer('geo-label')&&pv&&map.getLayoutProperty('geo-label','visibility')!=='none')map.setLayoutProperty('geo-label','visibility','none');
  if(zonesOn()){for(const s of ['#geoLegend','#geoCredit']){const el=document.querySelector(s);if(el)el.hidden=false;}}
 }
 const save=()=>{store.set('fieldlab-zones',JSON.stringify(state));apply();};
 const box=document.createElement('div');box.id='zoneBox';
 const row=(text,get,set)=>{const l=document.createElement('label');l.className='zrow';const c=document.createElement('input');c.type='checkbox';c.checked=get();c.onchange=()=>{set(c.checked);save();};l.append(c,document.createTextNode(' '+text));return l;};
 const h=t=>{const e=document.createElement('h4');e.textContent=t;return e;};
 const g1=document.createElement('div');g1.className='grp';for(const z of ZONES)g1.append(row(z.name,()=>!!state[z.id],v=>{state[z.id]=v;}));
 const n1=document.createElement('div');n1.className='hint';n1.textContent='แถบสีความสูงซอยทุก 10 ม. (ละเอียดถึงระดับอำเภอ) ความทึบใช้แถบเลื่อนเดียวกับชั้นสีความสูง';g1.append(n1);
 const g0=document.createElement('div');g0.className='grp';g0.append(row('ชื่อจังหวัดไทย',()=>state.pTh!==false&&state.prov!==false,v=>{state.pTh=v;delete state.prov;if(state.pKh===undefined)state.pKh=true;}),row('ชื่อจังหวัดกัมพูชา',()=>state.pKh!==false&&state.prov!==false,v=>{state.pKh=v;delete state.prov;if(state.pTh===undefined)state.pTh=true;}));const spRow=(t,k)=>row(t,()=>!!(state.sp||{})[k],v=>{state.sp={...(state.sp||{}),[k]:v};});const g3=document.createElement('div');g3.className='grp';const slide=(t,k,def,max)=>{const l=document.createElement('label');l.className='zslide';const r=document.createElement('input');r.type='range';r.min=2;r.max=100;r.value=Math.round(((state.sp||{})[k]??def)/max*100);r.oninput=()=>{state.sp={...(state.sp||{}),[k]:r.value/100*max};save();};l.append(document.createTextNode(t),r);return l;};g3.append(spRow('เส้นจังหวัดไทย','lTh'),spRow('เส้นจังหวัดกัมพูชา','lKh'),spRow('เส้นเขตพิเศษ (ต่างเขตต่างสี)','line'),slide('ความเข้มเส้นเขต','lineOp',.95,1),spRow('ตัวเลขเขต','num'),spRow('พื้นสีบางๆ','fill'),slide('ความเข้มพื้นสี','fillOp',.16,.8));const n3=document.createElement('div');n3.className='hint';n3.textContent='ขอบเขตประมาณ สร้างจากการรวมเขตจังหวัด ไม่ใช่ข้อมูลทางการ';g3.append(n3);box.append(h('ชื่อจังหวัด'),g0,h('เลเยอร์พิเศษ'),g3,h('ชั้นความสูง — โซนเพิ่มเติม'),g1);
 const btn=document.createElement('button');btn.id='zoneBtn';btn.type='button';btn.textContent='จังหวัด/เลเยอร์พิเศษ';btn.onclick=()=>{box.hidden=!box.hidden;};
 function place(){const p=document.querySelector('#geLayers');
  if(p){if(box.parentElement!==p){box.classList.remove('float');box.hidden=false;p.append(box);btn.remove();}}
  else if(!box.classList.contains('float')||!box.isConnected){const host=map.getContainer().parentElement||document.body;box.classList.add('float');box.hidden=true;host.append(box,btn);}}

 const fsb=document.createElement('button');fsb.id='fsBtn';fsb.type='button';const fsT=()=>{fsb.textContent=document.fullscreenElement?'⤢ ออกจากเต็มหน้าจอ':'⤢ เต็มหน้าจอ';};fsT();fsb.title='ขยายโปรแกรมเต็มหน้าจอ เครื่องมือยังใช้ได้ครบ (กด Esc เพื่อออก)';
 const desk=/Electron/i.test(navigator.userAgent);fsb.onclick=()=>{if(desk){console.info('__fl_fs_toggle__');return;}try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen();}catch{}};if(desk){fsb.textContent='⤢ เต็มหน้าจอ (F11)';addEventListener('resize',()=>setTimeout(()=>map.resize(),200));}document.addEventListener('fullscreenchange',()=>{fsT();setTimeout(()=>map.resize(),200);});
 function placeFs(){const c=document.querySelector('#geCleanBtn');if(c){if(fsb.previousElementSibling!==c&&fsb.nextElementSibling!==c){fsb.className=c.className;fsb.classList.remove('float');c.before(fsb);}}else if(!fsb.isConnected){fsb.classList.add('float');(map.getContainer().parentElement||document.body).append(fsb);}}
 placeFs();setInterval(placeFs,1500);
 place();setInterval(place,1500);
 const st=document.createElement('style');st.textContent='#zoneBox .zrow{display:flex;gap:6px;align-items:flex-start;cursor:pointer;line-height:1.35}#zoneBox .zslide{display:flex;align-items:center;gap:8px;justify-content:space-between;padding-left:22px;color:#b9c9d0}#zoneBox .zslide input{flex:0 0 130px;min-height:0;padding:0}#zoneBox .zrow input{margin-top:2px;min-height:0;width:auto}#zoneBox.float{position:absolute;z-index:906;left:12px;bottom:86px;width:290px;background:#15232cf5;border:1px solid #39494d;border-radius:11px;padding:10px 12px;color:#e6f1f6;font-size:12.5px}#zoneBox.float h4{margin:8px 0 4px;font-size:11px;color:#6ca897}#zoneBox.float .grp{display:flex;flex-direction:column;gap:5px}#zoneBox .hint{font-size:11px;color:#8fa3ad}#fsBtn.float{position:absolute;z-index:906;right:12px;bottom:52px;min-height:0;padding:4px 10px;font-size:12px}body.clean #fsBtn{display:none}#zoneBtn{position:absolute;z-index:906;left:12px;bottom:52px;min-height:0;padding:4px 10px;font-size:12px}body.clean #zoneBox.float,body.clean #zoneBtn,body.display #zoneBox.float,body.display #zoneBtn{display:none}';document.head.append(st);
 map.on('styledata',()=>{clearTimeout(apply.t);apply.t=setTimeout(apply,200);});
 document.addEventListener('input',e=>{if(e.target?.id==='elevOp')apply();});
 document.addEventListener('change',e=>{if(e.target?.id==='labelLang'||e.target?.id==='ovElev')setTimeout(apply,100);});
 apply();
}
if(typeof document!=='undefined'){const go=()=>{if(globalThis.__flMap&&!globalThis.__zones){globalThis.__zones=1;setup(globalThis.__flMap);}};addEventListener('fl-map',go);go();}
