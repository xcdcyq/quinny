import { button, el, text } from './forms';
import type { Document } from './library';
import { localhost, notePath, type Version } from './repository';
import { describe, type Deleted } from './recovery';

export function dateLabel(date:string){
  return new Date(date).toLocaleString('zh-CN',{hour12:false});
}
export async function showVersions(doc:Document,deleted:Deleted|undefined,apply:(raw:string)=>Promise<void>){
  const panel=el<HTMLDialogElement>('versions');
  const select=el<HTMLSelectElement>('version-list');
  const path=notePath(doc.key);
  const more=button('more-versions');
  const download=button('version-download');
  const restore=button('restore-version');
  const source=doc.shelf.source;
  let raw='',page=0,request=0;
  text('versions-heading',deleted?'回收站预览':'历史版本');
  text('restore-version',deleted?'恢复文章':'恢复此版');
  select.replaceChildren();
  button('version-close').onclick=()=>panel.close();
  function reset(){
    raw='';download.disabled=restore.disabled=true;
    text('version-status','正在读取…');text('version-body','');text('version-title','');
  }
  async function read(){
    const n=++request;
    reset();
    if(!select.value){text('version-status','还没有更早的保存记录。');return}
    try{
      const result=await source.at(path,select.value);
      if(n!==request||!panel.open)return;
      const {body,title}=describe(doc.key,result);
      text('version-title',title.title);
      text('version-body',body);
      const collision=deleted&&doc.shelf.state.files[path];
      const current=select.selectedOptions[0]?.dataset.current==='true';
      const missing=[...result.matchAll(/\bmedia\/feature-[a-f0-9-]{36}\.webp\b/g)].some(m=>!doc.shelf.state.files['public/'+m[0]]);
      text('version-status',collision?'链接已被占用，可下载后另存为新文章。':
        missing?'此版本引用的代表图已移除，请下载文稿并更换图片。':
        (current?'当前已保存版本 · ':'')+(doc.shelf.private?'仅自己可见':'公开')+' · '+title.day+' · '+body.length+' 字符 · Markdown 原文');
      raw=result;
      download.disabled=false;restore.disabled=!!collision||current||missing;
    }catch{
      if(n===request)text('version-status','此提交没有可读取的正文，可能是删除记录。请选择其他版本。');
    }
  }
  async function load(){
    more.disabled=true;
    try{
      const versions:Version[]=deleted?[{id:deleted.revision,date:deleted.date,message:'移入回收站前'}]:await source.history(path,page+1);
      if(!panel.open)return;
      page++;
      const first=select.length;
      for(const v of versions)select.add(new Option(dateLabel(v.date)+'　'+v.message,v.id));
      more.hidden=versions.length<20;
      if(versions.length){
        const latest=!first&&!deleted&&!localhost;
        if(latest){
          select.options[0].dataset.current='true';
          select.options[0].text='当前版本 · '+select.options[0].text;
        }
        select.selectedIndex=latest&&versions.length>1?1:first;
      }
      await read();
    }catch{text('version-status','无法读取历史，请检查网络或令牌权限。')}
    finally{more.disabled=false}
  }
  more.onclick=load;select.onchange=read;
  restore.onclick=()=>apply(raw);
  download.onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([raw],{type:'text/markdown;charset=utf-8'}));
    a.download=doc.key.split('/').pop()+'.md';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  more.hidden=true;reset();
  panel.onclose=()=>{request++;text('version-body','');text('version-title','');raw=''};
  panel.showModal();
  await load();
}
