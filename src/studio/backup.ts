import {strFromU8,strToU8,unzipSync,zipSync} from 'fflate';
import {url} from '../site';
import {captureEditor,compress,el,serialize} from './forms';
import type {Shelf} from './library';
import type {Personal,Book,Place} from '../lib/personal';
import type {Selection} from './personal';

type Snapshot=ReturnType<typeof captureEditor>;
type Archive=Record<string,Uint8Array>;
interface Manifest {
  format:'quinny-draft-1';fields:Snapshot['fields'];sample:boolean;pinned:boolean;
  secret:boolean; linked:Personal; chapters:Record<string,string>; pdf?:string; pdfName?:string;
}
const max=96*1024*1024;
const inline=(body:string)=>[...new Set([...body.matchAll(/!\[[^\n]*?\]\(\/(media\/[\w-]+\.(?:png|jpe?g|webp))\)/gi)].map(m=>m[1]))];
const valid=/^media\/[\w-]+\.(?:png|jpe?g|webp|pdf)$/i;
const invalid=()=>Error('这不是有效的 Quinny 草稿备份，或附件不完整。');
const bytes=(data:string)=>Uint8Array.from(atob(data.slice(data.indexOf(',')+1)),c=>c.charCodeAt(0));
const asFile=(data:Uint8Array,name:string,type:string)=>new File([new Uint8Array(data)],name,{type});

export async function exportDraft(catalog:Personal,origin:Shelf,main:Shelf){
  const draft=captureEditor();
  const {fields,pdf}=draft;
  const selected:Selection=JSON.parse(draft.personal);
  const linked:Personal={
    books:[...selected.added.books,...catalog.books].filter(b=>selected.books.includes(b.id)).map(b=>({...b,chapters:undefined,refs:[]})),
    places:[...selected.added.places,...catalog.places].filter(p=>selected.places.includes(p.id)).map(p=>({...p,refs:[]}))
  };
  const filePath=pdf?'media/draft-document.pdf':fields['pdf-url'];
  const info:Manifest={
    format:'quinny-draft-1',fields,sample:draft.sample,pinned:draft.pinned,
    secret:origin.private||fields.visibility==='private',linked,
    chapters:Object.fromEntries(linked.books.map(b=>[b.id,selected.chapters?.[b.id]??''])),
    pdf:filePath?.startsWith('media/')?filePath:undefined,pdfName:pdf?.name
  };
  const {raw}=serialize(false,pdf?{path:'public/'+filePath,value:'',binary:true}:undefined);
  const files:Archive={
    'draft.md':strToU8(raw.replaceAll('](/media/','](media/')),
    'editor.json':strToU8(JSON.stringify(info,null,2))
  };
  const pending=new Map(draft.inline.map(([path,data])=>[path.slice(1),data]));
  if(draft.feature)pending.set(draft.feature.id,draft.feature.data);
  for(const u of selected.uploads)pending.set(u.id,u.data);
  let total=files['draft.md'].length+files['editor.json'].length;
  async function asset(id:string,shelf:Shelf){
    if(!valid.test(id))throw invalid();
    if(files[id])return;
    const data=pending.get(id);
    const path='public/'+id;
    if(data)files[id]=bytes(data);
    else if(shelf.source.binary&&shelf.state.files[path])files[id]=bytes(await shelf.source.binary(path));
    else if(!shelf.private){
      const response=await fetch(url(id),{credentials:'omit',redirect:'error'});
      if(!response.ok||!/^image\/|^application\/pdf/.test(response.headers.get('content-type')??''))throw Error('无法读取附件 '+id+'，未生成不完整的备份。');
      files[id]=new Uint8Array(await response.arrayBuffer());
    }else throw Error('无法读取私密附件，请确认原文件仍在私有仓库。');
    total+=files[id].length;
    if(total>max)throw Error('备份超过 96 MB，请分篇整理。');
  }
  for(const id of inline(fields.body))await asset(id,origin);
  if(fields.picture?.startsWith('media/'))await asset(fields.picture,origin);
  else if(fields.picture){
    const presets:{id:string;preview:string}[]=JSON.parse(el('backgrounds').dataset.presets!);
    const preset=presets.find(p=>p.id===fields.picture);
    if(preset){
      const response=await fetch(preset.preview);
      if(!response.ok)throw Error('无法备份内置代表图。');
      files['media/preset.webp']=new Uint8Array(await response.arrayBuffer());
    }
  }
  if(pdf)files[filePath]=new Uint8Array(await pdf.arrayBuffer());
  else if(info.pdf)await asset(info.pdf,origin);
  for(const item of [...linked.books,...linked.places])if(item.image)await asset(item.image,main);
  // Store already-compressed media without recompressing it. Import accepts only this format.
  const zip=zipSync(files,{level:0});
  if(zip.length>max||Object.keys(files).length>500)throw Error('备份超过 96 MB 或 500 个文件，请分篇整理。');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([new Uint8Array(zip)],{type:'application/zip'}));
  link.download=(fields.slug||'untitled')+'.quinny.zip';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

