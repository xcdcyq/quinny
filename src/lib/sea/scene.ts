import { drawSurf } from './surf';
import { drawGulls, drawBeacon, lamp, type Light } from './sky';

const key = 'quinny.sea.paused';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function pausedByDefault() {
  try { return reduced.matches || localStorage.getItem(key)==='1' }
  catch { return reduced.matches }
}

export function mountSea(root:HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const brush = canvas.getContext('2d');
  if (!brush) return;
  const toggle = root.querySelector('button')!;
  const surface = root.closest<HTMLElement>('.front') ?? root.parentElement!;
  const theme = root.closest<HTMLElement>('.mini') ?? document.documentElement;
  const mini = theme!==document.documentElement;
  const beam:Light = {angle:2.94, distance:475, depth:0, follow:0};
  let pointer:{x:number; y:number; expiry:number} | null = null;
  let paused=pausedByDefault(), visible=false, lost=false;
  let last=0, elapsed=0, frame=0;

  function rotate(dt:number) {
    // Project an orbiting lamp onto the picture plane. It foreshortens
    // when the beam turns towards the viewer and lingers over the water.
    const phase = elapsed*.38;
    const orbit = phase-.54*Math.sin(phase);
    const depth = Math.sin(orbit);
    let x = -Math.cos(orbit), y = .19 + depth*(depth>0 ? .59 : .25);
    let distance = 490 * Math.hypot(x,y);
    if(pointer && elapsed>=pointer.expiry) pointer=null;
    if(pointer) {
      const rect=canvas.getBoundingClientRect();
      x=(pointer.x-rect.left)*1086/rect.width-lamp.x;
      y=(pointer.y-rect.top)*362/rect.height-lamp.y;
      distance=Math.max(40, Math.min(850, Math.hypot(x,y)));
    }
    const delta = Math.atan2(y,x)-beam.angle;
    const mix = 1-Math.exp(-dt*(pointer ? 13 : 4.8));
    beam.angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*mix;
    beam.distance+=(distance-beam.distance)*mix;
    beam.depth+=((pointer ? .65 : depth)-beam.depth)*mix;
    beam.follow+=((pointer ? 1 : 0)-beam.follow)*mix;
  }

  function paint() {
    if (!brush || !visible || document.hidden) return;
    const dark=theme.dataset.theme==='dark';
    brush.setTransform(canvas.width/1086,0,0,canvas.height/362,0,0);
    brush.clearRect(0,0,1086,362);
    drawSurf(brush,elapsed,dark);
    drawBeacon(brush,elapsed,beam,dark);
    drawGulls(brush,elapsed,dark);
    if(!root.hasAttribute('data-drawn')) root.setAttribute('data-drawn','');
  }

  function tick(now:number) {
    const dt=(now-last)/1000;
    if (dt>=(mini ? .048 : .032)) {
      last=now;
      const step=Math.min(dt,.075);
      elapsed+=step;
      rotate(step);
      paint();
    }
    frame=requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if(lost || !visible || document.hidden || root.hidden) {
      pointer=null;
      return;
    }
    const scale = Math.min(2,window.devicePixelRatio || 1);
    const width = Math.round(canvas.clientWidth*scale);
    if(!width) return;
    if(canvas.width!==width) {
      canvas.width=width;
      canvas.height=Math.round(width/3);
    }
    paint();
    if(!paused) {
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }

  function setPaused(value:boolean) {
    paused=value;
    pointer=null;
    root.toggleAttribute('data-paused',paused);
    toggle.hidden=false;
    toggle.title=paused?'播放海岸动画':'暂停海岸动画';
    toggle.setAttribute('aria-label',toggle.title);
    sync();
  }

  function point(event:PointerEvent) {
    if(paused || !visible || !event.isPrimary || toggle.contains(event.target as Node)) return;
    if(event.pointerType==='touch' && event.type!=='pointerdown') return;
    pointer={x:event.clientX, y:event.clientY, expiry:event.pointerType==='mouse' ? Infinity : elapsed+2.8};
  }

  surface.addEventListener('pointermove',point,{passive:true});
  surface.addEventListener('pointerdown',point,{passive:true});
  surface.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')pointer=null});
  surface.addEventListener('pointercancel',()=>{pointer=null});
  window.addEventListener('blur',()=>{pointer=null});
  toggle.addEventListener('click',()=>{
    setPaused(!paused);
    try { localStorage.setItem(key,paused?'1':'0') } catch {}
  });
  reduced.addEventListener('change',()=>setPaused(pausedByDefault()));
  document.addEventListener('visibilitychange',sync);
  // Fall back to the full print during a GPU reset, including in paused mode.
  canvas.addEventListener('contextlost',()=>{
    lost=true;
    root.removeAttribute('data-drawn');
    sync();
  });
  canvas.addEventListener('contextrestored',()=>{
    lost=false;
    sync();
  });
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    sync();
  }).observe(canvas);
  new ResizeObserver(sync).observe(canvas);
  new MutationObserver(sync).observe(theme,{attributes:true,attributeFilter:['data-theme']});
  setPaused(paused);
}
