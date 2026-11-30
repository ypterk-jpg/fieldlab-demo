const C={'ក':['k',0,'k'],'ខ':['kh',0,'k'],'គ':['k',1,'k'],'ឃ':['kh',1,'k'],'ង':['ng',1,'ng'],'ច':['ch',0,'ch'],'ឆ':['chh',0,'ch'],'ជ':['ch',1,'ch'],'ឈ':['chh',1,'ch'],'ញ':['nh',1,'nh'],'ដ':['d',0,'t'],'ឋ':['th',0,'t'],'ឌ':['d',1,'t'],'ឍ':['th',1,'t'],'ណ':['n',0,'n'],'ត':['t',0,'t'],'ថ':['th',0,'t'],'ទ':['t',1,'t'],'ធ':['th',1,'t'],'ន':['n',1,'n'],'ប':['b',0,'p'],'ផ':['ph',0,'p'],'ព':['p',1,'p'],'ភ':['ph',1,'p'],'ម':['m',1,'m'],'យ':['y',1,'y'],'រ':['r',1,'r'],'ល':['l',1,'l'],'វ':['v',1,'v'],'ស':['s',0,'s'],'ហ':['h',0,'h'],'ឡ':['l',0,'l'],'អ':['',0,'']};
const SON='ងញនមយរលវ';
const V={'':['a','o'],'ា':['a','ea'],'ិ':['e','i'],'ី':['ei','i'],'ឹ':['oe','ue'],'ឺ':['eu','ueu'],'ុ':['o','u'],'ូ':['ou','u'],'ួ':['uo','uo'],'ើ':['aeu','eu'],'ឿ':['uea','uea'],'ៀ':['ie','ie'],'េ':['e','e'],'ែ':['ae','eae'],'ៃ':['ai','ey'],'ោ':['ao','ou'],'ៅ':['au','ov'],'ំ':['am','um'],'ុំ':['om','um'],'ាំ':['am','oam'],'ះ':['ah','eah'],'ុះ':['oh','uh'],'េះ':['eh','eh'],'ោះ':['aoh','uoh'],'ិះ':['eh','ih'],'ាះ':['ah','eah'],'ឹះ':['oeh','ueh'],'ែះ':['aeh','eaeh']};
const IND={'ឥ':'e','ឦ':'ei','ឧ':'u','ឩ':'u','ឪ':'au','ឫ':'rue','ឬ':'rueu','ឭ':'lue','ឮ':'lueu','ឯ':'ae','ឰ':'ai','ឱ':'ao','ឲ':'ao','ឳ':'au'};
const DIG='០១២៣៤៥៦៧៨៩';
const PRE=['ស្រុក','ក្រុង','ខេត្ត','ខណ្ឌ','ឃុំ','សង្កាត់','ភូមិ','កោះ','ភ្នំ','ព្រៃ','ស្ទឹង','បឹង','កំពង់','ព្រែក','ទន្លេ','អូរ','ផ្លូវ','វត្ត','ផ្សារ','ស្ពាន','ព្រះ','ទឹកធ្លាក់','ឆ្នេរ','ដង','អាង'];
const isVowel=c=>c>='ា'&&c<='ៈ';
function word(w){
 const units=[];let i=0;
 while(i<w.length){const c=w[i];
  if(C[c]){const u={cs:[c],shift:-1,v:'',mute:false};i++;
   for(;;){const d=w[i];if(d==='្'&&C[w[i+1]]){u.cs.push(w[i+1]);i+=2;}else if(d==='៉'){u.shift=0;i++;}else if(d==='៊'){u.shift=1;i++;}else if(d==='៍'){u.mute=true;i++;}else if(d==='់'||d==='័'||d==='៌'||d==='៎'||d==='៏'||d==='៑'||d==='​'||d==='‌'){i++;}else if(d&&isVowel(d)){u.v+=d;i++;}else break;}
   if(!u.mute)units.push(u);
  }else if(IND[c]){units.push({raw:IND[c]});i++;}
  else if(DIG.includes(c)){units.push({raw:String(DIG.indexOf(c)),lit:true});i++;}
  else{if(!(c>='ក'&&c<='៿'))units.push({raw:c,lit:true});i++;}
 }
 const bare=u=>u&&u.cs&&u.cs.length===1&&!u.v;
 let out='',open=false;
 for(let k=0;k<units.length;k++){const u=units[k];
  if(u.raw!==undefined){out+=u.raw;open=!u.lit;continue;}
  if(bare(u)&&open){const n=units[k+1],n2=units[k+2];if(!(bare(n)&&!bare(n2))){out+=C[u.cs[0]][2];open=false;continue;}}
  let s=C[u.cs[0]][1];for(const c of u.cs.slice(1))if(!SON.includes(c)||SON.includes(u.cs[0]))s=C[c][1];
  if(u.shift>=0)s=u.shift;
  let on=u.cs.map(c=>C[c][0]).join('');if(u.cs[0]==='ប'&&u.shift===0)on='p'+on.slice(1);
  const v=V[u.v]||[...u.v].map(x=>(V[x]||['',''])[s]).join('')||V[''];
  const vs=Array.isArray(v)?v[s]:v;out+=on+vs;open=!/[mh]$/.test(vs)||!/[ំះ]/.test(u.v);
 }
 return out;
}
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
export function romanize(name){
 return String(name).split(/(\s+|[()\-,/]+)/).map(part=>{
  if(!/[ក-៿]/.test(part))return part;
  const bits=[];let rest=part,go=true;
  while(go){go=false;for(const p of PRE)if(rest.startsWith(p)&&rest.length>p.length){bits.push(p);rest=rest.slice(p.length);go=true;break;}}
  bits.push(rest);return bits.map(b=>cap(word(b))).filter(Boolean).join(' ');
 }).join('').replace(/\s+/g,' ').trim();
}
const PROVS=["Amnat Charoen", "Ang Thong", "Bangkok", "Banteay Meanchey", "Battambang", "Bueng Kan", "Buri Ram", "Chachoengsao", "Chai Nat", "Chaiyaphum", "Chanthaburi", "Chiang Mai", "Chiang Rai", "Chon Buri", "Chumphon", "Kalasin", "Kamphaeng Phet", "Kampong Cham", "Kampong Chhnang", "Kampong Speu", "Kampong Thom", "Kampot", "Kanchanaburi", "Kandal", "Kep", "Khon Kaen", "Koh Kong", "Krabi", "Kratie", "Lampang", "Lamphun", "Loei", "Lopburi", "Mae Hong Son", "Maha Sarakham", "Mondulkiri", "Mukdahan", "Nakhon Nayok", "Nakhon Pathom", "Nakhon Phanom", "Nakhon Ratchasima", "Nakhon Sawan", "Nakhon Si Thammarat", "Nan", "Narathiwat", "Nong Bua Lam Phu", "Nong Khai", "Nonthaburi", "Oddar Meanchey", "Pailin", "Pathum Thani", "Pattani", "Phangnga", "Phatthalung", "Phayao", "Phetchabun", "Phetchaburi", "Phichit", "Phitsanulok", "Phnom Penh", "Phra Nakhon Si Ayutthaya", "Phrae", "Phuket", "Prachin Buri", "Prachuap Khiri Khan", "Preah Sihanouk", "Preah Vihear", "Prey Veng", "Pursat", "Ranong", "Ratanakiri", "Ratchaburi", "Rayong", "Roi Et", "Sa Kaeo", "Sakon Nakhon", "Samut Prakan", "Samut Sakhon", "Samut Songkhram", "Saraburi", "Satun", "Si Sa Ket", "Siem Reap", "Sing Buri", "Songkhla", "Stung Treng", "Sukhothai", "Suphan Buri", "Surat Thani", "Surin", "Svay Rieng", "Tak", "Takeo", "Tbong Khmum", "Trang", "Trat", "Ubon Ratchathani", "Udon Thani", "Uthai Thani", "Uttaradit", "Yala", "Yasothon", "กระบี่", "กระแจะ", "กรุงเทพมหานคร", "กันดาล", "กาญจนบุรี", "กาฬสินธุ์", "กำปงจาม", "กำปงฉนัง", "กำปงธม", "กำปงสปือ", "กำปอต", "กำแพงเพชร", "ขอนแก่น", "จันทบุรี", "ฉะเชิงเทรา", "ชลบุรี", "ชัยนาท", "ชัยภูมิ", "ชุมพร", "ตรัง", "ตราด", "ตาก", "ตาแก้ว", "ตโบงฆมุม", "นครนายก", "นครปฐม", "นครพนม", "นครราชสีมา", "นครศรีธรรมราช", "นครสวรรค์", "นนทบุรี", "นราธิวาส", "น่าน", "บันทายมีชัย", "บึงกาฬ", "บุรีรัมย์", "ปทุมธานี", "ประจวบคีรีขันธ์", "ปราจีนบุรี", "ปัตตานี", "พนมเปญ", "พระตะบอง", "พระนครศรีอยุธยา", "พระวิหาร", "พระสีหนุ", "พะเยา", "พังงา", "พัทลุง", "พิจิตร", "พิษณุโลก", "ภูเก็ต", "มณฑลคีรี", "มหาสารคาม", "มุกดาหาร", "ยะลา", "ยโสธร", "ระนอง", "ระยอง", "รัตนคีรี", "ราชบุรี", "ร้อยเอ็ด", "ลพบุรี", "ลำปาง", "ลำพูน", "ศรีสะเกษ", "สกลนคร", "สงขลา", "สตึงแตรง", "สตูล", "สมุทรปราการ", "สมุทรสงคราม", "สมุทรสาคร", "สระบุรี", "สระแก้ว", "สวายเรียง", "สิงห์บุรี", "สุพรรณบุรี", "สุราษฎร์ธานี", "สุรินทร์", "สุโขทัย", "หนองคาย", "หนองบัวลำภู", "อำนาจเจริญ", "อุดรธานี", "อุดรมีชัย", "อุตรดิตถ์", "อุทัยธานี", "อุบลราชธานี", "อ่างทอง", "เกาะกง", "เชียงราย", "เชียงใหม่", "เพชรบุรี", "เพชรบูรณ์", "เลย", "เสียมราฐ", "แกบ", "แพร่", "แม่ฮ่องสอน", "โพธิสัตว์", "ไพรแวง", "ไพลิน"];const NOTPROV=['!',['any',['==',['get','class'],'state'],['in',['to-string',['get','name:en']],['literal',PROVS]],['in',['to-string',['get','name:th']],['literal',PROVS]]]];
const MAIN=['ov-labels','ov-road-names','ov-water-names','ov-airport-names','ov-ports'];
const shown=lang=>['to-string',['coalesce',...(lang==='en'?[]:[['get','name:th']]),['get','name:en'],['get','name_en'],['get','name:latin'],['get','name']]];const khOnly=lang=>['all',['>=',shown(lang),'\u1780'],['<',shown(lang),'\u1800']];
const KS=[JSON.stringify(['!',khOnly('th')]),JSON.stringify(['!',khOnly('en')])];
function setup(map){
 let orig={};let timer=0,lastKey='';map.on('style.load',()=>{orig={};});
 const lang=()=>document.querySelector('#labelLang')?.value||'th';
 function update(){
  timer=0;if(!map.getSource('omt')||!map.isStyleLoaded())return;
  const on=lang()!=='local',kh=khOnly(lang());
  if(!map.getSource('khrom')){map.addSource('khrom',{type:'geojson',data:{type:'FeatureCollection',features:[]}});lastKey='';}
  const style=MAIN.some(id=>map.getLayer(id)&&!map.getLayer('kr-'+id))?map.getStyle().layers:null;
  const feats=[],seen=new Set();
  for(const id of MAIN){const L=map.getLayer(id);if(!L)continue;
   if(!(id in orig))orig[id]=map.getFilter(id)||null;
   const pvOn=id==='ov-labels'&&map.getLayer('prov-names')&&map.getLayoutProperty('prov-names','visibility')!=='none';
   const base=pvOn?['all',orig[id]||true,NOTPROV]:(orig[id]||true);
   map.setFilter(id,on?['all',base,['!',kh]]:(pvOn?base:orig[id]));
   if(style){const i=style.findIndex(l=>l.id===id),s=style[i],lay={...s.layout,'text-field':['get','_rom']};
    map.addLayer({id:'kr-'+id,type:'symbol',source:'khrom',...(s.minzoom?{minzoom:s.minzoom}:{}),filter:['==',['get','_l'],id],layout:lay,paint:{...s.paint}},style[i+1]?.id&&map.getLayer(style[i+1].id)?style[i+1].id:undefined);}
   const vis=on&&map.getLayoutProperty(id,'visibility')!=='none';
   if(map.getLayer('kr-'+id))map.setLayoutProperty('kr-'+id,'visibility',vis?'visible':'none');
   if(!vis||feats.length>4000)continue;
   let q=[];try{q=map.querySourceFeatures('omt',{sourceLayer:L.sourceLayer,filter:['all',base,kh]});}catch(e){}
   for(const x of q){const g=x.geometry,p=g.type==='Point'?g.coordinates:(g.type==='LineString'?g.coordinates[0]:(g.coordinates[0]||[])[0]);if(!p)continue;
    const key=id+'|'+x.properties.name+'|'+(+p[0]).toFixed(4)+','+(+p[1]).toFixed(4);if(seen.has(key))continue;seen.add(key);
    feats.push({type:'Feature',geometry:g,properties:{_l:id,_rom:romanize(x.properties.name),class:x.properties.class,subclass:x.properties.subclass}});}
  }
  const key=[...seen].sort().join('\n');
  if(key!==lastKey){lastKey=key;map.getSource('khrom').setData({type:'FeatureCollection',features:feats});}
 }
 const kick=()=>{if(!timer)timer=setTimeout(update,250);};
 map.on('idle',kick);map.on('moveend',kick);map.on('styledata',kick);
 document.addEventListener('change',e=>{if(e.target?.id==='labelLang'||e.target?.closest?.('#geLayers,.overlays,label'))kick();});
 kick();
}
if(typeof addEventListener==='function'&&typeof document!=='undefined'){const go=()=>{if(globalThis.__flMap&&!globalThis.__khrom){globalThis.__khrom=1;setup(globalThis.__flMap);}};addEventListener('fl-map',go);go();}
