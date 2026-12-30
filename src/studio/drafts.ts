import { captureEditor, text } from './forms';
import { notePath } from './repository';
import type { Document } from './library';

export type Draft={
  id:string; key:string; secret:boolean; originalPrivate:boolean; base:string;
  title:string; date:string; editor:ReturnType<typeof captureEditor>;
};

let connection:Promise<IDBDatabase>|undefined;
function database(){
  if(!connection)connection=new Promise((resolve,reject)=>{
    const open=indexedDB.open('quinny.studio.drafts.v1',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('drafts',{keyPath:'id'});
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>{connection=undefined;reject(open.error)};
  });
  return connection;
}
async function transaction<T>(mode:IDBTransactionMode,call:(store:IDBObjectStore)=>IDBRequest<T>){
  const db=await database();
  return new Promise<T>((resolve,reject)=>{
    const tx=db.transaction('drafts',mode);
    const request=call(tx.objectStore('drafts'));
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error);
  });
}
export async function drafts(){
  const rows:Draft[]=await transaction('readonly',s=>s.getAll());
  return rows.sort((a,b)=>b.date.localeCompare(a.date));
}
export function erase(id:string){return transaction('readwrite',s=>s.delete(id))}
let id='',timer=0,sequence=0;
let active:Document|null=null;
let waiting=false;
let writing=Promise.resolve(true);
export function begin(current:Document|null,draft?:Draft){
  clearTimeout(timer);
  waiting=false;
  writing=Promise.resolve(true);
  active=current;
  id=draft?.id??crypto.randomUUID();
  sequence++;
  text('draft-state',draft?'已载入本机草稿':'自动保存到本机');
}
export function schedule(){
  waiting=true;
  text('draft-state','正在保存草稿…');
  clearTimeout(timer);
  timer=window.setTimeout(flush,450);
}
export function flush(){
  if(!waiting)return writing;
  clearTimeout(timer);
  waiting=false;
  const editor=captureEditor();
  const seq=++sequence;
  const row:Draft={id,key:active?.key||'',originalPrivate:!!active?.shelf.private,
    secret:!!active?.shelf.private||editor.fields.visibility==='private',
    base:active?.shelf.state.files[notePath(active.key)]??'',title:editor.fields.title||'未命名文章',
    date:new Date().toISOString(),editor};
  writing=transaction('readwrite',s=>s.put(row)).then(()=>{
    if(seq===sequence&&!waiting)text('draft-state','本机已保存 · '+new Date(row.date).toLocaleTimeString('zh-CN',{hour12:false}));
    return true;
  }).catch(()=>{
    if(seq===sequence)text('draft-state','草稿保存失败，请下载文稿并保留附件');
    return false;
  });
  return writing;
}
export async function finish(){
  clearTimeout(timer);
  waiting=false;sequence++;
  await writing;
  try{await erase(id)}catch{text('draft-state','无法清除旧草稿')}
  active=null;
}
