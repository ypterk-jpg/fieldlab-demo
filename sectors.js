export const sensors=['EO/IR','SAR','MPA Radar','SIGINT','ELINT','COMINT','Visual','อื่นๆ'];
export const sectorStatus={planned:'วางแผน',active:'กำลังปฏิบัติ',done:'เสร็จสิ้น',cancelled:'ยกเลิก'};
export const sectorPriority={high:'สูง',medium:'กลาง',low:'ต่ำ'};
export const defaultSector=(code='S1')=>({code,altMinFt:1000,altMaxFt:5000,task:'',target:'',sweepWidthM:1852,assetId:'',sensor:'EO/IR',start:'',end:'',priority:'medium',status:'planned',extra:{}});
const M_LAT=111320;const mLng=lat=>111320*Math.cos(lat*Math.PI/180);
export function bbox(ring){let w=180,s=90,e=-180,n=-90;for(const [x,y] of ring){w=Math.min(w,x);e=Math.max(e,x);s=Math.min(s,y);n=Math.max(n,y);}return [w,s,e,n];}
export function inside([x,y],ring){let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,yi]=ring[i],[xj,yj]=ring[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
const r7=v=>Math.round(v*1e7)/1e7;
export function divideArea(ring,rows,cols,prefix=''){
 if(!(rows>=1&&rows<=10&&cols>=1&&cols<=10))throw Error('แบ่งได้ 1–10 แถว และ 1–10 คอลัมน์');
 const [w,s,e,n]=bbox(ring),dx=(e-w)/cols,dy=(n-s)/rows,out=[];
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x0=w+c*dx,x1=x0+dx,y1=n-r*dy,y0=y1-dy,mid=[(x0+x1)/2,(y0+y1)/2];
  if(!inside(mid,ring))continue;out.push({code:prefix+String.fromCharCode(65+r)+(c+1),ring:[[x0,y1],[x1,y1],[x1,y0],[x0,y0],[x0,y1]].map(([a,b])=>[r7(a),r7(b)])});}
 return out;
}
export function sectorSearchRoute(ring,sweepWidthM){
 if(!(sweepWidthM>=50))throw Error('ความกว้างแนวตรวจการณ์ต้องอย่างน้อย 50 เมตร');
 const [w,s,e,n]=bbox(ring),lat=(s+n)/2,widthM=(e-w)*mLng(lat),heightM=(n-s)*M_LAT,alongX=widthM>=heightM;
 const across=alongX?heightM:widthM,legs=Math.max(1,Math.ceil(across/sweepWidthM));if(legs>200)throw Error('ความกว้างแนวตรวจการณ์เล็กเกินไปสำหรับเซกเตอร์นี้ (เกิน 200 ขา)');
 const step=across/legs,pts=[];
 for(let i=0;i<legs;i++){const off=step*(i+0.5);
  if(alongX){const y=n-off/M_LAT,a=[w,y],b=[e,y];pts.push(...(i%2?[b,a]:[a,b]));}
  else{const x=w+off/mLng(lat),a=[x,n],b=[x,s];pts.push(...(i%2?[b,a]:[a,b]));}}
 return pts.map(([a,b])=>[r7(a),r7(b)]);
}
export const altLabel=sec=>sec?(sec.altMinFt??0).toLocaleString('en-US')+'–'+(sec.altMaxFt??0).toLocaleString('en-US')+' ft':'';
