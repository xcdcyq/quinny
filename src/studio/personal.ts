import {atlas} from '../lib/atlas';
import {ink,cloths} from '../lib/covers';
import type {Book,Place,Personal} from '../lib/personal';
import {url} from '../site';
import {button,compress,el,form,input,text} from './forms';
import {action} from './image-tools';
import {asChange,preview,rememberArt,type Upload} from './artwork';
import {documents,type Shelf} from './library';
import {collectionsPath,type Change} from './repository';

type Entry=Book|Place;
type Group='books'|'places';
export type Selection={chapters?:Record<string,string>;books:string[];places:string[];added:Personal;uploads:Upload[]};
interface Desk {
  current:()=>Shelf;
  confirmSave:(label:string,details?:string[])=>Promise<boolean>;
  ask:(title:string,copy:string,ok:string)=>Promise<boolean>;
  pending:(label:string,task:()=>Promise<void>)=>Promise<void>;
  saved:(path:string)=>void;
  notice:(message?:string,error?:boolean)=>void;
  recordRow:(title:string,info:string,actions:[string,()=>void][],target:string)=>void;
}
const groups:Group[]=['books','places'];
const page=(g:Group)=>g==='books'?'bookshelf/':'travel/';
const value=(id:string)=>input('item-'+id).value.trim();
const changes=(data:Personal,uploads:Upload[]):Change[]=>[
  {path:collectionsPath,value:JSON.stringify(data,null,2)+'\n'},...uploads.map(asChange)
];
function replace(data:Personal,group:Group,id:string,entry?:Entry):Personal{
  const rows:Entry[]=data[group].slice();
  const index=rows.findIndex(b=>b.id===id);
  if(index<0&&entry)rows.unshift(entry);
  else if(index>=0)rows.splice(index,1,...(entry?[entry]:[]));
  return {...data,[group]:rows};
}

