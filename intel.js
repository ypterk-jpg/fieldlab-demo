export const sourceTypes={HUMINT:'HUMINT • ข่าวจากบุคคล',COMINT:'COMINT • ดักฟังการสื่อสาร',ELINT:'ELINT • สัญญาณอิเล็กทรอนิกส์/เรดาร์',IMINT:'IMINT • ภาพถ่าย',GEOINT:'GEOINT • ภูมิสารสนเทศ',OSINT:'OSINT • แหล่งเปิด',MASINT:'MASINT • ตรวจวัดลักษณะเฉพาะ',OTHER:'อื่นๆ'};
export const reliability={A:'เชื่อถือได้ทุกครั้ง',B:'เชื่อถือได้เป็นส่วนใหญ่',C:'เชื่อถือได้บ้าง',D:'ไม่ค่อยน่าเชื่อถือ',E:'เชื่อถือไม่ได้',F:'ประเมินไม่ได้'};
export const credibility={1:'ยืนยันจากแหล่งอื่นแล้ว',2:'น่าจะเป็นจริง',3:'อาจเป็นจริง',4:'น่าสงสัย',5:'ไม่น่าเป็นไปได้',6:'ประเมินไม่ได้'};
export const verification={unverified:'ยังไม่พิสูจน์ทราบ',checking:'อยู่ระหว่างพิสูจน์ทราบ',confirmed:'พิสูจน์ทราบแล้ว',refuted:'พิสูจน์แล้วไม่เป็นจริง'};
export const emptyIntel=()=>({function:'',location:'',sources:[],sourceDetail:'',reliability:'F',credibility:'6',verification:'unverified',reportedAt:''});

export function validateIntel(x){
 if(x===undefined||x===null)return undefined;
 const bad=()=>{throw Error('ข้อมูลข่าว (แหล่งข่าว ค่าของข่าว หรือการพิสูจน์ทราบ) ไม่ถูกต้อง');};
 if(typeof x!=='object'||Array.isArray(x))bad();
 const text=(v,max)=>{if(v===undefined)return '';if(typeof v!=='string'||v.length>max)bad();return v.trim();};
 const sources=x.sources??[];if(!Array.isArray(sources)||sources.length>8||!sources.every(s=>Object.hasOwn(sourceTypes,s)))bad();
 const r=x.reliability??'F',c=String(x.credibility??'6'),v=x.verification??'unverified';
 if(!Object.hasOwn(reliability,r)||!Object.hasOwn(credibility,c)||!Object.hasOwn(verification,v))bad();
 const reportedAt=text(x.reportedAt,40);if(reportedAt&&!Number.isFinite(Date.parse(reportedAt)))bad();
 return {function:text(x.function,1000),location:text(x.location,300),sources:[...new Set(sources)],sourceDetail:text(x.sourceDetail,1000),reliability:r,credibility:c,verification:v,reportedAt};
}
export const ratingText=i=>i?i.reliability+i.credibility+' — '+reliability[i.reliability]+' / '+credibility[i.credibility]:'';

export function toMGRS(lng,lat){
 if(!Number.isFinite(lat)||!Number.isFinite(lng)||lat<-80||lat>84)return '';
 lng=((lng+180)%360+360)%360-180;
 let zone=Math.floor((lng+180)/6)+1;
 if(lat>=56&&lat<64&&lng>=3&&lng<12)zone=32;
 if(lat>=72&&lat<84){if(lng>=0&&lng<9)zone=31;else if(lng>=9&&lng<21)zone=33;else if(lng>=21&&lng<33)zone=35;else if(lng>=33&&lng<42)zone=37;}
 const a=6378137,f=1/298.257223563,k0=.9996,e2=f*(2-f),ep2=e2/(1-e2),rad=Math.PI/180;
 const phi=lat*rad,lam=lng*rad,lam0=((zone-1)*6-180+3)*rad;
 const N=a/Math.sqrt(1-e2*Math.sin(phi)**2),T=Math.tan(phi)**2,C=ep2*Math.cos(phi)**2,A=Math.cos(phi)*(lam-lam0);
 const M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*phi-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*phi)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*phi)-(35*e2**3/3072)*Math.sin(6*phi));
 const easting=k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep2)*A**5/120)+500000;
 let northing=k0*(M+N*Math.tan(phi)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep2)*A**6/720));
 if(lat<0)northing+=10000000;
 const band='CDEFGHJKLMNPQRSTUVWXX'[Math.min(20,Math.floor((lat+80)/8))];
 const set=(zone-1)%6;
 const colLetters=['ABCDEFGH','JKLMNPQR','STUVWXYZ'][set%3];
 const col=colLetters[Math.floor(easting/100000)-1];
 const rowLetters='ABCDEFGHJKLMNPQRSTUV';
 const row=rowLetters[(Math.floor(northing/100000)+(set%2?5:0))%20];
 const e=String(Math.floor(easting%100000)).padStart(5,'0'),n=String(Math.floor(northing%100000)).padStart(5,'0');
 return zone+band+' '+col+row+' '+e+' '+n;
}

export function toDMS(lng,lat){
 const one=(v,pos,neg)=>{const h=v<0?neg:pos;let a=Math.abs(v),d=Math.floor(a),m=Math.floor((a-d)*60),s=Math.round(((a-d)*60-m)*600)/10;if(s>=60){s=0;m++;}if(m>=60){m=0;d++;}return d+'°'+String(m).padStart(2,'0')+"'"+s.toFixed(1).padStart(4,'0')+'"'+h;};
 return one(lat,'N','S')+' '+one(lng,'E','W');
}
export const coordFormats={dd:'ทศนิยม',dms:'องศา ลิปดา ฟิลิปดา',mgrs:'MGRS'};
export function formatCoord(lng,lat,fmt){if(fmt==='dms')return toDMS(lng,lat);if(fmt==='mgrs')return toMGRS(lng,lat)||'อยู่นอกพื้นที่ MGRS';return lat.toFixed(5)+', '+lng.toFixed(5);}
