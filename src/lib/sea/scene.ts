import { drawSurf } from './surf';
import { drawGulls, drawBeacon, lamp, view, type Light } from './sky';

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
    let distance = 500 * Math.hypot(x,y);
    if(pointer && elapsed>=pointer.expiry) pointer=null;
    if(pointer) {
      const rect=canvas.getBoundingClientRect();
      // Use the current viewport geometry even if the mouse stood still
      // during a scroll, a resize, or a change in the height of the bio.
      x=(pointer.x-rect.left)*view.width/rect.width-lamp.x;
      y=(pointer.y-rect.top)*view.height/rect.height-lamp.y;
      distance=Math.hypot(x,y);
      if(distance>1) beam.angle=Math.atan2(y,x);
      beam.distance=Math.max(42,Math.min(900,distance));
    } else {
      const delta = Math.atan2(y,x)-beam.angle;
      const easing=1-Math.exp(-dt*4.8);
      beam.angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*easing;
      beam.distance+=(distance-beam.distance)*easing;
    }
    const mix = 1-Math.exp(-dt*9);
    beam.depth+=((pointer ? .65 : depth)-beam.depth)*mix;
    beam.follow+=((pointer ? 1 : 0)-beam.follow)*mix;
  }

  function paint() {
    if (!brush || !visible || document.hidden) return;
    const dark=theme.dataset.theme==='dark';
    brush.setTransform(canvas.width/view.width,0,0,canvas.height/view.height,0,0);
    brush.clearRect(0,0,view.width,view.height);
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
      return;
    }
    const scale = Math.min(2,window.devicePixelRatio || 1);
    const width = Math.round(canvas.clientWidth*scale);
    if(!width) return;
    if(canvas.width!==width) {
      canvas.width=width;
      canvas.height=Math.round(width*view.height/view.width);
    }
    if(!paused && pointer) rotate(0);
    paint();
    if(!paused) {
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }

  function setPaused(value:boolean) {
    paused=value;
    if(pointer?.expiry!==Infinity) pointer=null;
    root.toggleAttribute('data-paused',paused);
    toggle.hidden=false;
    toggle.title=paused?'播放海岸动画':'暂停海岸动画';
    toggle.setAttribute('aria-label',toggle.title);
    sync();
  }

  function point(event:PointerEvent) {
    if(root.hidden || paused) return;
    const mouse=event.pointerType==='mouse';
    if(!mouse && (!event.isPrimary || event.type!=='pointerdown'
        || !surface.contains(event.target as Node) || toggle.contains(event.target as Node))) return;
    pointer={x:event.clientX, y:event.clientY, expiry:mouse ? Infinity : elapsed+2.8};
  }

  // The picture clips the drawing, never the mouse's tracking area.
  for(const event of ['pointermove','pointerdown','pointerover'] as const) {
    window.addEventListener(event,point,{capture:true,passive:true});
  }
  window.addEventListener('pointercancel',()=>{if(pointer?.expiry!==Infinity)pointer=null});
  toggle.addEventListener('click',()=>{
    setPaused(!paused);
    try { localStorage.setItem(key,paused?'1':'0') } catch {}
  });
  reduced.addEventListener('change',()=>setPaused(pausedByDefault()));
  document.addEventListener('visibilitychange',sync);
  // Keep the painted backdrop during a GPU reset, including in paused mode.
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
