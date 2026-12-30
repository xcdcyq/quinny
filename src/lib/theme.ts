export function bindTheme(onChange?:(dark:boolean)=>void){
  const root=document.documentElement;
  const button=document.querySelector<HTMLButtonElement>('[data-theme-toggle]')!;
  const system=matchMedia('(prefers-color-scheme: dark)');
  function apply(value?:string|null){
    const dark=value==='dark'||(value!=='light'&&system.matches);
    root.dataset.theme=dark?'dark':'light';
    button.title=dark?'切换浅色模式':'切换深色模式';
    button.setAttribute('aria-label',button.title);
    onChange?.(dark);
  }
  function load(){
    try{apply(localStorage.getItem('quinny.theme'))}
    catch{apply(root.dataset.theme)}
  }
  button.onclick=()=>{
    apply(root.dataset.theme==='dark'?'light':'dark');
    try{localStorage.setItem('quinny.theme',root.dataset.theme!)}catch{}
  };
  window.addEventListener('storage',e=>{if(e.key==='quinny.theme'||!e.key)load()});
  system.addEventListener('change',load);
  window.addEventListener('pageshow',e=>{if(e.persisted)load()});
  load();
}
