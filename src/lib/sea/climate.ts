import { view } from './sky';
import { water } from './surf';

const seasons={spring:'春',summer:'夏',autumn:'秋',winter:'冬'};
const phases={dawn:'清晨',day:'白昼',dusk:'黄昏',night:'星夜'};
type Season=keyof typeof seasons;
type Phase=keyof typeof phases;
type Choice={season:Season|'auto';phase:Phase|'auto'};
type Weather={season:Season;phase:Phase};
type Brush=CanvasRenderingContext2D;
const key='quinny.sea.climate';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const random=(seed:number)=>{const v=Math.sin(seed*123.77)*43758.546;return v-Math.floor(v)};

function preferences():Choice{
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'{}');
    return {season:Object.hasOwn(seasons,saved.season)?saved.season:'auto',
      phase:Object.hasOwn(phases,saved.phase)?saved.phase:'auto'};
  }catch{return {season:'auto',phase:'auto'}}
}
function current(choice:Choice):Weather{
  const now=new Date();
  const calendar:Season[]=['winter','spring','summer','autumn'];
  const season=choice.season==='auto'?calendar[Math.floor((now.getMonth()+1)%12/3)]:choice.season;
  const hours=now.getHours()+now.getMinutes()/60;
  const phase=choice.phase==='auto'?
    hours<5?'night':hours<8?'dawn':hours<17?'day':hours<19?'dusk':'night':choice.phase;
  return {season,phase};
}

function glow(ctx:Brush,x:number,y:number,r:number,color:string){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,'transparent');
  ctx.fillStyle=light;
  ctx.fillRect(x-r,y-r,2*r,2*r);
}

// Change the pigments once per landscape. Use the daylight colors as a mask
// to find foliage even when the lighthouse windows and sky are illuminated.
function landscape(sheet:HTMLCanvasElement,day:HTMLImageElement,night:HTMLImageElement,{season,phase}:Weather){
  sheet.width=Math.min(1774,Math.round(day.width*Math.min(devicePixelRatio,2))||887);
  sheet.height=Math.round(sheet.width/2);
  const w=sheet.width,h=sheet.height;
  const ctx=sheet.getContext('2d',{willReadFrequently:true})!;
  const read=(image:HTMLImageElement)=>{
    ctx.drawImage(image,0,0,w,h);
    return ctx.getImageData(0,0,w,h);
  };
  const light=read(day);
  const dark=phase==='night',setting=phase==='dusk',rising=phase==='dawn';
  const frame=dark?read(night):light;
  const pix=frame.data;
  const patches=season==='spring'||season==='winter'?new Uint8Array(w*h):null;
  const sun=setting?366:405;
  for(let j=0;j<h;j++){
    const y=j*view.height/h;
    const height=clamp(y/290);
    const warmth=height*height;
    for(let i=0;i<w;i++){
      const k=(j*w+i)*4,x=i*view.width/w;
      const r=light.data[k],g=light.data[k+1],b=light.data[k+2];
      let red=pix[k],green=pix[k+1],blue=pix[k+2];
      const luma=(r+2*g+b)/4;
      const leaves=x>353&&y>70?clamp((g-b-4)/31)*clamp((g-r+48)/40):0;
      if(patches)patches[j*w+i]=g>b+35&&r<g+22?1:0;
      if(season==='autumn'){
        const gold=leaves*(dark?.48:.83);
        red+=gold*(29+.44*g);
        green-=gold*(g-r>24?32:12);
        blue-=gold*16;
        if(!dark){red+=8;green+=1;blue-=5}
      }else if(season==='winter'){
        const snow=clamp(leaves*1.35+((x>706&&x<812&&y>183&&y<222&&r>g+45)?clamp((r-128)/62):0));
        const thick=snow*clamp((luma-35)/86);
        const white=(dark?.52:1)*(130+luma*.61);
        const grey=.18*(red+green+blue)/3;
        red=(red*.76+grey)*(1-thick)+(white-16)*thick;
        green=(green*.86+grey)*(1-thick)+(white-3)*thick;
        blue=(blue*.85+grey+12)*(1-thick)+(white+(dark?54:14))*thick;
      }else if(season==='spring'){
        red+=leaves*12+(dark?2:12);
        green+=leaves*14+(dark?2:9);
        blue+=leaves*8+(dark?4:5);
      }
      if(setting||rising){
        const sky=clamp((294-y)/26)*(x<420?1:clamp((b-r+14)/36))*clamp((b-g+9)/23);
        const level=(r+g+b)/765;
        const horizon=sky*(.25+warmth*.75);
        const warmthOnStone=clamp((r-b+48)/80);
        if(setting){
          red=red*.86+23+warmthOnStone*26+horizon*129;
          green=green*.58+warmthOnStone*17+horizon*51;
          blue=blue*.67+19+sky*18-horizon*85;
        }else{
          red=red*.86+19+horizon*100+level*16;
          green=green*.78+24+horizon*28;
          blue=blue*.82+28-horizon*38;
        }
      }
      pix[k]=red;pix[k+1]=green;pix[k+2]=blue;
    }
  }
  ctx.putImageData(frame,0,0);
  ctx.scale(w/view.width,h/view.height);
  if(setting||rising){
    const y=setting?259:224;
    ctx.globalCompositeOperation='screen';
    glow(ctx,sun,y,178,setting?'#ff8315ed':'#ffbc76d0');
    glow(ctx,sun,y,57,'#ffb139e0');
    ctx.fillStyle='#fff4b9';
    ctx.beginPath();ctx.arc(sun,y,setting?16:13,0,Math.PI*2);ctx.fill();
    ctx.globalCompositeOperation='source-over';
  }
  if(dark){
    glow(ctx,501,63,52,'#9bcdff50');
    ctx.beginPath();
    ctx.arc(501,63,11,-1.55,1.05,true);
    ctx.bezierCurveTo(496,70,493,59,501,52);
    ctx.fillStyle='#fff8d8';ctx.fill();
  }
  // Wildflowers and snow settle on the same fine brush strokes as the grass.
  if(patches){
    for(let n=1;n<2700;n++){
      const x=416+random(n+87)*470,y=175+random(n+37)*268;
      const k=Math.floor(y*h/view.height)*w+Math.floor(x*w/view.width);
      if(!patches[k]||y<235&&x<780)continue;
      const size=.42+random(n)*Math.max(.5,(y-220)/100);
      ctx.fillStyle=season==='winter'?(dark?'#e6f2ff80':'#ffffffac'):
        (['#fa95a7','#fff2dd','#ffccdd','#f59fb3'][n%4]+(dark?'88':'ec'));
      ctx.beginPath();ctx.ellipse(x,y,size*1.3,size*.57,-.47,0,Math.PI*2);ctx.fill();
    }
  }
}

