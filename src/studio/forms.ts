import { createWriter } from './visual';
import { action, cropImage, sortable } from './image-tools';
import { url, type Profile } from '../site';
import { asChange, newUpload, preview, showSelection, shelfFor, type Upload } from './artwork';
import { mediaPath, settings, type Change } from './repository';
import { parse, stringify } from 'yaml';
import { noteKey } from '../lib/references';
import { Marked } from 'marked';
import DOMPurify from 'dompurify';
import renderMath from 'katex/contrib/auto-render';

// Protect TeX from Markdown backslash escapes and emphasis before rendering math.
const marked=new Marked({extensions:[
  {name:'displayMath',level:'block',start:src=>src.indexOf('$$'),
    tokenizer(src){
      const raw=/^\$\$[\s\S]+?\$\$(?=\s*(?:\n|$))/.exec(src)?.[0];
      if(raw)return {type:'displayMath',raw};
    },
    renderer:token=>'<p>'+escapeTex(token.raw)+'</p>',
  },
  {name:'inlineMath',level:'inline',start:src=>src.indexOf('$'),
    tokenizer(src){
      const raw=/^\$(?!\$)(?:\\.|[^$\\\n])+\$/.exec(src)?.[0];
      if(raw)return {type:'inlineMath',raw};
    },
    renderer:token=>escapeTex(token.raw),
  }
]});
function escapeTex(raw:string){
  return raw.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}