export async function importDraft(file:File,catalog:Personal,privateAvailable:boolean){
  if(!file.size||file.size>max)throw Error('请选择 96 MB 以内的 Quinny 草稿 ZIP。');
  let files:Archive,info:Manifest,total=0;
  const seen=new Set<string>();
  try{
    files=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter(f){
      total+=f.originalSize;
      if(f.compression!==0||f.size!==f.originalSize||total>max||seen.size>=500||seen.has(f.name)||
        !(valid.test(f.name)||f.name==='draft.md'||f.name==='editor.json'))throw invalid();
      seen.add(f.name);return true;
    }});
    info=JSON.parse(strFromU8(files['editor.json']));
    if(!files['draft.md']||info.format!=='quinny-draft-1'||!info.fields||!info.linked||
      !Object.values(info.fields).every(v=>typeof v==='string')||
      !['blog','travel','reading','study','research','journal','literature'].includes(info.fields.kind))throw invalid();
  }catch{throw invalid()}
  const fields=info.fields;
  const secret=info.secret||fields.visibility==='private';
  if(secret&&!privateAvailable)throw Error('私密备份仅能在连接私有仓库后恢复，未导入。');
  fields.visibility=secret?'private':'public';
  const snapshot:Snapshot={fields,metadata:{},sample:!!info.sample,pinned:!!info.pinned,inline:[],personal:'',pdf:undefined,feature:undefined};
  const selection:Selection={books:[],places:[],added:{books:[],places:[]},uploads:[],chapters:{}};
  async function image(id:string,role:string){
    if(!valid.test(id)||!files[id])throw invalid();
    const ext=id.toLowerCase().split('.').pop();
    const file=asFile(files[id],id,ext==='png'?'image/png':ext==='webp'?'image/webp':'image/jpeg');
    if(ext==='webp'&&strFromU8(files[id].slice(0,4))==='RIFF'&&strFromU8(files[id].slice(8,12))==='WEBP'){
      const data=await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(invalid());
        reader.readAsDataURL(file);
      });
      return {id:'media/'+role+'-'+crypto.randomUUID()+'.webp',data};
    }
    return {id:'media/'+role+'-'+crypto.randomUUID()+'.webp',data:await compress(file)};
  }
  for(const id of inline(fields.body)){
    const u=await image(id,'inline');
    fields.body=fields.body.replaceAll('](/'+id+')','](/'+u.id+')');
    snapshot.inline.push(['/'+u.id,u.data]);
  }
  if(fields.picture?.startsWith('media/')){
    snapshot.feature=await image(fields.picture,'feature');
    fields.picture=snapshot.feature.id;
  }else if(fields.picture&&!['shore','lake','library'].includes(fields.picture))fields.picture='';
  if(info.pdf){
    if(!valid.test(info.pdf)||!files[info.pdf]||strFromU8(files[info.pdf].slice(0,5))!=='%PDF-')throw invalid();
    snapshot.pdf=asFile(files[info.pdf],info.pdfName??'document.pdf','application/pdf');
    fields['pdf-url']='';
  }
  const short=(s:unknown,len:number)=>typeof s==='string'?s.slice(0,len):'';
  for(const group of ['books','places'] as const){
    for(const item of info.linked[group]){
      if(!/^[\w-]+$/.test(item.id)||!short(item.title,140).trim())throw invalid();
      const existing=catalog[group].find(x=>x.id===item.id);
      const id=existing?.id??crypto.randomUUID();
      selection[group].push(id);
      if(group==='books')selection.chapters![id]=short(info.chapters?.[item.id],64);
      if(existing)continue;
      const upload=item.image?await image(item.image,'collection'):undefined;
      if(upload)selection.uploads.push(upload);
      const common={id,title:short(item.title,140),credit:short(item.credit,110),caption:short(item.caption,1800),refs:[],image:upload?.id};
      if(group==='books'){
        const b=item as Book;
        selection.added.books.push({...common,genre:short(b.genre,32),status:short(b.status,20),
          pattern:[0,1,2,3].includes(b.pattern??0)?b.pattern:0,color:/^#[\da-f]{6}$/i.test(b.color??'')?b.color:undefined});
      }else{
        const p=item as Place;
        if(!Number.isFinite(p.lat)||!Number.isFinite(p.lng)||Math.abs(p.lat)>90||Math.abs(p.lng)>180||!/^\d{4}/.test(p.when))throw invalid();
        selection.added.places.push({...common,lat:p.lat,lng:p.lng,when:short(p.when,28)});
      }
    }
  }
  snapshot.personal=JSON.stringify(selection);
  return snapshot;
}
