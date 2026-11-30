export const R=6371008.8,units={m:{label:'เมตร',factor:1},km:{label:'กิโลเมตร',factor:1000},nm:{label:'ไมล์ทะเล',factor:1852},mi:{label:'ไมล์',factor:1609.344},ft:{label:'ฟุต',factor:.3048},yd:{label:'หลา',factor:.9144}};
const rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI,wrap=x=>((x+180)%360+360)%360-180;
export function distance(a,b){const dlat=rad(b[1]-a[1]),dlon=rad(b[0]-a[0]),h=Math.sin(dlat/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(dlon/2)**2;return 2*R*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));}
export function length(cs){return cs.slice(1).reduce((sum,c,i)=>sum+distance(cs[i],c),0);}
export function bearing(a,b){const l=rad(b[0]-a[0]),p=rad(a[1]),q=rad(b[1]);return (deg(Math.atan2(Math.sin(l)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(l)))+360)%360;}
export function destination(c,b,m){const p=rad(c[1]),l=rad(c[0]),t=rad(b),d=m/R,q=Math.asin(Math.sin(p)*Math.cos(d)+Math.cos(p)*Math.sin(d)*Math.cos(t));return [wrap(deg(l+Math.atan2(Math.sin(t)*Math.sin(d)*Math.cos(p),Math.cos(d)-Math.sin(p)*Math.sin(q)))),deg(q)];}
export function circle(center,radiusM){const ring=Array.from({length:96},(_,i)=>destination(center,i*360/96,radiusM));ring.push([...ring[0]]);return {type:'Polygon',coordinates:[ring]};}
export function formatDistance(m,unit='nm'){const u=units[unit]||units.nm;return (m/u.factor).toLocaleString('th-TH',{maximumFractionDigits:3})+' '+u.label;}
export function simTime(sim,now=Date.now()){if(!sim)return 0;return sim.elapsed+(sim.running?Math.max(0,now-sim.anchor)/1000*sim.rate:0);}
export function rhumb(c,course,metres){const p=rad(c[1]),theta=rad(course),d=metres/R;let dp=d*Math.cos(theta),q=p+dp;let fraction=1;if(Math.abs(q)>rad(85)){fraction=(Math.sign(q)*rad(85)-p)/dp;q=Math.sign(q)*rad(85);dp=q-p;}const dpsi=Math.log(Math.tan(q/2+Math.PI/4)/Math.tan(p/2+Math.PI/4));const k=Math.abs(dpsi)>1e-12?dp/dpsi:Math.cos(p);return [wrap(c[0]+deg(d*fraction*Math.sin(theta)/k)),deg(q)];}
export const movers=['vessel','aircraft'];
export const routeEndModes={stop:'หยุดที่จุดสุดท้าย',loop:'วนกลับไปจุดเริ่ม',bounce:'ย้อนกลับไปกลับมา'};
export function routeLegs(route){const w=route.waypoints,legs=[];for(let i=1;i<w.length;i++)legs.push([w[i-1],w[i]]);if(route.endMode==='loop'&&w.length>2)legs.push([w.at(-1),w[0]]);return legs.map(([a,b])=>({a,b,len:distance(a,b),course:bearing(a,b)}));}
export function routeLength(route){return routeLegs(route).reduce((s,l)=>s+l.len,0);}
export function routeState(route,travelled){
 const legs=routeLegs(route),total=legs.reduce((s,l)=>s+l.len,0),w=route.waypoints;
 if(!legs.length||total<=0)return {coord:w[0],course:0,leg:0,toNext:0,remaining:0,done:true,total,reverse:false};
 let d=Math.max(0,travelled),reverse=false,done=false;
 if(route.endMode==='loop')d=d%total;
 else if(route.endMode==='bounce'){const k=d%(2*total);if(k>total){reverse=true;d=2*total-k;}else d=k;}
 else if(d>=total){d=total;done=true;}
 let acc=0;for(let i=0;i<legs.length;i++){const l=legs[i];if(d<=acc+l.len||i===legs.length-1){const into=Math.min(l.len,d-acc),coord=into<=0?l.a:into>=l.len?l.b:destination(l.a,bearing(l.a,l.b),into);
  const course=reverse?(bearing(l.b,l.a)):(done?l.course:bearing(coord,l.b)||l.course);
  const toNext=reverse?into:l.len-into,remaining=route.endMode==='stop'?total-d:null;
  return {coord,course:Number.isFinite(course)?course:l.course,leg:i,next:reverse?i:i+1,toNext,remaining,done,total,reverse,travelled:d};}acc+=l.len;}
}
export function travelled(m,seconds){return (m.route?.offsetM||0)+m.speedKnots*1852/3600*Math.max(0,seconds-m.epoch);}
export function position(f,seconds){const m=f.properties.motion;if(!m)return f.geometry.coordinates;if(m.route)return routeState(m.route,travelled(m,seconds)).coord;return rhumb(f.geometry.coordinates,m.course,m.speedKnots*1852/3600*Math.max(0,seconds-m.epoch));}
export function atTime(f,seconds){const m=f.properties.motion;if(!m)return f;if(m.route){const st=routeState(m.route,travelled(m,seconds));return {...f,geometry:{type:'Point',coordinates:st.coord},properties:{...f.properties,motion:{...m,course:st.done?m.course:Math.round(st.course*1000)/1000}}};}return {...f,geometry:{type:'Point',coordinates:position(f,seconds)}};}

export const vectorDurations=[6,15,30,60,360,720,1440];
export const vectorLabel=m=>m<60?m+' นาที':m/60+' ชั่วโมง';
export function courseVector(start,course,speedKnots,minutes){
 const metres=speedKnots*1852*minutes/60,steps=Math.max(1,Math.ceil(metres/50000)),lines=[[start]];let prev=start;
 for(let i=1;i<=steps;i++){const point=rhumb(start,course,metres*i/steps);if(Math.abs(point[0]-prev[0])>180){const adjusted=point[0]+(point[0]<prev[0]?360:-360),edge=adjusted>prev[0]?180:-180,t=(edge-prev[0])/(adjusted-prev[0]);const y=c=>Math.log(Math.tan(Math.PI/4+rad(c[1])/2)),lat=deg(2*Math.atan(Math.exp(y(prev)+(y(point)-y(prev))*t))-Math.PI/2);lines.at(-1).push([edge,lat]);lines.push([[-edge,lat],point]);}else lines.at(-1).push(point);prev=point;}
 return {type:'MultiLineString',coordinates:lines};
}
