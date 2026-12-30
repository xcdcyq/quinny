import { url } from '../site';

export type Position={path:string;ratio:number;section:string;offset:number;time:number};
const key='quinny.reading.v1:'+url();
export function positions():Position[]{
  try{
    const items:Position[]=JSON.parse(localStorage.getItem(key)||'[]');
    return items.filter(v=>typeof v.path==='string'&&Number.isFinite(v.ratio)&&v.ratio>0&&v.ratio<1&&
      typeof v.section==='string'&&Number.isFinite(v.offset)&&v.offset>=0&&v.offset<=1);
  }catch{return []}
}
export function savePosition(value:Position){
  const list=positions().filter(v=>v.path!==value.path);
  if(value.ratio>0&&value.ratio<.995)list.unshift(value);
  try{localStorage.setItem(key,JSON.stringify(list.slice(0,40)))}catch{/* Reading works without storage. */}
}
