import {input,el} from './forms';
import type {Personal} from '../lib/personal';
import type {Selection} from './personal';
import {references} from '../lib/references';
import {localhost} from './repository';

export function disclosure(key:string,raw:string,privateMode:boolean,moving:boolean,personal:Personal){
  const detail=[
    localhost?'本机预览副本 · 不提交到 GitHub':privateMode?'仅自己可见 · quinny-private':'公开可见 · quinny · 正文与附件会留在提交历史中',
    '文章路径　'+key
  ];
  const body=input('body').value;
  const images=Array.from(body.matchAll(/!\[([^\]\n]*)\]\(([^)\n]+)\)/g));
  const feature=input('picture').value;
  if(!privateMode&&!input('sample').checked&&key.startsWith('blog/')&&input('category').value.trim()==='摄影手记'){
    detail.push('摄影页同步　手记中的站内照片和自定义代表图会同时出现在摄影页和年度回顾。');
  }
  if(images.length){
    const captions=images.slice(0,6).map(m=>m[1]||m[2].split('/').pop()||'无说明');
    detail.push('正文插图　'+images.length+' 张 · '+captions.join('、')+(images.length>6?'…':''));
  }
  if(feature&&input('kind').value!=='literature')detail.push('文章代表图　'+(input('picture-alt').value||feature));
  const pdf=input('pdf-file').files?.[0]?.name||input('pdf-url').value;
  if(input('kind').value==='research'&&pdf)detail.push('PDF　'+pdf);
  const refs=references(body);
  if(refs.length)detail.push('站内引用　'+refs.join('、'));
  let scan=raw;
  if(!privateMode&&!el('article-links').hidden){
    const s:Selection=JSON.parse(input('article-personal').value);
    for(const g of ['books','places'] as const){
      const entries=[...personal[g],...s.added[g]].filter(i=>s[g].includes(i.id));
      for(const item of entries){
        const extra='lat' in item?' · '+item.when+' · 纬度 '+item.lat+'，经度 '+item.lng:
          (s.chapters?.[item.id]?' · '+s.chapters[item.id]:'');
        detail.push(('lat' in item?'地点　':'书目　')+item.title+extra+(item.image?' · 含配图':''));
        scan+='\n'+(item.caption??'');
      }
    }
    if(s.places.length)detail.push('注意　地址与精确坐标会公开显示。避免标记住所或其他私人地点。');
  }else if(privateMode){
    detail.push('本次不会发布书架、地点或年度回顾。');
  }
  if(moving&&privateMode)detail.push('注意　过去公开过的附件、提交历史和独立的书目、地点仍可能公开，需要另行管理。');
  if(moving&&!privateMode)detail.push('注意　私密文章及其引用的本地附件将转为公开。');
  if(input('sample').checked&&!privateMode)detail.push('注意　示例标记不提供隐私保护。');
  const flags=[
    [/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/,'邮箱'],
    [/(?:^|\D)1[3-9]\d{9}(?!\d)/,'手机号码'],
    [/(?:^|\D)\d{17}[\dXx](?!\d)/,'身份证号'],
    [/(?:github_pat_|gh[pousr]_|sk-[A-Za-z0-9_-]{16}|(?:token|password|api[_-]?key)\s*[:=]\s*\S+)/i,'凭据或密钥'],
    [/(?:[A-Za-z]:\\|\/Users\/|\/home\/)/,'本地文件路径']
  ] as const;
  const hits=flags.filter(([re])=>re.test(scan)).map(([,name])=>name);
  if(hits.length)detail.push('注意　可能含有'+hits.join('、')+'，请检查后再保存。');
  detail.push('只检查常见文本格式。请自行核对照片、PDF 和外部链接中的个人信息。');
  return detail;
}
