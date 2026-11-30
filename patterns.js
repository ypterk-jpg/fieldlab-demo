import {destination} from './navigation.js';
const norm=b=>((b%360)+360)%360;
export const patternTypes={
 square:{label:'ค้นหาขยายเป็นสี่เหลี่ยม (Expanding Square)',fields:['heading','spacing','legs'],end:'stop'},
 parallel:{label:'กวาดไปกลับแนวขนาน (Parallel / Creeping Line)',fields:['heading','spacing','length','legs'],end:'stop'},
 sector:{label:'ค้นหาแบบแฉกรอบจุด (Sector Search)',fields:['heading','length'],end:'stop'},
 racetrack:{label:'ลาดตระเวนวนรูปลู่วิ่ง (Racetrack / Orbit)',fields:['heading','length','spacing'],end:'loop'}
};
export function buildPattern(type,start,{heading=0,spacing=1852,length=9260,legs=8}={}){
 const pts=[start];let p=start,h=norm(heading);
 if(type==='square'){for(let i=0;i<legs;i++){const len=spacing*Math.ceil((i+1)/2);p=destination(p,h,len);pts.push(p);h=norm(h+90);}}
 else if(type==='parallel'){let dir=h;for(let i=0;i<legs;i++){p=destination(p,dir,length);pts.push(p);if(i===legs-1)break;const side=i%2===0?90:-90;p=destination(p,norm(h+90),spacing);pts.push(p);dir=norm(dir+180);void side;}}
 else if(type==='sector'){for(let i=0;i<3;i++){const b=norm(h+i*120);pts.push(destination(start,b,length),destination(start,norm(b+60),length),start);}}
 else if(type==='racetrack'){const half=spacing/2,c2=destination(start,h,length),steps=12;
  pts.push(c2);const cA=destination(c2,norm(h+90),half);for(let i=1;i<=steps;i++)pts.push(destination(cA,norm(h-90+180*i/steps),half));
  const back=destination(start,norm(h+90),spacing);const cB=destination(start,norm(h+90),half);for(let i=1;i<steps;i++)pts.push(destination(cB,norm(h+90+180*i/steps),half));void back;}
 else throw Error('ไม่รู้จักรูปแบบเส้นทาง');
 return pts.map(([x,y])=>[Math.round(x*1e7)/1e7,Math.round(y*1e7)/1e7]);
}
