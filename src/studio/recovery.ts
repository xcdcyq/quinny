import { parse } from 'yaml';
import { isEntry, isTrash, notePath, type Change } from './repository';
import type { Shelf, Document } from './library';

export type Deleted={key:string;title:string;date:string;revision:string;marker:string;shelf:Shelf};
export function describe(key:string,raw:string){
  const match=raw.match(/^\uFEFF?---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if(!match)throw Error('无法识别文章的元数据。');
  const meta=parse(match[1],{maxAliasCount:10});
  if(!meta?.title||!meta.date||meta.draft)throw Error('版本缺少标题、日期或处于草稿状态。');
  return {title:{key,title:String(meta.title),day:String(meta.date),category:String(meta.category||''),sample:!!meta.sample},
    body:match[2].trim()||String(meta.description||'')};
}

export async function recycle({shelf,key}:Document){
  const path=notePath(key);
  if(!isEntry(path)||!shelf.state.files[path])throw Error('原文已变更，请重新登录核对。');
  const {title}=describe(key,await shelf.source.read(path));
  const marker='.quinny/trash/'+crypto.randomUUID()+'.json';
  const value=JSON.stringify({key,title:title.title,date:new Date().toISOString(),revision:shelf.state.revision});
  shelf.state=await shelf.source.save([{path,remove:true},{path:marker,value}],'Move '+key+' to trash');
  shelf.titles=shelf.titles.filter(t=>t.key!==key);
}

export async function trash(shelf:Shelf):Promise<Deleted[]>{
  const items:Deleted[]=[];
  for(const marker of Object.keys(shelf.state.files).filter(isTrash)){
    const record=JSON.parse(await shelf.source.read(marker));
    if(!isEntry(notePath(record.key))||typeof record.revision!=='string')throw Error('回收站记录无效。');
    items.push({...record,marker,shelf});
  }
  return items;
}

export async function purge({shelf,marker}:Deleted){
  if(!isTrash(marker))throw Error('回收站记录无效。');
  shelf.state=await shelf.source.save([{path:marker,remove:true}],'Forget trash entry');
}

// Read the original bytes from this same repository. Restoring creates a new commit.
export async function restore(shelf:Shelf,key:string,raw:string,marker?:string){
  const path=notePath(key);
  if(!isEntry(path))throw Error('文章路径无效。');
  if(marker&&(!isTrash(marker)||shelf.state.files[path]))throw Error('已有同名文章，未覆盖。请先处理同名文章。');
  const {title}=describe(key,raw);
  const changes:Change[]=[{path,value:raw}];
  if(marker)changes.push({path:marker,remove:true});
  shelf.state=await shelf.source.save(changes,'Restore '+key);
  shelf.titles=shelf.titles.filter(t=>t.key!==key);
  shelf.titles.push(title);
}
