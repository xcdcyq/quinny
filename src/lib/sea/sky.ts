import { drawReflections } from './surf';

type Brush = CanvasRenderingContext2D;
const {sin, cos, abs, PI} = Math;
// One unit spans two pixels of either original painting.
export const view = {width:887, height:443.5};
export const lamp = {x:639, y:77};

function gull(ctx:Brush, time:number, index:number, dark:boolean) {
  const phase = time*.159+index*.4-.65;
  const bank = cos(phase);
  const glide = sin(time*.68+index*2.65);
  const stroke = sin(time*5.2+index*2.25)*Math.max(0,glide);
  const x = 381 + sin(phase)*(172-index*11) - index*7;
  // Bank upwards over the headland at different heights, even when the
  // flight paths cross in projection.
  const y = 123+index*29-31*sin(phase)+7*sin(time*.68+index*.34)+4*sin(time*.99+index);
  const distance = [1.22,.92,.69][index]*(.9+.17*bank);
  const ink = dark ? '#0c2249' : '#294162';
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.15*bank+.14*sin(phase*3)+.08*glide);
  ctx.scale(distance,distance);
  ctx.lineJoin = 'round';
  ctx.lineWidth=1.1;
  ctx.strokeStyle=ink;
  for(const side of [-1,1]) {
    ctx.save();
    ctx.scale(side*(1-.26*abs(bank)),1);
    const elbow = -7 - stroke*5 - side*bank*1.8;
    const tip = elbow-2-10*stroke+side*bank*3;
    // The wrist flexes before the primary feathers reach the end of a beat.
    ctx.beginPath();
    ctx.moveTo(-1,1);
    ctx.bezierCurveTo(4,elbow*.78,9,elbow-2,15,elbow);
    ctx.quadraticCurveTo(21,elbow+1,25,tip);
    ctx.quadraticCurveTo(22,tip+2.8,16,elbow+3);
    ctx.bezierCurveTo(10,elbow+3,7,elbow+3,2,3);
    ctx.closePath();
    ctx.fillStyle=side*bank>.25 ? (dark?'#485f92':'#bbd3e7') : (dark?'#9eb6de':'#fffdf0');
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16,elbow+.2);
    ctx.quadraticCurveTo(21,elbow+1,25,tip);
    ctx.quadraticCurveTo(21,tip+4,16,elbow+3);
    ctx.fillStyle=ink;
    ctx.fill();
    ctx.restore();
  }
  ctx.scale(bank>=0?1:-1,1);
  ctx.fillStyle=dark?'#adbee6':'#fffced';
  ctx.beginPath();
  ctx.moveTo(-8,3);
  ctx.quadraticCurveTo(-4,2,2,-.1);
  ctx.bezierCurveTo(5,-3,8,-2,8,1);
  ctx.quadraticCurveTo(4,5,-8,3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle='#ce8134';
  ctx.beginPath();
  ctx.moveTo(8,-.8); ctx.lineTo(12,.6); ctx.lineTo(8,1); ctx.fill();
  ctx.restore();
}

export function drawGulls(ctx:Brush, time:number, dark:boolean) {
  if(dark) twinkle(ctx,time);
  for(let i=2;i>=0;i--) gull(ctx,time,i,dark);
}

function twinkle(ctx:Brush,time:number) {
  ctx.save();
  ctx.fillStyle='#e9faff';
  for (const [x,y] of [[359,13],[411,34],[501,5],[550,49],[724,34],[823,12],[782,70],[540,27],[308,35],[455,89]]) {
    const pulse = Math.max(0,sin(time*1.8+x))**4;
    glow(ctx,x,y,10,'#a3d5ff',.06+.32*pulse);
    ctx.globalAlpha=.19+.74*pulse;
    const r=1.4+2.1*pulse;
    ctx.beginPath();
    ctx.moveTo(x,y-r*1.45); ctx.lineTo(x+.6,y-.5); ctx.lineTo(x+r,y);
    ctx.lineTo(x+.6,y+.5); ctx.lineTo(x,y+r*1.45); ctx.lineTo(x-.6,y+.5);
    ctx.lineTo(x-r,y); ctx.lineTo(x-.6,y-.5); ctx.fill();
  }
  ctx.restore();
}

function glow(ctx:Brush, x:number, y:number, radius:number, color:string, strength:number) {
  ctx.save();
  const glow = ctx.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,color);
  glow.addColorStop(1,color+'00');
  ctx.fillStyle=glow;
  ctx.globalAlpha=strength;
  ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  ctx.restore();
}

export type Light = { angle:number; distance:number; depth:number; follow:number };

// Bake the falloff along and across the beam once, then project it at each angle.
const beams = new Map<boolean,HTMLCanvasElement>();
function lightCone(dark:boolean) {
  const cached=beams.get(dark);
  if(cached) return cached;
  const cone=document.createElement('canvas');
  cone.width=800; cone.height=256;
  const ctx=cone.getContext('2d',{willReadFrequently:true})!;
  cone.addEventListener('contextlost',()=>beams.delete(dark),{once:true});
  const pixels=ctx.createImageData(cone.width,cone.height);
  for(let x=0;x<cone.width;x++){
    const d=x/cone.width;
    const near=Math.exp(-d*9);
    const attenuation=Math.pow(1-d,1.05);
    for(let y=0;y<cone.height;y++){
      const i=4*(y*cone.width+x);
      const r=abs(y-127.5)/(6+86*d);
      const intensity=.22*Math.exp(-r*r*1.4)+.46*Math.exp(-Math.pow(r,10))+.21*near;
      pixels.data[i]=255;
      pixels.data[i+1]=dark?223+26*near:218+34*near;
      pixels.data[i+2]=dark?140+63*near:109+100*near;
      pixels.data[i+3]=255*attenuation*intensity*Math.max(0,Math.min(1,2.4-r));
    }
  }
  ctx.putImageData(pixels,0,0);
  beams.set(dark,cone);
  return cone;
}

export function drawBeacon(ctx:Brush, t:number, beam:Light, dark:boolean) {
  const {angle,distance,depth,follow}=beam;
  const dx=cos(angle), dy=sin(angle);
  const power=.80+.20*depth;
  const length=distance+88;
  const endX=lamp.x+dx*distance, endY=lamp.y+dy*distance;
  const amber = dark ? '#ffd87c' : '#ffb02d';
  if(dy>.26) {
    const amount = Math.min(1, Math.max(0,(endY-226)/88));
    drawReflections(ctx,t,lamp,dx/dy,amount*power,dark);
  }
  ctx.save();
  ctx.translate(lamp.x,lamp.y);
  ctx.rotate(angle);
  ctx.globalAlpha=power;
  const width=length*.29+18;
  ctx.drawImage(lightCone(dark),0,-width/2,length,width);
  ctx.restore();
  if(follow>.01){
    glow(ctx,endX,endY,52,amber,follow*.27);
    glow(ctx,endX,endY,19,'#fff7bb',follow*.59);
  }
  // The rotating source stays behind the glazed gallery in both paintings.
  const lensX = lamp.x + dx*5;
  const lensY = lamp.y + dy*1.6;
  glow(ctx,lensX,lensY,55+11*depth,amber,power*.42);
  glow(ctx,lensX,lensY,22,amber,.87);
  glow(ctx,lensX,lensY,13,'#fffaca',.94);
  ctx.fillStyle='#ffffe7';
  ctx.beginPath();
  ctx.ellipse(lensX,lensY,3.2+depth,4.1,0,0,2*PI);
  ctx.fill();
}
