import { url, type Profile } from '../site';
import type { Shelf } from './library';
import { trash } from './recovery';
import { collectionsPath, isArtwork, isEntry, notePath, type Change } from './repository';

export type Role='background'|'feature';
export type Upload={id:string; data:string};
type Tile={id:string; name:string; preview?:string; shelf?:Shelf};
const presets:Tile[]=JSON.parse(document.getElementById('backgrounds')!.dataset.presets!);
const cache=new WeakMap<Shelf,Map<string,string>>();
let main:Shelf;
let secret:Shelf|undefined;
let currentProfile:Profile;

export function configure(mainShelf:Shelf,privateShelf:Shelf|undefined,profile:Profile){
  main=mainShelf;
  secret=privateShelf;
  currentProfile=profile;
}
export function newUpload(role:Role,data:string):Upload{
  return {id:'media/'+role+'-'+crypto.randomUUID()+'.webp',data};
}
export function asChange(item:Upload):Change{
  return {path:'public/'+item.id,value:item.data.split(',')[1],binary:true};
}
export function rememberArt(shelf:Shelf,changes:Change[]){
  const map=cache.get(shelf)??new Map<string,string>();
  for(const file of changes){
    if(!isArtwork(file.path))continue;
    if(file.remove)map.delete(file.path);
    else map.set(file.path,'data:image/webp;base64,'+file.value);
  }
  cache.set(shelf,map);
}
export function shelfFor(privateMode:boolean){
  if(privateMode&&!secret)throw Error('私有仓库未连接。');
  return privateMode?secret!:main;
}
function rolePaths(role:Role,shelf:Shelf){
  const paths=Object.keys(shelf.state.files).filter(path=>isArtwork(path)&&(
    path.startsWith('public/media/'+role+'-') || role==='background'&&path==='public/media/cover.webp'
  )).sort();
  return paths.map(path=>path.slice(7));
}
function tiles(role:Role,shelf:Shelf,selected='',pending?:Upload):Tile[]{
  const omitted=currentProfile.omitted?.[role]??[];
  const images=presets.filter(item=>item.id!=='coast'&&(!omitted.includes(item.id)||item.id===selected));
  const stored=rolePaths(role,shelf).map((id,i)=>({
    id,shelf,name:(role==='background'?'背景 ':'代表图 ')+String(i+1).padStart(2,'0')
  }));
  const result:Tile[]=role==='background'
    ?[presets.find(item=>item.id==='coast')!,{id:'plain',name:'留白'},...images,...stored]
    :[{id:'',name:'无配图'},...images,...stored];
  if(pending)result.push({id:pending.id,name:'待保存',preview:pending.data});
  if(selected && isArtwork('public/'+selected)&&!result.some(t=>t.id===selected)){
    const origin=shelf.private?main:secret;
    if(origin?.state.files['public/'+selected])result.push({id:selected,name:'原代表图',shelf:origin});
  }
  return result;
}
export async function preview(tile:Tile,image:HTMLImageElement){
  const shelf=tile.shelf;
  image.dataset.art=tile.id;
  image.removeAttribute('src');
  if(tile.preview){image.src=tile.preview;return}
  if(!shelf)return;
  const path='public/'+tile.id;
  const saved=cache.get(shelf)?.get(path);
  if(saved){image.src=saved;return}
  if(!shelf.private){
    image.src=url(tile.id)+(tile.id==='media/cover.webp'?'?v='+shelf.state.files[path]:'');
    return;
  }
  try{
    const data=await shelf.source.binary!(path);
    if(shelf.state.files[path]){
      rememberArt(shelf,[{path,binary:true,value:data}]);
      if(image.dataset.art===tile.id)image.src='data:image/webp;base64,'+data;
    }
  }catch{
    if(image.dataset.art===tile.id)image.alt='无法预览，请检查私有仓库权限';
  }
}
export function showSelection(role:Role,selected:string,privateMode:boolean,pending:Upload|undefined,onChoose:(id:string)=>void){
  const container=document.getElementById(role==='background'?'backgrounds':'pictures')!;
  const list=tiles(role,shelfFor(privateMode),selected,pending);
  container.replaceChildren();
  for(const tile of list){
    const button=document.createElement('button');
    button.type='button';
    button.dataset[role==='background'?'cover':'picture']=tile.id;
    button.setAttribute('aria-pressed',String(tile.id===selected));
    if(tile.id==='plain'||!tile.id){
      const empty=document.createElement('span');empty.className='blank';button.append(empty);
    }else{
      const image=new Image();image.alt='';image.loading='lazy';
      button.append(image);void preview(tile,image);
    }
    button.append(tile.name);
    button.onclick=()=>onChoose(tile.id);
    container.append(button);
  }
  return list;
}

