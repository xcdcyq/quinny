import { url, type Profile } from '../site';
import { bindTheme } from '../lib/theme';
import { asChange, checkUsage, configure, drawGallery, newUpload, rememberArt, shelfFor, type Role } from './artwork';
import { paperAttachment, compress, featureUpload, previewTheme, renderPictures } from './forms';
import { documents, loadPrivate, previews, removeDocument, storeDocument, type Shelf, type Document } from './library';
import { github, localCopy, loadProfile, notePath, localhost, official, repo, settings, isEntry, type Repository } from './repository';
import { editorKind, bindInlineImages, inlineChanges, el, input, button, form, text, bindAppearance, fillProfile, profileChanges, rememberUploads, fillEditor, switchKind, renderPreview, serialize, download, type Title } from './forms';


const titles:Title[]=JSON.parse(el('library').dataset.titles!);
const names=Object.fromEntries(Array.from(el<HTMLSelectElement>('kind').options,o=>[o.value,o.text]));
let source:Repository;
let published:Shelf;
let vault:Shelf|undefined;
let editing:Document|null=null;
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
  dialog.toggleAttribute('data-danger',ok==='确认删除');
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
function show(view:'profile'|'library'|'editor'|'art'){
  dirty=false;
  notice();
  for(const id of ['profile','library','editor','art'])el(id).hidden=view!==id;
  button('appearance').setAttribute('aria-pressed',String(view==='profile'));
  button('writing').setAttribute('aria-pressed',String(view==='library'||view==='editor'));
  button('art-tab').setAttribute('aria-pressed',String(view==='art'));
  configure(published,vault,profile);
  if(view==='art')refreshGallery();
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
  const data=[...documents(published),...(vault?documents(vault):[])].sort((a,b)=>b.day.localeCompare(a.day));
  const visibility=input('visibility-filter').value;
  for(const entry of data){
    if(visibility && entry.shelf.private!==(visibility==='private'))continue;
    const collection=entry.key.split('/')[0];
    const section=editorKind(collection,entry.category);
    if(kind&&kind!==section&&!(kind==='blog'&&collection==='blog'))continue;
    if(!(entry.title+entry.key).toLowerCase().includes(filter))continue;
    const row=document.createElement('button');
    row.className='entry';
    row.dataset.private=String(entry.shelf.private);
    for(const [tag,label] of [['time',entry.day],['small',names[section]],['b',entry.title],['small',entry.shelf.private?'仅自己可见':entry.sample?'示例':'公开'],['em','编辑']]){
      const item=document.createElement(tag);
      item.textContent=label;
      row.append(item);
    }
    row.dataset.key=entry.key;
    entries.append(row);
  }
  if(!entries.children.length)entries.textContent='没有匹配的文章。';
}
function visibility(){
  const privateMode=input('visibility').value==='private';
  const moving=editing && editing.shelf.private!==privateMode;
  text('visibility-hint',localhost?'本机副本不连接私有仓库。':privateMode
    ? (moving?'先存入私有仓库，再从博客下架。已公开的历史版本和附件仍可访问。':'正文与新上传的附件仅存入 quinny-private，可在文章管理中查看。')
    : (moving?'保存后，文章和引用的附件将提交到公开仓库。':'文章将提交到公开仓库。'));
  for(const span of document.querySelectorAll('#editor .save span'))span.textContent=localhost?'保存到本地':privateMode?'保存私密文章':'保存并发布';
}
function startEditor(current:Document|null,raw:string,images=new Map<string,string>()){
  editing=current;
  input('visibility').value=current?.shelf.private||(!current&&vault&&input('visibility-filter').value==='private')?'private':'public';
  button('remove-entry').hidden=!current;
  fillEditor(current?.key||'',raw,input('category-filter').value||'blog',images);
  visibility();
  show('editor');
}
async function openEntry(key:string,shelf=published){
  const path=notePath(key);
  if(!shelf||!isEntry(path)||!Object.hasOwn(shelf.state.files,path))throw Error('没有找到这篇文章。');
  const raw=await shelf.source.read(path);
  const title=shelf.titles.find(t=>t.key===key)?.title||key;
  startEditor({shelf,key,title},raw,await previews(shelf,raw));
}
async function deleteArticle(){
  const current=editing;
  if(!current||busy)return;
  const scope=localhost?'本地副本':current.shelf.private?'私有仓库':'公开博客';
  const effect=localhost?'不会影响线上网站。':'构建完成后更新网站。附件和 Git 历史会保留。';
  if(!await ask('删除文章？','将从'+scope+'删除《'+current.title+'》。'+
    (current.shelf.private?'附件和 Git 历史会保留。':effect)+(dirty?'未保存的修改也会丢失。':''),'确认删除'))return;
  await pending('正在删除文章…',async()=>{
    await removeDocument(current);
    editing=null;
    show('library');
    notice(!localhost&&!current.shelf.private?'删除已提交，等待网站重新构建。':'文章已删除。');
  });
}
async function connect(){
  const credential=input('credential');
  if(!localhost&&!official)throw Error('请在正式站点登录。');
  if(!localhost&&!credential.value.trim().startsWith('github_pat_'))throw Error('请使用仅授权本站仓库的 GitHub 细粒度令牌。');
  source=localhost?localCopy():github(credential.value.trim());
  const privateSource=localhost?undefined:github(credential.value.trim(),true);
  credential.value='';
  try{
    published={source,state:await source.open(),titles,private:false};
    profile=await loadProfile(source);
  }catch(e){source.close();privateSource?.close();throw e}
  let reason='';
  if(privateSource){
    try{vault=await loadPrivate(privateSource)}
    catch(error){privateSource.close();reason=error instanceof Error?error.message:'请检查仓库权限。'}
  }
  el<HTMLOptionElement>('private-option').disabled=!vault;
  input('visibility-filter').hidden=!vault;
  el('visibility-line').hidden=!vault;
  text('vault-status',localhost?'仅管理本机副本。':vault?'已连接公开仓库和私有仓库。仅自己可见的文章可在此查看。':'私有仓库未连接，仅管理公开文章。'+reason);
  el('gate').hidden=true;
  el('desk').hidden=false;
  el('logout').hidden=false;
  show('profile');
  el<HTMLOptionElement>('private-art').disabled=!vault;
  const requested=new URLSearchParams(location.search).get('edit');
  if(requested){
    history.replaceState(null,'',location.pathname);
    await openEntry(requested);
  }
}
function artScope(){
  const scope=input('art-scope').value;
  return {role:(scope==='background'?'background':'feature') as Role,shelf:shelfFor(scope==='private')};
}
function artSaved(shelf:Shelf,message:string){
  configure(published,vault,profile);
  refreshGallery();
  notice(message+(!localhost&&!shelf.private?' 正在更新公开站点。':''));
}
function refreshGallery(){
  const {role,shelf}=artScope();
  drawGallery(role,shelf,async tile=>{
    if(!tile.shelf){
      if(await ask('移除内置图片？','「'+tile.name+'」将从此类图片选项中移除。已使用它的文章、首页和摄影页都不变。','确认移除')){
        await setOmitted(role,[...(profile.omitted?.[role]??[]),tile.id]);
      }
      return;
    }
    if(!await ask('删除图片？','将从'+(localhost?'本地副本':shelf.private?'私有仓库':'公开仓库')+'删除「'+tile.name+'」。仍在使用的图片不会删除。','确认删除'))return;
    await pending('正在检查图片引用…',async()=>{
      await checkUsage(shelf,tile.id);
      const removal={path:'public/'+tile.id,remove:true as const};
      shelf.state=await shelf.source.save([removal],'Remove unused artwork');
      rememberArt(shelf,[removal]);
      artSaved(shelf,'图片已删除。');
    });
  });
}
async function setOmitted(role:Role,ids:string[]){
  await pending('正在更新图片选项…',async()=>{
    const next={...profile,omitted:{...profile.omitted,[role]:ids}};
    published.state=await source.save([{path:settings,value:JSON.stringify(next,null,2)+'\n'}],'Update available artwork');
    profile=next;
    artSaved(published,'图片选项已更新。');
  });
}
function bindGallery(){
  async function manage(scope?:string){
    if(!await discard())return;
    if(scope)input('art-scope').value=scope;
    show('art');
  }
  button('art-tab').onclick=()=>manage();
  for(const b of document.querySelectorAll<HTMLButtonElement>('[data-manage]')){
    b.onclick=()=>manage(b.dataset.manage==='feature'&&input('visibility').value==='private'?'private':b.dataset.manage);
  }
  input('art-scope').onchange=()=>{notice();refreshGallery()};
  button('restore-art').onclick=async()=>{
    if(await ask('恢复内置图片？','恢复这个列表中已移除的内置选项，不会替换当前使用的图片。','恢复选项'))await setOmitted(artScope().role,[]);
  };
  const picker=input('art-file');
  button('upload-art').onclick=()=>picker.click();
  picker.onchange=async()=>{
    const files=Array.from(picker.files??[]);
    picker.value='';
    if(!files.length)return;
    const {role,shelf}=artScope();
    const label=files.length+' 张'+(role==='background'?'背景图':'文章代表图');
    if(!(shelf.private?await ask('添加私密代表图？',label+'将存入私有仓库。','确认保存'):await confirmSave(label)))return;
    await pending('正在压缩并保存图片…',async()=>{
      const changes=[];
      let size=0;
      for(const file of files){
        const data=await compress(file);
        size+=data.length;
        if(size>45000000)throw Error('本次图片总量过大，请分批添加。');
        changes.push(asChange(newUpload(role,data)));
      }
      shelf.state=await shelf.source.save(changes,'Add '+role+' artwork');
      rememberArt(shelf,changes);
      artSaved(shelf,'已添加 '+label+'。');
    });
  };
}
function start(){
  bindTheme(previewTheme);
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
    dirty=false;source.close();vault?.source.close();location.replace(url('admin/'));
  };
  button('appearance').onclick=async()=>{if(el('profile').hidden&&await discard())show('profile')};
  button('writing').onclick=button('back').onclick=async()=>{if(await discard())show('library')};
  button('revert').onclick=async()=>{if(await discard())show('profile')};
  input('filter').oninput=list;
  input('category-filter').onchange=list;
  input('visibility-filter').onchange=list;
  input('visibility').onchange=()=>{
    renderPictures();
    visibility();
  };
  bindGallery();
  button('remove-entry').onclick=deleteArticle;
  el('entries').addEventListener('click',event=>{
    const row=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-key]');
    if(row)void pending('正在读取文章…',()=>openEntry(row.dataset.key!,row.dataset.private==='true'?vault:published));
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
        published.state=await source.save(changes,'Update blog profile and appearance');
        profile=data;
        dirty=false;
        rememberUploads(profile);
        rememberArt(published,changes);
        configure(published,vault,profile);
        fillProfile(profile);
        saved('');
      });
    }catch(error){failure(error)}
  };
  button('create').onclick=()=>{
    startEditor(null,'');input('title').focus();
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
      const target=input('visibility').value==='private'?vault:published;
      if(!target)throw Error('私有仓库不可用，未保存文章。');
      const moving=editing&&editing.shelf!==target;
      if((isNew||moving)&&Object.hasOwn(target.state.files,notePath(key)))throw Error('该链接已存在，请更换永久链接名。');
      const images=inlineChanges(raw);
      const feature=featureUpload();
      const label='《'+title.title+'》'+(images.length?'及 '+images.length+' 张插图':'')+(feature?'和代表图':'')+(attachment?'和 PDF 全文':'');
      const confirmed=target.private?
        await ask('保存为仅自己可见？',label+'将存入私有仓库。'+(moving?'随后下架公开版。公开仓库中的历史记录和原有附件仍可访问。':''),'确认保存'):
        await confirmSave(label+(moving?'及其私有附件将对所有人公开，随后移除私有副本。文章':''));
      if(!confirmed)return;
      await pending('正在保存文章…',async()=>{
        const warning=await storeDocument(target,editing,title,raw,[...images,...(feature?[feature]:[]),...(attachment?[attachment]:[])]);
        editing=null;
        input('filter').value='';input('category-filter').value='';input('visibility-filter').value='';
        show('library');
        if(warning)notice(warning,true);
        else if(target.private)notice(moving?'私有副本已保存。公开页面将在部署完成后下架。':'已保存到私有仓库，仅自己可见。');
        else saved(title.sample&&!profile.showSamples?'':key+'/');
      });
    }catch(error){failure(error)}
  };
  window.addEventListener('beforeunload',e=>{if(dirty||busy)e.preventDefault()});
  window.addEventListener('pagehide',()=>{source?.close();vault?.source.close()});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
}
start();
