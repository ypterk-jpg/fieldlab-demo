export function thumbUrl(base,[lng,lat],z=13){const n=2**z,x=Math.floor((lng+180)/360*n),r=lat*Math.PI/180,y=Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n);
 if(base==='esri'||base==='esrihybrid')return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+z+'/'+y+'/'+x;
 if(base==='topo')return 'https://a.tile.opentopomap.org/'+Math.min(z,17)+'/'+x+'/'+y+'.png';
 if(base==='eox2025'||base==='eox2016'){const zz=Math.min(z,13),m=2**zz,xx=Math.floor((lng+180)/360*m),yy=Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*m);return 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless'+(base==='eox2016'?'':'-2025')+'_3857/default/g/'+zz+'/'+yy+'/'+xx+'.jpg';}
 return '';}
