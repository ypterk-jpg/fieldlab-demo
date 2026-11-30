export const affiliations=[['F','ฝ่ายเรา'],['H','ฝ่ายตรงข้าม'],['N','เป็นกลาง'],['U','ไม่ทราบฝ่าย']];
export const dimensions=[
 {id:'unit',label:'หน่วยภาคพื้น',dim:'G',types:[['U','หน่วยทั่วไป'],['UCI','ทหารราบ'],['UCIZ','ทหารราบยานยนต์'],['UCA','ยานเกราะ'],['UCR','ลาดตระเวน'],['UCF','ปืนใหญ่สนาม'],['UCFM','ปืนครก'],['UCD','ต่อสู้อากาศยาน'],['UCE','ทหารช่าง'],['UCV','การบินทหารบก'],['UUM','ข่าวกรองทางทหาร'],['UUS','ทหารสื่อสาร'],['UULM','สารวัตรทหาร'],['USM','ทหารเสนารักษ์']]},
 {id:'equip',label:'ยุทโธปกรณ์ / ที่ตั้ง',dim:'G',types:[['I','ที่ตั้ง / สิ่งอำนวยความสะดวก'],['E','ยุทโธปกรณ์ทั่วไป'],['ES','เครื่องตรวจจับ'],['ESR','เรดาร์'],['EWM','เครื่องยิงจรวด/อาวุธนำวิถี'],['EVAT','รถถัง']]},
 {id:'sea',label:'ผิวน้ำ',dim:'S',types:[['','ที่หมายผิวน้ำ'],['CL','เรือรบ'],['CLCV','เรือบรรทุกเครื่องบิน'],['CLDD','เรือพิฆาต'],['CLFF','เรือฟริเกต'],['CP','เรือตรวจการณ์'],['CA','เรือยกพลขึ้นบก'],['CM','เรือทุ่นระเบิด'],['XM','เรือพาณิชย์'],['XMC','เรือสินค้า'],['XF','เรือประมง']]},
 {id:'sub',label:'ใต้น้ำ',dim:'U',types:[['','ที่หมายใต้น้ำ'],['S','เรือดำน้ำ'],['WM','ทุ่นระเบิดใต้น้ำ']]},
 {id:'air',label:'อากาศ',dim:'A',types:[['','อากาศยาน'],['MF','อากาศยานทหาร (ปีกตรึง)'],['MFF','เครื่องบินขับไล่'],['MFB','เครื่องบินทิ้งระเบิด'],['MFR','เครื่องบินลาดตระเวน'],['MFQ','อากาศยานไร้คนขับ'],['MH','เฮลิคอปเตอร์'],['CF','อากาศยานพลเรือน']]}
];
export const sidcFor=(aff,dim,fn)=>('S'+aff+dim+'P'+fn).padEnd(15,'-');
export function describe(code){
 if(!/^[A-Z*-]{15}$/.test(code||''))return '';
 const aff=affiliations.find(a=>a[0]===code[1]);
 for(const d of dimensions){if(d.dim!==code[2])continue;const fn=code.slice(4,10).replace(/-+$/,'');const t=d.types.find(t=>t[0]===fn);if(t)return t[1]+(aff?' · '+aff[1]:'');}
 return aff?aff[1]:'';
}
export function createSymbolPicker(root,{onPick,svg}){
 let aff='F',dimId=null;
 function tile(code,label,action){const b=document.createElement('button');b.type='button';b.className='sym-tile';b.innerHTML='<span class="sym-img">'+svg(code)+'</span><span class="sym-label"></span>';b.querySelector('.sym-label').textContent=label;b.onclick=action;return b;}
 function head(step,title,back){const h=document.createElement('div');h.className='sym-head';h.innerHTML='<span class="sym-step">ขั้นที่ '+step+'/3</span><b></b>';h.querySelector('b').textContent=title;if(back){const x=document.createElement('button');x.type='button';x.textContent='← ย้อนกลับ';x.onclick=back;h.append(x);}return h;}
 function grid(items){const g=document.createElement('div');g.className='sym-grid';g.append(...items);return g;}
 function stepAffiliation(){root.replaceChildren(head(1,'เลือกฝ่าย'),grid(affiliations.map(([a,label])=>tile(sidcFor(a,'G','U'),label,()=>{aff=a;stepDimension();}))));}
 function stepDimension(){root.replaceChildren(head(2,'เลือกมิติ',stepAffiliation),grid(dimensions.map(d=>tile(sidcFor(aff,d.dim,d.types[0][0]),d.label,()=>{dimId=d.id;stepType();}))));}
 function stepType(){const d=dimensions.find(x=>x.id===dimId);root.replaceChildren(head(3,'เลือกชนิด · '+d.label,stepDimension),grid(d.types.map(([fn,label])=>tile(sidcFor(aff,d.dim,fn),label,()=>{const code=sidcFor(aff,d.dim,fn);onPick(code);showChosen(code);}))));}
 function showChosen(code){const box=document.createElement('div');box.className='sym-chosen';box.innerHTML='<span class="sym-img">'+svg(code)+'</span><span><small>เลือกแล้ว</small><br><b></b></span>';box.querySelector('b').textContent=describe(code)||code;const b=document.createElement('button');b.type='button';b.textContent='เปลี่ยนสัญลักษณ์';b.onclick=()=>{aff=code[1]&&'FHNU'.includes(code[1])?code[1]:'F';stepAffiliation();};box.append(b);root.replaceChildren(box);}
 return {start:stepAffiliation,show:code=>{if(code)showChosen(code);else stepAffiliation();}};
}