export const el = <T extends HTMLElement=HTMLElement>(id:string) => document.getElementById(id) as T;
export const input = (id:string) => el<HTMLInputElement>(id);
export const button = (id:string) => el<HTMLButtonElement>(id);
const img = (id:string)=>el<HTMLImageElement>(id);
export const text=(id:string,value:string) => {el(id).textContent=value};
export const form=(id:string)=>el<HTMLFormElement>(id);
const value=(id:string)=>input(id).value.trim();
const split=(value:string,pattern:RegExp)=>value.split(pattern).map(s=>s.trim()).filter(Boolean);
const fields=['name','field','university','focus','email','github','hobbies'] as const;
let media:Record<string,string>={};
const savedMedia=new Map<string,string>();
function mediaUrl(path:string){return savedMedia.get(path)??url(path)}
export function rememberUploads(data:Profile){
  if(media.avatar && data.avatar) savedMedia.set(data.avatar, media.avatar);

}
let background:string, tone:string;
let nextBackground:Upload|undefined;
let nextFeature:Upload|undefined;
let backgroundTiles:ReturnType<typeof showSelection>=[];
let featureTiles:ReturnType<typeof showSelection>=[];
function selectBackground(id:string){
  background=id;
  input('position').dispatchEvent(new Event('input',{bubbles:true}));
}
function renderBackgrounds(){
  backgroundTiles=showSelection('background',background,false,nextBackground,selectBackground);
}
let showPortrait=false;
let initial:Profile;
export function fillProfile(data:Profile){
  initial=data;
  input('nickname').value=data.nickname??'';
  for(const key of fields)input(key).value=data[key];
  input('intro').value=data.intro.join('\n');
  input('interests').value=data.interests.map((s,i)=>[s,data.questions[i]].filter(Boolean).join(' ｜ ')).join('\n');
  input('showSamples').checked=data.showSamples;
  input('position').value=String(data.position);
  media={};
  showPortrait=!!data.avatar;
  nextBackground=undefined;
  background=data.background==='custom'?data.custom.split('?')[0]:data.background;
  renderBackgrounds();
  tone=data.tone;
  refresh();
}
function syncButtons(attr:string,chosen:string){
  for (const b of document.querySelectorAll<HTMLButtonElement>('button[data-'+attr+']')) {
    b.setAttribute('aria-pressed',String(b.dataset[attr]===chosen));
  }
}
function refresh(){
  text('mini-name',value('nickname')||value('name'));
  text('mini-brand',value('name'));
  text('mini-intro',value('intro'));
  const portrait=showPortrait?(media.avatar||mediaUrl(initial.avatar)):img('avatar').dataset.default!;
  img('avatar').src=portrait;
  img('mini-avatar').src=portrait;
  el('mini').dataset.tone=tone;
  syncButtons('cover',background);
  syncButtons('tone',tone);
  const source=backgroundTiles.find(t=>t.id===background);
  const cover=img('mini-image');
  el('mini').querySelector<HTMLElement>('[data-sea]')!.hidden=background!=='coast';
  el('coast-hint').hidden=background!=='coast';
  cover.hidden=background==='plain'||background==='coast';
  button('crop-cover').hidden=cover.hidden;
  if(!cover.hidden&&source&&cover.dataset.art!==source.id)void preview(source,cover);
  cover.style.objectPosition='50% '+input('position').value+'%';
  el('position-label').hidden=background==='coast'||background==='plain';
}
export async function compress(file:File,portrait=false){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024) throw Error('请选择不超过 12 MB 的 JPG、PNG 或 WebP 图片。');
  const source=await createImageBitmap(file).catch(()=>{throw Error('图片读取失败，请换一个文件。')});
  try {
    const {width:w,height:h}=source;
    if(w*h>64000000)throw Error('图片像素过多，请先缩小。');
    const width=portrait?Math.min(w,h):w;
    const height=portrait?width:h;
    const scale=Math.min(1,(portrait?360:1920)/Math.max(width,height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(width*scale));
    canvas.height=Math.max(1,Math.round(height*scale));
    canvas.getContext('2d')!.drawImage(source,(w-width)/2,(h-height)/2,width,height,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL('image/webp',.86);
    if(!data.startsWith('data:image/webp;')||data.length>4300000) throw Error('当前浏览器无法完成图片压缩，请换用 Chrome 或缩小图片。');
    return data;
  } finally {source.close()}
}
export function bindAppearance(change:()=>void,error:(e:unknown)=>void){
  const update=()=>{refresh();change()};
  form('profile').oninput=event=>{if((event.target as HTMLInputElement).type!=='file')update()};
  for (const name of ['avatar','cover','picture']) {
    const picker=input(name+'-file');
    button('pick-'+name).onclick=()=>picker.click();
    picker.onchange=async()=>{
      const file=picker.files?.[0];picker.value='';
      if(!file)return;
      const owner=form(name==='picture'?'editor':'profile');
      const desk=el('desk');
      desk.inert=true;
      try {
        const data=await compress(file,name==='avatar');
        if(name==='picture'){
          nextFeature=newUpload('feature',data);
          input('picture-alt').value='';
          input('picture').value=nextFeature.id;
          renderPictures();
          input('picture').dispatchEvent(new Event('input',{bubbles:true}));
          return;
        }
        if(name==='avatar'){
          media.avatar=data;showPortrait=true;
        }else{
          nextBackground=newUpload('background',data);
          background=nextBackground.id;
          renderBackgrounds();
        }
        update();
      }catch(e){error(e)}
      finally{desk.inert=false;owner.querySelector<HTMLButtonElement>('#pick-'+name)?.focus({preventScroll:true})}
    };
  }
  for(const kind of ['picture','cover']){
    button('crop-'+kind).onclick=async()=>{
      try{
        const image=img(kind==='picture'?'feature-image':'mini-image');
        const result=await cropImage(image.getAttribute('src')||'');
        if(!result)return;
        if(kind==='picture'){
          nextFeature=newUpload('feature',result);
          input('picture').value=nextFeature.id;
          renderPictures();
          input('picture').dispatchEvent(new Event('input',{bubbles:true}));
        }else{
          nextBackground=newUpload('background',result);
          background=nextBackground.id;
          renderBackgrounds();
          update();
        }
      }catch(e){error(e)}
    };
  }
  button('clear-picture').onclick=()=>selectPicture('');
  button('reset-avatar').onclick=()=>{delete media.avatar;showPortrait=false;update()};
  button('reset-cover').onclick=()=>{background='coast';update()};
  for(const b of document.querySelectorAll<HTMLButtonElement>('button[data-tone]')) b.onclick=()=>{
    tone=b.dataset.tone!;update();
  };
  button('shade').onclick=()=>previewTheme(el('mini').dataset.theme!=='dark');
}
export function previewTheme(dark:boolean){
  el('mini').dataset.theme=dark?'dark':'light';
  text('shade',dark?'预览浅色':'预览深色');
}
function selectPicture(id:string){
  if(input('picture').value!==id)input('picture-alt').value='';
  input('picture').value=id;
  updateFeature();
  input('picture').dispatchEvent(new Event('input',{bubbles:true}));
}
function updateFeature(){
  const current=input('picture').value;
  const tile=featureTiles.find(t=>t.id===current);
  const visible=!!current&&!!tile&&value('kind')!=='literature';
  syncButtons('picture',current);
  el('picture-caption').hidden=!visible;
  button('crop-picture').hidden=button('clear-picture').hidden=!visible;
  el('feature-preview').hidden=!visible;
  const image=img('feature-image');
  if(visible&&tile){
    if(image.dataset.art!==tile.id)void preview(tile,image);
    const alt=value('picture-alt');
    image.alt=alt||'文章代表图';
    text('feature-description',alt);
  }else{image.removeAttribute('src');delete image.dataset.art}
}
export function renderPictures(){
  const field=input('picture');
  const privateMode=value('visibility')==='private';
  if(field.value.startsWith('media/') && field.value!==metadata.image && field.value!==nextFeature?.id
    && !shelfFor(privateMode).state.files['public/'+field.value]){
    field.value='';
    input('picture-alt').value='';
  }
  featureTiles=showSelection('feature',field.value,privateMode,nextFeature,selectPicture);
  updateFeature();
}
export function featureUpload(){
  return nextFeature&&value('kind')!=='literature'&&value('picture')===nextFeature.id?asChange(nextFeature):undefined;
}
export function profileChanges(){
  const data={...initial};
  data.nickname=value('nickname');
  for(const key of fields) data[key]=value(key);
  if(!data.name||!data.university||!data.field||!data.focus)throw Error('请补全网站名称和研究资料。');
  if(data.github && !/^https:\/\/github\.com\/[\w-]+\/?$/.test(data.github))throw Error('请填写 GitHub 个人主页完整网址。');
  data.intro=split(value('intro'),/\n/);
  if(!data.intro.length)throw Error('请填写首页简介。');
  const topics=split(value('interests'),/\n/).map(line=>line.split(/[|｜]/).map(s=>s.trim()));
  if(!topics.length||topics.some(line=>!line[0]))throw Error('请填写研究方向。');
  data.interests=topics.map(line=>line[0]);
  data.questions=topics.map(line=>line.slice(1).join('｜'));
  data.showSamples=input('showSamples').checked;
  data.tone=tone;
  data.position=Number(input('position').value);
  data.background=background.startsWith('media/')?'custom':background;
  data.custom=data.background==='custom'?background:'';
  const changes:Change[]=[];
  if(!showPortrait)data.avatar='';
  if(media.avatar){
    const path=mediaPath('avatar');
    changes.push({path,value:media.avatar.split(',')[1],binary:true});
    data.avatar=path.slice('public/'.length)+'?v='+Date.now();
  }
  if(nextBackground&&background===nextBackground.id)changes.push(asChange(nextBackground));
  changes.push({path:settings,value:JSON.stringify(data,null,2)+'\n'});
  return {changes,data};
}
export type Title = {key:string;title:string;day:string;sample:boolean;category?:string};
type Metadata=Record<string,unknown>;
let metadata:Metadata={};
let originalKey='';
let savedImages=new Map<string,string>();
const pendingImages = new Map<string,string>();
const categories:Record<string,string>={study:'学习笔记',reading:'读书笔记',travel:'旅行札记',journal:'文献学习日志',research:'论文'};
export function editorKind(collection:string,category:unknown){
  if(collection==='research' && category===categories.journal)return 'journal';
  if(collection==='blog'){
    if(category===categories.reading)return 'reading';
    if(category===categories.travel)return 'travel';
    if(category===categories.study)return 'study';
  }
  return collection;
}
export function inlineChanges(raw:string):Change[]{
  return [...pendingImages].filter(([path])=>raw.includes(path)).map(([path,data])=>({
    path:'public'+path, value:data.split(',')[1], binary:true
  }));
}
let writer:ReturnType<typeof createWriter>;
export function insertReference(title:string,href:string){return writer.note(title,href)}
function resolveImage(path:string){
  if(/^\/media\/[\w-]+\.(png|jpe?g|webp)$/i.test(path))return pendingImages.get(path)??savedImages.get(path)??url(path);
}
export function bindInlineImages(){
  writer=createWriter({lexer:source=>marked.lexer(source),image:resolveImage,render:renderBody,insert});
  const picker=input('inline-images');
  const field=el<HTMLTextAreaElement>('body');
  const editor=form('editor');
  async function insert(files:File[]){
    if(!files.length||editor.inert)return;
    const position=field.selectionStart;
    editor.inert=true;
    text('image-hint','正在处理图片…');
    try{
      const batch=new Map<string,string>();
      let size=[...pendingImages].reduce((n,[path,data])=>n+(field.value.includes(path)?data.length:0),0);
      for(const file of files){
        const data=await compress(file,false);
        size+=data.length;
        if(size>45000000)throw Error('本次插图总量过大，请先保存一部分。');
        batch.set('/media/inline-'+crypto.randomUUID()+'.webp',data);
      }
      const markdown=[...batch.keys()].map(path=>'![图片说明]('+path+')').join('\n\n');
      for(const [path,data] of batch)pendingImages.set(path,data);
      if(!writer.images([...batch.keys()])){
        field.setRangeText('\n\n'+markdown+'\n\n',position,position,'end');
        field.dispatchEvent(new Event('input',{bubbles:true}));
      }
      text('image-hint','已插入 '+files.length+' 张图片。可点图或修改方括号内的说明，保存文章时一起上传。');
    }catch(error){text('image-hint',error instanceof Error?error.message:'插图失败')}
    finally{editor.inert=false;picker.value='';writer.focus()}
  }
  button('insert-image').onclick=()=>picker.click();
  picker.onchange=()=>insert(Array.from(picker.files||[]));
  field.onpaste=event=>{
    const images=Array.from(event.clipboardData?.files||[]).filter(file=>file.type.startsWith('image/'));
    if(images.length){event.preventDefault();void insert(images)}
  };
  field.ondragover=event=>{if(event.dataTransfer?.types.includes('Files'))event.preventDefault()};
  field.ondrop=event=>{
    if(event.dataTransfer?.files.length){event.preventDefault();void insert(Array.from(event.dataTransfer.files))}
  };
}

const draftFields=['title','day','description','kind','visibility','slug','body','category','tags','featured','picture','picture-alt','authors','venue','original','pdf-url','book','chapter'];
export function captureEditor(){
  const fields=Object.fromEntries(draftFields.map(key=>[key,input(key).value]));
  const inline=[...pendingImages].filter(([path])=>fields.body.includes(path));
  return {fields,metadata,inline,personal:input('article-personal').value,feature:fields.picture===nextFeature?.id?nextFeature:undefined,
    sample:input('sample').checked,pinned:input('pinned').checked,pdf:input('pdf-file').files?.[0]};
}
export function applyDraft(snapshot:ReturnType<typeof captureEditor>){
  for(const key of draftFields)input(key).value=snapshot.fields[key]??'';
  input('category').readOnly=false;
  stripKey='';
  metadata=snapshot.metadata;
  pendingImages.clear();
  for(const [key,data] of snapshot.inline)pendingImages.set(key,data);
  nextFeature=snapshot.feature;
  input('sample').checked=snapshot.sample;
  el('sample-line').hidden=!snapshot.sample;
  input('pinned').checked=snapshot.pinned;
  if(snapshot.pdf){
    const transfer=new DataTransfer();
    transfer.items.add(snapshot.pdf);
    input('pdf-file').files=transfer.files;
  }
  renderPictures();
  writer.reset();
  switchKind();
  renderPreview();
}

export function fillEditor(key:string,raw:string,kind='blog',images=new Map<string,string>()){
  stripKey='';
  savedImages=images;
  originalKey=key;
  const match=raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if(key&&!match)throw Error('无法识别文章头部，保留原文件。');
  metadata=match ? parse(match[1],{maxAliasCount:10}) : {};
  nextFeature=undefined;
  pendingImages.clear();
  text('image-hint','可多选、粘贴或拖入图片，方括号里可改图片说明。图片随正文保存。');
  if(key)kind=editorKind(key.split('/')[0],metadata.category);
  const now=new Date();
  const today=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  const values:Metadata={
    authors:metadata.authors,venue:metadata.venue,original:metadata.original,'pdf-url':metadata.pdf,'pdf-file':'',
    title:metadata.title, day:metadata.date??today, description:metadata.description,
    category:metadata.category??'随笔', tags:(metadata.tags as string[]||[]).join('，'),
    book:metadata.book, chapter:metadata.chapter??1, kind,
    featured:metadata.featured, picture:metadata.image,'picture-alt':metadata.imageAlt, slug:key.split('/').slice(1).join('/'),
    body:match?match[2].replace(/^\r?\n/,''):'',
  };
  for(const [field,v] of Object.entries(values))input(field).value=String(v??'');
  input('pinned').checked=metadata.pinned===true;
  input('sample').checked=!!metadata.sample;
  el('sample-line').hidden=!metadata.sample;
  input('slug').disabled=!!key;
  input('kind').disabled=!!key;
  renderPictures();
  writer.reset();
  switchKind();
  renderPreview();
}
export function switchKind(){
  el('insert-note').hidden=value('kind')==='literature';
  el('pin-line').hidden=input('pinned').disabled=!['blog','study','reading','travel'].includes(value('kind'));
  const paper=value('kind')==='research';
  const fields=el<HTMLFieldSetElement>('paper-info');
  fields.hidden=fields.disabled=!paper;
  input('body').required=!paper&&!input('body').hidden;
  const book=value('kind')==='literature';
  el('metadata').hidden=book;
  el('book-info').hidden=!book;
  updateFeature();
  for(const field of ['category','tags','featured','picture'])input(field).disabled=book;
  for(const field of ['book','chapter'])input(field).disabled=!book;
  input('book').required=input('chapter').required=book;
  input('category').required=!book;
  const fixed=categories[value('kind')];
  const category=input('category');
  if(fixed)category.value=fixed;
  else if(!originalKey && category.readOnly)category.value='随笔';
  category.readOnly=!!fixed;
}
const formats:Record<string,[string,string,string]>={
  heading:['## ','小标题',''],strong:['**','重点','**'],italic:['*','斜体','*'],
  quote:['> ','引文',''],list:['- ','列表项',''],math:['$','x^2','$'],link:['[','链接文字','](https://)']
};
for(const control of document.querySelectorAll<HTMLButtonElement>('button[data-format]')){
  control.addEventListener('click',()=>{
    const field=el<HTMLTextAreaElement>('body');
    const {selectionStart:start,selectionEnd:end}=field;
    const mode=control.dataset.format!;
    if(writer.handle(mode))return;
    const [left,placeholder,right]=formats[mode];
    const selection=field.value.slice(start,end)||placeholder;
    const newline=['heading','list','quote'].includes(mode)&&start>0&&field.value[start-1]!=='\n';
    const before=(newline?'\n':'')+left;
    field.focus();
    field.setRangeText(before+selection+right,start,end);
    field.setSelectionRange(start+before.length,start+before.length+selection.length);
    field.dispatchEvent(new Event('input',{bubbles:true}));
  });
}
export async function paperAttachment():Promise<Change|undefined>{
  const file=input('pdf-file').files?.[0];
  if(value('kind')!=='research'||!file)return;
  if(file.size>10485760||await file.slice(0,5).text()!=='%PDF-')throw Error('请选择不超过 10 MB 的有效 PDF。');
  const encoded=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result).split(',')[1]);
    reader.onerror=()=>reject(Error('读取 PDF 失败。'));
    reader.readAsDataURL(file);
  });
  return {path:'public/media/paper-'+crypto.randomUUID()+'.pdf',binary:true,value:encoded};
}
export function serialize(validate=true,attachment?:Change) {
  const collection=['study','reading','travel'].includes(value('kind'))?'blog':value('kind')==='journal'?'research':value('kind');
  const key=originalKey||collection+'/'+value('slug');
  if(validate&&!originalKey&&!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value('slug')))throw Error('请用小写英文、数字和短横线填写永久链接名。');
  const header:Metadata={...metadata,title:value('title'),description:value('description'),date:value('day')};
  if(validate&&(!header.title||!header.description||(!value('body')&&value('kind')!=='research')))throw Error('请填写标题、摘要和必填正文。');
  if(value('kind')==='research'){
    for(const field of ['authors','venue','original']){
      if(value(field))header[field]=value(field);else delete header[field];
    }
    const pdf=attachment?.path.slice('public/'.length)||value('pdf-url');
    if(validate&&pdf&&!/^https:\/\/[^\s]+$|^media\/[\w-]+\.pdf$/.test(pdf))throw Error('请填写 HTTPS PDF 直链或上传文件。');
    if(pdf)header.pdf=pdf;else delete header.pdf;
  }
  if(validate&&header.draft)throw Error('此文件是草稿，不能直接发布。请在本地核对后处理。');
  if(!validate)header.draft=true;
  if(collection==='blog'&&input('pinned').checked)header.pinned=true;else delete header.pinned;
  if(input('sample').checked)header.sample=true;else delete header.sample;
  if(value('kind')==='literature'){
    header.book=value('book');
    header.chapter=Number(value('chapter'));
    if(validate&&!header.book)throw Error('请填写作品名。');
  } else {
    header.category=value('category');
    if(validate&&!header.category)throw Error('请填写文章分类。');
    header.tags=split(value('tags'),/[,，、]/);
    if(value('featured'))header.featured=Number(value('featured'));else delete header.featured;
    if(value('picture'))header.image=value('picture');else delete header.image;
    if(header.image&&value('picture-alt'))header.imageAlt=value('picture-alt');else delete header.imageAlt;
  }
  const raw='---\n'+stringify(header,{lineWidth:0})+'---\n\n'+input('body').value.trimEnd()+'\n';
  if(validate&&new Blob([raw]).size>1200000)throw Error('文稿过长，请拆成多个章节。');
  return {key,raw,title:{key,title:value('title'),day:value('day'),sample:!!header.sample,category:header.category as string|undefined},isNew:!originalKey};
}

