import { positions, savePosition } from './bookmarks';

const sheet=document.querySelector<HTMLElement>('.sheet')!;
const path=location.pathname;
const old=positions().find(v=>v.path===path);
const content=sheet.querySelector<HTMLElement>('.prose')!;
const end=sheet.querySelector<HTMLElement>('.siblings')!;
const line=document.getElementById('read-line')!;
const resume=document.getElementById('resume-article')!;
const percent=document.querySelectorAll<HTMLElement>('[data-percent]');
const floating=document.getElementById('read-tools')!;
const toc=sheet.querySelector('details');
const headings=[...content.querySelectorAll<HTMLElement>('h2[id],h3[id],h4[id]')];
const links=[...sheet.querySelectorAll<HTMLAnchorElement>('[data-section]')];
const rail=sheet.querySelector<HTMLElement>('aside nav');
const drawer=document.querySelector<HTMLDialogElement>('#read-outline');
const indexButton=document.getElementById('read-index');
let top:number[]=[],limit=1,last=-2,frame=0,timeout=0;
const inset=52;
let moved=false;
function measure(){
  top=headings.map(h=>h.getBoundingClientRect().top+scrollY-inset);
  limit=Math.max(1,end.getBoundingClientRect().top+scrollY-innerHeight+36);
}
function current(){
  let i=top.length-1;
  while(i>=0&&top[i]>scrollY+2)i--;
  return i;
}
function ratio(){return Math.min(1,Math.max(0,scrollY/limit))}
function paint(){
  frame=0;
  const i=current();
  line.style.transform='scaleX('+ratio()+')';
  for(const counter of percent)counter.textContent=Math.round(ratio()*100)+'%';
  floating.hidden=scrollY<250;
  if(i===last)return;
  last=i;
  for(const a of links){
    if(i>=0&&a.dataset.section===headings[i].id){
      a.setAttribute('aria-current','location');
      if(rail&&rail.contains(a)){
        const r=rail.getBoundingClientRect(),b=a.getBoundingClientRect();
        if(b.top<r.top+45||b.bottom>r.bottom-15)rail.scrollTop+=b.top-r.top-rail.clientHeight*.36;
      }
    }else a.removeAttribute('aria-current');
  }
}
function save(){
  if(!moved||document.hidden&&scrollY===0||limit<innerHeight*.35)return;
  const i=current();
  const start=top[i]??0,stop=top[i+1]??limit;
  const offset=Math.min(1,Math.max(0,(scrollY-start)/Math.max(1,stop-start)));
  if(scrollY>40)savePosition({path,section:headings[i]?.id||'',ratio:ratio(),offset,time:Date.now()});
}
function jump(){
  if(!old)return;
  measure();
  const i=headings.findIndex(h=>h.id===old.section);
  const y=i<0?old.ratio*limit:top[i]+old.offset*((top[i+1]??limit)-top[i]);
  resume.hidden=true;
  scrollTo({top:Math.min(y,limit),behavior:'instant'});
}
if(old){
  resume.hidden=false;
  resume.textContent='接着读 · '+Math.round(old.ratio*100)+'%';
  resume.onclick=jump;
}
if(drawer&&indexButton){
  indexButton.onclick=()=>{
    drawer.showModal();
    drawer.querySelector('[aria-current]')?.scrollIntoView({block:'center'});
  };
  drawer.onclick=e=>{
    if(e.target===drawer||(e.target as Element).closest('button,a'))drawer.close();
  };
}
toc?.addEventListener('click',e=>{
  if((e.target as Element).closest('a'))toc.open=false;
});
function resize(){measure();paint()}
new ResizeObserver(resize).observe(sheet);
window.addEventListener('resize',resize);
window.addEventListener('scroll',()=>{
  moved=true;
  if(!frame)frame=requestAnimationFrame(paint);
  clearTimeout(timeout);timeout=window.setTimeout(save,260);
},{passive:true});
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
resize();
const query=new URL(location.href);
if(query.searchParams.has('resume')&&!location.hash&&old){
  query.searchParams.delete('resume');
  history.replaceState(history.state,'',query);
  window.addEventListener('load',async()=>{
    await document.fonts.ready;
    if(!moved)jump();
  },{once:true});
}
