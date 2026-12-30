import { parse } from 'yaml';
import { rememberArt } from './artwork';
import { isEntry, notePath, type Change, type Repository, type Snapshot } from './repository';
import type { Title } from './forms';

export type Shelf = { source:Repository; state:Snapshot; titles:Title[]; private:boolean };
export type Document = { shelf:Shelf; key:string; title:string };

export function documents(shelf:Shelf){
  return Object.keys(shelf.state.files).filter(isEntry).map(path=>{
    const key=path.slice('src/content/'.length,-3);
    const info=shelf.titles.find(t=>t.key===key)??{key,title:key,day:'',sample:false,category:undefined};
    return {...info,shelf};
  });
}

// Private metadata stays in the tab. Never add it to the generated public catalog.
export async function loadPrivate(source:Repository):Promise<Shelf>{
  const state=await source.open();
  const shelf:Shelf={source,state,titles:[],private:true};
  for(const {key} of documents(shelf)){
    const raw=await source.read(notePath(key));
    const header=/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
    if(!header)continue;
    try{
      const data=parse(header[1],{maxAliasCount:10});
      shelf.titles.push({key,title:String(data.title||key),day:String(data.date||''),category:String(data.category||''),sample:!!data.sample});
    }catch{ /* Keep the filename visible for malformed entries. */ }
  }
  return shelf;
}

function media(raw:string){
  return [...new Set(Array.from(raw.matchAll(/\bmedia\/(?:(?:inline|feature)-[a-f0-9-]{36}\.webp|paper-[a-f0-9-]{36}\.pdf)\b/g),match=>'public/'+match[0]))];
}
export async function previews(shelf:Shelf, raw:string){
  const images=new Map<string,string>();
  if(shelf.private && shelf.source.binary){
    for(const path of media(raw)){
      if(path.endsWith('.webp') && shelf.state.files[path]){
        images.set(path.slice(6),'data:image/webp;base64,'+await shelf.source.binary(path));
      }
    }
  }
  return images;
}
export async function removeDocument({shelf,key}:Document){
  const path=notePath(key);
  if(!isEntry(path)||!shelf.state.files[path])throw Error('未找到原文，请刷新文章列表。');
  shelf.state=await shelf.source.save([{path,remove:true}],'Remove '+key);
  shelf.titles=shelf.titles.filter(t=>t.key!==key);
}

export async function storeDocument(target:Shelf, original:Document|null, title:Title, raw:string, uploads:Change[]){
  const path=notePath(title.key);
  const moving=original && original.shelf!==target;
  if((!original||moving)&&target.state.files[path])throw Error('目标仓库中已有同名文章，未覆盖。');
  const changes:Change[]=[{path,value:raw},...uploads];
  if(moving){
    const from=original.shelf;
    for(const file of media(raw)){
      if(uploads.some(c=>c.path===file))continue;
      const sha=from.state.files[file];
      if(target.state.files[file]){
        if(sha&&sha!==target.state.files[file])throw Error('目标仓库有同名附件，无法安全转移。');
        continue;
      }
      if(!sha||!from.source.binary)throw Error('附件缺失，请重新插入图片或上传 PDF。');
      changes.push({path:file,value:await from.source.binary(file),binary:true});
    }
  }
  target.state=await target.source.save(changes,(original?'Update ':'Create ')+title.key);
  rememberArt(target,changes);
  target.titles=target.titles.filter(t=>t.key!==title.key);
  target.titles.push(title);
  // GitHub cannot commit across repositories atomically. Always create the destination first.
  if(moving){
    try{await removeDocument(original)}
    catch{
      return target.private
        ?'私有副本已保存，但公开版下架未确认。请刷新并核对公开版，必要时单独删除。'
        :'公开版已提交，但私有副本移除未确认。请刷新后核对。';
    }
  }
}
