const reader = document.querySelector<HTMLElement>('.reading')!;
const progress = document.querySelector<HTMLElement>('.progress')!;
const smaller = document.querySelector<HTMLButtonElement>('#smaller')!;
const larger = document.querySelector<HTMLButtonElement>('#larger')!;
const immersive = document.querySelector<HTMLButtonElement>('#immersive')!;
const paper = document.querySelector<HTMLButtonElement>('#paper')!;
const root = document.documentElement;
const positionKey = 'position.' + reader.dataset.chapter;
const themes = ['light','sepia','dark'];
function read(key:string) { try { return localStorage.getItem(key); } catch {return null;} }
function save(key:string, value:string) { try {localStorage.setItem(key,value);} catch {} }

let size = Number(read('reader.size')) || (matchMedia('(max-width:650px)').matches ? 18 : 19);
function resize(delta:number) {
  size = Math.min(28,Math.max(15,size + delta));
  reader.style.setProperty('--font-size',size+'px');
  smaller.disabled = size<=15;
  larger.disabled = size>=28;
  if (delta) save('reader.size',String(size));
}
resize(0);
smaller.onclick = () => resize(-1);
larger.onclick = () => resize(1);
const preference = read('reader.theme');
if (preference && themes.includes(preference)) root.dataset.theme=preference;
paper.onclick = () => {
  const next = (themes.indexOf(root.dataset.theme || 'light')+1)%themes.length;
  root.dataset.theme = themes[next];
  save('reader.theme',themes[next]);
};
immersive.onclick = () => {
  const active = root.classList.toggle('immersive');
  immersive.setAttribute('aria-pressed',String(active));
  immersive.title = active ? '退出沉浸阅读' : '沉浸阅读';
  immersive.setAttribute('aria-label',immersive.title);
};
document.addEventListener('keydown',event => {
  if (event.key==='Escape' && root.classList.contains('immersive')) immersive.click();
});

function maximum() { return Math.max(1,root.scrollHeight - window.innerHeight); }
function update() {
  const value=Math.min(1,Math.max(0,window.scrollY / maximum()));
  progress.style.transform='scaleX('+value+')';
  save(positionKey,String(value));
}
async function init() {
  const ratio=Number(read(positionKey));
  await document.fonts.ready;
  if (ratio>0 && !location.hash && window.scrollY===0) window.scrollTo(0,maximum()*ratio);
  save('book.'+reader.dataset.book,reader.dataset.chapter!);
  update();
  let timer:number;
  window.addEventListener('scroll',() => {
    clearTimeout(timer);
    timer=window.setTimeout(update,100);
  },{passive:true});
  window.addEventListener('pagehide',update);
}
void init();
