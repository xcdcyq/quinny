type Point={lat:number;lng:number;title:string;id:string};
type Rect={x:number;y:number;w:number;h:number};
const wrap=(v:number)=>((v+180)%360+360)%360-180;
const bound=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const overlaps=(a:Rect,b:Rect)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;

export function atlas(root:HTMLElement,choose:(id:string)=>void,pick?:(lat:number,lng:number)=>void){
  const surface=root.querySelector<HTMLElement>('.map-surface')!;
  const land=root.querySelector<SVGGElement>('[data-land]')!;
  const markers=root.querySelector<HTMLElement>('.markers')!;
  const controls=root.querySelectorAll<HTMLButtonElement>('[data-zoom]');
  let picking=root.classList.contains('picker');
  let points:Point[]=[],active='',lat=36.5,lng=128,span=30,world=false;
  let sx=1,sy=1;
  let pins:{point:Point;pin:HTMLButtonElement;label:HTMLSpanElement}[]=[];
  function draw(){
    const w=surface.clientWidth,h=surface.clientHeight;
    if(!w||!h)return;
    sx=Math.max(w/360,Math.min(w/(span*1.15),h/(span*1.24)));
    sy=sx*1.24;
    const left=w/2-lng*sx,top=h/2+lat*sy;
    land.setAttribute('transform','translate('+left+' '+top+') scale('+sx/100+' '+sy/100+')');
    surface.style.setProperty('--coast-width',String(65/sx));
    const step=[.5,1,2,5,10,15,30,60].find(s=>s*sx>=42)??60;
    surface.style.setProperty('--step',step*sx+'px '+step*sy+'px');
    surface.style.setProperty('--origin',left+'px '+top+'px');
    const occupied:Rect[]=[{x:0,y:0,w:130,h:58},{x:w-55,y:0,w:55,h:70},{x:w-160,y:h-26,w:160,h:26}];
    const visible=pins.flatMap(item=>{
      const {point,pin,label}=item;
      const x=w/2+wrap(point.lng-lng)*sx,y=h/2+(lat-point.lat)*sy;
      pin.hidden=x<0||x>w||y<0||y>h;
      if(pin.hidden)return [];
      const selected=point.id===active;
      pin.setAttribute('aria-pressed',String(selected));
      pin.style.left=x+'px';pin.style.top=y+'px';
      label.hidden=false;
      occupied.push({x:x-10,y:y-10,w:20,h:20});
      return [{...item,x,y,selected}];
    }).sort((a,b)=>Number(b.selected)-Number(a.selected));
    for(const {label,x,y} of visible){
      const width=label.offsetWidth;
      const candidates=[[13,-11],[-width-13,-11],[-width/2,-37],[-width/2,15],[11,11],[-width-11,-34],[11,-34],[-width-11,11],[-width-13,-18],[16,-15],[-width-18,-11],[18,-11]];
      const slot=candidates.map(([dx,dy])=>({x:x+dx,y:y+dy,w:width,h:22}))
        .find(rect=>rect.x>2&&rect.y>2&&rect.x+rect.w<w-2&&rect.y+rect.h<h-2&&!occupied.some(b=>overlaps(rect,b)));
      label.hidden=!slot;
      if(slot){
        label.style.left=slot.x-x+11+'px';label.style.top=slot.y-y+11+'px';
        occupied.push(slot);
      }
    }
    controls[0].disabled=span<=2;
    controls[1].disabled=sx<=w/360;
  }
  function display(next:Point[],id:string){
    active=id;points=next;
    pins=points.map(point=>{
      const pin=document.createElement('button');
      pin.type='button';pin.className='marker';pin.dataset.pin=point.id;
      pin.setAttribute('aria-label',point.title);
      const label=document.createElement('span');label.textContent=point.title;
      pin.append(label);
      pin.onclick=()=>choose(point.id);
      return {point,pin,label};
    });
    markers.replaceChildren(...pins.map(p=>p.pin));
    draw();
  }
  function focus(point:Point){
    active=point.id;world=false;
    // Show the East Asian cluster together when selecting one of its stops.
    if(!picking&&point.lng>=116&&point.lng<=141&&point.lat>=26&&point.lat<=47){
      lat=36.5;lng=128;span=30;
    }else {lat=point.lat;lng=point.lng;span=24}
    draw();
  }
  function reset(){
    world=true;
    lat=20;lng=165;span=360;
    draw();
  }
  function zoom(factor:number){
    const w=surface.clientWidth,h=surface.clientHeight;
    span=bound(Math.min(w/1.15,h/1.24)/sx*factor,2,360);
    if(factor>1&&span>=Math.min(w/1.15,h/1.24)/(w/360))span=360;
    world=false;draw();
  }
  controls[0].onclick=()=>zoom(.56);
  controls[1].onclick=()=>zoom(1.75);
  controls[2].onclick=reset;
  surface.onkeydown=e=>{
    if(e.target!==surface)return;
    const keys:Record<string,()=>void>={
      ArrowUp:()=>lat+=50/sy,ArrowDown:()=>lat-=50/sy,ArrowLeft:()=>lng-=50/sx,ArrowRight:()=>lng+=50/sx,
      '+':()=>zoom(.56),'=':()=>zoom(.56),'-':()=>zoom(1.75),Home:reset,Enter:()=>picking&&pick?.(lat,lng)
    };
    if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]();lat=bound(lat,-90,90);lng=wrap(lng);draw()}
  };
  let start:{x:number;y:number;lat:number;lng:number}|undefined;
  surface.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||(e.target as Element).closest('button'))return;
    surface.setPointerCapture(e.pointerId);
    start={x:e.clientX,y:e.clientY,lat,lng};
  };
  surface.onpointermove=e=>{
    if(!start||!e.isPrimary)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.hypot(dx,dy)<4)return;
    surface.classList.add('dragging');
    lng=wrap(start.lng-dx/sx);lat=bound(start.lat+dy/sy,-90,90);
    world=false;draw();
  };
  surface.onpointerup=e=>{
    if(!start||!e.isPrimary)return;
    if(!surface.classList.contains('dragging')&&picking&&pick){
      const box=surface.getBoundingClientRect();
      pick(bound(lat-(e.clientY-box.top-box.height/2)/sy,-90,90),wrap(lng+(e.clientX-box.left-box.width/2)/sx));
    }
    start=undefined;surface.classList.remove('dragging');
  };
  surface.onlostpointercapture=()=>{start=undefined;surface.classList.remove('dragging')};
  new ResizeObserver(()=>world?reset():draw()).observe(surface);
  document.fonts.ready.then(draw);
  return {display,focus,reset,mark(enabled:boolean){
    picking=enabled;
    root.classList.toggle('picker',enabled);
  },select(id:string){active=id;draw()}};
}
