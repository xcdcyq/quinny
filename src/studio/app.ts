import { url, type Profile } from '../site';
import { paperAttachment } from './forms';
import { github, localCopy, loadProfile, notePath, localhost, official, repo, isEntry, type Repository, type Snapshot } from './repository';
import { editorKind, bindInlineImages, inlineChanges, el, input, button, form, text, bindAppearance, fillProfile, profileChanges, rememberUploads, fillEditor, switchKind, renderPreview, serialize, download, type Title } from './forms';


const titles:Title[]=JSON.parse(el('library').dataset.titles!);
const names=Object.fromEntries(Array.from(el<HTMLSelectElement>('kind').options,o=>[o.value,o.text]));
let source:Repository;
let snapshot:Snapshot;
let profile:Profile;
let dirty=false;
let busy=false;
let editorTimer=0;

function notice(message='',error=false,link?:[string,string]){
  const bar=el('status');
  bar.hidden=!message;
  bar.dataset.error=String(error);
  bar.textContent=message;
  if(link){
    const a=document.createElement('a');
    a.href=link[0];a.textContent=link[1];a.target='_blank';a.rel='noopener noreferrer';
    bar.append('　',a);
  }
}
function failure(reason:unknown){
  const message=reason instanceof Error && !(reason instanceof TypeError)?reason.message:'连接中断，请核对网络与保存结果后再试。';
  notice(message,true);
}
async function pending(label:string,task:()=>Promise<void>){
  if(busy)return;
  busy=true;
  notice(label);
  el('desk').inert=true;
  button('sign').disabled=true;
  button('logout').disabled=true;
  try {await task()}
  catch(e){failure(e)}
  finally {busy=false;el('desk').inert=false;button('sign').disabled=false;button('logout').disabled=false}
}
async function ask(title:string,copy:string,ok:string){
  const dialog=el<HTMLDialogElement>('confirm');
  if(dialog.open)return false;
  text('confirm-title',title);text('confirm-copy',copy);text('accept',ok);
  dialog.returnValue='';
  dialog.showModal();
  return new Promise<boolean>(resolve=>{
    dialog.onclose=()=>resolve(dialog.returnValue==='yes');
  });
}
const discard=()=>!dirty||ask('放弃未保存的修改？','离开后，本次没有保存的修改将丢失。','放弃修改');
const confirmSave=(label:string)=>ask(
  localhost?'保存到本地预览？':'确认公开发布？',
  localhost?label+'只会写入这台电脑的预览副本，线上网站保持原样。':
    label+'将提交到公开的 '+repo+' 仓库，并自动更新网站。文字和图片会留在 Git 历史中，请确认可以公开。',
  localhost?'保存到本地':'确认发布'
);
function changed(){dirty=true;notice()}
function show(view:'profile'|'library'|'editor'){
  dirty=false;
  notice();
  for(const id of ['profile','library','editor'])el(id).hidden=view!==id;
  button('appearance').setAttribute('aria-pressed',String(view==='profile'));
  button('writing').setAttribute('aria-pressed',String(view!=='profile'));
  if(view==='profile')fillProfile(profile);
  if(view==='library')list();
  window.scrollTo(0,0);
}
function saved(path:string){
  if(localhost)notice('本地预览已更新，线上内容未改动。',false,[url(path),'查看效果 ↗']);
  else notice('已提交到 GitHub，等待 Pages 自动构建。',false,['https://github.com/'+repo+'/actions','查看发布进度 ↗']);
}
function list(){
  const entries=el('entries');
  entries.replaceChildren();
  const filter=input('filter').value.toLowerCase().trim();
  const kind=input('category-filter').value;
  const data=Object.keys(snapshot.files).filter(isEntry).map(path=>{
    const key=path.slice('src/content/'.length,-3);
    return titles.find(entry=>entry.key===key)??{key,title:key,day:'',sample:false};
  }).sort((a,b)=>b.day.localeCompare(a.day));
  for(const entry of data){
    const collection=entry.key.split('/')[0];
    const section=editorKind(collection,entry.category);
    if(kind&&kind!==section&&!(kind==='blog'&&collection==='blog'))continue;
    if(!(entry.title+entry.key).toLowerCase().includes(filter))continue;
    const row=document.createElement('button');
    row.className='entry';
    for(const [tag,label] of [['time',entry.day],['small',names[section]],['b',entry.title],['small',entry.sample?'示例':''],['em','编辑']]){
      const item=document.createElement(tag);
      item.textContent=label;
      row.append(item);
    }
    row.dataset.key=entry.key;
    entries.append(row);
  }
  if(!entries.children.length)entries.textContent='没有匹配的文章。';
}
async function openEntry(key:string){
  const path=notePath(key);
  if(!isEntry(path)||!Object.hasOwn(snapshot.files,path))throw Error('没有找到这篇文章。');
  const raw=await source.read(path);
  fillEditor(key,raw);
  show('editor');
}
async function connect(){
  const credential=input('credential');
  if(!localhost&&!official)throw Error('请在正式站点登录。');
  if(!localhost&&!credential.value.trim().startsWith('github_pat_'))throw Error('请使用仅授权本站仓库的 GitHub 细粒度令牌。');
  source=localhost?localCopy():github(credential.value.trim());
  credential.value='';
  try{
    snapshot=await source.open();
    profile=await loadProfile(source);
  }catch(e){source.close();throw e}
  el('gate').hidden=true;
  el('desk').hidden=false;
  el('logout').hidden=false;
  show('profile');
  const requested=new URLSearchParams(location.search).get('edit');
  if(requested){
    history.replaceState(null,'',location.pathname);
    await openEntry(requested);
  }
}
function start(){
  if(window.top!==window.self||(!localhost&&!official)) {
    notice('请从站点正式地址或本机预览打开站主书房。',true);
    return;
  }
  button('sign').disabled=false;
  el('local-info').hidden=!localhost;
  el('online-info').hidden=localhost;
  el('instructions').hidden=localhost;
  input('credential').disabled=localhost;
  input('credential').required=!localhost;
  button('sign').querySelector('span')!.textContent=localhost?'使用本机 GitHub 登录':'登录站主书房';
  text('environment',localhost?'本地预览':'线上 · xcdcyq');
  if(localhost)for(const span of document.querySelectorAll('.save span'))span.textContent='保存到本地';
  else for(const span of document.querySelectorAll('.save span'))span.textContent='保存并发布';
  form('login').onsubmit=e=>{e.preventDefault();void pending('正在验证站主身份…',connect)};
  button('logout').onclick=async()=>{
    if(!await discard())return;
    dirty=false;source.close();location.replace(url('admin/'));
  };
  button('appearance').onclick=async()=>{if(el('profile').hidden&&await discard())show('profile')};
  button('writing').onclick=button('back').onclick=async()=>{if(await discard())show('library')};
  button('revert').onclick=async()=>{if(await discard())show('profile')};
  input('filter').oninput=list;
  input('category-filter').onchange=list;
  el('entries').addEventListener('click',event=>{
    const row=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-key]');
    if(row)void pending('正在读取文章…',()=>openEntry(row.dataset.key!));
  });
  bindAppearance(changed,failure);
  form('profile').addEventListener('invalid',e=>{
    const target=e.target as HTMLElement;
    if(target.closest('details')) el<HTMLDetailsElement>('more').open=true;
  },true);
  form('profile').onsubmit=async e=>{
    e.preventDefault();
    try{
      const {changes,data}=profileChanges();
      if(!await confirmSave('个人资料和外观设置'))return;
      await pending('正在保存首页设置…',async()=>{
        snapshot=await source.save(changes,'Update blog profile and appearance');
        profile=data;
        dirty=false;
        rememberUploads(profile);
        fillProfile(profile);
        saved('');
      });
    }catch(error){failure(error)}
  };
  button('create').onclick=()=>{
    fillEditor('','',input('category-filter').value||'blog');
    show('editor');input('title').focus();
  };
  bindInlineImages();
  input('kind').onchange=switchKind;
  form('editor').oninput=()=>{
    changed();clearTimeout(editorTimer);
    editorTimer=window.setTimeout(renderPreview,180);
  };
  button('download').onclick=download;
  form('editor').onsubmit=async e=>{
    e.preventDefault();
    try{
      const attachment=await paperAttachment();
      const {key,title,raw,isNew}=serialize(true,attachment);
      const path=notePath(key);
      if(isNew && Object.hasOwn(snapshot.files,path))throw Error('该链接已存在，请更换永久链接名。');
      const images=inlineChanges(raw);
      if(!await confirmSave('《'+title.title+'》'+(images.length?'及 '+images.length+' 张插图':'')+(attachment?'和 PDF 全文':'')))return;
      await pending('正在保存文章…',async()=>{
        snapshot=await source.save([{path,value:raw},...images,...(attachment?[attachment]:[])],(isNew?'Publish ':'Update ')+key);
        const index=titles.findIndex(t=>t.key===key);
        if(index===-1)titles.push(title);else titles[index]=title;
        input('filter').value='';input('category-filter').value='';
        show('library');
        saved(title.sample&&!profile.showSamples?'':key+'/');
      });
    }catch(error){failure(error)}
  };
  window.addEventListener('beforeunload',e=>{if(dirty||busy)e.preventDefault()});
  window.addEventListener('pagehide',()=>source?.close());
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
}
start();
