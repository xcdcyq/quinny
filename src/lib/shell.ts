import { bindTheme } from './theme';
const menu = document.querySelector<HTMLButtonElement>('.menu-mobile')!;
const navigation = document.querySelector<HTMLElement>('#navigation')!;
const dialog = document.querySelector<HTMLDialogElement>('#search')!;
const input = dialog.querySelector('input')!;
const results = document.querySelector<HTMLElement>('#results')!;

function setMenu(open: boolean) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
}
menu.onclick = () => setMenu(!navigation.classList.contains('is-open'));
document.addEventListener('click', event => {
  if (!(event.target as Element).closest('.mast')) setMenu(false);
});
bindTheme();

type Result = { title:string; href:string; content:string; category:string; date:string; group:string; tags:string[] };
let index:Result[]|undefined;
const filters=dialog.querySelectorAll<HTMLButtonElement>('button[data-group]');
let group='';
let active=-1;
function highlight(node:HTMLElement,copy:string,terms:string[]){
  if(!terms.length){node.textContent=copy;return}
  const lower=copy.toLowerCase();
  let start=0;
  while(start<copy.length){
    let next=copy.length,length=0;
    for(const term of terms){
      const i=lower.indexOf(term,start);
      if(i>=0&&i<next){next=i;length=term.length}
    }
    node.append(copy.slice(start,next));
    if(!length)break;
    const mark=document.createElement('mark');
    mark.textContent=copy.slice(next,next+length);
    node.append(mark);
    start=next+length;
  }
}
function renderResults(){
  if(!index)return;
  const terms=[...new Set(input.value.trim().toLowerCase().split(/\s+/).filter(Boolean))].slice(0,12);
  const matches=[];
  for(const item of index){
    if(group&&item.group!==group)continue;
    if(!group&&!terms.length&&['travel','bookshelf'].includes(item.group))continue;
    const title=item.title.toLowerCase(),body=item.content.toLowerCase();
    const meta=[item.category,...item.tags,item.date].join(' ').toLowerCase();
    let score=0;
    for(const term of terms){
      const hit=body.indexOf(term);
      if(title.includes(term))score+=title===term?20:8;
      else if(meta.includes(term))score+=4;
      else if(hit>=0)score++;
      else {score=-1;break}
    }
    if(score>=0)matches.push({item,score});
  }
  matches.sort((a,b)=>b.score-a.score||b.item.date.localeCompare(a.item.date));
  results.replaceChildren();
  results.scrollTop=0;active=-1;
  const status=document.createElement('p');
  status.textContent=!matches.length?'没有找到相关内容，试试其他词或栏目。':terms.length?'找到 '+matches.length+' 条结果':group==='bookshelf'?'书架选阅':group==='travel'?'旅行地点':'最近发布';
  results.append(status);
  for(const {item} of terms.length?matches:matches.slice(0,5)){
    const link=document.createElement('a');
    link.href=item.href;
    const category=document.createElement('small'),title=document.createElement('b');
    highlight(category,item.category+'　'+item.date,terms);
    highlight(title,item.title,terms);
    link.append(category,title);
    if(terms.length){
      const excerpt=document.createElement('span');
      const label=(item.title+' '+item.category+' '+item.date).toLowerCase();
      const focus=terms.filter(term=>!label.includes(term));
      const text=item.content.replace(/\$\$.*?\$\$|\$[^$]+\$/g,'〔公式〕').replace(/(?:〔公式〕\s*){2,}/g,'〔公式〕 ');
      const keyword=focus.find(term=>text.toLowerCase().includes(term))??focus.find(term=>item.content.toLowerCase().includes(term));
      const copy=keyword&&!text.toLowerCase().includes(keyword)?item.content:text;
      const offset=keyword?copy.toLowerCase().indexOf(keyword):0;
      const start=Math.max(0,offset-32),stop=start+100;
      const snippet=(start?'…':'')+copy.slice(start,stop)+(stop<copy.length?'…':'');
      const tags=item.tags.filter(t=>focus.some(term=>t.toLowerCase().includes(term)&&!snippet.toLowerCase().includes(term)));
      highlight(excerpt,(tags.length?'#'+tags.join(' #')+'　':'')+snippet,terms);
      link.append(excerpt);
    }
    link.onclick=()=>dialog.close();
    results.append(link);
  }
}
for(const button of filters)button.onclick=()=>{
  group=button.dataset.group!;
  for(const filter of filters)filter.setAttribute('aria-pressed',String(filter===button));
  renderResults();
};
dialog.querySelector('form')!.onsubmit=e=>{e.preventDefault()};
dialog.querySelector<HTMLButtonElement>('form button')!.onclick=()=>dialog.close();
input.onkeydown=event=>{
  if(event.isComposing)return;
  const rows=results.querySelectorAll('a');
  if(!rows.length)return;
  if(event.key==='Enter'){
    event.preventDefault();
    rows[Math.max(active,0)].click();
  }else if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();
    rows[active]?.removeAttribute('data-active');
    active=event.key==='ArrowDown'?(active+1)%rows.length:active<=0?rows.length-1:active-1;
    rows[active].setAttribute('data-active','');
    rows[active].scrollIntoView({block:'nearest'});
  }
};
async function showSearch() {
  setMenu(false);
  dialog.showModal();
  input.focus();
  if (!index) {
    results.textContent = '正在载入…';
    try {
      const response = await fetch(dialog.dataset.index!);
      if (!response.ok) throw new Error();
      index = await response.json();
    } catch {
      results.textContent = '暂时无法载入索引，请关闭后重试。';
    }
  }
  renderResults();
}
document.querySelector<HTMLButtonElement>('[data-search]')!.onclick = showSearch;
input.oninput = renderResults;
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    setMenu(false);
    menu.focus();
  }
  if ((event.key === '/' || ((event.ctrlKey || event.metaKey) && event.key === 'k')) &&
      !document.querySelector('dialog[open]') && !(event.target as Element)?.closest('input,textarea,[contenteditable]')) {
    event.preventDefault();
    showSearch();
  }
});
