import type { Photo } from '../site';
import type { Shelf } from './library';
import { action, sortable } from './image-tools';
import { el, input, text } from './forms';
import { preview } from './artwork';

export function caption(photo:Photo,photos:Photo[]){
  const panel=el<HTMLDialogElement>('caption');
  const albums=new Set(photos.map(p=>p.album));
  el('album-names').replaceChildren(...Array.from(albums,name=>new Option(name,name)));
  input('photo-name').value=photo.title;
  input('photo-album').value=photo.album;
  input('photo-alt').value=photo.alt;
  input('photo-day').value=photo.day??'';
  panel.returnValue='';
  panel.showModal();
  return new Promise<Photo|null>(resolve=>{
    panel.onclose=()=>resolve(panel.returnValue==='yes'?{...photo,title:input('photo-name').value.trim(),
      album:input('photo-album').value.trim(),day:input('photo-day').value||undefined,alt:input('photo-alt').value.trim()}:null);
  });
}
export function gallery(shelf:Shelf,photos:Photo[],save:(next:Photo[],label:string,remove?:Photo)=>void){
  el('restore-art').hidden=true;
  text('art-info','这里管理单独上传的摄影作品，可拖动排序。支持多选，单张不超过 12 MB。公开「摄影手记」的图片自动收录，需在原文中编辑。');
  const list=el('art-list');
  list.replaceChildren();
  if(!photos.length){
    const empty=document.createElement('p');
    empty.className='picture-empty';empty.textContent='还没有单独上传的作品。可点「添加图片」上传，手记中的照片无需重复上传。';
    list.append(empty);
  }
  function move(from:number,to:number){
    const next=photos.slice();
    next.splice(to,0,next.splice(from,1)[0]);
    save(next,'摄影作品排序');
  }
  photos.forEach((photo,i)=>{
    const row=document.createElement('figure'),label=document.createElement('figcaption');
    row.className='photograph';label.className='art-label';
    const title=document.createElement('strong'),image=new Image();
    title.textContent=photo.title+' · '+photo.album;
    label.append(title);
    image.alt=photo.alt||photo.title;image.draggable=false;image.loading='lazy';
    void preview({shelf,id:photo.id,name:photo.title},image);
    sortable(row,label,i,photos.length,move);
    label.append(action('编辑',async()=>{
      const item=await caption(photo,photos);
      if(item)save(photos.map(p=>p===photo?item:p),'作品信息');
    }),action('删除',()=>save(photos.filter(p=>p!==photo),'删除摄影作品',photo)));
    row.append(image,label);
    list.append(row);
  });
}