let stripKey='';
function inlineTools(){
  const field=el<HTMLTextAreaElement>('body');
  const strip=el('inline-art');
  const entries=()=>{
    const src=field.value;
    const pattern=/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[ \t]*$|`+[^\n`]*`+|!\[([^\]\n]*)\]\((\/media\/[\w-]+\.(?:webp|png|jpe?g))\)/gim;
    return [...src.matchAll(pattern)].filter(match=>match[3]);
  };
  const images=entries();
  const key=JSON.stringify(images.map(match=>match[0]));
  if(key===stripKey)return;
  stripKey=key;
  strip.replaceChildren();
  strip.hidden=!images.length;
  if(!images.length)return;
  const label=document.createElement('p');
  label.className='hint';
  label.textContent='正文插图 · 拖动或用前后移动按钮调整顺序，图注随图移动。移除只删除本处引用。';
  strip.append(label);
  function apply(values:string[]){
    const matches=entries();
    if(JSON.stringify(matches.map(match=>match[0]))!==key)return;
    let result=field.value;
    for(let i=matches.length-1;i>=0;i--){
      const m=matches[i],start=m.index!;
      result=result.slice(0,start)+values[i]+result.slice(start+m[0].length);
    }
    field.setRangeText(result,0,field.value.length,'preserve');
    field.dispatchEvent(new Event('input',{bubbles:true}));
    inlineTools();
  }
  function move(from:number,to:number){
    const order=images.map(m=>m[0]);
    order.splice(to,0,order.splice(from,1)[0]);
    apply(order);
  }
  images.forEach((match,index)=>{
    const path=match[3],row=document.createElement('figure'),tools=document.createElement('figcaption');
    const image=new Image();
    image.draggable=false;image.loading='lazy';
    image.alt=match[2]||'插图 '+(index+1);
    image.src=pendingImages.get(path)??savedImages.get(path)??url(path);
    sortable(row,tools,index,images.length,move);
    tools.append(action('裁剪',async()=>{
      try{
        const result=await cropImage(image.src);
        if(!result)return;
        const total=[...pendingImages].reduce((sum,[id,data])=>sum+(field.value.includes(id)?data.length:0),result.length);
        if(total>45000000)throw Error('插图总量过大，请先保存当前文章。');
        const next='/media/inline-'+crypto.randomUUID()+'.webp';
        pendingImages.set(next,result);
        apply(images.map((m,i)=>index===i?m[0].replace('('+path+')','('+next+')'):m[0]));
      }catch(e){text('image-hint',e instanceof Error?e.message:'裁剪失败')}
    }),action('移除',()=>apply(images.map((m,i)=>i===index?'':m[0]))));
    row.append(image,tools);
    strip.append(row);
  });
}
export function renderPreview(){
  inlineTools();
  updateFeature();
  text('article-title',value('title')||'未命名文章');
  text('paper-preview',value('kind')==='research'?[value('authors'),value('venue'),'摘要\n'+value('description'),value('original'),input('pdf-file').files?.[0]?.name||value('pdf-url')].filter(Boolean).join('\n\n'):'');
  text('article-meta',[value('day'),value('kind')==='literature'?value('book'):value('category')].filter(Boolean).join('　·　'));
  const body=input('body').value;
  text('count',body.replace(/\s+/gu,'').length+' 字');
  text('writing-count',el('count').textContent||'');
  renderBody(el('rendered'),body);
}
function renderBody(target:HTMLElement,body:string){
  const fragment=DOMPurify.sanitize(marked.parse(body,{async:false}),{
    ALLOWED_TAGS:['p','strong','b','i','em','hr','br','h1','h2','h3','h4','h5','h6','table','thead','tr','td','th','tbody','ol','ul','li','del','sup','sub','pre','code','blockquote','a','img'],
    ALLOWED_ATTR:['alt','src','href'],RETURN_DOM_FRAGMENT:true,ALLOW_DATA_ATTR:false,
  });
  if(!fragment){target.replaceChildren();return}
  for(const anchor of fragment.querySelectorAll('a')){
    const key=noteKey(anchor.getAttribute('href')??'');
    if(key){anchor.href=url(key+'/');anchor.target='_blank';anchor.rel='noopener noreferrer'}
    else anchor.removeAttribute('href');
  }
  for(const image of fragment.querySelectorAll('img')){
    const path=image.getAttribute('src')||'';
    const src=resolveImage(path);
    if(src)image.src=src;
    else image.remove();
  }
  target.replaceChildren(fragment);
  renderMath(target,{throwOnError:false,macros:{'\\box':'\\boxed'},delimiters:[
    {left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}
  ]});
}
export function download(){
  const {raw}=serialize(false);
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([raw],{type:'text/markdown;charset=utf-8'}));
  link.download=(value('slug')||'untitled')+'.draft.md';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
