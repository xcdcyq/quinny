export const patterns=['潮汐','花章','弦线','远山'];
export const cloths=[
  ['松石','#225456'],['朱砂','#8d3931'],['麦纸','#dfd2b7'],['紫檀','#453439'],
  ['黛蓝','#40526a'],['苍苔','#576541'],['藕荷','#cfacb1'],['墨黑','#242c30']
];
export function ink(color:string){
  const rgb=[1,3,5].map(i=>{
    const n=parseInt(color.slice(i,i+2),16)/255;
    return n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4);
  });
  const light=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  if(light<.145)return '#fff0cf';
  return light<.18?'#ffffff':'#09130f';
}