export function bindPersonal(desk:Desk){
  const panel=el<HTMLDialogElement>('personal-dialog');
  const editor=form('personal-editor');
  const art=el<HTMLImageElement>('item-image');
  const save=button('personal-save');
  const bookFields=el<HTMLFieldSetElement>('book-fields');
  const locationFields=el<HTMLFieldSetElement>('place-fields');
  const kindButtons=document.querySelectorAll<HTMLButtonElement>('[data-collection]');
  const patterns=document.querySelectorAll<HTMLButtonElement>('[data-pattern]');
  const colors=document.querySelectorAll<HTMLButtonElement>('[data-color]');
  let data:Personal,group:Group='books',editing:Entry|undefined;
  let chapters:Record<string,string>={},refs:Set<string>,image='',upload:Upload|undefined,pattern=0;
  let map:ReturnType<typeof atlas>;
  let attached=false,selection:Selection;
  const incoming=location.hash.match(/^#new-place(?:=(-?[\d.]+),(-?[\d.]+))?$/);
  if(incoming)history.replaceState(null,'',location.pathname+location.search);

  const annual=el<HTMLDialogElement>('annual-panel');
  const yearInput=input('annual-year');
  const readYear=()=>{
    const entry=data.annual?.[yearInput.value];
    input('annual-words').value=entry?.keywords.join('，')??'';
    input('annual-letter').value=entry?.letter??'';
    text('annual-error','');
  };
  button('edit-annual').onclick=()=>{
    const years=new Set([String(new Date().getFullYear()),...documents(desk.current()).filter(d=>!d.sample).map(d=>d.day.slice(0,4)),
      ...data.places.map(p=>p.when.slice(0,4)),...Object.keys(data.annual??{})]);
    el('annual-years').replaceChildren(...[...years].filter(Boolean).sort().reverse().map(y=>new Option(y,y)));
    yearInput.value=String(new Date().getFullYear());readYear();annual.showModal();
  };
  yearInput.oninput=readYear;
  button('annual-cancel').onclick=()=>annual.close();
  annual.oncancel=e=>{if(form('annual-form').inert)e.preventDefault()};
  form('annual-form').onsubmit=async e=>{
    e.preventDefault();
    const y=yearInput.value,letter=input('annual-letter').value.trim();
    const keywords=[...new Set(input('annual-words').value.split(/[,，、]/).map(w=>w.trim()).filter(Boolean))];
    const next={...data,annual:{...data.annual}};
    if(letter||keywords.length)next.annual[y]={keywords,letter};else delete next.annual[y];
    if(!await desk.confirmSave(y+' 年的寄语与关键词'))return;
    await desk.pending('正在保存年度回顾…',async()=>{
      const shelf=desk.current();
      form('annual-form').inert=true;
      try{
        shelf.state=await shelf.source.save(changes(next,[]),'Edit year in review '+y);
        data=next;annual.close();desk.saved('archive/');
      }catch(err){text('annual-error',err instanceof Error?err.message:'保存失败');throw err}
      finally{form('annual-form').inert=false}
    });
  };

  function list(){
    const isBook=group==='books';
    text('personal-heading',isBook?'个人书架':'旅行足迹');
    text('personal-add',isBook?'添加书籍':'添加地点');
    el<HTMLAnchorElement>('personal-link').href=url(page(group));
    for(const b of kindButtons)b.setAttribute('aria-pressed',String(b.dataset.collection===group));
    const target='personal-list';
    el(target).replaceChildren();
    const keys=new Set(documents(desk.current()).filter(d=>!d.key.startsWith('literature/')&&!d.sample).map(d=>d.key));
    for(const item of data[group]){
      const info='status' in item?[item.credit,item.genre,item.status]:[item.credit,item.when,item.lat+'°, '+item.lng+'°'];
      info.push(item.refs.filter(key=>keys.has(key)).length+' 篇文章');
      desk.recordRow(item.title,info.filter(Boolean).join(' · '),[
        ['编辑',()=>edit(group,item)],['删除',()=>void remove(item)]
      ],target);
    }
    if(!data[group].length)text(target,isBook?'书架还是空的。':'还没有地点。');
  }
  function references(){
    const query=value('query').toLowerCase();
    const rows=documents(desk.current()).filter(d=>!d.key.startsWith('literature/')&&!d.sample&&(d.title+d.key).toLowerCase().includes(query));
    rows.sort((a,b)=>Number(refs.has(b.key))-Number(refs.has(a.key))||b.day.localeCompare(a.day));
    const box=el('item-refs');
    box.replaceChildren();
    for(const d of rows){
      const label=document.createElement('label'),check=document.createElement('input');
      check.type='checkbox';check.value=d.key;check.checked=refs.has(d.key);
      check.onchange=()=>check.checked?refs.add(d.key):refs.delete(d.key);
      label.append(check,[d.day,d.title].filter(Boolean).join('　'));
      box.append(label);
      if(group==='books'){
        const chapter=document.createElement('input');
        chapter.type='text';chapter.maxLength=64;chapter.hidden=!check.checked;
        chapter.placeholder='章节（选填），例如 第 5 章';
        chapter.setAttribute('aria-label',d.title+' 所属章节');
        chapter.value=chapters[d.key]??'';
        chapter.oninput=()=>{chapters[d.key]=chapter.value.trim()};
        check.addEventListener('change',()=>{chapter.hidden=!check.checked});
        box.append(chapter);
      }
    }
    if(!rows.length)box.textContent='没有匹配的公开文章。';
    box.scrollTop=0;
  }
  function jackets(){
    const color=value('color'),title=value('name')||'书名';
    const serial=editing?data.books.findIndex(b=>b.id===editing!.id)+1:1;
    for(const b of patterns){
      b.setAttribute('aria-pressed',String(Number(b.dataset.pattern)===pattern));
      const cover=b.querySelector<HTMLElement>('.volume-cover')!;
      cover.style.setProperty('--cloth',color);cover.style.setProperty('--printing',ink(color));
      cover.classList.toggle('long-title',title.length>14);
      cover.classList.toggle('english',/^[a-z]/i.test(title));
      cover.querySelector('.edition')!.textContent=value('genre')||'类别';
      cover.querySelector('.jacket-title')!.textContent=title;
      cover.querySelector('.folio')!.textContent='Nº '+String(Math.max(1,serial)).padStart(2,'0');
    }
    for(const b of colors)b.setAttribute('aria-pressed',String(b.dataset.color===color));
  }
  function picture(){
    art.hidden=button('item-clear').hidden=!image;
    if(image)void preview({id:image,name:'',shelf:desk.current(),preview:upload?.data},art);
    else art.removeAttribute('src');
  }
  function locate(centre=true){
    const lat=input('item-lat').valueAsNumber,lng=input('item-lng').valueAsNumber;
    if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180){
      map.display([],'');return;
    }
    const point={id:'current',lat,lng,title:value('name')||'新地点'};
    map.display([point],point.id);
    if(centre)map.focus(point);
  }
  function edit(g:Group,item?:Entry,fromArticle=false){
    group=g;editing=item;attached=fromArticle;
    const book=group==='books';
    const b=item&&'status' in item?item:undefined,p=item&&'lat' in item?item:undefined;
    editor.reset();
    bookFields.hidden=bookFields.disabled=el('jacket').hidden=!book;
    locationFields.hidden=locationFields.disabled=book;
    el('reference-picker').hidden=attached;
    refs=new Set(item?.refs);chapters={...b?.chapters};
    text('personal-title',(item?'编辑':'添加')+(book?'书籍':'地点'));
    text('item-label',book?'书名':'地点名称');
    text('credit-label',book?'作者':'国家或地区');
    text('caption-label',book?'阅读感想':'旅行印象');
    text('item-choose',book?'上传封面':'上传照片');
    text('item-error','');
    save.textContent=attached?'关联到文章':'保存';
    input('item-name').value=item?.title??'';
    input('item-credit').value=item?.credit??'';
    input('item-caption').value=item?.caption??'';
    input('item-state').value=b?.status??'在读';
    input('item-genre').value=b?.genre??'';
    pattern=b?.pattern??0;
    input('item-color').value=b?.color??cloths[0][1];
    input('item-when').value=p?.when??(attached?input('day').value:'');
    input('item-lat').value=p?String(p.lat):'';
    input('item-lng').value=p?String(p.lng):'';
    image=item?.image??'';
    upload=attached?selection.uploads.find(u=>u.id===image):undefined;
    picture();
    if(!attached)references();
    panel.showModal();
    panel.scrollTop=0;
    if(book)jackets();
    else {
      map??=atlas(locationFields.querySelector<HTMLElement>('[data-atlas]')!,()=>{},(lat,lng)=>{
        input('item-lat').value=lat.toFixed(6);input('item-lng').value=lng.toFixed(6);locate(false);
      });
      if(!p)map.focus({id:'',lat:32,lng:116,title:''});
      locate();
    }
    const name=input('item-name');
    name.focus();name.setSelectionRange(0,0);name.scrollLeft=0;
  }
  async function persist(next:Personal,uploads:Upload[]){
    const files=changes(next,uploads);
    const shelf=desk.current();
    shelf.state=await shelf.source.save(files,'Update public '+group);
    rememberArt(shelf,files);
    data=next;list();
    if(panel.open)panel.close();
    desk.saved(page(group));
  }
  async function remove(item:Entry){
    if(!await desk.ask('删除「'+item.title+'」？','将从公开页面移除本条记录，保留关联的文章与图片。','确认删除'))return;
    await desk.pending('正在删除…',()=>persist(replace(data,group,item.id),[]));
  }
  for(const b of kindButtons)b.onclick=()=>{group=b.dataset.collection as Group;list()};
  button('personal-add').onclick=()=>edit(group);
  button('personal-close').onclick=button('personal-cancel').onclick=()=>panel.close();
  input('item-query').oninput=references;
  for(const id of ['item-color','item-genre','item-name'])input(id).oninput=()=>{
    if(group==='books')jackets();else locate(false);
  };
  for(const b of patterns)b.onclick=()=>{pattern=Number(b.dataset.pattern);jackets()};
  for(const b of colors)b.onclick=()=>{input('item-color').value=b.dataset.color!;jackets()};
  for(const id of ['item-lat','item-lng'])input(id).oninput=()=>locate();
  button('item-clear').onclick=()=>{upload=undefined;image='';picture()};
  button('item-choose').onclick=()=>input('item-file').click();
  panel.oncancel=e=>{if(editor.inert)e.preventDefault()};
  input('item-file').onchange=async()=>{
    const field=input('item-file'),file=field.files?.[0];
    if(!file)return;
    field.value='';editor.inert=true;text('item-error','');
    try{
      const data=await compress(file);
      image='media/collection-'+crypto.randomUUID()+'.webp';
      upload={id:image,data};picture();
    }catch(e){text('item-error',e instanceof Error?e.message:'图片读取失败。')}
    finally{editor.inert=false}
  };
  editor.onsubmit=async e=>{
    e.preventDefault();
    if(editor.inert)return;
    const common={id:editing?.id??crypto.randomUUID(),title:value('name'),credit:value('credit'),
      caption:value('caption')||undefined,image:image||undefined,refs:[...refs]};
    const item:Entry=group==='books'?{...common,status:value('state'),genre:value('genre'),pattern,color:value('color'),
      chapters:Object.fromEntries(Object.entries(chapters).filter(([key,name])=>refs.has(key)&&name))}:
      {...common,when:value('when'),lat:Number(value('lat')),lng:Number(value('lng'))};
    if(attached){
      selection.added=replace(selection.added,group,item.id,item);
      if(!selection[group].includes(item.id))selection[group].push(item.id);
      selection.uploads=selection.uploads.filter(u=>u.id!==editing?.image);
      if(upload)selection.uploads.push(upload);
      panel.close();update(true);return;
    }
    const details=['lat' in item?item.when+' · 纬度 '+item.lat+' · 经度 '+item.lng:item.status+' · '+item.genre,
      '关联 '+refs.size+' 篇公开文章'+(item.image?'，包含配图':'')];
    if('lat' in item)details.push('经纬度将在地图和网页源文件中公开，请避免标记私人地址。');
    if(!await desk.confirmSave('「'+item.title+'」及其关联信息',details))return;
    await desk.pending('正在保存…',async()=>{
      editor.inert=true;text('item-error','');
      try{await persist(replace(data,group,item.id,item),upload?[upload]:[])}
      catch(error){text('item-error',error instanceof Error?error.message:'保存失败，请重试。');throw error}
      finally{editor.inert=false}
    });
  };

  // Keep new items with the local draft until a public article is committed.
  function visibility(){
    const kind=input('kind').value;
    const visible=input('visibility').value==='public'&&!input('sample').checked;
    el('article-links').hidden=!visible||!['blog','study','reading','travel'].includes(kind);
    el('attach-books').hidden=kind!=='reading'&&!selection.books.length;
    el('attach-places').hidden=kind==='reading'&&!selection.places.length;
  }
  function update(notify=false){
    for(const g of groups){
      const select=el<HTMLSelectElement>('select-'+g);
      select.replaceChildren(new Option(g==='books'?'选择书架中的书…':'选择已有地点…',''));
      const list=el('attached-'+g);
      list.replaceChildren();
      const items:Entry[]=[...selection.added[g],...data[g]];
      for(const item of items){
        const label='when' in item?item.title+' · '+item.when:item.title;
        if(!selection[g].includes(item.id)){select.add(new Option(label,item.id));continue}
        const row=document.createElement('div');
        if(selection.added[g].some(n=>n.id===item.id)){
          const change=action(label+' · 编辑',()=>edit(g,item,true));
          row.append(change);
        }else row.append(label);
        const remove=action('×',()=>{
          selection[g]=selection[g].filter(id=>id!==item.id);
          update(true);
        });
        remove.setAttribute('aria-label','取消关联'+item.title);
        row.append(remove);list.append(row);
        if(g==='books'){
          const chapter=document.createElement('input');
          chapter.maxLength=64;chapter.placeholder='所属章节（选填），例如 第 5 章';
          chapter.value=selection.chapters?.[item.id]??'';
          chapter.setAttribute('aria-label',item.title+' 所属章节');
          chapter.oninput=()=>{
            selection.chapters??={};selection.chapters[item.id]=chapter.value;
            input('article-personal').value=JSON.stringify(selection);
          };
          row.after(chapter);
        }
      }
    }
    visibility();
    input('article-personal').value=JSON.stringify(selection);
    if(notify)input('article-personal').dispatchEvent(new Event('input',{bubbles:true}));
  }
  for(const g of groups){
    button('add-'+g).onclick=()=>edit(g,undefined,true);
    input('select-'+g).onchange=()=>{
      const id=input('select-'+g).value;
      if(id&&!selection[g].includes(id))selection[g].push(id);
      update(true);
    };
  }
  function begin(key:string,snapshot?:string){
    const ids=(g:Group)=>data[g].filter(i=>i.refs.includes(key)).map(i=>i.id);
    selection=snapshot?JSON.parse(snapshot):{books:ids('books'),places:ids('places'),added:{books:[],places:[]},uploads:[]};
    if(!selection.chapters)selection.chapters=Object.fromEntries(data.books.map(b=>[b.id,b.chapters?.[key]??'']));
    update();
  }
  function prepare(key:string){
    if(el('article-links').hidden)return;
    const next:Personal={...data,books:[],places:[]};
    const images=new Set<string>();
    for(const g of groups){
      const wanted=new Set(selection[g]);
      const fresh=selection.added[g].filter(i=>wanted.has(i.id));
      const items:Entry[]=[...fresh,...data[g]];
      const modified=items.map(i=>{
        const keep=wanted.has(i.id);
        const refChange=keep!==i.refs.includes(key);
        const refs=refChange?(keep?[key,...i.refs]:i.refs.filter(r=>r!==key)):i.refs;
        if('status' in i){
          const label=keep?selection.chapters?.[i.id]?.trim():'';
          if((i.chapters?.[key]??'')!==(label??'')){
            const chapters={...i.chapters};
            if(label)chapters[key]=label;else delete chapters[key];
            return {...i,refs,chapters};
          }
        }
        return refChange?{...i,refs}:i;
      });
      for(const i of fresh)if(i.image)images.add(i.image);
      Object.assign(next,{[g]:modified});
    }
    if(JSON.stringify(next)===JSON.stringify(data))return;
    return {files:changes(next,selection.uploads.filter(u=>images.has(u.id))),done:()=>{data=next}};
  }
  return {
    async load(){data=JSON.parse(await desk.current().source.read(collectionsPath))},
    open(){list()},
    begin,visibility,prepare,
    catalog(){return data},
    fromMap(){
      if(!incoming)return false;
      group='places';list();edit(group);
      if(incoming[1]&&incoming[2]){
        input('item-lat').value=incoming[1];input('item-lng').value=incoming[2];locate();
      }
      return true;
    }
  };
}
