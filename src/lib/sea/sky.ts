import { drawReflections } from './surf';

type Brush = CanvasRenderingContext2D;
const {sin, cos, abs, PI} = Math;
export const lamp = { x:830.5, y:40.5 };

function gull(ctx:Brush, time:number, index:number, dark:boolean) {
  const phase = time*.159+index*.4-.65;
  const bank = cos(phase);
  const glide = sin(time*.68+index*2.65);
  const stroke = sin(time*5.2+index*2.25)*Math.max(0,glide);
  const x = 618 + sin(phase)*(172-index*11) - index*7;
  // Bank upwards over the headland at different heights, even when the
  // flight paths cross in projection.
  const y = 66+index*27-21*sin(phase)+5*sin(time*.68+index*.34)+3*sin(time*.99+index);
  const distance = [1.12,.83,.62][index]*(.9+.17*bank);
  const ink = dark ? '#243736' : '#304e4a';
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
    ctx.fillStyle=side*bank>.25 ? '#bdceca' : '#fffdf0';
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
  ctx.fillStyle='#fffced';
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
  for(let i=2;i>=0;i--) gull(ctx,time,i,dark);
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
    const attenuation=Math.pow(1-d,1.18);
    for(let y=0;y<cone.height;y++){
      const i=4*(y*cone.width+x);
      const r=abs(y-127.5)/(6+86*d);
      const intensity=.26*Math.exp(-r*r*1.4)+.37*Math.exp(-Math.pow(r,8))+.21*near;
      pixels.data[i]=255;
      pixels.data[i+1]=dark?223+26*near:184+64*near;
      pixels.data[i+2]=dark?140+63*near:52+131*near;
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
  const power=.74+.26*depth;
  const length=distance+65;
  const endX=lamp.x+dx*distance, endY=lamp.y+dy*distance;
  const amber = dark ? '#ffd87c' : '#ffb02d';
  // A narrow Fresnel lens turns inside the fixed iron gallery.
  ctx.save();
  ctx.translate(lamp.x,lamp.y);
  ctx.fillStyle=dark?'#48362e':'#a26226';
  ctx.beginPath();
  ctx.roundRect(-10.6,-6.8,21.2,13.6,2.6);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle='#ffcc67';
  ctx.fillRect(-10,-6,20,12);
  for(let i=0;i<5;i++){
    const longitude=t*.85+i*PI/2.5;
    if(cos(longitude)<0) continue;
    ctx.fillStyle='#fff8c4';
    ctx.fillRect(10*sin(longitude)-1,-6,2,12);
  }
  ctx.restore();
  ctx.strokeStyle='#3a493e';
  ctx.lineWidth=1.2;
  for(let x=-10;x<=10;x+=5){
    ctx.beginPath(); ctx.moveTo(x,-7); ctx.lineTo(x,7); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-11,.3); ctx.lineTo(11,.3); ctx.stroke();
  ctx.restore();

  if(dy>.26) {
    const cross=lamp.x+dx*252/dy;
    const amount = Math.min(1, Math.max(0,(endY-172)/64));
    drawReflections(ctx,t,cross,amount*power,dark);
  }
  ctx.save();
  ctx.translate(lamp.x,lamp.y);
  ctx.rotate(angle);
  ctx.globalAlpha=power;
  const width=length*.32+12;
  ctx.drawImage(lightCone(dark),0,-width/2,length,width);
  ctx.restore();
  if(follow>.01){
    glow(ctx,endX,endY,52,amber,follow*.27);
    glow(ctx,endX,endY,19,'#fff7bb',follow*.59);
  }
  const lensX = lamp.x + dx*5.2;
  const lensY = lamp.y + dy*2;
  glow(ctx,lensX,lensY,52+12*depth,amber,power*.48);
  glow(ctx,lensX,lensY,20,amber,.96);
  glow(ctx,lensX,lensY,11,'#fffaca',1);
  ctx.fillStyle='#ffffe7';
  ctx.beginPath();
  ctx.ellipse(lensX,lensY,3.2+depth,4.1,0,0,2*PI);
  ctx.fill();
}