export function drawGallery(role:Role,shelf:Shelf,onRemove:(tile:Tile)=>void){
  const list=document.getElementById('art-list')!;
  const items=tiles(role,shelf).filter(t=>t.id&&t.id!=='plain'&&t.id!=='coast'&&(!shelf.private||t.shelf));
  document.getElementById('restore-art')!.hidden=shelf.private||!currentProfile.omitted?.[role]?.length;
  document.getElementById('art-info')!.textContent=(shelf.private?'上传到私有仓库，供仅自己可见的文章使用。':
    '本页上传的图片会公开。移除内置图片只改变候选列表，不影响已发表的内容。')+'可多选 JPG、PNG 或 WebP，每张不超过 12 MB。';
  list.replaceChildren();
  if(!items.length){
    const empty=document.createElement('p');empty.className='picture-empty';empty.textContent='还没有图片，可以从右上角添加。';
    list.append(empty);
  }
  for(const tile of items){
    const figure=document.createElement('figure');
    const image=new Image();image.alt=tile.name;image.loading='lazy';
    const label=document.createElement('figcaption');label.className='art-label';
    const info=document.createElement('small');
    const active=role==='background'&&(currentProfile.background===tile.id||
      currentProfile.background==='custom'&&currentProfile.custom.split('?')[0]===tile.id);
    info.textContent=active?'使用中':tile.shelf?'已上传':'内置';
    const remove=document.createElement('button');remove.type='button';
    remove.textContent=tile.shelf?'删除':'移除';
    remove.dataset.removeArt=tile.id;
    remove.setAttribute('aria-label',remove.textContent+tile.name);
    remove.onclick=()=>onRemove(tile);
    label.append(tile.name,info,remove);
    figure.append(image,label);list.append(figure);
    void preview(tile,image);
  }
}

export async function checkUsage(shelf:Shelf,id:string){
  if(!isArtwork('public/'+id))throw Error('不是可删除的图库文件。');
  if(!shelf.private&&currentProfile.background==='custom'&&currentProfile.custom.split('?')[0]===id)
    throw Error('首页正在使用这张背景，请先换一张或恢复灯塔并保存。');
  if(!shelf.private&&(await shelf.source.read(collectionsPath)).includes(id))
    throw Error('个人书架或旅行足迹正在使用这张图片，请先更换或移除图片。');
  for(const item of await trash(shelf)){
    if((await shelf.source.at(notePath(item.key),item.revision)).includes(id))
      throw Error('回收站中的《'+item.title+'》仍在使用这张图片，请先恢复文章或清除记录。');
  }
  const paths=Object.keys(shelf.state.files).filter(isEntry);
  // Check the current snapshot, including samples hidden from public navigation.
  for(let i=0;i<paths.length;i+=4){
    const batch=paths.slice(i,i+4);
    const match=(await Promise.all(batch.map(async path=>(await shelf.source.read(path)).includes(id)?path:null))).find(Boolean);
    if(match){
      const key=match.slice('src/content/'.length,-3);
      const title=shelf.titles.find(t=>t.key===key)?.title||key;
      throw Error('《'+title+'》仍在使用这张图片，请先更换或移除引用并保存文章。');
    }
  }
}
