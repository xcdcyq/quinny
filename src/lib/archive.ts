const root=document.querySelector<HTMLElement>('.archive')!;
const find=<T extends HTMLElement=HTMLElement>(selector:string,scope:ParentNode=root)=>scope.querySelector<T>(selector)!;
const all=<T extends HTMLElement=HTMLElement>(selector:string,scope:ParentNode=root)=>Array.from(scope.querySelectorAll<T>(selector));
const samples=root.querySelector<HTMLInputElement>('#archive-samples');
const summary=find('#archive-brief'),order=find('#archive-order'),reset=find('#archive-reset');
const filters=all('.archive-filter').map(group=>({
  key:group.dataset.filterKey as 'year'|'topic',
  select:find<HTMLSelectElement>('select',group),
  options:all<HTMLButtonElement>('button',group)
}));
const volumes=all('.volume').map(el=>({
  el,year:el.dataset.year!,months:all<HTMLButtonElement>('[data-month]',el),
  rows:all('article',el).map(row=>({
    el:row,year:row.dataset.day!.slice(0,4),month:row.dataset.day!.slice(5,7),
    topics:JSON.parse(row.dataset.topics!) as string[],sample:row.dataset.sample==='true',
    details:find('.archive-details',row)
  }))
}));
const rows=volumes.flatMap(v=>v.rows);
type State={year:string;topic:string;month:string;examples:boolean;oldest:boolean;brief:boolean};
function fromLocation():State{
  const params=new URLSearchParams(location.search);
  const available=rows.filter(row=>!row.sample||params.get('examples')==='1');
  const value=(key:string)=>params.get(key)||'';
  const topic=available.some(row=>row.topics.includes(value('topic')))?value('topic'):'';
  const subset=available.filter(row=>!topic||row.topics.includes(topic));
  const year=subset.some(row=>row.year===value('year'))?value('year'):'';
  const month=year&&subset.some(row=>row.year===year&&row.month===value('month'))?value('month'):'';
  return {year,topic,month,examples:!!samples&&params.get('examples')==='1',oldest:value('order')==='asc',brief:value('view')==='summary'};
}
let state=fromLocation();
let previousOrder=false;
function apply(){
  const {year,month,topic,examples,oldest,brief}=state;
  const available=rows.filter(r=>examples||!r.sample);
  if(samples)samples.checked=examples;
  for(const {key,select,options} of filters){
    const counts=new Map<string,number>();
    let total=0;
    for(const row of available){
      if(key==='year'&&topic&&!row.topics.includes(topic))continue;
      if(key==='topic'&&year&&row.year!==year)continue;
      total++;
      for(const value of key==='year'?[row.year]:row.topics)counts.set(value,(counts.get(value)??0)+1);
    }
    options.forEach((button,index)=>{
      const value=button.dataset.value!;
      const count=value?counts.get(value)??0:total;
      const option=select.options[index];
      button.hidden=option.hidden=option.disabled=!!value&&!count;
      button.setAttribute('aria-pressed',String(value===state[key]));
      find('small',button).textContent=String(count).padStart(2,'0');
      option.text=find('span',button).textContent+' · '+count;
    });
    select.value=state[key];
  }
  if(oldest!==previousOrder){
    for(const volume of volumes){
      const ordered=oldest?[...volume.rows].reverse():volume.rows;
      find('.archive-entries',volume.el).append(...ordered.map(row=>row.el));
    }
    find('#volumes').append(...(oldest?[...volumes].reverse():volumes).map(v=>v.el));
    previousOrder=oldest;
  }
  let total=0;
  const sections=new Map<string,number>();
  for(const volume of volumes){
    const counts=new Map<string,number>();
    let found=0;
    for(const row of volume.rows){
      const eligible=(examples||!row.sample)&&(!year||year===row.year)&&(!topic||row.topics.includes(topic));
      if(eligible)counts.set(row.month,(counts.get(row.month)??0)+1);
      row.el.hidden=!eligible||!!month&&row.month!==month;
      row.details.hidden=!brief;
      if(!row.el.hidden){
        found++;
        const section=row.el.dataset.section!;
        sections.set(section,(sections.get(section)??0)+1);
      }
    }
    volume.el.hidden=found===0;
    if(!found)continue;
    total+=found;
    find('.volume-heading span',volume.el).textContent=(month?Number(month)+' 月 · ':'')+found+' 篇';
    find('.calendar',volume.el).hidden=false;
    const peak=Math.max(1,...counts.values());
    for(const button of volume.months){
      const id=button.dataset.month!;
      const count=counts.get(id)??0;
      const label=volume.year+' 年 '+Number(id)+' 月 · '+count+' 篇';
      button.disabled=!count;
      button.title=label;
      button.setAttribute('aria-label',label);
      button.setAttribute('aria-pressed',String(id===month));
      button.style.setProperty('--height',(count?3+Math.round(21*count/peak):1)+'px');
    }
  }
  find('#archive-count').textContent=[year?year+' 年'+(month?' '+Number(month)+' 月':''):'',topic,'共 '+total+' 篇'].filter(Boolean).join(' · ');
  if(sections.size>1&&!month){
    const detail=document.createElement('span');
    detail.textContent=Object.entries({blog:'博客',research:'科研',literature:'文学'}).filter(([section])=>sections.has(section))
      .map(([section,name])=>name+' '+sections.get(section)).join(' · ');
    find('#archive-count').append(detail);
  }
  find('#archive-empty').hidden=!!total;
  reset.hidden=!year&&!month&&!topic;
  order.setAttribute('aria-pressed',String(oldest));
  summary.setAttribute('aria-pressed',String(brief));
  find('span',order).textContent=oldest?'从旧到新':'从新到旧';
  find('span',summary).textContent=brief?'收起摘要':'显示摘要';
}
function update(next:Partial<State>,reposition=false){
  const s={...state,...next};
  const target=new URL(location.href);
  target.search='';
  for(const [key,value] of Object.entries({year:s.year,month:s.month,topic:s.topic,
    order:s.oldest?'asc':'',view:s.brief?'summary':'',examples:s.examples?'1':''})){
    if(value)target.searchParams.set(key,value);
  }
  if(target.href!==location.href)history.pushState(null,'',target);
  state=fromLocation();
  apply();
  if(reposition&&find('.archive-toolbar').getBoundingClientRect().top<0){
    find('.archive-toolbar').scrollIntoView({block:'start'});
    find('#archive-count').focus({preventScroll:true});
  }
}
for(const {key,select,options} of filters){
  select.onchange=()=>update({[key]:select.value,month:''},true);
  for(const b of options)b.onclick=()=>update({[key]:b.dataset.value,month:''},true);
}
for(const volume of volumes)for(const b of volume.months)b.onclick=()=>{
  const active=b.getAttribute('aria-pressed')==='true';
  update({year:volume.year,month:active?'':b.dataset.month},true);
};
for(const b of all('button[data-topic]'))b.onclick=()=>update({topic:b.dataset.topic,month:''},true);
if(samples)samples.onchange=()=>update({examples:samples.checked,month:''},true);
summary.onclick=()=>update({brief:!state.brief});
order.onclick=()=>update({oldest:!state.oldest});
reset.onclick=()=>update({year:'',topic:'',month:''});
window.addEventListener('popstate',()=>{state=fromLocation();apply()});
apply();
