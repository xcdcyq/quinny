import data from '../personal.json';
import { date, href, notes } from './content';

export interface Item {
  id:string; title:string; credit:string; caption?:string; image?:string; refs:string[];
}
export interface Book extends Item { status:string; genre:string; pattern?:number; color?:string; chapters?:Record<string,string> }
export interface Place extends Item { when:string; lat:number; lng:number }
export type Annual={keywords:string[];letter:string};
export type Personal={books:Book[];places:Place[];annual?:Record<string,Annual>};
export const personal:Personal=data;

export async function readingLinks(){
  const active=(await notes()).filter(n=>!n.data.sample);
  const index=new Map(active.map(n=>[n.collection+'/'+n.id,{title:n.data.title,href:href(n),date:date(n),key:n.collection+'/'+n.id}]));
  return (item:Item)=>item.refs.flatMap(key=>index.has(key)?[index.get(key)!]:[]);
}
