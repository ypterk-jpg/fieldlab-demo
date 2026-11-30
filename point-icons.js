export const pointIcons={
 pin:{label:'หมุด location',anchor:'bottom',body:c=>'<path d="M16 2C10 2 6 6.6 6 12.2 6 20 16 30 16 30s10-10 10-17.8C26 6.6 22 2 16 2z" fill="'+c+'" stroke="#fff" stroke-width="2"/><circle cx="16" cy="12" r="4" fill="#fff"/>'},
 star:{label:'ดาว',body:c=>'<path d="M16 3l3.8 8 8.7 1-6.4 6 1.7 8.6L16 22.4 8.2 26.6 9.9 18 3.5 12l8.7-1z" fill="'+c+'" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>'},
 flag:{label:'ธง',anchor:'bottom-left',body:c=>'<path d="M7 30V3" stroke="#fff" stroke-width="3"/><path d="M7 30V3" stroke="#1c2a33" stroke-width="1.4"/><path d="M8 4h17l-4 6 4 6H8z" fill="'+c+'" stroke="#fff" stroke-width="1.6"/>'},
 target:{label:'เป้าหมาย',body:c=>'<circle cx="16" cy="16" r="12" fill="none" stroke="#fff" stroke-width="4"/><circle cx="16" cy="16" r="12" fill="none" stroke="'+c+'" stroke-width="2.4"/><circle cx="16" cy="16" r="4" fill="'+c+'" stroke="#fff" stroke-width="1.5"/><path d="M16 1v7M16 24v7M1 16h7M24 16h7" stroke="'+c+'" stroke-width="2.4"/>'},
 building:{label:'อาคาร',body:c=>'<path d="M6 29V8l10-5 10 5v21z" fill="'+c+'" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 12h4v4h-4zM18 12h4v4h-4zM10 19h4v4h-4zM18 19h4v4h-4z" fill="#fff" opacity=".9"/>'},
 camera:{label:'กล้อง / จุดถ่ายภาพ',body:c=>'<rect x="3" y="9" width="26" height="18" rx="3" fill="'+c+'" stroke="#fff" stroke-width="1.8"/><path d="M11 9l2-4h6l2 4" fill="'+c+'" stroke="#fff" stroke-width="1.8"/><circle cx="16" cy="18" r="5.5" fill="#fff"/><circle cx="16" cy="18" r="3" fill="'+c+'"/>'},
 antenna:{label:'เสาสัญญาณ',anchor:'bottom',body:c=>'<path d="M16 12L9 30M16 12l7 18M11.5 23h9" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M16 12L9 30M16 12l7 18M11.5 23h9" stroke="'+c+'" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="10" r="3" fill="'+c+'" stroke="#fff" stroke-width="1.5"/><path d="M9 4a10 10 0 0 0 0 12M23 4a10 10 0 0 1 0 12" fill="none" stroke="'+c+'" stroke-width="2.2"/>'},
 warning:{label:'เตือนภัย',body:c=>'<path d="M16 3L30 28H2z" fill="'+c+'" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M16 11v8" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="23.5" r="1.8" fill="#fff"/>'},
 dot:{label:'จุดกลม',body:c=>'<circle cx="16" cy="16" r="10" fill="'+c+'" stroke="#fff" stroke-width="2.5"/>'},
 square:{label:'สี่เหลี่ยม',body:c=>'<rect x="6" y="6" width="20" height="20" rx="2" fill="'+c+'" stroke="#fff" stroke-width="2.5"/>'}
};
export const pointIconNames=Object.keys(pointIcons);
const safe=c=>/^#[0-9a-fA-F]{6}$/.test(c)?c:'#e05d5d';
export function pointIconSvg(icon,color,size=32){const def=pointIcons[icon]||pointIcons.dot;return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 32 32" aria-hidden="true">'+def.body(safe(color))+'</svg>';}
export function pointIconAnchor(icon){const a=pointIcons[icon]?.anchor;return a==='bottom'?{x:16,y:30}:a==='bottom-left'?{x:7,y:30}:{x:16,y:16};}