function atmosphere(ctx:Brush,t:number,{season,phase}:Weather){
  const night=phase==='night';
  ctx.save();
  if(phase==='dawn'||phase==='dusk'){
    ctx.save();ctx.clip(water);
    ctx.fillStyle=phase==='dusk'?'#8a315445':'#ffb38a18';
    ctx.fillRect(0,305,670,139);
    for(let i=1;i<76;i++){
      const depth=random(i+2);
      const x=(phase==='dusk'?364:396)+(random(i+830)-.5)*(172*depth+94);
      const y=310+depth*126+Math.sin(i+t*1.1)*2;
      ctx.fillStyle='#ffe6aa';ctx.globalAlpha=.33+.26*Math.sin(i+t*2);
      ctx.fillRect(x,y,3+16*random(i+8),.6+depth*1.1);
    }
    ctx.restore();
  }
  if(night){
    for(let i=1;i<38;i++){
      const x=60+random(i)*808,y=4+random(i+40)*115;
      if(Math.abs(x-639)<40||x>750&&y>75)continue;
      ctx.globalAlpha=.45+.4*Math.sin(i+t*.95);
      ctx.fillStyle='#f6f8ff';
      ctx.fillRect(x,y,1.3,1.3);
    }
  }
  if(season==='summer'){
    if(night)for(let i=1;i<=14;i++){
      const x=492+random(i)*380+Math.cos(i+t*.54)*12;
      const y=235+random(i+5)*126+Math.sin(i*3+t*.7)*10;
      ctx.globalAlpha=.47+.43*Math.sin(t*1.5+i);
      glow(ctx,x,y,5,'#fff468');
      ctx.fillStyle='#fff9bc';ctx.fillRect(x,y,1.6,1.6);
    }
    ctx.restore();return;
  }
  const snow=season==='winter';
  const count=snow?145:season==='spring'?24:16;
  for(let n=1;n<=count;n++){
    const depth=random(n+11);
    const speed=(snow?14:10)+depth*25;
    const a=n*15+t*(.75+depth*.72);
    const y=(random(n+73)*484+t*speed)%484-20;
    const x=915-(random(n+180)*960+t*speed*(snow?.45:1.27))%960+Math.sin(a)*11;
    const size=(snow?.55:1.1)+depth*(snow?1.65:2.8);
    ctx.globalAlpha=(.33+depth*.56)*(night&&!snow?.72:1);
    ctx.fillStyle=snow?'#fff':season==='spring'?['#ffb8c7','#fff1f0','#ffdae0'][n%3]:['#ed982a','#b14c21','#ffa944'][n%3];
    ctx.beginPath();
    ctx.ellipse(x,y,size,size*(snow?.87:.17+.41*Math.abs(Math.sin(a*.86))),a,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}

export function climate(root:HTMLElement,sync:()=>void){
  const button=root.querySelector<HTMLButtonElement>('.climate')!;
  const panel=root.querySelector<HTMLElement>('.climate-panel')!;
  const day=root.querySelector<HTMLImageElement>('.summer')!;
  const night=root.querySelector<HTMLImageElement>('.evening')!;
  let choice=preferences(),weather=current(choice);
  const sheet=root.querySelector<HTMLCanvasElement>('.landscape')!;
  let signature='';
  sheet.addEventListener('contextrestored',()=>{signature='';sync()});
  function place(){
    if(!panel.matches(':popover-open'))return;
    const box=button.getBoundingClientRect(),width=panel.offsetWidth,height=panel.offsetHeight;
    panel.style.left=Math.max(10,Math.min(innerWidth-width-10,box.right-width+44))+'px';
    panel.style.top=(box.bottom+height+18<innerHeight?box.bottom+5:Math.max(8,box.top-height-6))+'px';
  }
  function refresh(){
    weather=current(choice);
    const {season,phase}=weather;
    root.dataset.season=season;
    root.dataset.phase=phase;
    const label=seasons[season]+' · '+phases[phase];
    button.querySelector('span')!.textContent=label;
    button.setAttribute('aria-label','切换灯塔风景，当前为'+label);
    root.querySelector('.panorama')!.setAttribute('aria-label',label+'，海鸥掠过海湾，红顶白塔照亮海面。');
    for(const item of panel.querySelectorAll('button[data-season-choice],button[data-phase-choice]')){
      item.setAttribute('aria-pressed',String(item.getAttribute('data-season-choice')===choice.season||
        item.getAttribute('data-phase-choice')===choice.phase));
    }
    place();
  }
  panel.onclick=event=>{
    const target=(event.target as Element).closest('button');
    if(!target)return;
    const {seasonChoice,phaseChoice}=target.dataset;
    if(seasonChoice)choice.season=seasonChoice as Choice['season'];
    else if(phaseChoice)choice.phase=phaseChoice as Choice['phase'];
    else choice={season:'auto',phase:'auto'};
    try{localStorage.setItem(key,JSON.stringify(choice))}catch{}
    refresh();sync();
  };
  panel.addEventListener('toggle',place);
  window.addEventListener('resize',place);
  window.addEventListener('scroll',place,{passive:true});
  window.addEventListener('storage',event=>{if(event.key===key){choice=preferences();refresh();sync()}});
  window.addEventListener('pageshow',()=>{refresh();sync()});
  document.addEventListener('visibilitychange',refresh);
  window.setInterval(()=>{
    const old=weather;
    refresh();
    if(old.season!==weather.season||old.phase!==weather.phase)sync();
  },60000);
  for(const image of [day,night])image.addEventListener('load',sync);
  if(typeof panel.showPopover==='function')button.hidden=false;
  refresh();
  return {
    get dark(){return weather.phase==='night'},
    prepare(){
      const {season,phase}=weather;
      day.loading='eager';
      if(phase==='night')night.loading='eager';
      const next=[season,phase,day.currentSrc,phase==='night'?night.currentSrc:''].join('|');
      if(signature===next)return;
      if(!day.naturalWidth||phase==='night'&&!night.naturalWidth)return;
      signature=next;
      try{
        landscape(sheet,day,night,weather);
        sheet.hidden=false;
      }catch{sheet.hidden=true}
    },
    paint(ctx:Brush,time:number){
      atmosphere(ctx,time,weather);
    }
  };
}
