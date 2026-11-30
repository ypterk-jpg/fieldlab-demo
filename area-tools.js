import {esc} from './geo.js';
const statuses={ready:'พร้อมใช้ตามเงื่อนไข',check:'ต้องตรวจสอบก่อนใช้',unavailable:'ใช้ไม่ได้'};
export function createEquipmentEditor(container){
 const row=t=>{
 const div=document.createElement('div');div.className='equipment-row';
 div.innerHTML='<label>เครื่องมือ<input data-field="name" list="equipmentCatalog" maxlength="120" required value="'+esc(t.name||'')+'"></label><label>สถานะในพื้นที่นี้<select data-field="status">'+Object.entries(statuses).map(([v,n])=>'<option value="'+v+'"'+((t.status||'check')===v?' selected':'')+'>'+n+'</option>').join('')+'</select></label><label>วัตถุประสงค์ในการรวบรวม<textarea data-field="purpose" maxlength="1000" rows="2">'+esc(t.purpose||'')+'</textarea></label><label>เงื่อนไข / ข้อจำกัด / ผู้ประเมิน<textarea data-field="conditions" maxlength="1500" rows="2">'+esc(t.conditions||'')+'</textarea></label><button type="button" class="danger">นำเครื่องมือนี้ออก</button>';
 div.querySelector('button').onclick=()=>div.remove();container.append(div);
 };
 return {load(tools){container.replaceChildren();(tools||[]).forEach(row);},add(){if(container.children.length>=20)throw Error('ระบุได้ไม่เกิน 20 เครื่องมือต่อพื้นที่');row({});},read(){return [...container.children].map(r=>Object.fromEntries([...r.querySelectorAll('[data-field]')].map(el=>[el.dataset.field,el.value.trim()])));}};
}
export function equipmentText(feature){return (feature.properties.collectionTools||[]).map(t=>t.name+' — '+statuses[t.status]+'\nวัตถุประสงค์: '+(t.purpose||'ยังไม่ระบุ')+'\nเงื่อนไข: '+(t.conditions||'ยังไม่ระบุ')).join('\n\n');}
