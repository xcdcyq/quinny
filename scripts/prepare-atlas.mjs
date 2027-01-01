// Rebuild from Natural Earth 1:50m land GeoJSON. The static site never requests map tiles.
import {readFile,writeFile} from 'node:fs/promises';
const input=JSON.parse(await readFile(process.argv[2],'utf8'));
function simplify(poly){
  const result=[poly[0]];
  function keep(left,right){
    const [ax,ay]=poly[left],[bx,by]=poly[right];
    const dx=bx-ax,dy=by-ay;
    let best=.035**2,split=-1;
    for(let i=left+1;i<right;i++){
      const x=poly[i][0]-ax,y=poly[i][1]-ay;
      const t=Math.min(1,Math.max(0,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
      const d=(x-dx*t)**2+(y-dy*t)**2;
      if(d>best){best=d;split=i}
    }
    if(split!==-1){
      keep(left,split);result.push(poly[split]);keep(split,right);
    }
  }
  keep(0,poly.length-1);
  return result;
}
const shapes=[];
for(const {geometry} of input.features){
  const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
  for(const polygon of polygons){
    const rings=polygon.map(simplify).filter(points=>points.length>=3);
    for(const ring of rings){
      shapes.push('M'+ring.map(([lon,lat])=>Math.round(lon*100)+','+Math.round(-lat*100)).join(' ')+'Z');
    }
  }
}
await writeFile('public/atlas-land.svg','<svg xmlns="http://www.w3.org/2000/svg"><title>Made with Natural Earth · naturalearthdata.com</title><path id="land" fill-rule="evenodd" d="'+shapes.join('')+'"/></svg>\n');
